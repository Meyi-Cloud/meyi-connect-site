// Pricing pictures: one block per AWS account, drawn as isometric SVG at build time.
// (The prototype drew these with a second WebGL context in the browser; SVG costs no JavaScript.)
// Every picture shares one scale and one viewBox, anchored bottom-left, so blocks are the same size across plans.

type Block = [x: number, y: number, z: number, colour: number];

const COLOURS = ['#0a2463', '#163d8f', '#3f6fd6', '#ff6b35']; // navy, blue, light blue, orange (the account you start with)
const GAP_XZ = 1.14, GAP_Y = 1.1, C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6);

const LAYOUTS: Record<string, Block[]> = {
  Free: [[0, 0, 0, 3]],
  Basic: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 0]].map(([x, y, z], i) => [x - 0.5, y, z - 0.5, i === 4 ? 3 : 1 + (i % 2)]),
  Pro: (() => {
    const out: Block[] = []; let i = 0;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) {
      if (i < 20 && !(y === 2 && x + z > 0) && !(y === 1 && x === 2 && z === 2)) { out.push([x - 1, y, z - 1, i === 17 ? 3 : (x + y + z) % 3]); i++; }
    }
    out.push([2, 0, -1, 1], [2, 0, 0, 1]);
    return out;
  })(),
  Advanced: (() => {
    const out: Block[] = [];
    for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) {
      const h = Math.max(1, 6 - x - z + ((x * 3 + z * 5) % 2));
      for (let y = 0; y < h; y++) out.push([x - 2, y, z - 2, x === 0 && z === 0 && y === h - 1 ? 3 : (x + y * 2 + z) % 3]);
    }
    return out;
  })(),
};

const P = (x: number, y: number, z: number): [number, number] => [(x - z) * C, (x + z) * S - y];

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + ch.map(c => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)).toString(16).padStart(2, '0')).join('');
}

function faces(blocks: Block[]) {
  const sorted = [...blocks].sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  return sorted.map(([bx, by, bz, c]) => {
    const X = bx * GAP_XZ, Y = by * GAP_Y, Z = bz * GAP_XZ, u = 1;
    const poly = (pts: number[][]) => pts.map(p => P(p[0], p[1], p[2]).map(v => v.toFixed(3)).join(',')).join(' ');
    return {
      top: poly([[X, Y + u, Z], [X + u, Y + u, Z], [X + u, Y + u, Z + u], [X, Y + u, Z + u]]),
      right: poly([[X + u, Y, Z], [X + u, Y + u, Z], [X + u, Y + u, Z + u], [X + u, Y, Z + u]]),
      left: poly([[X, Y, Z + u], [X + u, Y, Z + u], [X + u, Y + u, Z + u], [X, Y + u, Z + u]]),
      c: COLOURS[c],
    };
  });
}

// One frame for all four pictures: as wide and tall as the largest, anchored bottom-left.
const bounds = (blocks: Block[]) => {
  const pts = blocks.flatMap(([x, y, z]) => {
    const X = x * GAP_XZ, Y = y * GAP_Y, Z = z * GAP_XZ;
    return [P(X, Y, Z + 1), P(X + 1, Y + 1, Z), P(X, Y + 1, Z), P(X + 1, Y, Z + 1), P(X + 1, Y, Z)];
  });
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};
const ALL = Object.fromEntries(Object.entries(LAYOUTS).map(([k, b]) => [k, bounds(b)]));
const FRAME_W = Math.max(...Object.values(ALL).map(b => b.maxX - b.minX)) + 0.2;
const FRAME_H = Math.max(...Object.values(ALL).map(b => b.maxY - b.minY)) + 0.2;

export default function PlanBlocks({ plan }: { plan: keyof typeof LAYOUTS | string }) {
  const blocks = LAYOUTS[plan]; if (!blocks) return null;
  const b = ALL[plan];
  const vx = b.minX - 0.1, vy = b.maxY + 0.1 - FRAME_H;
  return (
    <svg className="blocks" preserveAspectRatio="xMinYMax meet" viewBox={`${vx.toFixed(3)} ${vy.toFixed(3)} ${FRAME_W.toFixed(3)} ${FRAME_H.toFixed(3)}`} aria-hidden="true" focusable="false">
      {faces(blocks).map((f, i) => (
        <g key={i} strokeLinejoin="round" strokeWidth="0.02">
          <polygon points={f.left} fill={f.c} stroke={f.c} />
          <polygon points={f.right} fill={shade(f.c, -0.28)} stroke={shade(f.c, -0.28)} />
          <polygon points={f.top} fill={shade(f.c, 0.22)} stroke={shade(f.c, 0.22)} />
        </g>
      ))}
    </svg>
  );
}
