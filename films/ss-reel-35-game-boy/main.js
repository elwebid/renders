import { renderFilm, setWords, setLines, subs, buildEvents, DUR } from './film.js';
await Promise.all([document.fonts.load('112px Anton'), document.fonts.load('42px ArchivoBlack'), document.fonts.load('700 150px Archivo'), document.fonts.load('650 43px Archivo'),
  document.fonts.load('600 46px Archivo'), document.fonts.load('400 28px NotoSansMono')]);
const lines = await (await fetch('lines.json')).json();
setLines(lines);
setWords(await (await fetch('voices/words_rel.json')).json());
window.DUR = DUR;
window.EV = buildEvents();
window.SUBS = subs();
const Q = new URLSearchParams(location.search);
window.render = t => renderFilm(t, { nosub: Q.has('nosub'), poster: Q.has('poster') });
window.READY = true;
