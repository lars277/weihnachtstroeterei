(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle([...a]).slice(0, n);
const pick = a => a[Math.floor(Math.random() * a.length)];
const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const norm = s => s.toLowerCase().replace(/[^a-zäöüß ]/g, '').replace(/\s+/g, ' ').trim();

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !reduceMotion) {
  document.documentElement.classList.add('reveal-on');
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => io.observe(el));
}

const DATA = JSON.parse($('#appData').textContent);
const SONGS = DATA.songs;
const SING = SONGS.filter(s => s.type === 'song');
const TUNES = SONGS.filter(s => s.type === 'tune');
const byNr = Object.fromEntries(SONGS.map(s => [s.nr, s]));

/* ---------- Speicher (nur lokal auf dem Gerät) ---------- */
const KEY = 'weihnachtstroeterei-2026';
const DEFAULTS = { stamps: {}, info: {}, best: {}, bingo: null, cookies: 0, badges: {}, horns: {}, name: '', night: false,
  set: { fs: 1, dark: false, snow: !reduceMotion, sound: true, wake: true } };
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
S = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), S);
S.set = Object.assign({}, DEFAULTS.set, S.set);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* privater Modus */ } };

/* ---------- Sterne, Ränge, Abzeichen ---------- */
const GAME_STARS = {
  quiz: b => b, emoji: b => b, luecke: b => b,
  alter: b => Math.floor(b / 2), simon: b => Math.min(5, Math.floor(b / 2)), catch: b => Math.min(5, Math.floor(b / 10)),
};
const nSung = () => SING.filter(s => S.stamps[s.nr]).length;
const nHeard = () => TUNES.filter(s => S.stamps[s.nr]).length;
function starSplit() {
  const lieder = nSung() + nHeard();
  let spiele = 0;
  for (const k in GAME_STARS) spiele += GAME_STARS[k](S.best[k] || 0);
  const bingo = (S.best.bingo || 0) * 5;
  return { lieder, spiele, bingo, total: lieder + spiele + bingo };
}
const MAX_STARS = SONGS.length + 10 + 10 + 8 + 5 + 5 + 5 + 10;
const RANKS = [
  { min: 0, n: 'Zaungast', e: '🧣' }, { min: 5, n: 'Mitsummer:in', e: '🎵' }, { min: 15, n: 'Chorprobe bestanden', e: '🎼' },
  { min: 28, n: 'Solist:in', e: '🎤' }, { min: 42, n: 'Weihnachts-Diva', e: '💃' }, { min: 58, n: 'Tröten-Legende', e: '🎺' },
  { min: MAX_STARS, n: 'Ehrenmitglied der Tröterei', e: '👑' },
];
const rankOf = t => { let i = 0; while (i + 1 < RANKS.length && t >= RANKS[i + 1].min) i++; return [RANKS[i], RANKS[i + 1]]; };
const best = k => S.best[k] || 0;
const BADGES = [
  { id: 'five', e: '🎤', n: 'Textsicher', d: '5 Lieder mitgesungen', ok: () => nSung() >= 5 },
  { id: 'allsing', e: '📖', n: 'Ganzes Heft', d: `Alle ${SING.length} Lieder mitgesungen`, ok: () => nSung() === SING.length },
  { id: 'alltunes', e: '👂', n: 'Ohrenschmaus', d: `Alle ${TUNES.length} Zuhör-Stücke gehört`, ok: () => nHeard() === TUNES.length },
  { id: 'finale', e: '🕯️', n: 'Gänsehaut', d: '„O du fröhliche“ mitgesungen', ok: () => !!S.stamps[22] },
  { id: 'curious', e: '🔎', n: 'Wissensdurst', d: '10 Info-Boxen gelesen', ok: () => Object.keys(S.info).length >= 10 },
  { id: 'quiz', e: '🧠', n: 'Quiz-Ass', d: '8 von 10 im Quiz', ok: () => best('quiz') >= 8 },
  { id: 'emoji', e: '🕵️', n: 'Emoji-Detektiv', d: '8 von 10 Emoji-Rätseln', ok: () => best('emoji') >= 8 },
  { id: 'luecke', e: '✍️', n: 'Textfest', d: '7 von 8 bei „Wie geht’s weiter?“', ok: () => best('luecke') >= 7 },
  { id: 'alter', e: '🕰️', n: 'Zeitreise', d: '8 von 10 bei „Älter oder jünger?“', ok: () => best('alter') >= 8 },
  { id: 'simon', e: '🎺', n: 'Gutes Gehör', d: '8 Töne am Stück im Tröten-Echo', ok: () => best('simon') >= 8 },
  { id: 'catch', e: '🎶', n: 'Notenfänger', d: '40 Punkte im Notenfänger', ok: () => best('catch') >= 40 },
  { id: 'bingo', e: '🎯', n: 'Bingo!', d: 'Eine Reihe im Bingo', ok: () => best('bingo') >= 1 },
  { id: 'full', e: '🏆', n: 'Volle Karte', d: 'Ganze Bingo-Karte voll', ok: () => best('bingo') >= 2 },
  { id: 'cookie', e: '🍪', n: 'Keksmonster', d: '10 Plätzchen gezählt', ok: () => S.cookies >= 10 },
  { id: 'horns', e: '📯', n: 'Tröten-Flüsterer', d: 'Alle Instrumente auf dem Titelbild gespielt', ok: () => Object.keys(S.horns).length >= 3 },
  { id: 'night', e: '🌙', n: 'Nachteule', d: 'Kerzenlicht-Modus ausprobiert', ok: () => !!S.night },
];

let shownStars = null;
function refresh(silent) {
  const t = starSplit().total;
  const btn = $('#starBtn');
  $('#starCount').textContent = t;
  if (shownStars !== null && t > shownStars && !silent) {
    btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
    const [r] = rankOf(t), [r0] = rankOf(shownStars);
    if (r !== r0) toast(r.e, `Neuer Rang: ${r.n}`, `${t} Sterne gesammelt`);
  }
  shownStars = t;
  let fresh = false;
  for (const b of BADGES) {
    if (!S.badges[b.id] && b.ok()) {
      S.badges[b.id] = Date.now(); fresh = true;
      if (!silent) { toast(b.e, `Abzeichen: ${b.n}`, b.d); Confetti.burst(); }
    }
  }
  if (fresh) save();
  renderBests();
}

/* ---------- Toasts & Effekte, die auch über offenen Dialogen liegen ---------- */
const host = () => document.querySelector('dialog[open]') || document.body;
const toastEl = $('#toast');
const toastQ = [];
let toastBusy = false;
function toast(emo, title, sub) { toastQ.push([emo, title, sub]); if (!toastBusy) nextToast(); }
function nextToast() {
  const t = toastQ.shift();
  if (!t) { toastBusy = false; return; }
  toastBusy = true;
  const h = host(); if (toastEl.parentNode !== h) h.appendChild(toastEl);
  toastEl.innerHTML = `<span class="toast__emo">${t[0]}</span><span>${esc(t[1])}${t[2] ? `<small>${esc(t[2])}</small>` : ''}</span>`;
  requestAnimationFrame(() => toastEl.classList.add('show'));
  setTimeout(() => { toastEl.classList.remove('show'); setTimeout(nextToast, 450); }, 2800);
}

function heartPath(ctx, r) {
  ctx.beginPath(); ctx.moveTo(0, r * .9);
  ctx.bezierCurveTo(-r * 1.4, -r * .1, -r * .7, -r * 1.2, 0, -r * .45);
  ctx.bezierCurveTo(r * .7, -r * 1.2, r * 1.4, -r * .1, 0, r * .9); ctx.fill();
}
function starPath(ctx, r, x = 0, y = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

const Confetti = (() => {
  const c = $('#confetti'), ctx = c.getContext('2d');
  let parts = [], raf = 0, dpr = 1;
  const COLORS = ['#a3202a', '#c8952c', '#2f6b4a', '#e8a7a3', '#f0b429', '#7d1820'];
  function size() { dpr = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * dpr; c.height = innerHeight * dpr; }
  function burst(x = innerWidth / 2, y = innerHeight * .35, n = 90) {
    if (reduceMotion) return;
    const h = host(); if (c.parentNode !== h) h.appendChild(c);
    size();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 8;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - .5) * .3,
        col: COLORS[i % COLORS.length], shape: i % 3, life: 0, max: 80 + Math.random() * 60 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life < p.max && p.y < innerHeight + 40);
    for (const p of parts) {
      p.life++; p.vy += .2; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.globalAlpha = Math.min(1, (p.max - p.life) / 25); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col;
      if (p.shape === 0) heartPath(ctx, p.r); else if (p.shape === 1) starPath(ctx, p.r * 1.2); else ctx.fillRect(-p.r / 2, -p.r, p.r, p.r * 2);
      ctx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(tick); else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  return { burst };
})();

function flyStar(fromEl) {
  const to = $('#starBtn').getBoundingClientRect(), from = fromEl.getBoundingClientRect();
  if (reduceMotion || !document.body.animate) return refresh();
  const s = document.createElement('div');
  s.className = 'fly-star'; s.innerHTML = ico('star');
  s.firstChild.style.cssText = 'width:100%;height:100%';
  document.body.appendChild(s);
  const x0 = from.left + from.width / 2, y0 = from.top + from.height / 2, x1 = to.left + 18, y1 = to.top + to.height / 2;
  s.style.left = x0 + 'px'; s.style.top = y0 + 'px';
  const mx = (x1 - x0) * .3, my = Math.min(y1, y0) - y0 - 80;
  s.animate([
    { transform: 'translate(0,0) scale(.6)', opacity: 0 },
    { transform: `translate(${mx}px,${my}px) scale(1.6) rotate(120deg)`, opacity: 1, offset: .35 },
    { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(.7) rotate(300deg)`, opacity: 1 },
  ], { duration: 850, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { s.remove(); refresh(); };
}

/* ---------- Klang (Web Audio, ohne Dateien) ---------- */
const Sound = (() => {
  let ctx = null, out = null;
  function get() {
    if (!S.set.sound) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function brass(f, dur = .4, when = 0, vol = .2, bright = 6, glide = 1) {
    const c = get(); if (!c) return;
    const t = c.currentTime + .01 + when, end = t + dur;
    const g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * bright, t + .06); lp.frequency.exponentialRampToValueAtTime(f * bright * .55, end);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .035); g.gain.setValueAtTime(vol * .85, Math.max(t + .04, end - .07)); g.gain.exponentialRampToValueAtTime(.0001, end + .06);
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 5.3; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .007, t + Math.min(.3, dur));
    lfo.connect(lg);
    [1, 1.004].forEach(m => {
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * m * .97, t); o.frequency.exponentialRampToValueAtTime(f * m, t + .05);
      if (glide !== 1) o.frequency.exponentialRampToValueAtTime(f * m * glide, end - .05);
      lg.connect(o.frequency); o.connect(lp); o.start(t); o.stop(end + .1);
    });
    lp.connect(g); g.connect(out); lfo.start(t); lfo.stop(end + .1);
  }
  function bell(f, dur = 1.2, when = 0, vol = .16) {
    const c = get(); if (!c) return;
    const t = c.currentTime + .01 + when;
    [[1, 1], [2.01, .5], [2.76, .32], [4.07, .18], [5.4, .1]].forEach(([m, a], k) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur / (1 + k * .6));
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05);
    });
  }
  function drum(f = 98) {
    const c = get(); if (!c) return;
    const t = c.currentTime + .01;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f, t + .08);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.6, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .7);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + .75);
    const n = c.createBufferSource(), buf = c.createBuffer(1, c.sampleRate * .15, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const ng = c.createGain(); ng.gain.value = .25; n.buffer = buf; n.connect(ng); ng.connect(out); n.start(t);
  }
  const plink = (f, vol = .1) => bell(f, .5, 0, vol);
  const honk = () => { brass(98, .32, 0, .22, 2.5, .92); brass(92.5, .32, 0, .16, 2.5, .92); };
  const HORN = {
    trompete() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => brass(f, i === 3 ? .55 : .15, i * .16, .14, 7)); },
    posaune() { brass(233.08, .95, 0, .2, 5, 1.5); },
    tuba() { [87.31, 130.81, 87.31, 130.81].forEach((f, i) => brass(f, i === 3 ? .45 : .26, i * .3, .3, 4.5)); },
  };
  return { brass, bell, drum, plink, honk, HORN };
})();

/* ---------- Bildschirm anlassen ---------- */
const Wake = (() => {
  let lock = null;
  const supported = 'wakeLock' in navigator;
  async function on() {
    if (!supported || !S.set.wake || document.hidden || lock) return;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { lock = null; }
  }
  async function off() { try { if (lock) await lock.release(); } catch (e) { /* egal */ } lock = null; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) on(); });
  addEventListener('pointerdown', on, { passive: true });
  return { on, off, supported };
})();

/* ---------- Schneefall ---------- */
function flakePath(ctx, x, y, r, a, extra = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.lineWidth = Math.max(1, r * .22) + extra; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.moveTo(0, 0); ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * .55); ctx.lineTo(r * .28, -r * .8); ctx.moveTo(0, -r * .55); ctx.lineTo(-r * .28, -r * .8);
    ctx.rotate(Math.PI / 3);
  }
  ctx.stroke(); ctx.restore();
}
const Snow = (() => {
  const c = $('#snow'), ctx = c.getContext('2d');
  let flakes = [], raf = 0, on = false, dpr = 1, w = 0, h = 0;
  function size() { dpr = Math.min(2, devicePixelRatio || 1); w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; }
  const mk = init => ({ x: Math.random() * w, y: init ? Math.random() * h : -12, r: 1.4 + Math.random() * 3, v: 18 + Math.random() * 40,
    a: Math.random() * 6.3, da: .4 + Math.random() * 1.2, o: .35 + Math.random() * .5, flake: Math.random() < .35 });
  let last = 0;
  function tick(now) {
    if (!on) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const dark = document.body.classList.contains('dark');
    for (const f of flakes) {
      f.a += f.da * dt; f.y += f.v * dt; f.x += Math.sin(f.a) * 12 * dt;
      if (f.y > h + 12) Object.assign(f, mk(false));
      if (dark) {
        ctx.globalAlpha = f.o * .8; ctx.fillStyle = ctx.strokeStyle = '#fff4e6';
        if (f.flake) flakePath(ctx, f.x, f.y, f.r * 2.2, f.a * .3);
        else { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.3); ctx.fill(); }
        continue;
      }
      // Auf hellem Papier: weiße Flocken mit zartem roten Rand, damit sie sichtbar bleiben.
      ctx.globalAlpha = .45 + f.o * .4;
      if (f.flake) {
        ctx.strokeStyle = 'rgba(163,32,42,.35)'; flakePath(ctx, f.x, f.y, f.r * 2.2, f.a * .3, 1.6);
        ctx.strokeStyle = '#fff'; flakePath(ctx, f.x, f.y, f.r * 2.2, f.a * .3);
      } else {
        ctx.fillStyle = 'rgba(163,32,42,.28)'; ctx.beginPath(); ctx.arc(f.x, f.y + .4, f.r + .9, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.3); ctx.fill();
      }
    }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (on) return; on = true; size();
    flakes = Array.from({ length: Math.round(Math.min(60, w * h / 11000)) }, () => mk(true));
    last = performance.now(); raf = requestAnimationFrame(tick);
  }
  function stop() { on = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, c.width, c.height); }
  addEventListener('resize', () => { if (on) size(); });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && on) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  return { start, stop };
})();

/* ---------- Einstellungen ---------- */
const FS = [15, 17, 20, 23];
function applySettings() {
  const st = S.set;
  document.body.classList.toggle('dark', st.dark);
  document.documentElement.style.setProperty('--m-fs', FS[st.fs] + 'px');
  $('meta[name="theme-color"]').content = st.dark ? '#1b1210' : '#a3202a';
  if (st.snow) Snow.start(); else Snow.stop();
  if (st.wake) Wake.on(); else Wake.off();
  $$('[data-set]').forEach(b => b.setAttribute('aria-checked', String(!!st[b.dataset.set])));
  $$('#fsSeg [data-fs]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.fs === st.fs)));
}
$$('[data-set]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.set;
  S.set[k] = !S.set[k];
  if (k === 'dark' && S.set.dark) S.night = true;
  save(); applySettings(); refresh();
}));
$$('#fsSeg [data-fs]').forEach(b => b.addEventListener('click', () => { S.set.fs = +b.dataset.fs; save(); applySettings(); }));
$('#darkBtn').addEventListener('click', () => {
  S.set.dark = !S.set.dark;
  if (S.set.dark) S.night = true;
  save(); applySettings(); refresh();
});
if (!Wake.supported) $('#wakeTog').hidden = true;

/* ---------- Dialoge (mit Zurück-Taste schließbar) ---------- */
let curDlg = null;
const cleanups = {};
$$('dialog').forEach(d => {
  if (typeof d.showModal !== 'function') {
    d.showModal = () => d.setAttribute('open', '');
    d.close = () => { d.removeAttribute('open'); d.dispatchEvent(new Event('close')); };
  }
  d.addEventListener('close', () => {
    if (cleanups[d.id]) { cleanups[d.id](); delete cleanups[d.id]; }
    if (d._switch) { d._switch = false; return; }
    if (curDlg === d) curDlg = null;
    if (history.state && history.state.dlg === d.id) history.back();
  });
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
});
function openDlg(d) {
  if (curDlg === d) return;
  if (curDlg) { const prev = curDlg; prev._switch = true; prev.close(); history.replaceState({ dlg: d.id }, ''); }
  else history.pushState({ dlg: d.id }, '');
  curDlg = d;
  d.showModal();
  const body = $('.sheet__body, .game__body', d); if (body) body.scrollTop = 0;
}
function closeDlg(then) {
  if (curDlg) curDlg.close();
  if (then) setTimeout(then, 160);
}
addEventListener('popstate', () => { if (curDlg) { const d = curDlg; curDlg = null; d.close(); } });
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (o) {
    const id = o.dataset.open;
    if (id === 'sheetProg') renderProg();
    if (id === 'sheetStars') renderStars();
    openDlg($('#' + id));
    return;
  }
  const c = e.target.closest('[data-close]');
  if (c) {
    const href = c.getAttribute('href');
    if (href) { e.preventDefault(); closeDlg(() => jumpTo($(href))); } else closeDlg();
  }
});
function jumpTo(el) {
  if (!el) return;
  el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  if (el.animate && !reduceMotion) setTimeout(() => el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.025)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' }), 500);
}

/* ---------- Programm ---------- */
function renderProg() {
  $('#progList').innerHTML = SONGS.map(s => {
    const done = S.stamps[s.nr];
    const k = done ? `<span class="prog__k done">✓ ${s.type === 'tune' ? 'gehört' : 'gesungen'}</span>` : `<span class="prog__k">${s.type === 'tune' ? '♪' : '♥'}</span>`;
    return `<li><a href="#nr-${s.nr}" data-jump="${s.nr}"><span class="prog__nr">${s.nr}</span><span class="prog__t${s.type === 'tune' ? ' prog__t--tune' : ''}">${esc(s.title)}</span>${k}</a></li>`;
  }).join('');
}
$('#progList').addEventListener('click', e => {
  const a = e.target.closest('[data-jump]');
  if (!a) return;
  e.preventDefault();
  closeDlg(() => jumpTo($('#nr-' + a.dataset.jump)));
});

/* ---------- Lieder: Infos, Abhaken, Mitlese-Zeile ---------- */
$$('.chip--info').forEach(b => b.addEventListener('click', () => {
  const box = $('#' + b.getAttribute('aria-controls'));
  const open = !box.classList.contains('open');
  box.classList.toggle('open', open);
  b.setAttribute('aria-expanded', String(open));
  if (open) { S.info[box.id.slice(5)] = 1; save(); refresh(); }
}));
$$('.chip--stamp').forEach(b => {
  const nr = +b.dataset.nr, card = b.closest('article');
  const set = on => { card.classList.toggle('is-done', on); b.setAttribute('aria-pressed', String(on)); };
  set(!!S.stamps[nr]);
  b.addEventListener('click', () => {
    const on = !S.stamps[nr];
    if (on) S.stamps[nr] = Date.now(); else delete S.stamps[nr];
    save(); set(on);
    if (on) {
      const st = $('.stamp', card), anchor = $('.song__body, .tune__row', card);
      st.style.top = (anchor.offsetTop + anchor.offsetHeight / 2) + 'px';
      st.classList.remove('hit'); void st.offsetWidth; st.classList.add('hit');
      if (navigator.vibrate) navigator.vibrate(15);
      flyStar(b);
      if (byNr[nr].type === 'song' && nr === 22) { const r = b.getBoundingClientRect(); Confetti.burst(r.left + r.width / 2, r.top, 140); }
    } else refresh();
  });
});
let hereLine = null;
document.addEventListener('click', e => {
  const l = e.target.closest('.verse__lines .l');
  if (!l) return;
  if (hereLine && hereLine !== l) hereLine.classList.remove('is-here');
  l.classList.toggle('is-here');
  hereLine = l.classList.contains('is-here') ? l : null;
});

/* ---------- Titelbild: Funkeln, Noten, Instrumente ---------- */
const coverFx = $('#coverFx');
[[27, 33], [43, 32], [45.2, 37.8], [64.2, 31], [84.8, 46.3], [15.4, 44.7], [52.9, 48.4], [71, 44.1], [30.5, 39.8], [89.8, 43.3]].forEach(([x, y], i) => {
  const s = document.createElement('span');
  s.className = 'sparkle'; s.style.left = x + '%'; s.style.top = y + '%'; s.style.animationDelay = (i * .63 % 2.8) + 's';
  coverFx.appendChild(s);
});
const SOURCES = { trompete: [10.5, 62, -1], posaune: [60.5, 66.5, 1], tuba: [77, 60, 0], kind1: [37.8, 67, 0], kind2: [66.4, 72, 0] };
function note(src, big) {
  const [x, y, dir] = SOURCES[src];
  const n = document.createElement('span');
  const cw = coverFx.clientWidth;
  n.className = big && Math.random() < .6 ? 'fly-note fly-note--gold' : 'fly-note';
  n.innerHTML = ico(Math.random() < .55 ? 'note1' : 'note2');
  n.style.left = x + '%'; n.style.top = y + '%';
  n.style.fontSize = (cw * (big ? .1 : .07) * (.8 + Math.random() * .45)) + 'px';
  n.style.setProperty('--dx', ((dir || (Math.random() - .5) * 1.2) * cw * (.06 + Math.random() * .1)) + 'px');
  n.style.setProperty('--dy', (-cw * (.18 + Math.random() * .2)) + 'px');
  n.style.setProperty('--rot', ((Math.random() - .5) * 50) + 'deg');
  n.style.setProperty('--dur', (2.4 + Math.random() * 1.6) + 's');
  coverFx.appendChild(n);
  n.addEventListener('animationend', () => n.remove());
}
let coverVisible = true;
if ('IntersectionObserver' in window) new IntersectionObserver(es => { coverVisible = es[0].isIntersecting; }).observe($('#top'));
if (!reduceMotion) setInterval(() => { if (coverVisible && !document.hidden) note(pick(Object.keys(SOURCES))); }, 1100);

$$('.horn').forEach(h => {
  const k = h.dataset.horn;
  if (S.horns[k]) h.classList.add('found');
  h.addEventListener('click', () => {
    Sound.HORN[k]();
    h.classList.remove('toot'); void h.offsetWidth; h.classList.add('toot');
    for (let i = 0; i < 6; i++) setTimeout(() => note(k, true), i * 90);
    $('#coverHint').hidden = true;
    if (!S.horns[k]) {
      S.horns[k] = 1; h.classList.add('found'); save();
      const left = 3 - Object.keys(S.horns).length;
      if (left) toast('🎺', left === 2 ? 'Tröööt! Da geht noch was …' : 'Noch ein Instrument fehlt!', 'Findet alle Instrumente auf dem Bild');
      refresh();
    }
  });
});
if (Object.keys(S.horns).length) $('#coverHint').hidden = true;

function updateWhen() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((new Date(2026, 11, 26) - today) / 864e5);
  let t = '';
  if (diff > 1) t = `🎺 Noch ${diff} Tage`;
  else if (diff === 1) t = '🎺 Morgen Abend geht’s los!';
  else if (diff === 0) t = now.getHours() < 17 ? '🎺 Heute Abend!' : '🎺 Jetzt wird getrötet!';
  else t = '♥ Danke fürs Mitsingen!';
  $('#when').textContent = t;
}

/* ---------- Plätzchen-Strichliste ---------- */
const COOKIE_MSG = [[0, 'Rein statistisch, versteht sich.'], [1, 'Ein guter Anfang.'], [2, 'Zwei. Völlig normal.'], [3, 'Drei – wie die Heiligen Drei Könige.'],
  [4, 'Na gut, ist ja Weihnachten.'], [6, 'Wer zählt schon mit? Ach so – du.'], [8, 'Der Teller wird verdächtig leer …'],
  [10, 'Keksmonster-Abzeichen verdient!'], [15, 'Wir sagen’s keinem.'], [20, 'Respekt. Morgen gibt’s Salat.'], [30, 'Bitte einmal kurz die Bäckerei informieren.']];
function renderCookie() {
  $('#cookieN').textContent = S.cookies;
  let m = COOKIE_MSG[0][1];
  for (const [n, t] of COOKIE_MSG) if (S.cookies >= n) m = t;
  $('#cookieMsg').textContent = m;
}
$('#cookiePlus').addEventListener('click', e => {
  S.cookies++; save(); renderCookie(); refresh();
  const b = e.currentTarget; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
});
$('#cookieMinus').addEventListener('click', () => { if (S.cookies > 0) { S.cookies--; save(); renderCookie(); refresh(); } });

/* ---------- Sternenkarte & Urkunde ---------- */
function renderStars() {
  const sp = starSplit(), t = sp.total, [r, next] = rankOf(t);
  const pct = next ? Math.round((t - r.min) / (next.min - r.min) * 100) : 100;
  const have = BADGES.filter(b => S.badges[b.id]).length;
  const body = $('#starsBody');
  body.innerHTML = `
    <div class="rank"><div class="rank__stars">${ico('star')}${t}</div><div class="rank__name">${r.e} ${esc(r.n)}</div>
      <div class="rank__bar"><i></i></div>
      <div class="rank__next">${next ? `Noch ${next.min - t} Sterne bis „${esc(next.n)}“ ${next.e}` : 'Höchster Rang erreicht – Hut ab!'}</div></div>
    <div class="split"><div><b>${sp.lieder}</b><span>aus Liedern</span></div><div><b>${sp.spiele}</b><span>aus Spielen</span></div><div><b>${sp.bingo}</b><span>aus Bingo</span></div></div>
    <p class="h3">Abzeichen · ${have} von ${BADGES.length}</p>
    <div class="badges">${BADGES.map(b => `<div class="badge${S.badges[b.id] ? '' : ' locked'}"><div class="badge__i">${b.e}</div><b>${esc(b.n)}</b>${esc(b.d)}</div>`).join('')}</div>
    <p class="h3">Deine Urkunde</p>
    <div class="cert">
      <p class="cert__k">Urkunde</p><p class="cert__t">Weihnachtströterei</p>
      <input id="certName" type="text" maxlength="28" autocomplete="given-name" placeholder="Dein Name hier" value="${esc(S.name)}" aria-label="Dein Name für die Urkunde">
      <p class="cert__p">hat bei der Großen Weihnachtströterei <b>${t} von ${MAX_STARS} Sternen</b> ersungen und erspielt und trägt ab sofort den Ehrentitel <b>„${esc(r.n)}“</b>.</p>
      <p class="cert__d">2. Weihnachtsfeiertag 2026 · Familie Ebeling &amp; Freunde</p>
      <span class="cert__seal" aria-hidden="true">${r.e}</span>
    </div>
    <div class="row"><button class="btn" type="button" id="shareBtn">📣 Angeben &amp; teilen</button></div>
    <div class="row" style="margin-top:18px"><button class="btn btn--quiet" type="button" id="resetBtn">Alles zurücksetzen</button></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => { $('.rank__bar i', body).style.width = pct + '%'; }));
  $('#certName').addEventListener('input', e => { S.name = e.target.value.trim(); save(); });
  $('#shareBtn').addEventListener('click', async () => {
    const who = S.name ? `${S.name} hat` : 'Ich habe';
    const text = `${who} bei der Großen Weihnachtströterei ${t} ⭐ gesammelt und ist jetzt „${r.n}“ ${r.e}! Schaffst du mehr?`;
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) await navigator.share({ title: 'Die große Weihnachtströterei', text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); toast('📋', 'In die Zwischenablage kopiert'); }
    } catch (e) { /* abgebrochen */ }
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('Wirklich alle Sterne, Abzeichen und Spielstände auf diesem Handy löschen?')) return;
    const keep = S.set;
    S = JSON.parse(JSON.stringify(DEFAULTS)); S.set = keep; save();
    location.reload();
  });
}

/* ---------- Spielecke ---------- */
function renderBests() {
  $$('[data-best]').forEach(el => {
    const k = el.dataset.best, b = best(k);
    let t = '';
    if (k === 'bingo') t = b >= 2 ? '🏆 Volle Karte geschafft!' : b >= 1 ? '✓ Bingo geschafft' : (S.bingo && S.bingo.marks.some(Boolean) ? 'Karte läuft …' : '');
    else if (b) {
      const max = { quiz: '/10', emoji: '/10', luecke: '/8', alter: '/10', simon: ' Töne', catch: ' Punkte' }[k];
      t = `Rekord: ${b}${max} · ★ ${GAME_STARS[k](b)}`;
    }
    el.textContent = t;
  });
}
const GAMES = {};
$$('[data-game]').forEach(b => b.addEventListener('click', () => openGame(b.dataset.game)));
function openGame(id) {
  const g = GAMES[id], dlg = $('#game');
  $('#gameTitle').textContent = g.title;
  const body = $('#gameBody'); body.innerHTML = '';
  openDlg(dlg);
  cleanups.game = g.start(body) || null;
}

const PRAISE = ['Richtig!', 'Genau!', 'Bravo!', 'Treffer!', 'Klar doch!', 'Sehr gut!'];
const CONSOLE = ['Knapp daneben.', 'Leider nein.', 'Fast!', 'Nicht ganz.', 'Hmm, nein.'];
function verdict(p) {
  if (p >= .9) return ['🏆', 'Weltklasse! Ihr seid hiermit Chorleitung.'];
  if (p >= .7) return ['🎓', 'Stark – fast schon Musikwissenschaft.'];
  if (p >= .5) return ['🎶', 'Solide! Mit Heft wär’s noch besser.'];
  if (p >= .3) return ['🙂', 'Ausbaufähig – aber mit viel Gefühl.'];
  return ['🎄', 'Hauptsache, es war schön!'];
}

function rounds(body, { key, make, kicker, max }) {
  let R, i, score, marks;
  function begin() { R = make(); i = 0; score = 0; marks = []; render(); }
  function dots() { return `<div class="dots">${R.map((_, k) => `<i class="${marks[k] || ''}${k === i && !marks[k] ? ' cur' : ''}"></i>`).join('')}</div>`; }
  function render() {
    const r = R[i];
    body.innerHTML = `${dots()}<p class="q__k">${esc(kicker(r, i, R.length))}</p><p class="q__t ${r.cls || ''}">${r.prompt}</p>
      <div class="opts">${r.options.map((o, k) => `<button class="opt" type="button" data-k="${k}">${esc(o.label)}</button>`).join('')}</div>`;
    body.scrollTop = 0;
    $$('.opt', body).forEach(b => b.addEventListener('click', () => answer(+b.dataset.k)));
  }
  function answer(k) {
    if (marks[i]) return;
    const r = R[i], ok = r.options[k].correct;
    $$('.opt', body).forEach((b, j) => { b.disabled = true; b.classList.add(r.options[j].correct ? 'ok' : j === k ? 'no' : 'dim'); });
    marks[i] = ok ? 'ok' : 'no';
    if (ok) { score++; Sound.plink(784 + score * 60); } else { Sound.honk(); if (navigator.vibrate) navigator.vibrate(30); }
    $('.dots', body).outerHTML = dots();
    const x = document.createElement('div');
    x.className = 'q__x'; x.innerHTML = `<b>${ok ? pick(PRAISE) : pick(CONSOLE)}</b> ${r.explain || ''}`;
    body.appendChild(x);
    const n = document.createElement('button');
    n.type = 'button'; n.className = 'btn q__next'; n.textContent = i < R.length - 1 ? 'Weiter' : 'Zur Auswertung';
    n.addEventListener('click', () => { i++; if (i < R.length) render(); else finish(); });
    body.appendChild(n);
    n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function finish() {
    const prev = best(key), rec = score > prev;
    if (rec) { S.best[key] = score; save(); }
    const [emo, txt] = verdict(score / R.length);
    body.innerHTML = `<div class="result"><div class="result__emo">${emo}</div><div class="result__score">${score} / ${R.length}</div>
      <p class="result__txt">${txt}</p>
      <p class="result__stars">${rec && prev ? 'Neuer Rekord! ' : ''}Rekord: ${Math.max(prev, score)} · ★ ${GAME_STARS[key](Math.max(prev, score))} von ${GAME_STARS[key](max)} Sternen</p>
      <div class="row"><button class="btn" type="button" data-again>Nochmal spielen</button><button class="btn btn--ghost" type="button" data-close>Zurück zur Spielecke</button></div></div>`;
    $('[data-again]', body).addEventListener('click', begin);
    if (score / R.length >= .7) Confetti.burst();
    refresh();
  }
  begin();
}

GAMES.quiz = {
  title: 'Weihnachtslieder-Quiz',
  start: body => rounds(body, {
    key: 'quiz', max: 10, kicker: (r, i, n) => `Frage ${i + 1} von ${n}`,
    make: () => sample(DATA.quiz, 10).map(q => ({
      prompt: esc(q.q), explain: esc(q.x),
      options: shuffle(q.a.map((a, k) => ({ label: a, correct: k === 0 }))),
    })),
  }),
};

GAMES.emoji = {
  title: 'Emoji-Rätsel',
  start: body => rounds(body, {
    key: 'emoji', max: 10, kicker: (r, i, n) => `Rätsel ${i + 1} von ${n} · Welches Lied ist das?`,
    make: () => sample(SONGS, 10).map(s => ({
      prompt: esc(s.emoji), cls: 'q__t--emo', explain: `Nr. ${s.nr} im Programm${s.type === 'tune' ? ' – zum Zuhören & Mitsummen' : ''}.`,
      options: shuffle([{ label: s.title, correct: true }, ...sample(SONGS.filter(o => o.nr !== s.nr), 3).map(o => ({ label: o.title, correct: false }))]),
    })),
  }),
};

const LINES = [];
const NEXT = {};
SING.forEach(s => s.verses.forEach((v, vi) => v.forEach((t, li) => {
  LINES.push({ s, vi, li, t });
  if (li < v.length - 1) (NEXT[norm(t)] = NEXT[norm(t)] || new Set()).add(norm(v[li + 1]));
})));
GAMES.luecke = {
  title: 'Wie geht’s weiter?',
  start: body => rounds(body, {
    key: 'luecke', max: 8, kicker: r => `${r.song} · Strophe ${r.verse}`,
    make: () => sample(SING, 8).map(s => {
      const cands = LINES.filter(l => l.s === s && l.li < s.verses[l.vi].length - 1);
      const p = pick(cands), right = s.verses[p.vi][p.li + 1];
      const bad = NEXT[norm(p.t)];
      const pool = shuffle(LINES.filter(l => !bad.has(norm(l.t)) && norm(l.t) !== norm(p.t)));
      const same = pool.filter(l => l.s === s), other = pool.filter(l => l.s !== s);
      const chosen = [], seen = new Set([norm(right)]);
      for (const l of [...same.slice(0, 2), ...other, ...same]) {
        if (chosen.length >= 3) break;
        if (!seen.has(norm(l.t))) { seen.add(norm(l.t)); chosen.push(l.t); }
      }
      return {
        song: s.title, verse: p.vi + 1, prompt: esc(p.t), cls: 'q__t--line', explain: `„${esc(p.t)} / ${esc(right)}“`,
        options: shuffle([{ label: right, correct: true }, ...chosen.map(t => ({ label: t, correct: false }))]),
      };
    }),
  }),
};

GAMES.alter = {
  title: 'Älter oder jünger?',
  start: body => rounds(body, {
    key: 'alter', max: 10, kicker: (r, i, n) => `Runde ${i + 1} von ${n}`,
    make: () => {
      const dated = SONGS.filter(s => s.year), out = [], used = new Set();
      while (out.length < 10) {
        const [a, b] = sample(dated, 2);
        const id = [a.nr, b.nr].sort().join('-');
        if (a.year === b.year || used.has(id)) continue;
        used.add(id);
        const old = a.year < b.year ? a : b;
        out.push({
          prompt: 'Welches Stück ist älter?',
          explain: `${esc(a.title)}: <b>${a.year}</b> · ${esc(b.title)}: <b>${b.year}</b> – ${Math.abs(a.year - b.year)} Jahre Unterschied.`,
          options: [{ label: a.title, correct: a === old }, { label: b.title, correct: b === old }],
        });
      }
      return out;
    },
  }),
};

/* Bingo */
const LINES_4 = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15], [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [0, 5, 10, 15], [3, 6, 9, 12]];
GAMES.bingo = {
  title: 'Tröterei-Bingo',
  start(body) {
    const fresh = () => { S.bingo = { cells: sample(DATA.bingo, 16), marks: Array(16).fill(false), line: false, full: false }; save(); };
    if (!S.bingo || !S.bingo.cells || S.bingo.cells.length !== 16) fresh();
    function render() {
      const B = S.bingo;
      const wins = new Set(LINES_4.filter(l => l.every(i => B.marks[i])).flat());
      body.innerHTML = `<p class="bingo__intro">Tippt an, was ihr während des Konzerts beobachtet. Vier in einer Reihe, Spalte oder Diagonale = <b>Bingo!</b></p>
        <div class="bingo">${B.cells.map((c, i) => `<button type="button" class="${B.marks[i] ? 'on' : ''}${wins.has(i) ? ' win' : ''}" data-i="${i}" aria-pressed="${B.marks[i]}">${esc(c)}</button>`).join('')}</div>
        <p class="bingo__state">${B.full ? '🏆 Volle Karte!' : B.line ? '🎯 Bingo! Jetzt die ganze Karte?' : `${B.marks.filter(Boolean).length} von 16 entdeckt`}</p>
        <div class="row" style="margin-top:8px"><button class="btn btn--ghost" type="button" data-new>Neue Karte</button></div>`;
      $$('.bingo button', body).forEach(b => b.addEventListener('click', () => toggle(+b.dataset.i)));
      $('[data-new]', body).addEventListener('click', () => {
        if (S.bingo.marks.some(Boolean) && !confirm('Neue Karte ziehen? Die Markierungen dieser Karte gehen verloren.')) return;
        fresh(); render(); refresh();
      });
    }
    function toggle(i) {
      const B = S.bingo;
      B.marks[i] = !B.marks[i];
      const line = LINES_4.some(l => l.every(k => B.marks[k])), full = B.marks.every(Boolean);
      const newLine = line && !B.line, newFull = full && !B.full;
      B.line = line; B.full = full;
      // Bingo läuft während des Konzerts: bewusst ohne Töne.
      if (newLine || newFull) {
        S.best.bingo = Math.max(best('bingo'), full ? 2 : 1);
        Confetti.burst(innerWidth / 2, innerHeight * .4, 160);
        if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
      }
      save(); render();
      if (newLine || newFull) {
        const st = $('.bingo__state', body);
        st.innerHTML = `<span class="bingo__banner" style="display:block">${newFull ? 'Volle Karte!' : 'BINGO!'}</span>`;
      }
      refresh();
    }
    render();
  },
};

/* Tröten-Echo (Merkspiel) */
GAMES.simon = {
  title: 'Tröten-Echo',
  start(body) {
    const PADS = [
      { n: 'Trompete', e: '🎺', play: () => Sound.brass(392, .34, 0, .2, 7) },
      { n: 'Glocke', e: '🔔', play: () => Sound.bell(659.25, .9, 0, .22) },
      { n: 'Horn', e: '📯', play: () => Sound.brass(261.63, .38, 0, .24, 4.5) },
      { n: 'Pauke', e: '🥁', play: () => Sound.drum(98) },
    ];
    body.innerHTML = `<p class="simon__info" id="sInfo">Hört gut zu – und spielt nach!</p><p class="simon__lvl" id="sLvl"></p>
      <div class="simon wait" id="sBoard">${PADS.map((p, i) => `<button class="ball" type="button" data-i="${i}" aria-label="${p.n}"><span>${p.e}</span>${p.n}</button>`).join('')}</div>
      <div class="row" style="margin-top:28px" id="sCtl"><button class="btn" type="button" id="sStart">Los geht’s</button></div>`;
    const board = $('#sBoard', body), balls = $$('.ball', body), info = t => { $('#sInfo', body).textContent = t; };
    const lvl = () => { $('#sLvl', body).textContent = `Länge: ${seq.length} · Rekord: ${best('simon')} Töne`; };
    let seq = [], pos = 0, timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const lit = (i, ms) => { balls[i].classList.add('lit'); PADS[i].play(); later(() => balls[i].classList.remove('lit'), ms); };
    lvl();
    function next() {
      seq.push(Math.floor(Math.random() * 4)); pos = 0;
      board.classList.add('wait'); info('Hört zu …'); lvl();
      const sp = Math.max(260, 600 - seq.length * 24);
      seq.forEach((v, k) => later(() => lit(v, sp * .7), 450 + k * sp));
      later(() => { board.classList.remove('wait'); info('Ihr seid dran!'); }, 450 + seq.length * sp - sp * .2);
    }
    function fail() {
      board.classList.add('wait', 'fail'); Sound.honk(); if (navigator.vibrate) navigator.vibrate(60);
      const n = seq.length - 1;
      info(n ? `Schiefer Ton! ${n} ${n === 1 ? 'Ton' : 'Töne'} geschafft.` : 'Schiefer Ton! Gleich nochmal?');
      $('#sCtl', body).innerHTML = `<button class="btn" type="button" id="sStart">Nochmal</button><button class="btn btn--ghost" type="button" data-close>Zurück</button>`;
      $('#sStart', body).addEventListener('click', go);
      if (n >= 8) Confetti.burst();
      refresh();
    }
    balls.forEach((b, i) => b.addEventListener('click', () => {
      if (board.classList.contains('wait')) return;
      lit(i, 220);
      if (i !== seq[pos]) return fail();
      pos++;
      if (pos === seq.length) {
        board.classList.add('wait');
        if (seq.length > best('simon')) { S.best.simon = seq.length; save(); refresh(); }
        info(pick(['Sauber!', 'Schön getrötet!', 'Bravo!', 'Weiter so!', 'Perfekt im Takt!']));
        later(next, 900);
      }
    }));
    function go() {
      timers.forEach(clearTimeout); timers = []; seq = [];
      board.classList.remove('fail');
      $('#sCtl', body).innerHTML = '';
      next();
    }
    $('#sStart', body).addEventListener('click', go);
    return () => timers.forEach(clearTimeout);
  },
};

/* Notenfänger (Fangspiel) */
GAMES.catch = {
  title: 'Notenfänger',
  start(body) {
    const DUR = 40;
    body.innerHTML = `<div class="catch" id="cBox"><canvas></canvas>
        <div class="catch__hud"><span>♪ <b id="cScore">0</b></span><span id="cTime">${DUR} s</span></div>
        <div class="catch__time" id="cBar" style="width:100%"></div><div class="catch__over" id="cOver"></div></div>
      <p class="catch__note">Finger übers Spielfeld ziehen – am Computer gehen auch die Pfeiltasten.</p>`;
    const box = $('#cBox', body), cv = $('canvas', box), ctx = cv.getContext('2d'), over = $('#cOver', box);
    let w = 0, h = 0, dpr = 1, px = 0, tx = 0, items = [], pops = [], score = 0, t = 0, acc = 0, raf = 0, last = 0, running = false, shake = 0, trees = [];
    function size() {
      const r = box.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr;
      if (!px) px = tx = w / 2;
      trees = Array.from({ length: Math.ceil(w / 34) + 1 }, (_, i) => ({ x: i * 34 + Math.random() * 14, s: 22 + Math.random() * 26 }));
    }
    const ro = 'ResizeObserver' in window ? new ResizeObserver(size) : null;
    if (ro) ro.observe(box);
    size();
    const PW = () => Math.max(74, Math.min(124, w * .27));
    const rimY = () => h - 52;
    const setX = e => { const r = box.getBoundingClientRect(); tx = Math.max(0, Math.min(w, e.clientX - r.left)); };
    box.addEventListener('pointerdown', setX);
    box.addEventListener('pointermove', setX);
    const onKey = e => {
      if (e.key === 'ArrowLeft') { tx = Math.max(0, tx - w * .14); e.preventDefault(); }
      if (e.key === 'ArrowRight') { tx = Math.min(w, tx + w * .14); e.preventDefault(); }
    };
    addEventListener('keydown', onKey);
    const dark = () => document.body.classList.contains('dark');

    function spawn() {
      const p = t / DUR, r = Math.random();
      const kind = r < .09 ? 'star' : r < .09 + .2 + p * .14 ? 'bad' : 'note';
      items.push({ kind, x: 22 + Math.random() * (w - 44), y: -24, vy: (120 + Math.random() * 80) * (1 + p * 1.05), s: 15 + Math.random() * 5, a: Math.random() * 6, dbl: Math.random() < .4 });
    }
    function drawNote(x, y, s, col, dbl, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = ctx.strokeStyle = col; ctx.lineWidth = s * .17; ctx.lineCap = 'round';
      if (!dbl) {
        ctx.beginPath(); ctx.ellipse(-s * .1, s * .55, s * .42, s * .3, -.45, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * .27, s * .45); ctx.lineTo(s * .27, -s * .9); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * .27, -s * .9); ctx.quadraticCurveTo(s * .95, -s * .5, s * .72, s * .02); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(-s * .55, s * .6, s * .36, s * .26, -.45, 0, 6.3); ctx.ellipse(s * .45, s * .42, s * .36, s * .26, -.45, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-s * .24, s * .52); ctx.lineTo(-s * .24, -s * .7); ctx.moveTo(s * .76, s * .34); ctx.lineTo(s * .76, -s * .88); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s * .24 - ctx.lineWidth / 2, -s * .7); ctx.lineTo(s * .76 + ctx.lineWidth / 2, -s * .88); ctx.lineTo(s * .76 + ctx.lineWidth / 2, -s * .6); ctx.lineTo(-s * .24 - ctx.lineWidth / 2, -s * .42); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    function drawBell(x, y, W) {
      const r = W / 2;
      ctx.save();
      const g = ctx.createLinearGradient(x - r, 0, x + r, 0);
      g.addColorStop(0, '#8a6519'); g.addColorStop(.45, '#f6dc8c'); g.addColorStop(.6, '#e2b956'); g.addColorStop(1, '#7d5a14');
      ctx.fillStyle = '#9b7420'; ctx.fillRect(x - r * .11, y + r * .5, r * .22, h - y);
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(x - r, y); ctx.bezierCurveTo(x - r * .55, y + r * .1, x - r * .2, y + r * .3, x - r * .14, y + r * .55);
      ctx.lineTo(x + r * .14, y + r * .55); ctx.bezierCurveTo(x + r * .2, y + r * .3, x + r * .55, y + r * .1, x + r, y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y, r, r * .2, 0, 0, 6.3); ctx.fillStyle = '#4a300a'; ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#efcb6a'; ctx.stroke();
      ctx.restore();
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const D = dark(), red = D ? '#ec7a7f' : '#a3202a';
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - .5) * 10, 0);
      ctx.fillStyle = D ? 'rgba(236,122,127,.13)' : 'rgba(163,32,42,.09)';
      for (const tr of trees) { ctx.beginPath(); ctx.moveTo(tr.x, h - tr.s * 2.1); ctx.lineTo(tr.x + tr.s * .7, h); ctx.lineTo(tr.x - tr.s * .7, h); ctx.closePath(); ctx.fill(); }
      for (const it of items) {
        if (it.kind === 'star') { ctx.fillStyle = '#e2a72e'; ctx.save(); ctx.shadowColor = 'rgba(240,180,41,.8)'; ctx.shadowBlur = 12; ctx.translate(it.x, it.y); ctx.rotate(it.a * .6); starPath(ctx, it.s * .95); ctx.restore(); }
        else if (it.kind === 'bad') drawNote(it.x, it.y, it.s, D ? '#9a8f8c' : '#4b3f3c', it.dbl, Math.sin(it.a) * .65);
        else drawNote(it.x, it.y, it.s, red, it.dbl, Math.sin(it.a) * .12);
      }
      drawBell(px, rimY(), PW());
      ctx.textAlign = 'center'; ctx.font = '800 20px Nunito, sans-serif';
      for (const p of pops) { ctx.globalAlpha = 1 - p.t / .8; ctx.fillStyle = p.bad ? '#4b3f3c' : red; ctx.fillText(p.txt, p.x, p.y - p.t * 50); }
      ctx.restore();
    }
    function hit(it) {
      const d = it.kind === 'star' ? 3 : it.kind === 'bad' ? -3 : 1;
      score = Math.max(0, score + d);
      pops.push({ x: it.x, y: rimY() - 22, txt: (d > 0 ? '+' : '−') + Math.abs(d), t: 0, bad: d < 0 });
      if (d < 0) { shake = .3; Sound.honk(); if (navigator.vibrate) navigator.vibrate(40); }
      else Sound.plink(d === 3 ? 1318.5 : 660 + Math.min(score, 40) * 14, .08);
      $('#cScore', body).textContent = score;
    }
    function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (running) {
        t += dt; acc += dt * (1.25 + (t / DUR) * 1.9);
        while (acc > 1) { acc--; spawn(); }
        $('#cBar', body).style.width = Math.max(0, 100 - t / DUR * 100) + '%';
        $('#cTime', body).textContent = Math.max(0, Math.ceil(DUR - t)) + ' s';
        if (t >= DUR) end();
      }
      if (shake > 0) shake -= dt;
      px += (tx - px) * Math.min(1, dt * 16);
      const W = PW(), ry = rimY();
      for (const it of items) {
        it.y += it.vy * dt; it.a += dt * (it.kind === 'bad' ? 5 : 1.6);
        if (running && !it.done && it.y > ry - 10 && it.y < ry + 16 && Math.abs(it.x - px) < W / 2 - 2) { it.done = true; hit(it); }
      }
      items = items.filter(it => !it.done && it.y < h + 30);
      pops = pops.filter(p => (p.t += dt) < .8);
      draw();
      raf = requestAnimationFrame(loop);
    }
    function intro() {
      over.hidden = false;
      over.innerHTML = `<h3>Notenfänger</h3><p style="font-size:15px;line-height:1.4">Fangt mit der Tuba so viele Noten wie möglich – ${DUR} Sekunden lang.</p>
        <div class="catch__legend"><span><b style="color:var(--red)">♪</b> Note +1</span><span><b style="color:#e2a72e">★</b> Stern +3</span><span><b style="color:#6b5f5c">♪</b> schiefer Ton −3</span></div>
        <button class="btn" type="button" id="cGo">Anpfiff!</button>`;
      $('#cGo', body).addEventListener('click', go);
    }
    function go() {
      over.hidden = true; items = []; pops = []; score = 0; t = 0; acc = 0; running = true;
      $('#cScore', body).textContent = 0;
      Sound.HORN.trompete();
    }
    function end() {
      running = false;
      const prev = best('catch'), rec = score > prev;
      if (rec) { S.best.catch = score; save(); }
      const [emo] = verdict(Math.min(1, score / 50));
      over.hidden = false;
      over.innerHTML = `<div class="result__emo">${emo}</div><h3>${score} Punkte</h3>
        <p class="result__stars" style="margin:0">${rec && prev ? 'Neuer Rekord! ' : ''}Rekord: ${Math.max(prev, score)} · ★ ${GAME_STARS.catch(Math.max(prev, score))} von 5 Sternen</p>
        <div class="row"><button class="btn" type="button" id="cGo">Nochmal</button><button class="btn btn--ghost" type="button" data-close>Zurück</button></div>`;
      $('#cGo', body).addEventListener('click', go);
      if (score >= 30) Confetti.burst();
      refresh();
    }
    intro();
    last = performance.now(); raf = requestAnimationFrame(loop);
    const vis = () => {
      if (!document.hidden || !running) return;
      running = false; over.hidden = false;
      over.innerHTML = `<h3>Pause</h3><button class="btn" type="button" id="cGo">Weiter</button>`;
      $('#cGo', body).addEventListener('click', () => { over.hidden = true; running = true; });
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      cancelAnimationFrame(raf); removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', vis);
      if (ro) ro.disconnect();
    };
  },
};

/* ---------- Los geht's ---------- */
applySettings();
renderCookie();
updateWhen();
setInterval(updateWhen, 60000);
refresh(true);
})();
