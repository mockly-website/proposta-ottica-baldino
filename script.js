/* Ottica Baldino — bozza Mockly.
   1) tavola: lo scorrimento muove "q" (0…8), che mette a fuoco un passo per volta
   2) pagina: senza tavola fissa, ogni fascia va a fuoco quando entra nella parte centrale dello schermo
   3) lente nella prima schermata: mouse, tocco, tastiera, e deriva da sola
   4) orari: giorno evidenziato e "aperto/chiuso ora" (fuso Europe/Rome) */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stageMQ = window.matchMedia('(min-width: 47.5rem) and (min-height: 35rem) and (prefers-reduced-motion: no-preference)');

  const bozza = $('.bozza');
  const tavola = $('.tavola');
  const stage = $('#stage');
  const steps = $$('.step');
  const bodies = steps.map((s) => $('.step__body', s));
  const bgs = $$('.bgs i');
  const rows = $$('.rail .row');
  const diop = $('#diop');
  const yr = $('#yr');
  const dove = $('.dove');
  const lensEl = $('#lens');
  const lensIn = $('.lens__in');
  const prevBtn = $('#prev');
  const nextBtn = $('#next');
  const N = steps.length - 1;                       // 8 passi di scorrimento (0…8)
  const tones = steps.map((s) => s.dataset.tone);
  const focusables = bodies.map((b) => $$('a[href], [tabindex="0"]', b));

  let isStage = false;
  let q = 0;
  let queued = false;

  /* ---------- altezza del banner bozza → variabile CSS ---------- */
  const setBz = () => root.style.setProperty('--bz', bozza.offsetHeight + 'px');
  if ('ResizeObserver' in window) new ResizeObserver(setBz).observe(bozza);
  setBz();

  /* ---------- modalità ---------- */
  function applyMode() {
    isStage = stageMQ.matches;
    root.classList.toggle('stage', isStage);
    if (!isStage) {
      bodies.forEach((b) => { b.style.removeProperty('--f'); b.removeAttribute('data-on'); });
      bgs.forEach((b) => b.style.removeProperty('--r'));
      rows.forEach((r) => { r.style.removeProperty('--rf'); r.classList.remove('is-now'); });
      $$('a[href]', stage).forEach((a) => a.removeAttribute('tabindex'));
    }
    setBz();
    update();
  }

  /* ---------- aggiornamento a ogni scorrimento ---------- */
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

  function fmtDiop(v) {
    if (Math.abs(v) < 0.005) return '0,00';
    return (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2).replace('.', ',');
  }

  function setYear(f) {
    if (!yr) return;
    yr.textContent = reduce.matches ? '1884' : String(Math.round(1884 * Math.pow(clamp(f * 1.25), 0.55)));
  }

  function updateStage() {
    const r = tavola.getBoundingClientRect();
    const span = tavola.offsetHeight - stage.offsetHeight;
    const p = clamp((bozza.offsetHeight - r.top) / span);
    q = p * N;
    stage.style.setProperty('--q', q.toFixed(3));

    bodies.forEach((b, i) => {
      const f = clamp((0.5 - Math.abs(q - i)) / 0.2);
      b.style.setProperty('--f', f.toFixed(3));
      if (f > 0.5) b.setAttribute('data-on', ''); else b.removeAttribute('data-on');
      focusables[i].forEach((el) => { if (f > 0.5) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1'); });
      if (i === 1) setYear(f);
    });
    // il figure della lente è focusabile di suo
    if (lensEl) lensEl.setAttribute('tabindex', bodies[0].hasAttribute('data-on') ? '0' : '-1');

    bgs.forEach((el, k) => el.style.setProperty('--r', clamp((q - (k + 0.5)) / 0.3).toFixed(3)));

    let ti = 0;
    for (let i = 1; i <= N; i++) if (q >= i - 0.35) ti = i;
    if (stage.dataset.tone !== tones[ti]) stage.dataset.tone = tones[ti];

    const now = Math.round(q);
    rows.forEach((row, i) => {
      const rf = i < N + 1 ? clamp(q - i + 1) : clamp((q - (N - 0.7)) / 0.7);
      row.style.setProperty('--rf', rf.toFixed(3));
      row.classList.toggle('is-now', i === now);
    });

    if (diop) diop.textContent = fmtDiop(-8 * (1 - p));
    if (lensEl) lensEl.style.setProperty('--sf', clamp(q / 0.3).toFixed(3));
    if (prevBtn) prevBtn.disabled = q < 0.1;
  }

  function band(el, vh) {
    const r = el.getBoundingClientRect();
    const ov = Math.max(0, Math.min(r.bottom, vh * 0.85) - Math.max(r.top, vh * 0.15));
    return clamp(ov / Math.min(r.height || 1, vh * 0.5));
  }

  function updateFlow() {
    const vh = window.innerHeight;
    steps.forEach((s, i) => {
      const f = reduce.matches ? 1 : band(s, vh);
      s.style.setProperty('--f', f.toFixed(2));
      if (i === 1) setYear(f);
    });
    if (lensEl) {
      const hero = steps[0];
      const sf = reduce.matches ? 1 : clamp(window.scrollY / (hero.offsetHeight * 0.45));
      lensEl.style.setProperty('--sf', sf.toFixed(2));
      lensEl.setAttribute('tabindex', '0');
    }
  }

  function update() {
    queued = false;
    if (isStage) updateStage(); else updateFlow();
    if (dove) dove.style.setProperty('--f', (reduce.matches ? 1 : band(dove, window.innerHeight)).toFixed(2));
  }

  /* ---------- passi con i bottoni ---------- */
  function goStep(i) {
    const behavior = reduce.matches ? 'auto' : 'smooth';
    if (i > N) { $('#orari').scrollIntoView({ behavior, block: 'start' }); return; }
    const span = tavola.offsetHeight - stage.offsetHeight;
    const top = window.scrollY + tavola.getBoundingClientRect().top - bozza.offsetHeight;
    window.scrollTo({ top: top + (clamp(i, 0, N) / N) * span, behavior });
  }
  if (prevBtn) prevBtn.addEventListener('click', () => goStep(Math.round(q) - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goStep(Math.round(q) + 1));

  /* ---------- lente ---------- */
  if (lensEl && lensIn) {
    let tx = 50, ty = 38, x = 50, y = 38, last = -1e9, onscreen = true, raf = 0;
    const lim = (v) => clamp(v, 14, 86);
    const point = (e) => {
      const r = lensIn.getBoundingClientRect();
      tx = lim(((e.clientX - r.left) / r.width) * 100);
      ty = lim(((e.clientY - r.top) / r.height) * 100);
      last = performance.now();
      if (reduce.matches) paint(tx, ty);
    };
    const paint = (px, py) => { lensIn.style.setProperty('--x', px.toFixed(2) + '%'); lensIn.style.setProperty('--y', py.toFixed(2) + '%'); };
    lensEl.addEventListener('pointermove', point);
    lensEl.addEventListener('pointerdown', point);          // tocco: la lente va dove tocchi
    lensEl.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
      if (!d) return;
      e.preventDefault();
      tx = lim(tx + d[0]); ty = lim(ty + d[1]); last = performance.now();
      if (reduce.matches) paint(tx, ty);
    });

    const loop = (t) => {
      raf = 0;
      if (!onscreen || reduce.matches) return;
      if (t - last > 2500) {                                 // a riposo: la lente vaga da sola
        const s = t / 1000;
        tx = lim(50 + 20 * Math.sin(s * 0.55));
        ty = lim(40 + 17 * Math.sin(s * 0.38 + 1.2));
      }
      x += (tx - x) * 0.1; y += (ty - y) * 0.1;
      paint(x, y);
      raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && onscreen && !reduce.matches) raf = requestAnimationFrame(loop); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => { onscreen = en.isIntersecting; kick(); }).observe(lensEl);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    paint(x, y); kick();
  }

  /* ---------- orari ---------- */
  const ORARI = { 0: [], 1: [[540, 780], [990, 1185]], 2: [[540, 780], [990, 1185]], 3: [[540, 780], [990, 1185]], 4: [[540, 780], [990, 1185]], 5: [[540, 780], [990, 1185]], 6: [[540, 780]] };
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const fmt = (m) => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');

  function roma() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { g: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: (+p.hour) * 60 + (+p.minute) };
  }

  function aggiornaOrari() {
    const { g, m } = roma();
    $$('.orari tr').forEach((tr) => {
      const oggi = +tr.dataset.g === g;
      tr.classList.toggle('is-oggi', oggi);
      if (oggi) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
    });
    const stato = $('#stato'); const txt = $('#stato-txt');
    if (!stato || !txt) return;
    const aperto = ORARI[g].find(([a, b]) => m >= a && m < b);
    stato.classList.toggle('is-open', !!aperto);
    if (aperto) { txt.textContent = 'Aperto ora, chiude alle ' + fmt(aperto[1]); return; }
    const dopo = ORARI[g].find(([a]) => a > m);
    if (dopo) { txt.textContent = 'Chiuso ora, riapre oggi alle ' + fmt(dopo[0]); return; }
    for (let k = 1; k <= 7; k++) {
      const gg = (g + k) % 7;
      if (ORARI[gg].length) { txt.textContent = 'Chiuso ora, riapre ' + (k === 1 ? 'domani' : GIORNI[gg]) + ' alle ' + fmt(ORARI[gg][0][0]); return; }
    }
  }

  /* ---------- avvio ---------- */
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => { applyMode(); });
  stageMQ.addEventListener('change', applyMode);
  reduce.addEventListener('change', applyMode);
  aggiornaOrari(); setInterval(aggiornaOrari, 60000);
  applyMode();
  window.addEventListener('load', () => { setBz(); update(); });
})();
