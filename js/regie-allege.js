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
