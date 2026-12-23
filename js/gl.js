// The visuals: sculpted 3D objects over folded, moving fabric, all computed in
// a fragment shader. No models, textures or libraries.
//
// Objects are signed distance functions (how far is this point from the
// surface?) that a ray walks towards. One hidden WebGL canvas renders for
// everybody; the result is copied to whichever story needs it.

const COMMON = `
precision highp float;
uniform vec2 R;          // size in pixels
uniform float T, B;      // time, beat (1 on the beat, falling to 0)
uniform vec3 C0, C1, C2, C3;  // background, dark to light
uniform vec3 O1, O2;     // object colours
uniform vec3 P;          // object centre (x, y) and size
uniform vec2 F;          // the pattern fades to C0 between these heights
uniform float M;         // 0 lacquer, 1 chrome, 2 pearl

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 ramp(float t) {
  t = clamp(t, 0., 1.) * 3.;
  return t < 1. ? mix(C0, C1, smoothstep(0., 1., t)) : t < 2. ? mix(C1, C2, smoothstep(0., 1., t - 1.)) : mix(C2, C3, smoothstep(0., 1., t - 2.));
}
// A slow, folding flow shared by the fabrics.
float flow(vec2 p) {
  float t = T * .16;
  for (int i = 1; i < 5; i++) {
    float k = float(i);
    p += vec2(sin(p.y * 1.5 + t * 1.3 + k * 1.9), cos(p.x * 1.3 - t + k * 2.4)) * (.62 / sqrt(k));
  }
  return p.x * .8 + p.y * .45;
}
`;

const PATTERNS = {
  // Heavy satin: one surface, lit from the side.
  silk: `
vec3 pattern(vec2 u) {
  vec2 p = u * 1.9;
  float e = .012, h = flow(p);
  vec2 g = vec2(flow(p + vec2(e, 0)) - h, flow(p + vec2(0, e)) - h) / e;
  float w = sin(h * 3.2), wd = cos(h * 3.2) * 3.2;
  vec3 n = normalize(vec3(-g * wd * .34, 1.));
  float d = dot(n, normalize(vec3(-.5, .65, .6)));
  float s = pow(max(dot(n, normalize(vec3(-.3, .55, 1.))), 0.), 26.);
  vec3 c = ramp(.5 + .5 * w * .55 + d * .32 - .18);
  return c * (.42 + .75 * max(d, 0.)) + mix(C3, vec3(1), .5) * s * .42;
}`,
  // Layered bands, each one casting a shadow on the next.
  bands: `
vec3 pattern(vec2 u) {
  float h = flow(u * 1.45 + 3.) * 2.6 + T * .12;
  float id = floor(h), f = fract(h);
  float k = mod(id, 4.);
  vec3 c = k < 1. ? C1 : k < 2. ? C3 : k < 3. ? C2 : C0;
  float curve = sin(f * 3.1416);
  c *= .5 + .5 * smoothstep(0., .42, f);
  c += (curve * curve * .10 + pow(max(sin(f * 3.1416 - .55), 0.), 18.) * .28);
  return c * (1. - .35 * smoothstep(.93, 1., f));
}`,
  // A chequered sheet pulled around a swelling centre.
  checks: `
vec3 pattern(vec2 u) {
  vec2 p = u - vec2(0., .05);
  float r = length(p);
  p *= rot(.5 * exp(-r * 1.6) * sin(T * .35) - .3);
  p *= .55 + .75 * smoothstep(0., .95, r) - B * .03;
  p += .09 * vec2(sin(p.y * 7. + T * .6), cos(p.x * 7. - T * .5));
  vec2 q = p * 7.5;
  vec2 s = sin(q * 3.1416);
  float w = .09;
  float ch = smoothstep(-w, w, s.x * s.y);
  float shade = .62 + .38 * (.5 + .5 * sin(p.y * 7. + p.x * 5. + T * .6));
  vec3 c = mix(C1, C3, ch) * shade;
  return c * (1. - .35 * smoothstep(.35, 1.1, r));
}`,
  // Falling into it.
  vortex: `
vec3 pattern(vec2 u) {
  float r = length(u) + .02, a = atan(u.y, u.x);
  float z = .42 / r + T * .35;
  float arms = a * 6. / 6.2832 + z * .8 + .25 * sin(z * 1.5 + T * .3);
  float f = fract(arms), k = mod(floor(arms), 3.);
  vec3 c = k < 1. ? C1 : k < 2. ? C2 : C3;
  c *= .35 + .75 * smoothstep(0., .6, f) * smoothstep(1., .92, f);
  c += pow(sin(f * 3.1416), 14.) * .16;
  return mix(C0, c, smoothstep(.02, .62, r) * (.8 + B * .2));
}`,
  // Slow light with nothing in it, for the quiet stories.
  aura: `
vec3 pattern(vec2 u) {
  float t = T * .12;
  vec2 p = u + .22 * vec2(noise(u * 2.2 + t), noise(u * 2.2 - t + 9.));
  float a = noise(p * 1.5 + vec2(t, 4.)), b = noise(p * 1.8 + vec2(8., -t * 1.4));
  vec3 c = mix(C0, C1, smoothstep(.25, .8, a));
  c = mix(c, C2, smoothstep(.45, .95, b) * .9);
  return mix(c, C3, smoothstep(.68, 1., a * b * 1.9) * .8);
}`,
  night: `
vec3 pattern(vec2 u) {
  float t = T * .08;
  float a = noise(u * 2. + vec2(t, 0.)) * .65 + noise(u * 4.6 - t) * .35;
  vec3 c = mix(C0, C1, smoothstep(.25, .85, a + u.y * .22));
  c = mix(c, C2, smoothstep(.62, 1., a) * .7);
  vec2 g = u * 34., i = floor(g), f = fract(g) - .5;
  float h = hash(i);
  float star = smoothstep(.11, 0., length(f - (vec2(hash(i + 3.), hash(i + 7.)) - .5) * .7)) * step(.86, h);
  return c + C3 * star * (.35 + .65 * sin(T * 1.6 + h * 60.) * .5 + .3);
}`,
};

// Each object fits in a unit sphere. map() returns (distance, material mix).
const SHAPES = `
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float extrude(float d, float z, float h, float r) { vec2 w = vec2(d + r, abs(z) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float seg(vec3 p, vec3 a, vec3 b) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
`;

const OBJECTS = {
  play: `
float tri(vec2 p, float r) {  // exact equilateral triangle, pointing right
  const float k = 1.7320508;
  p = vec2(abs(p.y) - r, p.x + r / k);
  if (p.x + k * p.y > 0.) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.;
  p.x -= clamp(p.x, -2. * r, 0.);
  return -length(p) * sign(p.y);
}
vec2 map(vec3 p) {
  p.x += .08;
  float d = tri(p.xy, .52) - .34;
  float body = extrude(d, p.z, .34, .3);
  float dish = length(vec3(p.xy, abs(p.z) - 1.52)) - 1.3;
  return vec2(smax(body, -dish, .1), smoothstep(.02, -.04, dish - .03));
}`,
  heart: `
vec2 map(vec3 p) {
  float x = sqrt(p.x * p.x + .006);  // rounded, so no ridge down the middle
  p.y += .1;
  float y = p.y * 1.12 - x * sqrt(max(1.42 - x, 0.)) * .78 + .1;
  float z = p.z * (1.72 - p.y * .42);
  return vec2((length(vec3(x * 1.02, y, z)) - .8) * .5, 0.);
}`,
  knot: `
vec2 map(vec3 p) {
  float a = atan(p.y, p.x);
  vec2 q = vec2(length(p.xy) - .62, p.z);
  q *= rot(a * 1.5);
  q.x = abs(q.x) - .23;
  q *= rot(-a * 1.5 + a);
  vec2 b = abs(q) - vec2(.135, .06);
  float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .045;
  return vec2(d * .62, .5 + .5 * sin(a * 3. + 1.));
}`,
  hourglass: `
vec2 map(vec3 p) {
  float r = length(p.xz), y = abs(p.y);
  float prof = .075 + .43 * smoothstep(.0, .52, y) - .16 * smoothstep(.5, .82, y);
  float glass = max((r - prof) * .62, y - .74);
  float cap = box(vec3(r, y - .8, 0.), vec3(.6, .07, 1.), .05);
  vec3 q = p; float a = atan(p.z, p.x); a = mod(a + .5236, 1.0472) - .5236;
  float post = length(vec2(r * cos(a) - .52, r * sin(a))) - .035;
  post = max(post, y - .8);
  float sand = p.y > 0. ? step(p.y, .34) : step(p.y, -.3 - .5 * r);
  return near(vec2(glass, 1. - sand * .999), vec2(min(cap, post), 0.));
}`,
  moon: `
vec2 map(vec3 p) {
  p.xy *= rot(-.45);
  float a = length(p.xy) - .86, b = length(p.xy - vec2(.42, .06)) - .7;
  float d = smax(a, -b, .1);
  float body = extrude(d, p.z, .24 , .2);
  float c = length(p - vec3(-.6, .22, .3)) - .13;
  c = min(c, length(p - vec3(-.42, -.48, .31)) - .17);
  c = min(c, length(p - vec3(-.68, -.14, .29)) - .08);
  return vec2(smax(body, -c, .06), 0.);
}`,
  bolt: `
float bolt2(vec2 p) {
  vec2 v[7];
  v[0] = vec2(.18, .95); v[1] = vec2(-.52, -.08); v[2] = vec2(-.06, -.08); v[3] = vec2(-.24, -.95); v[4] = vec2(.52, .2); v[5] = vec2(.08, .2); v[6] = vec2(.46, .95);
  float d = dot(p - v[0], p - v[0]), s = 1.;
  vec2 last = v[6];
  for (int i = 0; i < 7; i++) {
    vec2 e = last - v[i], w = p - v[i];
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.);
    d = min(d, dot(b, b));
    bool c1 = p.y >= v[i].y, c2 = p.y < last.y, c3 = e.x * w.y > e.y * w.x;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    last = v[i];
  }
  return s * sqrt(d);
}
vec2 map(vec3 p) { return vec2(extrude(bolt2(p.xy) - .06, p.z, .26, .2) * .9, 0.); }`,
  bubble: `
vec2 map(vec3 p) {
  float b = box(p - vec3(0., .12, 0.), vec3(.88, .6, .3), .29);
  vec3 q = p - vec3(-.42, -.52, 0.);
  q.xy *= rot(-.5);
  float tail = length(vec2(length(q.xz) - .2 * smoothstep(-.42, .3, q.y), max(-q.y - .38, 0.))) - .03;
  float d = smin(b, max(tail, q.y - .3) * .8, .16);
  float x = clamp(floor(p.x / .42 + .5), -1., 1.);
  float hop = .05 * max(sin(T * 4. - x * 1.1), 0.);
  float dots = length(p - vec3(x * .42, .12 + hop, .31)) - .12;
  return near(vec2(d, 0.), vec2(dots, 1.));
}`,
  lens: `
vec2 map(vec3 p) {
  p.xy *= rot(.72);
  vec3 q = p - vec3(0., .3, 0.);
  float ring = length(vec2(length(q.xy) - .5, q.z)) - .085;
  float neck = seg(p, vec3(0., -.28, 0.), vec3(0., -.4, 0.)) - .06;
  float grip = seg(p, vec3(0., -.5, 0.), vec3(0., -.95, 0.)) - .115;
  float glass = (length(q * vec3(1., 1., 4.2)) - .47) * .3;
  return near(vec2(smin(ring, smin(neck, grip, .05), .06), 0.), vec2(glass, 1.));
}`,
  plane: `
float side(vec3 p, vec3 a, vec3 b, vec3 c) {
  vec3 ba = b - a, pa = p - a, cb = c - b, pb = p - b, ac = a - c, pc = p - c, n = cross(ba, ac);
  float s = sign(dot(cross(ba, n), pa)) + sign(dot(cross(cb, n), pb)) + sign(dot(cross(ac, n), pc));
  if (s < 2.) {
    vec3 x = ba * clamp(dot(ba, pa) / dot(ba, ba), 0., 1.) - pa, y = cb * clamp(dot(cb, pb) / dot(cb, cb), 0., 1.) - pb, z = ac * clamp(dot(ac, pc) / dot(ac, ac), 0., 1.) - pc;
    return sqrt(min(min(dot(x, x), dot(y, y)), dot(z, z)));
  }
  return sqrt(dot(n, pa) * dot(n, pa) / dot(n, n));
}
vec2 map(vec3 p) {
  p.z = abs(p.z);
  vec3 nose = vec3(1., .02, 0.), tail = vec3(-.82, .1, .05);
  float wing = side(p, nose, tail, vec3(-.86, .3, .74));
  float keel = side(p, nose, vec3(-.8, .1, .05), vec3(-.62, -.36, 0.));
  return near(vec2(wing - .012, 0.), vec2(keel - .012, 1.));
}`,
  cards: `
vec2 map(vec3 p) {
  vec2 best = vec2(9., 0.);
  for (int i = 0; i < 4; i++) {
    float k = float(i) - 1.5;
    vec3 q = p - vec3(k * .3, k * -.05, -k * .3);
    q.xz *= rot(.55 + .12 * sin(T * .9 + k));
    q.xy *= rot(.1 * k);
    float body = box(q, vec3(.36, .68, .045), .04);
    float face = box(q - vec3(0., 0., .045), vec3(.31, .63, .012), .01);
    best = near(best, near(vec2(body, 0.), vec2(face, 1. - .16 * float(i))));
  }
  return best;
}`,
  gem: `
vec2 map(vec3 p) {
  float a = atan(p.z, p.x), s = .7853982;
  a = mod(a + s * .5, s) - s * .5;
  vec2 q = vec2(length(p.xz) * cos(a), p.y - .12);
  float crown = dot(q, normalize(vec2(.62, .78))) - .56;
  float table = q.y - .4;
  float pav = dot(q, normalize(vec2(.8, -.62))) - .62;
  return vec2(max(max(crown, pav), table) - .02, 0.);
}`,
  cloud: `
vec2 map(vec3 p) {
  p.x += .02;
  float d = length(p - vec3(-.45, -.12, 0.)) - .33;
  d = smin(d, length(p - vec3(-.08, .14, .04)) - .45, .16);
  d = smin(d, length(p - vec3(.42, -.02, 0.)) - .37, .16);
  d = smin(d, length(p - vec3(.12, -.2, .2)) - .3, .16);
  return vec2(smax(d, -p.y - .4, .16), 0.);
}`,
};

// How each object is held: base tilt around x and y, and how it turns.
export const POSE = {
  play: [0.12, -0.35, 'sway'], heart: [0.05, 0, 'sway'], knot: [0.35, 0, 'sway'], hourglass: [0.28, 0, 'tumble'],
  moon: [0.05, -0.3, 'sway'], bolt: [0.05, -0.3, 'sway'], bubble: [0.06, 0.25, 'sway'], lens: [0.1, -0.2, 'sway'],
  plane: [-0.7, 0.8, 'fly'], cards: [0.12, -0.75, 'sway'], gem: [0.3, 0, 'spin'], cloud: [0.08, 0, 'sway'],
};

const lit = (object) => `
${SHAPES}
${OBJECTS[object]}
uniform vec4 V;  // rotation around x, y, z and extra scale
vec3 turn(vec3 p) { p.xy *= rot(V.z); p.yz *= rot(V.x); p.xz *= rot(V.y); return p; }
// A photo studio: one big softbox above, a strip on each side, coloured floor.
vec3 studio(vec3 d) {
  vec3 c = mix(C1 * .5, C3, smoothstep(-.9, .9, d.y)) * .55;
  c += vec3(1.5) * smoothstep(.55, .8, d.y) * smoothstep(.95, .3, abs(d.x + .15));
  c += vec3(1.25) * smoothstep(.12, .0, abs(d.x + .74)) * smoothstep(.75, .3, abs(d.y));
  c += mix(C2, vec3(1), .3) * .9 * smoothstep(.2, .0, abs(d.x - .82)) * smoothstep(.9, .2, abs(d.y));
  return c;
}
vec4 object(vec2 u) {
  vec2 q = (u - P.xy) / (P.z * V.w);
  if (dot(q, q) > 1.75) return vec4(0.);
  vec3 ro = vec3(q * .62, 4.2), rd = normalize(vec3(q * .52, -4.2));
  float t = 2.7, near0 = 9.; vec2 h = vec2(1.);
  for (int i = 0; i < 72; i++) {
    h = map(turn(ro + rd * t));
    near0 = min(near0, h.x);
    if (h.x < .0012 || t > 5.8) break;
    t += h.x * .92;
  }
  // Soft ambient shadow around the silhouette.
  if (t > 5.8 || h.x > .007) return vec4(0., 0., 0., .42 * smoothstep(.22, .0, near0));
  vec3 p = ro + rd * t;
  vec2 e = vec2(.0018, -.0018);
  vec3 n = normalize(e.xyy * map(turn(p + e.xyy)).x + e.yyx * map(turn(p + e.yyx)).x + e.yxy * map(turn(p + e.yxy)).x + e.xxx * map(turn(p + e.xxx)).x);
  float ao = 0., k = 1.;
  for (int i = 1; i < 5; i++) { float s = float(i) * .07; ao += (s - map(turn(p + n * s)).x) * k; k *= .62; }
  ao = clamp(1. - ao * 2.2, .0, 1.);
  float nv = max(dot(n, -rd), 0.), fres = pow(1. - nv, 4.);
  vec3 r = reflect(rd, n);
  float key = max(dot(n, normalize(vec3(-.45, .8, .65))), 0.);
  float wrap = .5 + .5 * dot(n, normalize(vec3(-.45, .8, .65)));
  vec3 base = mix(O1, O2, h.y);
  vec3 env = studio(r);
  vec3 lacquer = base * (.27 + .55 * wrap * wrap + .58 * key) + base * base * .35 * pow(1. - nv, 2.);
  lacquer += env * (.06 + .7 * fres) + vec3(1.) * pow(max(dot(r, normalize(vec3(-.4, .75, .75))), 0.), 70.) * .9;
  vec3 chrome = env * mix(base, vec3(1), .35 + .4 * fres) * 1.15 + base * .1;
  vec3 film = .55 + .45 * cos(6.2832 * (nv * 1.1 + n.y * .35 + T * .04 + vec3(.0, .33, .62)));
  vec3 pearl = mix(base, film, .55) * (.45 + .6 * wrap) + env * (.18 + .6 * fres);
  vec3 c = M < .5 ? lacquer : M < 1.5 ? chrome : pearl;
  c *= .35 + .65 * ao;
  return vec4(c, 1. + ao);
}`;

const source = (pattern, object) => `${COMMON}
${PATTERNS[pattern]}
${object ? lit(object) : ''}
void main() {
  vec2 u = (gl_FragCoord.xy - .5 * R) / min(R.x, R.y * .6);
  float y = gl_FragCoord.y / R.y;
  float k = clamp((y - F.x) / (F.y - F.x), 0., 1.);
  vec3 c = mix(C0, pattern(u), k * k * (3. - 2. * k));
  ${object ? 'vec4 o = object(u); c = o.a >= 1. ? o.rgb : c * (1. - o.a);' : ''}
  c = c / (1. + max(max(c.r, max(c.g, c.b)) - 1., 0.));
  c += (hash(gl_FragCoord.xy + fract(T) * 91.) - .5) * .038;  // film grain
  gl_FragColor = vec4(c, 1.);
}`;

let gl;
let canvas;
let failed = false;
const programs = new Map();

function context() {
  if (gl || failed) return gl;
  canvas = document.createElement('canvas');
  gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { failed = true; return null; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; programs.clear(); });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return gl;
}

function program(pattern, object) {
  const key = `${pattern}/${object ?? ''}`;
  if (programs.has(key)) return programs.get(key);
  const p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, source(pattern, object)]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
  }
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  const entry = { p, at: null };
  programs.set(key, entry);
  return entry;
}

/** Compiles ahead of time, so a story does not stutter as it opens. */
export function warm({ pattern, object }) {
  if (context()) program(pattern, object);
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * Draws one frame and copies it to a 2D context.
 * art: { pattern, object, colors[4], tint[2], at[x, y, size], fade[a, b], material }
 */
export function draw(target, w, h, art, time, beat) {
  if (!context()) return false;
  const entry = program(art.pattern, art.object);
  if (!entry.at) {
    if (!gl.getProgramParameter(entry.p, gl.LINK_STATUS)) {
      const log = gl.getAttachedShaders(entry.p).map((s) => gl.getShaderInfoLog(s)).join('\n');
      console.error('shader', art.pattern, art.object, log);
      failed = true;
      gl = null;
      return false;
    }
    entry.at = Object.fromEntries(['R', 'T', 'B', 'C0', 'C1', 'C2', 'C3', 'O1', 'O2', 'P', 'F', 'M', 'V'].map((n) => [n, gl.getUniformLocation(entry.p, n)]));
  }
  if (canvas.width < w || canvas.height < h) {
    canvas.width = Math.max(canvas.width, w);
    canvas.height = Math.max(canvas.height, h);
  }
  gl.viewport(0, 0, w, h);
  gl.useProgram(entry.p);
  const at = entry.at;
  gl.uniform2f(at.R, w, h);
  gl.uniform1f(at.T, time);
  gl.uniform1f(at.B, beat);
  art.colors.forEach((c, i) => gl.uniform3fv(at[`C${i}`], rgb(c)));
  gl.uniform2fv(at.F, art.fade ?? [-1, -0.5]);
  if (art.object) {
    const [x, y, size] = art.at ?? [0, 0, 0.4];
    const [tiltX, tiltY, move] = POSE[art.object];
    const drift = Math.sin(time * 0.9);
    gl.uniform3fv(at.O1, rgb(art.tint[0]));
    gl.uniform3fv(at.O2, rgb(art.tint[1]));
    gl.uniform1f(at.M, art.material ?? 0);
    gl.uniform3f(at.P, x, y + drift * 0.012, size);
    const rx = tiltX + Math.sin(time * 0.7) * 0.12;
    const spin = { sway: tiltY + Math.sin(time * 0.8) * 0.38, spin: time * 0.6, tumble: time * 0.5, fly: tiltY + Math.sin(time * 0.6) * 0.3 }[move];
    const rz = { tumble: Math.sin(time * 0.5) * 0.35, fly: 0.35 + Math.sin(time * 0.9) * 0.12 }[move] ?? Math.sin(time * 0.6) * 0.07;
    gl.uniform4f(at.V, rx, spin, rz, 1 + beat * (art.object === 'heart' ? 0.07 : 0.03));
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  target.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  return true;
}
