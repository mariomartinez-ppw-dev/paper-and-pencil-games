const heartbeatPeriods = [0, 0.8, 1.1, 1.4];

function synthesizeCue(context, duration, notes) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, Math.round(duration * sampleRate), sampleRate);
  const samples = buffer.getChannelData(0);

  for (const { start, length, pitch, pitchDrop = 0, volume, decay, thirdHarmonic = 0 } of notes) {
    const offset = Math.round(start * sampleRate);
    const count = Math.min(Math.round(length * sampleRate), samples.length - offset);
    for (let index = 0; index < count; index++) {
      const time = index / sampleRate;
      const progress = time / length;
      const attack = Math.min(time / 0.008, 1);
      const phase = 2 * Math.PI * time * (pitch - (pitchDrop * progress) / 2);
      const waveform = Math.sin(phase) + thirdHarmonic * Math.sin(3 * phase);
      samples[offset + index] += waveform * volume * attack * (1 - progress) ** decay;
    }
  }

  return buffer;
}

export function createAudioService(settings) {
  const ambienceVolume = 0.065;
  const ambienceFadeSeconds = 1.6;
  let context;
  let audioUnlocked = false;
  let ambienceStarting = false;
  let classroomBuffer;
  let classroomSource;
  let classroomGain;
  let classroomStopTimer;
  let pencilBuffers;
  let pencilLoading;
  let lastPencilSample;
  let fourImpactData;
  let fourImpactsDecoding = false;
  const fourImpactBuffers = {};
  let tapBuffer;
  let heartbeatBuffer;
  let lossBuffer;
  let hangmanCue;

  function fetchAudio(path) {
    return fetch(path)
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load audio: ${response.status}`);
        return response.arrayBuffer();
      })
      .catch(() => null);
  }

  const classroomData = fetchAudio('./assets/audio/classroom-ambience.mp3');
  const pencilData = [1, 2, 3, 4, 5].map((index) =>
    fetchAudio(`./assets/audio/pencil/stroke-${index}.wav`),
  );
  const pencilVolumes = [1, 1, 0.52, 0.78, 0.72];

  function loadPencilBuffers(current) {
    if (pencilBuffers) return Promise.resolve(pencilBuffers);
    pencilLoading ??= Promise.all(pencilData)
      .then((samples) =>
        Promise.all(
          samples.map(async (sample, index) => {
            if (!sample) return null;
            try {
              return {
                buffer: await current.decodeAudioData(sample.slice(0)),
                volume: pencilVolumes[index],
              };
            } catch {
              return null;
            }
          }),
        ),
      )
      .then((samples) => {
        pencilBuffers = samples.filter(Boolean);
        return pencilBuffers;
      });
    return pencilLoading;
  }

  function fadeAmbienceTo(value) {
    if (!classroomGain || !context) return;
    const now = context.currentTime;
    if (classroomGain.gain.cancelAndHoldAtTime) {
      classroomGain.gain.cancelAndHoldAtTime(now);
    } else {
      classroomGain.gain.cancelScheduledValues(now);
      classroomGain.gain.setValueAtTime(classroomGain.gain.value, now);
    }
    classroomGain.gain.linearRampToValueAtTime(value, now + ambienceFadeSeconds);
  }

  function stopAmbience() {
    if (!classroomSource) return;
    if (classroomStopTimer) return;
    const source = classroomSource;
    fadeAmbienceTo(0);
    classroomStopTimer = setTimeout(
      () => {
        if (classroomSource !== source) return;
        source.onended = null;
        try {
          source.stop();
        } catch {
          // The source may already have stopped while the page was hidden.
        }
        source.disconnect();
        classroomSource = null;
        classroomStopTimer = undefined;
      },
      ambienceFadeSeconds * 1000 + 50,
    );
  }

  function ambience() {
    const enabled = audioUnlocked && settings.sound && settings.ambient && !document.hidden;
    if (!enabled) {
      stopAmbience();
      return;
    }
    if (classroomSource) {
      clearTimeout(classroomStopTimer);
      classroomStopTimer = undefined;
      fadeAmbienceTo(ambienceVolume);
      return;
    }
    if (ambienceStarting) return;

    const current = audio();
    if (!current) return;
    ambienceStarting = true;
    classroomData
      .then(async (data) => {
        if (!data) return;
        classroomBuffer ??= await current.decodeAudioData(data.slice(0));
        if (
          !audioUnlocked ||
          !settings.sound ||
          !settings.ambient ||
          document.hidden ||
          classroomSource
        )
          return;

        if (!classroomGain) {
          classroomGain = current.createGain();
          classroomGain.gain.value = 0;
          classroomGain.connect(current.destination);
        }
        classroomSource = current.createBufferSource();
        classroomSource.buffer = classroomBuffer;
        classroomSource.loop = true;
        classroomSource.connect(classroomGain);
        classroomSource.start(0, Math.random() * classroomBuffer.duration);
        fadeAmbienceTo(ambienceVolume);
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
      if (context.state === 'suspended' || context.state === 'interrupted')
        context
          .resume()
          .then(ambience)
          .catch(() => {});
      return context;
    } catch {
      return null;
    }
  }

  function playPencilSample(
    current,
    samples,
    { pitchVariation, volumeVariation = 0, volume = 1, duration, continuous = false },
  ) {
    let index = Math.floor(Math.random() * samples.length);
    const lastPencilIndex = samples.indexOf(lastPencilSample);
    if (samples.length > 1 && index === lastPencilIndex) {
      index = (index + 1 + Math.floor(Math.random() * (samples.length - 1))) % samples.length;
    }
    const sample = samples[index];
    lastPencilSample = sample;
    const source = current.createBufferSource();
    const gain = current.createGain();
    source.buffer = sample.buffer;
    const minRate = 1 - pitchVariation;
    const sustainedRate = continuous ? sample.buffer.duration / duration : Infinity;
    if (sustainedRate < minRate) {
      source.loop = true;
      source.loopStart = sample.buffer.duration * 0.22;
      source.loopEnd = sample.buffer.duration * 0.8;
    }
    const maxRate = source.loop ? 1 + pitchVariation : Math.min(1 + pitchVariation, sustainedRate);
    const rate = minRate + Math.random() * (maxRate - minRate);
    const level = volume * sample.volume * (1 + (Math.random() * 2 - 1) * volumeVariation);
    source.playbackRate.value = rate;
    gain.gain.value = level;
    source.connect(gain).connect(current.destination);
    if (!duration || (!continuous && sample.buffer.duration / rate <= duration)) {
      source.start();
      return;
    }

    const start = current.currentTime;
    const end = start + duration;
    gain.gain.setValueAtTime(level, Math.max(start, end - 0.015));
    gain.gain.linearRampToValueAtTime(0, end);
    source.start(start);
    source.stop(end);
  }

  function pencilStroke(soundSetting) {
    const current = audio();
    if (!current) return;
    loadPencilBuffers(current).then((samples) => {
      if (!samples.length || !settings.sound || !settings[soundSetting]) return;
      playPencilSample(current, samples, { pitchVariation: 0.02 });
    });
  }

  function prepareFourImpacts() {
    fourImpactData ??= {
      frame: fetchAudio('./assets/audio/four-in-a-row/frame.wav'),
      disc: fetchAudio('./assets/audio/four-in-a-row/disc.wav'),
    };
    if (!context || fourImpactsDecoding) return;
    fourImpactsDecoding = true;
    for (const [key, sample] of Object.entries(fourImpactData)) {
      sample
        .then((data) => data && context.decodeAudioData(data))
        .then((buffer) => {
          fourImpactBuffers[key] = buffer;
        })
        .catch(() => {});
    }
  }

  function playFourImpact(onFrame) {
    const buffer = fourImpactBuffers[onFrame ? 'frame' : 'disc'];
    if (!buffer || !strokeSoundEnabled('fourInARowMoveSound')) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => source.disconnect();
    source.start();
  }

  function strokeSoundEnabled(soundSetting) {
    return (
      settings.sound && settings[soundSetting] && !document.hidden && context?.state === 'running'
    );
  }

  function playPencilStroke(soundSetting, { duration, continuous = false, volume } = {}) {
    if (!strokeSoundEnabled(soundSetting) || !pencilBuffers?.length) return;
    const seconds = duration / 1000;
    const pitchVariation = 0.05;
    const samples = pencilBuffers.slice(0, 3);
    const candidates = continuous
      ? samples.filter(({ buffer }) => buffer.duration >= seconds * (1 - pitchVariation))
      : samples;
    playPencilSample(context, candidates.length ? candidates : samples, {
      pitchVariation,
      volumeVariation: 0.05,
      volume,
      duration: seconds,
      continuous,
    });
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

  function playMove(boxCount, soundSetting) {
    if (settings.sound && settings[soundSetting]) {
      pencilStroke(soundSetting);
      if (boxCount) {
        tone(440);
        tone(660, 0.12);
      }
    }
    vibrate(boxCount ? 35 : 12);
  }

  function playScoreTone(soundSetting) {
    if (!strokeSoundEnabled(soundSetting)) return;
    tone(440);
    const timer = setTimeout(() => {
      if (strokeSoundEnabled(soundSetting)) tone(660);
    }, 120);
    return () => clearTimeout(timer);
  }

  function vibrate(duration) {
    if (settings.vibration && navigator.vibrate) navigator.vibrate(duration);
  }

  function playTap(current) {
    if (!tapBuffer) {
      tapBuffer = current.createBuffer(
        1,
        Math.ceil(current.sampleRate * 0.035),
        current.sampleRate,
      );
      const samples = tapBuffer.getChannelData(0);
      for (let index = 0; index < samples.length; index++) {
        const time = index / current.sampleRate;
        const attack = Math.min(time / 0.001, 1);
        const decay = (1 - index / (samples.length - 1)) ** 4;
        samples[index] = (Math.random() * 2 - 1) * attack * decay * 0.18;
      }
    }

    const source = current.createBufferSource();
    const filter = current.createBiquadFilter();
    source.buffer = tapBuffer;
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    source.connect(filter).connect(current.destination);
    source.onended = () => filter.disconnect();
    source.start();
  }

  function playKeyPress() {
    vibrate(12);
    if (!settings.sound || !settings.hangmanKeySound) return;
    const current = audio();
    if (current) playTap(current);
  }

  function playPencilTap(soundSetting) {
    if (strokeSoundEnabled(soundSetting)) playTap(context);
  }

  function stopHangmanCue() {
    if (!hangmanCue) return;
    hangmanCue.stop();
    hangmanCue = undefined;
  }

  function startHangmanCue(current, buffer, loopEnd = 0) {
    const source = current.createBufferSource();
    source.buffer = buffer;
    source.loop = loopEnd > 0;
    source.loopEnd = loopEnd;
    source.connect(current.destination);
    source.onended = () => {
      source.disconnect();
      if (hangmanCue === source) hangmanCue = undefined;
    };
    hangmanCue = source;
    source.start();
  }

  function updateHangmanHeartbeat(remaining) {
    if (!settings.sound || !settings.hangmanEffects || document.hidden) {
      stopHangmanCue();
      return;
    }
    const period = heartbeatPeriods[remaining];
    if (!period) {
      if (hangmanCue?.loop) stopHangmanCue();
      return;
    }
    const current = audio();
    if (!current) return;
    if (hangmanCue?.loop && hangmanCue.loopEnd === period) return;

    stopHangmanCue();
    heartbeatBuffer ??= synthesizeCue(current, heartbeatPeriods[3], [
      {
        start: 0,
        length: 0.15,
        pitch: 133,
        pitchDrop: 58,
        volume: 0.18,
        decay: 3,
        thirdHarmonic: 0.3,
      },
      {
        start: 0.19,
        length: 0.14,
        pitch: 120,
        pitchDrop: 50,
        volume: 0.13,
        decay: 3,
        thirdHarmonic: 0.3,
      },
    ]);
    startHangmanCue(current, heartbeatBuffer, period);
  }

  function playHangmanLoss() {
    stopHangmanCue();
    if (!strokeSoundEnabled('hangmanEffects')) return;
    lossBuffer ??= synthesizeCue(context, 0.4, [
      { start: 0, length: 0.16, pitch: 415, volume: 0.125, decay: 1.6 },
      { start: 0.18, length: 0.22, pitch: 311, volume: 0.105, decay: 1.6 },
    ]);
    startHangmanCue(context, lossBuffer);
    return Math.ceil(lossBuffer.duration * 1000);
  }

  function unlock() {
    audioUnlocked = true;
    const current = audio();
    if (current) loadPencilBuffers(current);
    if (fourImpactData) prepareFourImpacts();
    ambience();
  }

  document.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', ambience);
  return {
    ambience,
    playFourImpact,
    playHangmanLoss,
    playKeyPress,
    playMove,
    playPencilStroke,
    playPencilTap,
    playScoreTone,
    prepareFourImpacts,
    stopHangmanCue,
    unlock,
    updateHangmanHeartbeat,
    vibrate,
  };
}
