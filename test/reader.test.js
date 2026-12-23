import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { readExport, normalize, parseDate } from '../js/parse.js';
import { computeStats, years } from '../js/stats.js';
import { demoExport } from '../js/demo.js';

process.env.TZ = 'America/Managua'; // UTC-6, no daylight saving

function zip(files) {
  const locals = [], central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), raw = Buffer.from(text), data = deflateRawSync(raw);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8);
    l.writeUInt32LE(data.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10);
    c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(offset, 42);
    locals.push(l, n, data); central.push(c, n);
    offset += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  return new Blob([...locals, dir, end]);
}

const current = {
  'Your Activity': { 'Watch History': { VideoList: [
    { Date: '2026-03-02 05:00:00', Link: 'a' },
    { Date: '2026-03-02 05:00:20', Link: 'b' },
    { Date: '2026-03-02 05:00:22', Link: 'c' },
    { Date: '2026-03-03 18:00:00', Link: 'd' },
  ] } },
  'Likes and Favorites': { 'Like List': { ItemFavoriteList: [{ date: '2026-03-02 05:00:21', link: 'b' }] } },
  Comment: { Comments: { CommentsList: [{ date: '2026-03-02 05:00:25', comment: 'jajaja 😂' }] } },
  'Direct Message': { 'Direct Messages': { ChatHistory: { x: [{ Content: 'secret' }] } } },
};

test('dates are read as UTC', () => {
  assert.equal(parseDate('2026-03-02 05:00:00'), Date.UTC(2026, 2, 2, 5));
  assert.equal(parseDate('N/A'), null);
});

test('reads the current layout and ignores private sections', () => {
  const data = normalize([current]);
  assert.equal(data.watch.length, 4);
  assert.equal(data.likes.length, 1);
  assert.ok(!JSON.stringify(data).includes('secret'));
});

test('reads the old "Activity" layout', () => {
  const data = normalize([{ Activity: {
    'Video Browsing History': { VideoList: [{ Date: '2023-01-05 10:00:00', VideoLink: 'z' }] },
    'Like List': { ItemFavoriteList: [{ Date: '2023-01-05 10:00:01', Link: 'z' }] },
  } }]);
  assert.equal(data.watch.length, 1);
  assert.equal(data.likes.length, 1);
});

test('reads a zip and a bare json the same way', async () => {
  const fromZip = await readExport([zip({ 'user_data_tiktok.json': JSON.stringify(current) })]);
  const fromJson = await readExport([new Blob([JSON.stringify(current)])]);
  assert.deepEqual(fromZip, fromJson);
});

test('explains TXT exports and unrelated files', async () => {
  await assert.rejects(readExport([zip({ 'Watch History.txt': 'Date: x' })]), /txt/);
  await assert.rejects(readExport([new Blob(['{"hello":1}'])]), /empty/);
  await assert.rejects(readExport([new Blob(['nope'])]), /bad_json/);
});

test('duplicated files do not double the numbers', () => {
  assert.equal(normalize([current, current]).watch.length, 4);
});

test('hours and days are local, sittings are split', () => {
  const s = computeStats(normalize([current]), 2026);
  assert.equal(s.videos, 4);
  assert.equal(s.hours[23], 3); // 05:00 UTC is 23:00 the day before in Managua
  assert.equal(s.busiest.day, '2026-03-01');
  assert.equal(s.sessions, 2);
  assert.equal(s.longest.videos, 3);
  assert.equal(s.streak, 1);
  assert.equal(s.moods[0].mood, 'laugh');
});

test('an empty year does not break', () => {
  const s = computeStats(normalize([current]), 2020);
  assert.equal(s.videos, 0);
  assert.equal(s.longest, null);
});

test('the demo goes through the same reader', () => {
  const data = normalize([demoExport(2026)]);
  assert.equal(years(data)[0], 2026);
  assert.ok(computeStats(data, 2026).videos > 5000);
});

test('the character combines the two strongest habits', () => {
  const s = computeStats(normalize([demoExport(2026)]), 2026);
  assert.notEqual(s.character, s.second);
  const quiet = computeStats(normalize([{ 'Your Activity': { 'Watch History': { VideoList: [{ Date: '2026-03-04 18:00:00', Link: 'a' }] } } }]), 2026);
  assert.equal(quiet.character, 'calm');
});

test('words come from video titles when the export has them', () => {
  const titled = normalize([{ 'Your Activity': { 'Watch History': { VideoList: [
    { Date: '2026-03-04 18:00:00', Link: 'a', Title: 'Receta de lentejas #fyp' },
    { Date: '2026-03-04 18:01:00', Link: 'b', Title: 'Otra receta para hoy https://x.y/z' },
  ] } } }]);
  const s = computeStats(titled, 2026);
  assert.equal(s.wordsFrom, 'videos');
  assert.deepEqual(s.words[0], { value: 'receta', count: 2 });
  assert.equal(computeStats(normalize([current]), 2026).wordsFrom, 'yours');
});

test('every line and character exists in both languages', async () => {
  const { voice } = await import('../js/voice.js');
  const { languages } = await import('../js/i18n.js');
  const f = { num: String, span: String };
  const s = computeStats(normalize([demoExport(2026)]), 2026);
  for (const t of Object.values(languages)) {
    for (const character of ['owl', 'early', 'marathon', 'skipper', 'heart', 'chatter', 'detective', 'collector', 'messenger', 'weekend', 'loyal', 'calm']) {
      const v = voice({ ...s, character }, t, f);
      assert.ok(v.name.length > 5 && !/undefined|\{/.test(v.name + v.line + v.proof));
    }
  }
});
