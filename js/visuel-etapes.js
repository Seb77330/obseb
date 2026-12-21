/* MESA : le visuel du live, réglé par étapes dans la régie.
   La régie ouvre cette page dans un panneau sur le côté (index.html?visuel=<salle>&embed=1&panneau=1) :
   l'aperçu de la régie reste visible au centre et change à chaque choix.
   Trois étapes : (nouveau live : Nom et date) Le look (thème, puis couleurs, police, logo en plis), Finitions (musiques, textes), (sinon : Quand).
   Chaque choix est envoyé à la régie (message « apercu ») ; « Appliquer au live » l'enregistre pour de bon. */
'use strict';
(() => {
  const Q = new URLSearchParams(location.search);
  if (Q.get('panneau') !== '1' || !document.body.classList.contains('page-visuel') || window.parent === window) return;
  document.body.classList.add('vp-etapes');
  /* « Quand » (tout de suite ou programmé) se règle dans Diffusion, avec YouTube ; plus ici */
  { const st = document.createElement('style'); st.textContent = 'body.vp-etapes .quand, body.vp-etapes #f-limite, body.vp-etapes label[for="f-limite"] { display: none !important; }'; document.head.appendChild(st); }

  const parler = m => window.parent.postMessage(m, location.origin);

  /* L'aperçu de cette page ne sert plus : c'est celui de la régie qui montre le résultat */
  window.apercu = function () {
    clearTimeout(apercu.t);
    apercu.t = setTimeout(() => { try { parler({ obsebVisuel: 'apercu', s: b64e(brouillon) }); } catch (e) { /* rien */ } }, 250);
  };

  const blocDe = sel => { const el = $(sel); return el ? el.closest('.bloc') || el : null; };
  /* Trois étapes seulement. Le thème d'abord ; couleurs, police et logo sont des plis juste dessous
     (l'aperçu de la régie change à chaque clic). « ids » : les anciens noms d'étapes que la régie peut demander. */
  const nouveau = !!brouillon.choixVisuel && Q.get('edition') !== '1';   // depuis la régie (Outils, titre) : on règle le live, ce n'est plus « Ton nouveau live »
  const LOOK = { id: 'look', ids: ['theme', 'couleurs', 'police', 'logo'], nom: 'Le look', titre: 'Le look de ton live', aide: 'Choisis un thème : l\'aperçu change tout de suite. Ajuste ensuite si tu veux.',
    parts: [{ els: ['#mes-styles', '#materiel-3d', '#cats-themes', '#galerie'] },
      { pli: 'Couleurs', els: [blocDe('.nuancier')] },
      { pli: 'Police des titres', els: [blocDe('#polices')] },
      { pli: 'Logo et image de fond', els: [blocDe('.depots')] },
      { els: ['#opt-obs'] }] };
  const FINITIONS = { id: 'finitions', ids: ['musiques', 'textes'], nom: 'Textes', titre: 'Les textes à l\'écran', aide: 'Facultatif : tout est déjà prêt.',
    parts: [{ els: [], textes: true }] };
  const QUAND = { id: 'titre', ids: ['titre', 'quand'], nom: 'Quand', titre: 'Quand a lieu le live ?', aide: 'Facultatif : programmer prévient tes invités.', parts: [{ els: ['.quand', '#f-limite'] }] };
  /* un live déjà créé : ses infos d'abord (nom, toi, date, textes), puis le look, puis les musiques */
  const INFOS = { id: 'infos', ids: ['infos', 'titre', 'quand', 'textes'], nom: 'Infos', titre: 'Ce qui s\'affiche à l\'écran', aide: 'Le titre de l\'intro et du bandeau, et ton nom.',
    parts: [{ els: [], textes: true }] };
  const MUSIQUES = { id: 'finitions', ids: ['musiques', 'finitions'], nom: 'Musiques', titre: 'Musiques de l\'intro et de l\'outro', aide: 'Facultatif : tout est déjà prêt.',
    parts: [{ els: [blocDe('.sons')] }] };
  // un live tout neuf : son nom et sa date d'abord (le reste peut attendre), et on peut terminer à tout moment
  const DEPART = { id: 'depart', ids: ['depart', 'titre', 'quand'], nom: 'Titre', titre: 'Comment s\'appelle ton live ?', aide: 'Ton public le voit dans l\'intro et en bas de l\'écran. Tu pourras le changer quand tu veux.',
    parts: [{ nomLive: true, els: [] }] };
  const ETAPES = [INFOS, LOOK];   // nouveau live ou non : la même page à deux plis
  const iTheme = ETAPES.indexOf(LOOK);

  const corps = $('.creation-choix .choix-corps');
  const tete = document.createElement('div');
  tete.className = 'vp-tete';
  tete.innerHTML = `<h1>${nouveau ? 'Ton nouveau live' : 'Infos et look du live'}</h1><button type="button" class="vp-fermer" title="Fermer sans rien changer" aria-label="Fermer sans rien changer">✕</button>`;
  const nav = document.createElement('ol');
  nav.className = 'vp-nav';
  nav.setAttribute('aria-label', 'Les étapes du visuel');
  const panes = document.createElement('div');
  panes.className = 'vp-panes';
  const places = {};   // où poser le champ du nom et les textes

  ETAPES.forEach((e, i) => {
    nav.insertAdjacentHTML('beforeend', `<li><button type="button" data-etape="${i}" title="${esc(e.titre)}"><span class="vp-num">${i + 1}</span><span class="vp-nom">${esc(e.nom)}</span></button></li>`);
    const p = document.createElement('section');
    p.className = 'vp-pane'; p.dataset.etape = i; p.hidden = true;
    p.innerHTML = `<h2>${esc(e.titre)}</h2><p class="aide">${esc(e.aide)}</p>`;
    e.parts.forEach(part => {
      let boite = p;
      if (part.pli) { boite = document.createElement('details'); boite.className = 'vp-pli'; boite.innerHTML = `<summary>${esc(part.pli)}</summary>`; p.appendChild(boite); }
      else if (part.sous) p.insertAdjacentHTML('beforeend', `<h3 class="vp-sous">${esc(part.sous)}</h3>`);
      if (part.nomLive) { const d = document.createElement('div'); p.appendChild(d); places.nom = d; }
      if (part.textes) { const d = document.createElement('div'); p.appendChild(d); places.textes = d; }
      part.els.forEach(x => { const el = typeof x === 'string' ? $(x) : x; if (el) boite.appendChild(el); });
    });
    panes.appendChild(p);
  });
  /* L'étape « Nom » d'un nouveau live : un grand champ et quelques idées */
  if (nouveau && places.nom) {
    const pane = places.nom;
    const defaut = brouillon.titre === 'Mon live';
    pane.insertAdjacentHTML('beforeend', `<input type="text" class="vp-nom-live" maxlength="70" placeholder="Ex. Spécial Marvel : on refait la phase 6" aria-label="Le nom de ton live">
      <p class="vp-idees-titre">Besoin d'une idée ?</p>
      <div class="vp-idees">${['Soirée ciné', 'Quiz entre potes', 'Le débrief de la semaine', 'Watch party', 'On réagit aux bandes-annonces', 'Live chill'].map(t => `<button type="button">${esc(t)}</button>`).join('')}</div>`);
    const champ = pane.querySelector('.vp-nom-live');
    champ.value = defaut ? '' : brouillon.titre;
    const poser = v => { brouillon.titre = v.trim() ? v : 'Mon live'; const f = $('#f-titre'); if (f) f.value = brouillon.titre; apercu(); };
    champ.oninput = () => poser(champ.value);
    champ.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); aller(cur + 1); } };
    pane.querySelectorAll('.vp-idees button').forEach(b => b.onclick = () => { champ.value = b.textContent.replace(/[\u00A0\u202F]/g, ' '); poser(champ.value); champ.focus(); });
    setTimeout(() => champ.focus(), 300);
    /* ton nom (à l'écran : « avec … ») et ton compte (à la fin), retenus pour tes prochains lives */
    pane.insertAdjacentHTML('beforeend', `<h3 class="vp-sous">Et toi ?</h3>
      <div class="vp-qui"><label class="vp-champ"><span>Ton prénom ou pseudo</span><input type="text" class="vp-hote" maxlength="28" placeholder="Ex. Alex"></label></div>`);
    const relier = (sel, cible) => {
      const a = pane.querySelector(sel), b = $(cible); if (!a || !b) return;
      a.value = b.value;
      a.oninput = () => { b.value = a.value; b.dispatchEvent(new Event('input')); };
      b.addEventListener('input', () => { if (a.value !== b.value) a.value = b.value; });
    };
    relier('.vp-hote', '#f-hote'); relier('.vp-handle', '#f-handle');
  }
  /* L'étape « Textes » : un champ par texte affiché, rangé comme à l'écran (intro, puis outro) */
  const champTexte = (k, label) => `<label class="vp-champ" data-formule="essentiel"><span>${esc(label)}</span><input type="text" maxlength="60" data-texte="${k}" placeholder="${esc(TEXTES_DEFAUT[k])}"></label>`;
  const paneTextes = places.textes;
  paneTextes.insertAdjacentHTML('beforeend', `
    <div class="vp-groupe">
      <div class="vp-place" data-place="titre"></div>
      <div class="vp-place" data-place="hote"></div>
    </div>
    <details class="vp-groupe vp-plus"><summary>Plus de textes</summary>
      <h3>Intro</h3>
      ${champTexte('introSur', 'Au-dessus du titre')}
      ${champTexte('introInfo', 'Sous le titre')}
      ${champTexte('introCompte', 'Avant le compte à rebours')}
      ${champTexte('introAvec', 'Devant ton nom')}
      <h3>Outro</h3>
      ${champTexte('finSur', 'Au-dessus du titre')}
      ${champTexte('finInfo', 'Sous le titre')}
      <h3>Certains visuels</h3>
      ${champTexte('introParti', 'Fin du compte à rebours')}
      ${champTexte('introBandeau', 'Bandeau défilant de l\'intro (Plateau TV)')}
      ${champTexte('finBandeau', 'Bandeau défilant de l\'outro (Plateau TV)')}
      ${champTexte('finTypo', 'Mot répété (outro Typo)')}
      ${champTexte('finPresente', 'Générique : avant ton nom')}
      ${champTexte('finAvec', 'Générique : avant les invités')}
      ${champTexte('finRetrouve', 'Générique : avant ton compte')}
      ${champTexte('finAdieu', 'Générique : le mot de la fin')}
    </details>`);
  if (typeof marquerFormules === 'function') marquerFormules(paneTextes);
  // le titre, ton nom et ton compte existent déjà dans la page : on les range à leur place, avec un intitulé
  const placer = (place, sel, label) => {
    const cible = paneTextes.querySelector(`[data-place="${place}"]`), el = $(sel);
    if (!cible || !el) return;
    const l = document.createElement('label'); l.className = 'vp-champ'; l.innerHTML = `<span>${esc(label)}</span>`;
    l.appendChild(el); cible.replaceWith(l);
  };
  placer('titre', '#f-titre', 'Titre à l\'écran');
  placer('hote', '#f-hote', 'Ton nom');
  paneTextes.querySelectorAll('input[data-texte]').forEach(inp => {
    const k = inp.dataset.texte;
    inp.value = (brouillon.textes && brouillon.textes[k]) || '';
    inp.oninput = () => {
      const v = inp.value.trim();
      brouillon.textes = Object.assign({}, brouillon.textes);
      if (v) brouillon.textes[k] = inp.value; else delete brouillon.textes[k];
      if (!Object.keys(brouillon.textes).length) delete brouillon.textes;
      apercu();
    };
  });
  // la durée maximale : une seule ligne, l'explication au survol
  const lim = panes.querySelector('#f-limite');   // déjà rangé dans l'étape (pas encore dans la page)
  if (lim) {
    const l = document.createElement('label'); l.className = 'vp-duree';
    l.title = '20 minutes avant la fin, un minuteur rouge apparaît dans ta régie (toi seul le vois). À l\'heure dite, le live passe sur l\'écran de fin.';
    l.innerHTML = '<span class="vp-duree-ic" aria-hidden="true">⏱</span><span>Arrêt automatique du live :</span>';
    lim.replaceWith(l); l.appendChild(lim);
    const o = lim.querySelector('option[value="0"]'); if (o) o.textContent = 'Jamais, je l\'arrête moi-même';
  }
  // « Garder ce style » va avec le thème, pas avec la date : un pli discret en bas de l'étape Thème
  const blocStyle = blocDe('#style-nom'), paneTheme = panes.querySelector(`.vp-pane[data-etape="${iTheme}"]`);
  if (blocStyle && paneTheme) {
    const d = document.createElement('details'); d.className = 'vp-plus vp-style';
    d.innerHTML = '<summary>Garder ce style pour plus tard</summary>';
    blocStyle.querySelector('.bloc-titre')?.remove();
    d.appendChild(blocStyle); paneTheme.appendChild(d);
  }

  // ce qui reste de l'ancienne page (titres d'étapes, plis vides, retour) est caché par la feuille de style
  corps.prepend(tete, nav, panes);
  // les plis « Reprendre mon habillage OBS » et « Mon nom et la durée » : le premier reste un pli, le second s'ouvre à plat
  const obs = $('#opt-obs'); if (obs) obs.open = false;

  /* Le pied : Précédent, Suivant, et Appliquer à la dernière étape */
  const pied = $('.pied-form');
  const prec = document.createElement('button'); prec.type = 'button'; prec.id = 'vp-prec'; prec.textContent = 'Précédent';
  const suiv = document.createElement('button'); suiv.type = 'button'; suiv.id = 'vp-suiv'; suiv.className = 'primaire'; suiv.textContent = 'Suivant';
  const creer = $('#btn-creer');
  $('#btn-annuler').hidden = true;
  pied.prepend(prec); pied.appendChild(suiv); pied.appendChild(creer);

  let cur = 0;
  function aller(i) {
    cur = Math.max(0, Math.min(ETAPES.length - 1, i));
    $$('.vp-pane').forEach(p => { p.hidden = +p.dataset.etape !== cur; });
    $$('.vp-nav button').forEach(b => { const n = +b.dataset.etape; b.classList.toggle('actif', n === cur); b.classList.toggle('fait', n < cur); b.setAttribute('aria-current', n === cur ? 'step' : 'false'); });
    prec.style.visibility = cur === 0 ? 'hidden' : '';
    const dernier = cur === ETAPES.length - 1;
    suiv.hidden = dernier;
    suiv.innerHTML = dernier ? '' : `Suivant<span class="vp-suiv-nom"> : ${esc(ETAPES[cur + 1].nom)}</span>`;
    // on peut finir à n'importe quelle étape : « Terminer » discret, puis le vrai bouton à la dernière
    creer.classList.toggle('primaire', dernier); creer.classList.toggle('vp-terminer', !dernier);
    creer.textContent = dernier ? (nouveau ? 'C\'est parti' : 'Appliquer au live') : 'Terminer';
    creer.title = nouveau ? 'Garder ces choix et aller dans la régie. Tout se change ensuite avec le bouton Visuel.' : 'Garder ces choix pour le live';
    corps.scrollTop = 0;
    try { sessionStorage.setItem('obseb:vpEtape', String(cur)); } catch (e) { /* rien */ }
  }
  $$('.vp-nav button').forEach(b => b.onclick = () => aller(+b.dataset.etape));
  prec.onclick = () => aller(cur - 1);
  suiv.onclick = () => aller(cur + 1);
  tete.querySelector('.vp-fermer').onclick = () => parler({ obsebVisuel: 'fermer' });
  // la régie peut demander une étape précise (ex. clic sur le titre du live → « Titre et date »)
  const demande = ETAPES.findIndex(e => e.id === Q.get('etape') || e.ids.includes(Q.get('etape')));
  aller(demande >= 0 ? demande : 0);

  /* Un live déjà créé : une seule page, deux plis (Infos, Visuel) qu'on ouvre et referme d'un clic, sans étapes */
  {
    document.body.classList.add('vp-plis');
    tete.querySelector('h1').textContent = nouveau ? 'Ton nouveau live' : 'Infos et visuel du live';
    nav.hidden = true; prec.hidden = true; suiv.hidden = true;
    creer.classList.add('primaire'); creer.classList.remove('vp-terminer'); creer.textContent = nouveau ? 'C\'est parti' : 'Appliquer au live';
    const NOMS = { infos: 'Infos', look: 'Visuel' };
    $$('.vp-pane').forEach((p, i) => {
      p.hidden = false; p.classList.add('vp-acc');
      const h = p.querySelector('h2'), aide = p.querySelector(':scope > p.aide');
      if (aide) aide.hidden = true;
      const corpsPli = document.createElement('div'); corpsPli.className = 'vp-acc-corps';
      [...p.children].filter(x => x !== h && x !== aide).forEach(x => corpsPli.appendChild(x));
      p.appendChild(corpsPli);
      const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'vp-acc-tete';
      bt.innerHTML = `<span>${esc(NOMS[ETAPES[i].id] || ETAPES[i].nom)}</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
      h.replaceWith(bt);
      bt.onclick = () => p.classList.toggle('ouvert');
    });
    // « Plus de textes » : sur deux colonnes, sans les pastilles de formule, pour qu'il descende moins
    const plusTextes = $('.vp-groupe.vp-plus');
    if (plusTextes) { const g = document.createElement('div'); g.className = 'vp-plus-grille'; [...plusTextes.children].filter(x => x.tagName !== 'SUMMARY').forEach(x => g.appendChild(x)); plusTextes.appendChild(g); }
    const ouvrirPli = i => { const p = $$('.vp-pane')[i]; if (p) p.classList.add('ouvert'); };
    ouvrirPli(demande >= 0 ? demande : 0);
    const st = document.createElement('style');
    st.textContent = `
      body.vp-plis .vp-pane.vp-acc { border: 1px solid rgba(255,255,255,.1); border-radius: 14px; margin: 0 0 12px; padding: 0; overflow: hidden; }
      body.vp-plis .vp-acc-tete { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 16px 18px; border: 0; background: none; color: inherit; font: inherit; font-size: 17px; font-weight: 700; cursor: pointer; }
      body.vp-plis .vp-acc-tete svg { transition: transform .2s; opacity: .7; }
      body.vp-plis .vp-acc.ouvert .vp-acc-tete svg { transform: rotate(180deg); }
      body.vp-plis .vp-acc-corps { display: none; padding: 0 18px 18px; }
      body.vp-plis .vp-acc.ouvert .vp-acc-corps { display: block; }
      body.vp-plis .vp-plus-grille { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; align-items: end; margin-top: 6px; }
      body.vp-plis .vp-plus-grille > h3 { grid-column: 1 / -1; }
      body.vp-plis .vp-plus-grille .badge-formule { display: none; }
      body.vp-plis .vp-groupe.vp-plus h3 { margin: 8px 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; opacity: .6; }
      body.vp-plis .vp-groupe.vp-plus .vp-champ { margin: 0; }
      body.vp-plis .vp-groupe.vp-plus .vp-champ span { font-size: 11.5px; }
      body.vp-plis .vp-groupe.vp-plus input { padding: 7px 10px; font-size: 13px; min-height: 0; }
      @media (prefers-reduced-motion: reduce) { body.vp-plis .vp-acc-tete svg { transition: none; } }`;
    document.head.appendChild(st);
  }

  // le test du matériel pour les visuels 3D se faisait au clic sur « Nouveau live » : on le fait ici
  if (typeof verifierMateriel3D === 'function') verifierMateriel3D();
  apercu();
})();
