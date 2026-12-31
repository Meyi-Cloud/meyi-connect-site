// Rendering quality by device. The scene starts at a tier picked from device hints, then steps down
// if the measured frame time is too slow (see FrameWatch).

export type Tier = 'low' | 'mid' | 'high';

export type Quality = {
  tier: Tier;
  forced: boolean;      // tier set by ?q= for testing: no automatic step-down, draw stats exposed
  dpr: number;          // max device pixel ratio
  antialias: boolean;
  shadows: boolean;
  shadowSize: number;
  spotlights: boolean;  // a SpotLight under each agent (costly per pixel); without it, a cheap light pool on the ground
  detail: number;       // curve segment multiplier
};

const TIERS: Record<Tier, Omit<Quality, 'tier' | 'dpr' | 'forced'> & { dpr: number }> = {
  high: { dpr: 1.75, antialias: true, shadows: true, shadowSize: 2048, spotlights: true, detail: 1 },
  // Mid (most phones): no SpotLights. Three per-pixel lights cost about a quarter of the frame; a glowing pool on the
  // ground under each agent stands in for them (actors.ts).
  mid: { dpr: 1.5, antialias: true, shadows: true, shadowSize: 1024, spotlights: false, detail: 0.75 },
  low: { dpr: 1, antialias: false, shadows: false, shadowSize: 512, spotlights: false, detail: 0.5 },
};

export function pickTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency || 4, mem = nav.deviceMemory ?? 8;
  const small = Math.min(screen.width, screen.height) < 600 || innerWidth < 821;
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (nav.connection?.saveData || cores <= 4 || mem <= 3) return 'low';
  if (small || coarse || cores <= 6 || mem <= 4) return 'mid';
  return 'high';
}

/** For testing on real devices: add ?q=low|mid|high to the URL to force a tier. A forced tier never steps down. */
export function quality(): Quality {
  const forced = new URLSearchParams(location.search).get('q') as Tier | null;
  const isForced = !!forced && forced in TIERS;
  const tier = isForced ? forced! : pickTier();
  return { tier, forced: isForced, ...TIERS[tier], dpr: Math.min(devicePixelRatio || 1, TIERS[tier].dpr) };
}

/**
 * Watches frame times while the story animates. After a warm-up, if the average frame takes longer
 * than the budget, calls `onSlow` once per step (first lower the pixel ratio, then switch off shadows).
 */
export class FrameWatch {
  private times: number[] = [];
  private last = 0;
  private steps = 0;
  constructor(private onSlow: (step: number) => void, private budgetMs = 1000 / 45, private maxSteps = 2) {}
  tick(now: number) {
    if (this.steps >= this.maxSteps) return;
    if (this.last && now - this.last < 250) this.times.push(now - this.last); // ignore gaps (tab hidden, scrolled away)
    this.last = now;
    if (this.times.length < 90) return;
    const avg = this.times.slice(20).reduce((a, b) => a + b, 0) / (this.times.length - 20);
    this.times = [];
    if (avg > this.budgetMs) this.onSlow(++this.steps);
  }
  reset() { this.last = 0; }
}
