// Keeps every visible canvas painted. The drawing itself lives in gl.js.
import { draw, warm } from './gl.js';
import { sound } from './sound.js';

export { warm };

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const items = new Map(); // canvas -> { art, seen, painted }
let running = false;
let last = 0;
let slow = 0;
let quality = 1;

const watcher = 'IntersectionObserver' in window
  ? new IntersectionObserver((list) => {
      for (const e of list) {
        const item = items.get(e.target);
        if (item) item.seen = e.isIntersecting;
      }
    }, { rootMargin: '80px' })
  : null;

function paint(canvas, item, now) {
  const wide = canvas.clientWidth;
  const tall = canvas.clientHeight;
  if (!wide || !tall) return;
  // Sharp enough to look sculpted, small enough to stay fluid.
  const ratio = Math.min((devicePixelRatio || 1) * 2, item.art.object ? 960 / wide : 600 / wide, 2) * quality;
  const w = Math.max(2, Math.round(wide * ratio));
  const h = Math.max(2, Math.round(tall * ratio));
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  const c = canvas.getContext('2d');
  const time = calm.matches ? 2.2 : now / 1000 + (item.art.offset ?? 0);
  if (!draw(c, w, h, item.art, time, calm.matches ? 0 : sound.pulse())) {
    // Without WebGL there is still colour, just no sculpture.
    const fill = c.createLinearGradient(0, 0, w * 0.5, h);
    item.art.colors.slice(0, 3).reverse().forEach((color, i) => fill.addColorStop(i / 2, color));
    c.fillStyle = fill;
    c.fillRect(0, 0, w, h);
  }
  item.painted = true;
}

function loop(now) {
  requestAnimationFrame(loop);
  const player = document.querySelector('dialog[open]');
  const gap = now - last;
  if (gap < (player ? 15 : 30)) return;
  last = now;
  // If frames keep arriving late, give up some sharpness.
  slow = gap > 55 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.25);
  if (slow > 14 && quality > 0.45) { quality *= 0.8; slow = 0; }

  for (const [canvas, item] of items) {
    if (!canvas.isConnected) {
      if (item.painted) { items.delete(canvas); watcher?.unobserve(canvas); }
      continue;
    }
    const idle = calm.matches || !item.seen || (player && !player.contains(canvas)) || canvas.closest('.paused, .still, .under');
    if (!item.painted || !idle) paint(canvas, item, now);
  }
}

export function artCanvas(art, className = 'art') {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  items.set(canvas, { art, seen: true, painted: false });
  watcher?.observe(canvas);
  if (!running) { running = true; requestAnimationFrame(loop); }
  return canvas;
}
