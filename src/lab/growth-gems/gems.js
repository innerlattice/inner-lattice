// Growth gems: a prototype of the marks that show how established an article is.
// Each concept draws the same three stages. Form follows certainty, as in the brand:
// a sprout is wavy and organic, a sapling is a softened polytope, an evergreen is crisp.
import { getGrowth, stageColors, stageLabels } from '../../lib/growth';
import { addFigure, configure } from '../../lib/growth-figures.js';

export const palettes = {
  grove: { label: 'grove', ...stageColors },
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
    canvas.setAttribute('aria-hidden', 'true');
    el.append(canvas);
    addFigure(canvas, concept === 'plant' ? 'plant' : 'gem', g, `${concept}|${g.stage}|${g.rings}|${state.palette}`);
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
  configure({
    palette: (stage) => palettes[state.palette][stage],
    motion: () => state.motion,
    hosts: '.post-item, .series-part, .stage-card, .ladder-step, .grow-stage, td',
  });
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
}
