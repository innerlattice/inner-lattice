// The 3D growth plants: a sprout, a sapling, and an evergreen, raymarched in one small
// WebGL2 program with thin-film iridescence. Each figure moves a little at rest and
// turns slowly while it, or the row it sits in, is hovered, glinting as it turns.
// Shared by the site and the lab.

// One program draws two scenes. kind 0 is the faceted gem; kind 1 is the plant:
// a seed with two cotyledons, a sapling with leaves set at the golden angle, and a
// fir of six-fold whorls of needle fronds. Each moves a little at rest and turns while hovered.

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform float t, spin, turn, kind, stage, cert, rings, px;
uniform vec3 hi, mid, lo;
const float TILT = 0.14;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }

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
    float el = mix(-0.5, -0.6, k) + 0.05 * sin(t * 1.2 + fi * 1.4);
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
    // While it turns, the figure catches the light like a crystal: sharp glints where a
    // surface swings past one of two lights, and a fine glitter of tiny facets, each
    // tilted its own way and fixed to the figure, that flash as they line up.
    if (turn > 0.0) {
      vec3 L2 = normalize(vec3(0.75, 0.35, 0.7));
      float glint = pow(clamp(dot(refl, L), 0.0, 1.0), 120.0) + 0.8 * pow(clamp(dot(refl, L2), 0.0, 1.0), 120.0);
      vec3 cell = floor(toObject(p) * 14.0);
      vec3 tilt = vec3(hash(cell), hash(cell + 1.7), hash(cell + 3.1)) - 0.5;
      vec3 fr = reflect(rd, normalize(n + 0.9 * tilt));
      float glitter = pow(clamp(dot(fr, L), 0.0, 1.0), 300.0) + pow(clamp(dot(fr, L2), 0.0, 1.0), 300.0);
      glitter *= (hash(cell + 5.3) > 0.35 ? 1.0 : 0.0) * smoothstep(0.0, 0.4, ndv);
      col += (0.6 + 0.7 * film) * (glint * 1.6 + glitter * 3.0) * turn;
    }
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
const canvases = new Set();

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
    ['t', 'spin', 'turn', 'kind', 'stage', 'cert', 'rings', 'px', 'hi', 'mid', 'lo'].map((u) => [u, gl.getUniformLocation(prog, u)]),
  );
  return gl;
}

const stageIndex = { sprout: 0, sapling: 1, evergreen: 2 };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const vec = (h) => rgb(h).map((v) => v / 255);
const TURN = Math.PI * 2;

// A gem turns slowly while it, or the row it sits in, is hovered. Let go, and it coasts
// to a stop wherever it is, as a thing with a little weight would; it never turns back.
const SPIN_SPEED = 0.6; // radians a second, about a turn every ten seconds
const SPIN_EASE = 0.8; // radians a second, gained or lost each second
function updateSpin(canvas, dt) {
  const host = canvas.closest(options.hosts) ?? canvas;
  const hovered = options.motion() && host.matches(':hover');
  const speed = canvas.spinSpeed ?? 0;
  canvas.spinSpeed = hovered ? Math.min(speed + dt * SPIN_EASE, SPIN_SPEED) : Math.max(speed - dt * SPIN_EASE, 0);
  canvas.spin = ((canvas.spin ?? 0) + canvas.spinSpeed * dt) % TURN;
  return canvas.spinSpeed > 0;
}

function draw(time, dt) {
  if (!initGL()) return false;
  const groups = new Map();
  let turning = false;
  for (const canvas of canvases) {
    if (!canvas.isConnected) {
      canvases.delete(canvas);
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
  for (const group of groups.values()) {
    const first = group[0];
    const g = JSON.parse(first.dataset.growth);
    const pal = options.palette(g.stage);
    const s = Math.min(ATLAS, first.width * 2);
    gl.viewport(0, 0, s, s);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniforms.t, time / 1000);
    gl.uniform1f(uniforms.spin, first.spin ?? 0);
    gl.uniform1f(uniforms.turn, (first.spinSpeed ?? 0) / SPIN_SPEED);
    gl.uniform1f(uniforms.kind, first.dataset.kind === 'plant' ? 1 : 0);
    gl.uniform1f(uniforms.stage, stageIndex[g.stage]);
    gl.uniform1f(uniforms.cert, g.certainty);
    gl.uniform1f(uniforms.rings, g.rings);
    gl.uniform1f(uniforms.px, (2 * 2.6 * 0.42) / s);
    gl.uniform3fv(uniforms.hi, vec(pal.hi));
    gl.uniform3fv(uniforms.mid, vec(pal.mid));
    gl.uniform3fv(uniforms.lo, vec(pal.lo));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (const canvas of group) {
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
  const motion = options.motion();
  const due = motion && now - last > (turning ? 15 : 33);
  if (due || dirty) {
    const dt = Math.min((now - last) / 1000, 0.1);
    turning = draw(motion ? now : 4000, dt);
    last = now;
    dirty = false;
  }
  requestAnimationFrame(loop);
}


let options = {
  palette: () => ({ hi: '#ffffff', mid: '#888888', lo: '#000000' }),
  motion: () => true,
  hosts: '.post-item, .series-part',
};
let started = false;

// Whether this browser can draw the figures at all.
export function supported() {
  try {
    return Boolean(initGL());
  } catch {
    gl = null; // the program failed to compile; the page keeps its plain marks
    return false;
  }
}

// Set how figures are coloured, whether they move, and which rows turn them on hover.
export function configure(next) {
  options = { ...options, ...next };
  dirty = true;
}

// Draw a figure into the canvas: kind is 'plant' or 'gem', growth is from getGrowth,
// key groups canvases that look the same so they share a drawing, and angle is the
// turn, in radians, the figure starts at.
export function addFigure(canvas, kind, growth, key, angle = 0) {
  canvas.spin = angle % TURN;
  canvas.dataset.kind = kind;
  canvas.dataset.key = key;
  canvas.dataset.growth = JSON.stringify(growth);
  canvases.add(canvas);
  dirty = true;
  if (!started) {
    started = true;
    addEventListener('scroll', () => (dirty = true), { passive: true });
    addEventListener('resize', () => (dirty = true), { passive: true });
    requestAnimationFrame(loop);
  }
}

export function redraw() {
  dirty = true;
}
