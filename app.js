'use strict';
/* =========================================================
   Kart — carte de visite digitale (100 % côté client)
   ========================================================= */
const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#09090B';
const url = u => { u = String(u || '').trim(); if (!u || /^(javascript|data|vbscript):/i.test(u)) return ''; return /^https?:\/\//i.test(u) ? u : 'https://' + u; };
const imgOk = u => /^(https?:\/\/|data:image\/(webp|png|jpeg);base64,)/i.test(u || '') ? u : '';
const digits = s => String(s || '').replace(/\D/g, '');
const icons = () => lucide.createIcons({ attrs: { 'stroke-width': 1.5 } });
const lum = h => { const n = parseInt(h.slice(1), 16), f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
const onC = h => lum(h) > .45 ? '#09090B' : '#fff';

/* ---------- Détection prioritaire du mode visiteur (#k=... ou ?k=...) ---------- */
// Exécutée avant tout le reste : la landing et le studio sont masqués dès la première instruction.
function getK() {
  let r = null; const h = location.hash;
  if (h.startsWith('#k=')) r = h.slice(3);
  else { const q = new URLSearchParams(location.search).get('k'); if (q !== null) r = q; }
  return r === null ? null : r.replace(/ /g, '+');   // certaines applis transforment « + » en espace
}
if (getK() !== null) document.documentElement.classList.add('vis');

const LOGO = (s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32" fill="none" aria-label="Kart"><rect width="32" height="32" rx="9" fill="#09090B"/><path d="M11 8v16M11 16.5 21 8M14.5 14l6.5 10" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const THEMES = {
  paper: ['Minimalist Paper', '#09090B', '#FAFAFA'], obsidian: ['Obsidian Dark', '#E4E4E7', '#09090B'],
  sand: ['Teranga Sand & Gold', '#B45309', '#F7F4EF'], glass: ['Midnight Glass', '#A5B4FC', '#1E1B4B'],
  edit: ['Editorial Serif', '#09090B', '#FBF9F4'], brut: ['Studio Brutal', '#FF4D00', '#F4F4F0']
};
const KINDS = {
  linkedin: ['LinkedIn', 'linkedin'], x: ['X', 'twitter'], instagram: ['Instagram', 'instagram'], github: ['GitHub', 'github'],
  tiktok: ['TikTok', 'music-2'], youtube: ['YouTube', 'youtube'], behance: ['Behance', 'palette'], portfolio: ['Portfolio', 'globe'],
  pay: ['Paiement Wave / Orange Money', 'wallet'], feat: ['Projet phare', 'star'], exp: ['Expérience', 'briefcase']
};
const CITIES = ['Dakar', 'Thiès', 'Saint-Louis', 'Touba', 'Abidjan', 'Bamako', 'Lomé', 'Cotonou', 'Douala', 'Casablanca', 'Paris', 'Bruxelles', 'Montréal'];
const AVAIL = ['', 'Disponible pour mission', 'Ouvert aux opportunités', 'En rendez-vous'];

/* ---------- Données ---------- */
const blank = () => ({ label: 'Nouvelle carte', name: '', title: '', company: '', city: '', bio: '', avatar: '', photo: '', avail: '', phone: '', email: '', site: '', wa: '', waMsg: 'Bonjour, je vous contacte depuis votre carte digitale.', maps: '', layout: 'list', theme: 'paper', accent: '#09090B', blocks: [] });
const demo = () => ({
  ...blank(), label: 'Carte Pro', name: 'Moussa Diallo', title: 'Product Designer & Consultant', company: 'Atelier Teranga', city: 'Dakar',
  bio: 'Je conçois des produits numériques sobres et utiles pour des équipes en Afrique et en Europe.', avail: 'Disponible pour mission',
  phone: '+221 77 123 45 67', email: 'moussa@atelier-teranga.com', site: 'https://atelier-teranga.com', wa: '+221771234567',
  layout: 'bento', theme: 'sand', accent: '#B45309',
  blocks: [
    { k: 'feat', a: 'Refonte de l\'application Teranga Pay', b: 'https://atelier-teranga.com/projets', c: 'Étude de cas, 2026' },
    { k: 'exp', a: 'Lead Product Designer', b: '', c: 'Atelier Teranga · 2023 - présent' },
    { k: 'linkedin', a: 'LinkedIn', b: 'https://linkedin.com/in/moussadiallo', c: '' },
    { k: 'instagram', a: 'Instagram', b: 'https://instagram.com/moussadiallo', c: '' },
    { k: 'behance', a: 'Behance', b: 'https://behance.net/moussadiallo', c: '' },
    { k: 'github', a: 'GitHub', b: 'https://github.com/moussadiallo', c: '' },
    { k: 'pay', a: 'Wave', b: '+221 77 123 45 67', c: '' }
  ]
});
// Nettoie toute carte venant d'un lien ou du stockage (contenu non fiable)
// local = true pour le stockage de l'appareil (la photo importée est conservée) ; false pour un lien (photo ignorée)
const photoOk = u => /^data:image\/(webp|png|jpeg);base64,/i.test(u || '') ? u : '';
function norm(c, local) {
  const b = blank(), o = {};
  for (const k in b) o[k] = typeof b[k] === 'string' && k !== 'avatar' && k !== 'photo' && typeof c[k] === 'string' ? c[k].slice(0, 500) : b[k];
  o.avatar = imgOk(c.avatar); o.photo = '';
  if (local) { o.photo = photoOk(c.photo) || photoOk(c.avatar); if (photoOk(c.avatar)) o.avatar = ''; }
  o.layout = c.layout === 'bento' ? 'bento' : 'list';
  o.theme = THEMES[c.theme] ? c.theme : 'paper'; o.accent = hex(c.accent);
  o.blocks = (Array.isArray(c.blocks) ? c.blocks : []).slice(0, 24).filter(x => x && KINDS[x.k]).map(x => ({ k: x.k, a: String(x.a || '').slice(0, 80), b: String(x.b || '').slice(0, 300), c: String(x.c || '').slice(0, 100) }));
  return o;
}
const LS = 'kart.v1', S = { cards: [], cur: 0, saved: false };
let PUB = null, tab = 'id', K = { lock: 'carbon', vis: 'dark', mirror: false };
const C = () => S.cards[S.cur], cur = () => PUB || C();
function load() {
  try { const s = JSON.parse(localStorage.getItem(LS)); if (s && s.cards && s.cards.length) { S.cards = s.cards.slice(0, 3).map(x => norm(x, true)); S.cur = Math.min(s.cur | 0, S.cards.length - 1); S.saved = true; return; } } catch (e) { }
  S.cards = [demo()];
}
const save = () => { S.saved = true; try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { } };

/* ---------- Lien partageable : format compact ---------- */
// Clés d'une lettre, valeurs vides et valeurs par défaut supprimées, aucune image Base64.
const K2C = { linkedin: 'li', x: 'x', instagram: 'ig', github: 'gh', tiktok: 'tk', youtube: 'yt', behance: 'be', portfolio: 'pf', pay: 'py', feat: 'ft', exp: 'ex' };
const C2K = Object.fromEntries(Object.entries(K2C).map(([k, v]) => [v, k]));
const noProto = s => String(s || '').replace(/^https:\/\//i, '');
function pack(c) {
  const th = THEMES[c.theme] ? c.theme : 'paper', ac = hex(c.accent);
  const o = {
    n: c.name, t: c.title, c: c.company, l: c.city, b: c.bio, p: c.phone, e: c.email, s: noProto(c.site), w: c.wa, m: c.maps, st: c.avail,
    a: /^https?:\/\//i.test(c.avatar || '') ? noProto(c.avatar) : '',            // jamais d'image Base64 dans l'URL
    wm: c.waMsg === blank().waMsg ? '' : c.waMsg,
    th: th === 'paper' ? '' : th,
    ac: ac.toLowerCase() === THEMES[th][1].toLowerCase() ? '' : ac.slice(1),
    ly: c.layout === 'bento' ? 'b' : '',
    lk: c.blocks.map(b => {
      const r = [K2C[b.k], b.a === KINDS[b.k][0] ? '' : b.a, noProto(b.b), b.c];
      while (r.length > 1 && !r[r.length - 1]) r.pop();
      return r;
    })
  };
  for (const k in o) { const v = o[k]; if (v === '' || v == null || (Array.isArray(v) && !v.length)) delete o[k]; }
  return o;
}
// Accepte le format compact et l'ancien format (clés complètes)
function unpack(o) {
  if (!o || typeof o !== 'object') return null;
  if ('name' in o || 'blocks' in o || 'theme' in o) return norm(o);
  const g = k => typeof o[k] === 'string' ? o[k] : '', th = THEMES[o.th] ? o.th : 'paper';
  let av = g('a'); if (/^data:/i.test(av)) av = ''; else if (av && !/^https?:\/\//i.test(av)) av = 'https://' + av;
  return norm({
    name: g('n'), title: g('t'), company: g('c'), city: g('l'), bio: g('b'), phone: g('p'), email: g('e'), site: g('s'), wa: g('w'), maps: g('m'), avail: g('st'),
    waMsg: typeof o.wm === 'string' ? o.wm : blank().waMsg, avatar: av, theme: th,
    accent: /^[0-9a-f]{6}$/i.test(g('ac')) ? '#' + g('ac') : THEMES[th][1],
    layout: o.ly === 'b' || o.ly === 'bento' ? 'bento' : 'list',
    blocks: (Array.isArray(o.lk) ? o.lk : []).filter(Array.isArray).map(r => ({ k: C2K[r[0]] || r[0], a: r[1] || '', b: r[2] || '', c: r[3] || '' }))
  });
}
const shareURL = (c = C()) => location.origin + location.pathname + '#k=' + LZString.compressToEncodedURIComponent(JSON.stringify(pack(c)));
let SH = null;                                                  // lien raccourci : { long, short }
// Lien à diffuser : version courte si elle existe pour la carte telle qu'elle est maintenant
const shareFor = c => { const l = shareURL(c); return SH && SH.long === l ? SH.short : l; };
const shareCur = () => shareFor(C());
// Raccourcissement automatique (is.gd). Renvoie le lien court, ou null si impossible (hors ligne, service indisponible).
let shortBusy = null;
function shorten() {
  const l = shareURL();
  if (SH && SH.long === l) return Promise.resolve(SH.short);
  if (navigator.onLine === false) return Promise.resolve(null);
  if (shortBusy && shortBusy.l === l) return shortBusy.p;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000);
  const p = fetch('https://is.gd/create.php?format=json&url=' + encodeURIComponent(l), { signal: ctl.signal })
    .then(r => r.json())
    .then(j => { if (!j || !j.shorturl) throw new Error('is.gd'); SH = { long: l, short: j.shorturl }; updShare(); return j.shorturl; })
    .catch(() => null)
    .finally(() => { clearTimeout(to); shortBusy = null; });
  shortBusy = { l, p }; return p;
}

/* ---------- Interface : toast, modale ---------- */
const EZ = 'cubic-bezier(0.22, 1, 0.36, 1)', RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tt; const toast = m => { const e = $('#toast'); e.classList.remove('on'); e.textContent = m; void e.offsetWidth; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2300); };
// Icône qui devient une coche animée, puis revient
const CHECK = '<svg class="lucide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
function tick(el, sel = 'svg') {
  const s = el && el.querySelector(sel); if (!s || s.dataset.t) return;
  const o = s.outerHTML, w = document.createElement('div'); w.innerHTML = CHECK; const c = w.firstChild;
  c.dataset.t = 1; c.setAttribute('class', (s.getAttribute('class') || 'lucide') + ' tick'); s.replaceWith(c);
  setTimeout(() => { if (c.isConnected) { const r = document.createElement('div'); r.innerHTML = o; c.replaceWith(r.firstChild); } }, 1700);
}
// Réorganisation fluide des blocs (technique FLIP)
function flip(fn) {
  const q = () => [...document.querySelectorAll('#phone .blk')], a = q().map(e => e.getBoundingClientRect()); fn(); if (RM) return;
  q().forEach((e, i) => { const b = e.getBoundingClientRect(), o = a[i]; if (!o) return; e.animate([{ transform: `translate(${o.left - b.left}px,${o.top - b.top}px) scale(${o.width / b.width},${o.height / b.height})` }, { transform: 'none' }], { duration: 350, easing: EZ }); });
}
// Apparition en cascade : avatar, nom, actions, blocs (40 ms par élément)
function stagger(root) { const k = root.querySelector('.kard'); if (!k) return; let i = 0; k.querySelectorAll('.av,.nm,.ti,.ct,.bdg,.bio,.act.pri,.acts>.act,.blk').forEach(e => e.style.setProperty('--i', i++)); k.classList.add('enter'); }
// Châssis smartphone : Dynamic Island, barre de statut, barre d'accueil
const CHROME = `<div class="isl"><i></i></div><div class="sbar"><span class="clk tn"></span><span class="flex items-center gap-1"><svg width="17" height="11" viewBox="0 0 17 11" fill="#fff"><rect y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/><rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" width="3" height="11" rx="1"/></svg><svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3.5" stroke="#fff" opacity=".5"/><rect x="2" y="2" width="16" height="8" rx="2" fill="#fff"/><path d="M24 4v4c.8-.3 1.3-1 1.3-2S24.800 4.300 24 4z" fill="#fff" opacity=".5"/></svg></span></div><div class="hbar"></div>`;
const clk = () => document.querySelectorAll('.clk').forEach(e => e.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
const modal = (h, full) => { const m = $('#modal'); m.innerHTML = `<div class="mdl ${full ? 'full' : ''}">${full ? '<button class="ic x" data-act="close" aria-label="Fermer"><i data-lucide="x"></i></button>' : ''}${h}</div>`; m.classList.remove('hidden'); icons(); };
const closeModal = () => $('#modal').classList.add('hidden');
const show = v => { ['landing', 'studio', 'public'].forEach(i => $('#' + i).classList.toggle('hidden', i !== v)); document.body.classList.toggle('pubv', v === 'public'); scrollTo(0, 0); };

/* ---------- Rendu de la carte (studio, aperçu, vue publique) ---------- */
// mode : 'pub' (vue visiteur, avec pied de page), 'full' (aperçu visiteur dans le studio) ou vide (aperçu local avec photo importée)
function kard(c, mode) {
  const pub = mode === 'pub', src = imgOk(mode ? c.avatar : (c.photo || c.avatar));
  const a = hex(c.accent), ini = c.name.trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || 'K';
  const av = src ? `<img class="av" alt="" src="${esc(src)}">` : `<div class="av" style="background:linear-gradient(135deg,var(--ac),#52525B);color:var(--on)">${esc(ini)}</div>`;
  const A = (h, i, l) => h ? `<a class="act" href="${esc(h)}" ${/^http/.test(h) ? 'target="_blank" rel="noopener"' : ''}><i data-lucide="${i}"></i><span>${l}</span></a>` : '';
  const wa = digits(c.wa || c.phone), site = url(c.site);
  const acts = A(wa && `https://wa.me/${wa}?text=${encodeURIComponent(c.waMsg)}`, 'message-circle', 'WhatsApp')
    + A(c.phone && 'tel:' + c.phone.replace(/[^\d+]/g, ''), 'phone', 'Appeler')
    + A(c.email && 'mailto:' + c.email, 'mail', 'E-mail')
    + A((c.maps || c.city) && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.maps || [c.company, c.city].filter(Boolean).join(' ')), 'map-pin', 'Plan')
    + A(site, 'globe', 'Site');
  const blk = b => {
    const [n, i] = KINDS[b.k], h = url(b.b), lk = h ? `href="${esc(h)}" target="_blank" rel="noopener"` : '';
    if (b.k === 'pay') return `<button class="blk wide pay" data-act="copy" data-v="${esc(b.b)}"><span class="pt"><b>${esc(b.a || 'Wave')}</b><i data-lucide="${i}"></i></span><span class="pc"></span><span class="pn mono tn">${esc(b.b || 'Numéro à renseigner')}</span><span class="pb"><small>Toucher pour copier</small><i data-lucide="copy" class="ml"></i></span></button>`;
    if (b.k === 'feat') return `<a class="blk wide" ${lk}><i data-lucide="${i}"></i><span><small>Projet phare</small><b>${esc(b.a || 'Titre du projet')}</b><small>${esc(b.c)}</small></span><i data-lucide="arrow-up-right" class="ml"></i></a>`;
    if (b.k === 'exp') { const t = h ? 'a' : 'div'; return `<${t} class="blk wide" ${lk}><i data-lucide="${i}"></i><span><small>Expérience</small><b>${esc(b.a || 'Poste')}</b><small>${esc(b.c)}</small></span>${h ? '<i data-lucide="arrow-up-right" class="ml"></i>' : ''}</${t}>`; }
    return `<a class="blk" ${lk}><i data-lucide="${i}"></i><span>${esc(b.a || n)}</span></a>`;
  };
  return `<div class="kard th-${c.theme}" style="--ac:${a};--on:${onC(a)}"><div class="in">
  <div class="hd">${av}<h1 class="nm">${esc(c.name || 'Votre nom')}</h1><p class="ti">${esc([c.title, c.company].filter(Boolean).join(' · ') || 'Titre · Entreprise')}</p>
  ${c.city ? `<p class="ct"><i data-lucide="map-pin"></i>${esc(c.city)}</p>` : ''}${c.avail ? `<div><span class="bdg"><b></b>${esc(c.avail)}</span></div>` : ''}${c.bio ? `<p class="bio">${esc(c.bio)}</p>` : ''}</div>
  <button class="act pri" data-act="vcf"><i data-lucide="download"></i><span>Enregistrer le contact</span></button>
  <div class="acts">${acts}</div><div class="blks ${c.layout}">${c.blocks.map(blk).join('')}</div>
  ${pub ? '<a class="sig" href="#" data-act="new">Créé avec Kart • Créer ma propre carte</a>' : ''}</div></div>`;
}

/* ---------- vCard 3.0 ---------- */
function vcard(c) {
  const p = c.name.trim().split(/\s+/), l = p.length > 1 ? p.pop() : '', f = p.join(' '), v = s => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${v(l)};${v(f)};;;`, `FN:${v(c.name || 'Contact')}`];
  if (c.company) L.push('ORG:' + v(c.company)); if (c.title) L.push('TITLE:' + v(c.title));
  if (c.phone) L.push('TEL;TYPE=CELL:' + c.phone); if (c.email) L.push('EMAIL;TYPE=INTERNET:' + c.email);
  if (url(c.site)) L.push('URL:' + url(c.site)); if (c.city) L.push('ADR;TYPE=WORK:;;;' + v(c.city) + ';;;'); if (c.bio) L.push('NOTE:' + v(c.bio));
  L.push('END:VCARD'); return L.join('\r\n');
}
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\W+/g, '');
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

/* ---------- Avatar : miniature WebP 110 x 110 ---------- */
async function shrink(file) {
  const b = await createImageBitmap(file), s = Math.min(b.width, b.height), cv = document.createElement('canvas');
  cv.width = cv.height = 110; cv.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 110, 110);
  return cv.toDataURL('image/webp', .65);
}

/* ---------- QR Code (matrice qrcode.js, rendu maison) ---------- */
function mat(t) { const o = new QRCode(document.createElement('div'), { text: t, width: 8, height: 8, correctLevel: QRCode.CorrectLevel.L })._oQRCode; return { n: o.getModuleCount(), d: (r, c) => o.isDark(r, c) }; }
function qrCv(t, px, fg) {
  const m = mat(t), k = Math.max(2, Math.round(px / m.n)), cv = document.createElement('canvas'); cv.width = cv.height = m.n * k;
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = fg;
  for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.d(r, c)) x.fillRect(c * k, r * k, k, k);
  return cv;
}
const qc = c => lum(hex(c.accent)) > .5 ? '#09090B' : hex(c.accent);
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const T = (x, s, X, Y, f, col, al = 1, w, a = 'center') => { x.font = f; x.fillStyle = col; x.globalAlpha = al; x.textAlign = a; x.fillText(s, X, Y, w); x.globalAlpha = 1; };
function qrPng(c) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 1000; cv.height = 1120;
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 1120); rr(x, 24, 24, 952, 1072, 48); x.strokeStyle = '#E4E4E7'; x.lineWidth = 3; x.stroke();
  x.imageSmoothingEnabled = false; x.drawImage(qrCv(shareFor(c), 800, qc(c)), 100, 100, 800, 800);
  T(x, 'Scanner ma Kart', 500, 1010, '600 44px Inter,sans-serif', '#09090B'); T(x, c.name, 500, 1062, '400 28px Inter,sans-serif', '#71717A', 1, 800); return cv;
}
function qrSvg(c) {
  const m = mat(shareFor(c)), p = 4, s = m.n + 2 * p; let d = '';
  for (let r = 0; r < m.n; r++) for (let k = 0; k < m.n; k++) if (m.d(r, k)) d += `M${k + p} ${r + p}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s + 5}" width="1000"><rect width="${s}" height="${s + 5}" fill="#fff"/><path d="${d}" fill="${qc(c)}"/><text x="${s / 2}" y="${s + 2.8}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="2.2" font-weight="600" fill="#09090B">Scanner ma Kart</text></svg>`;
}

/* ---------- Kit réseautage : fond d'écran, visio, signature ---------- */
const LOCK = {
  carbon: { bg: ['#09090B', '#18181B'], card: '#141417', tx: '#FAFAFA', ln: 'rgba(255,255,255,.14)' },
  sand: { bg: ['#F7F4EF', '#EDE5D6'], card: '#FFFFFF', tx: '#1C1917', ln: 'rgba(180,83,9,.35)' },
  night: { bg: ['#0F172A', '#1E1B4B'], card: 'rgba(255,255,255,.08)', tx: '#F8FAFC', ln: 'rgba(255,255,255,.22)' }
};
function grid(x, w, h, col, step) { x.strokeStyle = col; x.globalAlpha = .04; x.lineWidth = 1; for (let i = 0; i <= w; i += step) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j <= h; j += step) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } x.globalAlpha = 1; }
function drawLock(cv, c) {
  const x = cv.getContext('2d'), P = LOCK[K.lock], a = hex(c.accent); cv.width = 1080; cv.height = 1920;
  let g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  g = x.createRadialGradient(540, 0, 0, 540, 0, 700); g.addColorStop(0, a + '33'); g.addColorStop(1, a + '00'); x.fillStyle = g; x.fillRect(0, 0, 1080, 620);
  grid(x, 1080, 620, P.tx, 60);                                   // zone horloge : 0 à 620 px, volontairement épurée
  x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 60; x.shadowOffsetY = 20; rr(x, 150, 660, 780, 960, 48); x.fillStyle = P.card; x.fill(); x.restore();
  rr(x, 150, 660, 780, 960, 48); x.strokeStyle = P.ln; x.lineWidth = 1.5; x.stroke();
  T(x, c.name || 'Votre nom', 540, 752, '700 44px Inter,sans-serif', P.tx, 1, 700);
  T(x, c.title, 540, 800, '400 26px Inter,sans-serif', P.tx, .75, 700);
  const bt = [c.company, c.city].filter(Boolean).join(' · ');
  if (bt) { x.font = '500 20px Inter,sans-serif'; const w = Math.min(x.measureText(bt).width + 48, 700); rr(x, 540 - w / 2, 826, w, 44, 22); x.fillStyle = a; x.globalAlpha = .16; x.fill(); x.globalAlpha = 1; T(x, bt, 540, 856, '500 20px Inter,sans-serif', P.tx, .9, 650); }
  rr(x, 292, 900, 496, 496, 32); x.fillStyle = '#fff'; x.fill(); x.imageSmoothingEnabled = false; x.drawImage(qrCv(shareFor(c), 440, '#09090B'), 320, 928, 440, 440);
  x.fillStyle = P.tx; x.globalAlpha = .15; x.fillRect(250, 1470, 580, 1.5); x.globalAlpha = 1;
  T(x, 'Scanner pour enregistrer le contact', 540, 1544, '500 24px Inter,sans-serif', P.tx, .8);
  T(x, 'Kart', 540, 1820, '600 26px Inter,sans-serif', P.tx, .5);
}
function drawVisio(cv, c) {
  const x = cv.getContext('2d'), warm = K.vis === 'warm', a = hex(c.accent), ac = lum(a) < .15 ? '#E4E4E7' : a; cv.width = 1920; cv.height = 1080;
  const g = x.createRadialGradient(960, 540, 100, 960, 540, 1200); g.addColorStop(0, warm ? '#292524' : '#18181B'); g.addColorStop(1, warm ? '#1C1917' : '#09090B'); x.fillStyle = g; x.fillRect(0, 0, 1920, 1080);
  grid(x, 1920, 1080, '#fff', 120);                               // zone centrale 350 à 1570 px : aucun élément
  rr(x, 72, 72, 540, 210, 28); x.fillStyle = 'rgba(24,24,27,.85)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1.5; x.stroke();
  rr(x, 100, 100, 154, 154, 18); x.fillStyle = '#fff'; x.fill(); x.imageSmoothingEnabled = false; x.drawImage(qrCv(shareFor(c), 138, '#09090B'), 108, 108, 138, 138);
  T(x, c.name || 'Votre nom', 282, 140, '700 28px Inter,sans-serif', '#FAFAFA', 1, 300, 'left');
  T(x, c.title, 282, 172, '400 18px Inter,sans-serif', '#FAFAFA', .75, 300, 'left');
  T(x, [c.company, c.city].filter(Boolean).join(' · '), 282, 200, '400 16px Inter,sans-serif', '#FAFAFA', .55, 300, 'left');
  T(x, 'Scanner ma Kart', 282, 240, '600 15px Inter,sans-serif', ac, 1, 300, 'left');
}
function sig(c) {
  const a = hex(c.accent), im = /^https?:\/\//.test(c.avatar) ? `<td style="padding-right:14px;vertical-align:top"><img src="${esc(c.avatar)}" width="64" height="64" alt="" style="border-radius:32px;display:block"></td>` : '';
  return `<table cellpadding="0" cellspacing="0" style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#09090B"><tr>${im}<td style="border-left:3px solid ${a};padding-left:14px"><div style="font-size:16px;font-weight:bold">${esc(c.name)}</div><div style="color:#52525B;padding-top:2px">${esc([c.title, c.company].filter(Boolean).join(' · '))}</div><div style="padding-top:8px;color:#3F3F46">${[c.phone && esc(c.phone), c.email && `<a href="mailto:${esc(c.email)}" style="color:#3F3F46;text-decoration:none">${esc(c.email)}</a>`].filter(Boolean).join(' | ')}</div><div style="padding-top:4px"><a href="${esc(shareFor(c))}" style="color:${a};text-decoration:none;font-weight:bold">Ma carte Kart</a></div></td></tr></table>`;
}
let qt; const qrUpd = () => { clearTimeout(qt); qt = setTimeout(drawKit, 220); };
async function drawKit() {
  if (tab !== 'qr' || !$('#cq')) return; const c = C(); $('#sg').innerHTML = sig(c);
  await Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(w + ' 20px Inter')));
  try {
    const q = qrPng(c), cq = $('#cq'); cq.width = q.width; cq.height = q.height; cq.getContext('2d').drawImage(q, 0, 0);
    drawLock($('#cl'), c); drawVisio($('#cv'), c);
  } catch (e) { toast('Lien trop long pour le QR Code : réduisez le contenu de la carte.'); }
}

/* ---------- Studio : panneaux d'édition ---------- */
const F = (l, f, o = {}) => `<label class="lbl">${l}</label>` + (o.ta
  ? `<textarea class="fld" rows="3" data-f="${f}" maxlength="${o.m || 200}">${esc(C()[f])}</textarea>`
  : `<input class="fld" data-f="${f}" value="${esc(C()[f])}" ${o.ph ? `placeholder="${o.ph}"` : ''} ${o.l ? `list="${o.l}"` : ''} ${o.t ? `type="${o.t}"` : ''}>`);
const brow = (b, i, all) => `<div class="brow"><div class="flex items-center gap-1"><i data-lucide="${KINDS[b.k][1]}"></i><b class="text-sm flex-1" style="margin-left:6px">${KINDS[b.k][0]}</b><button class="ic" data-mv="${i}:-1" aria-label="Monter le bloc" ${i === 0 ? 'disabled' : ''}><i data-lucide="chevron-up"></i></button><button class="ic" data-mv="${i}:1" aria-label="Descendre le bloc" ${i === all.length - 1 ? 'disabled' : ''}><i data-lucide="chevron-down"></i></button><button class="ic" data-del="${i}" aria-label="Supprimer le bloc"><i data-lucide="trash-2"></i></button></div>
<input class="fld" data-b="${i}" data-k="a" value="${esc(b.a)}" placeholder="${b.k === 'feat' ? 'Titre du projet' : b.k === 'exp' ? 'Poste occupé' : b.k === 'pay' ? 'Wave ou Orange Money' : 'Libellé'}">
<input class="fld" data-b="${i}" data-k="b" value="${esc(b.b)}" placeholder="${b.k === 'pay' ? 'Numéro marchand ou téléphone' : b.k === 'exp' ? 'Lien (facultatif)' : 'https://'}">
${b.k === 'feat' || b.k === 'exp' ? `<input class="fld" data-b="${i}" data-k="c" value="${esc(b.c)}" placeholder="${b.k === 'exp' ? 'Entreprise · 2022 - 2025' : 'Sous-titre'}">` : ''}</div>`;
const opts = (arr, v) => arr.map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('');
const TITLES = { id: ['01', 'Identité et contact', 'Ce que vos contacts voient en premier.'], bl: ['02', 'Liens et blocs', 'Réseaux, projet phare et paiement.'], ds: ['03', 'Design et thème', 'Le style de votre carte.'], qr: ['04', 'QR Code et kit pro', 'Des exports prêts à partager.'] };
const head = t => `<div class="pn-head"><p class="mono">${TITLES[t][0]} / ${TITLES[t][1]}</p><h2>${TITLES[t][2]}</h2></div>`;
const grp = (t, b) => `<section class="grp"><div class="h3">${t}</div>${b}</section>`;
const PANES = {
  id: () => { const c = C(); return `<datalist id="cities">${CITIES.map(v => `<option value="${v}">`).join('')}</datalist>
${grp('Carte', F('Nom de la carte (usage interne)', 'label'))}
${grp('Photo', `<label class="lbl">URL d'une image publique (incluse dans le lien)</label><input class="fld" data-f="avatar" placeholder="LinkedIn, GitHub, Gravatar" value="${esc(c.avatar)}">
<label class="lbl">Photo locale (cet appareil uniquement)</label><div class="flex gap-2"><label class="btn cursor-pointer shrink-0"><i data-lucide="upload"></i>Importer<input id="file" type="file" accept="image/*" hidden></label>${c.photo ? '<button class="btn" data-act="rmphoto"><i data-lucide="trash-2"></i>Retirer</button>' : ''}</div>
<p class="hint">Seule l'URL d'image est incluse dans le lien partagé, ce qui le garde court. Une photo importée reste sur cet appareil : elle sert à l'aperçu et n'apparaît pas sur la carte publique. Sans URL, vos initiales sont affichées aux visiteurs.</p>`)}
${grp('Identité', `${F('Nom complet', 'name')}<div class="grid grid-cols-2 gap-3"><div>${F('Titre / Poste', 'title')}</div><div>${F('Entreprise', 'company')}</div></div>
${F('Ville', 'city', { l: 'cities' })}${F('Courte bio', 'bio', { ta: 1, m: 240 })}
<label class="lbl">Disponibilité</label><select class="fld" data-f="avail">${opts(AVAIL.map(v => [v, v || 'Aucun badge']), c.avail)}</select>`)}
${grp('Contact', `${F('Téléphone', 'phone', { t: 'tel' })}${F('E-mail', 'email', { t: 'email' })}${F('Site web', 'site')}
${F('Numéro WhatsApp (avec indicatif)', 'wa', { ph: '+221…' })}${F('Message d\'accroche WhatsApp', 'waMsg', { ta: 1 })}${F('Lieu pour Google Maps', 'maps', { ph: 'Par défaut : entreprise et ville' })}`)}`; },
  bl: () => { const chip = ([k, [n, i]]) => `<button class="chip" data-add="${k}"><i data-lucide="${i}"></i>${n}</button>`, E = Object.entries(KINDS), mk = t => E.filter(([k]) => (k === 'feat' || k === 'exp') === t).map(chip).join('');
    return `${grp('Disposition', `<div>${[['list', 'list', 'Liste épurée'], ['bento', 'layout-grid', 'Grille Bento']].map(([k, i, l]) => `<button class="chip ${C().layout === k ? 'sel' : ''}" data-lay="${k}"><i data-lucide="${i}"></i>${l}</button>`).join('')}</div>`)}
${grp('Blocs (' + C().blocks.length + '/24)', C().blocks.map(brow).join('') || '<p class="hint" style="margin:0">Aucun bloc pour le moment.</p>')}
${grp('Ajouter', `<label class="lbl" style="margin-top:6px">Projets et expériences : ajoutez-en autant que vous voulez</label><div>${mk(true)}</div><label class="lbl">Réseaux, portfolio et paiement</label><div>${mk(false)}</div><p class="hint">Utilisez les flèches d'un bloc pour changer son ordre sur la carte.</p>`)}`; },
  ds: () => `${grp('Thème', `<div class="grid grid-cols-2 gap-2">${Object.entries(THEMES).map(([k, [n, ac, sw]]) => `<button class="thm ${C().theme === k ? 'sel' : ''}" data-theme="${k}"><span class="sw" style="--d:${sw};--a:${ac}"></span><span>${n}</span></button>`).join('')}</div>`)}
${grp('Couleur d\'accent', `<div class="flex items-center gap-3"><input type="color" class="clr" data-f="accent" value="${hex(C().accent)}"><p class="hint" style="margin:0">Boutons, icônes, carte de paiement et QR Code.</p></div>`)}`,
  qr: () => `${grp('QR Code', `<div class="flex gap-4 items-center"><canvas id="cq" class="cv" style="width:130px"></canvas><div class="grid gap-2"><button class="btn" data-act="dlqr"><i data-lucide="download"></i>PNG</button><button class="btn" data-act="dlsvg"><i data-lucide="download"></i>SVG</button></div></div>`)}
${grp('Fond d\'écran smartphone (1080 × 1920)', `<select class="fld" data-q="lock">${opts([['carbon', 'Carbone mat'], ['sand', 'Sable & Or'], ['night', 'Dégradé nuit']], K.lock)}</select>
<div class="flex gap-4 items-end mt-3"><canvas id="cl" class="cv" style="width:150px"></canvas><button class="btn" data-act="dll"><i data-lucide="download"></i>PNG</button></div>`)}
${grp('Arrière-plan visio (1920 × 1080)', `<div class="grid grid-cols-2 gap-3 items-center"><select class="fld" data-q="vis">${opts([['dark', 'Carbone profond'], ['warm', 'Teinte chaude']], K.vis)}</select><label class="text-sm flex gap-2 items-center"><input type="checkbox" data-q="mirror" ${K.mirror ? 'checked' : ''}>Mode Miroir (aperçu caméra)</label></div>
<canvas id="cv" class="cv mt-3 ${K.mirror ? 'mir' : ''}" style="width:100%"></canvas><button class="btn mt-3" data-act="dlv"><i data-lucide="download"></i>PNG</button>`)}
${grp('Signature e-mail', `<div id="sg" class="sgb"></div><button class="btn dark mt-3" data-act="sig"><i data-lucide="copy"></i>Copier la signature HTML</button>`)}`
};
let lastTab = null;
function movePill() { const o = $('#tbs .on'), p = $('#pill'); if (o && o.offsetWidth) { p.style.left = o.offsetLeft + 'px'; p.style.width = o.offsetWidth + 'px'; } }
function renderEd() {
  const tb = $('#tbs');
  if (!tb.children.length) { tb.innerHTML = [['id', 'user', 'Identité & Contact'], ['bl', 'layout-grid', 'Liens & Blocs'], ['ds', 'palette', 'Design & Thème'], ['qr', 'qr-code', 'QR Code & Kit Pro']].map(([k, i, l]) => `<button class="tb" data-tab="${k}"><i data-lucide="${i}"></i>${l}</button>`).join(''); }
  [...tb.children].forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#pane').innerHTML = head(tab) + PANES[tab](); icons(); movePill(); if (tab === 'qr') { drawKit(); shorten().then(s => { if (s) qrUpd(); }); }   // QR Code construit sur le lien court
  if (lastTab && lastTab !== tab && !RM) $('#pane').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EZ });
  lastTab = tab;
}
const HALO = { paper: 'rgba(161,161,170,.35)', obsidian: 'rgba(99,102,241,.35)', sand: 'rgba(245,158,11,.38)', glass: 'rgba(129,140,248,.5)', edit: 'rgba(214,167,122,.4)', brut: 'rgba(255,77,0,.3)' };
const halo = t => document.documentElement.style.setProperty('--hc', HALO[t]);
let lastInner = '';
function renderPv() {
  const h = kard(C(), false), m = h.match(/^<div class="([^"]*)" style="([^"]*)">/), inner = h.slice(m[0].length), k = $('#phone .kard');
  halo(C().theme);
  // Même contenu : on ne change que thème et accent, les transitions CSS font le reste
  if (k && inner === lastInner) { k.className = m[1]; k.setAttribute('style', m[2]); } else { $('#phone').innerHTML = h; lastInner = inner; }
  $('#dots').innerHTML = Object.entries(THEMES).map(([k, [n, , sw]]) => `<button class="dot ${C().theme === k ? 'on' : ''}" data-theme="${k}" title="${n}" aria-label="${n}" style="--d:${sw}"></button>`).join('');
  icons(); updShare();
}
// Zone de partage : lien affiché, longueur, bouton de raccourcissement
function updShare() {
  const i = $('#lnk'); if (!i) return;
  const l = shareURL(), s = !!(SH && SH.long === l), v = s ? SH.short : l;
  i.value = v; $('#lninfo').textContent = v.length + ' caractères'; $('#shbtn').style.display = s ? 'none' : '';
}
const fillSel = () => { $('#sel').innerHTML = S.cards.map((c, i) => `<option value="${i}" ${i === S.cur ? 'selected' : ''}>${esc(c.label || 'Carte ' + (i + 1))}</option>`).join(''); };
const renderAll = () => { fillSel(); renderEd(); renderPv(); };
const upd = () => { save(); renderPv(); fillSel(); if (tab === 'qr') qrUpd(); };
function openStudio() { show('studio'); renderAll(); }
function startNew() { if (S.saved && S.cards.length < 3) { S.cards.push(blank()); S.cur = S.cards.length - 1; save(); } openStudio(); }
function renderLanding() { const c = S.cards[S.cur] || demo(); $('#lpv').innerHTML = kard(c, false); halo(c.theme); $('#resume').classList.toggle('hidden', !S.saved); icons(); stagger($('#lpv')); }
async function copyLink(t) {
  // Raccourcit d'abord (is.gd), puis copie ; en cas d'échec, le lien complet est copié
  const s = await shorten(), u = s || shareCur();
  if (!s) toast(navigator.onLine === false ? 'Hors connexion : lien complet copié' : 'Raccourcisseur indisponible : lien complet copié');
  try { await navigator.clipboard.writeText(u); toast('Lien Kart copié'); tick(t); }
  catch (e) { modal(`<h3 class="font-semibold text-lg">Votre lien Kart</h3><input class="fld mt-3" readonly value="${esc(u)}" onfocus="this.select()"><div class="flex justify-end mt-4"><button class="btn dark" data-act="close">Fermer</button></div>`); }
}

/* ---------- Actions ---------- */
const blobOf = cv => new Promise(r => cv.toBlob(r, 'image/png'));
const ACT = {
  vcf: () => { const c = cur(), p = c.name.trim().split(/\s+/); dl(new Blob([vcard(c)], { type: 'text/vcard;charset=utf-8' }), `Kart_${slug(p[0] || 'Contact')}${p.length > 1 ? '_' + slug(p[p.length - 1]) : ''}.vcf`); toast('Contact téléchargé'); },
  copy: t => navigator.clipboard.writeText(t.dataset.v).then(() => { toast('Numéro copié'); tick(t, '.ml'); }, () => toast('Copie impossible')),
  link: copyLink, close: closeModal, start: startNew, resume: openStudio,
  full: () => modal(kard(C(), 'full'), true),
  rmphoto: () => { C().photo = ''; save(); renderEd(); renderPv(); },
  short: async t => {
    if (navigator.onLine === false) return toast('Hors connexion : raccourcissement impossible');
    t.disabled = true;
    const s = await shorten(); t.disabled = false;
    if (!s) return toast('Raccourcissement impossible, réessayez plus tard');
    try { await navigator.clipboard.writeText(s); toast('Lien raccourci et copié'); } catch (e) { toast('Lien raccourci'); }
  },
  home: () => { renderLanding(); show('landing'); },
  new: () => { history.replaceState(null, '', location.pathname); document.documentElement.classList.remove('vis'); PUB = null; closeModal(); startNew(); },
  newcard: () => { if (S.cards.length >= 3) return toast('Trois cartes maximum'); S.cards.push(blank()); S.cur = S.cards.length - 1; save(); renderAll(); },
  delcard: () => S.cards.length < 2 ? toast('Gardez au moins une carte') : modal(`<h3 class="font-semibold text-lg">Supprimer cette carte ?</h3><p class="text-sm text-zinc-500 mt-2">« ${esc(C().label)} » sera retirée de cet appareil.</p><div class="flex justify-end gap-2 mt-5"><button class="btn" data-act="close">Annuler</button><button class="btn dark" data-act="delok">Supprimer</button></div>`),
  delok: () => { S.cards.splice(S.cur, 1); S.cur = 0; save(); closeModal(); renderAll(); },
  dlqr: async () => dl(await blobOf(qrPng(C())), 'Kart_QR.png'),
  dlsvg: () => dl(new Blob([qrSvg(C())], { type: 'image/svg+xml' }), 'Kart_QR.svg'),
  dll: async () => dl(await blobOf($('#cl')), 'Kart_Lockscreen.png'),
  dlv: async () => dl(await blobOf($('#cv')), 'Kart_Visio.png'),
  sig: t => navigator.clipboard.writeText(sig(C())).then(() => { toast('Signature HTML copiée'); tick(t); }, () => toast('Copie impossible'))
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-tab],[data-theme],[data-add],[data-del],[data-lay],[data-go],[data-mv]'); if (!t) return;
  const d = t.dataset, c = S.cards.length && C();
  if (d.act) { if (t.tagName === 'A') e.preventDefault(); Promise.resolve().then(() => ACT[d.act](t)).catch(() => toast('Action impossible, veuillez réessayer')); }
  else if (d.go) $('#studio').dataset.pane = d.go;
  else if (d.tab) { tab = d.tab; renderEd(); }
  else if (d.theme) { c.theme = d.theme; c.accent = THEMES[d.theme][1]; upd(); renderEd(); }
  else if (d.lay) { flip(() => { c.layout = d.lay; upd(); }); renderEd(); }
  else if (d.add) { if (c.blocks.length >= 24) return toast('24 blocs maximum'); c.blocks.push({ k: d.add, a: KINDS[d.add][0].split(' ')[0] === 'Paiement' ? 'Wave' : '', b: '', c: '' }); upd(); renderEd(); }
  else if (d.mv !== undefined) { const [i, dr] = d.mv.split(':').map(Number), j = i + dr; if (j >= 0 && j < c.blocks.length) { flip(() => { [c.blocks[i], c.blocks[j]] = [c.blocks[j], c.blocks[i]]; upd(); }); renderEd(); } }
  else if (d.del !== undefined) { c.blocks.splice(+d.del, 1); upd(); renderEd(); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.f) { C()[d.f] = t.value; upd(); } else if (d.b !== undefined) { C().blocks[+d.b][d.k] = t.value; upd(); }
});
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'file' && t.files[0]) { try { C().photo = await shrink(t.files[0]); renderEd(); upd(); } catch (er) { toast('Image illisible'); } }
  else if (d.q) { K[d.q] = t.type === 'checkbox' ? t.checked : t.value; d.q === 'mirror' ? $('#cv').classList.toggle('mir', K.mirror) : drawKit(); }
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
$('#sel').addEventListener('change', e => { S.cur = +e.target.value; save(); renderAll(); });

/* ---------- Routage : studio créateur ou carte publique (#k=...) ---------- */
// Visiteur : lecture seule, le localStorage du visiteur n'est jamais modifié.
function route() {
  PUB = null; const raw = getK(), root = document.documentElement;
  if (raw !== null) {
    root.classList.add('vis');
    let c = null;
    try { c = unpack(JSON.parse(LZString.decompressFromEncodedURIComponent(raw))); } catch (e) { }
    if (c) {
      PUB = c; document.title = (c.name || 'Kart') + ' — Kart';
      try { $('#public').innerHTML = kard(c, 'pub'); show('public'); icons(); stagger($('#public')); } catch (e) { toast('Affichage partiel de la carte'); show('public'); }
    } else {
      $('#public').innerHTML = `<div class="kard th-paper" style="--ac:#09090B;--on:#fff"><div class="in" style="text-align:center;padding-top:80px"><i data-lucide="unlink" style="width:32px;height:32px;margin:0 auto 16px;color:var(--mu)"></i><h1 class="nm">Carte introuvable</h1><p class="ti" style="margin:8px 0 24px">Ce lien est incomplet ou n'est plus valide.</p><button class="btn dark" data-act="new">Créer ma propre carte</button></div></div>`;
      document.title = 'Kart'; show('public'); icons();
    }
    return;
  }
  root.classList.remove('vis'); document.title = 'Kart — Carte de visite digitale'; renderLanding(); show('landing');
}
function boot() {
addEventListener('hashchange', route);
load();
route();                                                        // mode visiteur ou landing, avant toute décoration
document.querySelectorAll('[data-logo]').forEach(e => e.innerHTML = LOGO(+e.dataset.logo));
document.querySelectorAll('.phone').forEach(p => p.insertAdjacentHTML('afterbegin', CHROME));
clk(); setInterval(clk, 20000);
// Halos lumineux derrière le hero et les aperçus (teinte liée au thème actif)
$('#landing').insertAdjacentHTML('afterbegin', '<div class="halo big"></div>');
const lw = $('#lpv').closest('.phone').parentElement; lw.style.position = 'relative'; lw.insertAdjacentHTML('afterbegin', '<div class="halo"></div>');
$('#pv').insertAdjacentHTML('afterbegin', '<div class="halo"></div>');
// Inclinaison 3D et reflet spéculaire qui suit le curseur (desktop)
if (!RM && matchMedia('(hover:hover)').matches) document.querySelectorAll('.phone').forEach(p => {
  p.addEventListener('pointermove', e => { const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; p.style.setProperty('--ry', (x - .5) * 10 + 'deg'); p.style.setProperty('--rx', (.5 - y) * 8 + 'deg'); p.style.setProperty('--mx', x * 100 + '%'); p.style.setProperty('--my', y * 100 + '%'); p.classList.add('tilt'); });
  p.addEventListener('pointerleave', () => { p.style.setProperty('--rx', '0deg'); p.style.setProperty('--ry', '0deg'); p.classList.remove('tilt'); });
});
addEventListener('resize', movePill); document.fonts.ready.then(movePill);
landingFx();
}
// Landing : QR Code décoratif réel, révélation au défilement, halo qui suit le curseur
function landingFx() {
  try {
    const cv = $('#lpqr'), m = mat(location.origin + location.pathname), x = cv.getContext('2d'), k = cv.width / m.n;
    x.fillStyle = '#FAFAFA';
    for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.d(r, c)) x.fillRect(c * k + .6, r * k + .6, k - 1.2, k - 1.2);
  } catch (e) { }
  const rv = [...document.querySelectorAll('#landing .rv')];
  if (!RM && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('rv-on');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
    rv.forEach((e, i) => { e.style.setProperty('--k', i % 4); io.observe(e); });
  }
  if (matchMedia('(hover:hover)').matches) document.querySelectorAll('.bt').forEach(b => b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', e.clientX - r.left + 'px'); b.style.setProperty('--my', e.clientY - r.top + 'px'); }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
