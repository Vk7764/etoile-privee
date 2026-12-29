// Warm cinematic instrumental "Happy Birthday":
// soft grand-piano melody + celesta bells over a gentle string pad, with a light hall reverb.
const HAPPY_BIRTHDAY_MELODY = [
  [392.0, 0.72, null],
  [392.0, 0.28, null],
  [440.0, 1.0, [261.63, 329.63]],
  [392.0, 1.0, null],
  [523.25, 1.0, [261.63, 329.63]],
  [493.88, 2.0, [196.0, 293.66]],
  [392.0, 0.72, null],
  [392.0, 0.28, null],
  [440.0, 1.0, [196.0, 293.66]],
  [392.0, 1.0, null],
  [587.33, 1.0, [196.0, 293.66]],
  [523.25, 2.0, [261.63, 329.63]],
  [392.0, 0.72, null],
  [392.0, 0.28, null],
  [783.99, 1.0, [261.63, 329.63, 392.0]],
  [659.25, 1.0, null],
  [523.25, 1.0, [174.61, 261.63]],
  [493.88, 1.0, null],
  [440.0, 1.8, [174.61, 220.0, 261.63]],
  [698.46, 0.72, null],
  [698.46, 0.28, null],
  [659.25, 1.0, [261.63, 329.63]],
  [523.25, 1.0, null],
  [587.33, 1.0, [196.0, 293.66, 349.23]],
  [523.25, 2.6, [130.81, 261.63, 329.63, 392.0]],
];

const BEAT_SEC = 0.52;

let activePlayback = null;
let playbackGeneration = 0;

function stopActivePlayback() {
  playbackGeneration += 1;
  if (!activePlayback) return;
  const playback = activePlayback;
  activePlayback = null;
  playback.stop();
}

function createReverb(context) {
  const length = Math.floor(context.sampleRate * 2.8);
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / length, 2.6);
    }
  }
  const convolver = context.createConvolver();
  convolver.buffer = impulse;
  return convolver;
}

function schedulePianoNote(context, out, hz, startAt, length, velocity) {
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(4800, startAt);
  filter.frequency.exponentialRampToValueAtTime(1500, startAt + Math.min(length, 1.6));
  filter.connect(out);
  [[1, 1], [2, 0.42], [3, 0.2], [4, 0.09], [5, 0.04]].forEach(([mult, level], index) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    const peak = 0.17 * velocity * level;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz * mult * (1 + index * 0.0004), startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(peak * 0.28, startAt + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + length);
    osc.connect(gain);
    gain.connect(filter);
    osc.start(startAt);
    osc.stop(startAt + length + 0.05);
  });
}

function scheduleBell(context, out, hz, startAt, velocity) {
  [[2, 1], [4.02, 0.35]].forEach(([mult, level]) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    const peak = 0.05 * velocity * level;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz * mult, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.7);
    osc.connect(gain);
    gain.connect(out);
    osc.start(startAt);
    osc.stop(startAt + 1.75);
  });
}

function scheduleStringChord(context, out, chord, startAt, length) {
  chord.forEach((hz) => {
    [-7, 7].forEach((detune) => {
      const osc = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, startAt);
      osc.detune.value = detune;
      filter.type = 'lowpass';
      filter.frequency.value = 820;
      filter.Q.value = 0.4;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.011, startAt + 0.7);
      gain.gain.setValueAtTime(0.011, startAt + Math.max(0.8, length - 0.9));
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + length);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(startAt);
      osc.stop(startAt + length + 0.05);
    });
  });
}

function playWebAudioBirthday() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    throw new Error('Web Audio is not supported in this browser.');
  }
  const context = new AudioContextConstructor();
  try {
    context.resume();
    const master = context.createGain();
    const compressor = context.createDynamicsCompressor();
    const bus = context.createGain();
    const reverb = createReverb(context);
    const wet = context.createGain();
    wet.gain.value = 0.38;
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.exponentialRampToValueAtTime(0.9, context.currentTime + 0.4);
    bus.connect(master);
    bus.connect(reverb);
    reverb.connect(wet);
    wet.connect(master);
    master.connect(compressor);
    compressor.connect(context.destination);

    let cursor = context.currentTime + 0.25;
    HAPPY_BIRTHDAY_MELODY.forEach(([hz, beats, chord]) => {
      const startAt = cursor;
      const noteLen = Math.max(1.2, beats * BEAT_SEC + 1.1);
      schedulePianoNote(context, bus, hz, startAt, noteLen, 1);
      if (beats >= 1) scheduleBell(context, bus, hz, startAt, 1);
      if (chord) {
        const chordLen = beats * BEAT_SEC + 1.4;
        schedulePianoNote(context, bus, chord[0], startAt, chordLen, 0.55);
        scheduleStringChord(context, bus, chord, startAt, chordLen);
      }
      cursor += beats * BEAT_SEC;
    });

    master.gain.setValueAtTime(0.9, cursor + 0.4);
    master.gain.exponentialRampToValueAtTime(0.0001, cursor + 2.4);
    const totalSec = cursor - context.currentTime + 2.6;
    let stopped = false;
    return {
      durationMs: Math.round(totalSec * 1000) + 250,
      stop: () => {
        if (stopped) return;
        stopped = true;
        try {
          const now = context.currentTime;
          master.gain.cancelScheduledValues(now);
          master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
          master.gain.linearRampToValueAtTime(0.0001, now + 0.08);
        } catch {
          /* ignore */
        }
        window.setTimeout(() => context.close().catch(() => {}), 160);
      },
    };
  } catch (error) {
    context.close().catch(() => {});
    throw error;
  }
}

// songId / locale / name are accepted for API compatibility; the instrumental is the same for all.
export async function playBirthdaySong() {
  stopActivePlayback();
  const generation = playbackGeneration;
  const playback = playWebAudioBirthday();
  if (generation !== playbackGeneration) {
    playback.stop();
    const error = new Error('Playback was superseded by a newer request.');
    error.name = 'SupersededPlayback';
    throw error;
  }
  activePlayback = playback;
  return playback;
}

export function stopBirthdaySong() {
  stopActivePlayback();
}