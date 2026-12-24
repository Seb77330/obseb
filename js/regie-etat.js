/* Régie : horloge, niveau de ton micro, et barre d'état en bas de l'écran.
   Chaque voyant dit en un coup d'œil si la chose marche (vert), demande ton attention (orange),
   est en panne (rouge) ou n'est pas utilisée (gris). Un clic ouvre le bon réglage. */
'use strict';

/* ----- Horloge ----- */
const elHorloge = $('#horloge');
function majHorloge() { elHorloge.textContent = new Date().toLocaleTimeString('fr-FR', { hour12: false }); }
setInterval(majHorloge, 500); majHorloge();

/* ----- Niveau de ton micro (mesuré ici, sans rien changer à ce qui part dans le live) ----- */
var alerteVoix = null;   // gros avertissement « on ne t’entend pas » (créé au premier besoin)
let microFlux = null, microCtx = null, microVu = 0, microEtat = 'off', microBoucle = null, microDebut = 0;
async function ecouterMicro() {
  if (microFlux || microEtat === 'ouverture') return;
  microEtat = 'ouverture';
  let choix = {};
  try { choix = JSON.parse(localStorage.getItem(CLE_CAM) || '{}'); } catch (e) { /* rien */ }
  try {
    microFlux = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: choix.mic ? { exact: choix.mic } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    microCtx = new (window.AudioContext || window.webkitAudioContext)();
    // ouverte sans clic, l'écoute démarre « en pause » dans Chrome : elle n'entend alors que du silence (« aucun son »).
    // On la relance tout de suite, puis au premier clic ou à la première touche.
    const relancer = () => { if (microCtx && microCtx.state === 'suspended') microCtx.resume().catch(() => {}); };
    relancer(); addEventListener('pointerdown', relancer); addEventListener('keydown', relancer);
    const an = microCtx.createAnalyser(); an.fftSize = 1024;
    microCtx.createMediaStreamSource(microFlux).connect(an);
    const d = new Float32Array(an.fftSize);
    microEtat = 'ok'; microDebut = Date.now();
    microBoucle = setInterval(() => {
      an.getFloatTimeDomainData(d);
      let s = 0; for (const v of d) s += v * v;
      const db = 20 * Math.log10(Math.sqrt(s / d.length) || 1e-6);          // -60 dB (silence) à 0 dB (saturation)
      const n = Math.max(0, Math.min(50, (db + 60) / 60 * 50));
      const c = cartes.get(ID_HOTE);
      if (c && !etat.muet[ID_HOTE]) c.niveau = Math.max(c.niveau, n);
      if (db > -52) microVu = Date.now();
    }, 80);
  } catch (e) { microEtat = 'ko'; }
}
function lacherMicro() {
  clearInterval(microBoucle);
  if (microFlux) microFlux.getTracks().forEach(t => t.stop());
  if (microCtx) microCtx.close().catch(() => {});
  microFlux = microCtx = null; microEtat = 'off';
}
const cameraDemarree = () => !$('#cam-direct').hidden;

/* ----- Barre d'état ----- */
const barre = $('#etat-studio');
const VOYANTS = ['camera', 'micro', 'sortie', 'invites', 'chat', 'diffusion', 'serveur'];
const NOMS_VOYANTS = { camera: 'Caméra', micro: 'Micro', sortie: 'Sortie OBS', invites: 'Invités', chat: 'Chat', diffusion: 'Diffusion', serveur: 'Serveur' };
const IC_VOYANT = {
  camera: '<path d="M3 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M15 10.5l6-3.5v10l-6-3.5"/>',
  micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  sortie: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  invites: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.8a3 3 0 0 1 0 5.4M17.5 14.2a5.5 5.5 0 0 1 3 4.8"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  diffusion: '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
  serveur: '<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.01M8 16.5h.01"/>'
};
const elsVoyant = {};
for (const id of VOYANTS) {
  const b = document.createElement('button');
  b.dataset.court = NOMS_VOYANTS[id];
  b.dataset.id = id;
  b.innerHTML = `<span class="vy-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC_VOYANT[id]}</svg><span class="voyant"></span></span><span class="txt"></span>`;
  barre.appendChild(b); elsVoyant[id] = b;
}
const elDirect = document.createElement('button');
elDirect.className = 'pousse'; elDirect.innerHTML = '<span class="voyant"></span><span class="txt"></span>';
elDirect.onclick = () => $('#btn-direct').click();
barre.appendChild(elDirect);

const frais = (t, ms) => !!t && Date.now() - t < ms;
function poser(el, niveau, texte, aide) {
  el.querySelector('.voyant').className = 'voyant' + (niveau === 'off' ? '' : ' ' + niveau);
  el.dataset.niveau = niveau;
  // tout va bien, ou pas utilisé : juste le nom. Le détail s'affiche au survol, et en clair dès qu'il y a un souci.
  // régie épurée : le texte ne change jamais (rien ne bouge dans la barre), seul le voyant change de couleur ; le détail est au survol
  const calme = niveau === 'ok' || niveau === 'off' || document.body.classList.contains('regie-simple'), court = el.dataset.court;
  el.querySelector('.txt').innerHTML = court && calme ? court : texte;
  el.title = [court && calme ? texte.replace(/<[^>]+>/g, '') : '', aide || ''].filter(Boolean).join('. ');
  el.setAttribute('aria-label', el.title || texte.replace(/<[^>]+>/g, ''));
}
function majEtatStudio() {
  // le micro n'est écouté que quand ta caméra tourne (et relâché si tu changes d'appareil)
  const micEnvoye = cameraDemarree() || (typeof micSeulActif !== 'undefined' && micSeulActif);
  if (micEnvoye) ecouterMicro(); else if (microFlux) lacherMicro();

  // Caméra
  if (!cameraDemarree()) poser(elsVoyant.camera, 'off', 'Caméra : pas démarrée', 'Ta voix part déjà\u00a0; démarre ta caméra pour qu\u2019on te voie');
  else if (!statsCamera || !frais(statsCamera.vu, 10000)) poser(elsVoyant.camera, 'att', 'Caméra : démarrage…', 'En attente des premières mesures');
  else poser(elsVoyant.camera, 'ok', '<b>Caméra</b>', infoEnvoiCamera() + (statsCamera.kbps ? ' (' + (statsCamera.kbps / 1000).toFixed(1).replace('.', ',') + ' Mb/s)' : ''));

  // Micro
  if (!micEnvoye) poser(elsVoyant.micro, 'off', 'Micro : pas démarré');
  else if (etat.muet[ID_HOTE]) poser(elsVoyant.micro, 'ko', '<b>Micro coupé</b>', 'Tu es en muet : clique pour remettre le son');
  else if (microEtat === 'ko') poser(elsVoyant.micro, 'off', 'Micro : niveau non mesuré', 'Le micro part dans le live, mais je ne peux pas afficher son niveau ici');
  else if (frais(microVu, 15000)) poser(elsVoyant.micro, 'ok', '<b>Micro</b> · ça capte', 'Ton micro capte du son');
  else if (microCtx && microCtx.state === 'suspended') poser(elsVoyant.micro, 'att', '<b>Micro</b> : clique ici', 'Le navigateur attend un clic pour mesurer ton micro');
  else poser(elsVoyant.micro, 'off', '<b>Micro</b> : silence', 'Rien entendu depuis 15 secondes. Parle un peu ; sinon clique sur « Changer » sous ta caméra et choisis le bon micro');
  majAlerteVoix(micEnvoye);

  // Sortie OBS
  const h = frais(sortieVue.horizontal, 10000), v = frais(sortieVue.vertical, 10000);
  if (h || v) poser(elsVoyant.sortie, 'ok', `<b>Sortie OBS</b> · ${h && v ? 'horizontal et vertical' : h ? 'horizontal' : 'vertical'}`, 'La source navigateur d\'OBS reçoit bien le programme');
  else if (statsCamera && statsCamera.n !== null && statsCamera.n <= 1) poser(elsVoyant.sortie, 'att', 'Sortie OBS : pas branchée', 'Aucune source OBS ne reçoit le programme. Clique pour copier le lien OBS.');
  else poser(elsVoyant.sortie, 'off', 'Sortie OBS : non détectée', 'Clique pour copier le lien à mettre dans une source navigateur d\'OBS');

  // Invités
  const invites = [...presents.keys()].filter(id => id !== ID_HOTE && !estEcran(id) && !camsLocales.has(id));
  // micro seul (pas d'image) ou invité en coulisses (il n'envoie qu'un aperçu léger) : rien à juger, ce n'est pas une connexion faible
  const faibles = invites.filter(id => { const q = qualites.get(id); return q && q.h > 0 && etat.onair.includes(id) && (q.h < 480 || q.kbps < 600); });
  if (!invites.length) poser(elsVoyant.invites, 'off', 'Invités : aucun', 'Clique pour copier le lien à envoyer à tes invités');
  else if (faibles.length) poser(elsVoyant.invites, 'att', `<b>${invites.length} invité${invites.length > 1 ? 's' : ''}</b> · ${faibles.length} connexion${faibles.length > 1 ? 's' : ''} faible${faibles.length > 1 ? 's' : ''}`, faibles.map(id => etat.noms[id]).join(', ') + ' : image dégradée');
  else poser(elsVoyant.invites, 'ok', `<b>${invites.length} invité${invites.length > 1 ? 's' : ''}</b>`, 'Tous tes invités ont une bonne connexion');

  // Chat
  const chats = ['twitch', 'youtube'].filter(p => $('#chat-etat-' + p).classList.contains('ok'));
  const chatKo = ['twitch', 'youtube'].filter(p => $('#chat-etat-' + p).classList.contains('ko'));
  if (chats.length) poser(elsVoyant.chat, chatKo.length ? 'att' : 'ok', `<b>Chat</b> · ${chats.map(p => p[0].toUpperCase() + p.slice(1)).join(', ')}`, 'Les messages arrivent dans l\'onglet Chat');
  else if (chatKo.length) poser(elsVoyant.chat, 'ko', '<b>Chat</b> : connexion perdue', 'Ouvre l\'onglet Chat pour voir le détail');
  else poser(elsVoyant.chat, 'off', 'Chat : non connecté', 'Connecte Twitch ou YouTube dans l\'onglet Chat');

  // Diffusion
  const pretes = plateformesPretes().length;
  poser(elsVoyant.diffusion, pretes ? 'ok' : 'off', pretes ? `<b>Diffusion</b> · ${pretes} plateforme${pretes > 1 ? 's' : ''} prête${pretes > 1 ? 's' : ''}` : 'Diffusion : aucune plateforme', 'Les plateformes où ton direct partira (onglet Diffusion)');

  // Serveur
  poser(elsVoyant.serveur, session.serveur ? 'ok' : 'off', session.serveur ? '<b>Serveur</b> branché' : 'Envoi par OBS',
    session.serveur ? 'La vidéo passe par ton serveur' : 'Pas de serveur pour ce live : c\'est OBS qui envoie l\'image aux plateformes');

  // Direct
  const d = etat.direct;
  poser(elDirect, d ? 'ko' : 'off', d ? `<b>EN DIRECT</b> depuis <span class="tc">${hms(Date.now() - d.debut)}</span>` : 'Hors antenne · rien ne part', d ? 'Clique pour couper une plateforme ou arrêter le direct' : 'Tu peux tout régler tranquillement : rien ne part tant que tu n\'as pas démarré le direct');
}
/* Les sept chevrons : un par voyant. Un chevron s'enclenche si la chose marche, ou si tu ne t'en sers pas
   (pas de chat, pas d'invité : ça ne bloque rien). La caméra et le micro, eux, doivent être démarrés. */
const NOMS_CHEVRON = { camera: 'Caméra', micro: 'Micro', sortie: 'Sortie OBS', invites: 'Invités', chat: 'Chat', diffusion: 'Diffusion', serveur: 'Serveur' };
function chevrons() {
  majEtatStudio();
  return VOYANTS.map(id => {
    const el = elsVoyant[id], niveau = el.dataset.niveau;
    const ok = niveau === 'ok' || (niveau === 'off' && id !== 'camera' && id !== 'micro');
    return { id, nom: NOMS_CHEVRON[id], ok, texte: el.querySelector('.txt').textContent, aide: el.title };
  });
}
elsVoyant.camera.onclick = () => { montrerPlateau(); $('.carte-moi').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
elsVoyant.micro.onclick = () => { if (etat.muet[ID_HOTE]) { etat.muet[ID_HOTE] = false; envoyer(); majEtatStudio(); toast('Micro rouvert'); } else { montrerPlateau(); $('.carte-moi').scrollIntoView({ block: 'start', behavior: 'smooth' }); } };
elsVoyant.sortie.onclick = () => $('#btn-obs').click();
elsVoyant.invites.onclick = () => $('#btn-invite').click();
elsVoyant.chat.onclick = () => ouvrirOnglet('chat');
elsVoyant.diffusion.onclick = () => ouvrirOnglet('comptes');
elsVoyant.serveur.onclick = () => toast(session.serveur ? 'Ce live passe par ton serveur' : 'Sans serveur, c\'est OBS qui envoie le direct aux plateformes');
setInterval(majEtatStudio, 1000); majEtatStudio();

/* Gros avertissement, impossible à rater, quand ta voix ne part pas alors que des gens peuvent t'entendre
   (invités présents ou direct lancé) : micro coupé, ou rien capté depuis 30 secondes. Un clic règle le cas simple. */
function elAlerteVoix() {
  if (alerteVoix) return alerteVoix;
  alerteVoix = document.createElement('button');
  alerteVoix.type = 'button'; alerteVoix.id = 'alerte-voix'; alerteVoix.hidden = true;
  $('#moniteur').appendChild(alerteVoix);
  alerteVoix.onclick = () => {
    if (etat.muet[ID_HOTE]) { etat.muet[ID_HOTE] = false; envoyer(); majEtatStudio(); toast('Micro rouvert'); }
    else { montrerPlateau(); $('.carte-moi')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  };
  return alerteVoix;
}
function majAlerteVoix(micEnvoye) {
  const public_ = etat.direct || (typeof presents !== 'undefined' && [...presents.keys()].some(id => id !== ID_HOTE && !String(id).endsWith('_regie')));
  let txt = '';
  if (public_ && etat.muet[ID_HOTE]) txt = 'Ton micro est coupé\u00a0: personne ne t\u2019entend. Clique ici pour le rouvrir.';
  else if (public_ && micEnvoye && microEtat === 'ok' && microCtx && microCtx.state === 'running' && microDebut && Date.now() - microDebut > 30000 && !frais(microVu, 30000)) txt = 'On ne t\u2019entend pas\u00a0: ton micro ne capte rien depuis 30\u00a0secondes. Clique ici pour le changer.';
  const el = elAlerteVoix(); el.hidden = !txt; el.textContent = txt;
}

/* Vérification avant le direct : ce qui fait rater un live, en clair, avec quoi faire.
   « important » = on te le dit en rouge et le bouton devient « Démarrer quand même ». */
function verifsAvantDirect() {
  majEtatStudio();
  const v = [];
  const micEnvoye = cameraDemarree() || (typeof micSeulActif !== 'undefined' && micSeulActif);
  if (etat.muet[ID_HOTE]) v.push({ nom: 'Ta voix', ok: false, important: true, aide: 'Ton micro est coupé\u00a0: clique sur l\u2019icône micro sous ta case pour le rouvrir.' });
  else if (!micEnvoye) v.push({ nom: 'Ta voix', ok: false, important: true, aide: 'Ton micro ne part pas encore. Recharge la régie.' });
  else if (microEtat !== 'ko' && !frais(microVu, 20000)) v.push({ nom: 'Ta voix', ok: false, important: true, aide: 'Rien capté depuis 20\u00a0secondes. Dis quelques mots\u00a0; si rien ne bouge, clique sur «\u00a0Changer\u00a0» sous ta case.' });
  else v.push({ nom: 'Ta voix', ok: true, aide: 'Ton micro capte et part vers tout le monde.' });
  const nomDe = id => (etat.noms && etat.noms[id]) || 'Un invité';
  const invites = (etat.onair || []).filter(id => id !== ID_HOTE && !(typeof camsLocales !== 'undefined' && camsLocales.has(id)) && !(typeof estEcran === 'function' && estEcran(id)));
  const sourds = invites.filter(id => { const c = cartes.get(id); const coupe = (typeof coupesInvites !== 'undefined' && coupesInvites.get(id) || {}).mic; return c && !coupe && !c.sonRecu; });
  if (!invites.length) v.push({ nom: 'Invités', ok: true, aide: 'Personne à l\u2019antenne pour l\u2019instant.' });
  else if (sourds.length) v.push({ nom: 'Invités', ok: false, important: true, aide: 'Aucun son reçu de\u00a0: ' + sourds.map(nomDe).join(', ') + '. Demande-lui de parler\u00a0; sinon, sur sa page, «\u00a0Changer\u00a0» puis le micro de son casque.' });
  else v.push({ nom: 'Invités', ok: true, aide: invites.length + ' à l\u2019antenne, tous entendus.' });
  const so = elsVoyant.sortie.dataset.niveau;
  v.push({ nom: 'OBS', ok: so === 'ok', important: so !== 'ok', aide: so === 'ok' ? 'OBS reçoit l\u2019image.' : 'OBS ne reçoit pas encore l\u2019image\u00a0: ouvre OBS et vérifie la source MESA (roue crantée › OBS).' });
  const di = elsVoyant.diffusion.dataset.niveau;
  if (di && di !== 'off') v.push({ nom: 'Diffusion', ok: di === 'ok', important: di === 'ko', aide: elsVoyant.diffusion.title || '' });
  const lim = +session.limite || 0;
  if (lim) v.push({ nom: 'Arrêt automatique', ok: false, important: false, aide: 'Le live s\u2019arrêtera tout seul au bout de ' + dureeTexte(lim).trim() + '. Pour l\u2019éviter\u00a0: Visuel › Nom et date › «\u00a0Jamais\u00a0».' });
  return v;
}
