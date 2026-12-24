import { renderFilm, setWords, setLines, subs, buildEvents, DUR } from './film.js';
const cv = document.getElementById('c');
await Promise.all([document.fonts.load('100px Anton'), document.fonts.load('60px ArchivoBlack'),
  document.fonts.load('700 43px Archivo')]);
const lines = await (await fetch('lines.json')).json();
setLines(lines);
setWords(await (await fetch('voices/words_rel.json')).json());
window.DUR = DUR;
window.EV = buildEvents();
window.SUBS = subs();
const Q = new URLSearchParams(location.search);
window.render = t => renderFilm(cv, t, { nosub: Q.has('nosub'), poster: Q.has('poster') });
window.READY = true;
