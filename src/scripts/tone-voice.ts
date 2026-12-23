/** tone-voice.ts — sings a tone: a sawtooth through three vowel formants, pitched by the contour. */
import { SAMPLES, sampleX, type Contour } from '../data/tones';

const FORMANTS: [frequency: number, q: number, gain: number][] = [[570, 7, 1], [840, 9, 0.55], [2410, 14, 0.12]];
const LOW_HZ = 95;
export const TONE_SECONDS = 0.7;

let audio: AudioContext | undefined;

/** Must be called from a user gesture the first time, or browsers keep it silent. */
export function sing(contour: Contour): void {
  audio ??= new AudioContext();
  void audio.resume();
  const start = audio.currentTime + 0.03;
  const voice = audio.createOscillator();
  const level = audio.createGain();
  voice.type = 'sawtooth';
  level.gain.setValueAtTime(0, start);
  level.gain.linearRampToValueAtTime(0.5, start + 0.05);

  const at = (i: number) => start + sampleX(i, contour) * TONE_SECONDS;
  contour.pitch.forEach((pitch, i) => {
    // 5 pitch levels span one octave
    voice.frequency.linearRampToValueAtTime(LOW_HZ * 2 ** ((pitch - 1) / 4), at(i));
  });
  voice.frequency.setValueAtTime(LOW_HZ * 2 ** ((contour.pitch[0] - 1) / 4), start);
  if (contour.gap > 0) {
    level.gain.setValueAtTime(0.5, at(SAMPLES / 2 - 1));
    level.gain.linearRampToValueAtTime(0, at(SAMPLES / 2 - 1) + 0.02);
    level.gain.setValueAtTime(0, at(SAMPLES / 2) - 0.01);
    level.gain.linearRampToValueAtTime(0.5, at(SAMPLES / 2) + 0.02);
  }
  const stop = at(SAMPLES - 1);
  level.gain.setValueAtTime(0.5, stop - 0.02);
  level.gain.linearRampToValueAtTime(0, stop + 0.07);

  for (const [frequency, q, gain] of FORMANTS) {
    const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency, Q: q });
    voice.connect(filter).connect(new GainNode(audio, { gain })).connect(level);
  }
  level.connect(audio.destination);
  voice.start(start);
  voice.stop(stop + 0.1);
}
