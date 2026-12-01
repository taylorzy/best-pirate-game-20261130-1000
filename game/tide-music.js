// Two circular tunes for the dock musicians. Each phrase is measured in eighths.
globalThis.WickMusic = (() => {
  const scores = {
    port: {
      beat: .285, bar: 6,
      bass: [50, 55, 53, 48, 50, 46, 45, 45],
      melody: [
        [[0, 62, 2], [3, 65, 1], [4, 69, 2]],
        [[0, 67, 3], [4, 65, 1], [5, 64, 1]],
        [[0, 65, 2], [2, 69, 1], [3, 72, 3]],
        [[1, 67, 2], [3, 64, 2]],
        [[0, 69, 3], [3, 74, 2], [5, 72, 1]],
        [[0, 70, 2], [2, 69, 1], [3, 65, 2]],
        [[0, 64, 3], [4, 67, 2]],
        [[0, 64, 2], [3, 61, 2], [5, 57, 1]]
      ]
    },
    sea: {
      beat: .206, bar: 8,
      bass: [38, 38, 41, 43, 38, 46, 43, 45],
      melody: [
        [[1, 57, 1], [3, 62, 1], [6, 65, 2]],
        [[0, 64, 1], [2, 62, 1], [5, 57, 2]],
        [[0, 60, 3], [4, 65, 1], [7, 67, 1]],
        [[0, 70, 2], [3, 67, 1], [6, 62, 1]],
        [[1, 69, 1], [3, 74, 1], [5, 77, 2]],
        [[0, 74, 3], [4, 70, 1], [6, 65, 2]],
        [[0, 67, 2], [3, 70, 1], [5, 69, 1], [7, 67, 1]],
        [[0, 64, 2], [3, 61, 2], [6, 57, 1]]
      ]
    }
  };

  function renderTune(audio, mood) {
    const score = scores[mood], rate = 22050;
    const length = Math.round(rate * score.beat * score.bar * score.bass.length);
    const buffer = audio.createBuffer(1, length, rate);
    const samples = buffer.getChannelData(0);
    function note(start, pitch, beats, voice, level) {
      const offset = Math.round(start * score.beat * rate);
      const duration = beats * score.beat;
      const frequency = 440 * 2 ** ((pitch - 69) / 12);
      for (let i = 0; i < duration * rate; i++) {
        const t = i / rate, phase = 2 * Math.PI * frequency * t;
        const edge = Math.min(1, t / .016, (duration - t) / .065);
        let wave;
        if (voice === 'reed') {
          wave = Math.sin(phase + .12 * Math.sin(32 * t)) + .21 * Math.sin(3 * phase);
        } else if (voice === 'skin') {
          wave = Math.sin(phase + 7 * (1 - Math.exp(-32 * t))) * Math.exp(-13 * t);
        } else {
          wave = (Math.sin(phase) + .33 * Math.sin(2 * phase) + .17 * Math.sin(3 * phase)) * Math.exp(-3.8 * t);
        }
        // Wrap ringing tails into the pickup when the buffer returns to bar one.
        samples[(offset + i) % length] += wave * edge * level;
      }
    }
    score.bass.forEach((root, bar) => {
      const down = bar * score.bar;
      if (mood === 'port') {
        note(down, root, 3.4, 'string', .13);
        note(down + 2, root + 7, 2.6, 'string', .065);
        note(down + 4, root + 12, 2.4, 'string', .073);
      } else {
        for (const tap of [0, 3, 6]) {
          note(down + tap, root, 1.45, 'string', .12);
          note(down + tap, tap === 3 ? 43 : 32, 1.3, 'skin', .15);
        }
      }
      for (const [at, pitch, hold] of score.melody[bar]) {
        note(down + at, pitch, hold * .94, mood === 'port' ? 'string' : 'reed', .088);
      }
    });
    return buffer;
  }

  function player(audio) {
    const cache = new Map();
    let source, playing;
    return mood => {
      if (playing === mood) return;
      if (mood && !cache.has(mood)) cache.set(mood, renderTune(audio, mood));
      if (source) {
        source.stop();
        source.disconnect();
        source = null;
      }
      playing = mood;
      if (!mood) return;
      source = audio.createBufferSource();
      source.buffer = cache.get(mood);
      source.loop = true;
      const volume = audio.createGain();
      volume.gain.setValueAtTime(0, audio.currentTime);
      volume.gain.linearRampToValueAtTime(.6, audio.currentTime + .08);
      source.connect(volume);
      volume.connect(audio.destination);
      source.onended = () => volume.disconnect();
      source.start();
    };
  }
  return Object.freeze({player});
})();
