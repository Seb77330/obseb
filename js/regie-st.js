/* Régie : sous-titres en direct.
   Chaque personne est transcrite par son propre navigateur, puis son texte arrive ici avec son nom.
   La régie l'affiche à l'écran (si tu le veux) et garde les répliques du direct, avec leur minutage,
   pour que tu puisses les corriger et les télécharger depuis « Lives terminés ». */
'use strict';

etat.st = Object.assign({ actif: false, ecran: true, parCouleur: true, couleurs: {}, moteur: 'navigateur', langue: 'fr', traduire: '' }, etat.st || {});
/* Couleurs lisibles sur fond sombre, bien distinctes entre elles. La première personne (toi) est en blanc. */
const PALETTE_ST = ['#FFFFFF', '#FFD84D', '#5FD4FF', '#7BE08A', '#FF9ECF', '#FFA95C', '#B9A5FF', '#6FE3C8', '#FF8A80'];
function couleurST(id) {
  const c = etat.st.couleurs;
  if (!c[id]) { const prises = Object.values(c); c[id] = PALETTE_ST.find(x => !prises.includes(x)) || PALETTE_ST[Object.keys(c).length % PALETTE_ST.length]; }
  return c[id];
}
const CLE_ST = 'studioSeb:st:' + session.room;
const stLignes = new Map();     // id -> { t, f, vu } : ce que chacun est en train de dire
const stDebuts = new Map();     // id -> heure du début de la phrase en cours
let stArchive = null;           // { debut: heure de début du direct, segs: [{ a, b, id, nom, t }] }
try { stArchive = JSON.parse(localStorage.getItem(CLE_ST) || 'null'); } catch (e) { stArchive = null; }

const hoteALAntenne = () => etat.onair.some(estMaCamera);

/* Un texte arrive (de toi ou d'un invité) */
function sousTitreRecu(id, st) {
  if (!etat.st.actif || !st || typeof st.t !== 'string') return;
  const moi = id === ID_HOTE;
  if (etat.muet[id] || !(moi ? hoteALAntenne() : etat.onair.includes(id))) return;      // hors antenne ou en muet : rien
  const t = st.t.replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!t) return;
  if (!stDebuts.has(id)) stDebuts.set(id, Date.now());
  stLignes.set(id, { t, f: !!st.f, vu: Date.now() });
  if (st.f) {
    const debut = stDebuts.get(id); stDebuts.delete(id);
    garderReplique(id, debut, Date.now(), t);
  }
  diffuserST();
}
/* Les répliques ne sont gardées que pendant le direct : leur minutage suit alors le replay */
function garderReplique(id, debut, fin, t) {
  const d = etat.direct; if (!d) return;
  if (!stArchive || stArchive.debut !== d.debut) stArchive = { debut: d.debut, segs: [] };
  stArchive.segs.push({ a: Math.max(0, debut - d.debut - 300), b: Math.max(0, fin - d.debut), id, nom: etat.noms[id] || '', t });
  sauverST();
}
function sauverST() {
  clearTimeout(sauverST.t);
  sauverST.t = setTimeout(() => { try { localStorage.setItem(CLE_ST, JSON.stringify(stArchive)); } catch (e) { /* plus de place */ } majST(); }, 800);
}
/* Envoi à l'écran : les deux dernières personnes qui parlent */
function diffuserST() {
  if (diffuserST.t) return;
  diffuserST.t = setTimeout(() => {
    diffuserST.t = null;
    const maintenant = Date.now();
    for (const [id, l] of stLignes) if (maintenant - l.vu > (l.f ? 4500 : 7000)) { stLignes.delete(id); stDebuts.delete(id); }
    const l = [...stLignes].sort((a, b) => a[1].vu - b[1].vu).slice(-2)
      .map(([id, x]) => ({ nom: etat.noms[id] || '', t: texteAffiche(id, x.t), c: etat.st.parCouleur ? couleurST(id) : '' }))
      .filter(x => x.t);
    const msg = { ecran: !!(etat.st.actif && etat.st.ecran), l };
    ordre(maCamera, { sendData: { studioSebST: msg }, type: 'pcs' }); if (typeof ecouteSalle !== 'undefined') ordre(ecouteSalle, { sendData: { studioSebST: msg }, type: 'pcs' });
    ordre(apercu, { studioSebST: msg });
  }, 150);
}
setInterval(() => { if (stLignes.size) diffuserST(); }, 1000);

/* ----- Sous-titres traduits à l'écran, par Chrome (API Translator), sur cet ordinateur : rien n'est envoyé ailleurs.
   Les invités n'ont rien à faire : leur texte arrive ici, et c'est la régie qui traduit avant d'envoyer à l'écran.
   Le replay et les fichiers gardent toujours la langue d'origine. ----- */
const trad = { cache: new Map(), enCours: new Set(), outils: new Map(), dernier: new Map(), file: Promise.resolve(), etat: '', pourcent: 0, detecteur: null };
const tradPossible = () => typeof self !== 'undefined' && 'Translator' in self;
function outilTrad(source, cible) {
  const cle = source + '>' + cible;
  if (!trad.outils.has(cle)) {
    const p = (async () => {
      const dispo = await Translator.availability({ sourceLanguage: source, targetLanguage: cible });
      if (dispo === 'unavailable') throw Object.assign(new Error('paire'), { code: 'paire' });
      // un téléchargement doit partir d'un clic (règle de Chrome) : sans clic récent, on attend « Activer »
      if (dispo !== 'available' && !(navigator.userActivation && navigator.userActivation.isActive)) throw Object.assign(new Error('geste'), { code: 'geste' });
      let pret = false;
      const outil = await Translator.create({
        sourceLanguage: source, targetLanguage: cible,
        monitor(m) { m.addEventListener('downloadprogress', e => { if (pret) return; trad.etat = 'chargement'; trad.pourcent = Math.round((e.loaded || 0) * 100); majTrad(); }); },
      });
      pret = true; trad.etat = 'ok'; majTrad();
      return outil;
    })();
    p.catch(e => { trad.outils.delete(cle); trad.etat = e && e.code ? e.code : 'erreur'; majTrad(); });
    trad.outils.set(cle, p);
  }
  return trad.outils.get(cle);
}
/* La langue d'une phrase : le français, sauf si l'animateur a choisi « langue reconnue toute seule » */
async function langueDe(t) {
  if (etat.st.langue !== 'auto' || !('LanguageDetector' in self)) return 'fr';
  try {
    if (!trad.detecteur) trad.detecteur = LanguageDetector.create();
    const r = (await (await trad.detecteur).detect(t))[0];
    return r && r.confidence > 0.5 && r.detectedLanguage !== 'und' ? r.detectedLanguage.split('-')[0] : 'fr';
  } catch (e) { trad.detecteur = null; return 'fr'; }
}
/* Le texte montré à l'écran pour une personne : sa phrase traduite, ou sa dernière phrase traduite le temps que
   la nouvelle le soit (pour ne pas sauter d'une langue à l'autre) */
function texteAffiche(id, t) {
  const cible = etat.st.traduire;
  if (!cible || !tradPossible()) return t;
  const cle = cible + '|' + t;
  if (trad.cache.has(cle)) { trad.dernier.set(id, trad.cache.get(cle)); return trad.cache.get(cle); }
  if (!trad.enCours.has(cle)) {
    trad.enCours.add(cle);
    trad.file = trad.file.then(async () => {
      // la phrase a déjà changé (texte provisoire dépassé) : inutile de la traduire
      if (![...stLignes.values()].some(x => x.t === t)) return;
      const source = await langueDe(t);
      const r = source === cible ? t : await (await outilTrad(source, cible)).translate(t);
      trad.cache.set(cle, String(r || '').trim() || t);
      while (trad.cache.size > 300) trad.cache.delete(trad.cache.keys().next().value);
      diffuserST();
    }).catch(() => { /* l'état de la traduction dit pourquoi */ }).finally(() => trad.enCours.delete(cle));
  }
  return trad.dernier.get(id) || '';
}
function majTrad() {
  const info = $('#st-trad-info');
  info.textContent = '';
  if (!etat.st.traduire) { info.hidden = true; return; }
  info.hidden = false;
  if (!tradPossible()) { info.textContent = 'Pour traduire, ouvre la régie dans Chrome (version 138 ou plus récente) sur ordinateur.'; return; }
  if (trad.etat === 'chargement') info.textContent = `Préparation de la traduction (une seule fois) : ${trad.pourcent}\u00a0%`;
  else if (trad.etat === 'paire') info.textContent = 'Chrome ne sait pas encore traduire vers cette langue.';
  else if (trad.etat === 'geste') {
    info.append('Chrome doit d\'abord préparer la traduction sur cet ordinateur. ');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lien-bouton'; b.textContent = 'Préparer';
    b.onclick = () => { trad.etat = ''; outilTrad('fr', etat.st.traduire); majTrad(); };
    info.append(b);
  } else if (trad.etat === 'erreur') info.textContent = 'La traduction n\'a pas pu démarrer dans ce navigateur.';
  else info.textContent = 'Traduit par Chrome, sur ton ordinateur, avec une seconde ou deux de retard. Le replay garde la langue parlée.';
}

/* Ta voix : écoutée ici, sur le micro choisi quand le navigateur le permet */
let stEtatHote = 'arret', stDetailHote = '';
const ecouteHote = creerEcoute(st => sousTitreRecu(ID_HOTE, st), (e, d) => { stEtatHote = e; stDetailHote = d ?? ''; majST(); },
  () => { const p = typeof microFlux !== 'undefined' && microFlux && microFlux.getAudioTracks()[0]; return p && p.readyState === 'live' ? p : null; },
  () => etat.st.moteur, () => etat.st.langue);
function reglerEcouteHote() {
  const veut = etat.st.actif && !$('#cam-direct').hidden && !etat.muet[ID_HOTE];
  if (veut && !ecouteHote.actif()) ecouteHote.demarrer();
  if (!veut && ecouteHote.actif()) ecouteHote.arreter();
  ecouteHote.suivreMoteur();
}
setInterval(reglerEcouteHote, 1000);

/* ----- Réglages (onglet Titres) ----- */
$('#st-actif').checked = !!etat.st.actif;
if (etat.st.actif) $('#pli-st').open = true;   // sous-titres en marche : la partie s'ouvre toute seule
$('#st-ecran').checked = !!etat.st.ecran;
$('#st-actif').onchange = e => {
  etat.st.actif = e.target.checked;
  if (!etat.st.actif) { stLignes.clear(); stDebuts.clear(); }
  envoyer(); reglerEcouteHote(); diffuserST(); majST();
  toast(etat.st.actif ? 'Sous-titres activés : chacun est transcrit sur son ordinateur' : 'Sous-titres arrêtés');
};
$('#st-moteur').value = moteurST(etat.st.moteur);
$('#st-moteur').onchange = e => {
  etat.st.moteur = moteurST(e.target.value);
  envoyer(); reglerEcouteHote(); majST();
  toast(estWhisper(etat.st.moteur) ? 'Whisper : chacun est transcrit par son ordinateur, sans rien envoyer' : 'Transcription par le navigateur (Chrome, Edge)');
};
$('#st-langue').value = etat.st.langue === 'auto' ? 'auto' : 'fr';
$('#st-langue').onchange = e => { etat.st.langue = e.target.value === 'auto' ? 'auto' : 'fr'; envoyer(); majST(); };
$('#st-trad').value = etat.st.traduire || '';
$('#st-trad').onchange = e => {
  etat.st.traduire = e.target.value;
  trad.dernier.clear(); trad.etat = '';
  if (etat.st.traduire && tradPossible()) outilTrad('fr', etat.st.traduire);     // on profite du clic pour préparer la traduction
  envoyer(); diffuserST(); majTrad();
};
if (etat.st.traduire && tradPossible()) outilTrad('fr', etat.st.traduire);
majTrad();
$('#st-ecran').onchange = e => { etat.st.ecran = e.target.checked; envoyer(); diffuserST(); majST(); };
$('#st-couleurs').checked = !!etat.st.parCouleur;
$('#st-couleurs').onchange = e => { etat.st.parCouleur = e.target.checked; envoyer(); diffuserST(); majST(); };
/* Les pastilles : toi, puis chaque invité présent */
let stPaletteCle = '';
function majPaletteST() {
  const box = $('#st-palette');
  const ids = etat.st.actif && etat.st.parCouleur ? [ID_HOTE, ...[...presents.keys()].filter(id => !estCamDistante(id) && !estCamLocale(id) && id !== ID_HOTE)] : [];
  const cle = ids.map(id => id + ':' + (etat.noms[id] || '')).join('|');
  if (cle === stPaletteCle) return;      // rien n'a changé : on ne redessine pas (un choix de couleur peut être ouvert)
  stPaletteCle = cle; box.innerHTML = '';
  for (const id of ids) {
    const el = document.createElement('label');
    el.className = 'st-pers';
    el.innerHTML = '<input type="color"><span></span>';
    el.querySelector('span').textContent = etat.noms[id] || 'Invité';
    const champ = el.querySelector('input');
    champ.value = couleurST(id); champ.title = 'Couleur des sous-titres de ' + (etat.noms[id] || 'cet invité');
    champ.oninput = () => { etat.st.couleurs[id] = champ.value; diffuserST(); };
    champ.onchange = () => envoyer();
    box.appendChild(el);
  }
}
function majST() {
  majPaletteST();
  $('#st-couleurs').disabled = !etat.st.actif;
  const el = $('#st-etat'), v = $('#st-voyant');
  $('#st-ecran').disabled = !etat.st.actif;
  const n = stArchive && etat.direct && stArchive.debut === etat.direct.debut ? stArchive.segs.length : 0;
  let niveau = '', txt;
  const m = moteurST(etat.st.moteur);
  $('#st-moteur-info').textContent = m === 'whisper-turbo'
    ? 'Le plus juste, surtout en français. Il faut une carte graphique récente : sinon, Whisper rapide prend le relais tout seul. Le modèle (environ 760\u00a0Mo) se télécharge une fois par ordinateur, invités compris.'
    : m === 'whisper'
      ? 'La voix ne quitte pas l\'ordinateur et ça marche aussi dans Firefox et Safari. Le modèle (environ 80\u00a0Mo) se télécharge une fois par ordinateur. Il faut un ordinateur assez récent.'
      : 'Le plus léger. Tes invités doivent être sur Chrome ou Edge.';
  $('#st-langue-ligne').hidden = !estWhisper(m);
  // essayé sur une vraie voix : le petit modèle prend parfois le français pour de l'anglais quand il doit deviner
  if (m === 'whisper' && etat.st.langue === 'auto') $('#st-moteur-info').textContent += ' Pour reconnaître la langue toute seule, Whisper précis se trompe beaucoup moins.';
  $('#st-trad').disabled = !etat.st.actif;
  if (!ecouteHote.dispo) { niveau = 'att'; txt = 'Ce navigateur ne sait pas transcrire : ouvre la régie dans Chrome ou Edge, ou choisis Whisper.'; }
  else if (etat.st.actif && stEtatHote === 'chargement') { niveau = 'att'; txt = `Préparation de Whisper : ${stDetailHote || 0}\u00a0% (une seule fois sur cet ordinateur).`; }
  else if (etat.st.actif && stEtatHote === 'erreur') { niveau = 'ko'; txt = 'Whisper n\'a pas pu démarrer : ' + stDetailHote; }
  else if (!etat.st.actif) txt = 'Arrêtés. Rien n\'est transcrit.';
  else if (stEtatHote === 'refuse') { niveau = 'ko'; txt = 'Le navigateur a refusé l\'accès au micro pour la transcription.'; }
  else if ($('#cam-direct').hidden) { niveau = 'att'; txt = 'En attente : démarre ta caméra.'; }
  else if (!etat.direct) { niveau = 'ok'; txt = 'En marche. Les répliques seront gardées à partir du début du direct.'; }
  else { niveau = 'ok'; txt = `En marche · ${n} réplique${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''} pour le replay.`; }
  if (etat.st.actif && m === 'whisper-turbo' && stEtatHote === 'ecoute' && stDetailHote === 'base') txt += ' Pas de carte graphique compatible ici : c\'est Whisper rapide qui transcrit ta voix.';
  v.className = 'voyant' + (niveau ? ' ' + niveau : '');
  el.textContent = txt;
}
setInterval(majST, 2000); majST();
