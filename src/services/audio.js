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

  function noise(duration, volume, frequency) {
    const current = audio();
    if (!current) return;
    const buffer = current.createBuffer(
      1,
      Math.ceil(current.sampleRate * duration),
      current.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index++) {
      data[index] = (Math.random() * 2 - 1) * Math.sin((Math.PI * index) / data.length);
    }
    const source = current.createBufferSource();
    const filter = current.createBiquadFilter();
    const gain = current.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.7;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(current.destination);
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
      noise(0.16, 0.22, 1800);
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
