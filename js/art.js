// Moving backgrounds, drawn on canvas behind each story. They breathe with the
// soundtrack's beat. One animation loop serves every canvas on the page.
import { sound } from './sound.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const live = new Set();
let running = false;
const items = new WeakMap();
const watcher = 'IntersectionObserver' in window
  ? new IntersectionObserver((list) => list.forEach((e) => { const i = items.get(e.target); if (i) i.seen = e.isIntersecting; }))
  : null;

const TAU = Math.PI * 2;

function shadow(c, w, on = true) {
  c.shadowColor = on ? 'rgba(0,0,0,.28)' : 'transparent';
  c.shadowBlur = on ? w * 0.06 : 0;
  c.shadowOffsetY = on ? w * 0.025 : 0;
}

function star(c, x, y, outer, inner, points, turn, color) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = turn + (i / (points * 2)) * TAU;
    c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function blob(c, x, y, r, t, seed, color) {
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * TAU;
    const k = 1 + 0.16 * Math.sin(3 * a + t * 1.3 + seed) + 0.1 * Math.sin(5 * a - t * 1.9 + seed * 2);
    c.lineTo(x + r * k * Math.cos(a), y + r * k * Math.sin(a));
  }
  c.fillStyle = color;
  c.fill();
}

const SCENES = {
  burst(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    const s = 1 + beat * 0.07;
    shadow(c, u);
    star(c, w * 0.92, h * 0.1, u * 0.62 * s, u * 0.38 * s, 14, t * 0.25, a);
    star(c, w * 0.92, h * 0.1, u * 0.36 * s, u * 0.22 * s, 14, -t * 0.4, b);
    star(c, w * 0.02, h * 0.97, u * 0.46 * s, u * 0.24 * s, 11, -t * 0.3, b);
    star(c, w * 0.02, h * 0.97, u * 0.22 * s, u * 0.12 * s, 11, t * 0.6, a);
  },
  rings(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    c.lineWidth = u * (0.055 + beat * 0.012);
    for (let i = 11; i >= 0; i--) {
      const k = (i + (t * 0.55) % 1) / 12;
      c.beginPath();
      c.arc(w * 1.02, h * 0.98, k * u * 1.25, 0, TAU);
      c.strokeStyle = (i - Math.floor(t * 0.55)) % 2 ? a : b;
      c.globalAlpha = 1 - k * 0.75;
      c.stroke();
    }
    c.globalAlpha = 1;
    shadow(c, u);
    star(c, w * 0.1, h * 0.14, u * 0.13 * (1 + beat * 0.3), u * 0.05, 8, t, b);
  },
  blobs(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    const s = 1 + beat * 0.05;
    shadow(c, u);
    blob(c, w * 0.95, h * 0.08, u * 0.48 * s, t, 1, a);
    blob(c, w * 0.88, h * 0.11, u * 0.28 * s, t * 1.4, 4, b);
    blob(c, w * 0.02, h * 0.99, u * 0.4 * s, t * 0.8, 2, b);
    blob(c, w * 0.12, h * 0.98, u * 0.2 * s, t * 1.2, 7, a);
  },
  waves(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    for (let i = 0; i < 5; i++) {
      const base = h * (0.77 + i * 0.055);
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += w / 40) {
        c.lineTo(x, base + Math.sin((x / w) * 6 + t * 2 + i * 0.9) * h * (0.028 + beat * 0.012));
      }
      c.lineTo(w, h);
      shadow(c, u);
      c.fillStyle = i % 2 ? b : a;
      c.fill();
    }
    shadow(c, u);
    blob(c, w * 0.96, h * 0.06, u * 0.3 * (1 + beat * 0.06), t, 3, a);
  },
  bars(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const level = 0.02 + 0.055 * Math.abs(Math.sin(t * 2.2 + i * 1.7)) + beat * 0.022 * ((i * 7) % 3);
      c.fillStyle = i % 2 ? b : a;
      shadow(c, u);
      c.beginPath();
      c.roundRect((i * w) / n + w * 0.008, h * (1 - level), w / n - w * 0.016, h * level + 40, w * 0.04);
      c.fill();
      c.beginPath();
      c.roundRect((i * w) / n + w * 0.008, -40, w / n - w * 0.016, 40 + h * level * 0.5, w * 0.04);
      c.fill();
    }
  },
  tunnel(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    c.save();
    c.translate(w * 0.86, h * 0.14);
    for (let i = 9; i >= 0; i--) {
      const k = (i + (t * 0.7) % 1) / 10;
      const size = k * k * u * 1.5 * (1 + beat * 0.05);
      c.save();
      c.rotate(t * 0.3 + k * 1.6);
      shadow(c, u);
      c.fillStyle = (i - Math.floor(t * 0.7)) % 2 ? a : b;
      c.globalAlpha = 0.95 - k * 0.6;
      c.beginPath();
      c.roundRect(-size / 2, -size / 2, size, size, size * 0.24);
      c.fill();
      c.restore();
    }
    c.restore();
  },
  stripes(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    for (const [cy, turn, speed] of [[h * 0.07, -0.16, 1], [h * 0.93, -0.16, -1]]) {
      c.save();
      c.translate(w / 2, cy);
      c.rotate(turn);
      const step = u * 0.14;
      for (let i = -10; i < 11; i++) {
        c.fillStyle = i % 2 ? a : b;
        const x = i * step + ((t * speed * step) % (step * 2));
        c.beginPath();
        c.moveTo(x, -u * 0.12 - beat * u * 0.02);
        c.lineTo(x + step, -u * 0.12 - beat * u * 0.02);
        c.lineTo(x + step * 0.4, u * 0.12);
        c.lineTo(x - step * 0.6, u * 0.12);
        c.fill();
      }
      c.restore();
    }
  },
  night(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    for (let i = 0; i < 70; i++) {
      const x = ((i * 0.618) % 1) * w;
      const y = ((i * 0.414) % 1) * h;
      c.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.5 + i));
      star(c, x, y, u * (0.008 + (i % 5) * 0.003), u * 0.002, 4, 0, i % 3 ? '#fff' : b);
    }
    c.globalAlpha = 1;
    // a crescent moon
    c.fillStyle = a;
    c.beginPath();
    c.arc(w * 0.82, h * 0.1, u * 0.11 * (1 + beat * 0.05), 0, TAU);
    c.fill();
    c.fillStyle = '#171533';
    c.beginPath();
    c.arc(w * 0.82 - u * 0.055, h * 0.1 - u * 0.03, u * 0.1, 0, TAU);
    c.fill();
  },
  checker(c, w, h, t, beat, [a]) {
    const u = Math.min(w, h * 0.6);
    const size = u / 6;
    c.fillStyle = a;
    c.globalAlpha = 0.9;
    for (let row = 0; row * size < h + size; row++) {
      const fromEdge = Math.min(row * size, h - row * size) / h;
      if (fromEdge > 0.14) continue;
      for (let col = -1; col * size < w + size; col++) {
        if ((row + col) % 2) continue;
        const bend = Math.sin(t * 2 + row * 0.6 + col * 0.4) * size * 0.28;
        const k = 1 - fromEdge * 6 + beat * 0.08;
        c.fillRect(col * size + bend, row * size, size * k, size * k);
      }
    }
    c.globalAlpha = 1;
  },
  doodles(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    // hand-drawn lines that keep being redrawn, like a notebook margin
    const wobble = Math.floor(t * 8);
    c.lineCap = 'round';
    c.lineWidth = u * 0.018;
    const places = [[0.05, 0.035], [0.93, 0.07], [0.97, 0.55], [0.02, 0.6], [0.04, 0.975], [0.95, 0.96]];
    places.forEach(([px, py], n) => {
      c.strokeStyle = n % 2 ? a : b;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const k = i / 40;
        const jitter = Math.sin(wobble * 7 + i * 13 + n) * u * 0.004;
        const r = u * (n % 3 === 0 ? 0.02 + k * 0.09 : 0.07);
        const x = n % 3 === 1 ? (k - 0.5) * u * 0.28 : Math.cos(k * TAU * (n % 3 === 0 ? 3 : 1.15)) * r;
        const y = n % 3 === 1 ? Math.sin(k * TAU * 3) * u * 0.03 : Math.sin(k * TAU * (n % 3 === 0 ? 3 : 1.15)) * r;
        c.lineTo(w * px + x + jitter, h * py + y + jitter + beat * u * 0.008);
      }
      c.stroke();
    });
  },
  hearts(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    for (let i = 0; i < 26; i++) {
      const rise = (t * (0.05 + (i % 4) * 0.02) + i * 0.173) % 1;
      const x = ((i * 0.618) % 1) * w + Math.sin(t + i) * u * 0.04;
      const s = u * (0.02 + (i % 5) * 0.011) * (1 + beat * 0.18);
      c.save();
      c.translate(x, h * (1.05 - rise * 1.15));
      c.globalAlpha = 0.85 - rise * 0.6;
      c.fillStyle = i % 2 ? a : b;
      c.beginPath();
      c.moveTo(0, s);
      c.bezierCurveTo(-s * 2.2, -s * 0.4, -s * 0.8, -s * 2, 0, -s * 0.7);
      c.bezierCurveTo(s * 0.8, -s * 2, s * 2.2, -s * 0.4, 0, s);
      c.fill();
      c.restore();
    }
  },
  planes(c, w, h, t, beat, [a, b]) {
    const u = Math.min(w, h * 0.6);
    for (let i = 0; i < 6; i++) {
      const k = (t * (0.09 + (i % 3) * 0.02) + i * 0.29) % 1;
      const path = (q) => [q * w * 1.4 - w * 0.2, h * ((i * 0.19 + 0.06) % 1) + Math.sin(q * 6 + i) * u * 0.1];
      c.setLineDash([u * 0.02, u * 0.025]);
      c.lineWidth = u * 0.006;
      c.strokeStyle = a;
      c.beginPath();
      for (let j = 0; j <= 20; j++) c.lineTo(...path(k - 0.22 + j * 0.01));
      c.stroke();
      c.setLineDash([]);
      const [x, y] = path(k);
      const [nx, ny] = path(k + 0.01);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(ny - y, nx - x));
      const s = u * 0.06 * (1 + beat * 0.12);
      c.fillStyle = i % 2 ? b : a;
      c.beginPath();
      c.moveTo(s, 0);
      c.lineTo(-s, -s * 0.7);
      c.lineTo(-s * 0.4, 0);
      c.lineTo(-s, s * 0.7);
      c.fill();
      c.restore();
    }
  },
  rays(c, w, h, t, beat, [a, b]) {
    const r = Math.hypot(w, h);
    for (let i = 0; i < 20; i++) {
      c.beginPath();
      c.moveTo(w / 2, h * 0.52);
      c.arc(w / 2, h * 0.52, r, t * 0.22 + (i / 20) * TAU, t * 0.22 + ((i + 0.5) / 20) * TAU);
      c.fillStyle = i % 2 ? a : b;
      c.globalAlpha = 0.2 + beat * 0.14;
      c.fill();
    }
    c.globalAlpha = 1;
  },
};

// One shaded ball, drawn once per colour and then stamped many times.
const sprites = new Map();
function ball(color) {
  if (sprites.has(color)) return sprites.get(color);
  const s = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const c = s.getContext('2d');
  c.beginPath();
  c.arc(64, 64, 62, 0, TAU);
  c.fillStyle = color;
  c.fill();
  for (const [x, y, inner, outer, from, to] of [
    [48, 40, 10, 100, 'rgba(0,0,0,0)', 'rgba(0,0,0,.62)'],
    [44, 36, 0, 34, 'rgba(255,255,255,.95)', 'rgba(255,255,255,0)'],
  ]) {
    const g = c.createRadialGradient(x, y, inner, x, y, outer);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    c.fillStyle = g;
    c.fill();
  }
  sprites.set(color, s);
  return s;
}

/** A glossy knotted tube turning in space, with real perspective. */
function knot(c, cx, cy, size, t, color) {
  const sprite = ball(color);
  const spin = t * 0.7;
  const tip = Math.sin(t * 0.45) * 0.7 + 0.5;
  const points = [];
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * TAU;
    const ring = 1 + 0.42 * Math.cos(3 * a);
    const x0 = ring * Math.cos(2 * a);
    const y0 = ring * Math.sin(2 * a);
    const z0 = 0.5 * Math.sin(3 * a);
    const x = x0 * Math.cos(spin) + z0 * Math.sin(spin);
    const z1 = z0 * Math.cos(spin) - x0 * Math.sin(spin);
    const y = y0 * Math.cos(tip) - z1 * Math.sin(tip);
    const z = y0 * Math.sin(tip) + z1 * Math.cos(tip);
    points.push([x, y, z]);
  }
  points.sort((p, q) => p[2] - q[2]);
  for (const [x, y, z] of points) {
    const depth = 4 / (4 - z);
    const r = size * 0.2 * depth;
    c.drawImage(sprite, cx + x * size * 0.68 * depth - r, cy + y * size * 0.68 * depth - r, r * 2, r * 2);
  }
}

function sphere(c, x, y, r, color) {
  c.drawImage(ball(color), x - r, y - r, r * 2, r * 2);
}

// The knot and the spheres appear only on a few stories: [x, y, size].
const DEPTH = { burst: [0.86, 0.13, 0.19], rays: [0.82, 0.12, 0.16], hero: [0.55, 0.13, 0.17] };
const SPHERES = new Set(['burst', 'blobs', 'rays', 'hero']);

function paint(item, now) {
  const { canvas, scene, colors, ground } = item;
  // Big canvases are soft shapes, so they can be drawn small and scaled up.
  const ratio = Math.min(devicePixelRatio || 1, 1.25, 640 / Math.max(canvas.clientWidth, 1));
  const w = Math.round(canvas.clientWidth * ratio);
  const h = Math.round(canvas.clientHeight * ratio);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  const c = canvas.getContext('2d');
  const t = calm.matches ? 1.7 : now / 1000;
  const beat = calm.matches ? 0 : sound.pulse();

  shadow(c, 0, false);
  const fill = c.createLinearGradient(0, 0, w * 0.4, h);
  fill.addColorStop(0, ground[0]);
  fill.addColorStop(1, ground[1]);
  c.fillStyle = fill;
  c.fillRect(0, 0, w, h);
  SCENES[scene](c, w, h, t, beat, colors);

  const u = Math.min(w, h * 0.6);
  const place = item.place ?? scene;
  shadow(c, 0, false);
  if (DEPTH[place]) {
    const [kx, ky, ks] = DEPTH[place];
    knot(c, w * kx, h * ky + Math.sin(t * 1.4) * u * 0.02, u * ks * (1 + beat * 0.06), t, colors[0]);
  }
  if (SPHERES.has(place)) {
    for (const [x, y, r, phase, which] of [[0.06, 0.34, 0.055, 0, 1], [0.95, 0.72, 0.085, 2, 0], [0.8, 0.93, 0.04, 4, 1]]) {
      sphere(c, w * x, h * y + Math.sin(t * 1.1 + phase) * u * 0.05, u * r * (1 + beat * 0.12), colors[which]);
    }
  }

  // Slow sparks drifting up, for depth.
  shadow(c, 0, false);
  c.fillStyle = colors[0];
  for (let i = 0; i < 18; i++) {
    const x = ((i * 0.618) % 1) * w + Math.sin(t + i) * w * 0.03;
    const y = h - (((t * (0.02 + (i % 5) * 0.012) + i * 0.137) % 1) * h);
    c.globalAlpha = 0.5;
    c.beginPath();
    c.arc(x, y, w * (0.004 + (i % 4) * 0.003), 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
}

let drawn = 0;
function loop(now) {
  if (now - drawn < 32) return requestAnimationFrame(loop);
  drawn = now;
  for (const item of live) {
    if (!item.canvas.isConnected) {
      if (item.shown) live.delete(item);
      continue;
    }
    const hiddenByPlayer = document.querySelector('dialog[open]') && !item.canvas.closest('dialog');
    const frozen = item.painted && (calm.matches || hiddenByPlayer || !item.seen || item.canvas.closest('.paused, .still'));
    if (!frozen) paint(item, now);
    item.shown = true;
    item.painted = item.canvas.clientWidth > 0;
  }
  running = live.size > 0;
  if (running) requestAnimationFrame(loop);
}

export function artCanvas(scene, ground, colors, place) {
  const canvas = document.createElement('canvas');
  canvas.className = 'art';
  canvas.setAttribute('aria-hidden', 'true');
  const item = { canvas, scene, ground, colors, place, seen: true };
  live.add(item);
  // Nothing is drawn for canvases scrolled out of view.
  watcher?.observe(canvas);
  items.set(canvas, item);
  if (!running) {
    running = true;
    requestAnimationFrame(loop);
  }
  return canvas;
}
