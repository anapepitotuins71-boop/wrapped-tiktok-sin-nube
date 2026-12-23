// One function per story. Everything from the user's file goes in with
// textContent, never as HTML.
import { artCanvas } from './art.js';

export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(Boolean));
  return node;
}

/** Wraps each word so it can arrive on its own. */
export function splitWords(node) {
  const words = node.textContent.trim().split(/\s+/);
  node.setAttribute('aria-label', words.join(' '));
  node.replaceChildren(...words.flatMap((word, i) => {
    const span = h('span', { class: 'word', 'aria-hidden': 'true', text: word });
    span.style.setProperty('--w', i);
    return [span, ' '];
  }));
}

const p = (cls, text) => h('p', { class: cls, text });
const title = (text) => h('h2', { class: 'title', text });

function chart(values, peak, labels) {
  const max = Math.max(...values, 1);
  const bars = h('div', { class: 'chart', 'aria-hidden': 'true' });
  values.forEach((v, i) => {
    const bar = h('i', i === peak ? { class: 'on' } : {});
    bar.style.setProperty('--h', `${(v / max) * 100}%`);
    bar.style.setProperty('--n', i);
    bars.append(bar);
  });
  return [bars, h('div', { class: 'axis', 'aria-hidden': 'true' }, ...labels.map((text) => h('span', { text })))];
}

export function formatters(t) {
  const num = new Intl.NumberFormat(t.locale, { useGrouping: 'always' });
  return {
    num: (n) => num.format(n),
    day: (ms) => new Date(ms).toLocaleDateString(t.locale, { day: 'numeric', month: 'long' }),
    time: (ms) => new Date(ms).toLocaleTimeString(t.locale, { hour: 'numeric', minute: '2-digit' }),
    hour: (n) => new Date(2000, 0, 1, n).toLocaleTimeString(t.locale, { hour: 'numeric' }),
    month: (m) => {
      const name = new Date(2000, m, 1).toLocaleDateString(t.locale, { month: 'long' });
      return name[0].toUpperCase() + name.slice(1);
    },
    span: (seconds) => {
      const minutes = Math.round(seconds / 60);
      return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
    },
  };
}

// top colour, bottom colour, text, and the two colours of the moving art
const look = {
  tomato: { ground: ['#ff5a1f', '#e8231a'], text: '#fff6e6', art: ['#cdf545', '#141210'] },
  acid: { ground: ['#e4ff5c', '#9fe03a'], text: '#141210', art: ['#ff5fa8', '#2340ff'] },
  cobalt: { ground: ['#2f4cff', '#0b1a8f'], text: '#ffffff', art: ['#ff4a1c', '#ff90c2'] },
  pink: { ground: ['#ffa3cf', '#ff5f95'], text: '#1c0a10', art: ['#ff4a1c', '#ffd23a'] },
  sun: { ground: ['#ffd21f', '#ff8a00'], text: '#141210', art: ['#2340ff', '#ff4a1c'] },
  ink: { ground: ['#1d1a2b', '#08070a'], text: '#fff3dc', art: ['#2340ff', '#ff4a1c'] },
  green: { ground: ['#10d98a', '#00805a'], text: '#06150f', art: ['#ffc400', '#cdf545'] },
  cream: { ground: ['#fff6e4', '#ffd9b0'], text: '#141210', art: ['#ff4a1c', '#ff90c2'] },
};

/** Returns the list of stories, skipping the ones without data. */
export function buildSlides(s, t, ending) {
  const f = formatters(t);
  const year = s.year === 'all' ? null : s.year;
  const counter = (cls, value) => h('p', { class: cls, 'data-count': value, text: f.num(value) });
  const slides = [];
  const add = (id, colors, scene, mood, nodes, extra = {}) =>
    slides.push({ id, look: look[colors], scene, mood, nodes, feel: t.feel[id], ...extra });
  const [introTitle, introText, introHint] = t.intro(year);

  add('intro', 'tomato', 'burst', 'bright', () => [h('h2', { class: 'big', text: introTitle }), p('kicker', introText), p('small', introHint)]);

  if (s.videos) {
    add('videos', 'cobalt', 'rings', 'bright', () => [title(t.videos[0]), counter('mega', s.videos), p('kicker', t.videos[1]), p('text', t.videos[2](f.num(s.perDay)))]);
    const hours = Math.round(s.minutes / 60);
    add('time', 'acid', 'blobs', 'bright', () => [
      title(t.time[0]), counter('mega', hours), p('kicker', t.time[1]),
      p('sticker', hours >= 48 ? t.time[2](f.num(Math.round(hours / 24))) : t.time[3](f.num(s.activeDays))),
      p('small', t.time[4]),
    ]);
    add('clock', 'ink', 'waves', 'night', () => [
      title(t.clock[0]), h('p', { class: 'big', text: f.time(new Date(2000, 0, 1, s.peakHour).getTime()) }),
      ...chart(s.hours, s.peakHour, [0, 6, 12, 18, 23].map(f.hour)),
      p('text', s.nightShare >= 0.15 ? t.clock[1](Math.round(s.nightShare * 100)) : t.clock[2]),
    ]);
    add('marathon', 'pink', 'bars', 'hype', () => [
      title(t.marathon[0]), h('p', { class: 'big', text: f.span(s.longest.seconds) }),
      p('kicker', t.marathon[1](f.num(s.longest.videos), f.day(s.longest.start))), p('text', t.marathon[2]),
    ]);
    const busiest = new Date(`${s.busiest.day}T12:00:00`).getTime();
    add('busiest', 'sun', 'tunnel', 'hype', () => [title(t.busiest[0]), h('p', { class: 'big', text: f.day(busiest) }), p('kicker', t.busiest[1](f.num(s.busiest.videos))), p('sticker', t.busiest[2](s.streak))]);
    add('first', 'cream', 'blobs', 'tender', () => {
      const link = /^https:\/\/(www\.)?tiktok(v)?\.com\//.test(s.first.link)
        ? h('a', { class: 'btn', href: s.first.link, target: '_blank', rel: 'noopener noreferrer', text: t.first[2] }) : null;
      return [title(t.first[0]), h('p', { class: 'big', text: f.day(s.first.t) }), p('kicker', t.first[1](f.time(s.first.t))), link && h('div', {}, link)];
    });
  }
  if (s.likes) {
    add('hearts', 'tomato', 'burst', 'tender', () => [
      title(t.hearts[0]), counter('mega', s.likes), p('kicker', t.hearts[1]),
      s.likeRate > 0 && s.likeRate <= 0.5 ? p('text', t.hearts[2](f.num(Math.round(1 / s.likeRate)))) : null,
      s.favorites ? p('sticker', t.hearts[3](f.num(s.favorites))) : null,
    ]);
  }
  if (s.comments) {
    add('mood', 'green', 'waves', 'bright', () => [
      title(t.mood[0]), s.emojis.length ? p('emojis', s.emojis.map((e) => `${e.value}\uFE0F`).join(' ')) : null,
      p('kicker', t.mood[1][s.moods[0]?.mood ?? 'none']), p('small', t.mood[2](f.num(s.comments))),
    ]);
  }
  if (s.topSearches.length) {
    add('searches', 'cobalt', 'bars', 'night', () => [
      title(t.searches[0]),
      h('ol', { class: 'rank' }, ...s.topSearches.map((x, i) => h('li', {}, h('b', { text: String(i + 1) }), h('span', { text: x.value })))),
      p('text', t.searches[1](f.num(s.searches))),
    ]);
  }
  if (s.shares) {
    add('shares', 'pink', 'rings', 'tender', () => [
      title(t.shares[0]), counter('mega', s.shares), p('kicker', t.shares[1]),
      s.shareMethod ? p('sticker', t.shares[2](s.shareMethod)) : null, p('text', t.shares[3]),
    ]);
  }
  if (s.videos) {
    add('months', 'acid', 'tunnel', 'hype', () => [
      title(t.months[0]), ...chart(s.months, s.peakMonth, [0, 3, 6, 9, 11].map((m) => f.month(m).slice(0, 3))),
      p('kicker', t.months[1](f.month(s.peakMonth))),
    ]);
  }
  const [name, line] = t.characters[s.character];
  add('reveal', 'ink', 'tunnel', 'hype', () => [p('kicker', t.reveal), h('h2', { class: 'big name', text: name }), p('text', line)], { confetti: true, countdown: 1.9, seconds: 9 });
  add('end', 'sun', 'blobs', 'bright', () => ending(), { last: true });
  return slides;
}

export function renderSlide(slide) {
  const { ground, text, art } = slide.look;
  const feel = slide.feel ? p('feel', slide.feel) : null;
  const content = h('div', { class: 'content' }, feel, ...slide.nodes().filter(Boolean));
  content.querySelectorAll('h2').forEach(splitWords);
  [...content.children].forEach((child, i) => child.style.setProperty('--i', i));
  const node = h('div', { class: 'slide' }, artCanvas(slide.scene, ground, art), content);
  node.style.setProperty('--bg', ground[0]);
  node.style.setProperty('--fg', text);
  node.style.setProperty('--accent', art[0]);

  const mega = content.querySelector('.mega');
  if (mega) {
    if (mega.textContent.length > 6) mega.classList.add('long');
    const echo = h('div', { class: 'echo', 'aria-hidden': 'true' },
      ...Array.from({ length: 7 }, () => h('p', { text: Array(6).fill(mega.textContent).join(' ✳ ') })));
    content.before(echo);
  }
  const wait = slide.countdown ?? 0;
  if (wait) {
    node.style.setProperty('--base', `${wait}s`);
    node.append(h('div', { class: 'countdown', 'aria-hidden': 'true' }, ...['3', '2', '1'].map((n, i) => {
      const digit = h('b', { text: n });
      digit.style.setProperty('--n', i);
      return digit;
    })));
  }
  if (slide.confetti) {
    const colors = ['#ff4a1c', '#cdf545', '#2340ff', '#ff90c2', '#ffc400'];
    for (let i = 0; i < 90; i++) {
      const bit = h('i', { class: 'confetti', 'aria-hidden': 'true' });
      bit.style.setProperty('--x', `${Math.random() * 100}%`);
      bit.style.setProperty('--c', colors[i % colors.length]);
      bit.style.setProperty('--d', `${2.2 + Math.random() * 2.4}s`);
      bit.style.setProperty('--w', `${wait + Math.random() * 1.2}s`);
      bit.style.setProperty('--drift', `${Math.random() * 40 - 20}cqw`);
      node.append(bit);
    }
  }
  return node;
}
