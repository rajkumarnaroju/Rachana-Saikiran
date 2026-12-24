'use strict';
/* ===== Details you may need to change ===== */
const VENUE = { lat: 18.1355979, lng: 79.2144771, place: 'ChIJhUIHhBDIzDsRNf_kIdYQ1ns', full: 'Laxmi Gardens, Nagaram Road, Husnabad, Dist. Siddipet' };
// Times are UTC. India is 5 h 30 min ahead, so 21:46 UTC on the 27th is 3:16 am on Monday the 28th.
// End times are placeholders.
const EVENTS = [
  { name: 'Haldi', when: 'Saturday, 11:00 am', where: 'Our Home Sweet Home', s: '20261226T053000Z', e: '20261226T083000Z' },
  { name: 'Sumuhurtham', when: '3:16 am, in the night between Sunday 27 and Monday 28', where: VENUE.full, s: '20261227T214600Z', e: '20261228T014600Z' },
  { name: 'Lunch', when: 'Monday, 12:30 pm', where: VENUE.full, s: '20261228T070000Z', e: '20261228T093000Z' }
];
const LEAVES = [[6.57,72.42],[6.94,62.88],[8.06,53.64],[9.91,44.7],[12.5,36.21],[15.65,28.64],[19.44,21.97],[23.7,16.21],[28.43,11.67],[33.43,8.33],[38.61,6.21],[43.98,5.61],[49.35,6.21],[54.54,8.33],[59.54,11.67],[64.26,16.21],[68.52,21.97],[72.31,28.64],[75.46,36.21],[78.06,44.7],[79.91,53.64],[81.02,62.88],[81.39,72.42]]; // where each toranam leaf hangs, in % of the garland
const MUHURTHAM = Date.UTC(2026, 11, 27, 21, 46);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ramp = (v, a, b) => clamp((v - a) / (b - a)), rnd = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(2, devicePixelRatio || 1);

/* ===== Sound ===== */
const Snd = (() => {
  const local = location.protocol === 'file:', names = ['bell', 'door', 'chime', 'ping1', 'ping2', 'ping3', 'rice', 'tick', 'night', 'melam', 'thavil'];
  let ctx, out, filt, mGain, nGain, buf = {}, on = true, started = false, music, last = {};
  const raw = {};
  if (!local) names.forEach(n => raw[n] = fetch(`${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null));
  const LEVEL = .5;
  function start(quick) {
    if (started) return; started = true;
    music = new Audio('music.mp3'); music.loop = true; music.setAttribute('playsinline', '');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (local || !AC) { music.volume = .7; if (on) music.play().catch(() => {}); return; }
    ctx = new AC(); out = ctx.createGain(); out.gain.value = on ? 1 : 0; out.connect(ctx.destination);
    filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 18000;
    mGain = ctx.createGain(); mGain.gain.value = 0; nGain = ctx.createGain(); nGain.gain.value = 0;
    ctx.createMediaElementSource(music).connect(filt); filt.connect(mGain); mGain.connect(out); nGain.connect(out);
    ctx.resume(); if (on) music.play().catch(() => {});
    names.forEach(n => raw[n].then(b => b && ctx.decodeAudioData(b, d => {
      buf[n] = d;
      if (n === 'night') { const s = ctx.createBufferSource(); s.buffer = d; s.loop = true; s.loopStart = .06; s.loopEnd = 8; s.connect(nGain); s.start(); }
      if (n === 'bell' && pend) { pend = 0; play('bell', .9); }
    }, () => {})));
    fade(LEVEL, 3, quick ? .4 : 3.6); if (!quick) setTimeout(() => { try { music.currentTime = 0; } catch (e) {} }, 3500); // nadaswaram enters after the bell and the drum roll
  }
  let pend = 0;
  const to = (p, v, t) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, t); };
  function fade(v, t = 1, delay = 0) { if (ctx) { mGain.gain.cancelScheduledValues(ctx.currentTime); mGain.gain.setTargetAtTime(v, ctx.currentTime + delay, t / 3); } }
  function play(n, g = 1, gap = 0) {
    const now = performance.now(); if (!on || !started || now - (last[n] || -1e9) < gap) return; last[n] = now;
    if (local) { const a = new Audio(`${n}.mp3`); a.volume = clamp(g); a.play().catch(() => {}); return; }
    if (!buf[n]) { if (n === 'bell') pend = 1; return; }
    const s = ctx.createBufferSource(), k = ctx.createGain(); s.buffer = buf[n]; k.gain.value = g; s.connect(k); k.connect(out); s.start();
  }
  // 0 = day, 1 = deep night: the music sinks behind the crickets
  let mood = -1;
  function night(v) { if (!ctx || Math.abs(v - mood) < .02) return; mood = v; to(filt.frequency, 18000 * Math.pow(.045, v), .3); to(mGain.gain, mix(LEVEL, .24, v), .4); to(nGain.gain, v * .5, .4); }
  function toggle() { on = !on; $('#sound').setAttribute('aria-pressed', on); if (!started) { if (on) start(); return on; } if (ctx) { ctx.resume(); to(out.gain, on ? 1 : 0, .06); } on ? music.play().catch(() => {}) : music.pause(); return on; }
  document.addEventListener('visibilitychange', () => { if (!started) return; if (document.hidden) { music.pause(); ctx && ctx.suspend(); } else if (on) { ctx && ctx.resume(); music.play().catch(() => {}); } });
  return { start, play, night, fade, toggle, get state() { return { started, on, ctx: ctx && ctx.state, bufs: Object.keys(buf).length, playing: music && !music.paused }; } };
})();
$('#sound').onclick = Snd.toggle;

/* ===== Akshintalu and petals: a light handful, in the paper's own colours ===== */
const Fx = (() => {
  const c = $('#fx'), g = c.getContext('2d'); let W, H, P = [], run = 0, t0;
  const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * DPR; c.height = H * DPR; }; size(); addEventListener('resize', size);
  const RICE = ['#d9b45e', '#e6cf95', '#cfa445'], PET = ['#d8a59c', '#e6c3ba', '#f4ecdc'];
  function loop(t) {
    const d = Math.min(.04, (t - t0) / 1000 || .016); t0 = t; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); P = P.filter(p => p.y < H + 30 && p.y > -H * 1.5);
    for (const p of P) {
      if ((p.wait -= d) > 0) continue; p.vy = Math.min(p.max, p.vy + (p.rice ? 700 : 110) * d); p.a += p.va * d; p.x += (p.vx + (p.rice ? 0 : Math.sin(p.a + p.k) * 26)) * d; p.y += p.vy * d;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.beginPath(); if (p.rice) g.ellipse(0, 0, 1.500, 4.600, 0, 0, 7); else { g.scale(1, .4 + .6 * Math.abs(Math.cos(p.a * .9 + p.k))); g.moveTo(0, 9); g.bezierCurveTo(-10, 4, -8, -8, 0, -9); g.bezierCurveTo(8, -8, 10, 4, 0, 9); } g.fill(); g.restore();
    }
    P.length ? requestAnimationFrame(loop) : (run = 0, g.clearRect(0, 0, W, H));
  }
  function add(rice, pet, over) { if (calm) return; for (let i = 0; i < rice + pet; i++) { const r = i < rice; P.push({ rice: r, c: (r ? RICE : PET)[i % 3], x: rnd(0, W), y: rnd(-160, -12), vx: rnd(-22, 22), vy: rnd(60, 180), max: r ? 620 : rnd(70, 130), a: rnd(0, 6), va: rnd(-3, 3), k: rnd(0, 6), wait: rnd(0, over) }); } if (!run && P.length) { run = 1; t0 = performance.now(); requestAnimationFrame(loop); } }
  return { add, scroll: d => { for (const p of P) if (!(p.wait > 0)) p.y -= d; } };
})();
$$('[data-rice]').forEach(b => b.onclick = () => { Snd.play('rice', 1, 250); setTimeout(() => Snd.play('chime', .35, 900), 260); Fx.add(110, 8, .7); if (navigator.vibrate) navigator.vibrate(12); });

/* ===== Guest name: add ?to=Ramesh%20garu to the link ===== */
const guest = (new URLSearchParams(location.search).get('to') || '').trim().slice(0, 60);
if (guest) { const g = $('#guest'); g.textContent = 'For ' + guest; g.hidden = false; }

/* ===== The doors ===== */
const root = document.documentElement; history.scrollRestoration = 'manual';
const rest = $$('main > section:not(#door)'); rest.forEach(s => s.inert = true);
let opened = false;
function unlock() { root.classList.remove('locked'); rest.forEach(s => s.inert = false); layout(); }
function open(fast) {
  if (opened) return; opened = true; Snd.start(fast || calm); Snd.play('bell', .7); $('#within').classList.add('seen'); $('#skip').remove();
  if (fast || calm) { $('#open').remove(); $('.leaves').remove(); unlock(); if (fast) $('#venue').scrollIntoView(); return; }
  gsap.timeline({ onComplete: unlock })
    .to('.tag', { rotation: 3, duration: .22, ease: 'sine.out' }).to('.tag', { y: 70, rotation: -5, opacity: 0, duration: .6, ease: 'power2.in', onComplete: () => $('#open').remove() })
    .add(() => Snd.play('door', .7), .5).add(() => Snd.play('thavil', .8), .75)
    .to('.toran i', { keyframes: { rotation: [0, 11, -7, 4, -2, 0] }, duration: 4.200, ease: 'sine.inOut', stagger: { each: .035, from: 'center' } }, 1.150)
    .to('.dl.l', { rotationY: 97, duration: 3.600, ease: 'power3.inOut' }, .6).to('.dl.r', { rotationY: -97, duration: 3.600, ease: 'power3.inOut' }, .72)
    .fromTo('#within', { scale: .93 }, { scale: 1, duration: 4, ease: 'power2.out' }, .9).add(() => Fx.add(0, 9, 5), 2.200)
    .to('.dl i', { opacity: .7, duration: 3.200 }, .7)
    .fromTo('.kal', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 1.200 }, 1.900).fromTo('#within .invo,#within .te,#within .when', { opacity: 0 }, { opacity: 1, duration: 1.200, stagger: .25 }, 2.200);
}
$('#open').onclick = () => open(); $('#skip').onclick = () => open(true);

/* ===== Countdown ===== */
function count() {
  const s = Math.floor((MUHURTHAM - Date.now()) / 1000), el = $('#count'); if (s < -4 * 3600) { el.textContent = 'Married on 28 December 2026'; return; } if (s <= 0) { el.textContent = 'The muhurtham is now'; return; }
  const u = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, d = s / 86400 | 0, h = s % 86400 / 3600 | 0, m = s % 3600 / 60 | 0; el.textContent = (d ? u(d, 'day') + ', ' : '') + (d ? u(h, 'hour') : u(h, 'hour') + ', ' + u(m, 'minute')) + ' to the muhurtham';
}
count(); setInterval(count, 15000);

/* ===== Toranam: every leaf hangs on its own ===== */
$('.toran').insertAdjacentHTML('beforeend', LEAVES.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;background:none"><b style="background:url(mango.webp) ${(i / 22 * 100).toFixed(3)}% 0/2300% 100%;animation-duration:${(3.300 + (i * 7 % 5) * .42).toFixed(2)}s;animation-delay:-${(i * 1.370 % 5).toFixed(2)}s"></b></i>`).join(''));

/* ===== The curtain (adduthera): a cloth simulation played as one continuous fall =====
   Frames are decoded just ahead of time and blended, so it moves at the full rate of the screen. */
const Cloth = (() => {
  const c = $('#cloth'), g = c.getContext('2d'), N = 62, SEC = 2.700, Q = 4, M = Math.ceil(N / Q), blob = [], bmp = new Map(); // Q frames sit side by side in each picture
  const has = i => bmp.get(i / Q | 0); let W = 0, H = 0, t = 0, goal = 0, drawn = -1, asked = false;
  const url = i => `cloth-${String(i).padStart(2, '0')}.webp`;
  async function decode(i) {
    if (i < 0 || i >= M || bmp.has(i)) return; bmp.set(i, null);
    try { let im; if (blob[i] && window.createImageBitmap) im = await createImageBitmap(await blob[i]); else { im = new Image(); im.src = url(i); await im.decode(); } bmp.set(i, im); drawn = -1; } catch (e) { bmp.delete(i); }
  }
  function all() { if (asked) return; asked = true; if (location.protocol !== 'file:') for (let i = 0; i < M; i++) blob[i] = fetch(url(i)).then(r => r.blob()).catch(() => null); for (let i = 0; i < 3; i++) decode(i); }
  decode(0);
  function keep(f, dir) { const i = f / Q | 0; for (const [k, v] of bmp) if (k && v && (k < i - 2 || k > i + 3)) { if (v.close) v.close(); bmp.delete(k); } for (let k = 0; k < 3; k++) decode(i + (dir < 0 ? -k : k)); }
  const drop = f => 1.269 * (f / 68) ** 2; // how far the held edge has come down at frame f, in frame heights
  function paint(i, a, F) { // slide each frame to where the cloth is right now, so two blended frames line up exactly
    const im = has(i); if (!im || a <= 0) return; const iw = im.width / Q, sx = i % Q * iw, k = Math.max(c.width / iw, c.height / im.height), w = iw * k, h = im.height * k, x = (c.width - w) / 2, y = (drop(F) - drop(i)) * h;
    g.globalAlpha = a; g.drawImage(im, sx, 0, iw, im.height, x, y, w, h); if (y < 0) g.drawImage(im, sx, im.height - 2, iw, 1, x, y + h, w, 2 - y);
  }
  function step(dt, target) {
    const w = c.clientWidth, h = c.clientHeight; if (w !== W || h !== H) { W = w; H = h; c.width = w * DPR; c.height = h * DPR; g.imageSmoothingQuality = 'high'; drawn = -1; }
    goal = target; const dir = Math.sign(goal - t), f = t * N, i = Math.floor(f);
    if (dir) { keep(Math.min(N - 1, i), dir); if (calm) t = goal; else { const nx = clamp(t + dir * dt / SEC), need = Math.min(N - 1, Math.floor(nx * N) + (dir > 0 ? 1 : 0)); if (has(need) || nx * N >= N - 1) t = nx; } }
    const F = t * N, a = Math.floor(F), m = F - a; if (F === drawn) return t; drawn = F; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; if (a < N) paint(a, 1 - m, F); if (a + 1 < N) paint(a + 1, m, F); else if (a < N) paint(a, m, F); g.globalCompositeOperation = 'source-over'; return t;
  }
  return { step, all, fall: () => drop(t * N), get t() { return t; } };
})();

/* ===== Album ===== */
const PHOTOS = [['1', 1000, 1500, 'The couple smiling with a bouquet of roses and chocolates'], ['4', 1400, 934, 'Looking down at their rings together'], ['2', 1000, 1500, 'Holding their engagement rings towards the camera'], ['5', 1000, 1500, 'Portrait under jasmine garlands, in black and white'], ['6', 1400, 934, 'Leaning together in front of a painted Radha Krishna'], ['3', 1000, 1499, 'Their hands together, with mehndi and bangles']];
const row = $('#row'), box = $('#box');
row.innerHTML = PHOTOS.map(p => `<button type="button" data-n="${p[0]}" aria-label="Enlarge photo: ${p[3]}"><img src="photo-${p[0]}.jpg" width="${p[1]}" height="${p[2]}" alt="${p[3]}" loading="lazy" draggable="false"></button>`).join('');
row.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = $('img', box); i.src = `photo-${b.dataset.n}.jpg`; i.alt = $('img', b).alt; box.showModal(); };
box.onclick = e => { if (e.target.tagName !== 'IMG') box.close(); };
const step = () => row.children[1].offsetLeft - row.children[0].offsetLeft, at = () => clamp(Math.round(row.scrollLeft / step()), 0, PHOTOS.length - 1), slide = d => row.scrollTo({ left: ((at() + d + PHOTOS.length) % PHOTOS.length) * step(), behavior: calm ? 'auto' : 'smooth' });
const tilt = () => { if (calm) return; const m = row.scrollLeft + row.clientWidth / 2; for (const b of row.children) { const o = clamp((b.offsetLeft - row.offsetLeft + b.offsetWidth / 2 - m) / row.clientWidth, -1.200, 1.200); b.style.transform = `translate3d(0,${(Math.abs(o) * 14).toFixed(1)}px,0) rotate(${(o * 3.200).toFixed(2)}deg) scale(${(1 - Math.abs(o) * .07).toFixed(4)})`; } }; tilt(); addEventListener('load', tilt);
row.addEventListener('scroll', () => { tilt(); $('#num').textContent = `${at() + 1} of ${PHOTOS.length}`; }, { passive: true });
$('#prev').onclick = () => slide(-1); $('#next').onclick = () => slide(1); row.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); slide(e.key === 'ArrowRight' ? 1 : -1); } };

/* ===== Venue: an ink map with the pin sounding out ===== */
const km = (a, b) => { const r = Math.PI / 180, dy = (b.lat - a.lat) * r, dx = (b.lng - a.lng) * r, h = Math.sin(dy / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dx / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const rad = d => 172 * Math.log(1 + d / 6) / Math.log(1 + 130 / 6);
const spot = p => { const d = km(VENUE, p), r = Math.min(184, rad(d)), a = Math.atan2((p.lng - VENUE.lng) * Math.cos(VENUE.lat * Math.PI / 180), p.lat - VENUE.lat); return { d, x: 200 + r * Math.sin(a), y: 200 - r * Math.cos(a) }; };
const TOWNS = [['Karimnagar', 18.4386, 79.1288], ['Siddipet', 18.1018, 78.8520], ['Hanamkonda', 18.0072, 79.5584], ['Jangaon', 17.7266, 79.1524], ['Hyderabad', 17.3850, 78.4867]];
const map = $('#map');
map.innerHTML = [10, 40, 113].map(d => `<circle cx="200" cy="200" r="${rad(d)}" fill="none" stroke="#1f4a3b" stroke-opacity=".45" stroke-width=".9"/>`).join('') + [...Array(72)].map((_, i) => { const a = i * Math.PI / 36, r = rad(113), l = i % 18 ? (i % 6 ? 4 : 8) : 13; return `<path d="M${200 + r * Math.sin(a)} ${200 - r * Math.cos(a)}L${200 + (r + l) * Math.sin(a)} ${200 - (r + l) * Math.cos(a)}" stroke="#1f4a3b" stroke-width=".9"/>`; }).join('') + `<text x="200" y="10" text-anchor="middle">N</text>` +
  TOWNS.map(([n, lat, lng]) => { const s = spot({ lat, lng }), al = s.x > 290 ? 'end' : s.x < 120 ? 'start' : 'middle', dx = s.x > 290 ? 12 : s.x < 120 ? -30 : 0, y = s.y + (s.y < 200 ? -28 : 21); return `<path class="way" pathLength="1" d="M${s.x} ${s.y}L200 200" stroke="#7d5f2c" stroke-dasharray="1 1" stroke-width="1.200"/><circle cx="${s.x}" cy="${s.y}" r="4" fill="#1f4a3b"/><text x="${s.x + dx}" y="${y}" text-anchor="${al}">${n}</text><text x="${s.x + dx}" y="${y + 17}" text-anchor="${al}">${Math.round(s.d)} km</text>`; }).join('') +
  `<g id="you"></g><ellipse cx="200" cy="202" rx="9" ry="3" fill="#2b3a33" opacity=".3"/><g id="pin"><path d="M200 202C186 182 179 171 179 159a21 21 0 0142 0c0 12-7 23-21 43z" fill="#6f2a26"/><circle cx="200" cy="159" r="7.500" fill="#f3ead8"/></g>`;
function ping(n = 3, g = .7) { $$('.ring').slice(0, n).forEach((r, i) => { gsap.fromTo(r, { scale: .03, opacity: .8 }, { scale: 1, opacity: 0, duration: calm ? 0 : 3.200, delay: i * .6, ease: 'power2.out', overwrite: true, force3D: true }); setTimeout(() => Snd.play('ping' + (i + 1), g), i * 600); }); }
map.onclick = () => ping();
let pingT; new IntersectionObserver(e => { clearInterval(pingT); if (!e[0].isIntersecting) return; if (calm) ping(); else gsap.timeline().fromTo('.way', { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 1.300, stagger: .09, ease: 'power2.inOut' }).fromTo('#pin', { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: .75, ease: 'bounce.out', onStart: () => setTimeout(ping, 270) }, .85); let k = 0; pingT = setInterval(() => { if (++k > 3) return clearInterval(pingT); ping(3, .3); }, 6000); }, { threshold: .55 }).observe(map);
const mapView = `https://www.google.com/maps/search/?api=1&query=${VENUE.lat},${VENUE.lng}&query_place_id=${VENUE.place}`;
$('#go').href = `https://www.google.com/maps/dir/?api=1&destination=${VENUE.lat},${VENUE.lng}&destination_place_id=${VENUE.place}`;
// Opened inside claude.ai the page sits in a frame: share the public link, and hide the two buttons that a frame blocks
const FRAMED = window.parent !== window, page = FRAMED ? 'https://claude.ai/artifact/DWc63dPURKEMtW9LDgMtuJ' : location.origin + location.pathname.replace(/index\.html$/, '');
if (FRAMED) { $('#far').hidden = true; $('#dates .btn').hidden = true; }
$('#driver').href = 'https://wa.me/?text=' + encodeURIComponent(`Laxmi Gardens function hall, Nagaram Road, Husnabad (opposite the Gurukula school)\n${mapView}`);
$('#share').href = 'https://wa.me/?text=' + encodeURIComponent(`You are warmly invited to the wedding of Rachana & Sai Kiran.\nSumuhurtham: Sunday night, 27 December, at 3:16 am (early morning Monday, the 28th)\nLaxmi Gardens, Husnabad\n\n${page}`);
$('#far').onclick = () => {
  const o = $('#dist'); if (!navigator.geolocation) { o.textContent = 'This browser can’t share its location. Get directions still works.'; return; } o.textContent = 'Finding you. Allow location if your phone asks.';
  navigator.geolocation.getCurrentPosition(p => { const s = spot({ lat: p.coords.latitude, lng: p.coords.longitude }); $('#you').innerHTML = `<path d="M200 200L${s.x} ${s.y}" stroke="#6f2a26" stroke-width="1.800"/><circle cx="${s.x}" cy="${s.y}" r="7" fill="#6f2a26" stroke="#f3ead8" stroke-width="2"/><text x="${s.x}" y="${s.y - 13}" text-anchor="middle" style="fill:#6f2a26">You</text>`; o.textContent = s.d < 1 ? 'You are here. Welcome.' : `You are ${s.d < 10 ? s.d.toFixed(1) : Math.round(s.d)} km away, in a straight line.`; ping(); },
    () => { o.textContent = 'Location is off or was not allowed. Get directions still works.'; }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 6e4 });
};

/* ===== Calendar ===== */
$('#dlist').innerHTML = EVENTS.map(e => `<div class="dt"><h3>${e.name}</h3><p>${e.when}</p><a target="_blank" rel="noopener noreferrer" aria-label="Add ${e.name} to Google Calendar" href="https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `${e.name}: Rachana & Sai Kiran`, dates: `${e.s}/${e.e}`, ctz: 'Asia/Kolkata', location: e.where, details: e.where === VENUE.full ? 'Map: ' + mapView : 'Ask the family for the home address.' })}">Add to Google Calendar</a></div>`).join('');

/* ===== Scroll ===== */
const E = { door: $('#door'), haldi: $('#haldi .title'), muh: $('#muh') }; let pos = {}, vh = innerHeight, lastY = 0, lastHr = 0, sung = false, late = null, said = -1;
function layout() { vh = $('#door .stage').offsetHeight; for (const k in E) { const r = E[k].getBoundingClientRect(); pos[k] = [r.top + scrollY, r.height]; } }
addEventListener('resize', layout); addEventListener('load', layout); layout(); document.fonts && document.fonts.ready.then(layout); new ResizeObserver(layout).observe($('main'));
const arch = $('#arch'), inn = $('#within'), tur = E.haldi, note = $('.note'), sheet = $('.sheet'), ct = $('#ctime'), cd = $('#cday'), cl = $('#cline'), photo = $('#muh .photo');
const LINES = ['Tonight they sit on either side of a curtain, the adduthera.', 'Neither may see the other until the muhurtham.', 'Now.'];
let sm = scrollY, last = 0, up = 0, vel = 0, fired = false;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const y = scrollY, dy = y - lastY; lastY = y; if (dy) Fx.scroll(dy);
  sm = Math.abs(y - sm) > vh * 2 || calm ? y : sm + (y - sm) * (1 - Math.exp(-dt * 11)); if (Math.abs(y - sm) < .05) sm = y; // damped position: every effect glides instead of stepping
  if (opened && sm < pos.door[1]) { const p = ramp(sm, 0, pos.door[1] - vh), e = p * p * (1.600 - .6 * p); if (!calm) { arch.style.transform = `translate3d(0,0,0) scale(${(1 + e * 1.500).toFixed(4)})`; if (root.classList.contains('locked') === false) inn.style.transform = `translate3d(0,${(-p * 26).toFixed(1)}px,0) scale(${(1 + e * .06).toFixed(4)})`; } inn.style.opacity = (1 - ramp(p, .55, .95)).toFixed(3); }
  if (sm + vh > pos.haldi[0] - 50 && sm < pos.haldi[0] + vh) tur.style.setProperty('--s', (calm ? 100 : ramp(sm + vh, pos.haldi[0] + pos.haldi[1] * .4, pos.haldi[0] + vh * .62) * 100).toFixed(2) + '%');
  const [mt, mh] = pos.muh, p = clamp((sm - mt) / (mh - vh)), near = sm > mt - vh * 2.500 && sm < mt + mh; if (near) Cloth.all();
  if (opened) Snd.night(near ? ramp(sm, mt - vh * .7, mt) * (1 - ramp(p, .5, .56)) : 0);
  if (sm > mt - vh && sm < mt + mh) {
    const hr = ramp(p, .04, .5), mins = Math.round(mix(21 * 60, 27 * 60 + 16, hr)), h = (mins / 60 | 0) % 24, L = mins >= 1440, q = hr >= 1 ? 2 : hr > .45 ? 1 : 0, H = mins / 60 | 0, tx = `${h % 12 || 12}:${String(mins % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    if (ct.textContent !== tx) ct.textContent = tx; if (L !== late) { late = L; cd.textContent = L ? 'Monday, 28 December' : 'Sunday, 27 December'; } if (q !== said) { said = q; cl.textContent = LINES[q]; }
    if (H !== lastHr) { lastHr = H; if (hr > 0 && hr < 1) Snd.play('tick', .6, 90); }
    // past 3:16 the curtain falls by itself, in time with the drums; scrolling back raises it again
    const go = p > .54 ? 1 : p < .5 ? 0 : fired ? 1 : 0;
    if (go && !fired) { fired = true; if (!sung) { sung = true; Snd.fade(.05, .5); Snd.play('melam', 1); setTimeout(() => Fx.add(70, 8, 2.500), 1300); setTimeout(() => { Fx.add(110, 8, 1.200); if (navigator.vibrate) navigator.vibrate([20, 40, 60]); }, 6600); setTimeout(() => Snd.fade(.5, 3), 8300); } }
    if (!go) { fired = false; if (p < .3) sung = false; }
    const t = Cloth.step(dt, go), fall = Cloth.fall() * vh * 1.060; note.style.transform = `translate3d(-50%,${fall.toFixed(1)}px,0)`; note.style.visibility = fall > vh ? 'hidden' : 'visible';
    // the sheet and lamps move on a critically damped spring
    const want = t > .9 && go ? 1 : 0, k = 34; if (calm) { up = want; vel = 0; } else { vel += ((want - up) * k - vel * 2 * Math.sqrt(k)) * dt; up += vel * dt; if (Math.abs(want - up) < .0005 && Math.abs(vel) < .0005) { up = want; vel = 0; } }
    const lift = up * Math.max(0, sheet.offsetHeight - vh * .46);
    photo.style.transform = `translate3d(0,${(-lift).toFixed(1)}px,0) scale(${calm ? 1 : (1.140 - t * .09 - up * .05).toFixed(4)})`;
    sheet.style.visibility = up > .001 ? 'visible' : 'hidden'; sheet.style.transform = `translate3d(0,${((1 - up) * 102).toFixed(2)}%,0)`;
    lamps.forEach(l => { l.style.transform = `translate3d(0,${(up * 105).toFixed(2)}%,0)`; });
  }
}
const lamps = $$('.lamp'); requestAnimationFrame(tick);
/* blocks settle into place once, a little after one another */
{ const G = $$('#invite .say,#invite .grp,.date,#haldi .big,#haldi .big+p,.print,#lunch .te,#lunch .big,#lunch .big+p,#album .nav,#venue .big,#venue .acts,.dt,#end > *'); G.forEach(e => e.classList.add('rise')); const io = new IntersectionObserver(es => { let n = 0; es.forEach(e => { if (e.isIntersecting) { e.target.style.setProperty('--d', (n++ * .09).toFixed(2) + 's'); e.target.classList.add('seen'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -9% 0px' }); G.forEach(e => io.observe(e)); }
/* names are written in when reached; a clipped element reports no overlap, so its box is measured here */
const inks = $$('.ink').filter(x => !x.closest('#within')); const write = () => { for (let i = inks.length; i--;) if (inks[i].getBoundingClientRect().top < innerHeight * .84) { inks[i].classList.add('seen'); inks.splice(i, 1); } }; addEventListener('scroll', write, { passive: true });
