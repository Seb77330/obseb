/* MESA : page Sortie (source navigateur OBS, aperçus régie et invités) */
'use strict';
/* Sécurité : seules les adresses https (ou un fichier choisi dans la régie) s'affichent ; jamais javascript: ni autre chose */
const lienSur = u => (typeof u === 'string' && /^(https:\/\/|blob:|data:image\/(png|jpe?g|gif|webp|avif);)/i.test(u.trim())) ? u.trim() : '';

const Q = queryParams();
const PREVIEW = Q.has('preview');
const SON_VIDEO = PREVIEW && Q.get('sonvideo') === '1';   // la régie entend les vidéos des scènes (rien de plus ne part dans le live)           // aperçu léger : basse qualité, sans son
const DEMO = parseInt(Q.get('demo') || '0', 10); // tuiles factices pour tester la mise en page
/* l'ancienne scène « Partage » n'existe plus : ce qui est partagé s'affiche dans les scènes de caméras */
const SCENE_FORCEE = Q.get('scene') === 'partage' ? 'live' : Q.get('scene');
const VERTICAL = Q.get('format') === 'vertical';
const LARG = VERTICAL ? SCENE_VW : SCENE_W, HAUT = VERTICAL ? SCENE_VH : SCENE_H;
if (VERTICAL) document.body.classList.add('vertical');
/* « Je garde mon OBS » : les caméras seules sur fond transparent, l'habillage reste dans OBS */
if (Q.get('decor') === '0') document.body.classList.add('sans-decor');
if (VERTICAL && Q.get('zones')) addEventListener('DOMContentLoaded', () => {
  const z = document.createElement('div'); z.id = 'zones-sures';
  z.innerHTML = `<div style="left:0;right:0;top:0;height:${SURES_V.haut}px">Profil et spectateurs<br>(TikTok, Instagram)</div>
    <div style="left:0;right:0;top:${SURES_V.bas}px;bottom:0">Commentaires et cadeaux</div>
    <div style="right:0;width:${SURES_V.droite}px;top:${SURES_V.bas - 420}px;height:420px;font-size:16px">Boutons</div>`;
  ($('#scale') || document.body).appendChild(z);
});
const session = lireSession();
/* OBS change seulement le « #… » quand on passe à un autre live : sans rechargement, la page gardait l'ancien live (titre, look, salle) */
addEventListener('hashchange', () => location.reload());

const $ = s => document.querySelector(s);
const tuiles = new Map();   // id -> { el, iframe, niveau, ecran }
let etat = null;
let hote = null, ecouteRegie = null;
/* Un message vient-il de la régie (par ta caméra ou par l'écoute de la salle) ? */
const deRegie = e => !!e.source && ((hote && e.source === hote.iframe?.contentWindow) || (ecouteRegie && e.source === ecouteRegie.contentWindow));

/* ----- Mise à l'échelle 1920x1080 dans la fenêtre ----- */
function echelle() {
  const k = Math.min(innerWidth / LARG, innerHeight / HAUT);
  const el = $('#scale');
  el.style.transform = `translate(${(innerWidth - LARG * k) / 2}px, ${(innerHeight - HAUT * k) / 2}px) scale(${k})`;
}
addEventListener('resize', echelle);
echelle();

if (!session) {
  document.body.innerHTML = '<p style="color:#fff;font:20px Arial;padding:40px">Lien incomplet : ouvre la sortie depuis la régie (bouton « Copier le lien OBS »).</p>';
  throw new Error('Pas de session');
}

const theme = themeComplet(session);
const MUR = plateauDe(theme) === 'mur';   // plateau en un seul écran partagé (voir common.js)
appliquerTheme(theme);
if (theme.pack && theme.packJs) chargerPack(theme.pack, true);
document.querySelectorAll('[data-champ="titre"]').forEach(e => {
  e.textContent = session.titre;
  const n = (session.titre || '').length;
  e.classList.toggle('long', n > 26 && n <= 44);
  e.classList.toggle('tres-long', n > 44);
});
/* Titre toujours entier à l'écran : on réduit la taille s'il déborde (titres longs) */
function ajusterTitres() {
  document.querySelectorAll('.plein .grand-titre').forEach(e => {
    e.style.fontSize = '';
    let taille = parseFloat(getComputedStyle(e).fontSize), max = e.parentElement.clientWidth - 40;
    for (let i = 0; i < 30 && (e.scrollWidth > max || e.offsetHeight > taille * 3.3) && taille > 40; i++) { taille -= 4; e.style.fontSize = taille + 'px'; }
  });
}
addEventListener('load', ajusterTitres);
if (document.fonts) document.fonts.ready.then(ajusterTitres);
// sans nom, la ligne « avec … » de l'intro disparaît (au lieu d'un « avec » tout seul)
document.querySelectorAll('[data-champ="hote"]').forEach(e => { e.textContent = session.hote || ''; if (e.parentElement.classList.contains('hote')) e.parentElement.style.display = session.hote ? '' : 'none'; });
document.querySelectorAll('[data-texte]').forEach(e => e.textContent = texteDe(session, e.dataset.texte));
document.querySelectorAll('[data-champ="handle"]').forEach(e => { e.textContent = session.handle || ''; e.style.display = session.handle ? '' : 'none'; });
$('#logo').innerHTML = logoHTML(theme);
$('#logo').classList.toggle('mesa', !theme.logo && !theme.logoTexte);
$('#logo').classList.toggle('image', !!theme.logo);
/* le même logo, pour les coins du haut : il sort alors du bandeau et se pose sur l'image, comme le logo d'une chaîne */
$('#logo-coin').innerHTML = $('#logo').innerHTML;
$('#logo-coin').classList.toggle('image', !!theme.logo);
$('#logo-coin').classList.toggle('mesa', !theme.logo && !theme.logoTexte);
document.title = `${session.titre} · Sortie`;

/* ----- Tuiles ----- */
/* Aperçus sans caméra : une silhouette au format 16:9, recadrée comme le sera la vraie image */
const TEINTES_DEMO = [42, 205, 268, 152, 14, 322, 186, 96, 232, 28, 292];
function silhouette(i) {
  const h = TEINTES_DEMO[i % TEINTES_DEMO.length], dx = [0, -46, 38, 22, -30, 12, -18, 44, -8, 30, -40][i % 11];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},26%,27%)"/><stop offset="1" stop-color="hsl(${h},32%,12%)"/></linearGradient></defs>`
    + `<rect width="1600" height="900" fill="url(#g)"/><g fill="hsl(${h},24%,43%)" transform="translate(${dx} 0)"><circle cx="800" cy="392" r="122"/><path d="M470 900c0-196 134-326 330-326s330 130 330 326z"/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function creerTuile(id, nom, { ecran = false, demo = false } = {}) {
  if (tuiles.has(id)) return tuiles.get(id);
  const el = document.createElement('div');
  el.className = 'tuile horsantenne' + (demo ? ' demo' : '');
  el.dataset.id = id;
  el.innerHTML = `<div class="attente">${demo ? (ecran ? '' : '') : 'Connexion…'}</div><div class="nom"></div>`;
  if (demo && !ecran) { el.classList.add('silhouette'); el.querySelector('.attente').style.backgroundImage = Q.get('vivant') ? personnage(tuiles.size) : silhouette(tuiles.size); }
  // invité de test : fausse caméra dessinée et animée, toujours marquée « TEST » (même dans le vrai live)
  const faux = !ecran && estFaux(id);
  if (faux) {
    el.classList.add('demo', 'silhouette', 'faux');
    el.querySelector('.attente').textContent = '';
    el.querySelector('.attente').style.backgroundImage = imageFaux(id);
    el.insertAdjacentHTML('beforeend', '<div class="badge-test" title="Invité de test, ajouté depuis la régie">TEST</div>');
  }
  el.querySelector('.nom').textContent = nom || '';
  let iframe = null;
  // aperçu d'un invité : sa propre case ne repasse pas par la salle (un encodage de moins pour son appareil, souvent un téléphone)
  const soiMeme = PREVIEW && !ecran && hashParams().get('moi') === id;
  if (soiMeme) { el.classList.add('soi'); el.querySelector('.attente').textContent = 'Toi'; }
  if (!demo && !faux && !soiMeme) {
    iframe = document.createElement('iframe');
    iframe.allow = IFRAME_ALLOW;
    const nb = etat ? etat.onair.length : 1;
    // Aperçu : l'hôte reste net (flux local), les invités en qualité réduite pour ne pas saturer leur connexion
    const estHote = id === idHote(session) || estCamLocale(id);     // tes caméras passent par ton propre PC
    // aperçus : basse qualité pour tout le monde, toi compris (chaque fenêtre qui te regarde coûte un encodage à ton PC)
    // dans ta régie, ta propre image reste nette (elle ne quitte pas ton PC) ; ailleurs les aperçus restent légers
    const debitApercu = estHote ? (Q.get('preview') === 'regie' ? 5000 : 1500) : (Q.get('preview') === 'regie' ? 900 : (nb > 6 ? 150 : 300));
    const opts = PREVIEW
      // ton propre écran ne quitte pas ton PC : dans ta régie, il s'affiche net (définition d'origine, 8 Mb/s) ;
      // l'écran d'un invité reste léger pour sa connexion
      ? { bitrate: ecran ? (/_ecran\d$/.test(id) && Q.get('preview') === 'regie' ? 8000 : 1500) : debitApercu, noaudio: true, ...(ecran && /_ecran\d$/.test(id) && Q.get('preview') === 'regie' ? { scale: 100, codec: 'h264,vp9' } : {}) }
      // Sortie OBS : ta caméra passe par ton propre PC, donc on peut monter très haut sans coût internet
      // un invité, lui, envoie une copie à chaque fenêtre qui le regarde : 4 Mb/s (1080p net) au lieu de 8, pour que sa connexion tienne
      // scale=100 : la sortie OBS reçoit la définition d'origine (1080p), sans la réduction automatique à la taille de la tuile
      // caméras en H.264 : encodé par la carte graphique de la personne (presque rien pour le processeur), donc pas de ralentissement
      // ni d'image qui se pixelise quand l'ordinateur peine ; repli VP9 si l'appareil ne sait pas. Écrans partagés : VP9, plus net sur du texte
      : { bitrate: ecran ? 10000 : (estHote ? 20000 : 4000), audiobitrate: 128, codec: 'h264,vp9', scale: 100 };   // écrans aussi en H.264 (21/12) : encodé par la carte graphique, plus de saccades à 60 i/s
    iframe.src = urlVoir(session, id, opts);
    iframe.addEventListener('load', () => {
      if (!PREVIEW) ordre(iframe, { getLoudness: true });
      appliquerVolumes();
      const t = tuiles.get(id); if (t) { t.fit = null; appliquerCadre(t); }   // une fenêtre rechargée repart de zéro : on lui redit comment cadrer
    });
    el.appendChild(iframe);
  }
  (ecran ? $('#ecran') : $('#tuiles')).appendChild(el);
  const t = { id, el, iframe, niveau: 0, ecran };
  tuiles.set(id, t);
  return t;
}
/* Sources : partage d'écran (flux vdo.ninja), image, vidéo, page web */
const sourcesEl = new Map();   // clé -> { el, type, ref, video }
function cleSource(src) { return src.type === 'ecran' ? src.ref : src.type + ':' + src.ref; }
function creerSource(src) {
  const cle = cleSource(src);
  if (src.type === 'ecran') {
    const t = creerTuile(src.ref, src.nom || 'Partage', { ecran: true, demo: !!src.demo });
    if (src.demo) {
      const att = t.el.querySelector('.attente');
      // démo : une image de film inventée (img/demo/…) à la place du nom de la source
      const im = Q.get('srcimg') || '';
      if (/^img\/demo\/[\w-]+\.(svg|webp|jpg|png)$/.test(im)) { att.textContent = ''; att.style.background = `#000 url("${im}") center/cover no-repeat`; t.el.classList.add('avec-image'); }
      else att.textContent = src.nom;
      t.el.classList.toggle('jeu', /jeu|console/i.test(src.nom));
    }
    return t;
  }
  if (sourcesEl.has(cle)) return sourcesEl.get(cle);
  const el = document.createElement('div');
  el.className = 'tuile source horsantenne';
  let video = null;
  if (src.type === 'image') {
    // image donnée par un lien, ou fichier choisi dans la régie (il arrive par le canal de la régie)
    const adresse = idFichierSource(src) ? adresseFichier(idFichierSource(src)) : lienSur(src.ref);
    // l'image entière, et la même en flou derrière pour remplir la case (pas de bandes noires)
    const attr = adresse ? `src="${esc(adresse)}"` : '';
    el.innerHTML = `<img class="flou" ${attr} alt="" aria-hidden="true"><img class="nette" ${attr} alt="">`;
    el.classList.add('image');
  }
  else if (src.type === 'video') {
    video = document.createElement('video');
    Object.assign(video, { src: lienSur(src.ref), loop: true, playsInline: true, muted: PREVIEW, autoplay: true });
    video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000';
    el.appendChild(video);
  } else if (src.type === 'web') {
    const lecteur = /^https:\/\/(www\.youtube\.com\/embed|player\.vimeo\.com|www\.dailymotion\.com\/embed|player\.twitch\.tv)\//.test(src.ref);
    const f = document.createElement('iframe'); f.allow = 'autoplay *; fullscreen *; encrypted-media *';
    // sécurité : la page affichée ne peut ni changer l'adresse du live, ni ouvrir de fenêtres, ni lire d'où elle est affichée
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-forms');
    // les lecteurs vidéo (YouTube surtout) refusent de jouer sans savoir sur quel site ils sont (erreur 153) :
    // on leur donne seulement l'adresse du site, jamais celle de la page (qui contient la session)
    f.referrerPolicy = lecteur ? 'strict-origin' : 'no-referrer';
    const refWeb = /^https:\/\//i.test(String(src.ref || '')) ? src.ref : 'about:blank';
    // un lecteur vidéo reste muet dans les aperçus : son son ne part que dans la sortie du live
    f.src = lecteur && PREVIEW ? refWeb + (refWeb.includes('?') ? '&' : '?') + (refWeb.includes('twitch') ? 'muted=true' : refWeb.includes('vimeo') ? 'muted=1' : 'mute=1') : refWeb;
    el.appendChild(f);
    if (!lecteur) {
      // une page web est dessinée comme sur un écran d'ordinateur (1280 px de large), puis réduite à la taille de la case :
      // sinon, dans une petite case, le site passe en affichage « téléphone »
      const LARGEUR_PAGE = 1280;
      const ajuster = () => {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;
        const k = Math.min(1, w / LARGEUR_PAGE);
        Object.assign(f.style, { width: w / k + 'px', height: h / k + 'px', transform: k < 1 ? `scale(${k})` : '', transformOrigin: '0 0' });
      };
      new ResizeObserver(ajuster).observe(el); ajuster();
    }
  }
  $('#ecran').appendChild(el);
  const o = { el, type: src.type, ref: src.ref, video };
  sourcesEl.set(cle, o);
  return o;
}
/* ----- Cadrage de chaque caméra : remplir la case, ou tout voir (sans rien rogner) -----
   « Auto » (par défaut) : on regarde la taille réelle de l'image reçue, sans jamais rien imposer à la caméra.
   Image debout (téléphone tenu à la verticale) : on la montre en entier. Image couchée (16:9, téléphone tourné,
   webcam) : elle remplit la case. Ça suit la rotation pendant le live, pour toutes les caméras, invités compris. */
const CSS_VOIR = ':root{--fit-style:contain!important}video{object-fit:contain!important}';
const CSS_REMPLIR = ':root{--fit-style:cover!important}video{object-fit:cover!important}';
/* Webcams sombres : éclaircies à l'affichage (le facteur est mesuré dans les coulisses de la personne) */
function majEclat() {
  const e = etat && etat.eclairer === true && etat.eclat || {};   // seulement si la régie l'a demandé
  for (const t of tuiles.values()) {
    if (t.ecran || !t.iframe) continue;
    const f = filtreEclat(facteurEclatSur(e[t.id]));
    if (t.iframe.style.filter !== f) t.iframe.style.filter = f;
  }
}
setInterval(majEclat, 1000);   // une image qui vient d'arriver reçoit son filtre
function modeCadre(id) { const m = etat && etat.cadre && etat.cadre[id]; return m === 'voir' || m === 'remplir' ? m : 'auto'; }
function appliquerCadre(t) {
  if (t && !t.ecran && estFaux(t.id)) { t.el.dataset.cadre = modeCadre(t.id); return; }
  if (!t || t.ecran || !t.iframe) return;
  const m = modeCadre(t.id);
  const voir = m === 'voir' || (m === 'auto' && !!t.res && t.res.h > t.res.w * 1.05);
  t.el.classList.toggle('tout-voir', voir);
  if (t.fit === voir) return;
  t.fit = voir;
  ordre(t.iframe, { style: voir ? CSS_VOIR : CSS_REMPLIR });
}
// la taille de l'image reçue, demandée à chaque fenêtre toutes les 1,5 s (elle change quand on tourne le téléphone)
setInterval(() => { for (const t of tuiles.values()) if (t.iframe && !t.ecran) ordre(t.iframe, { getStats: true, streamID: t.id }); }, 1500);
function lireTaille(stats) {
  if (!stats || typeof stats !== 'object') return null;
  const cherche = o => {
    if (!o || typeof o !== 'object') return null;
    // VDO.Ninja écrit « resolution » ou « Resolution » selon l'endroit des statistiques
    const res = typeof o.resolution === 'string' ? o.resolution : typeof o.Resolution === 'string' ? o.Resolution : '';
    if (res) { const m = res.match(/(\d+)\s*x\s*(\d+)/); if (m && +m[1] && +m[2]) return { w: +m[1], h: +m[2] }; }
    for (const v of Object.values(o)) { if (v && typeof v === 'object') { const r = cherche(v); if (r) return r; } }
    return null;
  };
  return cherche(stats);
}
function supprimerTuile(id) {
  const t = tuiles.get(id);
  if (!t) return;
  t.el.remove();
  tuiles.delete(id);
}
function placer(t, r) {
  if (!r) { t.el.classList.add('horsantenne'); return; }
  Object.assign(t.el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px',
    zIndex: r.z || '', clipPath: r.pts ? `polygon(${r.pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : '' });
  t.el.classList.toggle('decoupee', !!r.pts); t.el.classList.toggle('medaillon', !!r.z);
  t.el.classList.toggle('petite', r.w < 560);
  t.el.classList.toggle('au-bas', r.y + r.h >= HAUT - 4);   // touche le bas de l'écran (caméra plein écran) : le nom remonte au-dessus du bandeau
  // sous-titres posés sur l'image : le nom d'une caméra qui descend jusqu'à eux remonte juste au-dessus
  const ligneST = VERTICAL ? 1166 : document.body.classList.contains('sans-bandeau') ? 850 : 720;
  t.el.classList.toggle('sous-st', r.y + r.h > ligneST + 10);
  t.el.style.setProperty('--st', Math.max(0, r.y + r.h - ligneST) + 'px');
  t.el.classList.remove('horsantenne');
}

/* ----- Scène « Vidéo » : une vidéo, une image ou un lecteur (YouTube…) en plein écran, sans caméras ni bandeau.
   etat.media = { type, ref, nom }, etat.mediaDepuis = l'heure (régie) où la scène a commencé : OBS et les aperçus
   partent du même endroit, et une page OBS rechargée reprend où en est la vidéo. Fin d'une vidéo : la régie est
   prévenue par son aperçu (elle peut enchaîner sur la scène suivante). */
let mediaCle = null, mediaVideo = null, mediaYt = null, mediaYtPause = null;
function gererMediaPlein(st, scene) {
  const box = $('#media-plein'); if (!box) return;
  const m = scene === 'video' && st.media && typeof st.media.ref === 'string' && st.media.ref ? st.media : null;
  box.classList.toggle('cachee', !m);
  const cle = m ? m.type + '|' + m.ref + '|' + (st.mediaDepuis || 0) : null;
  if (cle !== mediaCle) {
    mediaCle = cle; mediaVideo = null; mediaYt = null; mediaYtPause = null; box.innerHTML = '';
    if (m) {
      // le temps passé en pause (bouton Pause de la régie) ne compte pas
      const ecoule = Math.max(0, (maintenantHote() - (+st.mediaDepuis || maintenantHote()) - (+st.mediaDecale || 0) - (st.mediaPause ? maintenantHote() - st.mediaPause : 0)) / 1000);
      if (m.type === 'image') {
        const adresse = idFichierSource(m) ? adresseFichier(idFichierSource(m)) : lienSur(m.ref);
        if (adresse) box.innerHTML = `<img class="flou" src="${esc(adresse)}" alt="" aria-hidden="true"><img class="nette" src="${esc(adresse)}" alt="">`;
      } else if (m.type === 'video') {
        const v = document.createElement('video');
        const adresse = idFichierSource(m) ? adresseFichier(idFichierSource(m)) : lienSur(m.ref);
        if (!adresse) mediaCle = 'attente';   // fichier pas encore arrivé : on réessaie au prochain état
        Object.assign(v, { src: adresse, playsInline: true, muted: PREVIEW && !SON_VIDEO, autoplay: true, preload: 'auto' });
        v.addEventListener('loadedmetadata', () => { if (ecoule > 0.5 && ecoule < (v.duration || 0)) v.currentTime = ecoule; v.play().catch(() => {}); }, { once: true });
        v.addEventListener('ended', () => { if (PREVIEW && window.parent !== window) window.parent.postMessage({ studioSebMediaFin: m.ref }, '*'); });
        box.appendChild(v); mediaVideo = v;
      } else if (m.type === 'web') {
        const lecteur = /^https:\/\/(www\.youtube\.com\/embed|player\.vimeo\.com|www\.dailymotion\.com\/embed|player\.twitch\.tv)\//.test(m.ref);
        const f = document.createElement('iframe');
        f.allow = 'autoplay *; fullscreen *; encrypted-media *';
        f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-forms');
        f.referrerPolicy = lecteur ? 'strict-origin' : 'no-referrer';
        let u = /^https:\/\//i.test(m.ref) ? m.ref : 'about:blank';
        if (lecteur) {
          const sep = () => (u.includes('?') ? '&' : '?');
          if (/youtube\.com/.test(u)) {
            // pas de sous-titres automatiques ni d'annotations : la vidéo telle quelle
            u += sep() + 'autoplay=1&controls=0&rel=0&playsinline=1&cc_load_policy=0&iv_load_policy=3&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
            if (ecoule > 1) u += '&start=' + Math.floor(ecoule);
            const sansSousTitres = () => { try {
              f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'mesa' }), 'https://www.youtube.com');
              f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unloadModule', args: ['captions'], id: 'mesa' }), 'https://www.youtube.com');
              f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unloadModule', args: ['cc'], id: 'mesa' }), 'https://www.youtube.com');
            } catch (e) {} };
            f.addEventListener('load', () => { for (const t of [300, 1000, 2000, 3500, 5000, 8000, 12000, 20000]) setTimeout(sansSousTitres, t); });
          }
          else if (/vimeo/.test(u)) u += sep() + 'autoplay=1';
          else if (/dailymotion/.test(u)) u += sep() + 'autoplay=1';
          if (PREVIEW && !SON_VIDEO) u += /twitch/.test(u) ? sep() + 'muted=true' : /vimeo/.test(u) ? '&muted=1' : '&mute=1';
          // YouTube : l'aperçu de la régie écoute la fin de la vidéo (pour passer tout seul à la scène suivante)
          if (PREVIEW && /youtube\.com/.test(u) && window.parent !== window) {
            let fini = false;
            const ecouter = () => {
              try {
                f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'mesa' }), 'https://www.youtube.com');
                f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: 'mesa' }), 'https://www.youtube.com');
              } catch (e) {}
            };
            const surMessage = e => {
              if (e.source !== f.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
              let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
              const etatYt = d && (d.event === 'onStateChange' ? d.info : d.info && d.info.playerState);
              if (etatYt === 0 && !fini) { fini = true; window.parent.postMessage({ studioSebMediaFin: m.ref }, '*'); }
            };
            addEventListener('message', surMessage);
            f.addEventListener('load', () => { ecouter(); setTimeout(ecouter, 1000); setTimeout(ecouter, 3000); });
            const t = setInterval(() => { if (!f.isConnected) { clearInterval(t); removeEventListener('message', surMessage); } else ecouter(); }, 5000);
          }
        }
        f.src = u;
        box.appendChild(f);
        if (lecteur && /youtube\.com/.test(u)) mediaYt = f;
      }
    }
  }
  if (mediaVideo) {
    mediaVideo.volume = PREVIEW ? 0 : Math.max(0, Math.min(1, st.volMedia ?? 1));
    if (st.mediaPause) { if (!mediaVideo.paused) mediaVideo.pause(); }
    else if (mediaVideo.paused && !mediaVideo.ended) mediaVideo.play().catch(() => {});
  }
  // YouTube : la pause de la régie s'applique aussi ici (lecteur piloté par son API)
  if (mediaYt) {
    const p = !!st.mediaPause;
    if (p !== mediaYtPause) {
      mediaYtPause = p;
      const f = mediaYt, envoi = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: p ? 'pauseVideo' : 'playVideo', args: [], id: 'mesa' }), 'https://www.youtube.com'); } catch (e) {} };
      envoi(); setTimeout(envoi, 600); setTimeout(envoi, 1500);
    }
  }
}

/* ----- Volumes : réglés par la régie, appliqués ici (donc dans OBS) ----- */
function appliquerVolumes() {
  if (!etat) return;
  for (const t of tuiles.values()) {
    if (!t.iframe) continue;
    let v = 0;
    if (!PREVIEW) {
      const visible = sceneCameras(etat.scene) || (etat.scene === 'video' && !!etat.micsVideo);   // pendant une vidéo : micros coupés, sauf si la régie les rouvre
      // ton micro reste ouvert quand c'est une autre de tes caméras qui est à l'écran
      const enDirect = t.ecran ? (partageVisible(etat.scene) && sourcesActives().some(x => x.ref === t.id))
        : (etat.onair.includes(t.id) || (t.id === idHote(session) && etat.onair.some(estCamLocale)));
      v = visible && enDirect ? (etat.vol[t.id] ?? 1) : 0;
      if (etat.muet && etat.muet[t.id]) v = 0;
    }
    v *= t.attenue ? ATTENUATION : 1;   // « Baisser les autres » : quelqu'un d'autre parle
    ordre(t.iframe, { volume: Math.min(1, v) });   // au-dessus de 1 (curseur jusqu'à 200 %), c'est le micro de la personne qui est amplifié à la source
  }
  for (const [cle, o] of sourcesEl) {
    if (!o.video) continue;
    const actif = partageVisible(etat.scene) && sourcesActives().some(x => cleSource(x) === cle);
    o.video.volume = PREVIEW || !actif ? 0 : Math.min(1, etat.vol[cle] ?? 1);
    if (actif && o.video.paused) o.video.play().catch(() => {});
  }
}
/* Ce qui est partagé (écran, image, vidéo, console) s'affiche dans toutes les scènes sauf l'intro et l'outro */
function partageVisible(scene) { return (scene === 'live' || scene === 'watch') && sourcesActives().length > 0; }
function sourcesActives() { return ((etat && etat.sources) || []).filter(x => x && x.actif && x.ref).slice(0, 4); }

/* ----- Le visuel a changé dans la régie (avant le direct) : on se recharge avec le nouveau -----
   Les images importées depuis le PC ne voyagent pas : on garde la nôtre si c'est la même, sinon on la cherche
   dans la liste des lives de ce navigateur (fenêtre d'envoi, aperçus de la régie), sinon on fait sans. */
const VISUEL_ICI = visuelDe(session).v;
function suivreVisuel(vis) {
  if (!vis || typeof vis.v !== 'string' || !vis.o || vis.v === VISUEL_ICI) return false;
  try {   // pas de boucle : une seule tentative par version
    if (sessionStorage.getItem('obseb:visuel') === vis.v) return false;
    sessionStorage.setItem('obseb:visuel', vis.v);
  } catch (e) { return false; }
  let complet = null;
  try { const e = JSON.parse(localStorage.getItem('studioSeb:sessions') || '[]').find(x => x.session && x.session.room === session.room); if (e && visuelDe(e.session).v === vis.v) complet = e.session; } catch (e) { /* rien */ }
  let nouveau = complet;
  if (!nouveau) {
    const theme = {};
    for (const [k, v] of Object.entries(vis.o.theme || {})) {
      if (typeof v === 'string' && v.startsWith('local:')) {
        const mien = (session.theme || {})[k];
        if (typeof mien === 'string' && mien.startsWith('data:') && 'local:' + empreinteTexte(mien) === v) theme[k] = mien;
      } else theme[k] = v;
    }
    nouveau = Object.assign({}, session, { theme, titre: String(vis.o.titre || session.titre).slice(0, 120), hote: String(vis.o.hote || session.hote).slice(0, 60), handle: String(vis.o.handle || session.handle || '').slice(0, 60), textes: vis.o.textes && typeof vis.o.textes === 'object' ? vis.o.textes : undefined });
  }
  nouveau = Object.assign({}, session, { theme: nouveau.theme, titre: nouveau.titre, hote: nouveau.hote, handle: nouveau.handle, textes: nouveau.textes });
  if (!nouveau.textes) delete nouveau.textes;
  const h = hashParams(); h.set('s', b64e(nouveau));
  location.replace(location.pathname + location.search + '#' + h.toString());
  location.reload();
  return true;
}

/* ----- Appliquer l'état envoyé par la régie ----- */
/* Parties du live (titre + minuteur), réglées dans l'onglet Titres de la régie */
function majChapitre() {
  const el = document.getElementById('chapitre'); if (!el) return;
  const c = etat && etat.chap, p = c && c.slots && c.i >= 0 ? c.slots[c.i] : null;
  const montrer = !!(p && (c.voir ? c.voir === 'tous' : c.visible) && c.debut && !chapitreCacheDansScene(etat));
  el.classList.toggle('cachee', !montrer);
  if (!montrer) return;
  document.getElementById('ch-titre').textContent = String(p.t || '').slice(0, 60);
  const reste = Math.round(((+c.debut) + (+p.m || 0) * 60000 - maintenantHote()) / 1000), a = Math.abs(reste);
  const t = document.getElementById('ch-temps');
  t.textContent = (reste < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0');
  t.classList.toggle('fini', reste < 0);
}
setInterval(majChapitre, 500);
function appliquerEtat(st) {
  if (!st || (etat && st.ts && etat.ts && st.ts < etat.ts)) return;
  if (!DEMO && suivreVisuel(st.visuel)) return;
  etat = st;
  calerHorloge(st.ts);
  majEclat();
  const scene = SCENE_FORCEE || (st.scene === 'partage' ? 'live' : st.scene);

  // créer les tuiles des personnes connues, retirer les absents
  if (!DEMO) {
    for (const [id, nom] of Object.entries(st.noms || {})) creerTuile(id, nom);
    for (const id of [...tuiles.keys()]) {
      const t = tuiles.get(id);
      if (!t.ecran && !(id in (st.noms || {}))) supprimerTuile(id);
      if (t.ecran && !sourcesActives().some(x => x.ref === id) && !(st.sources || []).some(x => x && x.ref === id)) supprimerTuile(id);
    }
  }
  for (const t of tuiles.values()) {
    if (!t.ecran) {
      const nom = (st.noms || {})[t.id] || '';
      const elNom = t.el.querySelector('.nom'), sous = ((st.sousNoms || {})[t.id] || '').trim();
      elNom.textContent = nom;
      if (sous && nom) { const s = document.createElement('small'); s.className = 'sous-nom'; s.textContent = sous; elNom.appendChild(s); }
      appliquerCadre(t);
      // caméra coupée par la régie : l'initiale à la place de l'image (le son, lui, suit le bouton micro)
      t.el.classList.toggle('cam-off', !!(st.camOff || {})[t.id] || (!!st.hoteSansCam && st.hoteSansCam === t.id));
      t.el.dataset.initiale = (nom.trim()[0] || '?').toUpperCase();
      const av = (st.avatars || {})[t.id];
      const avOk = typeof av === 'string' && /^a(10|[1-9])$/.test(av);
      t.el.classList.toggle('avec-avatar', avOk);
      if (avOk) t.el.style.setProperty('--avatar', `url("${new URL('img/avatars/' + av + '.svg', location.href).href}")`); else t.el.style.removeProperty('--avatar');
    }
  }

  gererHabillages(st, scene);
  gererMediaPlein(st, scene);
  $('#intro').classList.toggle('cachee', scene !== 'intro');
  $('#fin').classList.toggle('cachee', scene !== 'fin');
  $('#tuiles').classList.toggle('cachee', !sceneCameras(scene));
  $('#logo-coin').classList.toggle('cachee', !sceneCameras(scene));
  const avecPartage = partageVisible(scene);
  $('#ecran').classList.toggle('cachee', !avecPartage);
  document.body.dataset.scene = scene;
  // bandeau : celui de la bibliothèque s'il y en a un d'affiché, sinon le titre du live
  const ba = st.bandeauActif;
  const titre = ba ? ba.titre : (st.bandeau || session.titre), sous = ba ? (ba.sous || '') : (st.message || '');
  // ce que la régie a choisi d'enlever de l'écran (nom des personnes, titre, logo, « En direct », message)
  const masque = st.masquer || {};
  for (const k of ['noms', 'titre', 'logo', 'direct', 'message']) document.body.classList.toggle('sans-' + k, !!masque[k]);
  const bandeauVide = masque.bandeau || (masque.titre && masque.logo && masque.direct && (masque.message || !sous));
  document.body.classList.toggle('sans-bandeau', !!bandeauVide);
  $('#bandeau').classList.toggle('cachee', scene !== 'live' || !!bandeauVide);
  const bt = $('#bandeau-titre');
  if (bt.textContent !== titre) { bt.textContent = titre; bt.classList.remove('entree'); void bt.offsetWidth; bt.classList.add('entree'); }
  $('#bandeau-msg').textContent = sous;
  // texte défilant
  const def = st.defilant || {};
  $('#defilant').classList.toggle('cachee', !(def.actif && def.texte && sceneCameras(scene)));
  const piste = $('#defilant .piste');
  if (piste.dataset.texte !== (def.texte || '')) {
    piste.dataset.texte = def.texte || '';
    piste.textContent = def.texte ? (def.texte + '   ✦   ').repeat(6) : '';
    piste.style.animationDuration = Math.max(20, (def.texte || '').length * 0.9) + 's';
  }

  // ce qui est partagé : à côté des caméras, dans toutes les scènes sauf l'intro et l'outro
  const actives = sourcesActives();
  if (avecPartage) actives.forEach(creerSource);
  const clesActives = actives.map(cleSource);

  let ids = (st.onair || []).filter(id => tuiles.has(id) && !tuiles.get(id).ecran);
  const quizEnCours = st.quiz && (st.quiz.active || st.quiz.afficherScores) && scene === 'live';
  // une scène peut ne montrer qu'une partie des personnes à l'antenne (Solo, Duo…) : les autres restent entendues
  if (scene === 'live' && !quizEnCours && Array.isArray(st.visibles)) { const v = ids.filter(id => st.visibles.includes(id)); if (v.length) ids = v; }
  document.body.classList.toggle('quiz-on', !!quizEnCours);
  // sous-titres à l'écran : posés sur le bas de l'image, comme à la télé (avant, les caméras rétrécissaient
  // pour leur laisser une bande, et l'écran restait à moitié vide quand personne ne parlait)
  const bandeST = !!(st.st && st.st.actif && st.st.ecran) && !quizEnCours && sceneCameras(scene);
  document.body.classList.toggle('st-on', bandeST);
  const retrait = z => z;
  // tout le chat à l'écran : les caméras lui laissent une colonne (ou une bande en vertical), il ne passe jamais sur une image
  const filChat = !!(st.chatFil && st.chatFil.actif) && !quizEnCours && sceneCameras(scene);
  const cote = z => !filChat ? z : VERTICAL ? Object.assign({}, z, { h: z.h - 300 }) : Object.assign({}, z, { w: z.w - 400 });
  // caméra plein écran : bord à bord, sans cadre ; le titre et le logo se posent sur l'image, comme à la télé
  // (seulement quand on ne montre que des caméras : un partage, un quiz ou la Watch Party gardent leur mise en page)
  const camPlein = !!st.camPlein && !quizEnCours && !avecPartage && scene === 'live';
  document.body.classList.toggle('cam-plein', camPlein);
  // sans bandeau, les caméras descendent jusqu'en bas
  const sansBas = z => bandeauVide && !VERTICAL ? Object.assign({}, z, { h: HAUT - 70 - z.y }) : z;
  // un message du chat mis en avant ne passe jamais sur une caméra : les caméras lui laissent sa place
  gererChat();
  const bulle = quizEnCours ? null : rectChat();
  const zone = eviterChat(camPlein ? cote({ x: 0, y: 0, w: LARG, h: HAUT })
    : cote(VERTICAL ? retrait(ZONE_V, 1180) : retrait(sansBas(MUR ? ZONE_MUR : ZONE), 720)), bulle);
  const zoneWatch = eviterChat(cote(VERTICAL ? retrait(ZONE_WATCH_V, 1180) : retrait(ZONE_WATCH, 690)), bulle);
  const zoneScene = scene === 'watch' ? zoneWatch : zone;
  // modes Réaction et Jeu : ce qui est partagé prend tout l'écran, les caméras se posent dans un coin (ou dessous en vertical)
  const pleinEcran = avecPartage && !quizEnCours && modeDe(st) !== 'plateau';
  document.body.classList.toggle('plein-partage', pleinEcran);
  document.body.dataset.mode = pleinEcran ? modeDe(st) : '';
  if (pleinEcran) document.body.dataset.coin = reglageReaction(st).coin;
  document.body.classList.toggle('partage-petit', pleinEcran && reglageReaction(st).petit === 'partage');   // le partage passe au-dessus des caméras
  const disp = quizEnCours ? dispositionQuiz(ids, VERTICAL, st.quiz.dispo || 'centre')
    : pleinEcran ? dispositionReaction(ids, clesActives, st, VERTICAL)
    : avecPartage ? (VERTICAL ? dispositionPartageV(ids, clesActives, zoneScene) : dispositionPartage(ids, clesActives, zoneScene))
    : VERTICAL ? dispositionCadrage(st.layout, ids, st.focus, zone, { vertical: true, mur: MUR || camPlein })
    : dispositionCadrage(st.layout, ids, st.focus, zone, { mur: MUR || camPlein });
  if (scene === 'watch' && !quizEnCours && !avecPartage) Object.assign(disp, dispositionCadrage(st.layout, ids, st.focus, zoneWatch, { vertical: VERTICAL }));
  const partageAffiche = avecPartage && !quizEnCours;
  for (const t of tuiles.values()) {
    if (t.ecran) placer(t, partageAffiche ? disp[t.id] : null);
    else placer(t, disp[t.id]);
  }
  for (const [cle, o] of sourcesEl) placer(o, partageAffiche ? disp[cle] : null);
  placerPanneauQuiz(quizEnCours ? disp.__panneau : null);
  // modes Réaction et Jeu (caméras dans un coin) : si le message tombe sur une caméra, il passe de l'autre côté
  document.body.classList.remove('chat-flip');
  if (bulle && pleinEcran && touche(bulle, ids.map(id => disp[id]))) document.body.classList.add('chat-flip');
  gererPlaylist();
  gererEffet();
  gererQuiz();
  gererQR();
  gererFilChat(filChat, scene === 'watch' ? zoneWatch : zone);
  gererWatch();
  appliquerVolumes();
  compteARebours();
  gererMusique(scene);
}

/* ----- Le message du chat et les caméras ----- */
// la place du message à l'écran (sans tenir compte de son animation d'arrivée) ; rien s'il est caché
function rectChat() {
  const box = $('#chat-bulle');
  if (box.classList.contains('cachee')) return null;
  const b = box.querySelector('.cb-boite') || box;
  let x = 0, y = 0, el = b;
  while (el && el.id !== 'stage' && el !== document.body) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
  return b.offsetWidth ? { x, y, w: b.offsetWidth, h: b.offsetHeight } : null;
}
const seCroisent = (a, b) => !!a && !!b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const touche = (b, rects) => rects.some(r => seCroisent(b, r));
// la zone des caméras, coupée pour laisser la place au message : on garde le plus grand morceau (dessus, dessous, à gauche, à droite)
function eviterChat(z, B, ecart = 24) {
  if (!seCroisent(z, B)) return z;
  const bas = B.y + B.h + ecart, droite = B.x + B.w + ecart;
  const morceaux = [
    Object.assign({}, z, { h: B.y - ecart - z.y }),
    Object.assign({}, z, { y: bas, h: z.y + z.h - bas }),
    Object.assign({}, z, { w: B.x - ecart - z.x }),
    Object.assign({}, z, { x: droite, w: z.x + z.w - droite })
  ].filter(o => o.w >= z.w * .3 && o.h >= z.h * .3);
  // à surface égale, une zone trop étirée donne de petites caméras : on compte la place utile en 16/9
  const utile = o => Math.min(o.w, o.h * 16 / 9) * Math.min(o.h, o.w * 9 / 16) + o.w * o.h * .25;
  return morceaux.length ? morceaux.sort((a, b) => utile(b) - utile(a))[0] : z;
}

/* ----- Musiques d'intro et de fin (liens dans le thème, son seul) ----- */
const musiques = {};
if (!PREVIEW && !DEMO) {
  for (const [scene, url] of [['intro', theme.musiqueIntro], ['fin', theme.musiqueFin]]) {
    if (!url) continue;
    const a = new Audio(url); a.loop = true; a.volume = 0; a.preload = 'auto';
    musiques[scene] = a;
  }
}
function gererMusique(scene) {
  const cible = etat ? (etat.volMusique ?? 0.5) : 0.5;
  for (const [nom, a] of Object.entries(musiques)) {
    const lies = ((etat && etat.musiqueScenes) || {})[nom];
    const active = nom === scene && !(Array.isArray(lies) ? lies.length : lies);
    if (active && a.paused) { if (nom === 'fin') a.currentTime = 0; a.play().catch(() => {}); }
    clearInterval(a._fondu);
    a._fondu = setInterval(() => {
      const but = active ? cible : 0;
      const pas = 0.04;
      a.volume = Math.abs(a.volume - but) <= pas ? but : a.volume + (a.volume < but ? pas : -pas);
      if (a.volume === but) { clearInterval(a._fondu); if (!active) a.pause(); }
    }, 60);
  }
}

/* ----- Message du chat mis en avant ----- */
const COULEURS_CHAT = { twitch: ['#9146FF', 'Twitch'], youtube: ['#FF0000', 'YouTube'], facebook: ['#1877F2', 'Facebook'], test: ['#6b7280', 'Test'], question: ['#D99A00', 'Question'] };
const STYLES_CHAT = ['bulle', 'depeche', 'affiche', 'postit', 'billet', 'clap', 'neon', 'scope', 'notif', 'sms', 'verre', 'terminal', 'post', 'karaoke', 'pixel'];
let chatAfficheCle = '', chatFrappe = null;
function gererChat() {
  const c = etat && etat.chatAffiche;
  const style = STYLES_CHAT.includes(etat && etat.chatStyle) ? etat.chatStyle : 'bulle';
  const visible = !!c && sceneCameras(etat.scene);
  document.body.dataset.chatStyle = style;
  $('#chat-bulle').classList.toggle('cachee', !visible);
  document.body.classList.toggle('chat-on', visible);
  if (!c) { chatAfficheCle = ''; return; }
  if (c.ts + style === chatAfficheCle) return;      // nouveau message, ou autre style : il rejoue son arrivée
  chatAfficheCle = c.ts + style;
  const [coul, nom] = COULEURS_CHAT[c.p] || ['#555', ''];
  $('#cb-p').style.background = coul; $('#cb-p').textContent = nom;
  $('#cb-auteur').textContent = c.auteur;
  $('#chat-bulle .cb-boite').dataset.init = (String(c.auteur || '?').replace(/[^\p{L}\p{N}]/gu, '')[0] || '?').toUpperCase();   // la pastille ronde (Message, Post)
  if (style === 'pixel') chargerPolices(['Press Start 2P']);
  const t = $('#cb-texte'), texte = String(c.texte || '');
  t.style.setProperty('--k', texte.length > 190 ? .68 : texte.length > 120 ? .8 : texte.length > 70 ? .9 : 1);   // un long message s'écrit plus petit
  clearInterval(chatFrappe);
  if (style === 'depeche' || style === 'terminal' || style === 'pixel') {                        // tapé à la machine, en 2 à 3 secondes quelle que soit la longueur
    let n = 0; const pas = Math.max(1, Math.ceil(texte.length / 70));
    t.style.minHeight = ''; t.textContent = texte; t.style.minHeight = t.offsetHeight + 'px';   // sa place finale est gardée dès le début
    t.textContent = '';
    chatFrappe = setInterval(() => { n = Math.min(texte.length, n + pas); t.textContent = texte.slice(0, n); if (n >= texte.length) clearInterval(chatFrappe); }, 35);
  } else { t.style.minHeight = ''; t.innerHTML = texte.split(/\s+/).map((m, i) => `<span style="--i:${i}">${esc(m)}</span>`).join(' '); }
  const b = $('#chat-bulle .cb-boite'); b.classList.remove('entree'); void b.offsetWidth; b.classList.add('entree');
}

/* ----- Codes QR posés dans les coins (onglet QR de la régie) : jusqu'à quatre, un par coin ----- */
const qrDessines = new Map();      // coin -> élément affiché
function gererQR() {
  const brut = etat && (Array.isArray(etat.qrs) ? etat.qrs : etat.qr ? [etat.qr] : []);
  const liste = [], pris = new Set();
  for (const q of brut || []) {
    if (!q || !q.lien) continue;
    const coin = ['hg', 'hd', 'bg', 'bd'].includes(q.coin) ? q.coin : 'hd';
    if (pris.has(coin)) continue;
    pris.add(coin); liste.push([coin, q]);
  }
  for (const c of ['hg', 'hd', 'bg', 'bd']) document.body.classList.toggle('qr-' + c, pris.has(c));
  // pendant le quiz, le code « Jouer avec nous » se range dans le panneau de la question (les coins sont cachés)
  const jouer = liste.find(([, q]) => q.jouer), zj = $('#qzc-jeu');
  if (jouer && zj.dataset.lien !== jouer[1].lien) { zj.dataset.lien = jouer[1].lien; $('#qzj-code').innerHTML = svgQR(jouer[1].lien); }
  if (!jouer) zj.dataset.lien = '';
  majCote();
  // les coins libérés : le code s'efface puis disparaît
  for (const [coin, el] of qrDessines) if (!pris.has(coin)) {
    qrDessines.delete(coin);
    el.classList.add('cachee'); setTimeout(() => el.remove(), 400);
  }
  for (const [coin, q] of liste) {
    let el = qrDessines.get(coin);
    if (!el) {
      el = document.createElement('div');
      el.className = 'qr-ecran cachee';
      el.innerHTML = '<div class="qr-carte"><div class="qr-code"></div><div class="qr-texte"></div></div>';
      $('#qr-zone').appendChild(el);
      qrDessines.set(coin, el);
      void el.offsetWidth;
    }
    el.dataset.coin = coin;
    el.dataset.taille = ['p', 'm', 'g'].includes(q.taille) ? q.taille : 'm';
    el.classList.toggle('jouer', !!q.jouer);
    el.querySelector('.qr-texte').textContent = String(q.titre || '').slice(0, 40);
    const cle = q.lien + '|' + q.ts;
    if (el.dataset.cle !== cle) {                 // un autre code dans ce coin : on le dessine et il rejoue son arrivée
      const svg = svgQR(q.lien);
      if (!svg) continue;
      el.dataset.cle = cle;
      el.querySelector('.qr-code').innerHTML = svg;
      const c = el.querySelector('.qr-carte'); c.classList.remove('entree'); void c.offsetWidth; c.classList.add('entree');
    }
    el.classList.remove('cachee');
  }
}

/* ----- Tout le chat à l'écran : une colonne à côté des caméras ----- */
let filVu = '';
function gererFilChat(visible, z) {
  const el = $('#chat-fil');
  el.classList.toggle('cachee', !visible);
  if (!visible) return;
  if (VERTICAL) Object.assign(el.style, { left: z.x + 'px', top: (z.y + z.h + 14) + 'px', width: z.w + 'px', height: '286px' });
  else Object.assign(el.style, { left: (z.x + z.w + 20) + 'px', top: z.y + 'px', width: '380px', height: z.h + 'px' });
  const msgs = (etat.chatFil && Array.isArray(etat.chatFil.msgs) ? etat.chatFil.msgs : []).slice(-8);
  const cle = JSON.stringify(msgs);
  if (cle === filVu) return;
  filVu = cle;
  el.innerHTML = msgs.length ? '' : '<div class="cf-vide">Le chat s\'affiche ici</div>';
  for (const m of msgs) {
    const d = document.createElement('div'); d.className = 'cf-msg';
    const i = document.createElement('i'); i.style.background = (COULEURS_CHAT[m.p] || ['#888'])[0];
    const b = document.createElement('b'); b.textContent = String(m.a || '').slice(0, 30);
    d.append(i, b, document.createTextNode(String(m.t || '').slice(0, 200)));
    el.appendChild(d);
  }
}

/* ----- Sous-titres en direct : une ligne par personne qui parle, avec son nom ----- */
let stVus = 0;
function finDeTexte(t, max) {      // on garde la fin de la phrase, coupée à un mot
  t = String(t || '');
  if (t.length <= max) return t;
  const c = t.slice(t.length - max);
  return '… ' + c.slice(c.indexOf(' ') + 1);
}
function afficherST(m) {
  const box = $('#sous-titres');
  const scene = SCENE_FORCEE || (etat && etat.scene);
  const l = m && m.ecran && Array.isArray(m.l) && document.body.classList.contains('st-on') ? m.l.slice(-2) : [];
  box.classList.toggle('cachee', !l.length);
  if (l.length) {
    stVus = Date.now();
    // une ligne par personne, dans sa couleur ; on garde la fin de la phrase pour tenir sur une ligne
    box.innerHTML = l.map(x => {
      const c = /^#[0-9a-f]{6}$/i.test(x.c || '') ? x.c : '';
      const nom = String(x.nom || '').slice(0, 16);
      return `<div${c ? ` style="color:${c}"` : ''}>${nom ? `<b${c ? '' : ' class="accent"'}>${esc(nom)}</b>` : ''}<span>${esc(finDeTexte(x.t, (VERTICAL ? 44 : 96) - nom.length))}</span></div>`;
    }).join('');
  }
}
setInterval(() => { if (stVus && Date.now() - stVus > 8000) { stVus = 0; $('#sous-titres').classList.add('cachee'); } }, 1000);

/* ----- Watch Party : le minuteur du film ----- */
const STYLES_WATCH = ['bandeau', 'pellicule', 'panneau', 'anneau', 'epure'];
/* Ce que montre le minuteur (etat.watch.mode) : le temps écoulé, le temps restant, les deux, ou l'heure de fin.
   Sans durée connue, tout revient au temps écoulé. Un épisode de moins d'une heure s'écrit « 42:17 ». */
function tempsWatch(w, pos) {
  const court = w.duree > 0 && w.duree < 3600;
  const f = s => { const x = texteFilm(s); return court ? x.slice(2) : x; };
  const mode = w.duree ? w.mode : 'ecoule';
  if (mode === 'restant') return { principal: '−' + f(Math.max(0, w.duree - pos)), sous: 'restant' };
  if (mode === 'double') return { principal: f(pos), sous: 'sur ' + f(w.duree) };
  if (mode === 'fin') {
    const fin = new Date(Date.now() + Math.max(0, w.duree - pos) * 1000);
    return { principal: f(pos), sous: `fin à ${fin.getHours()} h ${String(fin.getMinutes()).padStart(2, '0')}` };
  }
  return { principal: f(pos), sous: '' };
}
/* Un chiffre par case : seuls ceux qui changent sont réécrits (et, sur le panneau, leur palette tourne) */
function poserChiffres(el, txt) {
  if (el.dataset.t === txt) return;
  const avant = el.dataset.t || '';
  el.dataset.t = txt;
  if (avant.length !== txt.length) { el.innerHTML = [...txt].map(c => `<span class="${/\d/.test(c) ? 'c' : 's'}">${c}</span>`).join(''); return; }
  [...txt].forEach((c, i) => {
    if (c === avant[i]) return;
    const s = el.children[i];
    s.textContent = c; s.className = /\d/.test(c) ? 'c' : 's';
    s.classList.remove('tourne'); void s.offsetWidth; s.classList.add('tourne');
  });
}
function gererWatch() {
  const w = etat && etat.watch, scene = SCENE_FORCEE || (etat && etat.scene);
  const grand = !!w && scene === 'watch';
  const petit = !!w && !grand && w.pastille && (w.lecture || w.pos > 0) && scene === 'live' && !document.body.classList.contains('quiz-on');
  const el = $('#watch');
  el.classList.toggle('cachee', !(grand || petit));
  el.classList.toggle('pastille', petit);
  const top = $('#watch-top');
  if (!w) { top.classList.add('cachee'); return; }
  const t = maintenantHote(), pos = positionFilm(w, t);
  el.dataset.style = STYLES_WATCH.includes(w.style) ? w.style : 'bandeau';
  $('#wp-titre').textContent = w.titre || 'Le film';
  $('#wp-sur').textContent = w.episode || 'On regarde ensemble';      // « Saison 1 · Épisode 4 » prend la place de la mention
  const aff = tempsWatch(w, pos);
  poserChiffres($('#wp-temps'), aff.principal);
  $('#wp-sous').textContent = petit ? '' : aff.sous;
  el.classList.toggle('sans-duree', !w.duree);
  el.style.setProperty('--p', w.duree ? Math.min(100, pos / w.duree * 100).toFixed(2) : 0);
  const enCompte = w.top && t < w.top;
  el.classList.toggle('lecture', !!w.lecture && !enCompte);
  $('#wp-etat span').textContent = enCompte ? 'Top départ' : w.lecture ? 'Lecture' : 'En pause';
  $('#wp-barre').style.width = w.duree ? Math.min(100, pos / w.duree * 100) + '%' : '0%';
  $('#watch .wp-barre').style.visibility = w.duree ? '' : 'hidden';
  // top départ : 5, 4, 3, 2, 1 puis « Lecture ! » pendant une seconde et demie
  const voirTop = w.top && t < w.top + 1500 && sceneCameras(scene);
  top.classList.toggle('cachee', !voirTop);
  if (voirTop) {
    const n = Math.ceil((w.top - t) / 1000);
    $('#wt-n').textContent = n > 0 ? n : 'Lecture !';
    top.classList.toggle('go', n <= 0);
    $('#wt-sous').textContent = n > 0 ? `à ${texteFilm(w.pos)}` : '';
  }
}
setInterval(() => { if (etat && etat.watch) gererWatch(); }, 200);

/* ----- Quiz ----- */
/* Place de la question : calculée avec celle des caméras (dispositions « centre » et « plein ») ;
   sans rectangle (disposition « bas », vertical), le panneau reprend sa place fixe en bas */
function placerPanneauQuiz(rect) {
  document.body.dataset.quizDispo = rect ? 'libre' : 'bas';
  for (const el of document.querySelectorAll('#quiz .qz-panneau, #classement .qz-panneau')) {
    if (!rect) { el.style.cssText = ''; continue; }
    Object.assign(el.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' });
    el.style.setProperty('--ph', rect.h + 'px');
  }
  ajusterQuiz();
}
/* Une question très longue : on réduit le texte jusqu'à ce que tout tienne dans le panneau */
let qk = 1;
function ajusterQuiz(depuisLeDebut = true) {
  const p = $('#quiz .qz-panneau'), corps = p.querySelector('.qz-corps'), texte = p.querySelector('.qz-texte');
  if (depuisLeDebut !== false) { qk = 1; p.style.setProperty('--qk', 1); }
  if (document.body.dataset.quizDispo !== 'libre') return;
  while (qk > 0.4 && texte.offsetHeight > corps.clientHeight) { qk -= 0.06; p.style.setProperty('--qk', qk.toFixed(2)); }
}
/* police ou image arrivée après coup : on resserre encore si ça ne tient plus */
if (window.ResizeObserver) new ResizeObserver(() => ajusterQuiz(false)).observe($('#quiz .qz-texte'));
if (document.fonts) { document.fonts.ready.then(() => ajusterQuiz()); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => ajusterQuiz()); }
let quizAffiche = null;
function gererQuiz() {
  const qz = (etat && etat.quiz) || {};
  const a = qz.active;
  const style = qz.style || 'theme';
  document.body.dataset.quizStyle = style;
  $('#quiz').classList.toggle('cachee', !a || !!qz.afficherScores);
  $('#classement').classList.toggle('cachee', !qz.afficherScores);
  if (style === 'arcade') chargerPolices(['Press Start 2P']);
  if (style === 'bd') chargerPolices(['Bangers']);
  if (qz.afficherScores) {
    // on ne redessine que si le classement change, pour ne pas rejouer l'arrivée à chaque message
    const cl = qz.classement || [], cle = JSON.stringify(cl), max = Math.max(1, ...cl.map(c => c.pts));
    if (cle !== classementAffiche) {
      classementAffiche = cle;
      $('#classement-liste').innerHTML = cl.length
        ? cl.map((c, i) => `<li style="--i:${i};--p:${(c.pts / max).toFixed(3)}"><span>${esc(c.nom)}</span><em>${c.pts} pts</em></li>`).join('')
        : '<li><span>Pas encore de points</span></li>';
    }
  } else classementAffiche = null;
  if (!a) { quizAffiche = null; return; }
  if (quizAffiche !== a.qid) {
    quizAffiche = a.qid;
    $('#qz-q').textContent = a.q;
    const im = $('#qz-img');
    im.hidden = !a.img; if (a.img) im.src = a.img; else im.removeAttribute('src');
    $('#quiz').classList.toggle('avec-image', !!a.img);
    $('#qz-choix').innerHTML = a.choix.map((c, i) => `<div class="qz-c" style="--i:${i}"><b>${'ABCD'[i]}</b><span>${esc(c)}</span><em class="qz-n"></em></div>`).join('');
    im.onload = () => ajusterQuiz();
    // nouvelle question : le panneau rejoue son arrivée
    const p = $('#quiz .qz-panneau'); p.classList.remove('entree'); void p.offsetWidth; p.classList.add('entree');
    quizRevele = null;
    ajusterQuiz();
  }
  $('#quiz').classList.toggle('revele', !!a.revele);
  $('#qz-rep').textContent = !a.revele && a.nbRep ? a.nbRep + (a.nbRep > 1 ? ' réponses' : ' réponse') : '';
  if (!!a.revele !== quizRevele) {
    quizRevele = !!a.revele;
    const votes = (a.revele && a.votes) || [], total = votes.reduce((x, y) => x + y, 0);
    [...document.querySelectorAll('.qz-c')].forEach((el, i) => {
      el.classList.toggle('bonne', !!a.revele && i === a.bonne);
      el.classList.toggle('fausse', !!a.revele && i !== a.bonne);
      el.querySelector('.qz-n').innerHTML = total ? PERSONNE + (votes[i] || 0) : '';
    });
    const res = $('#qz-res');
    if (a.revele) {
      const r = a.resultats || [];
      res.innerHTML = r.length
        ? r.slice(0, 3).map((x, i) => `<span class="qz-gagnant" style="--i:${i}"><i>${i + 1}</i>${esc(x.nom)}<em>+${x.pts}</em></span>`).join('') + (r.length > 3 ? `<span class="qz-gagnant" style="--i:3">et ${r.length - 3} de plus</span>` : '')
        : 'Personne n\'a trouvé !';
    } else res.textContent = '';
    ajusterQuiz();
  }
  gererQuizPublic(a);
}
/* Les réponses du public (page « Jouer avec nous ») : rien tant que la régie ne les révèle pas,
   puis « Le chat : 50 % de bonnes réponses (13 votes) » avec une barre qui se remplit */
let publicAffiche = '';
function gererQuizPublic(a) {
  const p = a && a.public, box = $('#qz-public');
  const cle = p && p.revele ? a.qid + '|' + p.n + '|' + p.pct : '';
  if (cle === publicAffiche) return;
  publicAffiche = cle;
  box.hidden = !cle;
  majCote();
  if (!cle) { $('#qzp-barre').style.width = '0%'; return; }
  const pct = Math.max(0, Math.min(100, Math.round(+p.pct || 0))), n = Math.max(0, +p.n || 0);
  $('#qzp-pct').textContent = n ? pct + ' %' : '';
  box.querySelector('.qzp-txt').textContent = n ? 'de bonnes réponses' : 'n\'a pas encore voté';
  $('#qzp-n').textContent = n ? `${n.toLocaleString('fr-FR')} vote${n > 1 ? 's' : ''}` : '';
  box.classList.toggle('bas', n > 0 && pct < 34);
  box.classList.toggle('haut', pct >= 67);
  $('#qzp-barre').style.width = '0%';
  box.classList.remove('entree'); void box.offsetWidth; box.classList.add('entree');
  setTimeout(() => { $('#qzp-barre').style.width = pct + '%'; }, 120);
  ajusterQuiz();
}
/* La colonne « Le chat » à droite de la question : le code pour jouer pendant la question, le résultat une fois révélé */
function majCote() {
  const jeu = !!$('#qzc-jeu').dataset.lien && document.body.classList.contains('quiz-on');
  const res = !$('#qz-public').hidden;
  const cote = $('#qz-cote'), avant = !cote.hidden;
  cote.hidden = !jeu && !res;
  $('#qzc-jeu').hidden = res || !jeu;
  $('#quiz').classList.toggle('avec-cote', !cote.hidden);
  if (avant !== !cote.hidden) ajusterQuiz();
}
let quizRevele = null, classementAffiche = null;
const PERSONNE = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5" r="3.2"/><path d="M1.5 15.5c0-3.6 2.9-5.5 6.5-5.5s6.5 1.9 6.5 5.5z"/></svg>';
setInterval(() => {
  const a = etat && etat.quiz && etat.quiz.active;
  if (!a) return;
  ajusterQuiz(false);   // filet de sécurité : police ou image arrivée après coup
  if (a.revele) { $('#qz-temps').textContent = ''; $('#qz-barre').style.width = '0%'; $('#quiz').classList.remove('urgent'); return; }
  const ms = Math.max(0, a.duree * 1000 - (Date.now() - a.debut));
  $('#qz-temps').textContent = Math.ceil(ms / 1000);
  $('#qz-barre').style.width = (ms / (a.duree * 10)) + '%';
  $('#qz-anneau').style.strokeDashoffset = (119.4 * (1 - ms / (a.duree * 1000))).toFixed(1);
  $('#quiz').classList.toggle('urgent', ms > 0 && ms <= 5000);   // les 5 dernières secondes : le chrono bat
}, 250);

/* ----- Musiques de la régie -----
   Un morceau a soit un lien, soit un fichier ajouté depuis l'ordinateur de la régie.
   Le fichier est cherché dans ce navigateur ; s'il n'y est pas (OBS est un autre navigateur),
   la sortie le demande à la régie, le reçoit en morceaux et le garde pour les prochaines fois. */
/* Où la musique s'entend : toujours dans la sortie du live. Dans un aperçu (la régie, les coulisses d'un invité),
   seulement si la régie a choisi « Tout le monde l'entend » : c'est le retour du studio. */
const SANS_MUSIQUE = Q.get('musique') === '0';      // la 2e caméra de l'animateur : il l'entend déjà dans sa régie
const musiqueIci = () => !DEMO && !SANS_MUSIQUE && (!PREVIEW || !!(etat && etat.musiqueStudio !== false));
const adressesMusique = new Map();     // id -> adresse locale du fichier
const recherchesMusique = new Map();   // id -> 'cherche' | 'absent'
const recuMusique = { id: '', n: 0, parts: [], nb: 0 };
// adresse locale d'un fichier (musique ou image) ; vide tant qu'il n'est pas arrivé
function adresseFichier(id) {
  if (!id) return '';
  if (adressesMusique.has(id)) return adressesMusique.get(id);
  if (!recherchesMusique.has(id)) {
    recherchesMusique.set(id, 'cherche');
    fichiers.lire(id).then(b => {
      if (b) { adressesMusique.set(id, URL.createObjectURL(b)); fichierPret(id); }
      else recherchesMusique.set(id, 'absent');
    }).catch(() => recherchesMusique.set(id, 'absent'));
  }
  return '';
}
function fichierPret(id) {
  if (mediaCle && mediaCle.includes('fichier:' + id)) mediaCle = null;   // la vidéo ou l'image de la scène vient d'arriver
  for (const o of sourcesEl.values()) if (o.ref === 'fichier:' + id) o.el.querySelectorAll('img').forEach(img => { img.src = adressesMusique.get(id); });
  gererPlaylist();
}
function adressePiste(p) { return !p ? '' : p.url ? p.url : adresseFichier(p.id); }
const idFichierSource = s => s && typeof s.ref === 'string' && s.ref.startsWith('fichier:') ? s.ref.slice(8) : '';
// les fichiers annoncés par la régie : les musiques (là où elles s'entendent) et les images de la scène Partage
function fichiersAnnonces() {
  const ids = ((etat && etat.sources) || []).map(idFichierSource).filter(Boolean);
  if (etat && Array.isArray(etat.fichiersScenes)) for (const id of etat.fichiersScenes) if (typeof id === 'string' && /^[\w-]{1,24}$/.test(id)) ids.push(id);
  if (etat && etat.media && idFichierSource(etat.media)) ids.push(idFichierSource(etat.media));
  if (musiqueIci()) for (const m of (etat && etat.playlist) || []) if (m.fichier && m.id) ids.push(m.id);
  return ids;
}
// le premier fichier qui manque ici : la régie l'envoie quand elle voit cette demande
function fichierDemande() {
  return fichiersAnnonces().find(id => !adressesMusique.has(id) && recherchesMusique.get(id) === 'absent') || '';
}
function recevoirMorceau(f) {
  if (!f || typeof f.id !== 'string' || typeof f.d !== 'string' || adressesMusique.has(f.id)) return;
  if (!fichiersAnnonces().includes(f.id)) return;     // seulement un fichier annoncé par la régie
  if (!Number.isInteger(f.i) || !Number.isInteger(f.n) || f.n < 1 || f.n > 1800 || f.i < 0 || f.i >= f.n || f.d.length > 40000) return;
  if (recuMusique.id !== f.id || recuMusique.n !== f.n) Object.assign(recuMusique, { id: f.id, n: f.n, parts: new Array(f.n), nb: 0 });
  if (recuMusique.parts[f.i]) return;
  let bin;
  try { bin = atob(f.d); } catch (e) { return; }
  const o = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i);
  recuMusique.parts[f.i] = o; recuMusique.nb++;
  if (recuMusique.nb < recuMusique.n) return;
  const blob = new Blob(recuMusique.parts, { type: /^(audio|image|video)\/[\w.+-]+$/.test(f.type) ? f.type : 'application/octet-stream' });
  Object.assign(recuMusique, { id: '', n: 0, parts: [], nb: 0 });
  adressesMusique.set(f.id, URL.createObjectURL(blob));
  fichiers.mettre(f.id, blob).catch(() => {});
  fichierPret(f.id);
}

/* Deux lecteurs : celui du morceau en cours, et celui qui finit de s'éteindre.
   Changer de morceau est toujours un fondu enchaîné, jamais une coupure. */
const FONDU_MUSIQUE = 1600;      // ms
const lecteurs = [new Audio(), new Audio()];
lecteurs.forEach(a => { a.preload = 'auto'; a._gain = 0; a._but = 0; a._ms = 450; });
let lecteur = lecteurs[0];
let enCours = { cle: '', id: '', pause: false };     // l'ordre de la régie en cours, le morceau joué, et si la régie l'a mis en pause
const volumeMusique = () => Math.max(0, Math.min(1, (etat && etat.volMusique) ?? 0.5));
let dernierMixage = performance.now();
const NIVEAU_SOUS_LA_VOIX = 0.3;
let baisse = 1, dernierParole = -1e9;   // dernier instant où quelqu'un à l'antenne a parlé
setInterval(() => {
  const t = performance.now(), dt = t - dernierMixage;
  dernierMixage = t;
  // « Baisser quand on parle » : dès qu'une personne à l'antenne parle, la musique descend vite ; elle remonte doucement après
  const but = etat && etat.musiqueBaisse && sceneCameras(etat.scene) && t - dernierParole < 900 ? NIVEAU_SOUS_LA_VOIX : 1;
  baisse += (but - baisse) * Math.min(1, dt / (but < baisse ? 160 : 800));
  const v = volumeMusique() * baisse * facteurFonduNoir();
  for (const a of lecteurs) {
    const pas = dt / a._ms;
    if (a._gain !== a._but) a._gain = a._gain < a._but ? Math.min(a._but, a._gain + pas) : Math.max(a._but, a._gain - pas);
    const vol = v * Math.sin(a._gain * Math.PI / 2);      // courbe à puissance constante : pas de creux au milieu d'un enchaînement
    if (Math.abs(a.volume - vol) > 0.0005) a.volume = vol;
    if (a._but === 0 && a._gain === 0 && !a.paused) a.pause();
  }
}, 40);
/* Fondu au noir à la fin du compte à rebours (etat.fonduNoir = heure de départ, horloge de la régie) :
   0 → 2,5 s l'image s'assombrit, la musique descend jusqu'à 4,5 s ; la scène change à 5 s ; le noir s'ouvre de 5,3 à 7 s. */
function tempsFonduNoir() { return etat && etat.fonduNoir ? maintenantHote() - etat.fonduNoir : -1; }
function facteurFonduNoir() {
  const t = tempsFonduNoir();
  if (t < 0 || t > 5400) return 1;
  if (t >= 4500) return 0;
  return Math.cos((t / 4500) * Math.PI / 2);
}
const voileNoir = document.createElement('div');
voileNoir.id = 'fondu-noir';
voileNoir.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:2147483000';
document.body.appendChild(voileNoir);
setInterval(() => {
  const t = tempsFonduNoir();
  let o = 0;
  if (t >= 0 && t < 2500) o = t / 2500;
  else if (t >= 2500 && t < 5300) o = 1;
  else if (t >= 5300 && t < 7000) o = 1 - (t - 5300) / 1700;
  o = Math.max(0, Math.min(1, o));
  if (Math.abs(+voileNoir.style.opacity - o) > 0.004) voileNoir.style.opacity = o.toFixed(3);
}, 40);
function couperMusique() {
  lecteurs.forEach(a => { a.pause(); a._gain = 0; a._but = 0; });
  enCours = { cle: '', id: '', pause: false };
}
/* Lance un morceau à une position donnée. Si un autre joue, il s'éteint pendant que celui-ci monte. */
function jouerId(id, depuis) {
  const p = ((etat && etat.playlist) || []).find(x => x.id === id);
  const adresse = adressePiste(p);
  if (!adresse) return false;                    // fichier pas encore arrivé : on réessaie quand il est là
  depuis = Math.max(+depuis || 0, debutPiste(p));         // « Démarrer la musique ici »
  const enchaine = !lecteur.paused && lecteur._gain > 0;
  if (enchaine) {
    const sortant = lecteur;
    sortant._but = 0; sortant._ms = FONDU_MUSIQUE;
    lecteur = lecteurs[0] === sortant ? lecteurs[1] : lecteurs[0];
  }
  const a = lecteur;
  a.pause();
  a._gain = 0; a._but = 1; a._ms = enchaine ? FONDU_MUSIQUE : 450;
  a.volume = 0;
  a.src = adresse;
  if (depuis > 0) a.addEventListener('loadedmetadata', () => { if (isFinite(a.duration) && depuis < a.duration - 0.3) a.currentTime = depuis; }, { once: true });
  a.play().catch(() => {});
  enCours.id = id;
  return true;
}
// fin d'un morceau : le suivant de la suite part aussitôt (une suite d'un seul morceau tourne en boucle)
lecteurs.forEach(a => a.addEventListener('ended', () => {
  if (a !== lecteur || !etat || !(etat.musique || {}).lecture) return;
  const suite = suiteMusique(etat);
  if (!suite.length) return;
  // intro et outro : la musique ne boucle pas. Si elle finit avant le compte à rebours, c'est le silence.
  if ((etat.scene === 'intro' || etat.scene === 'fin') && (etat.musique || {}).auto && suite.indexOf(enCours.id) === suite.length - 1) return;
  const suivant = suite[(suite.indexOf(enCours.id) + 1) % suite.length];
  if (suivant === enCours.id) { a.currentTime = 0; a.play().catch(() => {}); return; }
  if (!jouerId(suivant, 0)) enCours.cle = '';
}));
function gererPlaylist() {
  if (!etat) return;
  if (!musiqueIci()) { couperMusique(); return; }
  const l = etat.playlist || [], m = etat.musique || {};
  l.forEach(p => { if (!p.url) adressePiste(p); });     // prépare les fichiers avant d'en avoir besoin
  if (!l.length) { couperMusique(); return; }
  // l'ordre de la régie : il change à chaque nouveau morceau ou nouvelle suite, pas à une pause ni à une reprise
  const cle = [m.n, Array.isArray(m.suite) ? m.suite.join(',') : 'i' + m.idx, m.boucle ? 1 : 0].join(':');
  if (!m.lecture) {
    // pause : la musique s'éteint en fondu et reste où elle est
    if (cle === enCours.cle) enCours.pause = true;
    lecteurs.forEach(a => { if (a._but !== 0) { a._but = 0; a._ms = 700; } });
    return;
  }
  if (cle === enCours.cle && enCours.pause && lecteur.src) {
    // reprise : là où elle s'était arrêtée
    enCours.pause = false;
    lecteur._but = 1; lecteur._ms = 450;
    if (lecteur.paused) lecteur.play().catch(() => {});
    return;
  }
  if (cle === enCours.cle && !lecteur.paused) return;       // déjà en train de jouer cet ordre
  // nouvel ordre (ou lecture qui n'a pas pu partir) : on se place là où en est le live.
  // Une page ouverte en cours de route (invité qui arrive, aperçu rechargé) tombe ainsi sur le bon morceau, au bon endroit.
  const pos = positionMusique(etat, maintenantHote());
  if (!pos) return;
  const depuis = pos.connu && (pos.id !== suiteMusique(etat)[0] || pos.t > 1.5) ? pos.t : 0;
  if (jouerId(pos.id, depuis)) { enCours.cle = cle; enCours.pause = false; }
}

/* ----- Effets sonores : la régie donne un nom et une heure ; on ne joue que si c'est tout frais ----- */
let dernierEffet = 0;
function gererEffet() {
  const e = etat && etat.effet;
  if (!e || !e.ts || e.ts === dernierEffet) return;
  dernierEffet = e.ts;
  if (Math.abs(maintenantHote() - e.ts) > 3000 || !musiqueIci()) return;      // un vieil ordre (page rechargée) ne rejoue pas
  jouerEffet(e.nom, Math.max(0, Math.min(1, etat.volEffets ?? 0.7)));
}

/* ----- Visuels de l'intro et de l'outro (js/habillages.js) ----- */
let sceneAvant = null;
/* Thème en 3D : fond calculé par la carte graphique derrière les caméras (js/fonds3d.js), en pause pendant l'intro et l'outro.
   Le désert (fond « d ») est à part : c'est un seul monde, qui continue derrière l'intro et l'outro du même nom,
   et la carte graphique ne calcule que ce qui dépasse des caméras. */
let fond3dDirect = null;
const DESERT = theme.fond3d === 'd';
if (theme.fond3d && typeof lancerFond3D === 'function') {
  fond3dDirect = document.createElement('canvas'); fond3dDirect.className = 'fond-3d';
  $('#stage').insertBefore(fond3dDirect, $('#stage').firstChild);
  const opt = DESERT ? { racines: [$('#tuiles'), $('#ecran')], trous: () => sceneAvant === 'intro' || sceneAvant === 'fin' ? [] : document.querySelectorAll('#tuiles > .tuile, #ecran > .tuile') } : {};
  if (!lancerFond3D(fond3dDirect, theme.fond3d, DESERT ? 1 : .5, opt)) { fond3dDirect.remove(); fond3dDirect = null; }
}
/* Le désert en 3D suit le live : après-midi puis heure dorée pendant l'intro, soleil un peu plus bas et un peu de brume
   derrière les caméras, nuit et étoiles pour l'outro. On passe de l'un à l'autre en douceur (le soleil se couche vraiment). */
let ambianceAvant = null, compteAvant = null;
/* Pendant l'intro, le ciel est l'horloge du compte à rebours, quelle que soit sa durée (2 minutes ou une heure, même trajet) :
   le soleil descend du premier au dernier instant, de 12° à 4° (la lumière se réchauffe, les ombres s'allongent) et,
   dans le dernier tiers, une lune vient le couvrir à vitesse constante. L'éclipse est totale à zéro.
   Sans compte à rebours : heure dorée, sans éclipse. */
const CIEL_INTRO = { haut: 12, bas: 4, eclipse: .35, repos: 7 };
function cielIntro() {
  if (!etat || !etat.fin) return { sol: CIEL_INTRO.repos, ecl: 0 };
  const ms = etat.fin - Date.now(), total = etat.fin - (etat.debutCompte || etat.fin);
  const part = ms <= 0 ? 1 : total > 0 ? Math.min(1, Math.max(0, 1 - ms / total)) : 0;
  return { sol: CIEL_INTRO.haut - (CIEL_INTRO.haut - CIEL_INTRO.bas) * part, ecl: Math.min(1, Math.max(0, (part - 1 + CIEL_INTRO.eclipse) / CIEL_INTRO.eclipse)) };
}
const SOL_INTRO = () => cielIntro().sol, ECL_INTRO = () => cielIntro().ecl;      // lues à chaque image par js/fonds3d.js
function ambianceDesert(scene, st) {
  if (typeof fonds3dAmbiance !== 'function') return;
  const sorte = scene === 'intro' ? 'intro' : scene === 'fin' ? 'fin' : 'direct';
  const compte = (st.fin || 0) + ':' + (st.debutCompte || 0);
  if (sorte === ambianceAvant) {
    // minuteur changé pendant l'intro : le soleil rejoint sa nouvelle place en douceur au lieu de sauter
    if (sorte === 'intro' && compte !== compteAvant) fonds3dAmbiance({ sol: SOL_INTRO, ecl: ECL_INTRO, duree: 2.5, relance: true });
    compteAvant = compte;
    return;
  }
  const debut = ambianceAvant === null;
  ambianceAvant = sorte; compteAvant = compte;
  if (debut) fonds3dAmbiance({ brume: 1 });                    // à l'ouverture, le désert sort de la brume
  if (sorte === 'intro') { fonds3dAmbiance({ sol: SOL_INTRO, ecl: ECL_INTRO, duree: debut ? 0 : 6 }); fonds3dAmbiance({ brume: 0, duree: debut ? 4.5 : 6 }); }
  else if (sorte === 'fin') { fonds3dAmbiance({ sol: -9, ecl: 0, duree: debut ? 0 : 9 }); fonds3dAmbiance({ brume: 0, duree: debut ? 4.5 : 9 }); }
  else { fonds3dAmbiance({ sol: 6, ecl: 0, duree: debut ? 0 : 7 }); fonds3dAmbiance({ brume: .12, duree: debut ? 4.5 : 7 }); }
}
function gererHabillages(st, scene) {
  ambianceDesert(scene, st);
  // un thème 3D apporte son intro et son outro tant qu'on n'en a pas choisi d'autres
  if (!st.introStyle && theme.introStyle) st.introStyle = theme.introStyle;
  if (!st.outroStyle && theme.outroStyle) st.outroStyle = theme.outroStyle;
  // le désert du plateau reste à l'écran derrière l'intro et l'outro « Désert » ; les autres visuels ont leur propre fond
  const commun = !!fond3dDirect && DESERT;
  const garde = sc => commun && habillageDe(sc, sc === 'intro' ? st.introStyle : st.outroStyle) === 'desert';
  if (fond3dDirect) fond3dDirect.classList.toggle('cachee', (scene === 'intro' && !garde('intro')) || (scene === 'fin' && !garde('fin')));
  const ctx = { titre: session.titre, hote: session.hote, handle: session.handle || HANDLE_DEFAUT, vertical: VERTICAL, t: k => texteDe(session, k), fondCommun: commun,
    invites: (st.onair || []).map(id => (st.noms || {})[id]).filter(Boolean) };
  const avantI = $('#intro').dataset.style, avantF = $('#fin').dataset.style;
  poserHabillage($('#intro'), 'intro', st.introStyle, ctx);
  poserHabillage($('#fin'), 'fin', st.outroStyle, ctx);
  if (avantI !== $('#intro').dataset.style || avantF !== $('#fin').dataset.style) ajusterTitres();
  // l'animation d'entrée se rejoue chaque fois que la scène arrive à l'écran
  if (scene !== sceneAvant && (scene === 'intro' || scene === 'fin')) rejouerEntree($(scene === 'intro' ? '#intro' : '#fin'));
  sceneAvant = scene;
}

/* ----- Compte à rebours de l'intro ----- */
function compteARebours() {
  const el = $('#compte'), info = $('#intro-info'), intro = $('#intro');
  // le désert en 3D : le ciel suit le minuteur tout seul (cielIntro) ; ici, seulement l'éclat du titre pendant l'éclipse
  if (ambianceAvant === 'intro') { const ecl = cielIntro().ecl; intro.dataset.eclipse = ecl >= 1 ? 'totale' : ecl > .3 ? 'en-cours' : ''; }
  if (!etat || !etat.fin) { el.textContent = ''; info.textContent = texteDe(session, 'introInfo'); intro.dataset.compte = 'aucun'; intro.style.setProperty('--p', 0); return; }
  const ms = etat.fin - Date.now();
  // --p : la part du temps déjà écoulée (0 au départ, 1 à la fin), pour les anneaux et les barres des visuels
  const total = etat.fin - (etat.debutCompte || etat.fin);
  intro.style.setProperty('--p', total > 0 ? Math.min(1, Math.max(0, 1 - ms / total)).toFixed(4) : 0);
  if (ms <= 0) { el.textContent = texteDe(session, 'introParti'); info.textContent = ''; intro.dataset.compte = 'fini'; return; }
  intro.dataset.compte = 'en-cours';
  const s = Math.ceil(ms / 1000);
  intro.dataset.tic = s % 2;
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60, d2 = n => String(n).padStart(2, '0');
  el.textContent = h ? `${h}:${d2(m)}:${d2(sec)}` : `${m}:${d2(sec)}`;   // 3:59:08 au-delà d'une heure
  info.textContent = texteDe(session, 'introCompte');
}
setInterval(compteARebours, 250);

/* ----- Invités de test : ils « parlent » chacun leur tour, pour voir le cadre de la personne qui parle ----- */
let tourFaux = 0;
setInterval(() => { tourFaux++; }, 2600);
setInterval(() => {
  if (!etat) return;
  const f = [...tuiles.values()].filter(t => !t.ecran && estFaux(t.id) && (etat.onair || []).includes(t.id) && !(etat.muet || {})[t.id]);
  if (f.length) f[tourFaux % f.length].niveau = Math.max(f[tourFaux % f.length].niveau, 30);
}, 150);

/* ----- Qui parle : cadre de couleur sur la personne qui parle ----- */
setInterval(() => {
  // dans un aperçu (sans son), seuls les invités de test « parlent » : on montre quand même le cadre
  if (!etat || (PREVIEW && ![...tuiles.keys()].some(estFaux))) return;
  let max = null;
  for (const t of tuiles.values()) {
    t.niveau *= 0.6;
    if (!t.ecran && etat.onair.includes(t.id) && t.niveau > 6 && (!max || t.niveau > max.niveau)) max = t;
  }
  // le cadre ne change de personne qu'après 1,2 s de parole continue (pas de clignotement)
  const candidat = (etat.surbrillance && etat.onair.length > 1) ? max : null;
  if (candidat !== parleCandidat) { parleCandidat = candidat; parleDepuis = Date.now(); }
  if (Date.now() - parleDepuis >= 1200 || (parleActuel && !etat.onair.includes(parleActuel.id))) parleActuel = parleCandidat;
  for (const t of tuiles.values()) t.el.classList.toggle('parle', parleActuel === t);
}, 200);
let parleCandidat = null, parleDepuis = 0, parleActuel = null;

/* ----- Réactions des invités (👏 😂 ❤️ 👍 😮), envoyées depuis leurs coulisses : elles s'envolent sur leur image ----- */
const reacsVues = new Set();
setInterval(() => {
  if (!etat || !Array.isArray(etat.reacs)) return;
  for (const r of etat.reacs) {
    const cle = r.t + ':' + r.n;
    if (reacsVues.has(cle)) continue;
    reacsVues.add(cle);
    if (Date.now() - r.t > 5000 && Math.abs(Date.now() - r.t) < 60000) continue;   // trop vieille (une autre horloge, bien décalée, passe)
    const t = tuiles.get(r.id);
    if (!t || t.el.classList.contains('horsantenne') || !['👏', '😂', '❤️', '👍', '😮'].includes(r.e)) continue;
    for (let k = 0; k < 3; k++) {
      const s = document.createElement('span');
      s.className = 'reac-vol'; s.textContent = r.e;
      s.style.left = (15 + Math.random() * 70) + '%';
      s.style.animationDelay = (k * 0.18) + 's';
      t.el.appendChild(s);
      setTimeout(() => s.remove(), 3000);
    }
  }
  if (reacsVues.size > 300) reacsVues.clear();
}, 200);

/* ----- Messages reçus ----- */
let dernierEtatHote = 0;
addEventListener('message', e => {
  const d = e.data;
  if (!d || typeof d !== 'object') return;
  // 1) état envoyé par la régie via la caméra de l'hôte (seule source acceptée dans OBS)
  if (deRegie(e) && d.dataReceived && (d.dataReceived[CANAL] || d.dataReceived.studioSebSigne)) {
    // avec un lien récent (&sg=), seul un état signé par la régie est accepté
    etatVerifie(d.dataReceived, CANAL).then(st => { if (st && typeof st === 'object' && !(st.ts && st.ts < dernierEtatHote && st.ts > dernierEtatHote - 10000)) { dernierEtatHote = st.ts || dernierEtatHote; appliquerEtat(st); } });
    return;
  }
  if (deRegie(e) && d.dataReceived && d.dataReceived.studioSebFichier) { recevoirMorceau(d.dataReceived.studioSebFichier); return; }
  if (e.source === window.parent && window.parent !== window && d.studioSebFichier) { recevoirMorceau(d.studioSebFichier); return; }
  // sous-titres : envoyés par la régie (par la caméra de l'hôte, ou par la page qui m'intègre)
  if ((deRegie(e) && d.dataReceived && d.dataReceived.studioSebST) || (e.source === window.parent && window.parent !== window && d.studioSebST)) {
    afficherST(d.studioSebST || d.dataReceived.studioSebST);
    return;
  }
  // 2) état poussé directement par la page qui m'intègre (aperçu dans la régie ou chez l'invité)
  if (e.source === window.parent && window.parent !== window && d[CANAL]) {
    appliquerEtat(d[CANAL]);
    return;
  }
  // 3) taille de l'image reçue (pour le cadrage automatique)
  if (d.stats) {
    for (const t of tuiles.values()) {
      if (t.iframe && !t.ecran && e.source === t.iframe.contentWindow) {
        const r = lireTaille(d.stats);
        if (r && (!t.res || t.res.w !== r.w || t.res.h !== r.h)) { t.res = r; appliquerCadre(t); }
        // invité au micro seul (sans caméra) : la salle est connectée mais ne donne aucune image.
        // Après quelques secondes, son initiale remplace « Connexion… » (comme une caméra coupée par la régie).
        if (r) { t.sonSeulDepuis = 0; t.el.classList.remove('sans-image'); }
        else if (/audio/i.test(JSON.stringify(d.stats))) {
          t.sonSeulDepuis = t.sonSeulDepuis || Date.now();
          if (Date.now() - t.sonSeulDepuis > 4000) t.el.classList.add('sans-image');
        }
        break;
      }
    }
    return;
  }
  // 4) niveaux sonores des tuiles
  if (d.loudness !== undefined) {
    for (const t of tuiles.values()) {
      if (t.iframe && e.source === t.iframe.contentWindow) {
        const n = niveauSonore(d);
        t.niveau = Math.max(t.niveau, n);
        if (n > 6 && !t.ecran && etat && (etat.onair || []).includes(t.id)) dernierParole = performance.now();
        t.niveauRecu = true;
        if (n > 12) t.voixA = performance.now();
        break;
      }
    }
  }
});

/* ----- La sortie OBS signale sa présence à la régie (voyant « Sortie OBS ») ----- */
if (!PREVIEW && !DEMO) setInterval(() => { for (const f of [hote && hote.iframe, ecouteRegie]) if (f) ordre(f, { sendData: { studioSebSortie: { v: VERTICAL ? 1 : 0, besoin: fichierDemande() } }, type: 'rpcs' }); }, 3000);
// dans un aperçu (chez un invité), c'est la page qui m'intègre qui demande le fichier à la régie
if (PREVIEW && window.parent !== window) setInterval(() => { const b = fichierDemande(); if (b) window.parent.postMessage({ studioSebBesoin: b }, location.origin); }, 3000);

/* ----- Démarrage ----- */
if (DEMO) {
  const noms = [session.hote, 'Margaux', 'Karim', 'Elsa', 'Yanis', 'Léa', 'Malik', 'Inès', 'Hugo', 'Sarah', 'Nora', 'Théo', 'Jade', 'Lucas', 'Emma', 'Rayan', 'Chloé', 'Adam', 'Lina'];
  const st = etatParDefaut(session);
  st.scene = SCENE_FORCEE || 'live';
  st.noms = {}; st.onair = [];
  for (let i = 0; i < Math.min(DEMO, 18); i++) { const id = 'demo' + i; st.noms[id] = noms[i]; st.onair.push(id); creerTuile(id, noms[i], { demo: true }); }
  const nSrc = Math.min(4, parseInt(Q.get('sources') || '1', 10));
  st.sources = Array.from({ length: nSrc }, (_, i) => ({ type: 'ecran', ref: 'demoecran' + i, nom: Q.get('srcnom') || 'Source ' + (i + 1), actif: true, demo: true }));
  if (Q.get('mode')) { st.mode = Q.get('mode'); st.reaction = { coin: Q.get('coin') || 'bd', taille: Q.get('taille') || 'm', cote: Q.get('cote') || 'haut', petit: Q.get('petit') || 'camera', vdispo: Q.get('vdispo') || 'pile' }; }
  if (Q.get('defilant')) st.defilant = { texte: Q.get('defilant'), actif: true };
  st.layout = Q.get('layout') || 'grille';
  if (Q.get('visibles')) st.visibles = st.onair.slice(0, +Q.get('visibles'));
  if (Q.get('quiz')) st.quiz = { dispo: Q.get('qdispo') || 'centre', active: { qid: 'd', q: Q.get('qlong') ? 'Dans quel film, sorti en 2006 et réalisé par Martin Campbell, Daniel Craig enfile-t-il pour la toute première fois le smoking de James Bond ?' : 'Dans quel film Daniel Craig devient-il 007 ?', choix: ['Casino Royale', 'Skyfall', 'Spectre', 'Quantum of Solace'], duree: 15, debut: Date.now() - (+Q.get('qecoule') || 0) * 1000, revele: Q.get('quiz') === 'revele', bonne: 0, resultats: [{ nom: 'Margaux', ms: 2300, pts: 1023 }, { nom: 'Elsa', ms: 4100, pts: 863 }, { nom: 'Karim', ms: 7800, pts: 740 }], votes: [3, 1, 0, 1], nbRep: Q.get('quiz') === 'revele' ? 5 : 3, img: /^img\/demo\/[\w-]+\.(svg|webp|jpg|png)$/.test(Q.get('qimg') || '') ? Q.get('qimg') : null, public: Q.get('qpub') ? { revele: true, pct: +Q.get('qpub').split(',')[0] || 0, n: +Q.get('qpub').split(',')[1] || 0 } : null }, style: Q.get('qstyle') || 'theme' };
  if (Q.get('st')) setTimeout(() => afficherST({ ecran: true, l: [{ nom: 'Margaux', c: Q.get('st') === 'neutre' ? '' : '#FFD84D', t: 'Franchement, le deuxième film est encore meilleur que le premier.' }, { nom: (etat && etat.hote) || 'Alex', c: Q.get('st') === 'neutre' ? '' : '#FFFFFF', t: 'Attends, tu oublies la scène du ver des sables, elle est folle' }] }), 600);
  if (Q.get('st')) st.st = { actif: true, ecran: true };
  if (Q.get('ststyle') === 'cinema') document.body.classList.add('st-cinema');   // démo : sous-titres façon film, sans boîte
  if (Q.get('watch')) st.watch = { titre: (Q.get('wtitre') || 'Dune : Deuxième Partie').slice(0, 60), pos: 2537, ref: Date.now(), lecture: Q.get('watch') !== 'pause', duree: Q.get('wsans') ? 0 : 9960, top: Q.get('watch') === 'top' ? Date.now() + 3600 : null, pastille: true, style: Q.get('wstyle') || 'bandeau', mode: Q.get('wmode') || 'ecoule', episode: Q.get('wep') || '' };
  if (Q.get('fil')) st.chatFil = { actif: true, msgs: [{ p: 'youtube', a: 'Elsa', t: 'Salut tout le monde !' }, { p: 'twitch', a: 'BondFan_007', t: 'Daniel Craig reste le meilleur Bond, Casino Royale est un chef-d\'œuvre.' }, { p: 'youtube', a: 'Malik', t: 'Vous parlez de Skyfall à quelle heure ?' }, { p: 'twitch', a: 'lea_cine', t: 'Team Sean Connery ici' }, { p: 'youtube', a: 'Hugo', t: 'La scène du train est incroyable' }] };
  if (Q.get('chat')) { st.chatAffiche = { p: Q.get('chat'), auteur: 'BondFan_007', texte: Q.get('clong') ? 'Question pour l\'invité : c\'est quoi le film que tu as le plus revu dans ta vie, et pourquoi tu y reviens toujours, même en connaissant chaque réplique par cœur ?' : 'Daniel Craig reste le meilleur Bond, Casino Royale est un chef-d\'œuvre !', ts: 1 }; st.chatStyle = Q.get('cstyle') || 'bulle'; }
  if (Q.get('classement')) st.quiz = { style: Q.get('qstyle') || 'theme', dispo: Q.get('qdispo') || 'centre', afficherScores: true, classement: ['Margaux', 'Karim', 'Elsa', 'Yanis', 'Léa', 'Malik', 'Inès', 'Hugo'].slice(0, +Q.get('classement') > 1 ? +Q.get('classement') : 3).map((nom, i) => ({ nom, pts: 2850 - i * 310 })) };
  if (Q.get('qr')) st.qr = { lien: 'https://seb77330.github.io/obseb/', titre: Q.get('qrtitre') ?? 'Abonne-toi à la chaîne', coin: Q.get('qr'), taille: Q.get('qrtaille') || 'm', ts: 1, jouer: Q.get('qrjouer') === '1' };
  if (Q.get('intro')) st.introStyle = Q.get('intro');
  if (Q.get('outro')) st.outroStyle = Q.get('outro');
  if (Q.get('compte')) { st.debutCompte = Date.now() - (+Q.get('ecoule') || 0) * 1000; st.fin = st.debutCompte + +Q.get('compte') * 1000; }
  st.message = Q.get('msg') || 'Pose tes questions dans le chat';
  if (Q.get('masquer')) st.masquer = Object.fromEntries(Q.get('masquer').split(',').map(k => [k, true]));
  if (Q.get('plein')) st.camPlein = true;
  appliquerEtat(st);
  if (Q.get('vivant')) demoVivante(st);
} else {
  hote = creerTuile(idHote(session), session.hote);
  appliquerEtat(etatParDefaut(session));
  // L'état de la régie arrive aussi par son écoute de la salle (<salle>_regie), toujours là, même quand
  // ta caméra n'est pas démarrée : sans elle, OBS ne savait ni qui est dans le live ni quelle scène jouer (aucun son).
  if (!transportSession()) {
    ecouteRegie = document.createElement('iframe');
    ecouteRegie.allow = IFRAME_ALLOW;
    ecouteRegie.setAttribute('aria-hidden', 'true');
    ecouteRegie.style.cssText = 'position:fixed;left:-20px;top:-20px;width:2px;height:2px;opacity:0;pointer-events:none;border:0';
    ecouteRegie.src = urlVoir(session, session.room + '_regie', { noaudio: true, novideo: true });
    document.body.appendChild(ecouteRegie);
  }
}

/* ----- Démo « vivante » (vitrine de l'accueil) : la parole passe d'une personne à l'autre,
   les messages du chat arrivent, les votes du quiz montent puis la bonne réponse s'affiche ----- */
function demoVivante(st) {
  const gens = () => [...tuiles.values()].filter(t => !t.ecran && etat.onair.includes(t.id));
  let qui = 0, tour = 0;
  setInterval(() => { const g = gens(); if (g.length > 1) g[qui % g.length].niveau = 40; }, 150);
  setInterval(() => { qui++; }, 2300);
  const MSGS = [
    ['youtube', 'Elsa', 'Le générique est incroyable 🔥'],
    ['twitch', 'BondFan_007', 'Casino Royale, meilleur Bond, point final.'],
    ['youtube', 'lea_cine', 'Vous faites ça chaque semaine ? Je reviens !'],
    ['twitch', 'Malik', 'Team Margaux sur ce débat 😂']
  ];
  setInterval(() => {
    tour++;
    const e = Object.assign({}, etat);
    if (st.chatAffiche) { const m = MSGS[tour % MSGS.length]; e.chatAffiche = Object.assign({}, st.chatAffiche, { p: m[0], auteur: m[1], texte: m[2], ts: Date.now() }); }
    if (st.quiz && st.quiz.active) {
      const a = Object.assign({}, etat.quiz.active), v = a.votes.slice();
      if (a.revele) { a.revele = false; a.debut = Date.now(); v.fill(0); a.nbRep = 0; }
      else if (Date.now() - a.debut > a.duree * 1000 - 2000) a.revele = true;
      else { v[Math.random() < .6 ? 0 : 1 + Math.floor(Math.random() * 3)]++; a.nbRep = v.reduce((x, y) => x + y, 0); }
      a.votes = v; e.quiz = Object.assign({}, etat.quiz, { active: a });
    }
    appliquerEtat(e);
  }, 1400);
}

/* « Baisser les autres » (option de la régie) : quand une personne parle, le son des autres descend à 30 %, puis remonte
   doucement 0,8 s après qu'elle s'est tue. Si plusieurs parlent en même temps, personne ne baisse (une discussion animée reste entière).
   Le niveau mesuré est celui qui arrive, avant le volume : baisser quelqu'un ne l'empêche pas d'être repéré quand il parle. */
var ATTENUATION = 0.3;
// la demande de niveau envoyée au chargement arrive parfois avant que la fenêtre soit prête : on la redit tant que rien n'arrive
if (!PREVIEW && !DEMO) setInterval(() => { for (const t of tuiles.values()) if (t.iframe && !t.niveauRecu) ordre(t.iframe, { getLoudness: true }); }, 2000);
if (!PREVIEW && !DEMO) setInterval(() => {
  if (!etat) return;
  const maintenant = performance.now();
  const voix = [...tuiles.values()].filter(t => !t.ecran && t.iframe && (etat.onair || []).includes(t.id) && maintenant - (t.voixA || 0) < 800);
  let change = false;
  for (const t of tuiles.values()) {
    const a = !!etat.attenuer && !t.ecran && voix.length === 1 && voix[0] !== t;
    if (!!t.attenue !== a) { t.attenue = a; change = true; }
  }
  if (change) appliquerVolumes();
}, 150);

/* ----- Ton écran capturé par OBS (21/12) : qualité native, sans passer par le navigateur -----
   La tuile garde sa place dans la mise en page, mais dans OBS elle devient un « trou » : le fond du live est découpé
   à cet endroit et la capture d'OBS, posée juste sous la page, apparaît à travers. Les caméras posées par-dessus
   (mode jeu) restent visibles. Dans les aperçus, la tuile dit simplement « Capturé par OBS ». */
const estCaptureObs = id => sourcesActives().some(x => x.ref === id && x.obs);
function opaciteVisible(el) {
  let o = 1;
  for (let e = el; e && e.id !== 'stage'; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || '1');
  return o > 0.5;
}
function rectScene(el) {
  const s = $('#stage').getBoundingClientRect(), r = el.getBoundingClientRect(), k = s.width / LARG || 1;
  return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
}
let masqueAvant = '';
function majTrouObs() {
  const trous = [];
  for (const t of tuiles.values()) {
    const obs = t.ecran && estCaptureObs(t.id);
    t.el.classList.toggle('capture-obs', obs);
    if (obs && !PREVIEW && opaciteVisible(t.el)) trous.push(rectScene(t.el));
  }
  document.body.classList.toggle('trou-obs', trous.length > 0);
  let m = '';
  if (trous.length) {
    // les caméras visibles par-dessus le trou sont remises (mode jeu : ta caméra sur le jeu)
    const cams = [...document.querySelectorAll('#tuiles > .tuile')].filter(opaciteVisible).map(rectScene);
    const couches = [...cams.map(r => [r, 'add']), ...trous.map(r => [r, 'exclude']), [{ x: 0, y: 0, w: LARG, h: HAUT }, 'add']];
    const px = v => Math.round(v) + 'px';
    m = JSON.stringify(couches);
    if (m !== masqueAvant) {
      const st = $('#stage').style;
      st.maskImage = couches.map(() => 'linear-gradient(#000,#000)').join(',');
      st.maskRepeat = 'no-repeat';
      st.maskPosition = couches.map(([r]) => px(r.x) + ' ' + px(r.y)).join(',');
      st.maskSize = couches.map(([r]) => px(r.w) + ' ' + px(r.h)).join(',');
      st.maskComposite = couches.map(([, c]) => c).join(',');
    }
  } else if (masqueAvant) {
    const st = $('#stage').style;
    st.maskImage = st.maskRepeat = st.maskPosition = st.maskSize = st.maskComposite = '';
  }
  masqueAvant = m;
}
setInterval(majTrouObs, 120);
