/* MESA : régie, scènes et cadrages.
   Les scènes de caméras (« Solo », « Duo », « Plateau », et celles que tu ajoutes) retiennent chacune leur cadrage
   et qui elles montrent : etat.plans = [{ id, nom, layout, qui }], qui = 'tous', un nombre (les N premières personnes
   à l'antenne) ou une liste de personnes. Celles qu'une scène ne montre pas restent à l'antenne : on les entend. */
'use strict';

const MAX_PLANS = 6;
/* Depuis le 19/11 : une seule scène de caméras au départ. Elle montre tout le monde à l'antenne et change de nom
   toute seule (Solo, Duo, À 3, À 4…) : on met les invités à l'antenne d'un clic sur leur carte, la mise en page suit. */
const plansParDefaut = () => [{ id: 'plateau', nom: 'Plateau', layout: 'grille', qui: 'tous' }];
if (!Array.isArray(etat.plans) || !etat.plans.length || !etat.scenesAuto) {
  etat.plans = plansParDefaut();
  etat.plan = 'plateau';
  etat.layout = 'grille';
  etat.scenesAuto = true;
}
// un lien https, ou un fichier de ton ordinateur (« fichier:<id> », gardé dans ce navigateur et envoyé à OBS)
const mediaPropre = m => m && typeof m.ref === 'string' && (/^https:\/\//i.test(m.ref) || /^fichier:[\w-]{1,24}$/.test(m.ref))
  ? { type: ['video', 'image', 'web'].includes(m.type) ? m.type : 'web', ref: m.ref.slice(0, 600), nom: String(m.nom || '').slice(0, 40) } : null;
etat.plans = etat.plans.filter(p => p && p.id).slice(0, MAX_PLANS).map(p => Object.assign({
  id: String(p.id), nom: String(p.nom || 'Scène').slice(0, 18), layout: CADRAGES.includes(p.layout) ? p.layout : 'grille',
  qui: p.qui === 'tous' || (Number.isInteger(p.qui) && p.qui > 0) || Array.isArray(p.qui) ? p.qui : 'tous'
}, p.media !== undefined ? { media: mediaPropre(p.media), ensuite: typeof p.ensuite === 'string' ? p.ensuite : '', micros: p.micros === true } : {}));
etat.apresIntro = typeof etat.apresIntro === 'string' ? etat.apresIntro : '';
if (etat.scene === 'partage') etat.scene = 'live';   // l'ancienne scène « Partage » : ce qui est partagé s'affiche maintenant dans les scènes de caméras
const planActif = () => etat.plans.find(p => p.id === etat.plan) || etat.plans[0];
if (!etat.plans.some(p => p.id === etat.plan)) etat.plan = etat.plans[0].id;
// « Vedette » n'est plus proposé (19/11) : ceux qui l'avaient passent en Interview
if (!CADRAGES.includes(etat.layout)) etat.layout = planActif().layout;

/* Qui la scène montre, parmi les personnes à l'antenne (null : tout le monde) */
function visiblesPlan(onair) {
  if (etat.scene !== 'live') return null;
  if (etat.layout === 'solo' && etat.focus && onair.includes(etat.focus)) return [etat.focus];   // « plein cadre » demandé sur une personne
  const p = planActif();
  if (!p || p.qui === 'tous') return null;
  if (typeof p.qui === 'number') return onair.slice(0, p.qui);
  const v = onair.filter(id => p.qui.includes(id));
  return v.length ? v : null;
}
/* Une scène « vidéo » (p.media défini) : la vidéo ou l'image en plein écran, sans caméras ni bandeau (scène « video » de la sortie) */
const estPlanMedia = p => !!p && p.media !== undefined;
function allerPlan(id, garderMode) {
  const p = etat.plans.find(x => x.id === id);
  if (!p) return;
  if (estPlanMedia(p)) {
    if (!p.media) { toast('Cette scène n\'a pas encore de vidéo : clique sur ✎ pour en choisir une'); return; }
    etat.plan = id; etat.focus = null;
    etat.media = p.media; etat.mediaDepuis = Date.now();
    etat.mediaPause = 0; etat.mediaDecale = 0; etat.micsVideo = p.micros === true;   // chaque vidéo part en lecture ; micros selon le réglage de la scène (coupés d'office)
    changerScene('video');
    if (typeof majModes === 'function') majModes();
    majInfosScene();
    return;
  }
  if (!garderMode) etat.mode = 'plateau';
  etat.plan = id; etat.focus = null; etat.layout = p.layout;
  changerScene('live');
  if (typeof majModes === 'function') majModes();
  majInfosScene();
}

/* ----- Vignettes : le vrai cadrage, en tout petit ----- */
function vignetteCadrage(layout, n, mur = true) {
  const ids = Array.from({ length: Math.max(1, Math.min(n, 8)) }, (_, i) => 'p' + i);
  const d = dispositionCadrage(layout, ids, null, { x: 0, y: 0, w: 1780, h: 1000 }, { mur });
  const formes = ids.filter(id => d[id]).map((id, i) => {
    const r = d[id], c = i === 0 ? ' class="q"' : r.z ? ' class="m"' : '';
    if (r.pts) return `<polygon${c} points="${r.pts.map(([x, y]) => `${(r.x + x).toFixed(0)},${(r.y + y).toFixed(0)}`).join(' ')}"/>`;
    return `<rect${c} x="${r.x.toFixed(0)}" y="${r.y.toFixed(0)}" width="${r.w.toFixed(0)}" height="${r.h.toFixed(0)}" rx="46"/>`;
  }).join('');
  return `<svg viewBox="-70 -60 1920 1120" aria-hidden="true">${formes}</svg>`;
}
const VIGNETTES = {
  intro: '<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="14" y="9" width="36" height="5" rx="1.5"/><rect class="q" x="22" y="18" width="20" height="9" rx="2"/></svg>',
  partage: '<svg viewBox="0 0 64 36" aria-hidden="true"><rect class="q" x="4" y="5" width="40" height="26" rx="2"/><rect x="47" y="5" width="13" height="8" rx="1.5"/><rect x="47" y="14" width="13" height="8" rx="1.5"/><rect x="47" y="23" width="13" height="8" rx="1.5"/></svg>',
  watch: '<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="9" y="4" width="22" height="15" rx="1.5"/><rect x="33" y="4" width="22" height="15" rx="1.5"/><rect class="q" x="4" y="23" width="56" height="9" rx="2"/></svg>',
  fin: '<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="14" y="10" width="36" height="5" rx="1.5"/><rect x="24" y="18" width="16" height="2.5" rx="1"/><rect class="q" x="20" y="24" width="24" height="4" rx="2"/></svg>'
};
const NOMS_SCENES = session.ent ? { intro: ['Accueil', 'Accueil : l\'écran d\'attente avant le début'], partage: ['Partage', 'Écran partagé : écran, image, vidéo ou slides'], watch: ['Watch', ''], fin: ['Fin', 'Fin : l\'écran de clôture'] } : { intro: ['Intro', 'Intro : le compte à rebours avant le live'], partage: ['Partage', 'Écran partagé : écran, image, vidéo ou console'], watch: ['Watch', 'Watch Party : le minuteur du film'], fin: ['Outro', 'Outro : l\'écran de fin'] };
const nbAntenne = () => etat.onair.filter(id => id === ID_HOTE || presents.has(id)).length;
const nbPlan = p => p.qui === 'tous' ? Math.max(1, Math.min(nbAntenne(), 8)) : typeof p.qui === 'number' ? p.qui : Math.max(1, p.qui.length);
/* la scène de départ porte le nombre de personnes à l'antenne : Solo, Duo, À 3… */
const nomPlan = p => {
  if (p.id !== 'plateau' || p.qui !== 'tous') return p.nom;
  const n = nbAntenne();
  return n <= 1 ? 'Solo' : n === 2 ? 'Duo' : 'À ' + n;
};
/* Réaction et Jeu sont des scènes : la vidéo (ou le jeu) en grand, ta caméra dans un coin */
const SCENES_MODE = {
  reaction: ['Réaction', 'Réaction : la bande-annonce en grand, ta caméra dans un coin', '<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="4" y="4" width="56" height="28" rx="2"/><path class="q" d="M27 11v14l11-7z"/><rect class="q" x="44" y="22" width="13" height="7" rx="1.5"/></svg>'],
  jeu: ['Jeu', 'Jeu : ta console ou ton jeu en grand, ta facecam dans un coin', '<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="4" y="4" width="56" height="28" rx="2"/><path class="q" d="M22 14h20a5 5 0 0 1 4.8 3.8l.8 3.5a2 2 0 0 1-3.5 1.7L42 21H22l-2.1 2a2 2 0 0 1-3.5-1.7l.8-3.5A5 5 0 0 1 22 14z"/><rect class="q" x="44" y="6" width="13" height="7" rx="1.5"/></svg>']
};
/* Réaction, Jeu et Watch party ne sont dans la rangée que si tu les as ajoutés avec « + » (21/12) :
   une scène qu'on n'utilise pas ne doit pas traîner sous la main pendant le live. */
const EXTRAS = ['reaction', 'jeu', 'watch'];
if (!Array.isArray(etat.extras)) etat.extras = [];
etat.extras = etat.extras.filter(x => EXTRAS.includes(x));
if (etat.mode === 'reaction' || etat.mode === 'jeu') { if (!etat.extras.includes(etat.mode)) etat.extras.push(etat.mode); }
const modeCourant = () => (etat.mode === 'reaction' || etat.mode === 'jeu') ? etat.mode : 'plateau';
function allerSceneMode(m) {
  etat.mode = m;
  if (m === 'jeu' && !etat.reactionJeu && etat.reaction) { etat.reaction.taille = 'p'; etat.reactionJeu = true; }
  // depuis une scène vidéo, Réaction et Jeu reprennent la scène de caméras
  const cams = estPlanMedia(planActif()) ? (etat.plans.find(p => !estPlanMedia(p)) || etat.plans[0]) : planActif();
  allerPlan((cams || etat.plans[0]).id, true);
}

function dessinerScenes() {
  const cle = JSON.stringify([etat.plans, nbAntenne(), etat.introStyle, etat.outroStyle, etat.extras]);
  if (cle !== dessinerScenes.cle) {
    dessinerScenes.cle = cle;
    let i = 0;
    const fixe = s => `<button data-scene="${s}" data-i="${i++}" title="${NOMS_SCENES[s][1]} (touche ${i})"><span class="sc-vue">${VIGNETTES[s]}</span><b${NOMS_SCENES[s][2] ? ` data-court="${NOMS_SCENES[s][2]}"` : ''}>${NOMS_SCENES[s][0]}</b><kbd>${i}</kbd>${s === 'intro' || s === 'fin' ? `<span class="sc-mod" data-hb="${s}" role="button" tabindex="0" title="Changer le visuel de ${s === 'intro' ? 'l\'intro' : 'l\'outro'}">✎</span>` : ''}</button>`;
    const auto = p => p.id === 'plateau' && p.qui === 'tous';
    const VIGNETTE_MEDIA = '<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="4" y="4" width="56" height="28" rx="2"/><path class="q" d="M27 11v14l11-7z"/></svg>';
    const plan = p => estPlanMedia(p) ? `<button data-plan="${esc(p.id)}" data-i="${i++}" title="${esc(p.nom)} : ${p.media ? esc(p.media.nom || 'vidéo') + ' en plein écran' : 'pas encore de vidéo'} (touche ${i})"><span class="sc-vue">${VIGNETTE_MEDIA}</span><b>${esc(p.nom)}</b><kbd>${i}</kbd><span class="sc-mod" role="button" tabindex="0" title="Choisir la vidéo, renommer ou supprimer cette scène">✎</span></button>`
      : `<button data-plan="${esc(p.id)}" data-i="${i++}" title="${auto(p) ? 'Les caméras : tout le monde à l\'antenne. Clique sur la carte d\'un invité pour le mettre à l\'antenne, la mise en page suit toute seule' : esc(p.nom) + ' : ' + descriptionPlan(p)} (touche ${i})"><span class="sc-vue">${vignetteCadrage(p.layout, nbPlan(p))}</span><b>${esc(nomPlan(p))}</b><kbd>${i}</kbd>${auto(p) ? '' : '<span class="sc-mod" role="button" tabindex="0" title="Renommer cette scène, choisir qui elle montre, ou la supprimer">✎</span>'}</button>`;
    const sceneMode = m => `<button data-modescene="${m}" data-i="${i++}" title="${SCENES_MODE[m][1]} (touche ${i})"><span class="sc-vue">${SCENES_MODE[m][2]}</span><b>${SCENES_MODE[m][0]}</b><kbd>${i}</kbd><span class="sc-mod sc-retirer" data-retirer="${m}" role="button" tabindex="0" title="Retirer de la rangée" aria-label="Retirer de la rangée">×</span></button>`;
    $('#scenes').innerHTML = fixe('intro') + etat.plans.map(plan).join('') + (session.ent ? '' : (etat.extras.includes('reaction') ? sceneMode('reaction') : '') + (etat.extras.includes('jeu') ? sceneMode('jeu') : '') + (etat.extras.includes('watch') ? fixe('watch').replace(/<\/button>$/, '<span class="sc-mod sc-retirer" data-retirer="watch" role="button" tabindex="0" title="Retirer de la rangée" aria-label="Retirer de la rangée">×</span></button>') : '')) + fixe('fin')   // MESA Entreprises : Accueil, intervenants, Fin
      + (true ? '<button class="sc-plus" id="sc-plus" title="Ajouter une scène" aria-label="Ajouter une scène"><span class="sc-vue">+</span><b>Scène</b></button>' : '');
    $$('#scenes [data-scene]').forEach(b => b.onclick = () => { if (b.dataset.scene === 'watch') etat.mode = 'plateau'; changerScene(b.dataset.scene); if (typeof majModes === 'function') majModes(); majInfosScene(); });
    $$('#scenes [data-modescene]').forEach(b => b.onclick = () => allerSceneMode(b.dataset.modescene));
    $$('#scenes [data-retirer]').forEach(x => {
      x.onclick = e => { e.stopPropagation(); retirerExtra(x.dataset.retirer); };
      x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); x.click(); } };
    });
    $$('#scenes [data-hb]').forEach(m => {
      m.onclick = e => { e.stopPropagation(); ouvrirChoixHabillage(m.dataset.hb); };
      m.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); m.click(); } };
    });
    $$('#scenes [data-plan]').forEach(b => {
      b.onclick = () => allerPlan(b.dataset.plan);
      const m = b.querySelector('.sc-mod');
      if (!m) return;
      m.onclick = e => { e.stopPropagation(); ouvrirEditionScene(b.dataset.plan, b); };
      m.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); m.click(); } };
      b.oncontextmenu = e => { e.preventDefault(); ouvrirEditionScene(b.dataset.plan, b); };
    });
    if ($('#sc-plus')) $('#sc-plus').onclick = ajouterScene;
    // l'ordre des scènes : glisse une carte à droite ou à gauche (les caméras et les vidéos, entre l'Intro et l'Outro)
    $$('#scenes [data-plan]').forEach(b => {
      b.draggable = true;
      b.ondragstart = e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-mesa-scene', b.dataset.plan); b.classList.add('sc-glisse'); };
      b.ondragend = () => { b.classList.remove('sc-glisse'); $$('#scenes .sc-cible').forEach(x => x.classList.remove('sc-cible', 'sc-apres')); };
      b.ondragover = e => {
        if (!e.dataTransfer.types.includes('text/x-mesa-scene')) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'move';
        const r = b.getBoundingClientRect();
        $$('#scenes .sc-cible').forEach(x => x !== b && x.classList.remove('sc-cible', 'sc-apres'));
        b.classList.add('sc-cible'); b.classList.toggle('sc-apres', e.clientX > r.left + r.width / 2);
      };
      b.ondragleave = () => b.classList.remove('sc-cible', 'sc-apres');
      b.ondrop = e => {
        const id = e.dataTransfer.getData('text/x-mesa-scene');
        if (!id) return;
        e.preventDefault();
        const apres = b.classList.contains('sc-apres');
        b.classList.remove('sc-cible', 'sc-apres');
        if (id === b.dataset.plan) return;
        const de = etat.plans.findIndex(x => x.id === id);
        if (de < 0) return;
        const [p] = etat.plans.splice(de, 1);
        let vers = etat.plans.findIndex(x => x.id === b.dataset.plan);
        if (apres) vers++;
        etat.plans.splice(vers, 0, p);
        dessinerScenes.cle = null; dessinerScenes(); envoyer();
        toast('« ' + p.nom + ' » déplacée');
      };
    });
  }
  $$('#scenes [data-scene]').forEach(b => b.classList.toggle('actif', b.dataset.scene === etat.scene));
  $$('#scenes [data-plan]').forEach(b => b.classList.toggle('actif', b.dataset.plan === etat.plan && (etat.scene === 'video' || (etat.scene === 'live' && modeCourant() === 'plateau'))));
  $$('#scenes [data-modescene]').forEach(b => b.classList.toggle('actif', etat.scene === 'live' && modeCourant() === b.dataset.modescene));
  majInfosScene();
  $$('#cadrages button').forEach(b => b.classList.toggle('actif', b.dataset.layout === etat.layout));
}
/* Sous les scènes : les réglages de celle qui est choisie. Caméras : le cadrage ; Réaction et Jeu : le coin et la taille
   (js/regie-modes.js) ; Intro et Outro : le visuel et le compte à rebours ; Watch : le film. */
function majInfosScene() {
  const box = $('#scene-infos'); if (!box) return;
  const sc = etat.scene;
  // le nom de la scène choisie, en tête du tiroir
  const nomSc = sc === 'video' ? (planActif() ? planActif().nom : 'Vidéo') : sc === 'live' ? (modeCourant() === 'plateau' ? nomPlan(planActif()) : SCENES_MODE[modeCourant()][0]) : (NOMS_SCENES[sc] || [''])[0];
  const stn = $('#st-nom'); if (stn && stn.textContent !== nomSc) stn.textContent = nomSc;
  const cle = JSON.stringify([sc, etat.introStyle, etat.outroStyle, !!etat.fin, etat.apresIntro, etat.plans.map(p => [p.id, p.nom]), !!etat.mediaPause, !!etat.micsVideo, (etat.playlist || []).map(m => m.id + m.nom), (etat.musiqueScenes || {}).intro, (etat.musiqueScenes || {}).fin]);
  box.hidden = !['intro', 'fin', 'watch', 'video'].includes(sc);
  if (box.hidden || cle === majInfosScene.cle) return;
  majInfosScene.cle = cle;
  const nomHb = (scene, id) => { const h = (typeof HABILLAGES !== 'undefined' && HABILLAGES[scene] || []).find(x => x.id === id); return h ? h.nom : 'Classique'; };
  box.innerHTML = sc === 'video'
    ? `<button type="button" class="petit si-principal" data-sv="pause">${etat.mediaPause ? '▶ Reprendre la vidéo' : '⏸ Pause'}</button><span class="si-sep"></span>`
      + `<button type="button" class="petit${etat.micsVideo ? ' primaire' : ''}" data-sv="mics" title="Pendant une vidéo, les micros sont coupés dans le live. Clique pour les rouvrir.">${etat.micsVideo ? '🎙 Micros ouverts' : '🔇 Micros coupés pendant la vidéo'}</button>`
    : sc === 'watch'
    ? '<button type="button" class="petit si-principal" data-si="watch" title="Le minuteur du film, la lecture, l\'habillage">▶ Régler le film</button><span class="si-aide">Le minuteur, la lecture et l\'habillage du film</span>'
    : `<button type="button" class="petit si-principal" data-si="${sc}" title="Choisir un autre visuel">✦ Style : ${esc(nomHb(sc, sc === 'intro' ? etat.introStyle : etat.outroStyle))}</button>`
      + (sc === 'intro' ? `<span class="si-sep"></span><span class="si-tit">Compte à rebours :</span>${[2, 5, 10].map(m => `<button type="button" class="petit" data-si-min="${m}" title="L'intro tourne ${m} minutes">${m} min</button>`).join('')}${etat.fin ? '<button type="button" class="petit" data-si="sans" title="Arrêter le compte à rebours">Aucun</button>' : ''}`
        + `<span class="si-sep"></span><label class="si-tit" for="si-apres">À zéro :</label><select id="si-apres" title="Quand le compte à rebours arrive à zéro, MESA passe tout seul à cette scène">${optionsScenes(etat.apresIntro, 'Rester sur l\'intro')}</select>` : '');
  // la musique de l'intro ou de l'outro, choisie ici (les morceaux viennent de l'onglet Musique)
  if (sc === 'intro' || sc === 'fin') {
    const l = etat.playlist || [], choisi = ((etat.musiqueScenes || {})[sc] || [])[0] || '';
    const zone = document.createElement('span');
    zone.innerHTML = `<span class="si-sep"></span><label class="si-tit" for="si-musique">Musique :</label>`
      + (l.length ? `<select id="si-musique" title="Elle démarre avec cette scène et s'arrête à sa fin, sans boucler"><option value="">Aucune</option>${l.map(m => `<option value="${esc(m.id)}"${m.id === choisi ? ' selected' : ''}>${esc(m.nom)}</option>`).join('')}</select>`
        : `<button type="button" class="petit" data-si-musique>+ Ajouter un morceau</button>`);
    box.appendChild(zone);
    const sel = zone.querySelector('#si-musique');
    if (sel) sel.onchange = () => {
      etat.musiqueScenes = etat.musiqueScenes || {};
      etat.musiqueScenes[sc] = sel.value ? [sel.value] : [];
      if (etat.scene === sc && typeof musiqueAuto === 'function') { contexteMusique = null; musiqueAuto(true); }
      envoyer(); if (typeof afficherMusiques === 'function') afficherMusiques();
      toast(sel.value ? `Musique de ${sc === 'intro' ? 'l\'intro' : 'l\'outro'} : ${sel.selectedOptions[0].textContent}` : `Pas de musique pour ${sc === 'intro' ? 'l\'intro' : 'l\'outro'}`);
    };
    const aj = zone.querySelector('[data-si-musique]');
    if (aj) aj.onclick = () => ouvrirOnglet('musique');
  }
  const apres = box.querySelector('#si-apres');
  if (apres) apres.onchange = () => { etat.apresIntro = apres.value; envoyerBientot(); toast(apres.value ? `À zéro, MESA passera à « ${apres.selectedOptions[0].textContent} »` : 'À zéro, l\'intro reste à l\'écran'); };
  box.querySelectorAll('[data-si]').forEach(b => b.onclick = () => {
    const q = b.dataset.si;
    if (q === 'watch') ouvrirOnglet('watch');
    else if (q === 'sans') { etat.fin = null; etat.debutCompte = null; envoyer(); majInfosScene(); }
    else if (typeof ouvrirChoixHabillage === 'function') ouvrirChoixHabillage(q);
  });
  box.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => {
    if (b.dataset.sv === 'pause') {
      if (etat.mediaPause) { etat.mediaDecale = (+etat.mediaDecale || 0) + (Date.now() - etat.mediaPause); etat.mediaPause = 0; }
      else etat.mediaPause = Date.now();
      toast(etat.mediaPause ? 'Vidéo en pause (dans le live aussi)' : 'La vidéo reprend');
    } else {
      etat.micsVideo = !etat.micsVideo;
      toast(etat.micsVideo ? 'Micros rouverts : on vous entend par-dessus la vidéo' : 'Micros coupés pendant la vidéo');
    }
    envoyer(); majInfosScene();
  });
  box.querySelectorAll('[data-si-min]').forEach(b => b.onclick = () => { const m = +b.dataset.siMin; etat.debutCompte = Date.now(); etat.fin = etat.debutCompte + m * 60000; envoyer(); majInfosScene(); toast(`Compte à rebours : ${m} min`); });
}
/* Entendre les vidéos des scènes dans la régie (l'aperçu les joue en muet sinon). Avec des enceintes, ton micro les renverrait en écho. */
if ($('#se-son-regie')) {
  $('#se-son-regie').checked = localStorage.getItem('studioSeb:sonVideo') !== '0';
  $('#se-son-regie').onchange = e => {
    localStorage.setItem('studioSeb:sonVideo', e.target.checked ? '1' : '0');
    apercu.src = apercu.src.replace(/&sonvideo=1/, '').replace('preview=regie', 'preview=regie' + (e.target.checked ? '&sonvideo=1' : ''));
    toast(e.target.checked ? 'Tu entends les vidéos dans ta régie (garde ton casque)' : 'Vidéos muettes dans ta régie : le son part toujours dans le live');
  };
}
/* La liste des scènes où aller ensuite (fin du compte à rebours, fin d'une vidéo) */
function optionsScenes(choisi, sansTexte, sauf) {
  return `<option value="">${esc(sansTexte)}</option>` + etat.plans.filter(p => p.id !== sauf).map(p => `<option value="${esc(p.id)}"${p.id === choisi ? ' selected' : ''}>${esc(estPlanMedia(p) ? p.nom : nomPlan(p))}</option>`).join('')
    + `<option value="fin"${choisi === 'fin' ? ' selected' : ''}>${esc((NOMS_SCENES.fin || ['Outro'])[0])}</option>`;
}
const FONDU_NOIR_BASCULE = 5000;   // ms : le moment où la scène change, au milieu du noir
function allerVers(id) {
  if (id === 'fin') { changerScene('fin'); if (typeof majModes === 'function') majModes(); majInfosScene(); }
  else if (etat.plans.some(p => p.id === id)) allerPlan(id);
}
/* Fin du compte à rebours : on enchaîne tout seul sur la scène choisie (une seule fois par compte à rebours) */
setInterval(() => {
  if (etat.scene !== 'intro' || !etat.apresIntro || !etat.fin || Date.now() < etat.fin || etat.apresIntroFait === etat.fin) return;
  etat.apresIntroFait = etat.fin;
  // fondu au noir de 5 s : l'image et la musique de l'intro s'éteignent, puis la scène suivante apparaît
  etat.fonduNoir = Date.now(); envoyer();
  toast('Compte à rebours terminé : fondu au noir, puis la scène suivante');
  const vers = etat.apresIntro;
  setTimeout(() => { if (etat.scene === 'intro') allerVers(vers); }, FONDU_NOIR_BASCULE);
}, 300);
/* Fin d'une vidéo (signalée par l'aperçu de la régie, qui la joue en même temps qu'OBS) */
addEventListener('message', e => {
  const d = e.data;
  if (!d || typeof d.studioSebMediaFin !== 'string' || typeof apercu === 'undefined' || e.source !== apercu.contentWindow) return;
  const p = planActif();
  if (etat.scene !== 'video' || !p || !p.media || p.media.ref !== d.studioSebMediaFin || !p.ensuite) return;
  allerVers(p.ensuite);
});
function descriptionPlan(p) {
  return p.qui === 'tous' ? 'toutes les personnes à l\'antenne' : typeof p.qui === 'number' ? (p.qui === 1 ? 'la première personne à l\'antenne' : `les ${p.qui} premières personnes à l'antenne`) : `${p.qui.length} personne${p.qui.length > 1 ? 's' : ''} choisie${p.qui.length > 1 ? 's' : ''}`;
}

/* ----- Cadrages ----- */
const LISTE_CADRAGES = [
  ['solo', 'Solo', 'Une seule personne, en plein cadre', 'S', 1],
  ['duel', 'Duel', 'Deux personnes face à face, séparées par une diagonale', 'D', 2],
  ['grille', 'Grille', 'Tout le monde à la même taille', 'G', 3],
  ['interview', 'Interview', 'Une personne en grand, les autres à côté', 'I', 3],
  ['vedette', 'À la une', 'Une personne en grand, les autres en bande dessous', 'U', 4]
];
$('#cadrages').innerHTML = LISTE_CADRAGES.map(([l, nom, aide, t, n]) => `<button data-layout="${l}" title="${aide} (touche ${t})"><span class="sc-vue">${vignetteCadrage(l, n, false)}</span><b>${nom}</b></button>`).join('');
$$('#cadrages button').forEach(b => b.onclick = () => changerLayout(b.dataset.layout));

/* ----- Ajouter, renommer, supprimer une scène ----- */
/* « + » : un petit menu clair, une ligne par scène qu'on peut ajouter. Réaction, Jeu et Watch party s'ajoutent
   ou se retirent de la rangée d'un clic (coche verte quand elles y sont). */
const SCENES_PLUS = [
  ['cams', 'Caméras', 'Une scène de plus, avec sa mise en page'],
  ['media', 'Vidéo', 'Une vidéo ou une image en plein écran'],
  ['reaction', 'Réaction', 'Une vidéo en grand, ta caméra en petit'],
  ['jeu', 'Jeu', 'Ton jeu en grand, ta caméra en petit'],
  ['watch', 'Watch party', 'Regarder un film ensemble']
];
function retirerExtra(t) {
  etat.extras = etat.extras.filter(x => x !== t);
  // la scène retirée était à l'écran : retour sur les caméras
  if ((t === 'watch' && etat.scene === 'watch') || (t !== 'watch' && etat.mode === t)) { etat.mode = 'plateau'; allerPlan((etat.plans.find(p => !estPlanMedia(p)) || etat.plans[0]).id); }
  toast(`${{ reaction: 'Réaction', jeu: 'Jeu', watch: 'Watch party' }[t]} retirée. Tu peux la remettre avec « + »`);
  envoyer(); dessinerScenes();
}
function ajouterScene() {
  let pop = $('#sc-plus-pop');
  if (pop && !pop.hidden) { pop.hidden = true; return; }
  if (!pop) { pop = document.createElement('div'); pop.id = 'sc-plus-pop'; pop.className = 'sc-plus-pop'; document.body.append(pop); }
  const plein = etat.plans.length >= MAX_PLANS;
  const ic = t => t === 'cams' ? vignetteCadrage('grille', 2) : t === 'media' ? '<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="4" y="4" width="56" height="28" rx="2"/><path class="q" d="M27 11v14l11-7z"/></svg>'
    : t === 'watch' ? VIGNETTES.watch : SCENES_MODE[t][2];
  pop.innerHTML = '<h4>Ajouter une scène</h4>' + SCENES_PLUS.filter(([t]) => !session.ent || t === 'cams' || t === 'media').map(([t, nom, aide]) => {
    const extra = EXTRAS.includes(t), la = extra && etat.extras.includes(t), off = !extra && plein;
    return `<button type="button" data-ajout="${t}" class="${la ? 'la' : ''}"${off ? ' disabled title="6 scènes au maximum"' : ''}><span class="sc-vue">${ic(t)}</span><span class="spl-txt"><b>${nom}</b><small>${aide}</small></span><i>${la ? 'Retirer' : 'Ajouter'}</i></button>`;
  }).join('');
  pop.hidden = false;
  const q = $('#sc-plus').getBoundingClientRect();
  pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, q.left + q.width / 2 - pop.offsetWidth / 2))) + 'px';
  pop.style.top = Math.round(Math.max(8, q.top - pop.offsetHeight - 10)) + 'px';
  pop.querySelectorAll('[data-ajout]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const t = b.dataset.ajout;
    pop.hidden = true;
    if (!EXTRAS.includes(t)) { ajouterSceneDe(t); return; }
    if (etat.extras.includes(t)) {
      retirerExtra(t); return;
    } else {
      etat.extras.push(t);
      toast(`${b.querySelector('b').textContent} ajoutée : clique dessus pour y aller`);
    }
    envoyer(); dessinerScenes();
  });
  if (ajouterScene.ferme) document.removeEventListener('click', ajouterScene.ferme);
  ajouterScene.ferme = ev => { if (!pop.contains(ev.target) && ev.target.closest('#sc-plus') === null) { pop.hidden = true; document.removeEventListener('click', ajouterScene.ferme); } };
  setTimeout(() => document.addEventListener('click', ajouterScene.ferme), 0);
}
function ajouterSceneDe(type) {
  if (etat.plans.length >= MAX_PLANS) return;
  if (type === 'media') {
    let n = 1; while (etat.plans.some(p => p.nom === (n > 1 ? 'Vidéo ' + n : 'Vidéo'))) n++;
    const p = { id: 'p' + rnd(5), nom: n > 1 ? 'Vidéo ' + n : 'Vidéo', layout: 'grille', qui: 'tous', media: null, ensuite: '' };
    etat.plans.push(p); envoyer(); dessinerScenes();
    ouvrirEditionScene(p.id, $(`#scenes [data-plan="${p.id}"]`), true);
    return;
  }
  let n = 2; while (etat.plans.some(p => p.nom === 'Scène ' + n)) n++;
  const p = { id: 'p' + rnd(5), nom: 'Scène ' + n, layout: 'interview', qui: 'tous' };
  etat.plans.push(p);
  allerPlan(p.id);
  ouvrirEditionScene(p.id, $(`#scenes [data-plan="${p.id}"]`), true);
}
let planEdite = null;
function ouvrirEditionScene(id, ancre, nouveau) {
  const p = etat.plans.find(x => x.id === id), box = $('#scene-edit');
  if (!p) return;
  planEdite = p;
  box.hidden = false;
  const r = (ancre || $('#scenes')).getBoundingClientRect();
  box.style.left = Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, r.left)) + 'px';
  box.style.bottom = Math.max(8, innerHeight - r.top + 8) + 'px';
  box.style.maxHeight = Math.max(240, r.top - 16) + 'px';   // jamais coupée en haut : elle défile plutôt
  $('#se-nom').value = p.nom;
  $('#se-suppr').hidden = etat.plans.length < 2;
  $('#se-lien').value = '';
  majEditionScene();
  if (nouveau) { $('#se-nom').focus(); $('#se-nom').select(); }
}
function fermerEditionScene() { $('#scene-edit').hidden = true; planEdite = null; }
function majEditionScene() {
  const p = planEdite; if (!p) return;
  const media = estPlanMedia(p);
  $$('#se-type button').forEach(b => b.classList.toggle('actif', b.dataset.t === (media ? 'media' : 'cams')));
  for (const id of ['se-qui-titre', 'se-qui']) $('#' + id).hidden = media;
  $('#se-media').hidden = !media;
  if (media) {
    $('#se-gens').hidden = true;
    // les vidéos et images déjà prêtes dans Partage, en un clic
    const dispo = (etat.sources || []).filter(s => s && s.ref && /^https:\/\//i.test(s.ref) && ['video', 'image', 'web'].includes(s.type));
    $('#se-sources').innerHTML = dispo.map((s, k) => `<button data-k="${k}" class="${p.media && p.media.ref === s.ref ? 'actif' : ''}">${esc(s.nom || (s.type === 'image' ? 'Image' : 'Vidéo'))}</button>`).join('');
    $$('#se-sources button').forEach(b => b.onclick = () => choisirMedia(p, dispo[+b.dataset.k]));
    $('#se-media-aide').textContent = p.media ? `Choisie : ${p.media.nom || p.media.ref}. Elle passe en plein écran, avec son son, quand tu cliques sur la scène.`
      : 'Choisis une vidéo ou une image sur ton ordinateur, colle un lien (YouTube, même non répertoriée), ou prends-en une déjà dans Partage.';
    $('#se-ensuite').innerHTML = optionsScenes(p.ensuite, 'Rester sur la dernière image', p.id);
    const yt = p.media && p.media.type === 'web';
    $('#se-ensuite').disabled = false;
    $('#se-micros').checked = p.micros === true;
    $('#se-ensuite').title = '';
    return;
  }
  const mode = p.qui === 'tous' ? 'tous' : typeof p.qui === 'number' ? String(p.qui) : 'choix';
  $$('#se-qui button').forEach(b => b.classList.toggle('actif', b.dataset.q === mode));
  const gens = $('#se-gens');
  gens.hidden = mode !== 'choix';
  if (mode === 'choix') {
    const ids = Object.keys(etat.noms).filter(id => id === ID_HOTE || presents.has(id));
    gens.innerHTML = ids.map(id => `<button data-id="${esc(id)}" class="${p.qui.includes(id) ? 'actif' : ''}">${esc(etat.noms[id] || 'Invité')}</button>`).join('');
    $$('#se-gens button').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      p.qui = p.qui.includes(id) ? p.qui.filter(x => x !== id) : p.qui.concat(id);
      envoyer(); majEditionScene();
    });
  }
  $('#se-aide').textContent = mode === 'choix' ? (p.qui.length ? 'Seules ces personnes sont à l\'image. Les autres restent entendues.' : 'Clique sur les personnes à montrer.')
    : mode === 'tous' ? 'Toutes les personnes à l\'antenne sont à l\'image.' : `${descriptionPlan(p).replace(/^./, c => c.toUpperCase())} : les autres restent entendues.`;
}
$$('#se-qui button').forEach(b => b.onclick = () => {
  if (!planEdite) return;
  const q = b.dataset.q;
  planEdite.qui = q === 'tous' ? 'tous' : q === 'choix' ? (Array.isArray(planEdite.qui) ? planEdite.qui : etat.onair.slice(0, 2)) : +q;
  envoyer(); majEditionScene();
});
function choisirMedia(p, src) {
  if (!src) return;
  p.media = mediaPropre({ type: src.type, ref: src.ref, nom: src.nom });
  if (p.media && /^(Vidéo|Scène)( \d+)?$/.test(p.nom) && src.nom && !/^(Vidéo|YouTube|Image)$/.test(src.nom)) p.nom = src.nom.slice(0, 18);
  $('#se-nom').value = p.nom;
  envoyer(); dessinerScenes(); majEditionScene();
  if (etat.scene === 'video' && etat.plan === p.id) allerPlan(p.id);
}
$$('#se-type button').forEach(b => b.onclick = () => {
  const p = planEdite; if (!p) return;
  if (b.dataset.t === 'media' && !estPlanMedia(p)) {
    p.media = null; p.ensuite = '';
    if (/^Scène( \d+)?$/.test(p.nom)) { p.nom = 'Vidéo'; $('#se-nom').value = p.nom; }
    // elle était à l'antenne comme scène de caméras : on revient sur les caméras en attendant la vidéo
    if (etat.plan === p.id && etat.scene === 'live') { const c = etat.plans.find(x => !estPlanMedia(x)); if (c) allerPlan(c.id); }
  }
  else if (b.dataset.t === 'cams' && estPlanMedia(p)) { delete p.media; delete p.ensuite; }
  envoyer(); dessinerScenes(); majEditionScene();
});
/* Une vidéo ou une image de ton ordinateur : gardée dans ce navigateur, puis envoyée à OBS (et aux aperçus) par la régie */
const MAX_VIDEO_SCENE = 40e6;
$('#se-fichier-btn').onclick = () => $('#se-fichier').click();
$('#se-fichier').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  const p = planEdite; if (!p || !f) return;
  const video = /^video\//.test(f.type), image = /^image\//.test(f.type);
  if (!video && !image) return toast('Choisis une vidéo (.mp4, .webm) ou une image');
  if (video && !/^video\/(mp4|webm|ogg|quicktime)$/.test(f.type)) return toast('Cette vidéo ne se lit pas dans le navigateur : prends un fichier .mp4 ou .webm');
  if (video && f.size > MAX_VIDEO_SCENE) return toast(`Vidéo trop lourde (${Math.round(f.size / 1e6)} Mo) : 40 Mo maximum. Raccourcis-la, ou mets-la sur YouTube et colle le lien.`);
  let blob = f;
  if (image) { try { blob = await preparerImage(f); } catch (err) { blob = null; } if (!blob) return toast('Impossible de lire cette image (ou elle est trop lourde)'); }
  const id = (video ? 'v' : 'i') + rnd(8);
  try { await fichiers.mettre(id, blob); } catch (err) { return toast('Ce navigateur refuse de garder le fichier'); }
  choisirMedia(p, { type: video ? 'video' : 'image', ref: 'fichier:' + id, nom: (f.name || '').replace(/\.\w+$/, '').slice(0, 40) || (video ? 'Vidéo' : 'Image') });
  toast(video ? `Vidéo choisie : elle part vers OBS (${f.size < 15e6 ? 'quelques secondes' : 'environ une minute'}). Fais-le avant le direct.` : 'Image choisie pour la scène « ' + p.nom + ' »');
  envoyer();
};
$('#se-lien').onchange = () => {
  const p = planEdite; if (!p) return;
  const lu = lireLien($('#se-lien').value);
  if (!lu) return;
  if (lu.erreur) return toast(lu.erreur);
  if (lu.type === 'web' && !lu.lecteur) return toast('Ce lien n\'est pas une vidéo : colle un lien YouTube, Vimeo, ou un fichier .mp4 / une image');
  choisirMedia(p, lu);
  toast('Vidéo choisie pour la scène « ' + p.nom + ' »');
};
$('#se-micros').onchange = () => {
  if (!planEdite) return;
  planEdite.micros = $('#se-micros').checked;
  if (etat.scene === 'video' && etat.plan === planEdite.id) etat.micsVideo = planEdite.micros;
  envoyerBientot(); majInfosScene();
  toast(planEdite.micros ? 'Pendant cette vidéo, les micros restent ouverts' : 'Pendant cette vidéo, les micros sont coupés');
};
$('#se-ensuite').onchange = () => { if (planEdite) { planEdite.ensuite = $('#se-ensuite').value; envoyerBientot(); } };
$('#se-nom').oninput = e => { if (planEdite) { planEdite.nom = e.target.value.trim().slice(0, 18) || 'Scène'; envoyerBientot(); } };
$('#se-nom').onkeydown = e => { if (e.key === 'Enter') fermerEditionScene(); };
$('#se-ok').onclick = fermerEditionScene;
$('#se-suppr').onclick = () => {
  const p = planEdite; if (!p || etat.plans.length < 2) return;
  etat.plans = etat.plans.filter(x => x !== p);
  if (etat.plan === p.id) { etat.plan = etat.plans[0].id; if (etat.scene === 'live') etat.layout = etat.plans[0].layout; }
  fermerEditionScene(); envoyer();
  toast(`Scène « ${p.nom} » supprimée`);
};
addEventListener('click', e => { if (!e.target.isConnected) return; if (planEdite && !e.target.closest('#scene-edit') && !e.target.closest('.sc-mod') && !e.target.closest('#sc-plus')) fermerEditionScene(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && planEdite) fermerEditionScene(); });

/* ----- Clavier : 1 à 9 pour les scènes (dans l'ordre des boutons), une lettre par cadrage ----- */
addEventListener('keydown', e => {
  if (e.target.matches('input:not([type=checkbox]):not([type=range]):not([type=radio]), textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = '123456789'.indexOf(e.key) >= 0 ? '123456789'.indexOf(e.key) : '&é"\'(-è_ç'.indexOf(e.key);   // la rangée de chiffres d'un clavier français, sans Maj
  if (i >= 0) { const b = $(`#scenes [data-i="${i}"]`); if (b) b.click(); return; }
  const c = LISTE_CADRAGES.find(x => x[3].toLowerCase() === e.key.toLowerCase());
  if (c) changerLayout(c[0]);
});
dessinerScenes();

/* Sur téléphone, si les scènes ne tiennent pas toutes sur la largeur, un fondu au bord montre qu'on peut glisser */
function majDebordScenes() {
  const el = $('#scenes');
  if (el) el.classList.toggle('deborde', el.scrollWidth > el.clientWidth + 2 && el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
}
addEventListener('resize', majDebordScenes);
$('#scenes').addEventListener('scroll', majDebordScenes, { passive: true });
setInterval(majDebordScenes, 1000);
