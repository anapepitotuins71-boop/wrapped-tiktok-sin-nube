// Movement for the landing page: word-by-word headline, ribbons of running
// text, cards that pop in when you reach them, and one switch to stop it all.
import { h } from './slides.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function splitHeadline(node) {
  const words = node.textContent.trim().split(/\s+/);
  node.setAttribute('aria-label', words.join(' '));
  node.replaceChildren(...words.flatMap((word, i) => {
    const span = h('span', { class: 'word', 'aria-hidden': 'true', text: word });
    span.style.setProperty('--i', i);
    return [span, ' '];
  }));
}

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
