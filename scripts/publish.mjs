// Publie sur Instagram les reels et stories « programmés » dont l'heure est passée.
// Lancé toutes les 15 minutes par .github/workflows/publish.yml.
// Secrets requis : IG_USER_ID, IG_ACCESS_TOKEN (API Instagram avec connexion Instagram).
import { readFile, writeFile } from 'node:fs/promises';

const PLAN = 'data/plan.json';
const API = 'https://graph.instagram.com/v25.0';
const BASE = process.env.PUBLIC_BASE || 'https://bigomilo.github.io/shieldup-app';
const { IG_USER_ID, IG_ACCESS_TOKEN } = process.env;
const DRY = process.argv.includes('--dry');

// Décalage de Paris (en minutes) à une date donnée, sans dépendance externe.
function parisOffsetMin(date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'shortOffset' }).formatToParts(date);
  const tz = parts.find((p) => p.type === 'timeZoneName').value; // ex. "GMT+1"
  const m = tz.match(/GMT([+-])(\d+)(?::(\d+))?/);
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] || 0)) : 0;
}
function dueAt(post) {
  const naive = new Date(`${post.date}T${post.time}:00Z`);
  return new Date(naive.getTime() - parisOffsetMin(naive) * 60000);
}

async function api(path, params, method = 'POST') {
  const qs = new URLSearchParams({ ...params, access_token: IG_ACCESS_TOKEN });
  const r = await fetch(`${API}/${path}${method === 'GET' ? '?' + qs : ''}`, method === 'GET' ? {} : { method, body: qs });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error ? j.error.message : `HTTP ${r.status}`);
  return j;
}

async function publish(post) {
  const url = `${BASE}/${post.media}`;
  const isVideo = /\.(mp4|mov)$/i.test(post.media);
  const params = {};
  if (post.type === 'reel') {
    if (!isVideo) throw new Error('Un reel doit être une vidéo');
    Object.assign(params, { media_type: 'REELS', video_url: url, caption: [post.caption, post.hashtags].filter(Boolean).join('\n\n'), share_to_feed: 'true' });
  } else {
    Object.assign(params, { media_type: 'STORIES' }, isVideo ? { video_url: url } : { image_url: url });
  }
  const { id: container } = await api(`${IG_USER_ID}/media`, params);
  // Attendre que Instagram ait traité la vidéo (jusqu'à ~5 min).
  for (let i = 0; i < 30; i++) {
    const { status_code } = await api(container, { fields: 'status_code' }, 'GET');
    if (status_code === 'FINISHED') break;
    if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`Traitement Instagram : ${status_code}`);
    await new Promise((r) => setTimeout(r, 10000));
  }
  const { id } = await api(`${IG_USER_ID}/media_publish`, { creation_id: container });
  return id;
}

const plan = JSON.parse(await readFile(PLAN, 'utf8'));
const now = new Date();
const due = plan.posts.filter((p) => (p.type === 'reel' || p.type === 'story') && p.status === 'programme' && p.media && dueAt(p) <= now);
console.log(`${due.length} publication(s) à envoyer`);
if (due.length && !DRY && (!IG_USER_ID || !IG_ACCESS_TOKEN)) {
  console.error('Secrets IG_USER_ID / IG_ACCESS_TOKEN manquants');
  process.exit(1);
}
let changed = false;
for (const post of due) {
  if (DRY) { console.log('[test]', post.id, post.title); continue; }
  try {
    post.ig_media_id = await publish(post);
    post.status = 'publie';
    post.publie_le = new Date().toISOString();
    delete post.error;
    console.log('Publié :', post.id, post.title);
  } catch (e) {
    post.status = 'erreur';
    post.error = e.message;
    console.error('Échec :', post.id, e.message);
  }
  changed = true;
}
if (changed) await writeFile(PLAN, JSON.stringify(plan, null, 2) + '\n');
