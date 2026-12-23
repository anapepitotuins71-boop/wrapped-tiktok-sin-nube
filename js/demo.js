// Invented data with the same shape as a real export, so the demo goes
// through exactly the same reader as your file.
export function demoExport(year = new Date().getFullYear()) {
  let seed = 7;
  const random = () => ((seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647);
  const oneOf = (list) => list[Math.floor(random() * list.length)];
  const stamp = (t) => new Date(t).toISOString().slice(0, 19).replace('T', ' ');

  const watch = [], likes = [], comments = [], searches = [], shares = [], favorites = [];
  const comment = ['jajaja no puedo 😂', 'te amo 🥹❤', 'esto es brutal 🔥', 'me representa 💀', 'qué lindo 🥰', 'jajajaja xd', 'ay no, qué triste 🥺', 'necesito la receta', 'temazo 🔥', 'literalmente yo 😂'];
  const search = ['receta fácil', 'outfits', 'gatos', 'gatos', 'gatos', 'cómo dormir rápido', 'rutina gym', 'rutina gym', 'finales explicados'];

  for (let day = 0; day < 350; day++) {
    if (random() < 0.12) continue;
    const sittings = 1 + Math.floor(random() * 3);
    for (let s = 0; s < sittings; s++) {
      const hour = oneOf([0, 1, 7, 13, 14, 19, 21, 22, 22, 23, 23, 23]);
      let t = new Date(year, 0, 1 + day, hour, Math.floor(random() * 60)).getTime();
      const length = 8 + Math.floor(random() ** 3 * 160);
      for (let i = 0; i < length; i++) {
        t += (1 + Math.floor(random() ** 2 * 40)) * 1000;
        watch.push({ Date: stamp(t), Link: `https://www.tiktokv.com/share/video/${day}${s}${i}/` });
        if (random() < 0.08) likes.push({ date: stamp(t), link: `${day}-${s}-${i}` });
        if (random() < 0.004) comments.push({ date: stamp(t), comment: oneOf(comment) });
        if (random() < 0.006) searches.push({ Date: stamp(t), SearchTerm: oneOf(search) });
        if (random() < 0.012) shares.push({ Date: stamp(t), Link: `${i}`, Method: oneOf(['whatsapp', 'whatsapp', 'copy', 'chat']) });
        if (random() < 0.01) favorites.push({ Date: stamp(t), Link: `${day}-${i}` });
      }
    }
  }

  return {
    'Your Activity': {
      'Watch History': { VideoList: watch },
      Searches: { SearchList: searches },
      'Share History': { ShareHistoryList: shares },
    },
    'Likes and Favorites': {
      'Like List': { ItemFavoriteList: likes },
      'Favorite Videos': { FavoriteVideoList: favorites },
    },
    Comment: { Comments: { CommentsList: comments } },
  };
}
