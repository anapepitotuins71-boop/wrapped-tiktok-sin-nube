// Turns a TikTok export into a small, predictable object.
//
// Sections are found by (section name, list name) wherever they sit, because
// TikTok has moved them between top-level groups over the years
// ("Activity" -> "Your Activity", "Likes and Favorites", ...).
// Only the fields listed in SECTIONS are ever read. Direct messages, logins,
// IP addresses, profile data and ads data are never touched.
import { listEntries, readText } from './zip.js';

const SECTIONS = {
  watch:     { in: ['Watch History', 'Video Browsing History'], list: 'VideoList', text: ['Post Title', 'PostTitle', 'Title', 'Caption', 'Description'] },
  likes:     { in: ['Like List'], list: 'ItemFavoriteList' },
  favorites: { in: ['Favorite Videos'], list: 'FavoriteVideoList' },
  sounds:    { in: ['Favorite Sounds'], list: 'FavoriteSoundList' },
  searches:  { in: ['Searches', 'Search History'], list: 'SearchList', text: ['SearchTerm'] },
  shares:    { in: ['Share History'], list: 'ShareHistoryList', text: ['Method'] },
  comments:  { in: ['Comments'], list: 'CommentsList', text: ['comment'] },
  posts:     { in: ['Posts', 'Videos'], list: 'VideoList' },
  following: { in: ['Following', 'Following List'], list: 'Following' },
  followers: { in: ['Follower', 'Follower List'], list: 'FansList' },
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function pick(object, name) {
  if (!isObject(object)) return undefined;
  if (Object.hasOwn(object, name)) return object[name];
  const lower = name.toLowerCase();
  const key = Object.keys(object).find((k) => k.toLowerCase() === lower);
  return key === undefined ? undefined : object[key];
}

function findList(node, { in: names, list }, depth = 0) {
  if (!isObject(node) || depth > 3) return null;
  for (const name of names) {
    const found = pick(pick(node, name), list);
    if (Array.isArray(found)) return found;
  }
  for (const child of Object.values(node)) {
    const found = findList(child, { in: names, list }, depth + 1);
    if (found) return found;
  }
  return null;
}

/** Export dates are UTC, written without a zone: "2026-03-01 23:15:02". */
export function parseDate(raw) {
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d):(\d\d)/);
  if (!m) return null;
  const t = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  return Number.isNaN(t) ? null : t;
}

export function normalize(raws) {
  const data = {};
  for (const [key, spec] of Object.entries(SECTIONS)) {
    const seen = new Set();
    const items = [];
    for (const raw of raws) {
      for (const entry of findList(raw, spec) ?? []) {
        const t = parseDate(pick(entry, 'Date'));
        if (t === null) continue;
        const link = String(pick(entry, 'Link') ?? pick(entry, 'VideoLink') ?? pick(entry, 'UserName') ?? '');
        const text = (spec.text ?? []).map((name) => pick(entry, name)).filter((v) => typeof v === 'string').join(' ').trim();
        const id = `${t}|${link}|${text}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const item = { t };
        if (key === 'watch') item.link = link;
        if (spec.text) item.text = text;
        items.push(item);
      }
    }
    data[key] = items.sort((a, b) => a.t - b.t);
  }
  if (Object.values(data).every((list) => list.length === 0)) throw new Error('empty');
  return data;
}

function parseJson(text) {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('bad_json');
  }
}

/** Accepts the ZIP TikTok sends, or one or more JSON files already unzipped. */
export async function readExport(files) {
  const raws = [];
  let sawTxt = false;
  for (const file of files) {
    const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
    if (head[0] === 0x50 && head[1] === 0x4b) {
      const entries = (await listEntries(file)).filter((e) => !e.name.startsWith('__MACOSX'));
      for (const entry of entries) {
        if (/\.json$/i.test(entry.name)) raws.push(parseJson(await readText(file, entry)));
        else if (/\.txt$/i.test(entry.name)) sawTxt = true;
      }
    } else if (/\.txt$/i.test(file.name ?? '')) {
      sawTxt = true;
    } else {
      raws.push(parseJson(await file.text()));
    }
  }
  if (raws.length === 0) throw new Error(sawTxt ? 'txt' : 'no_json');
  return normalize(raws);
}
