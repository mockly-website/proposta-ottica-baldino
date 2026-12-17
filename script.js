/* Ottica Baldino — bozza Mockly.
   1) lente in apertura: mouse, tocco, tastiera, e deriva da sola
   2) orari: riga di oggi e "aperto/chiuso ora" (fuso Europe/Rome) */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- lente ---------- */
  const lens = $('#lens');
  if (lens) {
    let tx = 50, ty = 38, x = 50, y = 38, last = -1e9, onscreen = true, raf = 0;
    const lim = (v) => clamp(v, 20, 80);
    const paint = (px, py) => { lens.style.setProperty('--x', px.toFixed(2) + '%'); lens.style.setProperty('--y', py.toFixed(2) + '%'); };
    const point = (e) => {
      const r = lens.getBoundingClientRect();
      tx = lim(((e.clientX - r.left) / r.width) * 100);
      ty = lim(((e.clientY - r.top) / r.height) * 100);
      last = performance.now();
      if (reduce.matches) paint(tx, ty);
    };
    lens.addEventListener('pointermove', point);
    lens.addEventListener('pointerdown', point);
    lens.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
      if (!d) return;
      e.preventDefault();
      tx = lim(tx + d[0]); ty = lim(ty + d[1]); last = performance.now();
      if (reduce.matches) paint(tx, ty);
    });
    const loop = (t) => {
      raf = 0;
      if (!onscreen || reduce.matches) return;
      if (t - last > 2500) {                       // a riposo vaga da sola
        const s = t / 1000;
        tx = 50 + 18 * Math.sin(s * 0.55);
        ty = 42 + 15 * Math.sin(s * 0.38 + 1.2);
      }
      x += (tx - x) * 0.1; y += (ty - y) * 0.1;
      paint(x, y);
      raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && onscreen && !reduce.matches) raf = requestAnimationFrame(loop); };
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { onscreen = en.isIntersecting; kick(); }).observe(lens);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    reduce.addEventListener('change', kick);
    paint(x, y); kick();
  }

  /* ---------- orari ---------- */
  const FERIALE = [[540, 780], [990, 1185]];
  const ORARI = [[], FERIALE, FERIALE, FERIALE, FERIALE, FERIALE, [[540, 780]]];
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const fmt = (m) => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');

  function aggiornaOrari() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((v) => [v.type, v.value]));
    const g = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    const m = +p.hour * 60 + +p.minute;
    $$('.orari tr').forEach((tr) => {
      const oggi = tr.dataset.g.includes(String(g));
      tr.classList.toggle('is-oggi', oggi);
      if (oggi) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
    });
    const stato = $('#stato'), txt = $('#stato-txt');
    if (!stato || !txt) return;
    const aperto = ORARI[g].find(([a, b]) => m >= a && m < b);
    stato.classList.toggle('is-open', !!aperto);
    let msg = '';
    if (aperto) msg = 'Aperto, chiude alle ' + fmt(aperto[1]);
    else {
      const dopo = ORARI[g].find(([a]) => a > m);
      if (dopo) msg = 'Chiuso, riapre alle ' + fmt(dopo[0]);
      else for (let k = 1; k <= 7 && !msg; k++) {
        const gg = (g + k) % 7;
        if (ORARI[gg].length) msg = 'Chiuso, riapre ' + (k === 1 ? 'domani' : GIORNI[gg]) + ' alle ' + fmt(ORARI[gg][0][0]);
      }
    }
    if (txt.textContent !== msg) txt.textContent = msg;
  }
  aggiornaOrari();
  setInterval(aggiornaOrari, 60000);
})();
