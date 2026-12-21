/* MESA : la régie « Essentiel », en poupées russes.
   Niveau 1, toujours à l'écran : l'aperçu, les scènes, les dispositions et les coulisses (sous l'aperçu).
   Niveau 2, à droite : Chat, Titres et Outils (quiz, diffusion, Watch, musique, QR, partage d'écran).
   Niveau 3 : « Réglages fins » dans les Titres, et le volume d'une personne au survol de sa carte.
   Une seule régie : rien n'est enlevé, tout est rangé un ou deux clics plus loin. */
'use strict';
(() => {
  // [id, nom, ce que c'est, famille] ; l'ordre est celui de la grille
  const OUTILS = [
    ['@visuel', 'Infos et visuel du live', 'Titre à l\'écran, thème, couleurs, logo', 'Ton live'],
    ['introoutro', 'Intro et outro', 'Le visuel du début et de la fin', 'Ton live'],
    ['comptes', 'Diffusion', 'YouTube, Twitch, OBS', 'Ton live'],
    ['quiz', 'Quiz', 'Une question au public', 'Avec ton public'],
    ['watch', 'Watch party', 'Regarder une vidéo ensemble', 'Avec ton public'],
    ['qr', 'QR code', 'Un lien à scanner', 'Avec ton public'],
    ['sources', 'Partage d\u2019écran', 'Ton écran ou celui d\u2019un invité', 'Avec ton public'],
    ['musique', 'Musique', 'Fond sonore, intro, outro', 'Pendant le live'],
    ['parties', 'Parties', 'Un minuteur par partie', 'Pendant le live'],
    ['chatecran', 'Chat à l\u2019écran', 'Style, modération, Twitch', 'Le texte à l\u2019écran'],
    ['soustitres', 'Sous-titres', 'Ce qui est dit, écrit à l\u2019écran', 'Le texte à l\u2019écran']
  ];
  const estOutil = nom => OUTILS.some(o => o[0] === nom);
  const simple = () => document.body.classList.contains('regie-simple');
  const nav = document.querySelector('#col-droite .onglets');
  if (!nav || typeof ouvrirOnglet !== 'function') return;
  const IC_INTRO = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4-2.5z"/></svg>';
  const IC_PARAM = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>';
  // les panneaux « Intro et outro » (un outil) et « Paramètres » (un onglet)
  const nouvelleSection = (nom, html) => {
    const x = document.createElement('section'); x.className = 'onglet'; x.dataset.onglet = nom; x.hidden = true; x.innerHTML = html;
    [...document.querySelectorAll('#col-droite .onglet')].pop().after(x); return x;
  };
  const secChat = nouvelleSection('chatecran', '<h3 class="chat-ecran-titre">Le chat à l\u2019écran</h3>');
  // « Parties du live » quitte l'onglet Écran : c'est un outil (un minuteur), pas ce que ton public voit
  const secParties = nouvelleSection('parties', '');
  const chap = document.getElementById('chap-bloc');
  if (chap) { secParties.append(chap); chap.open = true; }
  // les sous-titres en direct : un outil à part entière (avant, au fond de l'onglet Écran)
  const secST = nouvelleSection('soustitres', '');
  const pliST = document.getElementById('pli-st');
  if (pliST) { secST.append(pliST); pliST.open = true; pliST.classList.add('outil-pli'); }
  const secIntro = nouvelleSection('introoutro', '<div class="io-onglets"><button type="button" data-io="intro">Intro</button><button type="button" data-io="fin">Outro</button></div><div class="io-liste"></div>');
  // onglet Paramètres, et « Titres » s'appelle maintenant « Écran » (il n'y a pas que des titres)
  const btnParam = document.createElement('button'); btnParam.dataset.tab = 'parametres'; btnParam.className = 'que-allege-param';
  btnParam.innerHTML = IC_PARAM + '<span>Paramètres</span>';
  // pas un onglet : un bouton en haut, qui ouvre la fenêtre Paramètres
  btnParam.removeAttribute('data-tab'); btnParam.type = 'button'; btnParam.className = 'btn-param avec-ic'; btnParam.title = 'Paramètres : caméra, micro, avatar, affichage';
  // une simple roue crantée, tout à droite de la barre du haut
  btnParam.setAttribute('aria-label', 'Paramètres'); btnParam.title = 'Paramètres';
  btnParam.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>Paramètres</span>';
  const tete = document.querySelector('body > header') || document.querySelector('header');
  { const zi = document.getElementById('zone-invite'); if (zi) zi.after(btnParam); else if (tete) tete.append(btnParam); }
  btnParam.onclick = () => ouvrirParam('cam');
  const nomTitres = nav.querySelector('button[data-tab="habillage"] span'); if (nomTitres) nomTitres.textContent = 'Écran';
  // Paramètres : une vraie fenêtre par-dessus la régie, un menu à gauche et la page à droite
  const secParam = document.createElement('div'); secParam.className = 'param-fenetre'; secParam.hidden = true;
  secParam.innerHTML = `<div class="param-boite" role="dialog" aria-modal="true" aria-labelledby="param-h">
    <header class="param-tete"><h2 id="param-h">Paramètres</h2><button type="button" class="param-fermer" aria-label="Fermer" title="Fermer (Échap)">✕</button></header>
    <div class="param-corps">
      <nav class="param-menu">
        <button type="button" data-p="cam">Caméra et micro</button>
        <button type="button" data-p="avatar">Mon avatar</button>
        <button type="button" data-p="cameras">Autres caméras</button>
        <button type="button" data-p="obs">OBS</button>
        <button type="button" data-p="affichage">Affichage</button>
        <button type="button" data-p="parole">Qui parle</button>
      </nav>
      <div class="param-pages">
        <section data-p="cam"><h3>Ta caméra et ton micro</h3><div class="param-cam"><p class="param-resume"></p><button type="button" class="primaire param-changer">Changer ma caméra ou mon micro</button></div><div class="param-reglage"></div></section>
        <section data-p="avatar" hidden><h3>Ton avatar</h3><p class="param-aide">Il s\u2019affiche dans le live quand ta caméra est coupée.</p></section>
        <section data-p="cameras" hidden><h3>Tes autres caméras</h3><p class="param-aide">Une 2<sup>e</sup>, 3<sup>e</sup> ou 4<sup>e</sup> caméra branchée à ce PC, ou un téléphone ailleurs.</p></section>
        <section data-p="obs" hidden><h3>OBS</h3><div class="param-obs"></div></section>
        <section data-p="parole" hidden><h3>Qui parle</h3><div class="param-parole"></div></section>
        <section data-p="affichage" hidden><h3>Affichage</h3><div class="param-plus"></div></section>
      </div>
    </div>
  </div>`;
  document.body.append(secParam);
  let surPageCam = null;   // la page « Caméra et micro » montre tout de suite les réglages
  const pageParam = nomP => {
    if (nomP === 'cam' && surPageCam) surPageCam();
    secParam.querySelectorAll('.param-menu [data-p]').forEach(b => b.classList.toggle('actif', b.dataset.p === nomP));
    secParam.querySelectorAll('.param-pages > section').forEach(x => { x.hidden = x.dataset.p !== nomP; });
  };
  secParam.querySelectorAll('.param-menu [data-p]').forEach(b => b.onclick = () => pageParam(b.dataset.p));
  let fermerParamAvant = null;
  const ouvrirParam = (nomP = 'cam') => { secParam.hidden = false; pageParam(nomP); secParam.querySelector('.param-fermer').focus(); };
  window.ouvrirParametres = ouvrirParam;
  // Paramètres › Affichage reçoit aussi les webcams sombres et les mains levées (avant dans Écran)
  const camMode = document.querySelector('.onglet[data-onglet="habillage"] .ecran-cam');
  if (camMode) { camMode.classList.remove('fin'); secParam.querySelector('.param-plus').prepend(camMode); }
  const pliParole = document.getElementById('pli-parole');
  if (pliParole) { pliParole.open = true; pliParole.classList.add('param-pli-fixe'); secParam.querySelector('.param-parole').append(pliParole); }
  ['pli-eclat', 'pli-mains'].forEach(id => {
    const d = document.getElementById(id); if (!d) return;
    d.querySelectorAll(':scope > p.aide:not([id])').forEach(p => p.remove());
    d.open = true; d.classList.add('param-pli-fixe');
    secParam.querySelector('.param-plus').append(d);
  });
  const fermerParam = () => { if (secParam.hidden) return; if (fermerParamAvant) fermerParamAvant(); secParam.hidden = true; };
  secParam.querySelector('.param-fermer').onclick = fermerParam;
  secParam.addEventListener('mousedown', e => { if (e.target === secParam) fermerParam(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !secParam.hidden) fermerParam(); });

  /* L'onglet Outils et sa grille */
  const btn = document.createElement('button');
  btn.dataset.tab = 'outils'; btn.className = 'que-allege';
  btn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg><span>Outils</span>';
  nav.appendChild(btn);
  const sec = document.createElement('section');
  sec.className = 'onglet'; sec.dataset.onglet = 'outils'; sec.hidden = true;
  sec.innerHTML = '<div class="outils-grille"></div>';
  const grille = sec.querySelector('.outils-grille');
  const SVG = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONES = {
    soustitres: SVG('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h4M13 15h4M7 11h10"/>'),
    parties: SVG('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'),
    watch: SVG('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>'),
    introoutro: IC_INTRO
  };
  /* Une liste par famille : chaque famille a sa couleur, chaque outil une ligne (icône, nom, phrase, ›) */
  const TEINTES = { 'Ton live': 'ambre', 'Avec ton public': 'violet', 'Pendant le live': 'vert', 'Le texte à l’écran': 'bleu', "Le texte à l'écran": 'bleu' };
  const CHEVRON = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  let famille = '', rangee = null;
  OUTILS.forEach(([id, nom, court, fam]) => {
    /* Les carrés du début, sans titre de famille : l'ordre des familles suffit */
    if (!rangee) { rangee = document.createElement('div'); rangee.className = 'outils-rangee'; grille.appendChild(rangee); }
    const vrai = id === '@visuel' ? document.getElementById('btn-visuel') : id === 'chatecran' ? nav.querySelector('button[data-tab="chat"]') : nav.querySelector(`button[data-tab="${id}"]`);
    const b = document.createElement('button'); b.type = 'button'; b.dataset.vers = id; b.title = court;
    const ic = ICONES[id] || (vrai && vrai.querySelector('svg') ? vrai.querySelector('svg').outerHTML : '');
    if (id === '@visuel') b.className = 'outil-large';
    b.innerHTML = `${ic}<b>${nom}</b><small>${court}</small>`;
    rangee.appendChild(b);
  });
  const dernier = [...document.querySelectorAll('#col-droite .onglet')].pop();
  dernier.after(sec);

  /* « ‹ Outils » en haut de chaque outil, pour revenir à la grille */
  OUTILS.forEach(([id]) => {
    const s = document.querySelector(`.onglet[data-onglet="${id}"]`); if (!s) return;
    const r = document.createElement('button'); r.type = 'button'; r.className = 'retour-outils'; r.textContent = '\u2039 Outils';
    r.onclick = () => ouvrirOnglet('outils');
    s.prepend(r);
  });

  /* Quand un outil est ouvert, c'est l'onglet Outils qui reste allumé */
  const avant = ouvrirOnglet;
  window.ouvrirOnglet = function (nom, auDepart) {
    avant(nom, auDepart);
    btn.classList.toggle('actif', nom === 'outils' || (simple() && estOutil(nom)));
  };
  btn.onclick = () => ouvrirOnglet('outils');
  grille.onclick = e => {
    const b = e.target.closest('button[data-vers]'); if (!b) return;
    if (b.dataset.vers === '@visuel') { const v = document.getElementById('btn-visuel'); if (v) v.click(); return; }
    ouvrirOnglet(b.dataset.vers);
  };

  /* Titres : l'essentiel d'abord, le reste derrière « Réglages fins » */
  const titres = document.querySelector('.onglet[data-onglet="habillage"]');
  if (titres) {
    ['.ecran-cam', '.hb-tete', '.hb-apercu', '.hb-compte', '#pli-hb-style', '#pli-bandeaux', '#pli-defilant', '#pli-st']
      .forEach(q => { const el = titres.querySelector(q); if (el) el.classList.add('fin'); });
    const fins = document.createElement('button'); fins.type = 'button'; fins.className = 'btn-fins'; fins.setAttribute('aria-expanded', 'false');
    fins.innerHTML = '<span>Réglages fins</span><span class="signe">+</span>';
    fins.onclick = () => { const o = titres.classList.toggle('fins-ouverts'); fins.setAttribute('aria-expanded', String(o)); fins.querySelector('.signe').textContent = o ? '\u2212' : '+'; };
    const ancre = titres.querySelector('.grille2');
    if (ancre) ancre.after(fins); else titres.append(fins);
    /* Il ne restait que le texte défilant derrière : on l'affiche franchement, sans « Réglages fins » */
    const def = titres.querySelector('#pli-defilant');
    if (def) {
      fins.remove();
      def.classList.remove('fin'); def.classList.add('ecran-defilant'); def.open = true;
      def.querySelector('summary').addEventListener('click', e => e.preventDefault());
      const bdb = titres.querySelector('.bdb');
      (bdb || ancre || titres.lastElementChild).after(def);
    }
  }

  /* Un bouton « Réglages fins » : tout ce qui le suit dans l'onglet reste replié tant qu'on ne l'ouvre pas */
  const boutonFins = (section, apres) => {
    const f = document.createElement('button'); f.type = 'button'; f.className = 'btn-fins'; f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '<span>Réglages fins</span><span class="signe">+</span>';
    f.onclick = () => { const o = section.classList.toggle('fins-ouverts'); f.setAttribute('aria-expanded', String(o)); f.querySelector('.signe').textContent = o ? '\u2212' : '+'; };
    apres.after(f); return f;
  };
  const $q = (sel, dans) => (dans || document).querySelector(sel);

  /* Chat : les coulisses, les commentaires et « Masquer » ; les branchements et les styles derrière « Réglages fins » */
  const chat = $q('.onglet[data-onglet="chat"]');
  const liste = chat && $q('#chat-liste', chat);
  if (liste) {
    let apres = liste;
    const garder = el => { if (el) { apres.after(el); apres = el; } };
    garder($q('#yt-ecrire', chat));
    const ligne = $q('#chat-masquer', chat); garder(ligne && ligne.closest('.ligne-boutons'));
    // tout ce qui règle le chat montré dans le live part dans Outils › « Chat à l'écran » ; l'onglet Chat garde la conversation
    const ranger = el => { if (el) secChat.append(el); };
    const styles = $q('#chat-styles', chat);
    if (styles) { ranger(styles.previousElementSibling && styles.previousElementSibling.tagName === 'H3' ? styles.previousElementSibling : null); const n = styles.nextElementSibling; ranger(styles); if (n && n.classList.contains('aide')) ranger(n); }
    ranger($q('.voir-styles', chat));
    const fil = $q('#chat-fil', chat); ranger(fil && fil.closest('label'));
    const test = $q('#chat-test', chat); if (test) ranger(test);
    ranger($q('#pli-moderation', chat));
    // Twitch (ou YouTube sans connexion) : seulement si tu lives aussi ailleurs ; avec YouTube connecté, rien à faire
    const manuel = document.createElement('details'); manuel.className = 'pli chat-manuel';
    manuel.innerHTML = '<summary>Tu lives aussi sur Twitch\u00a0?</summary><p class="aide">Avec YouTube connecté, son chat arrive tout seul. Ici, seulement pour lire un autre chat.</p>';
    chat.querySelectorAll('.chat-src').forEach(x => manuel.append(x));
    const cle = $q('#chat-cle-bloc', chat); if (cle) manuel.append(cle);
    const web = $q('#pli-webinaire', chat); if (web) manuel.append(web);
    ranger(manuel);
  }

  /* Diffusion : ton live YouTube et où il part ; le reste derrière « Réglages fins » */
  const diff = $q('.onglet[data-onglet="comptes"]');
  const cl = diff && $q('#comptes-liste', diff);
  if (cl) {
    /* plus de « Réglages fins » : la vérification de connexion est un pli qui dit ce qu'il fait, le relais y est rangé */
    const verif = $q('.pli-checkup', diff), relais = $q('.relais-ligne', diff);
    if (verif && relais) verif.append(relais);
  }

  /* Intro et outro : le choix des visuels vit dans Outils › « Intro et outro ». Un clic sur Intro ou Outro l'ouvre. */
  const hbI = $q('#hb-intro'), hbF = $q('#hb-fin');
  if (hbI && hbF) {
    secIntro.querySelector('.io-liste').append(hbI, hbF);
    const montrer = sc => {
      if (typeof montrerOngletHb === 'function') montrerOngletHb(sc);
      secIntro.querySelectorAll('[data-io]').forEach(b => b.classList.toggle('actif', b.dataset.io === sc));
    };
    secIntro.querySelectorAll('[data-io]').forEach(b => b.onclick = () => montrer(b.dataset.io));
    const ouvrirIntro = sc => { if (!simple()) return; ouvrirOnglet('introoutro'); montrer(sc); };
    window.ouvrirChoixHabillage = sc => ouvrirIntro(sc === 'fin' || (typeof etat === 'object' && etat.scene === 'fin') ? 'fin' : 'intro');
    montrer(typeof etat === 'object' && etat.scene === 'fin' ? 'fin' : 'intro');
  }

  /* « Baisser les autres » n'existe plus : toujours coupé */
  const att = document.getElementById('attenuer');
  if (att) { att.checked = false; if (typeof etat === 'object' && etat.attenuer) { etat.attenuer = false; if (typeof envoyer === 'function') envoyer(); } const l = att.closest('label'); if (l) l.remove(); }

  /* « Qui parle » : rangé dans les Réglages fins des Titres */
  const sur = document.getElementById('surbrillance');
  const finsBtn = titres && titres.querySelector('.btn-fins');
  if (sur && finsBtn) {
    const l = sur.closest('label');
    if (l) {
      l.className = 'ligne-case'; l.removeAttribute('style');
      l.innerHTML = ''; l.append(sur, document.createTextNode(' '));
      const t = document.createElement('span'); t.innerHTML = '<b>Un cadre autour de qui parle</b>'; l.append(t);
      secParam.querySelector('.param-plus').append(l);   // « Affichage » dans Paramètres
    }
  }

  /* Plein écran : une petite icône en bas à droite de l'aperçu, comme sur YouTube : l'aperçu prend tout l'écran (Échap pour sortir).
     « Caméras bord à bord » (l'ancien « plein écran » des caméras dans le live) passe dans les Réglages fins de l'onglet Écran. */
  const plein = document.getElementById('cam-plein');
  const cadre = document.querySelector('#moniteur .cadre169');
  if (plein) {
    const l = plein.closest('label');
    const fins = titres && titres.querySelector('.btn-fins');
    if (l && fins) {
      l.className = 'ligne-case'; l.removeAttribute('style'); l.hidden = false; l.style.display = '';
      l.innerHTML = ''; l.append(plein, document.createTextNode(' '));
      const t = document.createElement('span'); t.innerHTML = '<b>Caméras bord à bord</b>'; l.append(t);
      secParam.querySelector('.param-plus').append(l);   // « Affichage » dans Paramètres
    }
  }
  if (cadre) {
    const ic = document.createElement('button'); ic.type = 'button'; ic.className = 'btn-plein';
    const ENTRER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
    const SORTIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
    const dessiner = () => {
      const on = document.fullscreenElement === cadre;
      ic.innerHTML = on ? SORTIR : ENTRER;
      ic.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
      ic.title = on ? 'Quitter le plein écran (Échap)' : 'Plein écran';
    };
    ic.onclick = e => {
      e.stopPropagation();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (cadre.requestFullscreen) cadre.requestFullscreen().catch(() => {});
    };
    document.addEventListener('fullscreenchange', dessiner);
    dessiner(); cadre.append(ic);
  }

  /* Ta carte, en bas comme celles des invités : micro, caméra, « seul à l'écran », et ⚙ pour tes réglages.
     Les réglages (caméra, micro, qualité, volume de ta voix, anti-bruit, flou) s'ouvrent dans une fenêtre par-dessus, que toi seul vois. */
  const IC_REGLAGES = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  const fenetre = document.getElementById('cam-reglage');
  const ouvrirReglages = () => {
    if (!document.getElementById('cam-direct').hidden) document.getElementById('btn-cam-changer').click();
    else { fenetre.hidden = false; if (typeof reglageCam !== 'undefined') reglageCam.ouvrir(); }
  };
  // fermer sans rien changer : ta caméra repart avec les réglages d'avant (ou ton micro seul, s'il n'y en a pas encore)
  const fermerReglages = () => {
    if (fenetre.hidden) return;
    const avant = typeof appareilsRetenus === 'function' ? appareilsRetenus(CLE_CAM) : null;
    if (typeof reglageCam !== 'undefined') reglageCam.arreter();
    if (avant) demarrerCamera(avant); else fenetre.hidden = true;
  };
  // volume de ta voix dans le live : le même réglage que sur ta carte
  const ajouterVolume = () => {
    const rm = fenetre.querySelector('.rm'); if (!rm || rm.querySelector('.rm-volume')) return;
    const curseur = document.querySelector('.carte-moi .participant .vol'); if (!curseur) return;
    const bloc = document.createElement('div'); bloc.className = 'rm-volume';
    bloc.innerHTML = '<label class="rm-champ">Volume de ta voix dans le live</label><div class="rm-volume-ligne"><input type="range" min="0" max="200" step="5"><span></span></div>';
    const r = bloc.querySelector('input'), pct = bloc.querySelector('span');
    const lire = () => { r.value = curseur.value; pct.textContent = curseur.value + '\u202f%'; };
    r.oninput = () => { curseur.value = r.value; curseur.dispatchEvent(new Event('input')); lire(); };
    r.onchange = () => curseur.dispatchEvent(new Event('change'));
    lire();
    const apres = rm.querySelector('.rm-vu'); (apres || rm.firstChild).after(bloc);
  };
  // Paramètres : ta caméra et ton micro (résumé, puis le réglage complet au besoin), ton avatar, tes autres caméras, « qui parle »
  secParam.querySelector('.param-reglage').append(fenetre);
  const annuler = document.createElement('button'); annuler.type = 'button'; annuler.className = 'reglages-annuler'; annuler.textContent = 'Annuler';
  annuler.onclick = fermerReglages;
  const grilleAvatar = document.getElementById('avatar-hote');
  if (grilleAvatar) secParam.querySelector('section[data-p="avatar"]').append(grilleAvatar);
  document.querySelector('.pli-avatar')?.remove();
  const ajouterCam = document.getElementById('cam-ajouter'), ajout = document.getElementById('cam-ajout');
  if (ajouterCam && ajout) secParam.querySelector('section[data-p="cameras"]').append(ajouterCam, ajout);
  // fermer la fenêtre pendant un réglage : ta caméra repart comme avant
  // fermer la fenêtre : les réglages choisis s'appliquent (ta caméra repart avec)
  fermerParamAvant = () => { if (!fenetre.hidden) fenetre.querySelector('.rm-go')?.click(); };
  surPageCam = () => { if (fenetre.hidden && !secParam.hidden) ouvrirReglages(); };
  const resume = secParam.querySelector('.param-resume'), carteCam = secParam.querySelector('.param-cam');
  const majParam = () => {
    const enMarche = !document.getElementById('cam-direct').hidden;
    carteCam.hidden = !fenetre.hidden;
    resume.textContent = enMarche ? (document.getElementById('cam-appareils').textContent || 'Ta caméra est allumée.') : 'Micro seul : ta caméra n\u2019est pas allumée.';
    secParam.querySelector('.param-changer').textContent = enMarche ? 'Changer ma caméra ou mon micro' : 'Allumer ma caméra';
    if (!fenetre.hidden) {
      ajouterVolume();
      annuler.hidden = true;
      // deux colonnes : l'image, la caméra et le micro à gauche ; le reste à droite ; tout tient sans défiler
      const rm = fenetre.querySelector('.rm');
      if (rm && !rm.querySelector('.rm-col')) {
        const g = document.createElement('div'), d = document.createElement('div'); g.className = 'rm-col rm-col-g'; d.className = 'rm-col rm-col-d';
        const enfants = [...rm.children];
        const fin = enfants.indexOf(rm.querySelector('.rm-vu'));
        enfants.forEach((el, k) => (k <= fin ? g : d).append(el));
        rm.append(g, d);
        const go = rm.querySelector('.rm-go'); if (go) go.textContent = 'Appliquer';
      }
    }
  };
  secParam.querySelector('.param-changer').onclick = ouvrirReglages;
  new MutationObserver(majParam).observe(fenetre, { attributes: true, attributeFilter: ['hidden'], childList: true });
  new MutationObserver(majParam).observe(document.getElementById('cam-direct'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(majParam).observe(document.getElementById('cam-appareils'), { childList: true, characterData: true, subtree: true });
  majParam();
  const zoneMoi = document.getElementById('hote-controles');
  // ta carte : plus de roue (Paramètres est en haut) ; juste « Ton nom » quand il est vide
  const ajouterRoue = () => {
    const nom = zoneMoi.querySelector('.participant .nom');
    if (nom && !nom.placeholder) nom.placeholder = 'Ton nom';
  };
  /* OBS : le menu de l'icône d'écran passe dans Paramètres › OBS.
     En haut : « Se connecter avec OBS » (MESA pose alors tout seul la bonne page dans OBS).
     Plus bas, replié : les liens à coller à la main, et « caméras seules » pour qui garde son propre décor. */
  const menuObs = document.getElementById('menu-liens'), pageObs = secParam.querySelector('.param-obs');
  if (menuObs && pageObs) {
    const pli = document.createElement('details'); pli.className = 'param-pli';
    pli.innerHTML = '<summary>Liens à coller à la main dans OBS</summary>';
    ['btn-obs', 'btn-vertical', 'btn-sortie'].forEach(id => { const x = document.getElementById(id); if (x) pli.append(x); });
    const pli2 = document.createElement('details'); pli2.className = 'param-pli';
    pli2.innerHTML = '<summary>Tu gardes ton propre décor dans OBS</summary>';
    ['btn-cameras', 'btn-cameras-v'].forEach(id => { const x = document.getElementById(id); if (x) pli2.append(x); });
    menuObs.querySelector('.menu-titre')?.remove();
    menuObs.classList.remove('menu'); menuObs.hidden = false;
    menuObs.append(pli, pli2);
    pageObs.append(menuObs);
    // le bouton « Vérifier » du menu du direct ouvre cette page
    document.addEventListener('click', e => { if (e.target.closest('[data-obs-pop]')) setTimeout(() => ouvrirParam('obs'), 0); });
    new MutationObserver(() => { if (menuObs.hidden) menuObs.hidden = false; }).observe(menuObs, { attributes: true, attributeFilter: ['hidden'] });
  }
  new MutationObserver(ajouterRoue).observe(zoneMoi, { childList: true, subtree: true });
  ajouterRoue();

  /* Inviter : le lien (déjà copié), et deux façons de l'envoyer. Le code à scanner reste à un clic. */
  const pop = document.getElementById('invite-pop');
  if (pop && !pop.querySelector('.inv-envoyer')) {
    const tete = pop.querySelector('.inv-tete'), ligne = pop.querySelector('.inv-ligne');
    if (tete) tete.innerHTML = '<b>Ton lien d\'invitation est copié</b><span>Colle-le à tes invités, où tu veux.</span>';
    if (tete && ligne) tete.after(ligne);
    const envoyer = document.createElement('div'); envoyer.className = 'inv-envoyer';
    // WhatsApp et e-mail : retirés (21/12), le lien se colle où on veut
    const qrBtn = document.createElement('button'); qrBtn.type = 'button'; qrBtn.className = 'inv-qr-btn'; qrBtn.textContent = 'Code à scanner';
    qrBtn.onclick = e => { e.stopPropagation(); pop.classList.toggle('qr-ouvert'); };
    if (!document.getElementById('inv-qr-bloc')?.hidden) envoyer.append(qrBtn);
    (ligne || tete).after(envoyer);
  }

  /* La fenêtre Inviter s'ouvre dans le vide de la rangée du bas, à droite, sans rien recouvrir */
  const bas = document.getElementById('col-sources');
  if (pop && bas && matchMedia('(min-width: 1001px)').matches) { bas.append(pop); pop.classList.add('inv-dans-bas'); }

  document.body.classList.add('regie-prete');   // la régie est rangée : on peut montrer les onglets

  /* Au passage Essentiel ⇄ Tout : l'onglet ouvert reste cohérent */
  let etaitSimple = simple();
  new MutationObserver(() => {
    if (simple() === etaitSimple) return;
    etaitSimple = simple();
    const actif = nav.querySelector('button[data-tab].actif');
    const nom = actif ? actif.dataset.tab : 'chat';
    if (!simple() && nom === 'outils') ouvrirOnglet('chat');
    else ouvrirOnglet(nom);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: false });
})();

/* 21/12 : « Hors direct · Solo » monte dans la barre du haut, à côté du titre : l'aperçu gagne la ligne */
(() => {
  if (!document.body.classList.contains('regie-simple')) return;
  const session = document.querySelector('header .session');
  const badge = document.getElementById('badge-scene'), puce = document.getElementById('minuteur-puce');
  if (!session || !badge) return;
  const zone = document.createElement('div'); zone.className = 'statut-haut';
  zone.append(badge); if (puce) zone.append(puce);
  session.after(zone);
  document.body.classList.add('statut-en-haut');
})();
