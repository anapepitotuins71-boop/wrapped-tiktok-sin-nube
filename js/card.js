// The shareable picture, drawn in the browser. It deliberately leaves out
// searches, comments, words, links and names.
import { draw } from './gl.js';
import { formatters, emblem } from './slides.js';
import { voice } from './voice.js';

export async function drawCard(s, t) {
  await Promise.all(['1000 100px Flex', '600 40px Flex'].map((font) => document.fonts.load(font)));
  const f = formatters(t);
  const v = voice(s, t, f);
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
  const c = canvas.getContext('2d');

  c.fillStyle = '#0b0a0c';
  c.fillRect(0, 0, 1080, 1920);
  draw(c, 1080, 1920, {
    pattern: 'bands', colors: ['#0b0a0c', '#ff3d14', '#ff9ac8', '#f7ead6'], fade: [0.42, 0.62], ...emblem(s.character, [0.02, 0.38, 0.44]),
  }, 3.1, 0);

  c.fillStyle = '#fff4e2';
  const measure = (text, size, width, weight = 1000) => {
    let px = size;
    for (; px > 18; px -= 3) {
      c.font = `${weight} ${px}px Flex, sans-serif`;
      if (c.measureText(text).width <= width) break;
    }
    return px;
  };
  const write = (text, x, y, size, width, { weight = 1000, stretch = 'ultra-condensed', align = 'left' } = {}) => {
    c.textAlign = align;
    if ('fontStretch' in c) c.fontStretch = stretch;
    const px = measure(text, size, width, weight);
    c.fillText(text, x, y);
    return px;
  };

  write(t.card.title(s.year === 'all' ? null : s.year), 76, 1108, 60, 900, { weight: 700, stretch: 'normal' });
  // The character's name, broken over two lines when it is long.
  const words = v.name.split(' ');
  const lines = words.length > 1 ? [words[0], words.slice(1).join(' ')] : words;
  let y = 1130;
  for (const line of lines) y += write(line, 70, y + 176, 220, 940) * 0.84;

  const facts = [
    [f.num(s.videos), t.card.videos], [f.num(Math.round(s.minutes / 60)), t.card.hours],
    [f.num(s.likes), t.card.likes], [f.num(s.streak), t.card.streak],
  ];
  c.strokeStyle = 'rgba(255,244,226,.4)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(76, 1590);
  c.lineTo(1004, 1590);
  c.stroke();
  // One size for the four numbers: the one the longest needs.
  if ('fontStretch' in c) c.fontStretch = 'ultra-condensed';
  const size = Math.min(...facts.map(([value]) => measure(value, 110, 212)));
  facts.forEach(([value, label], i) => {
    const x = 76 + i * 236;
    write(value, x, 1700, size, 212);
    write(label, x, 1750, 32, 212, { weight: 600, stretch: 'normal' });
  });
  write(t.card.foot, 76, 1850, 30, 920, { weight: 500, stretch: 'normal' });

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
