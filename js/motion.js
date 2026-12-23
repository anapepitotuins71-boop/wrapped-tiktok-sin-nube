// Movement for the landing page: word-by-word headline, ribbons of running
// text, cards that pop in when you reach them, and one switch to stop it all.
import { h } from './slides.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function fillRibbons(groups) {
  document.querySelectorAll('.ribbon').forEach((ribbon, i) => {
    const words = groups[i % groups.length];
    // Two identical halves, so the loop has no seam.
    const half = () => h('span', {}, ...Array.from({ length: 3 }, () => words).flat().map((w) => h('b', { text: w })));
    ribbon.replaceChildren(h('div', {}, half(), half()));
  });
}

export function popOnScroll() {
  const items = document.querySelectorAll('.pop');
  if (calm.matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('can-pop');
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }
  }, { threshold: 0.2 });
  items.forEach((item, i) => {
    item.style.setProperty('--i', i % 4);
    seen.observe(item);
  });
}

/** The three phones lean towards the pointer. */
export function tiltPhones(area, deck) {
  if (calm.matches) return;
  area.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || document.body.classList.contains('still')) return;
    const box = area.getBoundingClientRect();
    deck.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -12}deg`);
    deck.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 22}deg`);
  });
  area.addEventListener('pointerleave', () => {
    deck.style.removeProperty('--rx');
    deck.style.removeProperty('--ry');
  });
}

/** Leans an element towards the mouse, like holding a card to the light. */
export function lean(element, degrees = 10) {
  if (calm.matches) return;
  element.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || document.body.classList.contains('still')) return;
    const box = element.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    element.style.setProperty('--tx', `${(0.5 - y) * degrees}deg`);
    element.style.setProperty('--ty', `${(x - 0.5) * degrees}deg`);
    element.style.setProperty('--gx', `${x * 100}%`);
    element.style.setProperty('--gy', `${y * 100}%`);
  });
  element.addEventListener('pointerleave', () => {
    element.style.removeProperty('--tx');
    element.style.removeProperty('--ty');
  });
}
