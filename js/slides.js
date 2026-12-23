// One function per story. Everything from the user's file goes in with
// textContent, never as HTML.
const SVG = 'http://www.w3.org/2000/svg';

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

function shape(kind) {
  if (!kind.startsWith('burst')) return h('div', { class: `shape ${kind}`, 'aria-hidden': 'true' });
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  svg.setAttribute('class', `shape ${kind}`);
  svg.setAttribute('aria-hidden', 'true');
  const star = document.createElementNS(SVG, 'polygon');
  const points = Array.from({ length: 32 }, (_, i) => {
    const r = i % 2 ? 30 : 50;
    const a = (i / 32) * Math.PI * 2;
    return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
  });
  star.setAttribute('points', points.join(' '));
  svg.append(star);
  return svg;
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

// colours: background, text, accent shape
const look = {
  tomato: ['#ff4a1c', '#141210', '#cdf545'],
  acid: ['#cdf545', '#141210', '#ff90c2'],
  cobalt: ['#2340ff', '#ffffff', '#ff4a1c'],
  pink: ['#ff90c2', '#141210', '#ff4a1c'],
  sun: ['#ffc400', '#141210', '#2340ff'],
  ink: ['#141210', '#fff3dc', '#2340ff'],
  green: ['#00a36c', '#141210', '#ffc400'],
  cream: ['#fff3dc', '#141210', '#ff4a1c'],
};

/** Returns [{ look, shape, nodes: () => [...] }], skipping stories without data. */
export function buildSlides(s, t, ending) {
  const f = formatters(t);
  const counter = (cls, value) => h('p', { class: cls, 'data-count': value, text: f.num(value) });
  const year = s.year === 'all' ? null : s.year;
  const slides = [];
  const add = (colors, decor, nodes, extra = {}) => slides.push({ colors: look[colors], decor, nodes, ...extra });
  const [introTitle, introText, introHint] = t.intro(year);

  add('tomato', 'burst', () => [h('h2', { class: 'big', text: introTitle }), p('kicker', introText), p('small', introHint)]);

  if (s.videos) {
    add('cobalt', 'rings', () => [title(t.videos[0]), counter('mega', s.videos), p('kicker', t.videos[1]), p('text', t.videos[2](f.num(s.perDay)))]);
    const hours = Math.round(s.minutes / 60);
    add('acid', 'blob', () => [
      title(t.time[0]), counter('mega', hours), p('kicker', t.time[1]),
      p('sticker', hours >= 48 ? t.time[2](f.num(Math.round(hours / 24))) : t.time[3](f.num(s.activeDays))),
      p('small', t.time[4]),
    ]);
    add('ink', 'burst low', () => [
      title(t.clock[0]), h('p', { class: 'big', text: f.time(new Date(2000, 0, 1, s.peakHour).getTime()) }),
      ...chart(s.hours, s.peakHour, [0, 6, 12, 18, 23].map(f.hour)),
      p('text', s.nightShare >= 0.15 ? t.clock[1](Math.round(s.nightShare * 100)) : t.clock[2]),
    ]);
    add('pink', 'stripes', () => [
      title(t.marathon[0]), h('p', { class: 'big', text: f.span(s.longest.seconds) }),
      p('kicker', t.marathon[1](f.num(s.longest.videos), f.day(s.longest.start))), p('text', t.marathon[2]),
    ]);
    const busiest = new Date(`${s.busiest.day}T12:00:00`).getTime();
    add('sun', 'rings', () => [title(t.busiest[0]), h('p', { class: 'big', text: f.day(busiest) }), p('kicker', t.busiest[1](f.num(s.busiest.videos))), p('sticker', t.busiest[2](s.streak))]);
    add('cream', 'blob', () => {
      const link = /^https:\/\/(www\.)?tiktok(v)?\.com\//.test(s.first.link)
        ? h('a', { class: 'btn', href: s.first.link, target: '_blank', rel: 'noopener noreferrer', text: t.first[2] }) : null;
      return [title(t.first[0]), h('p', { class: 'big', text: f.day(s.first.t) }), p('kicker', t.first[1](f.time(s.first.t))), link && h('div', {}, link)];
    });
  }
  if (s.likes) {
    add('tomato', 'burst', () => [
      title(t.hearts[0]), counter('mega', s.likes), p('kicker', t.hearts[1]),
      s.likeRate > 0 && s.likeRate <= 0.5 ? p('text', t.hearts[2](f.num(Math.round(1 / s.likeRate)))) : null,
      s.favorites ? p('sticker', t.hearts[3](f.num(s.favorites))) : null,
    ]);
  }
  if (s.comments) {
    add('green', 'blob', () => [
      title(t.mood[0]), s.emojis.length ? p('emojis', s.emojis.map((e) => `${e.value}\uFE0F`).join(' ')) : null,
      p('kicker', t.mood[1][s.moods[0]?.mood ?? 'none']), p('small', t.mood[2](f.num(s.comments))),
    ]);
  }
  if (s.topSearches.length) {
    add('cobalt', 'stripes', () => [
      title(t.searches[0]),
      h('ol', { class: 'rank' }, ...s.topSearches.map((x, i) => h('li', {}, h('b', { text: String(i + 1) }), h('span', { text: x.value })))),
      p('text', t.searches[1](f.num(s.searches))),
    ]);
  }
  if (s.shares) {
    add('pink', 'burst low', () => [
      title(t.shares[0]), counter('mega', s.shares), p('kicker', t.shares[1]),
      s.shareMethod ? p('sticker', t.shares[2](s.shareMethod)) : null, p('text', t.shares[3]),
    ]);
  }
  if (s.videos) {
    add('acid', 'rings', () => [
      title(t.months[0]), ...chart(s.months, s.peakMonth, [0, 3, 6, 9, 11].map((m) => f.month(m).slice(0, 3))),
      p('kicker', t.months[1](f.month(s.peakMonth))),
    ]);
  }
  const [name, line] = t.characters[s.character];
  add('ink', 'burst', () => [p('kicker', t.reveal), h('h2', { class: 'big name', text: name }), p('text', line)], { confetti: true, seconds: 8 });
  add('sun', 'blob', () => ending(), { last: true });
  return slides;
}

export function renderSlide(slide) {
  const [bg, fg, accent] = slide.colors;
  const content = h('div', { class: 'content' }, ...slide.nodes().filter(Boolean));
  [...content.children].forEach((child, i) => child.style.setProperty('--i', i));
  const node = h('div', { class: 'slide' }, shape(slide.decor), content);
  const word = content.querySelector('.mega')?.dataset.count;
  if (word) {
    if (content.querySelector('.mega').textContent.length > 6) content.querySelector('.mega').classList.add('long');
    const echo = h('div', { class: 'echo', 'aria-hidden': 'true' },
      ...Array.from({ length: 7 }, (_, i) => {
        const row = h('p', { text: Array(6).fill(content.querySelector('.mega').textContent).join(' ✳ ') });
        row.style.setProperty('--n', i);
        return row;
      }));
    node.prepend(echo);
  }
  node.style.setProperty('--bg', bg);
  node.style.setProperty('--fg', fg);
  node.style.setProperty('--accent', accent);
  if (slide.confetti) {
    const colors = ['#ff4a1c', '#cdf545', '#2340ff', '#ff90c2', '#ffc400'];
    for (let i = 0; i < 46; i++) {
      const bit = h('i', { class: 'confetti', 'aria-hidden': 'true' });
      bit.style.setProperty('--x', `${Math.random() * 100}%`);
      bit.style.setProperty('--c', colors[i % colors.length]);
      bit.style.setProperty('--d', `${2.4 + Math.random() * 2}s`);
      bit.style.setProperty('--w', `${0.8 + Math.random() * 1.4}s`);
      bit.style.setProperty('--drift', `${Math.random() * 30 - 15}cqw`);
      node.append(bit);
    }
  }
  return node;
}
