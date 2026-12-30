/* Shieldup Contenu — appli de planning et publication (V1) */
'use strict';

const REPO = 'Bigomilo/shieldup-app';
const BRANCH = 'main';
const PLAN_PATH = 'data/plan.json';
const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');
const $sheetIn = document.getElementById('sheetIn');

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
};

const S = {
  view: store.get('view', 'today'),
  planView: 'week',
  day: null,
  filter: 'Tout',
  sonsFilter: 'Tout',
  weekStart: null,
  plan: { posts: [] }, planSha: null,
  sons: { sons: [] }, config: {},
  saved: store.get('sonsGardes', {}),
  token: store.get('ghToken', ''),
  rushs: { rushs: [] }, upload: { busy: false, msg: '' }, playing: null, loadingSound: null,
  coque: 'Auto', rtype: 'Auto',
  loading: true, error: null
};

const TYPES = { reel: 'Reel Insta', story: 'Story', tiktok: 'TikTok' };
const STATUS = { a_valider: 'À valider', programme: 'Programmé', a_poster: 'À poster', publie: 'Publié', erreur: 'Erreur', refuse: 'Refusé' };
const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/* ---------- dates (fuseau Europe/Paris) ---------- */
const todayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const nowHM = () => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date());
const toD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fromD = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = toD(s); d.setUTCDate(d.getUTCDate() + n); return fromD(d); };
const mondayOf = (s) => { const d = toD(s); const wd = (d.getUTCDay() + 6) % 7; return addDays(s, -wd); };
const wdIndex = (s) => (toD(s).getUTCDay() + 6) % 7;
const fmtLong = (s) => { const d = toD(s); return DAY_NAMES[wdIndex(s)] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; };
const fmtShort = (s) => { const d = toD(s); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; };

/* ---------- utilitaires ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, '')), (c) => c.charCodeAt(0)));
function b64encode(str) {
  const bytes = new TextEncoder().encode(str); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const icon = {
  copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  ext: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M14 3h7v7M10 14 21 3M21 14v7H3V3h7"/></svg>',
  music: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
  pause: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6"/></svg>'
};

/* ---------- données ---------- */
const ghHeaders = () => ({ Authorization: 'Bearer ' + S.token, Accept: 'application/vnd.github+json' });

async function loadPlan() {
  if (S.token) {
    const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${PLAN_PATH}?ref=${BRANCH}&t=${Date.now()}`, { headers: ghHeaders() });
    if (r.ok) { const j = await r.json(); S.planSha = j.sha; return JSON.parse(b64decode(j.content)); }
    if (r.status === 401) toast('Clé GitHub refusée : vérifie-la dans Réglages');
  }
  const r = await fetch(PLAN_PATH + '?t=' + Date.now());
  return r.json();
}

async function loadAll() {
  S.loading = true; render();
  try {
    const [plan, sons, config, rushs] = await Promise.all([
      loadPlan(),
      fetch('data/sons.json?t=' + Date.now()).then((r) => r.json()),
      fetch('data/config.json?t=' + Date.now()).then((r) => r.json()).catch(() => ({})),
      fetch('data/rushs.json?t=' + Date.now()).then((r) => r.json()).catch(() => ({ rushs: [] }))
    ]);
    S.plan = plan; S.sons = sons; S.config = config; S.rushs = rushs; S.error = null;
    if (S.view === 'sons') setTimeout(prefetchPreviews, 300);
    if (!S.weekStart) {
      const t = todayStr();
      const hasThisWeek = plan.posts.some((p) => mondayOf(p.date) === mondayOf(t));
      S.weekStart = hasThisWeek || !plan.semaine ? mondayOf(t) : mondayOf(plan.semaine);
    }
  } catch (e) {
    S.error = 'Impossible de charger les données. Vérifie ta connexion.';
  }
  S.loading = false; render();
}

async function updatePost(id, patch, okMsg) {
  if (!S.token) { toast('Ajoute ta clé GitHub dans Réglages pour valider'); openSettings(); return false; }
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const plan = await loadPlan();
      const p = plan.posts.find((x) => x.id === id);
      if (!p) { toast('Publication introuvable'); return false; }
      Object.assign(p, patch);
      const body = { message: `Appli : ${p.title} → ${STATUS[p.status] || p.status}`, content: b64encode(JSON.stringify(plan, null, 2) + '\n'), sha: S.planSha, branch: BRANCH };
      const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${PLAN_PATH}`, { method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body) });
      if (r.ok) { const j = await r.json(); S.planSha = j.content.sha; S.plan = plan; render(); toast(okMsg); return true; }
      if (r.status !== 409) { toast('Échec de l\u2019enregistrement (' + r.status + ')'); return false; }
    }
    toast('Conflit, réessaie dans un instant');
  } catch (e) { toast('Pas de connexion'); }
  return false;
}

/* ---------- actions ---------- */
function validate(p) {
  const next = p.type === 'tiktok' ? 'a_poster' : 'programme';
  if (p.type !== 'tiktok' && !p.media) { toast('Pas encore de vidéo pour ce post'); return; }
  updatePost(p.id, { status: next }, p.type === 'tiktok' ? 'Validé : à poster sur TikTok' : 'Validé : programmé ' + p.time);
}
const refuse = (p) => updatePost(p.id, { status: 'refuse' }, 'Refusé : je refais une version');
const markPosted = (p) => updatePost(p.id, { status: 'publie', publie_le: new Date().toISOString() }, 'Marqué comme posté');

async function copyCaption(p) {
  const txt = [p.caption, p.hashtags].filter(Boolean).join('\n\n');
  try { await navigator.clipboard.writeText(txt); toast('Légende et hashtags copiés'); }
  catch (e) { toast('Copie impossible : sélectionne le texte à la main'); }
}

async function shareToTikTok(p) {
  await copyCaption(p);
  if (!p.media) { toast('Pas encore de vidéo pour ce post'); return; }
  try {
    const blob = await fetch(p.media).then((r) => r.blob());
    const file = new File([blob], p.media.split('/').pop(), { type: blob.type || 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  window.open(p.media, '_blank');
  toast('Enregistre la vidéo puis ouvre TikTok');
}

function openTikTok(s) {
  const q = encodeURIComponent(s.title + ' ' + s.artist.split(',')[0]);
  const app = s.music_id ? `snssdk1233://music/detail/${s.music_id}` : `snssdk1233://search?keyword=${q}`;
  const web = s.music_id ? `https://www.tiktok.com/music/son-${s.music_id}` : `https://www.tiktok.com/search?q=${q}`;
  let left = false;
  const onHide = () => { if (document.hidden) left = true; };
  document.addEventListener('visibilitychange', onHide);
  window.location.href = app;
  setTimeout(() => { document.removeEventListener('visibilitychange', onHide); if (!left && !document.hidden) window.location.href = web; }, 2500);
}

/* ---------- écoute des sons (extraits 30 s via la recherche iTunes, gratuite) ---------- */
const SILENT = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4LjI5LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjU0AAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYoRBqpAAAAAAAAAAAAAAAAAAAA//sQZAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';
const player = new Audio(); player.preload = 'none';
const previews = store.get('previews', {});
const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function itunes(term) {
  return new Promise((res) => {
    const cb = 'it' + Date.now() + Math.floor(Math.random() * 1e6);
    const sc = document.createElement('script');
    const done = (v) => { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } sc.remove(); res(v); };
    const t = setTimeout(() => done(null), 8000);
    window[cb] = (j) => done(j); sc.onerror = () => done(null);
    sc.src = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=8&country=fr&callback=${cb}`;
    document.head.appendChild(sc);
  });
}
async function findPreview(s) {
  if (s.preview) return s.preview;
  const key = s.title + '|' + s.artist;
  if (previews[key] !== undefined) return previews[key];
  const artist = s.artist.split(/,|&| x | feat/i)[0];
  const j = await itunes(s.itunes || `${s.title} ${artist}`);
  if (!j) return null; // réseau : on ne mémorise pas
  const r = (j.results || []).filter((x) => x.previewUrl);
  const t = norm(s.title).split(' ')[0], a = norm(artist).split(' ')[0];
  const best = r.find((x) => norm(x.trackName).includes(t) && norm(x.artistName).includes(a)) || r.find((x) => norm(x.trackName).includes(t)) || null;
  previews[key] = best ? best.previewUrl : '';
  store.set('previews', previews);
  return previews[key];
}
function aiPrompt(s) {
  return `Vidéo verticale 9:16, 8 secondes, style TikTok streetwear français, esthétique Y2K, lumière naturelle, caméra à la main.
Scène : ${s.idea}
Produit : une coque de téléphone Shieldup (marque française), bien visible, nette, gros plans sur l'impression de la coque.
Rythme : coupes et mouvements de caméra calés sur un beat à environ ${s.bpm || 120} BPM, temps fort / drop vers la 3e seconde.
Pas de texte à l'écran, pas de logo d'une autre marque, pas de musique.`;
}
async function copyPrompt(i) {
  try { await navigator.clipboard.writeText(aiPrompt(S.sons.sons[i])); toast('Prompt copié : colle-le dans Google Flow'); }
  catch (e) { toast('Copie impossible'); return; }
  setTimeout(() => window.open('https://labs.google/fx/tools/flow', '_blank'), 600);
}
function prefetchPreviews() { (S.sons.sons || []).forEach((s, i) => setTimeout(() => findPreview(s), i * 150)); }
function stopSound() { player.pause(); S.playing = null; S.loadingSound = null; if (S.view === 'sons') render(); }
async function toggleSound(i) {
  if (S.playing === i || S.loadingSound === i) { stopSound(); return; }
  const s = S.sons.sons[i];
  const known = previews[s.title + '|' + s.artist];
  // iPhone : il faut lancer la lecture pendant le toucher, d'où ce son muet si l'URL n'est pas encore connue
  if (s.preview || known) { player.src = s.preview || known; player.play().catch(() => {}); S.playing = i; render(); return; }
  player.src = SILENT; player.play().catch(() => {});
  S.loadingSound = i; S.playing = null; render();
  const url = await findPreview(s);
  if (S.loadingSound !== i) return;
  S.loadingSound = null;
  if (!url) { render(); toast('Extrait introuvable pour ce son : ouvre-le dans TikTok'); return; }
  player.src = url; player.play().then(() => { S.playing = i; render(); }).catch(() => { render(); toast('Touche encore ▶ pour lancer l\u2019extrait'); });
}
player.addEventListener('ended', () => { S.playing = null; if (S.view === 'sons') render(); });

const readB64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });
async function ghPut(path, b64, message, sha) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, { method: 'PUT', headers: ghHeaders(), body: JSON.stringify({ message, content: b64, branch: BRANCH, ...(sha ? { sha } : {}) }) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function uploadRushs(files) {
  if (!S.token) { toast('Ajoute ta clé GitHub dans Réglages pour envoyer'); openSettings(); return; }
  const coque = S.coque, type = S.rtype, note = (document.getElementById('rnote') || {}).value || '';
  const day = todayStr(); const added = []; const list = [...files];
  S.upload = { busy: true, msg: '' }; render();
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (f.size > 70e6) { S.upload.msg = `${f.name} : trop lourd (${Math.round(f.size / 1e6)} Mo, max 70 Mo)`; render(); continue; }
    S.upload.msg = `Envoi ${i + 1} / ${list.length} : ${f.name} (${Math.round(f.size / 1e6) || 1} Mo)…`; render();
    try {
      const safe = f.name.replace(/[^\w.-]+/g, '_');
      const path = `rushs/${day}/${Date.now()}-${safe}`;
      await ghPut(path, await readB64(f), `Rush : ${coque} · ${type}`);
      added.push({ path, name: f.name, coque, type, note, date: day, taille_mo: Math.round(f.size / 1e5) / 10 });
    } catch (e) { S.upload.msg = `Échec pour ${f.name} (${e.message})`; render(); }
  }
  if (added.length) {
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/contents/data/rushs.json?ref=${BRANCH}&t=${Date.now()}`, { headers: ghHeaders() });
      const j = r.ok ? await r.json() : null;
      const data = j ? JSON.parse(b64decode(j.content)) : { rushs: [] };
      data.rushs.push(...added);
      await ghPut('data/rushs.json', b64encode(JSON.stringify(data, null, 2) + '\n'), `Rushs ajoutés : ${added.length}`, j && j.sha);
      S.rushs = data;
    } catch (e) { /* les fichiers sont envoyés, la liste se mettra à jour plus tard */ }
  }
  S.upload = { busy: false, msg: added.length ? `${added.length} fichier(s) envoyé(s). Dis à Claude qu'ils sont là.` : S.upload.msg };
  render();
}

/* ---------- rendus ---------- */
const pill = (s) => `<span class="pill st-${esc(s)}">${esc(STATUS[s] || s)}</span>`;
const soundLine = (p) => p.sound ? `<span class="s row" style="gap:6px">${icon.music}${esc(p.sound.title)}${p.sound.from ? ' · ' + esc(p.sound.from) : ''}</span>` : '';

function postCard(p, opts = {}) {
  const actions = p.status === 'a_valider' && opts.validate
    ? `<div class="row" style="gap:8px"><button class="btn sec ico" data-act="refuse" data-id="${esc(p.id)}" aria-label="Refuser et refaire">${icon.x}</button><button class="btn pri ico" data-act="validate" data-id="${esc(p.id)}" aria-label="Valider">${icon.check}</button></div>`
    : pill(p.status);
  return `<div class="card row" style="padding:10px" data-open="${esc(p.id)}">
    <img class="thumb" src="${esc(p.thumb || '')}" alt="" loading="lazy">
    <div class="col"><span class="k">${esc(TYPES[p.type] || p.type)} · ${opts.withDate ? esc(fmtShort(p.date)) + ' · ' : ''}${esc(p.time)}</span>
    <span class="t">${esc(p.title)}</span>${soundLine(p)}</div>${actions}</div>`;
}

function viewToday() {
  const t = todayStr();
  const todays = S.plan.posts.filter((p) => p.date === t && p.status !== 'refuse').sort((a, b) => a.time.localeCompare(b.time));
  const todo = todays.filter((p) => p.status === 'a_poster');
  const auto = todays.filter((p) => p.type !== 'tiktok' && (p.status === 'programme' || p.status === 'publie' || p.status === 'erreur'));
  const toValidate = S.plan.posts.filter((p) => p.status === 'a_valider' && p.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const done = todays.filter((p) => p.status === 'publie').length;
  const pct = todays.length ? Math.round(done / todays.length * 100) : 0;
  const keyWarn = keyWarning();
  return `
  <div class="head"><div class="col" style="gap:2px"><span class="over">${esc(fmtLong(t))}</span><h1>Aujourd'hui</h1></div>
  <div class="row" style="gap:8px"><button class="btn pri" style="height:44px;padding:0 14px" data-act="upload">${icon.plus}Rushs</button><button class="btn sec ico" data-act="settings" aria-label="Réglages">${icon.gear}</button></div></div>
  ${todays.length ? `<div class="row" style="gap:10px"><div style="flex:1;height:6px;border-radius:3px;background:var(--line);overflow:hidden"><div style="height:6px;width:${pct}%;background:var(--tx)"></div></div><span class="s" style="white-space:nowrap">${done} / ${todays.length} faits</span></div>` : ''}
  ${keyWarn}
  ${!S.token ? `<div class="empty-box">Mode lecture : pour valider et marquer tes posts, ajoute ta clé GitHub dans <button class="btn sec" style="height:32px;padding:0 10px;margin-left:4px" data-act="settings">Réglages</button></div>` : ''}
  <section class="stack"><h2>À faire maintenant</h2>
  ${todo.length ? todo.map((p) => `<div class="card" style="padding:12px;display:flex;gap:12px" data-open="${esc(p.id)}">
    <img class="thumb" style="width:72px;height:128px" src="${esc(p.thumb || '')}" alt="">
    <div class="col" style="gap:8px"><div class="row" style="justify-content:space-between"><span class="k" style="color:var(--tx)">${esc(TYPES[p.type])} · ${esc(p.time)}</span>${pill(p.status)}</div>
    <span class="t">${esc(p.title)}</span>${soundLine(p)}
    <div class="row" style="gap:8px;margin-top:auto">
    ${p.type === 'tiktok' ? `<button class="btn pri" style="flex:1" data-act="tiktok" data-id="${esc(p.id)}">${icon.share}Poster sur TikTok</button>` : `<button class="btn pri" style="flex:1" data-act="posted" data-id="${esc(p.id)}">C'est posté</button>`}
    <button class="btn sec ico" data-act="copy" data-id="${esc(p.id)}" aria-label="Copier la légende">${icon.copy}</button></div></div></div>`).join('') : '<div class="empty-box">Rien à poster à la main aujourd\u2019hui.</div>'}
  </section>
  <section class="stack"><h2>Part tout seul</h2>
  ${auto.length ? `<div class="card">${auto.map((p, i) => `<div class="row" style="padding:12px 14px;${i ? 'border-top:1px solid var(--line)' : ''}" data-open="${esc(p.id)}"><span style="font-size:13px;font-weight:600;width:48px">${esc(p.time)}</span><span style="font-size:14px;flex:1;min-width:0">${esc(TYPES[p.type])} · ${esc(p.title)}</span>${pill(p.status)}</div>`).join('')}</div>` : '<div class="empty-box">Aucune publication automatique aujourd\u2019hui.</div>'}
  </section>
  <section class="stack"><h2>À valider</h2>
  ${toValidate.length ? toValidate.slice(0, 8).map((p) => postCard(p, { validate: true, withDate: true })).join('') : '<div class="empty-box">Tout est validé. Envoie de nouveaux rushs pour la suite.</div>'}
  </section>`;
}

function keyWarning() {
  const d = S.config && S.config.cle_instagram_posee_le;
  if (!d) return '';
  const age = Math.floor((toD(todayStr()) - toD(d)) / 86400000);
  if (age < 50) return '';
  return `<div class="empty-box" style="border-color:var(--yel);color:var(--yel)">La clé Instagram expire dans ${Math.max(0, 60 - age)} jours : renouvelle-la pour que les posts continuent de partir.</div>`;
}

function viewPlan() {
  const ws = S.weekStart || mondayOf(todayStr());
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const t = todayStr();
  const inWeek = S.plan.posts.filter((p) => days.includes(p.date) && p.status !== 'refuse');
  const worst = (ps) => ['erreur', 'a_poster', 'a_valider', 'programme', 'publie'].find((s) => ps.some((p) => p.status === s));
  const colorOf = { erreur: 'var(--red)', a_poster: 'var(--yel)', a_valider: 'var(--tx)', programme: 'var(--blue)', publie: 'var(--grn)' };
  const short = { erreur: 'Erreur', a_poster: 'Toi', a_valider: 'Valider', programme: 'Auto', publie: 'OK' };
  const row = (type, label, h) => `<div class="grid"><span class="gl">${label}</span>${days.map((d) => {
    const ps = inWeek.filter((p) => p.date === d && p.type === type);
    if (!ps.length) return `<button class="cell empty" style="height:${h}px" data-day="${d}" aria-label="Rien de prévu le ${fmtShort(d)}"><span class="b" style="background:#3A3A3A;color:var(--tx)">+</span></button>`;
    const w = worst(ps);
    const inner = type === 'story' ? `<span class="n">${ps.length}</span>` : `<img src="${esc(ps[0].thumb || '')}" alt="">`;
    return `<button class="cell" style="height:${h}px" data-day="${d}" aria-label="${label} ${fmtShort(d)} : ${STATUS[w]}">${inner}<span class="b" style="background:${colorOf[w]}">${type === 'story' ? short[w] : esc(ps[0].time)}</span></button>`;
  }).join('')}</div>`;
  const nb = (type, st) => inWeek.filter((p) => p.type === type && (!st || st.includes(p.status))).length;
  const emptyDays = days.filter((d) => !inWeek.some((p) => p.date === d)).map((d) => DAY_NAMES[wdIndex(d)].toLowerCase());
  const head = `<div class="head"><div class="col" style="gap:2px"><span class="over">Semaine du ${esc(fmtShort(ws))}</span><h1>Planning</h1></div>
    <div class="row" style="gap:6px"><button class="btn sec ico" data-act="prevw" aria-label="Semaine précédente">‹</button><button class="btn sec ico" data-act="nextw" aria-label="Semaine suivante">›</button></div></div>
    <div class="seg"><button data-act="pv-week" class="${S.planView === 'week' ? 'on' : ''}">Média planning</button><button data-act="pv-day" class="${S.planView === 'day' ? 'on' : ''}">Jour</button></div>`;
  if (S.planView === 'week') {
    return head + `<div class="stack" style="gap:6px"><div class="grid"><span></span>${days.map((d, i) => `<button class="dh ${d === t ? 'today' : ''}" data-day="${d}"><span>${DAYS[i]}</span><b>${toD(d).getUTCDate()}</b></button>`).join('')}</div>
    ${row('reel', 'REEL INSTA', 72)}${row('tiktok', 'TIKTOK', 72)}${row('story', 'STORIES', 48)}</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"><div class="stat"><b>${nb('reel', ['programme', 'publie'])} / ${nb('reel')}</b><span class="s">reels programmés</span></div>
    <div class="stat"><b>${nb('tiktok', ['a_poster'])}</b><span class="s">TikTok à poster</span></div><div class="stat"><b>${nb('story')}</b><span class="s">stories prévues</span></div></div>
    ${emptyDays.length ? `<div class="empty-box">Rien de prévu ${emptyDays.join(', ')} : envoie des rushs pour compléter la semaine.</div>` : ''}
    ${legend()}`;
  }
  const day = S.day && days.includes(S.day) ? S.day : (days.includes(t) ? t : ws);
  const list = inWeek.filter((p) => p.date === day && (S.filter === 'Tout' || TYPES[p.type].includes(S.filter === 'Insta' ? 'Reel' : S.filter === 'Stories' ? 'Story' : S.filter))).sort((a, b) => a.time.localeCompare(b.time));
  return head + `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">${days.map((d, i) => `<button class="chip ${d === day ? 'on' : ''}" style="height:60px;border-radius:12px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center" data-pick="${d}"><span style="font-size:11px;font-weight:500">${DAYS[i]}</span><b style="font-size:17px">${toD(d).getUTCDate()}</b></button>`).join('')}</div>
  <div class="chips">${['Tout', 'Insta', 'TikTok', 'Stories'].map((f) => `<button class="chip ${S.filter === f ? 'on' : ''}" data-filter="${f}">${f}</button>`).join('')}</div>
  <section class="stack"><h2>${esc(fmtLong(day))}</h2>${list.length ? list.map((p) => postCard(p, { validate: true })).join('') : '<div class="empty-box">Rien de prévu ce jour-là.</div>'}</section>`;
}

const legend = () => `<div class="row" style="flex-wrap:wrap;gap:14px;font-size:12px;color:var(--mut)">${[['var(--blue)', 'Programmé (auto)'], ['var(--yel)', 'À poster par toi'], ['var(--tx)', 'À valider'], ['var(--grn)', 'Publié']].map(([c, l]) => `<span class="row" style="gap:6px"><span style="width:8px;height:8px;border-radius:4px;background:${c}"></span>${l}</span>`).join('')}</div>`;

function viewSons() {
  const cats = ['Tout', ...(S.sons.categories || ['Top France', 'Streetwear · Y2K']), 'Gardés'];
  const list = (S.sons.sons || []).map((s, i) => ({ ...s, i })).filter((s) => S.sonsFilter === 'Tout' || (S.sonsFilter === 'Gardés' ? S.saved[s.title] : s.cat === S.sonsFilter));
  return `<div class="col" style="gap:2px"><span class="over">Mis à jour le ${esc(S.sons.maj ? fmtShort(S.sons.maj) : '—')}</span><h1>Sons de la semaine</h1></div>
  <div class="chips">${cats.map((c) => `<button class="chip ${S.sonsFilter === c ? 'on' : ''}" data-sf="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  ${list.length ? list.map((s, n) => `<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px">
    <div class="row"><span style="font-family:Staatliches,sans-serif;font-size:28px;line-height:1;width:28px;color:var(--mut)">${n + 1}</span>
    <div class="col" style="gap:2px"><span class="t">${esc(s.title)}</span><span class="s" style="font-size:13px">${esc(s.artist)}</span></div><span class="pill st-a_valider">${esc(s.trend)}</span></div>
    <div style="font-size:13px;line-height:1.45;color:#D4D4D4"><span style="color:var(--mut)">Idée Shieldup · </span>${esc(s.idea)} <button class="s" style="text-decoration:underline;color:var(--tx);font-size:13px" data-ai="${s.i}">Générer en vidéo IA</button></div>
    <div class="row" style="gap:8px"><button class="btn ${S.playing === s.i ? 'pri' : 'sec'}" style="flex:1" data-play="${s.i}" aria-label="Écouter l’extrait">${S.playing === s.i ? icon.pause + 'Pause' : S.loadingSound === s.i ? 'Chargement…' : icon.play + 'Écouter'}</button>
    <button class="btn sec" style="flex:1" data-tt="${s.i}">${icon.ext}TikTok</button>
    <button class="btn ${S.saved[s.title] ? 'pri' : 'sec'} ico" data-save="${esc(s.title)}" aria-label="Garder ce son" aria-pressed="${S.saved[s.title] ? 'true' : 'false'}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button></div></div>`).join('') : '<div class="empty-box">Aucun son ici pour l\u2019instant.</div>'}
  <div class="empty-box"><b>Utiliser un son</b><br>Fais un enregistrement d'écran de la page du son (20 s) et envoie-le à Claude avec tes rushs : le montage sera calé dessus.</div>
  <span class="s">L'extrait (30 s) vient d'Apple Music, juste pour écouter. Compte pro : vérifie que le son est dispo dans TikTok avant de filmer.</span>`;
}

function viewMontage() {
  const withMedia = S.plan.posts.filter((p) => p.media && p.status !== 'refuse').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const coques = ['Auto', 'Ball Void', 'Houdi', 'Light night', 'Multiverse Rose', 'Urban wall', 'Yvnnis', 'Grey Streetwear', 'Accessoires', 'Plusieurs', 'Autre'];
  const types = ['Auto', 'Pack opening', 'Lieu public', 'Fit check', 'Produit', 'Coulisses', 'Autre'];
  const recent = (S.rushs.rushs || []).slice(-6).reverse();
  return `<div class="col" style="gap:2px"><span class="over">Rushs et montages</span><h1>Rushs</h1></div>
  <section id="upcard" class="card stack" style="padding:14px;border-color:#3A3A3A">
  <span class="t">Envoyer des photos et vidéos</span>
  <span class="s">Laisse « Auto » : Claude reconnaît la coque (d'après shieldup.fr) et le type de vidéo. Max 70 Mo par fichier (filme en 1080p).</span>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
  <label class="s">Coque<select id="coque" class="sel">${coques.map((c) => `<option value="${c}" ${c === S.coque ? 'selected' : ''}>${c === 'Auto' ? 'Auto (Claude reconnaît)' : c}</option>`).join('')}</select></label>
  <label class="s">Type<select id="rtype" class="sel">${types.map((c) => `<option value="${c}" ${c === S.rtype ? 'selected' : ''}>${c === 'Auto' ? 'Auto (Claude reconnaît)' : c}</option>`).join('')}</select></label></div>
  <input id="rnote" type="text" placeholder="Note (facultatif) : son voulu, idée…">
  <label class="btn pri" style="width:100%;${S.upload.busy ? 'opacity:.5;pointer-events:none' : ''}">${icon.share}${S.upload.busy ? 'Envoi en cours…' : 'Choisir des photos / vidéos'}<input id="rfiles" type="file" accept="video/*,image/*" multiple hidden></label>
  ${S.upload.msg ? `<span class="s" style="color:var(--tx)">${esc(S.upload.msg)}</span>` : ''}
  ${recent.length ? `<div class="stack" style="gap:6px"><span class="k">Derniers envois</span>${recent.map((r) => `<span class="s">${esc(fmtShort(r.date))} · ${esc(r.coque)} · ${esc(r.type)} · ${esc(r.name)}${r.traite ? ' · monté' : ''}</span>`).join('')}</div>` : ''}
  </section>
  <h2>Montages prêts</h2>
  ${withMedia.length ? withMedia.map((p) => postCard(p, { withDate: true })).join('') : '<div class="empty-box">Aucun montage pour l\u2019instant. Envoie tes rushs et tes sons à Claude : les vidéos montées apparaîtront ici.</div>'}
  <div class="empty-box"><b>Éditeur complet : V2</b><br>Timeline, découpe, vitesse, détourage, keyframes, textes, transitions… arrivent dans la prochaine version. En attendant, tu peux demander une retouche à Claude ou importer la vidéo dans CapCut.</div>`;
}

function render() {
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.v === S.view));
  if (S.loading && !S.plan.posts.length) { $app.innerHTML = '<div class="s" style="padding-top:40px">Chargement…</div>'; return; }
  if (S.error) { $app.innerHTML = `<div class="empty-box">${esc(S.error)}</div><button class="btn pri" data-act="reload">Réessayer</button>`; return; }
  $app.innerHTML = { today: viewToday, plan: viewPlan, sons: viewSons, montage: viewMontage }[S.view]();
}

/* ---------- fiche d'une publication ---------- */
function openPost(id) {
  const p = S.plan.posts.find((x) => x.id === id); if (!p) return;
  const isVid = p.media && /\.(mp4|mov|webm)$/i.test(p.media);
  $sheetIn.innerHTML = `<div class="row" style="justify-content:space-between"><span class="k">${esc(TYPES[p.type])} · ${esc(fmtLong(p.date))} · ${esc(p.time)}</span><button class="btn ico" data-act="close" aria-label="Fermer">${icon.x}</button></div>
  <span class="t" style="font-size:18px">${esc(p.title)}</span><div>${pill(p.status)}</div>
  ${p.media ? (isVid ? `<video src="${esc(p.media)}" controls playsinline preload="metadata" poster="${esc(p.thumb || '')}"></video>` : `<img src="${esc(p.media)}" alt="" style="width:100%;border-radius:12px">`) : `<img src="${esc(p.thumb || '')}" alt="" style="width:50%;border-radius:12px;align-self:center">`}
  ${p.sound ? `<div class="s row" style="gap:6px;font-size:13px">${icon.music}Son : ${esc(p.sound.title)} — ${esc(p.sound.artist)}${p.sound.from ? ' · ' + esc(p.sound.from) : ''}</div>` : ''}
  ${p.caption || p.hashtags ? `<div class="cap">${esc([p.caption, p.hashtags].filter(Boolean).join('\n\n'))}</div>` : ''}
  ${p.error ? `<div class="empty-box" style="border-color:var(--red);color:var(--red)">Erreur : ${esc(p.error)}</div>` : ''}
  <div class="stack">
  ${p.status === 'a_valider' ? `<div class="row" style="gap:8px"><button class="btn sec" style="flex:1" data-act="refuse" data-id="${esc(p.id)}">Refaire</button><button class="btn pri" style="flex:1" data-act="validate" data-id="${esc(p.id)}">Valider</button></div>` : ''}
  ${p.type === 'tiktok' && p.status !== 'publie' ? `<button class="btn pri" data-act="tiktok" data-id="${esc(p.id)}">${icon.share}Poster sur TikTok</button>` : ''}
  ${(p.caption || p.hashtags) ? `<button class="btn sec" data-act="copy" data-id="${esc(p.id)}">${icon.copy}Copier la légende</button>` : ''}
  ${p.status === 'a_poster' ? `<button class="btn sec" data-act="posted" data-id="${esc(p.id)}">${icon.check}C'est posté</button>` : ''}
  </div>`;
  $sheet.classList.add('open');
}

function openSettings() {
  $sheetIn.innerHTML = `<div class="row" style="justify-content:space-between"><span class="t" style="font-size:18px">Réglages</span><button class="btn ico" data-act="close" aria-label="Fermer">${icon.x}</button></div>
  <label class="s" for="tok" style="font-size:13px">Clé GitHub (pour valider et marquer tes posts depuis le téléphone). Elle reste sur ce téléphone uniquement.</label>
  <input id="tok" type="password" autocomplete="off" placeholder="github_pat_…" value="${esc(S.token)}">
  <div class="row" style="gap:8px"><button class="btn sec" style="flex:1" data-act="tok-clear">Effacer</button><button class="btn pri" style="flex:1" data-act="tok-save">Enregistrer</button></div>
  <span class="s">Crée-la sur GitHub : Settings → Developer settings → Fine-grained tokens. Accès au seul dépôt shieldup-app, permission « Contents : Read and write ».</span>
  <button class="btn sec" data-act="reload">Actualiser les données</button>`;
  $sheet.classList.add('open');
}

/* ---------- événements ---------- */
const byId = (id) => S.plan.posts.find((x) => x.id === id);
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act],[data-open],[data-day],[data-pick],[data-filter],[data-sf],[data-save],[data-tt],[data-play],[data-ai],nav button');
  if (!el) { if (e.target === $sheet) $sheet.classList.remove('open'); return; }
  if (el.matches('nav button')) { if (el.dataset.v !== 'sons' && S.playing !== null) stopSound(); else if (el.dataset.v === 'sons') setTimeout(prefetchPreviews, 300); S.view = el.dataset.v; store.set('view', S.view); window.scrollTo(0, 0); render(); return; }
  const act = el.dataset.act;
  if (act) {
    e.stopPropagation();
    const p = el.dataset.id ? byId(el.dataset.id) : null;
    const close = () => $sheet.classList.remove('open');
    switch (act) {
      case 'validate': validate(p); close(); break;
      case 'refuse': refuse(p); close(); break;
      case 'posted': markPosted(p); close(); break;
      case 'copy': copyCaption(p); break;
      case 'tiktok': shareToTikTok(p); break;
      case 'settings': openSettings(); break;
      case 'upload': S.view = 'montage'; store.set('view', S.view); window.scrollTo(0, 0); render(); setTimeout(() => { const f = document.getElementById('upcard'); if (f) f.scrollIntoView({ block: 'start' }); }, 50); break;
      case 'close': close(); break;
      case 'reload': close(); loadAll(); break;
      case 'tok-save': S.token = document.getElementById('tok').value.trim(); store.set('ghToken', S.token); close(); toast(S.token ? 'Clé enregistrée' : 'Clé effacée'); loadAll(); break;
      case 'tok-clear': S.token = ''; store.set('ghToken', ''); close(); toast('Clé effacée'); loadAll(); break;
      case 'prevw': S.weekStart = addDays(S.weekStart, -7); render(); break;
      case 'nextw': S.weekStart = addDays(S.weekStart, 7); render(); break;
      case 'pv-week': S.planView = 'week'; render(); break;
      case 'pv-day': S.planView = 'day'; render(); break;
    }
    return;
  }
  if (el.dataset.open) { openPost(el.dataset.open); return; }
  if (el.dataset.day) { S.day = el.dataset.day; S.planView = 'day'; S.filter = 'Tout'; render(); return; }
  if (el.dataset.pick) { S.day = el.dataset.pick; render(); return; }
  if (el.dataset.filter) { S.filter = el.dataset.filter; render(); return; }
  if (el.dataset.sf) { S.sonsFilter = el.dataset.sf; render(); return; }
  if (el.dataset.ai !== undefined) { copyPrompt(Number(el.dataset.ai)); return; }
  if (el.dataset.play !== undefined) { toggleSound(Number(el.dataset.play)); return; }
  if (el.dataset.tt !== undefined) { stopSound(); openTikTok(S.sons.sons[Number(el.dataset.tt)]); return; }
  if (el.dataset.save) { const k = el.dataset.save; S.saved[k] = !S.saved[k]; if (!S.saved[k]) delete S.saved[k]; store.set('sonsGardes', S.saved); render(); }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'rfiles' && e.target.files.length) uploadRushs(e.target.files);
  if (e.target.id === 'coque') { S.coque = e.target.value; }
  if (e.target.id === 'rtype') { S.rtype = e.target.value; }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $sheet.classList.remove('open'); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !S.loading && !S.upload.busy && S.playing === null) loadAll(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
loadAll();
