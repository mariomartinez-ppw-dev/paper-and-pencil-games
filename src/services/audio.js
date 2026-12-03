export function createAudioService(settings) {
  let context;
  let audioUnlocked = false;
  const classroom = new Audio('./assets/audio/classroom-ambience.mp3');
  classroom.loop = true;
  classroom.preload = 'none';
  classroom.volume = 0.15;

  function ambience() {
    const enabled = audioUnlocked && settings.ambient && !document.hidden;
    if (!enabled) {
      classroom.pause();
      return;
    }
    if (classroom.paused) classroom.play().catch(() => {});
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
    const duration = 0.13;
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
      roughness = roughness * 0.72 + whiteNoise * 0.28;
      const paperGrain = 0.62 + Math.sin(index * 0.17 + Math.sin(index * 0.011) * 2) * 0.22;
      const envelope = Math.sin(Math.PI * progress) ** 0.45;
      data[index] = (whiteNoise * 0.58 + roughness * 0.42) * paperGrain * envelope;
    }

    const source = current.createBufferSource();
    const highPass = current.createBiquadFilter();
    const pencilBody = current.createBiquadFilter();
    const lowPass = current.createBiquadFilter();
    const gain = current.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    highPass.type = 'highpass';
    highPass.frequency.value = 420;
    pencilBody.type = 'peaking';
    pencilBody.frequency.value = 1900 + Math.random() * 450;
    pencilBody.Q.value = 0.8;
    pencilBody.gain.value = 5;
    lowPass.type = 'lowpass';
    lowPass.frequency.value = 5200;
    gain.gain.value = 0.14;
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

  document.addEventListener('visibilitychange', ambience);
  return { ambience, playMove, unlock };
}
