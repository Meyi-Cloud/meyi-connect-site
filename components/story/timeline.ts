// The night, as data. Shared by the server-rendered chapters, the scroll controller and the 3D scene.
// No three.js import here, so it costs nothing in the initial bundle.
//
// `s` is the story position: 0 at the first chapter, CHAPTERS - 1 at the last. Scrolling sets it.

export const TICKS = ['On watch', 'Alarms', 'One incident', 'Investigate', 'Root cause', 'Security', 'Cost', 'Morning'] as const;
export const CHAPTERS = TICKS.length;

/** Clock time for each chapter, in minutes after midnight (02:04 ... 08:00). */
export const TIMES = [124, 126, 127, 129, 131, 240, 360, 480];

/** Page colour behind the canvas, by story position: navy night, a blue dawn, then white daylight. */
export const SKY: [number, string][] = [
  [0, '#071a49'], [4, '#071a49'], [5, '#0a2463'], [6, '#1c4aa3'], [6.35, '#1c4aa3'], [6.75, '#e6eefb'], [7, '#edf3fc'],
];
/** From this story position on, text and header switch to navy ink. */
export const DAY_AT = 6.55;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);
/** 0 before a, 1 after b, smooth in between. */
export const ramp = (s: number, a: number, b: number) => ease(clamp((s - a) / (b - a)));
/** Rises over a..b, falls over c..d. */
export const bump = (s: number, a: number, b: number, c: number, d: number) => ramp(s, a, b) * (1 - ramp(s, c, d));

const hex = (h: string, i: number) => parseInt(h.substr(i, 2), 16);
export const mixHex = (a: string, b: string, t: number) =>
  '#' + [1, 3, 5].map(i => Math.round(mix(hex(a, i), hex(b, i), t)).toString(16).padStart(2, '0')).join('');

export function skyAt(s: number) {
  for (let i = 1; i < SKY.length; i++) {
    if (s <= SKY[i][0]) {
      const [a, c] = SKY[i - 1], [b, d] = SKY[i];
      return mixHex(c, d, (s - a) / (b - a));
    }
  }
  return SKY[SKY.length - 1][1];
}

export function clockAt(s: number) {
  const k = Math.min(CHAPTERS - 2, Math.floor(s));
  const m = Math.round(mix(TIMES[k], TIMES[k + 1], s - k));
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
