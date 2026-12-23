// Moving backgrounds, drawn on canvas behind each story. They breathe with the
// soundtrack's beat. One animation loop serves every canvas on the page.
import { sound } from './sound.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const live = new Set();
let running = false;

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
};

function paint(item, now) {
  const { canvas, scene, colors, ground } = item;
  const ratio = Math.min(devicePixelRatio || 1, 1.5);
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

function loop(now) {
  for (const item of live) {
    if (!item.canvas.isConnected) {
      if (item.shown) live.delete(item);
      continue;
    }
    const frozen = item.painted && (calm.matches || item.canvas.closest('.paused, .still'));
    if (!frozen) paint(item, now);
    item.shown = true;
    item.painted = item.canvas.clientWidth > 0;
  }
  running = live.size > 0;
  if (running) requestAnimationFrame(loop);
}

export function artCanvas(scene, ground, colors) {
  const canvas = document.createElement('canvas');
  canvas.className = 'art';
  canvas.setAttribute('aria-hidden', 'true');
  live.add({ canvas, scene, ground, colors });
  if (!running) {
    running = true;
    requestAnimationFrame(loop);
  }
  return canvas;
}
