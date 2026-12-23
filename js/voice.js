// What the story says depends on who is reading it: every line is chosen by
// the person's own numbers (a tier), and then by a seed made from them, so two
// people rarely read the same Wrapped. The same file always reads the same.

const ES = {
  hello: { any: ['Ponte a gusto.', 'Vamos a mirar atrás.', 'Esto lo escribiste tú, deslizando.'] },
  videos: {
    low: ['Poco y escogido: {n} por cada día que entraste.', 'Entrabas, mirabas y a otra cosa. {n} al día.', 'Sin prisa: {n} al día, más o menos.'],
    mid: ['Unos {n} cada día que entraste. Uno más y ya, ¿no?', '{n} al día. El último nunca era el último.', 'Salen {n} por día. Tu pulgar tiene oficio.'],
    high: ['{n} al día. Tu pulgar merece vacaciones.', '{n} cada día que entraste. A este ritmo, el Para ti te pide consejo.', 'Unos {n} al día. Eso ya no es deslizar, es entrenar.'],
  },
  thumb: { any: ['A 10 cm por deslizada, tu pulgar recorrió {d}.', 'Tu pulgar anduvo {d}, contando 10 cm por video.'] },
  time: {
    low: ['Un ratito aquí y otro allá.', 'Lo justo para reírte y volver.'],
    mid: ['Te habría dado para {films} películas.', 'Lo mismo que {games} partidos de fútbol, sin descanso.', 'Son {days} días enteros con la pantalla encendida.'],
    high: ['Son {days} días enteros. Con sus noches.', 'Equivale a {nights} noches durmiendo ocho horas.', '{films} películas, y ni un solo crédito final.'],
  },
  clock: {
    dawn: ['La casa dormía. Tú, no.', 'A esa hora solo quedaban tú y el algoritmo.', 'Uno más y a dormir, decías.'],
    morning: ['Antes que el café, un video.', 'Abrías los ojos y ya estabas dentro.', 'Tus mañanas empezaban deslizando.'],
    day: ['Tu pausa favorita tenía forma vertical.', 'Entre una cosa y otra, siempre cabía uno más.', 'A media tarde te buscaban y estabas aquí.'],
    night: ['El día se apagaba y tú encendías la pantalla.', 'Ese rato era tuyo y de nadie más.', 'La mejor parte del día, por fin.'],
  },
  marathon: {
    low: ['Tu récord fue corto. Sabes parar.', 'Ni media hora. Qué envidia de autocontrol.'],
    mid: ['¿Qué estabas esquivando, o solo estaba muy bueno?', 'Lo que se dice «cinco minutitos».', 'Ibas a mirar la hora, y mira.'],
    high: ['Hubo maratones con menos kilómetros.', 'Entraste de día y saliste en otra época.', 'El móvil pidió agua antes que tú.'],
  },
  busiest: {
    weekend: ['Un {day} sin planes. O con el mejor plan.', 'Era {day} y no tenías ninguna prisa.'],
    weekday: ['En pleno {day}. Nadie preguntó.', 'Un {day} cualquiera, hasta que dejó de serlo.'],
  },
  streak: {
    low: ['{n} días seguidos fue tu racha más larga.'],
    mid: ['{n} días seguidos sin faltar.', 'Racha de {n} días. Constancia no te falta.'],
    high: ['{n} días seguidos. Ni una sola ausencia.', '{n} días sin fallar. Esto ya es una relación.'],
  },
  first: { any: ['Todavía no sabías lo que venía.', 'Y desde ahí, todo lo demás.', 'El primero de muchos.'] },
  hearts: {
    low: ['Uno cada {n} videos. Tu corazón no se regala.', 'Uno cada {n}. Hay que ganárselo.'],
    mid: ['Un corazón cada {n} videos.', 'Cada {n} videos, algo te tocaba.'],
    high: ['¡Uno cada {n} videos! Quieres a todo el mundo.', 'Uno cada {n}. Se te nota el cariño.'],
  },
  shares: {
    low: ['Pocos, pero con destinatario claro.', 'Solo los que de verdad valían la pena.'],
    high: ['Cada uno decía: me acordé de ti.', 'Alguien tiene el chat lleno por tu culpa.', 'Tu forma de decir te quiero es mandar un video.'],
  },
  searches: { once: ['Preguntaste {n} veces.'], many: ['«{term}» te rondaba la cabeza: {times} veces.', 'Volviste a «{term}» {times} veces. Lo tuyo es serio.'] },
  months: { any: ['{m} fue otra cosa.', 'Si tu año tuvo banda sonora, sonó en {m}.', 'Algo pasó en {m}.'] },
  bye: { any: ['Gracias por mirarte con cariño.', 'Nos vemos el año que viene.', 'Y todo esto cabía en un pulgar.'] },
};

const EN = {
  hello: { any: ['Get comfortable.', 'Let’s look back.', 'You wrote this one, swipe by swipe.'] },
  videos: {
    low: ['Few and well chosen: {n} on each day you came by.', 'In, look, out. {n} a day.', 'No rush: about {n} a day.'],
    mid: ['About {n} on each day you came by. Just one more, right?', '{n} a day. The last one was never the last one.', '{n} a day. That thumb knows its trade.'],
    high: ['{n} a day. Your thumb deserves a holiday.', '{n} on each day you came by. The For You page asks you for tips.', 'About {n} a day. That isn’t swiping, it’s training.'],
  },
  thumb: { any: ['At 10 cm a swipe, your thumb travelled {d}.', 'Your thumb walked {d}, counting 10 cm per video.'] },
  time: {
    low: ['A little here, a little there.', 'Just enough to laugh and get back.'],
    mid: ['Enough for {films} movies.', 'The same as {games} football matches, no half-time.', 'That is {days} whole days of lit-up screen.'],
    high: ['That is {days} whole days. Nights included.', 'As long as {nights} full nights of sleep.', '{films} movies, and not one set of end credits.'],
  },
  clock: {
    dawn: ['The house was asleep. You were not.', 'At that hour it was just you and the algorithm.', 'One more and then bed, you said.'],
    morning: ['Before coffee, a video.', 'Eyes open, already in.', 'Your mornings began with a swipe.'],
    day: ['Your favorite break was a vertical one.', 'Between one thing and the next, there was room for one more.', 'Mid-afternoon they looked for you, and you were here.'],
    night: ['The day went dark and you lit the screen.', 'That time was yours and nobody else’s.', 'The best part of the day, at last.'],
  },
  marathon: {
    low: ['A short record. You know when to stop.', 'Not even half an hour. Enviable self-control.'],
    mid: ['Dodging something, or was it just that good?', 'What people call “five minutes”.', 'You were only checking the time.'],
    high: ['Some marathons are shorter.', 'You went in by day and came out in another era.', 'Your phone asked for water before you did.'],
  },
  busiest: {
    weekend: ['A {day} with no plans. Or the best one.', 'It was {day} and you were in no hurry.'],
    weekday: ['On a {day}, of all days. Nobody asked.', 'Just another {day}, until it wasn’t.'],
  },
  streak: {
    low: ['{n} days in a row was your longest streak.'],
    mid: ['{n} days in a row without missing one.', 'A {n}-day streak. That is commitment.'],
    high: ['{n} days in a row. Perfect attendance.', '{n} days straight. This is a relationship now.'],
  },
  first: { any: ['You had no idea what was coming.', 'And from there, all the rest.', 'The first of many.'] },
  hearts: {
    low: ['One every {n} videos. Your heart is not free.', 'One every {n}. It has to be earned.'],
    mid: ['One heart every {n} videos.', 'Every {n} videos, something got to you.'],
    high: ['One every {n} videos! You love everybody.', 'One every {n}. The affection shows.'],
  },
  shares: {
    low: ['Few, but each had someone in mind.', 'Only the ones truly worth it.'],
    high: ['Each one said: this made me think of you.', 'Somebody’s chat is full because of you.', 'Your way of saying I love you is sending a video.'],
  },
  searches: { once: ['You asked {n} times.'], many: ['“{term}” was on your mind: {times} times.', 'You went back to “{term}” {times} times. This is serious.'] },
  months: { any: ['{m} was something else.', 'If your year had a soundtrack, it played in {m}.', 'Something happened in {m}.'] },
  bye: { any: ['Thanks for looking at yourself kindly.', 'See you next year.', 'And all of this fit in one thumb.'] },
};

// Characters: the strongest habit gives the noun, the second one the adjective.
// Spanish adjectives here do not change with gender, so nobody is mislabelled.
const CAST = {
  es: {
    owl: ['Búho', 'insomne', 'Cuando todo se apaga, tu pantalla sigue encendida.', '{p} % de tus videos cayeron de madrugada.'],
    early: ['Alondra', 'matinal', 'El día empieza cuando tú deslizas.', '{p} % de tus videos, entre las 5 y las 10.'],
    marathon: ['Maratonista', 'imparable', 'Cuando entras, entras de verdad.', 'Tu récord: {span} sin parar.'],
    skipper: ['Relámpago', 'veloz', 'Tres segundos. Si no te atrapa, adiós.', 'Pasaste {p} % en tres segundos o menos.'],
    heart: ['Corazón', 'sensible', 'Lo que te gusta, lo dices.', '{likes} me gusta repartidos.'],
    chatter: ['Cronista', 'elocuente', 'El video es la excusa; lo bueno está en los comentarios.', '{comments} comentarios firmados.'],
    detective: ['Detective', 'perspicaz', 'No esperas a que te lo enseñen: vas y lo buscas.', '{searches} búsquedas.'],
    collector: ['Coleccionista', 'de culto', 'Hay videos que se miran y videos que se guardan.', '{favorites} guardados para volver.'],
    messenger: ['Paloma mensajera', 'cómplice', 'Ves algo bueno y piensas en alguien.', '{shares} videos enviados.'],
    weekend: ['Cometa', 'de finde', 'Entre semana, señales. El finde, espectáculo.', '{p} % de tus videos, en fin de semana.'],
    loyal: ['Faro', 'fiel', 'Llueva o truene, apareces.', '{streak} días seguidos.'],
    calm: ['Nube', 'zen', 'Miras, sonríes y sigues con tu vida.', '{n} videos al día, sin agobios.'],
  },
  en: {
    owl: ['Night Owl', 'Sleepless', 'When everything goes dark, your screen stays on.', '{p}% of your videos were after midnight.'],
    early: ['Lark', 'Early', 'The day starts when you swipe.', '{p}% of your videos between 5 and 10 am.'],
    marathon: ['Marathoner', 'Unstoppable', 'When you go in, you really go in.', 'Your record: {span} without stopping.'],
    skipper: ['Lightning Bolt', 'Swift', 'Three seconds. If it doesn’t grab you, bye.', 'You skipped {p}% within three seconds.'],
    heart: ['Heart', 'Tender', 'If you like it, you say it.', '{likes} likes given.'],
    chatter: ['Chronicler', 'Eloquent', 'The video is the excuse; the comments are the good part.', '{comments} comments signed.'],
    detective: ['Detective', 'Sharp', 'You don’t wait to be shown. You go and find it.', '{searches} searches.'],
    collector: ['Collector', 'Devoted', 'Some videos you watch. Some you keep.', '{favorites} saved to come back to.'],
    messenger: ['Carrier Pigeon', 'Giving', 'You see something good and think of someone.', '{shares} videos sent.'],
    weekend: ['Comet', 'Weekend', 'Weekdays, a signal. Weekends, a show.', '{p}% of your videos on weekends.'],
    loyal: ['Lighthouse', 'Faithful', 'Rain or shine, you show up.', '{streak} days in a row.'],
    calm: ['Cloud', 'Zen', 'You look, you smile, you get on with life.', '{n} videos a day, no stress.'],
  },
};

const fill = (text, values) => {
  const out = text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
  return out[0].toUpperCase() + out.slice(1);
};

export function voice(s, t, f) {
  const lines = t.locale === 'es' ? ES : EN;
  const cast = CAST[t.locale];
  const seed = s.videos * 31 + s.likes * 17 + s.searches * 7 + s.comments;
  const say = (key, tier, values = {}) => {
    const list = lines[key][tier];
    return fill(list[(seed + key.length * 13) % list.length], values);
  };
  const [noun, , line, proof] = cast[s.character];
  const adjective = cast[s.second][1];
  const share = { owl: s.nightShare, early: s.earlyShare, skipper: s.skipShare, weekend: s.weekendShare }[s.character] ?? 0;
  return {
    say,
    name: t.locale === 'es' ? `${noun} ${adjective}` : `${adjective} ${noun}`,
    line,
    proof: fill(proof, {
      p: Math.round(share * 100), span: s.longest ? f.span(s.longest.seconds) : '', n: f.num(s.perDay),
      likes: f.num(s.likes), comments: f.num(s.comments), searches: f.num(s.searches),
      favorites: f.num(s.favorites), shares: f.num(s.shares), streak: f.num(s.streak),
    }),
  };
}
