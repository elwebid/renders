import { renderFilm, setWords, setLines, subs, buildEvents, DUR } from './film.js';
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all([document.fonts.load('100px Anton'), document.fonts.load('60px ArchivoBlack'),
  ...['400','600','700','800'].map(w => document.fonts.load(`${w} 40px Archivo`))]);
const lines = await (await fetch('lines.json')).json();
setLines(lines);
setWords(await (await fetch('voices/words_rel.json')).json());
window.DUR = DUR;
window.EV = buildEvents();
window.SUBS = subs();
const Q = new URLSearchParams(location.search);
window.render = t => renderFilm(g, t, { nosub: Q.has('nosub'), poster: Q.has('poster') });
window.READY = true;
