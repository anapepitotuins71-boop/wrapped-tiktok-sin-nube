import { readExport, normalize } from './parse.js';
import { computeStats, years } from './stats.js';
import { demoExport } from './demo.js';
import { buildSlides, renderSlide, formatters, h } from './slides.js';
import { voice } from './voice.js';
import { drawCard } from './card.js';
import { languages, pageEn } from './i18n.js';
import { fillRibbons, popOnScroll, tiltPhones, lean } from './motion.js';
import { splitWords } from './slides.js';
import { artCanvas, warm } from './art.js';
import { sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Nothing is written to disk: the data lives in these variables only.
let lang = navigator.language?.startsWith('es') ? 'es' : 'en';
let data = null;
let stats = null;
let slides = [];
let index = 0;
let elapsed = 0;
let paused = false;
let held = false;
let last = 0;
let still = false;
let muted = false;

const t = () => languages[lang];

/* ---------- page language ---------- */
const spanish = new Map();
function applyLanguage() {
  document.documentElement.lang = lang;
  document.title = t().page.title;
  $('lang').textContent = t().page.other;
  for (const node of document.querySelectorAll('[data-t]')) {
    if (!spanish.has(node)) spanish.set(node, node.textContent);
    node.textContent = lang === 'en' ? pageEn[node.dataset.t] : spanish.get(node);
  }
  for (const list of document.querySelectorAll('[data-list]')) {
    if (!spanish.has(list)) spanish.set(list, [...list.children].map((li) => li.textContent));
    const items = lang === 'en' ? pageEn[list.dataset.list] : spanish.get(list);
    list.replaceChildren(...items.map((text) => h('li', { text })));
  }
  splitWords(document.querySelector('h1'));
  $('sound').setAttribute('aria-label', t().sound[muted ? 1 : 0]);
  fillRibbons(t().ribbons);
  $('still').setAttribute('aria-label', t().still[still ? 1 : 0]);
  startPreview();
}

/* ---------- the three phones on the landing page ---------- */
let previewTimer;
function startPreview() {
  clearInterval(previewTimer);
  const demo = normalize([demoExport(new Date().getFullYear())]);
  const totals = computeStats(demo, years(demo)[0]);
  const list = buildSlides(totals, t(), () => []).slice(1, -2);
  const number = new Intl.NumberFormat(t().locale, { useGrouping: 'always' });
  const chips = [
    `${number.format(totals.videos)} ${t().card.videos}`,
    voice(totals, t(), formatters(t())).name,
    `${totals.streak} ${t().card.streak}`,
  ];
  document.querySelectorAll('.chip').forEach((chip, n) => { chip.textContent = chips[n]; });
  const screens = [...document.querySelectorAll('.deck .stage')];
  let i = 0;
  const show = (stage, slide) => {
    const node = renderSlide(slide);
    node.inert = true;
    stage.append(node);
    countUp(node);
    while (stage.children.length > 2) stage.firstChild.remove();
  };
  screens.forEach((stage, n) => { stage.replaceChildren(); show(stage, list[(i + n * 3) % list.length]); });
  if (calm.matches) return;
  previewTimer = setInterval(() => {
    if (still || document.hidden || $('player').open) return;
    i++;
    const n = i % screens.length;
    show(screens[n], list[(i + n * 3) % list.length]);
  }, 1700);
}

/* ---------- loading ---------- */
async function load(files) {
  if (!files.length) return;
  $('status').textContent = t().reading;
  sound.start(); // while the click still counts for the browser
  try {
    await new Promise((r) => setTimeout(r, 30)); // let the message paint
    data = await readExport([...files]);
    $('status').textContent = '';
    open();
  } catch (error) {
    sound.stop();
    $('status').textContent = t().errors[error.message] ?? t().errors.other;
  } finally {
    $('file').value = '';
  }
}

/* ---------- player ---------- */
function open() {
  const available = years(data);
  const select = $('year');
  select.replaceChildren(
    ...available.map((y) => h('option', { value: y, text: String(y) })),
    h('option', { value: 'all', text: t().all }),
  );
  // This year if it is in the file, otherwise the latest one that is.
  const now = new Date().getFullYear();
  select.value = String(available.includes(now) ? now : available[0] ?? 'all');
  select.hidden = available.length < 1;
  $('player').showModal();
  restart();
}

function restart() {
  const choice = $('year').value;
  stats = computeStats(data, choice === 'all' || !choice ? 'all' : Number(choice));
  slides = buildSlides(stats, t(), ending);
  $('bars').replaceChildren(...slides.map(() => h('i')));
  setPaused(false);
  go(0);
}

function go(to) {
  if (!slides.length) return; // the player is closed
  const next = Math.max(0, Math.min(slides.length - 1, to));
  if (to !== next && next === index) return; // already at the first or last story
  index = next;
  elapsed = 0;
  const stage = $('stage');
  const node = renderSlide(slides[index]);
  stage.append(node);
  countUp(node, slides[index].countdown);
  sound.mood(slides[index].mood);
  if (slides[index].countdown) sound.drumroll(slides[index].countdown);
  else sound.swoosh();
  // Keep the previous story underneath while the new one wipes in.
  while (stage.children.length > 2) stage.firstChild.remove();
  if (stage.children.length === 2) {
    stage.firstChild.inert = true;
    stage.firstChild.classList.add('under'); // its art can rest
  }
  if (slides[index + 1]) setTimeout(() => slides[index + 1] && warm(slides[index + 1].art), 900);
  [...$('bars').children].forEach((bar, i) => bar.style.setProperty('--p', i < index ? 1 : 0));
}

function countUp(root, wait = 0) {
  if (calm.matches) return;
  const format = new Intl.NumberFormat(t().locale, { useGrouping: 'always' });
  for (const node of root.querySelectorAll('[data-count]')) {
    const target = Number(node.dataset.count);
    const start = performance.now() + 400 + wait * 1000;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / 1500));
      node.textContent = format.format(Math.round(target * (1 - (1 - k) ** 4)));
      if (k < 1 && node.isConnected) requestAnimationFrame(step);
    };
    node.textContent = '0';
    requestAnimationFrame(step);
  }
}

function setPaused(value) {
  paused = value;
  $('pause').setAttribute('aria-pressed', String(value));
  $('pause').textContent = value ? '▶' : '❚❚';
  $('stage').classList.toggle('paused', value);
  sound.pause(value);
}

function tick(now) {
  const delta = Math.min(100, now - last);
  last = now;
  const slide = slides[index];
  // With reduced motion, the viewer moves through at their own pace.
  if ($('player').open && slide && !slide.last && !paused && !held && !calm.matches) {
    elapsed += delta;
    const duration = (slide.seconds ?? 7) * 1000;
    $('bars').children[index]?.style.setProperty('--p', Math.min(1, elapsed / duration));
    if (elapsed >= duration) go(index + 1);
  }
  requestAnimationFrame(tick);
}

/* ---------- ending: downloads ---------- */
function save(blob, name) {
  const url = URL.createObjectURL(blob);
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function ending(v) {
  const [heading, image, share, json, again, erase] = t().end;
  const name = `wrapped-${stats.year}`;
  const button = (text, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, text, onclick });
  const canShare = navigator.canShare?.({ files: [new File([], 'a.png', { type: 'image/png' })] });
  // Summary for the download: totals only, no links and no comment text.
  const summary = () => {
    const { first, ...rest } = stats;
    save(new Blob([JSON.stringify(rest, null, 2)], { type: 'application/json' }), `${name}.json`);
  };
  const number = new Intl.NumberFormat(t().locale, { useGrouping: 'always' });
  const tile = (value, label) => h('p', {}, h('b', { text: number.format(value) }), h('span', { text: label }));
  return [
    h('p', { class: 'feel', text: v.say('bye', 'any') }),
    h('h2', { class: 'title', text: heading }),
    h('p', { class: 'farewell', text: v.name }),
    h('div', { class: 'totals' },
      tile(stats.videos, t().card.videos),
      tile(Math.round(stats.minutes / 60), t().card.hours),
      tile(stats.likes, t().card.likes),
      tile(stats.streak, t().card.streak)),
    h('div', { class: 'stack' },
      button(image, async () => save(await drawCard(stats, t()), `${name}.png`), 'btn btn-solid'),
      canShare ? button(share, async () => {
        const file = new File([await drawCard(stats, t())], `${name}.png`, { type: 'image/png' });
        await navigator.share({ files: [file] }).catch(() => {});
      }) : null,
      button(json, summary),
      button(again, () => go(0)),
      button(erase, () => $('player').close()),
    ),
  ];
}

/* ---------- events ---------- */
$('file').addEventListener('change', (e) => load(e.target.files));
$('demo').addEventListener('click', () => {
  sound.start();
  data = normalize([demoExport(new Date().getFullYear())]);
  open();
});
$('lang').addEventListener('click', () => { lang = lang === 'es' ? 'en' : 'es'; applyLanguage(); });
$('year').addEventListener('change', restart);
$('sound').addEventListener('click', () => {
  muted = !muted;
  sound.mute(muted);
  $('sound').setAttribute('aria-pressed', String(muted));
  $('sound').setAttribute('aria-label', t().sound[muted ? 1 : 0]);
  $('sound').textContent = muted ? '♪̸' : '♪';
});
$('still').addEventListener('click', () => {
  still = !still;
  document.body.classList.toggle('still', still);
  $('still').setAttribute('aria-pressed', String(still));
  $('still').setAttribute('aria-label', t().still[still ? 1 : 0]);
  $('still').textContent = still ? '▶' : '❚❚';
});
$('prev').addEventListener('click', () => go(index - 1));
$('next').addEventListener('click', () => go(index + 1));
$('pause').addEventListener('click', () => setPaused(!paused));
$('close').addEventListener('click', () => $('player').close());
$('player').addEventListener('close', () => {
  // Forget everything as soon as the player closes.
  sound.stop();
  data = stats = null;
  slides = [];
  $('stage').replaceChildren();
});
$('player').addEventListener('keydown', (e) => {
  if (e.target.closest('select')) return;
  if (e.key === 'ArrowRight') go(index + 1);
  else if (e.key === 'ArrowLeft') go(index - 1);
  else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); setPaused(!paused); }
});

// Tap to move, hold to pause.
let pressedAt = 0;
$('stage').addEventListener('pointerdown', (e) => {
  if (e.target.closest('a, button')) return;
  held = true;
  pressedAt = e.timeStamp;
  $('stage').classList.add('paused');
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
  $('stage').addEventListener(type, (e) => {
    if (!held) return;
    held = false;
    $('stage').classList.toggle('paused', paused);
    if (type !== 'pointerup' || e.timeStamp - pressedAt > 250) return;
    const box = $('stage').getBoundingClientRect();
    go(e.clientX - box.left < box.width * 0.3 ? index - 1 : index + 1);
  });
}

addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dragging'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('dragging');
  load(e.dataTransfer.files);
});

applyLanguage();
popOnScroll();
const backdrop = (selector, art) => document.querySelector(selector).prepend(artCanvas(art));
backdrop('.hero', { pattern: 'silk', colors: ['#08070c', '#1a0b2e', '#c81e3c', '#ff9a5a'], fade: [-1, -0.5] });
backdrop('.how', { pattern: 'silk', colors: ['#0a1466', '#1a2bff', '#4f6bff', '#c9d3ff'], fade: [-0.4, 1.3], offset: 20 });
backdrop('.privacy', { pattern: 'aura', colors: ['#d5ff3a', '#b4e61e', '#ecff8f', '#ffffff'] });
document.querySelectorAll('.how li, .lists > div').forEach((card) => lean(card, 14));
lean($('player').querySelector('.shell'), 7);
tiltPhones(document.querySelector('.hero'), document.querySelector('.deck'));
requestAnimationFrame((now) => { last = now; tick(now); });
