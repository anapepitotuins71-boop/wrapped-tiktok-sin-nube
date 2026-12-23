// Each story is its own poster. Everything from the user's file goes in with
// textContent, never as HTML.
import { artCanvas } from './art.js';
import { voice } from './voice.js';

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
  node.replaceChildren(...words.flatMap((word, i) => [
    h('span', { class: 'mask', 'aria-hidden': 'true' }, vars(h('span', { class: 'word', text: word }), { w: i })), ' ']));
}

const p = (cls, text) => h('p', { class: cls, text });
const title = (text) => h('h2', { class: 'title', text });
const box = (cls, ...children) => h('div', { class: cls }, ...children);
/** Type that is scaled to fill the width: max is its size limit, in cqw. */
const fit = (cls, text, max = 60, props = {}) => h('p', { class: `fit ${cls}`, 'data-max': max }, h('span', { text, ...props }));

export function formatters(t) {
  const num = new Intl.NumberFormat(t.locale, { useGrouping: 'always' });
  const capital = (s) => s[0].toUpperCase() + s.slice(1);
  return {
    num: (n) => num.format(n),
    day: (ms) => new Date(ms).toLocaleDateString(t.locale, { day: 'numeric', month: 'long' }),
    time: (ms) => new Date(ms).toLocaleTimeString(t.locale, { hour: 'numeric', minute: '2-digit' }),
    month: (m) => capital(new Date(2000, m, 1).toLocaleDateString(t.locale, { month: 'long' })),
    weekday: (ms) => new Date(ms).toLocaleDateString(t.locale, { weekday: 'long' }),
    span: (seconds) => {
      const minutes = Math.round(seconds / 60);
      return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
    },
    distance: (metres) => (metres < 1000
      ? `${num.format(Math.round(metres))} m`
      : `${new Intl.NumberFormat(t.locale, { maximumFractionDigits: 1 }).format(metres / 1000)} km`),
  };
}

const reel = (year) => ({ pattern: 'bands', colors: year, fade: [-1, -0.5] });

// The object each character is made of.
const EMBLEM = {
  owl: ['moon', ['#ffd27a', '#ffd27a'], 0], early: ['hourglass', ['#ff7a1a', '#ffe27a'], 0], marathon: ['knot', ['#ff2e74', '#ffb02e'], 1],
  skipper: ['bolt', ['#ffd400', '#ffd400'], 0], heart: ['heart', ['#ff1f4d', '#ff1f4d'], 0], chatter: ['bubble', ['#cdf545', '#0c1a10'], 0],
  detective: ['lens', ['#e9e4da', '#7fb2ff'], 1], collector: ['cards', ['#17151c', '#ff5fa8'], 0], messenger: ['plane', ['#ffffff', '#ffcf3a'], 0],
  weekend: ['play', ['#ff3d14', '#fff1dc'], 0], loyal: ['gem', ['#8fd0ff', '#8fd0ff'], 2], calm: ['cloud', ['#d9ecff', '#d9ecff'], 2],
};
export function emblem(character, at) {
  const [object, tint, material] = EMBLEM[character];
  return { object, tint, material, at };
}

// Per story: text colour, soundtrack mood, and the art behind it.
// fade: [height where the pattern is gone, height where it is whole].
const LOOKS = {
  intro: ['#fff4e2', 'bright', { pattern: 'bands', colors: ['#0b0a0c', '#ff3d14', '#ff9ac8', '#f7ead6'], object: 'play', tint: ['#ff2f1c', '#fff4e2'], at: [0.02, 0.33, 0.43], fade: [0.36, 0.6] }],
  videos: ['#ffffff', 'bright', { pattern: 'checks', colors: ['#1226e8', '#1226e8', '#ff5a2a', '#f6f0e4'], object: 'cards', tint: ['#0d0d12', '#ff4a1c'], at: [0, 0.46, 0.44], fade: [0.5, 0.68] }],
  time: ['#10130a', 'bright', { pattern: 'silk', colors: ['#d5ff3a', '#7fb800', '#c9f53a', '#f7ffd6'], object: 'hourglass', tint: ['#15131a', '#ff3d8a'], at: [0.2, -0.46, 0.38], fade: [0.56, 0.3] }],
  clock: ['#fff0cf', 'night', { pattern: 'night', colors: ['#050716', '#1b2280', '#6a55e0', '#ffe9b8'], object: 'moon', tint: ['#ffcf73', '#ffcf73'], at: [0.1, -0.13, 0.34] }],
  marathon: ['#fff1e6', 'hype', { pattern: 'vortex', colors: ['#14020a', '#ff2e74', '#ff8a1f', '#ffb8d8'], object: 'knot', tint: ['#ffd9e8', '#ffb02e'], material: 1, at: [0, 0.27, 0.5], fade: [0.24, 0.5] }],
  busiest: ['#121014', 'hype', { pattern: 'checks', colors: ['#121014', '#ff3d14', '#121014', '#121014'] }],
  first: ['#1a0f0a', 'tender', { pattern: 'aura', colors: ['#ffe4c4', '#ffb487', '#ff8f7a', '#fff4df'] }],
  hearts: ['#fff0f2', 'tender', { pattern: 'silk', colors: ['#1d0109', '#8a0628', '#f0194b', '#ffb3c4'], object: 'heart', tint: ['#ff1a47', '#ff1a47'], at: [0, 0.24, 0.52], fade: [0.14, 0.42] }],
  mood: ['#f2ffe6', 'bright', { pattern: 'aura', colors: ['#03281e', '#067a50', '#a5e02a', '#e9ffb0'], object: 'bubble', tint: ['#cdf545', '#0c1a10'], at: [0.2, 0.47, 0.27], fade: [0.1, 0.7] }],
  searches: ['#f6f3ea', 'night', { pattern: 'checks', colors: ['#0b0b0d', '#0b0b0d', '#cdf545', '#cdf545'], object: 'lens', tint: ['#f2ede2', '#9cc4ff'], material: 1, at: [0.24, 0.6, 0.3], fade: [0.62, 0.84] }],
  words: ['#160603', 'hype', { pattern: 'silk', colors: ['#ff4a1c', '#e02d05', '#ff6a35', '#ffb08a'], fade: [-0.6, 2.2] }],
  shares: ['#ffffff', 'tender', { pattern: 'silk', colors: ['#0b3fe0', '#1a63ff', '#79b8ff', '#ffffff'], object: 'plane', tint: ['#ffd21f', '#ff6a1f'], at: [0.12, 0.115, 0.42], fade: [0.24, 0.52] }],
  months: ['#121014', 'hype', { pattern: 'aura', colors: ['#f4ead8', '#f4ead8', '#f9d9c4', '#fff8ea'] }],
  reveal: ['#fff3dc', 'hype', { pattern: 'vortex', colors: ['#08070c', '#1c27b8', '#8c1d3f', '#3d2b8f'] }],
  end: ['#fff4e2', 'bright', { pattern: 'bands', colors: ['#0b0a0c', '#2340ff', '#ff9ac8', '#cdf545'], fade: [0.66, 0.92] }],
};

/** The 24 hours as one smooth ridge. */
function ridge(hours) {
  const NS = 'http://www.w3.org/2000/svg';
  const max = Math.max(...hours, 1);
  const at = (i) => [i * 10, 78 - (hours[(i + 24) % 24] / max) * 66];
  let line = `M ${at(0)}`;
  for (let i = 0; i < 24; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const low = (y) => Math.min(y, 78);
    line += ` C ${b[0] + (c[0] - a[0]) / 6},${low(b[1] + (c[1] - a[1]) / 6)} ${c[0] - (d[0] - b[0]) / 6},${low(c[1] - (d[1] - b[1]) / 6)} ${c}`;
  }
  const make = (tag, props) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
    return node;
  };
  const svg = make('svg', { viewBox: '0 0 240 80', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  svg.append(make('path', { d: `${line} L 240,80 L 0,80 Z`, class: 'fill' }), make('path', { d: line, class: 'line', pathLength: 1 }));
  return box('ridge', svg, box('ticks', ...[0, 6, 12, 18, 24].map((n) => h('span', { text: String(n) }))));
}

const LAYOUTS = {
  intro({ s, t, v }) {
    const year = s.year === 'all' ? null : s.year;
    const [heading, hint] = t.intro(year);
    return [
      p('feel', v.say('hello', 'any')),
      fit('giant', year ? String(year) : t.all.toUpperCase(), 66),
      h('h2', { class: 'lead', text: heading }),
      p('small', hint),
    ];
  },

  videos({ s, t, f, v, count }) {
    const tier = s.perDay < 40 ? 'low' : s.perDay < 150 ? 'mid' : 'high';
    return [
      title(t.videos[0]),
      count(s.videos, 58),
      p('unit', t.videos[1]),
      p('text', v.say('videos', tier, { n: f.num(s.perDay) })),
      p('small', v.say('thumb', 'any', { d: f.distance(s.videos * 0.1) })),
    ];
  },

  time({ s, t, f, v, count }) {
    const hours = Math.round(s.minutes / 60);
    const round = (n) => f.num(Math.max(1, Math.round(n)));
    const tier = hours < 24 ? 'low' : hours < 200 ? 'mid' : 'high';
    return [
      title(t.time[0]),
      count(hours, 62),
      p('unit', t.time[1]),
      p('text', v.say('time', tier, { films: round(hours / 2), games: round(hours / 1.5), days: round(hours / 24), nights: round(hours / 8) })),
      p('small foot', t.time[2]),
    ];
  },

  clock({ s, t, f, v }) {
    const part = s.peakHour < 6 ? 'dawn' : s.peakHour < 12 ? 'morning' : s.peakHour < 19 ? 'day' : 'night';
    return [
      title(t.clock),
      fit('giant', f.time(new Date(2000, 0, 1, s.peakHour).getTime()), 46),
      p('text', v.say('clock', part)),
      box('gap'),
      ridge(s.hours),
    ];
  },

  marathon({ s, t, f, v }) {
    const minutes = s.longest.seconds / 60;
    return [
      title(t.marathon[0]),
      fit('giant', f.span(s.longest.seconds), 40),
      p('kicker', t.marathon[1](f.num(s.longest.videos), f.day(s.longest.start))),
      p('text', v.say('marathon', minutes < 30 ? 'low' : minutes < 120 ? 'mid' : 'high')),
    ];
  },

  busiest({ s, t, f, v }) {
    const when = new Date(`${s.busiest.day}T12:00:00`);
    const weekend = [0, 6].includes(when.getDay());
    const streak = s.streak < 7 ? 'low' : s.streak < 45 ? 'mid' : 'high';
    return [
      title(t.busiest[0]),
      box('gap'),
      p('kicker', t.busiest[1](f.num(s.busiest.videos))),
      p('text', `${v.say('busiest', weekend ? 'weekend' : 'weekday', { day: f.weekday(when.getTime()) })} ${v.say('streak', streak, { n: f.num(s.streak) })}`),
    ];
  },

  first({ s, t, f, v }) {
    const safe = /^https:\/\/(www\.)?tiktok(v)?\.com\//.test(s.first.link);
    return [
      title(t.first[0]),
      box('print', artCanvas({ ...reel(['#0b0a0c', '#2340ff', '#ff9ac8', '#ffd23a']), object: 'play', tint: ['#ffffff', '#ff3d14'], at: [0, 0, 0.36] }, 'art-inline'), p('caption', f.day(s.first.t))),
      p('kicker', t.first[1](f.time(s.first.t))),
      p('text', v.say('first', 'any')),
      safe ? h('a', { class: 'btn', href: s.first.link, target: '_blank', rel: 'noopener noreferrer', text: t.first[2] }) : null,
    ];
  },

  hearts({ s, t, f, v, count }) {
    const every = s.likeRate > 0 ? Math.max(1, Math.round(1 / s.likeRate)) : 0;
    const tier = every > 30 ? 'low' : every > 8 ? 'mid' : 'high';
    return [
      title(t.hearts[0]),
      box('gap'),
      count(s.likes, 48),
      p('unit', t.hearts[1]),
      every > 1 ? p('text', v.say('hearts', tier, { n: f.num(every) })) : null,
      s.favorites ? p('small', t.hearts[2](f.num(s.favorites))) : null,
    ];
  },

  mood({ s, t, f }) {
    const max = s.moods[0]?.count ?? 1;
    return [
      title(t.mood[0]),
      s.emojis.length ? p('emojis', s.emojis.map((e) => `${e.value}\uFE0F`).join('')) : null,
      h('ul', { class: 'meters' }, ...s.moods.slice(0, 4).map((m, i) => vars(
        h('li', {}, h('span', { text: t.moodNames[m.mood] }), h('i'), h('b', { text: f.num(m.count) })), { v: m.count / max, n: i }))),
      p('kicker', t.mood[1][s.moods[0]?.mood ?? 'none']),
      p('small', t.mood[2](f.num(s.comments))),
    ];
  },

  searches({ s, t, f, v }) {
    const [first, ...rest] = s.topSearches;
    return [
      title(t.searches[0]),
      fit('giant term', first.value, 34),
      h('ol', { class: 'rank', start: 2 }, ...rest.map((x, i) => vars(h('li', {}, h('b', { text: String(i + 2) }), h('span', { text: x.value })), { n: i }))),
      p('text', first.count > 1
        ? v.say('searches', 'many', { term: first.value, times: f.num(first.count) })
        : v.say('searches', 'once', { n: f.num(s.searches) })),
      p('small', t.searches[1](f.num(s.searches))),
    ];
  },

  words({ s, t }) {
    const [heading, note] = t.words[s.wordsFrom];
    // Rows of one or two words, each stretched to the full width.
    const rows = [];
    const list = s.words.map((w) => w.value);
    while (list.length && rows.length < 7) {
      const a = list.shift();
      rows.push(a.length < 7 && list.length && list[0].length < 8 && rows.length % 2 ? `${a} ${list.shift()}` : a);
    }
    return [
      title(heading),
      box('wall', ...rows.map((row, i) => vars(fit('giant', row, 34), { n: i }))),
      p('small', note),
    ];
  },

  shares({ s, t, v, count }) {
    return [
      title(t.shares[0]),
      box('gap'),
      count(s.shares, 58),
      p('unit', t.shares[1]),
      p('text', v.say('shares', s.shares / Math.max(s.videos, 1) < 0.004 ? 'low' : 'high')),
      s.shareMethod ? p('small', t.shares[2](s.shareMethod)) : null,
    ];
  },

  months({ s, t, f, v }) {
    const max = Math.max(...s.months, 1);
    // The busier the month, the wider its name: the font itself stretches.
    return [
      title(t.months),
      box('lanes', ...s.months.map((n, i) => vars(
        h('p', { class: i === s.peakMonth ? 'on' : '' }, h('span', { text: f.month(i) }), h('small', { text: f.num(n) })), { s: `${Math.round(25 + (n / max) ** 2 * 105)}%`, n: i }))),
      p('text', v.say('months', 'any', { m: t.locale === 'es' ? f.month(s.peakMonth).toLowerCase() : f.month(s.peakMonth) })),
    ];
  },

  reveal({ s, t, f, v }) {
    return [
      p('kicker', t.reveal),
      box('trading',
        artCanvas({ pattern: 'silk', colors: ['#0d0b16', '#2433ff', '#ff5fa8', '#fff0d8'], ...emblem(s.character, [0, 0.2, 0.42]) }, 'art-inline'),
        box('plate', vars(h('h2', { class: 'name', text: v.name }), { long: Math.max(...v.name.split(' ').map((w) => w.length)) }), p('text', v.line)),
        box('foil')),
      p('proof', v.proof),
    ];
  },
};

/** Things painted straight over the art, outside the text column. */
const UNDER = {
  // A sheet of paper with the date cut out of it: the pattern shows through.
  busiest({ s, f }) {
    const when = new Date(`${s.busiest.day}T12:00:00`);
    return box('cutout', fit('giant', String(when.getDate()), 118), fit('giant month', f.month(when.getMonth()), 40));
  },
};

/** Returns the list of stories, skipping the ones without data. */
export function buildSlides(s, t, ending) {
  const f = formatters(t);
  const v = voice(s, t, f);
  const count = (value, max) => fit('giant', f.num(value), max, { 'data-count': value, 'data-full': f.num(value) });
  const context = { s, t, f, v, count };
  const has = {
    intro: true, videos: s.videos, time: s.videos, clock: s.videos, marathon: s.videos, busiest: s.videos, first: s.videos,
    hearts: s.likes, mood: s.comments, searches: s.topSearches.length, words: s.words.length >= 5, shares: s.shares,
    months: s.videos, reveal: true,
  };
  const order = ['intro', 'videos', 'time', 'first', 'clock', 'marathon', 'busiest', 'hearts', 'searches', 'words', 'mood', 'shares', 'months', 'reveal'];
  const make = (id, nodes, extra = {}) => ({ id, nodes, mood: LOOKS[id][1], art: LOOKS[id][2], under: UNDER[id] && (() => UNDER[id](context)), ...extra });
  return [
    ...order.filter((id) => has[id]).map((id) => make(id, () => LAYOUTS[id](context),
      id === 'reveal' ? { confetti: true, countdown: 1.9, seconds: 10 } : {})),
    make('end', () => ending(v), { last: true, art: { ...LOOKS.end[2], ...emblem(s.character, [0.27, 0.57, 0.24]) } }),
  ];
}

/** Scales each .fit line so it fills its box exactly. */
export function fitText(root) {
  for (const line of root.querySelectorAll('.fit')) {
    const span = line.firstElementChild;
    const shown = span.textContent;
    if (span.dataset.full) span.textContent = span.dataset.full;
    line.style.setProperty('--fs', '20cqw');
    const room = line.clientWidth;
    const width = span.offsetWidth;
    if (room && width) line.style.setProperty('--fs', `${Math.min((20 * room) / width, Number(line.dataset.max)).toFixed(2)}cqw`);
    if (span.dataset.full) span.textContent = shown;
  }
  // A wall of words keeps only the rows that fit.
  for (const wall of root.querySelectorAll('.wall')) {
    while (wall.children.length > 3 && wall.scrollHeight > wall.clientHeight + 2) wall.lastElementChild.remove();
  }
}

export function renderSlide(slide) {
  const [text] = LOOKS[slide.id];
  const content = box('content', ...slide.nodes().filter(Boolean));
  content.querySelectorAll('.title, .name, .lead').forEach(splitWords);
  [...content.children].forEach((child, i) => vars(child, { i }));
  const node = box(`slide l-${slide.id}`, artCanvas(slide.art), slide.under?.(), content);
  vars(node, { bg: slide.art.colors[0], fg: text });

  const wait = slide.countdown ?? 0;
  if (wait) {
    vars(node, { base: `${wait}s` });
    node.append(h('div', { class: 'countdown', 'aria-hidden': 'true' }, ...['3', '2', '1'].map((n, i) => vars(h('b', { text: n }), { n: i }))));
  }
  if (slide.confetti) {
    const colors = ['#ff4a1c', '#cdf545', '#2340ff', '#ff90c2', '#fff3dc'];
    node.append(...Array.from({ length: 70 }, (_, i) => vars(h('i', { class: 'confetti', 'aria-hidden': 'true' }), {
      x: `${Math.random() * 100}%`,
      c: colors[i % colors.length],
      d: `${2.4 + Math.random() * 2.4}s`,
      w: `${wait + Math.random() * 0.9}s`,
      drift: `${Math.random() * 40 - 20}cqw`,
      size: 0.6 + Math.random() * 0.8,
    })));
  }
  // Runs once the caller has put the slide on stage, before it is painted.
  queueMicrotask(() => fitText(node));
  document.fonts?.ready.then(() => node.isConnected && fitText(node));
  return node;
}
