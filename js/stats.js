// All the numbers in the story come from here. Times are shown in the
// viewer's local time zone (the export itself is in UTC).
const SESSION_GAP = 5 * 60; // seconds of silence that end a sitting

const yearOf = (t) => new Date(t).getFullYear();
const dayKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const argmax = (list) => list.indexOf(Math.max(...list));

export function years(data) {
  return [...new Set(data.watch.map((w) => yearOf(w.t)))].sort((a, b) => b - a);
}

function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function sessionsOf(watch) {
  const gaps = [];
  const sessions = [];
  let current = null;
  for (let i = 0; i < watch.length; i++) {
    const gap = i ? (watch[i].t - watch[i - 1].t) / 1000 : Infinity;
    if (gap > SESSION_GAP) {
      current = { start: watch[i].t, videos: 0, seconds: 0 };
      sessions.push(current);
    } else {
      current.seconds += gap;
      gaps.push(gap);
    }
    current.videos++;
  }
  // The last video of a sitting has no "next" one, so give it the typical gap.
  const typical = gaps.length ? median(gaps) : 15;
  for (const s of sessions) s.seconds += typical;
  return { sessions, gaps };
}

function longestStreak(keys) {
  const days = [...keys].sort().map((k) => Date.parse(`${k}T00:00:00Z`) / 86_400_000);
  let best = 0;
  let run = 0;
  days.forEach((d, i) => {
    run = i && d - days[i - 1] === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

function top(values, n) {
  const counts = new Map();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n).map(([value, count]) => ({ value, count }));
}

// A deliberately simple reading of comments: emojis and a few words in
// Spanish and English. It is a hint of tone, not a diagnosis.
const MOODS = {
  laugh: /😂|🤣|💀|😭|\b(ja){2,}|\b(ha){2,}|\bxd\b|\blol\b|\blmao\b/iu,
  love: /❤|🥰|😍|💖|💕|🫶|🥹|\b(amo|amé|te quiero|hermos[oa]|lind[oa]|love|cute|beautiful)\b/iu,
  hype: /🔥|👏|🙌|💯|🤩|\b(brutal|incre[ií]ble|genial|crack|goat|amazing|insane)\b/iu,
  sad: /😢|😔|💔|🥺|\b(triste|extra[ñn]o|duele|sad|miss you)\b/iu,
  angry: /😡|🤬|🙄|\b(odio|asco|p[eé]simo|hate|worst)\b/iu,
};

function moodsOf(comments) {
  const counts = Object.fromEntries(Object.keys(MOODS).map((k) => [k, 0]));
  for (const c of comments) {
    for (const [mood, pattern] of Object.entries(MOODS)) if (pattern.test(c.text)) counts[mood]++;
  }
  return Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([mood, count]) => ({ mood, count }));
}

function emojisOf(comments) {
  const found = comments.flatMap((c) => c.text.match(/\p{Extended_Pictographic}/gu) ?? []);
  return top(found, 3);
}

function characterOf(s) {
  // Each score is "how far past ordinary" a habit is; the strongest wins.
  const scores = {
    owl: s.nightShare / 0.18,
    marathon: (s.longest?.seconds ?? 0) / 3600,
    skipper: s.skipShare / 0.35,
    heart: s.likeRate / 0.12,
    chatter: s.comments / Math.max(s.videos, 1) / 0.01,
    detective: s.searches / Math.max(s.videos, 1) / 0.02,
  };
  const [name, score] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return score >= 1 ? name : 'calm';
}

export function computeStats(data, year = 'all') {
  const within = (list) => (year === 'all' ? list : list.filter((x) => yearOf(x.t) === year));
  const d = Object.fromEntries(Object.entries(data).map(([k, list]) => [k, within(list)]));
  const watch = d.watch;

  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0);
  const months = Array(12).fill(0);
  const perDay = new Map();
  for (const w of watch) {
    const date = new Date(w.t);
    hours[date.getHours()]++;
    weekdays[date.getDay()]++;
    months[date.getMonth()]++;
    const key = dayKey(w.t);
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }

  const { sessions, gaps } = sessionsOf(watch);
  const busiest = [...perDay].sort((a, b) => b[1] - a[1])[0];
  const longest = sessions.reduce((best, s) => (!best || s.seconds > best.seconds ? s : best), null);

  const stats = {
    year,
    videos: watch.length,
    minutes: Math.round(sessions.reduce((sum, s) => sum + s.seconds, 0) / 60),
    activeDays: perDay.size,
    perDay: perDay.size ? Math.round(watch.length / perDay.size) : 0,
    streak: longestStreak(perDay.keys()),
    sessions: sessions.length,
    longest,
    busiest: busiest ? { day: busiest[0], videos: busiest[1] } : null,
    hours,
    peakHour: argmax(hours),
    peakWeekday: argmax(weekdays),
    months,
    peakMonth: argmax(months),
    nightShare: watch.length ? hours.slice(0, 6).reduce((a, b) => a + b, 0) / watch.length : 0,
    skipShare: gaps.length ? gaps.filter((g) => g <= 3).length / gaps.length : 0,
    first: watch[0] ?? null,
    likes: d.likes.length,
    likeRate: watch.length ? d.likes.length / watch.length : 0,
    favorites: d.favorites.length,
    sounds: d.sounds.length,
    shares: d.shares.length,
    shareMethod: top(d.shares.map((x) => x.text), 1)[0]?.value ?? '',
    searches: d.searches.length,
    topSearches: top(d.searches.map((x) => x.text.toLowerCase()), 5),
    comments: d.comments.length,
    moods: moodsOf(d.comments),
    emojis: emojisOf(d.comments),
    posts: d.posts.length,
    following: d.following.length,
    followers: d.followers.length,
  };
  stats.character = characterOf(stats);
  return stats;
}
