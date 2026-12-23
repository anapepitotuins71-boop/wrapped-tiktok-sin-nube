// The shareable picture, drawn on a canvas in the browser. It deliberately
// leaves out searches, comments, links and names.
import { formatters } from './slides.js';

export async function drawCard(s, t) {
  await Promise.all(['900 100px Flex', '500 40px Flex'].map((font) => document.fonts.load(font)));
  const f = formatters(t);
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
  const c = canvas.getContext('2d');

  c.fillStyle = '#ff4a1c';
  c.fillRect(0, 0, 1080, 1920);
  c.fillStyle = '#cdf545';
  c.beginPath();
  for (let i = 0; i < 32; i++) {
    const r = i % 2 ? 250 : 420;
    const a = (i / 32) * Math.PI * 2;
    c.lineTo(960 + r * Math.cos(a), 150 + r * Math.sin(a));
  }
  c.fill();

  const write = (text, x, y, size, { weight = 900, color = '#141210', width = 920, stretch = 'condensed' } = {}) => {
    c.fillStyle = color;
    let px = size;
    do {
      c.font = `${weight} ${px}px Flex, sans-serif`;
      if ('fontStretch' in c) c.fontStretch = stretch;
      px -= 4;
    } while (c.measureText(text).width > width && px > 20);
    c.fillText(text, x, y);
  };

  write(t.card.title(s.year === 'all' ? null : s.year), 80, 300, 190, { width: 640 });
  write(t.characters[s.character][0], 80, 640, 170);
  write(t.characters[s.character][1], 80, 730, 44, { weight: 600, stretch: 'normal' });

  const tiles = [
    [f.num(s.videos), t.card.videos],
    [f.num(Math.round(s.minutes / 60)), t.card.hours],
    [f.num(s.likes), t.card.likes],
    [f.num(s.streak), t.card.streak],
  ];
  tiles.forEach(([value, label], i) => {
    const x = 80 + (i % 2) * 470;
    const y = 850 + Math.floor(i / 2) * 340;
    c.fillStyle = '#fff3dc';
    c.beginPath();
    c.roundRect(x, y, 450, 320, 40);
    c.fill();
    write(value, x + 40, y + 200, 170, { width: 370, stretch: 'extra-condensed' });
    write(label, x + 40, y + 270, 46, { weight: 700, width: 370, stretch: 'normal' });
  });

  if (s.videos) write(`${t.card.hour}: ${f.time(new Date(2000, 0, 1, s.peakHour).getTime())}`, 80, 1660, 90);
  write(t.card.foot, 80, 1840, 40, { weight: 600, stretch: 'normal' });

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
