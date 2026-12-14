// Growth gems: a prototype of the marks that show how established an article is.
// Each concept draws the same three stages. Form follows certainty, as in the brand:
// a sprout is wavy and organic, a sapling is a softened polytope, an evergreen is crisp.
import { getGrowth, stageLabels } from '../../lib/growth';

export const palettes = {
  grove: {
    label: 'grove',
    sprout: { hi: '#efffc2', mid: '#a8dc4f', lo: '#4f8f22' },
    sapling: { hi: '#c4f7e2', mid: '#36bd95', lo: '#146b57' },
    evergreen: { hi: '#8fd9a4', mid: '#1f6e42', lo: '#0a3320' },
  },
  pearl: {
    label: 'pearl',
    sprout: { hi: '#ffe6ef', mid: '#f49fbf', lo: '#b8507c' },
    sapling: { hi: '#efe5ff', mid: '#ad92f0', lo: '#5b44a6' },
    evergreen: { hi: '#dcfbff', mid: '#4fc0dc', lo: '#1c5c86' },
  },
  rosepine: {
    label: 'rosé pine',
    sprout: { hi: '#ffe7bd', mid: '#ea9d34', lo: '#97561a' },
    sapling: { hi: '#d4f1f4', mid: '#56949f', lo: '#245a64' },
    evergreen: { hi: '#d2c4f0', mid: '#4a6fa5', lo: '#1f2f5c' },
  },
};


// Thin-film colours, after the pearl in material-tiles: pink, lavender, cyan, mint, gold.
const FILM = ['#ff9ec7', '#c9a8ff', '#8fe3ff', '#b6ffd8', '#ffe39a', '#ff9ec7'];

const state = { concept: 'plant', palette: 'grove', motion: true, samples: true };
let uid = 0;

/* ---------- small geometry and colour helpers ---------- */

const f = (n) => Math.round(n * 100) / 100;
const pt = ([x, y]) => `${f(x)},${f(y)}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => {
  const A = rgb(a);
  const B = rgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
};
const shade = (pal, t) => (t < 0.5 ? mix(pal.lo, pal.mid, t * 2) : mix(pal.mid, pal.hi, (t - 0.5) * 2));
const LIGHT = [-0.6, -0.8];
const lit = (pts) => {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const len = Math.hypot(cx, cy) || 1;
  return 0.5 + 0.5 * ((cx / len) * LIGHT[0] + (cy / len) * LIGHT[1]);
};
const polygon = (n, r, rot = -Math.PI / 2) =>
  Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * Math.PI * 2;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
const closed = (pts) => `M${pts.map(pt).join('L')}Z`;

function rounded(pts, rad) {
  let d = '';
  pts.forEach((p, i) => {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const next = pts[(i + 1) % pts.length];
    const toward = (q) => {
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const len = Math.hypot(dx, dy);
      const k = Math.min(rad, len / 2) / len;
      return [p[0] + dx * k, p[1] + dy * k];
    };
    d += `${i ? 'L' : 'M'}${pt(toward(prev))}Q${pt(p)} ${pt(toward(next))}`;
  });
  return `${d}Z`;
}

// A closed Catmull-Rom curve through the points, as cubic Béziers.
function curve(pts) {
  const n = pts.length;
  let d = `M${pt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return `${d}Z`;
}

function blob(r, amp, phase, cy = 0) {
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    const rr = r * (1 + amp * (0.6 * Math.sin(3 * a + phase) + 0.4 * Math.sin(2 * a - 1.3 * phase)));
    return [rr * Math.cos(a), cy + rr * Math.sin(a) * 1.04];
  });
  return curve(pts);
}

// The outline slowly undulates while it is uncertain.
function wobble(r, amp, cy) {
  const frames = [0, 1, 2, 3, 4, 5, 6].map((k) => blob(r, amp, (k / 6) * Math.PI * 2, cy));
  return { d: frames[0], animate: `<animate attributeName="d" dur="7s" repeatCount="indefinite" values="${frames.join(';')}"/>` };
}

const star = (x, y, s) =>
  `M${f(x)},${f(y - s)}Q${f(x)},${f(y)} ${f(x + s)},${f(y)}Q${f(x)},${f(y)} ${f(x)},${f(y + s)}Q${f(x)},${f(y)} ${f(x - s)},${f(y)}Q${f(x)},${f(y)} ${f(x)},${f(y - s)}Z`;

/* ---------- shared layers ---------- */

function defs(id, pal) {
  const film = FILM.map((c, i) => `<stop offset="${f(i / (FILM.length - 1))}" stop-color="${c}"/>`).join('');
  return `<defs>
    <radialGradient id="${id}b" cx="0.34" cy="0.28" r="0.85">
      <stop offset="0" stop-color="${pal.hi}"/><stop offset="0.45" stop-color="${pal.mid}"/><stop offset="1" stop-color="${pal.lo}"/>
    </radialGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1">${film}
      <animateTransform attributeName="gradientTransform" type="rotate" from="0 0.5 0.5" to="360 0.5 0.5" dur="9s" repeatCount="indefinite"/>
    </linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>`;
}

// Iridescence and a glint that sweeps across on hover, both kept inside the outline.
function sheen(id, clipShape, film) {
  return `<clipPath id="${id}c">${clipShape}</clipPath>
    <g clip-path="url(#${id}c)">
      <rect x="-12" y="-12" width="24" height="24" fill="url(#${id}f)" opacity="${film}" style="mix-blend-mode:soft-light"/>
      <rect class="glint" x="-20" y="-14" width="7" height="28" fill="url(#${id}g)" transform="rotate(20)"/>
    </g>`;
}

function sparkles(count, spots) {
  return spots
    .slice(0, count)
    .map(
      ([x, y, s], i) =>
        `<path class="spark" d="${star(x, y, s)}" fill="#fff"><animate attributeName="opacity" dur="${3 + i * 0.7}s" begin="${i * 0.9}s" repeatCount="indefinite" values="0;0;1;0;0" keyTimes="0;0.55;0.7;0.85;1"/></path>`,
    )
    .join('');
}

/* ---------- concept: certainty (wavy outline to exact polytope) ---------- */

const certainty = {
  sprout(g, pal, id) {
    const w = wobble(8, 0.16 * (1 - 0.7 * g.certainty), 0.6);
    return `${defs(id, pal)}
      <path d="${w.d}" fill="url(#${id}b)">${w.animate}</path>
      <ellipse cx="-2.8" cy="-2.6" rx="2.4" ry="1.4" fill="#fff" opacity="0.75" transform="rotate(-32 -2.8 -2.6)"/>
      <circle cx="3" cy="4" r="0.9" fill="#fff" opacity="0.35"/>
      ${sheen(id, `<path d="${w.d}">${w.animate}</path>`, 0.2)}`;
  },
  sapling(g, pal, id) {
    const outer = polygon(6, 10.2);
    const table = polygon(6, 4.8);
    const facets = outer
      .map((o, i) => {
        const quad = [o, outer[(i + 1) % 6], table[(i + 1) % 6], table[i]];
        return `<path d="${closed(quad)}" fill="${shade(pal, 0.15 + 0.7 * lit(quad))}"/>`;
      })
      .join('');
    const shape = rounded(outer, 4 * (1 - 0.6 * g.certainty) + 0.8);
    return `${defs(id, pal)}
      <clipPath id="${id}o"><path d="${shape}"/></clipPath>
      <g clip-path="url(#${id}o)">${facets}<path d="${closed(table)}" fill="url(#${id}b)"/>
        <path d="${closed(table)}" fill="${pal.hi}" opacity="0.25"/></g>
      ${sheen(id, `<path d="${shape}"/>`, 0.25)}
      <path d="${shape}" fill="none" stroke="${pal.hi}" stroke-width="0.5" opacity="0.6"/>`;
  },
  evergreen(g, pal, id) {
    const n = 8 + 2 * Math.min(g.major - 1, 4);
    const outer = polygon(n, 11);
    const table = polygon(n, 5.6, -Math.PI / 2 + Math.PI / n);
    let facets = '';
    for (let i = 0; i < n; i++) {
      const bezel = [outer[i], outer[(i + 1) % n], table[i]];
      const starTri = [table[(i - 1 + n) % n], table[i], outer[i]];
      facets += `<path d="${closed(bezel)}" fill="${shade(pal, 0.1 + 0.75 * lit(bezel))}"/>`;
      facets += `<path d="${closed(starTri)}" fill="${shade(pal, 0.3 + 0.65 * lit(starTri))}"/>`;
    }
    const tableShade = `<path d="${closed(table)}" fill="url(#${id}b)"/>`;
    return `${defs(id, pal)}${facets}${tableShade}
      ${sheen(id, `<path d="${closed(outer)}"/>`, 0.38)}
      <path d="${closed(outer)}" fill="none" stroke="${pal.hi}" stroke-width="0.45" stroke-linejoin="miter" opacity="0.75"/>
      ${sparkles(1, [[-4.2, -5.4, 2.4]])}`;
  },
};

/* ---------- concept: botanical (a seedling grows into a faceted tree) ---------- */

function leaf(x, y, len, angle, pal, i) {
  const w = len * 0.42;
  const d = `M0,0 Q${f(len * 0.5)},${f(-w)} ${f(len)},0 Q${f(len * 0.5)},${f(w)} 0,0Z`;
  return `<path d="${d}" fill="${shade(pal, 0.45 + (i % 2) * 0.3)}" transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)})"/>`;
}

const botanical = {
  sprout(g, pal, id) {
    const sway = `<animateTransform attributeName="transform" type="rotate" dur="4.5s" repeatCount="indefinite" values="-5 0 5;5 0 5;-5 0 5"/>`;
    return `${defs(id, pal)}
      <ellipse cx="0" cy="7.4" rx="5" ry="3.2" fill="url(#${id}b)"/>
      <ellipse cx="-1.6" cy="6.4" rx="1.4" ry="0.7" fill="#fff" opacity="0.5"/>
      <g>${sway}
        <path d="M0,5 C0,2 -0.4,-0.6 0,-3" fill="none" stroke="${pal.mid}" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M0,-3 C-1.6,-3.2 -6.2,-3 -8,-7.6 C-3.8,-8.8 -0.6,-6.6 0,-3Z" fill="${pal.mid}"/>
        <path d="M0,-3 C1.8,-3.6 6.4,-4.4 8.4,-9.4 C3.8,-10.2 0.6,-7.2 0,-3Z" fill="${pal.hi}"/>
      </g>`;
  },
  sapling(g, pal, id) {
    const count = Math.min(1 + g.minor, 7);
    let leaves = '';
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const y = 5 - t * 13;
      const side = i % 2 ? 1 : -1;
      const len = 8 - t * 3;
      leaves += leaf(0, y, len, side > 0 ? -35 : 215, pal, i);
    }
    return `${defs(id, pal)}
      <ellipse cx="0" cy="10" rx="6" ry="1.6" fill="${pal.lo}" opacity="0.35"/>
      <path d="M0,10 C0,4 0.5,-3 0,-10" fill="none" stroke="${pal.lo}" stroke-width="1.3" stroke-linecap="round"/>
      ${leaves}
      ${leaf(0, -9.6, 3.2, -90, pal, 1)}`;
  },
  evergreen(g, pal, id) {
    const tiers = Math.min(2 + g.major, 5);
    let tri = '';
    let clip = '';
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const base = 7 - t * 11.5;
      const half = 9.4 - t * 5.2;
      const apex = base - 7.2 + t * 1.6;
      const left = [[0, apex], [-half, base], [0, base]];
      const right = [[0, apex], [0, base], [half, base]];
      tri += `<path d="${closed(left)}" fill="${shade(pal, 0.62 - t * 0.05 + i * 0.06)}"/>`;
      tri += `<path d="${closed(right)}" fill="${shade(pal, 0.2 + i * 0.05)}"/>`;
      clip += `<path d="${closed([[0, apex], [-half, base], [half, base]])}"/>`;
    }
    return `${defs(id, pal)}
      <rect x="-1.3" y="6" width="2.6" height="4.6" fill="${pal.lo}"/>
      ${tri}
      ${sheen(id, clip, 0.35)}
      ${sparkles(1, [[0, -10.4, 2.4]])}`;
  },
};

/* ---------- concept: crystal (dewdrop, quartz point, two polytopes combined) ---------- */

function quartz(pal) {
  const faces = [
    [[[-4.6, 10], [-1.8, 10.8], [-1.8, -2.2], [-4.6, -1]], 0.72],
    [[[-1.8, 10.8], [1.8, 10.8], [1.8, -2.2], [-1.8, -2.2]], 0.5],
    [[[1.8, 10.8], [4.6, 10], [4.6, -1], [1.8, -2.2]], 0.22],
    [[[-4.6, -1], [-1.8, -2.2], [0, -10.6]], 0.92],
    [[[-1.8, -2.2], [1.8, -2.2], [0, -10.6]], 0.7],
    [[[1.8, -2.2], [4.6, -1], [0, -10.6]], 0.4],
  ];
  return faces
    .map(([p, t]) => `<path d="${closed(p)}" fill="${shade(pal, t)}" stroke="${shade(pal, t)}" stroke-width="0.9" stroke-linejoin="round"/>`)
    .join('');
}

const crystal = {
  sprout(g, pal, id) {
    const drop = 'M0,-9.6 C2.6,-5.4 7.2,-1.2 7.2,3.2 C7.2,7.3 4,10.2 0,10.2 C-4,10.2 -7.2,7.3 -7.2,3.2 C-7.2,-1.2 -2.6,-5.4 0,-9.6Z';
    const amp = f(0.05 * (1 - 0.6 * g.certainty));
    const jelly = `<animateTransform attributeName="transform" type="scale" dur="3.6s" repeatCount="indefinite" values="1 1;${1 + amp} ${1 - amp};${1 - amp} ${1 + amp};1 1"/>`;
    return `${defs(id, pal)}
      <g>${jelly}<path d="${drop}" fill="url(#${id}b)"/>
        <ellipse cx="-2.6" cy="0.6" rx="1.6" ry="3" fill="#fff" opacity="0.7" transform="rotate(18 -2.6 0.6)"/>
        <circle cx="3.4" cy="6" r="1" fill="#fff" opacity="0.35"/></g>`;
  },
  sapling(g, pal, id) {
    const extra =
      (g.minor >= 3 ? `<g transform="translate(-6.4 5) rotate(-28) scale(0.5)">${quartz(pal)}</g>` : '') +
      (g.minor >= 6 ? `<g transform="translate(6.6 5.6) rotate(30) scale(0.42)">${quartz(pal)}</g>` : '');
    const main = `<g transform="translate(0 0.4) scale(0.9)">${quartz(pal)}</g>`;
    return `${defs(id, pal)}${extra}${main}
      ${sheen(id, `<path d="M-4.2,9.4 L-4.2,-1.3 L0,-9.2 L4.2,-1.3 L4.2,9.4Z"/>`, 0.35)}`;
  },
  evergreen(g, pal, id) {
    const R = 11;
    const P = polygon(6, R);
    const H = polygon(6, R / Math.sqrt(3), -Math.PI / 2 + Math.PI / 6);
    let faces = '';
    for (let k = 0; k < 6; k++) {
      const a = H[(k - 1 + 6) % 6];
      const b = H[k];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const l = [P[k], a, m];
      const r = [P[k], m, b];
      faces += `<path d="${closed(l)}" fill="${shade(pal, 0.25 + 0.6 * lit(l))}"/>`;
      faces += `<path d="${closed(r)}" fill="${shade(pal, 0.12 + 0.5 * lit(r))}"/>`;
      const inner = [[0, 0], H[(k - 1 + 6) % 6], H[k]];
      faces += `<path d="${closed(inner)}" fill="${shade(pal, (k % 2 ? 0.35 : 0.75) * 0.6 + 0.3 * lit(inner))}"/>`;
    }
    const outline = closed(P.flatMap((p, k) => [p, H[k]]));
    return `${defs(id, pal)}${faces}
      ${sheen(id, `<path d="${outline}"/>`, 0.38)}
      <path d="${outline}" fill="none" stroke="${pal.hi}" stroke-width="0.45" stroke-linejoin="miter" opacity="0.7"/>
      ${sparkles(1, [[-3.6, -6.4, 2.4]])}`;
  },
};

const svgConcepts = { certainty, botanical, crystal };

/* ---------- 3D concepts: raymarched, with thin-film iridescence ---------- */
// One program draws two scenes. kind 0 is the faceted gem; kind 1 is the plant:
// a seed with two cotyledons, a sapling with leaves set at the golden angle, and a
// fir of six-fold whorls of needle fronds. Each moves a little at rest and turns while hovered.

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform float t, spin, kind, stage, cert, rings, px;
uniform vec3 hi, mid, lo;
const float TILT = 0.14;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float sdOct(vec3 p, float s){ p = abs(p); return (p.x + p.y + p.z - s) * 0.57735027; }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdEllipsoid(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
float sdVesica(vec2 p, float r, float d){
  p = abs(p); float b = sqrt(r * r - d * d);
  return ((p.y - b) * d > p.x * b) ? length(p - vec2(0.0, b)) : length(p - vec2(-d, 0.0)) - r;
}

// A leaf from its base, pointing at azimuth az and elevation el: a thin, cupped vesica.
float leaf(vec3 p, vec3 base, float az, float el, float L, float W){
  vec3 q = p - base;
  q.xz = rot(az) * q.xz;
  q.xy = rot(el) * q.xy;
  q.x -= L * 0.5;
  q.y -= 0.5 * q.z * q.z / W - 0.1 * q.x * q.x / L;
  float b = L * 0.5, w = W * 0.5;
  float r = (b * b / w + w) * 0.5, d = (b * b / w - w) * 0.5;
  vec2 e = vec2(sdVesica(vec2(q.z, q.x), r, d), abs(q.y) - 0.018);
  return min(max(e.x, e.y), 0.0) + length(max(e, 0.0)) - 0.008;
}

vec2 un(vec2 a, vec2 b){ return a.x < b.x ? a : b; }

vec2 plant(vec3 p){
  if (stage < 0.5) {
    // Sprout: a seed, a stem, two cotyledons; the shoot sways. With each patch the
    // stem lengthens, the seed spends itself, the cotyledons widen, and a first pair
    // of true leaves unfurls between them, upright at first and then opening.
    float g = cert;
    float sway = (0.16 - 0.08 * g) * sin(t * 1.4);
    vec3 base = vec3(0.0, -0.4, 0.0);
    vec2 d = vec2(sdEllipsoid(p - vec3(0.0, -0.6, 0.0), vec3(0.42, 0.28, 0.36) * mix(1.06, 0.84, g)), 2.0);
    vec3 q = p - base;
    float rise = mix(0.4, 0.66, g);
    q.xy = rot(sway * clamp(q.y / rise, 0.0, 1.0)) * q.xy;
    q += base;
    vec3 top = vec3(0.0, base.y + rise, 0.0);
    d = un(d, vec2(sdCapsule(q, base, top, 0.05), 1.0));
    float flap = 0.06 * sin(t * 1.9 + 1.0);
    float c = mix(0.92, 1.1, g);
    d = un(d, vec2(leaf(q, top, 0.0, 0.38 + flap, 0.66 * c, 0.37 * c), 0.0));
    d = un(d, vec2(leaf(q, top, 3.14159, 0.5 - flap, 0.56 * c, 0.33 * c), 0.0));
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      float grow = smoothstep(0.2 + 0.3 * fi, 0.7 + 0.15 * fi, g);
      if (grow < 0.05) break;
      float el = mix(1.45, 0.85, grow) + 0.05 * sin(t * 1.6 + fi * 2.0);
      d = un(d, vec2(leaf(q, top + vec3(0.0, 0.02, 0.0), 1.5708 + fi * 3.14159, el, 0.52 * grow, 0.28 * grow), 0.0));
    }
    return d;
  }
  if (stage < 1.5) {
    // Sapling: a bending stem with a leaf for each minor version, at the golden angle.
    float sway = 0.05 * sin(t * 1.1);
    vec3 q = p; q.xy = rot(sway * clamp((q.y + 0.95) / 1.8, 0.0, 1.0)) * q.xy;
    q.x -= 0.05 * sin(q.y * 2.2 + 0.6);
    vec2 d = vec2(sdCapsule(q, vec3(0.0, -0.95, 0.0), vec3(0.0, 0.82, 0.0), 0.042), 1.0);
    float n = min(1.0 + rings, 7.0);
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      if (fi >= n) break;
      float k = n < 1.5 ? 0.5 : fi / (n - 1.0);
      float y = -0.62 + k * 1.2;
      float el = 0.48 + 0.09 * sin(t * 1.3 + fi * 1.7);
      d = un(d, vec2(leaf(q, vec3(0.0, y, 0.0), fi * 2.39996 + 0.4, el, mix(0.86, 0.56, k), mix(0.46, 0.32, k)), 0.0));
    }
    d = un(d, vec2(leaf(q, vec3(0.0, 0.8, 0.0), 0.0, 1.3, 0.32, 0.2), 0.0));
    return d;
  }
  // Evergreen: a slender trunk with whorls of six needle fronds, four whorls and one
  // more for each major version, up to eight. The same leaves as the sapling, set in exact order.
  float sway = 0.03 * sin(t * 0.8);
  vec3 q = p; q.xy = rot(sway * clamp((q.y + 0.95) / 1.9, 0.0, 1.0)) * q.xy;
  vec2 d = vec2(sdCapsule(q, vec3(0.0, -0.95, 0.0), vec3(0.0, 0.64, 0.0), 0.05), 1.0);
  float n = min(3.0 + rings, 8.0);
  const float SEC = 1.0471976; // a sixth of a turn
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi >= n) break;
    float k = fi / (n - 1.0);
    float y = mix(-0.5, 0.52, k);
    // Fold the whorl into one sector, so six fronds cost one leaf.
    float off = mod(fi, 2.0) * SEC * 0.5;
    float a = atan(q.z, q.x) - off;
    vec3 w = q - vec3(0.0, y, 0.0);
    w.xz = rot(round(a / SEC) * SEC + off) * w.xz;
    float L = mix(0.8, 0.3, k);
    float el = mix(-0.5, -0.2, k) + 0.05 * sin(t * 1.2 + fi * 1.4);
    d = un(d, vec2(leaf(w, vec3(0.0), 0.0, el, L, L * 0.26), 0.0));
  }
  d = un(d, vec2(leaf(q, vec3(0.0, 0.6, 0.0), 0.0, 1.45, 0.26, 0.11), 0.0));
  return d;
}

vec2 gem(vec3 p){
  if (stage < 0.5) {
    float a = 0.1 * (1.0 - 0.7 * cert);
    float d = length(p * vec3(1.0, 0.9, 1.0)) - 0.68;
    d += a * sin(3.1 * p.x + t * 1.3) * sin(2.7 * p.y - t * 0.9) * sin(3.3 * p.z + t * 0.7);
    return vec2(d * 0.8, 0.0);
  }
  if (stage < 1.5) {
    float r = 0.2 * (1.0 - 0.6 * cert) + 0.05;
    return vec2(sdOct(p, 0.98 - r * 1.6) - r, 0.0);
  }
  return vec2(min(sdBox(p, vec3(0.44)), sdOct(p, 0.84)), 0.0);
}

// Scale and centre each figure in its frame: x is object units per view unit, y the figure's middle.
vec2 fit(){ return kind < 0.5 ? vec2(1.0, 0.0) : stage < 0.5 ? vec2(0.98, -0.07) : stage < 1.5 ? vec2(1.1, 0.0) : vec2(1.0, -0.06); }

// From the camera's frame to the figure's own, so anything drawn on the figure turns with it.
vec3 toObject(vec3 p){
  p.yz = rot(TILT) * p.yz; // look down on the figure a little
  p.xz = rot(spin + (kind < 0.5 ? 0.0 : 0.5)) * p.xz;
  vec2 f = fit();
  return p * f.x + vec3(0.0, f.y, 0.0);
}
vec2 map(vec3 p){
  vec3 q = toObject(p);
  vec2 d = kind < 0.5 ? gem(q) : plant(q);
  return vec2(d.x / fit().x, d.y);
}
vec3 normal(vec3 p){
  vec2 e = vec2(0.001, 0.0);
  return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x));
}
// Thin film, as in the mother of pearl in material-tiles.
vec3 nacre(float d, float c){ vec3 r = 0.5 + 0.5 * cos(6.2831853 * 2.0 * 1.53 * d * c / vec3(0.65, 0.54, 0.46)); return r * r; }

void main(){
  vec3 ro = vec3(0.0, 0.0, 2.6);
  vec3 rd = normalize(vec3(uv * 0.42, -1.0));
  // The plants bend, sway and cup their leaves, so their distances are only estimates.
  // Short steps keep the march from jumping through a thin leaf seen edge on, which
  // otherwise tears and warps the leaves as they turn.
  float step = kind > 0.5 ? 0.6 : 1.0;
  vec2 h, hmin; float s = 0.0, dmin = 1e3, smin = 0.0; bool hit = false;
  for (int i = 0; i < 220; i++) {
    h = map(ro + rd * s);
    if (h.x < dmin) { dmin = h.x; smin = s; hmin = h; }
    if (h.x < 0.0005) { hit = true; break; }
    s += h.x * step;
    if (s > 5.0) break;
  }
  // A ray that only grazes the figure is shaded where it passed closest, not far behind it.
  if (!hit) { s = smin; h = hmin; }
  float alpha = hit ? 1.0 : smoothstep(px * 1.5, 0.0, dmin);
  vec3 col = vec3(0.0);
  if (alpha > 0.0) {
    vec3 p = ro + rd * s;
    vec3 n = normal(p), v = -rd;
    float ndv = clamp(dot(n, v), 0.0, 1.0);
    vec3 L = normalize(vec3(-0.5, 0.8, 0.6));
    float diff = clamp(dot(n, L), 0.0, 1.0);
    vec3 base = h.y > 1.5 ? mix(lo, mid, 0.35) : h.y > 0.5 ? lo * 0.8 : mid;
    vec3 body = mix(mix(lo, base, 0.6), mix(base, hi, 0.55), diff * 0.85 + 0.1);
    body = mix(body, hi, pow(ndv, 3.0) * 0.25);
    // Light through a thin leaf, seen from the shaded side.
    if (kind > 0.5 && h.y < 0.5) body += hi * 0.35 * clamp(dot(-n, L), 0.0, 1.0);
    float ct = sqrt(1.0 - (1.0 - ndv * ndv) / (1.53 * 1.53));
    vec3 film = nacre(0.38 + 0.07 * sin(dot(toObject(p), vec3(3.0, 2.0, 1.0)) + t * 0.4), ct);
    film = clamp(film / max(dot(film, vec3(0.3333)), 0.05), 0.6, 1.5);
    float iri = kind > 0.5 ? 0.2 : stage < 0.5 ? 0.12 : stage < 1.5 ? 0.2 : 0.28;
    col = mix(body, body * film, iri);
    float fres = pow(1.0 - ndv, 3.0);
    vec3 refl = reflect(rd, n);
    vec3 env = mix(lo * 0.5, hi * 1.2 + 0.15, smoothstep(-0.3, 0.8, refl.y));
    col = mix(col, env * mix(vec3(1.0), film, iri), fres * 0.6);
    vec3 hv = normalize(L + v);
    col += pow(clamp(dot(n, hv), 0.0, 1.0), kind > 0.5 || stage < 1.5 ? (stage < 0.5 ? 40.0 : 70.0) : 160.0) * (kind < 0.5 && stage > 1.5 ? 1.1 : 0.7);
    col = clamp(col, 0.0, 1.0) * alpha;
  }
  // One quiet twinkle at the evergreen's tip, a little brighter for each major version.
  if (stage > 1.5) {
    vec2 f = fit();
    float top = kind < 0.5 ? 0.84 : (0.86 - f.y) / f.x;
    vec3 a = vec3(0.0, top, 0.0);
    a.yz = rot(-TILT) * a.yz;
    vec2 tip = a.xy / ((ro.z - a.z) * 0.42);
    vec2 d = (uv - tip) / 0.22;
    float glow = max(0.0, 1.0 - length(d));
    float star = glow * glow * (0.04 / (abs(d.x) + 0.04) + 0.04 / (abs(d.y) + 0.04)) * 0.5;
    star *= pow(0.5 + 0.5 * sin(t * 1.6), 8.0) * (0.55 + 0.1 * min(rings, 3.0));
    col += vec3(star);
    alpha = max(alpha, clamp(star, 0.0, 1.0));
  }
  o = vec4(col, alpha);
}`;

const ATLAS = 256;
let gl;
let glCanvas;
let uniforms;
const shaderGems = new Set();

function initGL() {
  if (gl !== undefined) return gl;
  glCanvas = document.createElement('canvas');
  glCanvas.width = glCanvas.height = ATLAS;
  gl = glCanvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return (gl = null);
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  uniforms = Object.fromEntries(
    ['t', 'spin', 'kind', 'stage', 'cert', 'rings', 'px', 'hi', 'mid', 'lo'].map((u) => [u, gl.getUniformLocation(prog, u)]),
  );
  return gl;
}

const stageIndex = { sprout: 0, sapling: 1, evergreen: 2 };
const vec = (h) => rgb(h).map((v) => v / 255);
const TURN = Math.PI * 2;

// A gem turns slowly while it, or the row it sits in, is hovered. Let go, and it coasts
// to a stop wherever it is, as a thing with a little weight would; it never turns back.
const SPIN_SPEED = 0.6; // radians a second, about a turn every ten seconds
const SPIN_EASE = 0.8; // radians a second, gained or lost each second
function updateSpin(canvas, dt) {
  const host = canvas.closest('.post-item, .series-part, .stage-card, .ladder-step, .grow-stage, td') ?? canvas;
  const hovered = state.motion && host.matches(':hover');
  const speed = canvas.spinSpeed ?? 0;
  canvas.spinSpeed = hovered ? Math.min(speed + dt * SPIN_EASE, SPIN_SPEED) : Math.max(speed - dt * SPIN_EASE, 0);
  canvas.spin = ((canvas.spin ?? 0) + canvas.spinSpeed * dt) % TURN;
  return canvas.spinSpeed > 0;
}

function drawShaderGems(time, dt) {
  if (!initGL()) return false;
  const groups = new Map();
  let turning = false;
  for (const canvas of shaderGems) {
    if (!canvas.isConnected) {
      shaderGems.delete(canvas);
      continue;
    }
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight || box.width === 0) continue;
    const size = Math.round(box.width * devicePixelRatio);
    if (canvas.width !== size) canvas.width = canvas.height = size;
    turning = updateSpin(canvas, dt) || turning;
    // A gem left at its own angle draws on its own; the rest share a drawing.
    const key = canvas.spin ? canvas : `${canvas.dataset.key}|${size}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(canvas);
  }
  for (const canvases of groups.values()) {
    const first = canvases[0];
    const g = JSON.parse(first.dataset.growth);
    const pal = palettes[state.palette][g.stage];
    const s = Math.min(ATLAS, first.width * 2);
    gl.viewport(0, 0, s, s);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniforms.t, time / 1000);
    gl.uniform1f(uniforms.spin, first.spin ?? 0);
    gl.uniform1f(uniforms.kind, first.dataset.kind === 'plant' ? 1 : 0);
    gl.uniform1f(uniforms.stage, stageIndex[g.stage]);
    gl.uniform1f(uniforms.cert, g.certainty);
    gl.uniform1f(uniforms.rings, g.rings);
    gl.uniform1f(uniforms.px, (2 * 2.6 * 0.42) / s);
    gl.uniform3fv(uniforms.hi, vec(pal.hi));
    gl.uniform3fv(uniforms.mid, vec(pal.mid));
    gl.uniform3fv(uniforms.lo, vec(pal.lo));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (const canvas of canvases) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(glCanvas, 0, ATLAS - s, s, s, 0, 0, canvas.width, canvas.height);
    }
  }
  return turning;
}

// About 30 frames a second at rest, 60 while something turns, and one frame after a
// change when motion is off. With motion off, the figures hold a pose and nothing turns.
let last = 0;
let dirty = true;
let turning = false;
function loop(now) {
  const due = state.motion && now - last > (turning ? 15 : 33);
  if (due || dirty) {
    const dt = Math.min((now - last) / 1000, 0.1);
    turning = drawShaderGems(state.motion ? now : 4000, dt);
    last = now;
    dirty = false;
  }
  requestAnimationFrame(loop);
}
addEventListener('scroll', () => (dirty = true), { passive: true });

/* ---------- rendering a gem element ---------- */

function versionFor(el) {
  if (el.dataset.version) return el.dataset.version;
  return state.samples ? el.dataset.sample : undefined;
}

export function renderGem(el) {
  const version = versionFor(el);
  const g = getGrowth(version);
  el.classList.remove('is-sprout', 'is-sapling', 'is-evergreen', 'is-seed');
  if (!g) {
    el.classList.add('is-seed');
    el.removeAttribute('data-stage');
    el.innerHTML = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.2 2.2" opacity="0.5"/></svg>`;
    el.setAttribute('aria-label', 'unversioned');
    return;
  }
  el.classList.add(`is-${g.stage}`);
  el.dataset.stage = g.stage;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${g.stage}, version ${g.version}`);
  const pal = palettes[state.palette][g.stage];
  el.style.setProperty('--gem-hi', pal.hi);
  el.style.setProperty('--gem-mid', pal.mid);
  el.style.setProperty('--gem-lo', pal.lo);
  const concept = el.closest('[data-fixed-concept]')?.dataset.fixedConcept ?? state.concept;
  if (concept === 'shader' || concept === 'plant') {
    el.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.dataset.kind = concept === 'plant' ? 'plant' : 'gem';
    canvas.dataset.key = `${concept}|${g.stage}|${g.rings}|${state.palette}`;
    canvas.dataset.growth = JSON.stringify(g);
    canvas.setAttribute('aria-hidden', 'true');
    el.append(canvas);
    shaderGems.add(canvas);
    dirty = true;
    return;
  }
  const id = `gem${uid++}`;
  el.innerHTML = `<svg viewBox="-12 -12 24 24" aria-hidden="true">${svgConcepts[concept][g.stage](g, pal, id)}</svg>`;
  if (!state.motion) el.querySelector('svg').pauseAnimations?.();
}

export function renderAll(root = document) {
  root.querySelectorAll('.gem').forEach(renderGem);
}

/* ---------- tooltip ---------- */

// The tooltip stays on screen: it is clamped to the viewport's sides and flips below
// the gem when there is no room above.
function tooltip() {
  const tip = document.createElement('div');
  tip.className = 'gem-tip';
  tip.setAttribute('role', 'tooltip');
  document.body.append(tip);
  const MARGIN = 8;
  document.addEventListener('pointerover', (e) => {
    const gem = e.target.closest?.('.gem');
    if (!gem) return;
    const g = getGrowth(versionFor(gem));
    tip.innerHTML = g
      ? `<span class="gem-tip-stage" style="--stage:${palettes[state.palette][g.stage].mid}">${g.stage}</span> <span class="gem-tip-version">v${g.version}</span><br><span class="gem-tip-reads">${stageLabels[g.stage].reads}</span>`
      : gem.closest('.is-planned') ? 'forthcoming' : 'no version yet';
    const box = gem.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const below = box.top - height - MARGIN * 2 < 0;
    const x = Math.min(Math.max(box.left + box.width / 2, width / 2 + MARGIN), innerWidth - width / 2 - MARGIN);
    tip.style.left = `${x}px`;
    tip.style.top = `${below ? box.bottom + MARGIN : box.top - MARGIN}px`;
    tip.classList.toggle('is-below', below);
    tip.classList.add('is-open');
  });
  const close = () => tip.classList.remove('is-open');
  document.addEventListener('pointerout', (e) => e.target.closest?.('.gem') && close());
  addEventListener('scroll', close, { passive: true });
}

/* ---------- growing: publish a revision ---------- */

function bump(version, part) {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  if (part === 'major') return `${major + 1}.0.0`;
  if (part === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function grower(root) {
  const stage = root.querySelector('.grow-stage');
  const gem = root.querySelector('.gem');
  const label = root.querySelector('.grow-label');
  const show = () => {
    const g = getGrowth(gem.dataset.version);
    label.innerHTML = `<strong>${g.stage}</strong> v${g.version} · ${stageLabels[g.stage].reads}`;
  };
  root.querySelectorAll('[data-bump]').forEach((button) =>
    button.addEventListener('click', () => {
      const before = getGrowth(gem.dataset.version).stage;
      const next = button.dataset.bump === 'reset' ? '0.0.1' : bump(gem.dataset.version, button.dataset.bump);
      gem.dataset.version = next;
      renderGem(gem);
      show();
      const after = getGrowth(next).stage;
      stage.style.setProperty('--ring', palettes[state.palette][after].mid);
      stage.classList.remove('is-growing', 'is-promoted');
      void stage.offsetWidth;
      stage.classList.add(after !== before && button.dataset.bump !== 'reset' ? 'is-promoted' : 'is-growing');
      if (after !== before && button.dataset.bump !== 'reset') burst(stage, palettes[state.palette][after]);
    }),
  );
  show();
}

function burst(host, pal) {
  for (let i = 0; i < 10; i++) {
    const dot = document.createElement('span');
    dot.className = 'burst';
    dot.style.setProperty('--a', `${(i / 10) * 360 + Math.random() * 20}deg`);
    dot.style.setProperty('--d', `${70 + Math.random() * 30}px`);
    dot.style.background = [pal.hi, pal.mid, FILM[i % 5]][i % 3];
    host.append(dot);
    dot.addEventListener('animationend', () => dot.remove());
  }
}

/* ---------- controls ---------- */

export function init() {
  const lab = document.querySelector('.growth-lab');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  state.motion = !reduce;
  const sync = () => {
    lab.dataset.concept = state.concept;
    lab.dataset.motion = state.motion ? 'on' : 'off';
    renderAll();
  };
  lab.querySelectorAll('[data-control]').forEach((input) => {
    const key = input.dataset.control;
    if (input.type === 'checkbox') input.checked = state[key];
    else if (input.value === state[key]) input.checked = true;
    input.addEventListener('change', () => {
      state[key] = input.type === 'checkbox' ? input.checked : input.value;
      sync();
    });
  });

  const tryInput = lab.querySelector('#try-version');
  const tryGem = lab.querySelector('#try-gem');
  const tryOut = lab.querySelector('#try-out');
  const tryIt = () => {
    const ok = /^\d+(\.\d+)*$/.test(tryInput.value.trim());
    const g = ok && getGrowth(tryInput.value.trim());
    if (!g) {
      tryOut.textContent = 'numbers separated by dots, such as 0.0.12';
      return;
    }
    tryGem.dataset.version = g.version;
    renderGem(tryGem);
    const counted = { sprout: 'patch', sapling: 'minor', evergreen: 'major' }[g.stage];
    tryOut.innerHTML = `<strong>${g.stage}</strong> · ${stageLabels[g.stage].reads} · ${counted} ${g.rings}, certainty ${Math.round(g.certainty * 100)}%`;
  };
  tryInput.addEventListener('input', tryIt);

  sync();
  tryIt();
  tooltip();
  lab.querySelectorAll('.grow').forEach(grower);
  requestAnimationFrame(loop);
}
