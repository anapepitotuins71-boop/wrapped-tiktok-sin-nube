// Each story is its own little poster: a receipt, a calendar page, a polaroid,
// a dial, a chat... Everything from the user's file goes in with textContent,
// never as HTML.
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

/** Sets CSS custom properties (the page's security policy forbids style=""). */
function vars(node, values) {
  for (const [key, value] of Object.entries(values)) node.style.setProperty(`--${key}`, value);
  return node;
}

/** Wraps each word so it can arrive on its own. */
export function splitWords(node) {
  const words = node.textContent.trim().split(/\s+/);
  node.setAttribute('aria-label', words.join(' '));
  node.replaceChildren(...words.flatMap((word, i) => [vars(h('span', { class: 'word', 'aria-hidden': 'true', text: word }), { w: i }), ' ']));
}

const p = (cls, text) => h('p', { class: cls, text });
const title = (text) => h('h2', { class: 'title', text });
const box = (cls, ...children) => h('div', { class: cls }, ...children);
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));

export function formatters(t) {
  const num = new Intl.NumberFormat(t.locale, { useGrouping: 'always' });
  const capital = (s) => s[0].toUpperCase() + s.slice(1);
  return {
    num: (n) => num.format(n),
    day: (ms) => new Date(ms).toLocaleDateString(t.locale, { day: 'numeric', month: 'long' }),
    time: (ms) => new Date(ms).toLocaleTimeString(t.locale, { hour: 'numeric', minute: '2-digit' }),
    month: (m) => capital(new Date(2000, m, 1).toLocaleDateString(t.locale, { month: 'long' })),
    weekday: (ms) => capital(new Date(ms).toLocaleDateString(t.locale, { weekday: 'long' })),
    span: (seconds) => {
      const minutes = Math.round(seconds / 60);
      return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
    },
  };
}

const faces = { owl: '🦉', marathon: '🏃', skipper: '⚡', heart: '💘', chatter: '💬', detective: '🔎', calm: '🍃' };
const bubbles = { laugh: '😂', love: '🥰', hype: '🔥', sad: '🥺', angry: '😤' };

// Per story: top and bottom colour, text, the two colours of the moving
// background, which background it is, the music's mood.
const looks = {
  intro: [['#ff5a1f', '#d91414'], '#fff6e6', ['#cdf545', '#141210'], 'burst', 'bright'],
  videos: [['#2f4cff', '#0b1a8f'], '#ffffff', ['#ff4a1c', '#ff90c2'], 'stripes', 'bright'],
  time: [['#e4ff5c', '#8fd62c'], '#141210', ['#ff5fa8', '#2340ff'], 'rings', 'bright'],
  clock: [['#171533', '#050409'], '#fff3dc', ['#ffd23a', '#6f8bff'], 'night', 'night'],
  marathon: [['#ff8ac2', '#e8367a'], '#1c0a10', ['#ffd23a', '#ff4a1c'], 'bars', 'hype'],
  busiest: [['#ffd21f', '#ff8a00'], '#141210', ['#2340ff', '#141210'], 'checker', 'hype'],
  first: [['#fff1d8', '#ffc9a3'], '#141210', ['#ff4a1c', '#2340ff'], 'doodles', 'tender'],
  hearts: [['#7a0626', '#25000d'], '#fff0f3', ['#ff2d5f', '#ff90c2'], 'hearts', 'tender'],
  mood: [['#10d98a', '#00604a'], '#04140e', ['#ffc400', '#cdf545'], 'blobs', 'bright'],
  searches: [['#101010', '#000000'], '#f4ffe0', ['#cdf545', '#2340ff'], 'tunnel', 'night'],
  shares: [['#59d5ff', '#1668e3'], '#04122e', ['#ffffff', '#ffd23a'], 'planes', 'tender'],
  months: [['#ff6a3d', '#b3123d'], '#fff6e6', ['#ffd23a', '#2340ff'], 'waves', 'hype'],
  reveal: [['#1d1a2b', '#050409'], '#fff3dc', ['#2340ff', '#ff4a1c'], 'rays', 'hype'],
  end: [['#ffd21f', '#ff7a00'], '#141210', ['#2340ff', '#ff4a1c'], 'blobs', 'bright'],
};

const LAYOUTS = {
  intro({ s, t }) {
    const [heading, line, hint] = t.intro(s.year === 'all' ? null : s.year);
    const year = s.year === 'all' ? t.all.toUpperCase() : String(s.year);
    return [
      box('tower', ...many(3, (i) => vars(h('span', { text: year, 'aria-hidden': String(i > 0) }), { n: i }))),
      box('tape', h('h2', { text: heading })),
      p('kicker', line),
      p('small', hint),
    ];
  },

  videos({ s, t, f, count }) {
    return [
      title(t.videos[0]),
      box('band', count('mega', s.videos)),
      p('kicker end-side', t.videos[1]),
      p('text end-side', t.videos[2](f.num(s.perDay))),
    ];
  },

  time({ s, t, f, count }) {
    const hours = Math.round(s.minutes / 60);
    return [
      title(t.time[0]),
      box('dial', box('hand'), box('face', count('mega', hours), p('kicker', t.time[1]))),
      p('sticker', hours >= 48 ? t.time[2](f.num(Math.round(hours / 24))) : t.time[3](f.num(s.activeDays))),
      p('small', t.time[4]),
    ];
  },

  clock({ s, t, f }) {
    const max = Math.max(...s.hours, 1);
    const spokes = s.hours.map((v, i) => vars(h('i', i === s.peakHour ? { class: 'on' } : {}), { n: i, v: v / max }));
    return [
      title(t.clock[0]),
      box('radial', ...spokes,
        p('now', f.time(new Date(2000, 0, 1, s.peakHour).getTime())),
        ...[0, 6, 12, 18].map((n) => h('b', { class: `h${n}`, text: String(n) }))),
      p('text', s.nightShare >= 0.15 ? t.clock[1](Math.round(s.nightShare * 100)) : t.clock[2]),
    ];
  },

  marathon({ s, t, f }) {
    const [head, videos, length, date, thanks] = t.receipt;
    const row = (name, value) => h('li', {}, h('span', { text: name }), h('b', { text: value }));
    return [
      title(t.marathon[0]),
      box('receipt',
        p('receipt-head', head),
        h('ul', {}, row(videos, f.num(s.longest.videos)), row(length, f.span(s.longest.seconds)), row(date, f.day(s.longest.start))),
        box('barcode'),
        p('receipt-foot', thanks)),
      p('text', t.marathon[2]),
    ];
  },

  busiest({ s, t, f }) {
    const when = new Date(`${s.busiest.day}T12:00:00`);
    return [
      title(t.busiest[0]),
      box('calendar',
        p('month', f.month(when.getMonth())),
        p('number', String(when.getDate())),
        p('weekday', f.weekday(when.getTime()))),
      p('kicker', t.busiest[1](f.num(s.busiest.videos))),
      p('sticker', t.busiest[2](s.streak)),
    ];
  },

  first({ s, t, f }) {
    const safe = /^https:\/\/(www\.)?tiktok(v)?\.com\//.test(s.first.link);
    return [
      title(t.first[0]),
      box('polaroid', box('photo', h('span', { 'aria-hidden': 'true', text: '▶' })), p('caption', f.day(s.first.t))),
      p('kicker', t.first[1](f.time(s.first.t))),
      safe ? box('', h('a', { class: 'btn', href: s.first.link, target: '_blank', rel: 'noopener noreferrer', text: t.first[2] })) : null,
    ];
  },

  hearts({ s, t, f, count }) {
    return [
      title(t.hearts[0]),
      box('heart', box('shape'), count('mega', s.likes)),
      p('kicker', t.hearts[1]),
      s.likeRate > 0 && s.likeRate <= 0.5 ? p('text', t.hearts[2](f.num(Math.round(1 / s.likeRate)))) : null,
      s.favorites ? p('sticker', t.hearts[3](f.num(s.favorites))) : null,
    ];
  },

  mood({ s, t, f }) {
    const chat = s.moods.slice(0, 4).map((m, i) => vars(
      h('p', { class: i % 2 ? 'bubble me' : 'bubble' }, h('span', { text: bubbles[m.mood] }), h('b', { text: `${t.moodNames[m.mood]} × ${f.num(m.count)}` })),
      { n: i }));
    return [
      title(t.mood[0]),
      s.emojis.length ? p('emojis', s.emojis.map((e) => `${e.value}\uFE0F`).join(' ')) : null,
      box('chat', ...chat),
      p('kicker', t.mood[1][s.moods[0]?.mood ?? 'none']),
      p('small', t.mood[2](f.num(s.comments))),
    ];
  },

  searches({ s, t, f }) {
    const typed = h('span', { class: 'typed', text: s.topSearches[0].value });
    vars(typed, { chars: Math.min(s.topSearches[0].value.length, 24) });
    return [
      title(t.searches[0]),
      box('searchbar', h('span', { 'aria-hidden': 'true', text: '🔎' }), typed),
      h('ol', { class: 'strips' }, ...s.topSearches.map((x, i) => vars(h('li', {}, h('b', { text: String(i + 1) }), h('span', { text: x.value })), { n: i }))),
      p('text', t.searches[1](f.num(s.searches))),
    ];
  },

  shares({ s, t, count }) {
    return [
      title(t.shares[0]),
      box('letter',
        p('note', t.sent[0]),
        count('mega', s.shares),
        p('kicker', t.shares[1]),
        p('receipt-foot', `${t.sent[1]} ✓✓`)),
      s.shareMethod ? p('stamp', t.shares[2](s.shareMethod)) : null,
      p('text', t.shares[3]),
    ];
  },

  months({ s, t, f }) {
    const max = Math.max(...s.months, 1);
    return [
      title(t.months[0]),
      box('year-bars', ...s.months.map((v, i) => box(i === s.peakMonth ? 'row on' : 'row',
        h('span', { text: f.month(i).slice(0, 3) }), vars(h('i'), { v: v / max, n: i })))),
      p('kicker', t.months[1](f.month(s.peakMonth))),
    ];
  },

  reveal({ s, t, f }) {
    const [name, line] = t.characters[s.character];
    return [
      p('kicker', t.reveal),
      box('trading',
        p('face', faces[s.character]),
        h('h2', { class: 'name', text: name }),
        p('text', line),
        box('foot', h('span', { text: `${f.num(s.videos)} ${t.card.videos}` }), h('span', { text: String(s.year === 'all' ? t.all : s.year) }))),
    ];
  },
};

/** Returns the list of stories, skipping the ones without data. */
export function buildSlides(s, t, ending) {
  const f = formatters(t);
  const count = (cls, value) => h('p', { class: cls, 'data-count': value, text: f.num(value) });
  const context = { s, t, f, count };
  const has = {
    intro: true,
    videos: s.videos, time: s.videos, clock: s.videos, marathon: s.videos, busiest: s.videos, first: s.videos,
    hearts: s.likes,
    mood: s.comments,
    searches: s.topSearches.length,
    shares: s.shares,
    months: s.videos,
    reveal: true,
  };
  const make = (id, nodes, extra = {}) => ({ id, nodes, mood: looks[id][4], feel: t.feel[id], ...extra });
  return [
    ...Object.keys(LAYOUTS).filter((id) => has[id]).map((id) => make(id, () => LAYOUTS[id](context),
      id === 'reveal' ? { confetti: true, countdown: 1.9, seconds: 9 } : {})),
    make('end', ending, { last: true }),
  ];
}

export function renderSlide(slide) {
  const [ground, text, art, scene] = looks[slide.id];
  const content = box('content', slide.feel ? p('feel', slide.feel) : null, ...slide.nodes().filter(Boolean));
  content.querySelectorAll('.title, .name').forEach(splitWords);
  [...content.children].forEach((child, i) => vars(child, { i }));

  const node = box(`slide l-${slide.id}`, artCanvas(scene, ground, art), content);
  vars(node, { bg: ground[0], bg2: ground[1], fg: text, accent: art[0], second: art[1] });

  const mega = content.querySelector('.mega');
  if (mega && mega.textContent.length > 5) mega.classList.add('long');

  const wait = slide.countdown ?? 0;
  if (wait) {
    vars(node, { base: `${wait}s` });
    node.append(h('div', { class: 'countdown', 'aria-hidden': 'true' }, ...['3', '2', '1'].map((n, i) => vars(h('b', { text: n }), { n: i }))));
  }
  if (slide.confetti) {
    const colors = ['#ff4a1c', '#cdf545', '#2340ff', '#ff90c2', '#ffc400'];
    node.append(...many(90, (i) => vars(h('i', { class: 'confetti', 'aria-hidden': 'true' }), {
      x: `${Math.random() * 100}%`,
      c: colors[i % colors.length],
      d: `${2.2 + Math.random() * 2.4}s`,
      w: `${wait + Math.random() * 1.2}s`,
      drift: `${Math.random() * 40 - 20}cqw`,
    })));
  }
  return node;
}
