export function createAudioService(settings) {
  let context;
  let audioUnlocked = false;
  let ambienceStarting = false;
  let classroomBuffer;
  let classroomSource;
  let classroomGain;
  const classroomData = fetch('./assets/audio/classroom-ambience.mp3')
    .then((response) => {
      if (!response.ok) throw new Error(`Unable to load classroom audio: ${response.status}`);
      return response.arrayBuffer();
    })
    .catch(() => null);

  function stopAmbience() {
    if (!classroomSource) return;
    classroomSource.onended = null;
    try {
      classroomSource.stop();
    } catch {
      // The source may already have stopped while the page was hidden.
    }
    classroomSource.disconnect();
    classroomSource = null;
  }

  function ambience() {
    const enabled = audioUnlocked && settings.ambient && !document.hidden;
    if (!enabled) {
      stopAmbience();
      return;
    }
    if (classroomSource || ambienceStarting) return;

    const current = audio();
    if (!current) return;
    ambienceStarting = true;
    classroomData
      .then(async (data) => {
        if (!data) return;
        classroomBuffer ??= await current.decodeAudioData(data.slice(0));
        if (!audioUnlocked || !settings.ambient || document.hidden || classroomSource) return;

        if (!classroomGain) {
          classroomGain = current.createGain();
          classroomGain.gain.value = 0.15;
          classroomGain.connect(current.destination);
        }
        classroomSource = current.createBufferSource();
        classroomSource.buffer = classroomBuffer;
        classroomSource.loop = true;
        classroomSource.connect(classroomGain);
        classroomSource.start();
      })
      .catch(() => {
        audioUnlocked = false;
      })
      .finally(() => {
        ambienceStarting = false;
      });
  }

  function audio() {
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended')
        context
          .resume()
          .then(ambience)
          .catch(() => {});
      return context;
    } catch {
      return null;
    }
  }

  function pencilScratch() {
    const current = audio();
    if (!current) return;
    const duration = 0.085;
    const buffer = current.createBuffer(
      1,
      Math.ceil(current.sampleRate * duration),
      current.sampleRate,
    );
    const data = buffer.getChannelData(0);
    let roughness = 0;
    for (let index = 0; index < data.length; index++) {
      const progress = index / data.length;
      const whiteNoise = Math.random() * 2 - 1;
      roughness = roughness * 0.88 + whiteNoise * 0.12;
      const paperGrain = 0.82 + Math.sin(index * 0.09 + Math.sin(index * 0.007)) * 0.1;
      const attack = Math.min(1, progress / 0.08);
      const envelope = attack * (1 - progress) ** 1.8;
      data[index] = (whiteNoise * 0.12 + roughness * 0.88) * paperGrain * envelope;
    }

    const source = current.createBufferSource();
    const highPass = current.createBiquadFilter();
    const pencilBody = current.createBiquadFilter();
    const lowPass = current.createBiquadFilter();
    const gain = current.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 0.97 + Math.random() * 0.06;
    highPass.type = 'highpass';
    highPass.frequency.value = 220;
    pencilBody.type = 'peaking';
    pencilBody.frequency.value = 1050 + Math.random() * 180;
    pencilBody.Q.value = 0.7;
    pencilBody.gain.value = 2;
    lowPass.type = 'lowpass';
    lowPass.frequency.value = 2800;
    gain.gain.value = 0.055;
    source
      .connect(highPass)
      .connect(pencilBody)
      .connect(lowPass)
      .connect(gain)
      .connect(current.destination);
    source.start();
  }

  function tone(frequency, delay = 0) {
    const current = audio();
    if (!current) return;
    const oscillator = current.createOscillator();
    const gain = current.createGain();
    const start = current.currentTime + delay;
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.045, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
    oscillator.connect(gain).connect(current.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.16);
  }

  function playMove(boxCount) {
    if (settings.sound) {
      pencilScratch();
      if (boxCount) {
        tone(440);
        tone(660, 0.12);
      }
    }
    if (settings.vibration && navigator.vibrate) navigator.vibrate(boxCount ? 35 : 12);
  }

  function unlock() {
    audioUnlocked = true;
    audio();
    ambience();
  }

  document.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', ambience);
  return { ambience, playMove, unlock };
}
