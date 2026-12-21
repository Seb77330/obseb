/* MESA : la régie « Essentiel », en poupées russes.
   Niveau 1, toujours à l'écran : l'aperçu, les scènes, les dispositions et les coulisses (sous l'aperçu).
   Niveau 2, à droite : Chat, Titres et Outils (quiz, diffusion, Watch, musique, QR, partage d'écran).
   Niveau 3 : « Réglages fins » dans les Titres, et le volume d'une personne au survol de sa carte.
   Une seule régie : rien n'est enlevé, tout est rangé un ou deux clics plus loin. */
'use strict';
(() => {
  const OUTILS = [
    ['quiz', 'Quiz', 'Une question au public'],
    ['comptes', 'Diffusion', 'YouTube, Twitch, OBS'],
    ['watch', 'Watch', 'Regarder une vidéo ensemble'],
    ['musique', 'Musique', 'Fond sonore, intro, outro'],
    ['sources', 'Partage d\u2019écran', 'Ton écran ou celui d\u2019un invité'],
    ['qr', 'QR code', 'Un lien à scanner'],
    ['@visuel', 'Style du live', 'Thème, couleurs, logo']
  ];
  const estOutil = nom => OUTILS.some(o => o[0] === nom);
  const simple = () => document.body.classList.contains('regie-simple');
  const nav = document.querySelector('#col-droite .onglets');
  if (!nav || typeof ouvrirOnglet !== 'function') return;

  /* L'onglet Outils et sa grille */
  const btn = document.createElement('button');
  btn.dataset.tab = 'outils'; btn.className = 'que-allege';
  btn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg><span>Outils</span>';
  nav.appendChild(btn);
  const sec = document.createElement('section');
  sec.className = 'onglet'; sec.dataset.onglet = 'outils'; sec.hidden = true;
  sec.innerHTML = '<div class="outils-grille"></div>';
  const grille = sec.querySelector('.outils-grille');
  OUTILS.forEach(([id, nom, court]) => {
    const vrai = id === '@visuel' ? document.getElementById('btn-visuel') : nav.querySelector(`button[data-tab="${id}"]`);
    const b = document.createElement('button'); b.type = 'button'; b.dataset.vers = id;
    b.innerHTML = (vrai && vrai.querySelector('svg') ? vrai.querySelector('svg').outerHTML : '') + `<b>${nom}</b><small>${court}</small>`;
    grille.appendChild(b);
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
    let a = boutonFins(chat, apres);
    const ranger = el => { if (el) { a.after(el); a = el; } };
    chat.querySelectorAll('.chat-src').forEach(ranger);
    ranger($q('#chat-cle-bloc', chat)); ranger($q('#pli-webinaire', chat));
    const styles = $q('#chat-styles', chat);
    if (styles) { ranger(styles.previousElementSibling && styles.previousElementSibling.tagName === 'H3' ? styles.previousElementSibling : null); ranger(styles); ranger(styles.nextElementSibling && styles.nextElementSibling.classList.contains('voir-styles') ? styles.nextElementSibling : null); }
    const fil = $q('#chat-fil', chat); ranger(fil && fil.closest('label'));
    const test = $q('#chat-test', chat); if (test) ranger(test);
  }

  /* Diffusion : ton live YouTube et où il part ; le reste derrière « Réglages fins » */
  const diff = $q('.onglet[data-onglet="comptes"]');
  const cl = diff && $q('#comptes-liste', diff);
  if (cl) {
    const f = boutonFins(diff, cl);
    const relais = $q('.relais-ligne', diff); if (relais) f.after(relais);
  }

  /* Intro et Outro : un clic sur la scène, et le choix des visuels s'ouvre juste en dessous */
  const tiroir = $q('#scene-tiroir'), hbI = $q('#hb-intro'), hbF = $q('#hb-fin');
  if (tiroir && hbI && hbF) {
    const zone = document.createElement('div'); zone.id = 'choix-scene'; zone.setAttribute('role', 'group'); zone.setAttribute('aria-label', 'Choisir le visuel');
    zone.append(hbI, hbF); tiroir.append(zone);
    const majChoix = () => {
      const sc = typeof etat === 'object' ? etat.scene : '';
      const on = sc === 'intro' || sc === 'fin';
      zone.hidden = !on;
      if (on && typeof montrerOngletHb === 'function') montrerOngletHb(sc);
    };
    const avantInfos = window.majInfosScene;
    if (typeof avantInfos === 'function') window.majInfosScene = function () { const r = avantInfos.apply(this, arguments); majChoix(); return r; };
    window.ouvrirChoixHabillage = () => { majChoix(); zone.scrollIntoView({ block: 'nearest' }); };
    majChoix();
    // 3 visuels d'abord (les gratuits, et celui choisi s'il est plus loin), puis « Afficher plus »
    let toutVoir = false;
    const limiter = liste => {
      const cartes = [...liste.querySelectorAll('.hb-carte')];
      const gratuits = cartes.filter(c => !c.classList.contains('verrou'));
      const premiers = new Set((gratuits.length >= 3 ? gratuits : cartes).slice(0, 3));
      const actif = cartes.find(c => c.classList.contains('actif')); if (actif) premiers.add(actif);
      cartes.forEach(c => c.classList.toggle('hb-cache', !toutVoir && !premiers.has(c)));
      let plus = liste.querySelector('.hb-plus');
      const caches = cartes.length - premiers.size;
      if (caches <= 0) { if (plus) plus.remove(); return; }
      if (!plus) {
        plus = document.createElement('button'); plus.type = 'button'; plus.className = 'hb-plus';
        plus.onclick = e => { e.stopPropagation(); toutVoir = !toutVoir; zone.querySelectorAll('.hb-choix').forEach(limiter); };
      }
      plus.textContent = toutVoir ? 'Afficher moins' : `Afficher plus (${caches})`;
      if (liste.lastElementChild !== plus) liste.append(plus);
    };
    zone.querySelectorAll('.hb-choix').forEach(liste => {
      limiter(liste);
      new MutationObserver(() => limiter(liste)).observe(liste, { childList: true });
    });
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
      finsBtn.after(l);
    }
  }

  /* Plein écran : une petite icône en bas à droite de l'image, comme sur un lecteur vidéo */
  const plein = document.getElementById('cam-plein');
  const cadre = document.querySelector('#moniteur .cadre169');
  if (plein && cadre) {
    const l = plein.closest('label'); if (l) { l.hidden = true; l.style.display = 'none'; }
    const ic = document.createElement('button'); ic.type = 'button'; ic.className = 'btn-plein';
    const dessiner = () => {
      const on = plein.checked;
      ic.setAttribute('aria-pressed', String(on));
      ic.setAttribute('aria-label', on ? 'Caméras dans un cadre' : 'Caméras en plein écran');
      ic.title = on ? 'Remettre les caméras dans un cadre' : 'Caméras en plein écran, bord à bord';
      ic.innerHTML = on
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
    };
    ic.onclick = () => { plein.click(); dessiner(); };
    plein.addEventListener('change', dessiner);
    setInterval(() => { if ((ic.getAttribute('aria-pressed') === 'true') !== plein.checked) dessiner(); }, 1000);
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
  const fond = document.createElement('div'); fond.className = 'reglages-fond'; fond.hidden = true; fond.onclick = fermerReglages;
  document.body.append(fond);
  const croix = document.createElement('button'); croix.type = 'button'; croix.className = 'reglages-fermer'; croix.textContent = '✕';
  croix.setAttribute('aria-label', 'Fermer sans rien changer'); croix.title = 'Fermer sans rien changer'; croix.onclick = fermerReglages;
  const titre = document.createElement('h3'); titre.className = 'reglages-titre'; titre.textContent = 'Tes réglages';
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
  const majFenetre = () => {
    const ouverte = !fenetre.hidden && simple();
    fond.hidden = !ouverte;
    if (!ouverte) return;
    if (!fenetre.contains(croix)) fenetre.prepend(titre, croix);
    ajouterVolume();
    // ton avatar et tes autres caméras : rangés ici, plus dans les coulisses
    if (!fenetre.querySelector('.rm-plus')) {
      const plus = document.createElement('div'); plus.className = 'rm-plus';
      const avatar = document.querySelector('.pli-avatar');
      if (avatar) plus.append(avatar);
      const ajouter = document.getElementById('cam-ajouter'), ajout = document.getElementById('cam-ajout');
      if (ajouter && ajout) {
        const pli = document.createElement('details'); pli.className = 'pli-cameras';
        pli.innerHTML = '<summary>📷 Mes autres caméras</summary>';
        pli.append(ajouter, ajout);
        plus.append(pli);
      }
      fenetre.append(plus);
    }
  };
  new MutationObserver(majFenetre).observe(fenetre, { attributes: true, attributeFilter: ['hidden'], childList: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !fenetre.hidden && simple()) fermerReglages(); });
  majFenetre();
  const zoneMoi = document.getElementById('hote-controles');
  const ajouterRoue = () => {
    const nom = zoneMoi.querySelector('.participant .nom');
    if (nom && !nom.placeholder) nom.placeholder = 'Ton nom';
    const actions = zoneMoi.querySelector('.participant .actions');
    if (!actions || actions.querySelector('.reglages-btn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'petit ic-btn reglages-btn';
    b.title = 'Tes réglages : caméra, micro, qualité, volume'; b.setAttribute('aria-label', 'Tes réglages'); b.innerHTML = IC_REGLAGES;
    b.onclick = ouvrirReglages;
    actions.append(b);
  };
  new MutationObserver(ajouterRoue).observe(zoneMoi, { childList: true, subtree: true });
  ajouterRoue();

  /* Inviter : le lien (déjà copié), et deux façons de l'envoyer. Le code à scanner reste à un clic. */
  const pop = document.getElementById('invite-pop');
  if (pop && !pop.querySelector('.inv-envoyer')) {
    const tete = pop.querySelector('.inv-tete'), ligne = pop.querySelector('.inv-ligne');
    if (tete) tete.innerHTML = '<b>Ton lien d\'invitation est copié</b><span>Colle-le à tes invités, où tu veux.</span>';
    if (tete && ligne) tete.after(ligne);
    const envoyer = document.createElement('div'); envoyer.className = 'inv-envoyer';
    envoyer.innerHTML = '<span>Ou envoie-le par</span>';
    const wa = document.getElementById('inv-whatsapp'), mail = document.getElementById('inv-mail');
    if (wa) envoyer.append(wa);
    if (mail) envoyer.append(mail);
    const qrBtn = document.createElement('button'); qrBtn.type = 'button'; qrBtn.className = 'inv-qr-btn'; qrBtn.textContent = 'Code à scanner';
    qrBtn.onclick = e => { e.stopPropagation(); pop.classList.toggle('qr-ouvert'); };
    if (!document.getElementById('inv-qr-bloc')?.hidden) envoyer.append(qrBtn);
    (ligne || tete).after(envoyer);
  }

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
