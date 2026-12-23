/**
 * tones.ts — the six Vietnamese tones, and the one data source behind the design.
 *
 * "Long" is a real word in all six tones, and the site has six sections, so each
 * section takes a tone. The pitch contour drives everything that shows it: the
 * hero ribbon, the section edges, the mini plots and the synthesised voice.
 * Pitch uses the linguists' 1 (low) to 5 (high) scale.
 */
import type { Lang } from '../i18n/strings';

export type ToneId = 'ngang' | 'huyen' | 'sac' | 'hoi' | 'nga' | 'nang';

export interface Contour {
  /** SAMPLES pitch values, first half before the glottal break, second half after */
  pitch: number[];
  /** width of the break, as a share of the contour */
  gap: number;
  /** where the voice stops, as a share of the full length */
  end: number;
}

/** Mark outline from Phudu Black; units are 1/1000 em, `x`/`top` place it over the O of LONG */
export interface MarkShape { d: string; w: number; h: number; x: number; top: number }

export interface Tone extends Contour {
  id: ToneId;
  word: string;
  /** Vietnamese name of the tone */
  name: string;
  /** id of the section on the home page */
  section: string;
  label: Record<Lang, string>;
  meaning: Record<Lang, string>;
  note: Record<Lang, string>;
  mark: MarkShape | null;
}

export const SAMPLES = 24;
const HALF = SAMPLES / 2;
const O_LEFT = 378; // advance width of the L

const sample = (f: (t: number) => number) => Array.from({ length: SAMPLES }, (_, i) => f(i / (SAMPLES - 1)));

export const TONES: Tone[] = [
  {
    id: 'ngang', word: 'Long', name: 'ngang', section: 'about',
    label: { en: 'About', vi: 'Giới thiệu' },
    meaning: { en: 'dragon', vi: 'rồng' },
    note: { en: 'Level tone, no mark. Also my name.', vi: 'Thanh ngang, không dấu. Cũng là tên tôi.' },
    pitch: sample(() => 3), gap: 0, end: 1, mark: null,
  },
  {
    id: 'huyen', word: 'Lòng', name: 'huyền', section: 'experience',
    label: { en: 'Experience', vi: 'Kinh nghiệm' },
    meaning: { en: 'heart', vi: 'tấm lòng' },
    note: { en: 'Falling tone, so this reads from now down to 2019.', vi: 'Dấu huyền đi xuống, nên đọc từ hiện tại về 2019.' },
    pitch: sample((t) => 3 - 2 * t ** 0.8), gap: 0, end: 1,
    mark: { d: 'M9 0Q51 26 107 42Q163 59 218 66Q272 74 310 74V118Q283 118 242 116Q202 113 157 107Q112 101 70 90Q29 80 0 64V2Z', w: 310, h: 118, x: O_LEFT + 87, top: 863 },
  },
  {
    id: 'sac', word: 'Lóng', name: 'sắc', section: 'skills',
    label: { en: 'Skills', vi: 'Kỹ năng' },
    meaning: { en: 'slang', vi: 'tiếng lóng' },
    note: { en: 'Every trade has its slang. The heavier the word, the better I know it.', vi: 'Nghề nào cũng có tiếng lóng. Chữ càng đậm, tôi dùng càng vững.' },
    pitch: sample((t) => 2.6 + 2.4 * t ** 1.7), gap: 0, end: 1,
    mark: { d: 'M301 0 310 2V64Q281 80 240 90Q198 101 153 107Q108 113 68 116Q27 118 0 118V74Q38 74 92 66Q147 59 203 42Q259 26 301 0Z', w: 310, h: 118, x: O_LEFT + 87, top: 863 },
  },
  {
    id: 'hoi', word: 'Lỏng', name: 'hỏi', section: 'research',
    label: { en: 'Research', vi: 'Nghiên cứu' },
    meaning: { en: 'loose', vi: 'chưa chặt' },
    note: { en: 'The name of this tone, hỏi, also means "to ask".', vi: 'Dấu hỏi, vì nghiên cứu nào cũng bắt đầu từ một câu hỏi.' },
    pitch: sample((t) => 1 + 2.4 * Math.abs(2 * t - 1) ** 1.6), gap: 0, end: 1,
    mark: { d: 'M0 23Q9 15 25 8Q41 0 65 0Q95 0 113 16Q131 31 133 55Q135 80 125 98Q115 115 94 129Q81 137 76 144Q70 152 70 157H33Q33 143 37 133Q41 123 55 110Q66 101 70 92Q75 84 74 73Q73 62 67 55Q61 48 47 48Q37 48 26 54Q15 59 8 67H0Z', w: 133, h: 157, x: O_LEFT + 131, top: 896 },
  },
  {
    id: 'nga', word: 'Lõng', name: 'ngã', section: 'work',
    label: { en: 'Projects', vi: 'Dự án' },
    meaning: { en: 'adrift', vi: 'chơ vơ' },
    note: { en: 'The voice breaks, then climbs. These are things I let out into the world.', vi: 'Giọng gãy rồi vút lên. Đây là những thứ tôi đã thả ra ngoài đời.' },
    pitch: sample((t) => (t < 0.5 ? 3 + 1.2 * Math.sin(t * 2 * Math.PI) : 2.2 + 2.8 * (2 * t - 1) ** 1.2)), gap: 0.04, end: 1,
    mark: { d: 'M157 71Q102 56 65 61Q28 65 9 79H0V35Q11 25 31 15Q51 4 83 1Q115 -3 160 9Q215 22 250 21Q286 19 305 6H314V49Q303 59 284 70Q264 80 234 82Q203 84 157 71Z', w: 314, h: 83, x: O_LEFT + 95, top: 822 },
  },
  {
    id: 'nang', word: 'Lọng', name: 'nặng', section: 'contact',
    label: { en: 'Contact', vi: 'Liên hệ' },
    meaning: { en: 'parasol', vi: 'cái lọng' },
    note: { en: 'Short, heavy, and done. There is room for one more under it.', vi: 'Ngắn, nặng, dứt khoát. Dưới lọng này vẫn còn chỗ.' },
    pitch: sample((t) => 3 - 2 * t ** 1.4), gap: 0, end: 0.55,
    mark: { d: 'M0 0H190V56H0Z', w: 190, h: 56, x: O_LEFT + 122, top: -52 },
  },
];

export const toneById = (id: ToneId): Tone => TONES.find((t) => t.id === id)!;

/** Position (0 to 1) of sample `i` along the contour, skipping the break. */
export function sampleX(i: number, { gap, end }: Pick<Contour, 'gap' | 'end'>): number {
  return end * ((i / (SAMPLES - 1)) * (1 - gap) + (i < HALF ? 0 : gap));
}

/** SVG path of a contour in a w × h box; pitch 5 is the top edge, 1 the bottom. */
export function contourPath(c: Contour, w: number, h: number): string {
  return c.pitch
    .map((p, i) => {
      const move = i === 0 || (i === HALF && c.gap > 0.005);
      return `${move ? 'M' : 'L'}${(sampleX(i, c) * w).toFixed(1)} ${(h - ((p - 1) / 4) * h).toFixed(1)}`;
    })
    .join('');
}

/** Closed shape under the contour: the top edge of a section. The break becomes a cliff. */
export function edgePath(c: Contour, w: number, h: number): string {
  return `${contourPath({ ...c, gap: 0 }, w, h)}V${h}H0Z`;
}

/** Resample a freehand stroke (x 0 to 1, pitch) to SAMPLES evenly spaced pitches. */
export function resample(points: { x: number; pitch: number }[]): number[] {
  const sorted = [...points].sort((a, b) => a.x - b.x);
  const x0 = sorted[0].x;
  const span = sorted[sorted.length - 1].x - x0 || 1;
  let j = 0;
  return sample((t) => {
    const x = x0 + t * span;
    while (j < sorted.length - 2 && sorted[j + 1].x < x) j++;
    const a = sorted[j];
    const b = sorted[j + 1] ?? a;
    const k = b.x === a.x ? 0 : Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
    return a.pitch + (b.pitch - a.pitch) * k;
  });
}

/** Shapes people draw, scaled 0 to 1. A drawn ngã is a tilde, not its true contour. */
const DRAWN: [ToneId, number[]][] = [
  ['huyen', sample((t) => 1 - t)],
  ['sac', sample((t) => t)],
  ['hoi', sample((t) => Math.abs(2 * t - 1))],
  ['hoi', sample((t) => 1 - Math.abs(2 * t - 1))],
  ['nga', sample((t) => 0.5 + 0.5 * Math.sin(t * 2 * Math.PI))],
  ['nga', sample((t) => 0.5 - 0.5 * Math.sin(t * 2 * Math.PI))],
];

/** Which tone was drawn? `span` is the stroke's width as a share of the staff. */
export function classifyStroke(pitch: number[], span: number): ToneId {
  const min = Math.min(...pitch);
  const range = Math.max(...pitch) - min;
  if (range < 0.7) return 'ngang';
  const shape = pitch.map((p) => (p - min) / range);
  let best: ToneId = 'ngang';
  let bestError = Infinity;
  for (const [id, template] of DRAWN) {
    const error = template.reduce((sum, v, i) => sum + (v - shape[i]) ** 2, 0);
    if (error < bestError) [best, bestError] = [id, error];
  }
  return best === 'huyen' && span < 0.22 ? 'nang' : best;
}
