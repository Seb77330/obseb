/* MESA : visite guidée de la régie (prise en main, 18/12).
   Huit bulles, une à la fois, qui montrent où sont les choses : on avance avec « Suivant » ou la flèche droite.
   Elle se lance une seule fois toute seule (quand le panneau Visuel est fermé et hors direct),
   puis se relance quand on veut depuis l'aide (« ? » en haut) : bouton « Visite guidée ». */
'use strict';
(() => {
  const CLE = 'studioSeb:visiteFaite';
  const ETAPES = [
    { sel: '#col-sources', titre: 'Toi et tes invités', texte: 'Ta caméra se règle ici. Tes invités arrivent juste en dessous : un clic sur leur image les met à l\'antenne.' },
    { sel: '#moniteur', titre: 'L\'aperçu', texte: 'C\'est exactement ce que voit ton public. Le petit bouton au-dessus passe en vertical (TikTok, Shorts).' },
    { sel: '#scenes', titre: 'Les scènes', texte: 'Un clic change ce qui passe à l\'écran : l\'intro, toi et tes invités, une réaction, un jeu, l\'outro.' },
    { sel: '#col-droite .onglets', titre: 'Tes outils', texte: 'Titres, partage d\'écran, quiz, chat et diffusion. Watch Party, QR code et musique sont rangés dans « Plus ».' },
    { sel: '#btn-visuel', titre: 'Le visuel', texte: 'Le thème, les couleurs, ton logo et les textes de l\'intro. Ça se règle avant le direct.' },
    { sel: '#btn-invite', titre: 'Inviter', texte: 'Un lien à envoyer à tes potes : ils arrivent en coulisses, sans compte.' },
    { sel: '#btn-direct', titre: 'Le direct', texte: 'Quand tout est prêt, c\'est ici. Tu peux aussi seulement enregistrer, juste à côté.' },
    { sel: '.explic-carte:not(.plie) .explic-liste', titre: 'Ton live, pas à pas', texte: 'Les 7 étapes pour faire ton live, qui se cochent toutes seules. « Montre-moi » t\'emmène au bon endroit. Le bouton « Explications » en haut les éteint ou les rallume.' },
    { sel: '.regie-mode', titre: 'Simple ou Complète', texte: 'En Simple, les réglages rares sont repliés. « Complète » affiche tout. Rien n\'est jamais enlevé.' },
  ];
  const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  let i = 0, voile = null, bulle = null, liste = [];

  function fin() {
    try { localStorage.setItem(CLE, '1'); } catch (e) { /* rien */ }
    if (voile) voile.remove(); if (bulle) bulle.remove(); voile = bulle = null;
    removeEventListener('keydown', touches, true); removeEventListener('resize', placer); removeEventListener('scroll', placer, true);
  }
  function touches(e) {
    if (!bulle) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); aller(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); aller(i - 1); }
  }
  function placer() {
    if (!bulle) return;
    const el = $(liste[i].sel); if (!visible(el)) return;
    const r = el.getBoundingClientRect(), m = 6;
    Object.assign(voile.style, { left: (r.left - m) + 'px', top: (r.top - m) + 'px', width: (r.width + 2 * m) + 'px', height: (r.height + 2 * m) + 'px' });
    const bw = bulle.offsetWidth, bh = bulle.offsetHeight, W = innerWidth, H = innerHeight;
    let x, y;
    if (r.bottom + bh + 18 < H) { y = r.bottom + 14; x = r.left + r.width / 2 - bw / 2; }            // en dessous
    else if (r.top - bh - 18 > 0) { y = r.top - bh - 14; x = r.left + r.width / 2 - bw / 2; }        // au-dessus
    else if (r.right + bw + 18 < W) { x = r.right + 14; y = r.top + r.height / 2 - bh / 2; }         // à droite
    else { x = r.left - bw - 14; y = r.top + r.height / 2 - bh / 2; }                                 // à gauche
    bulle.style.left = Math.max(10, Math.min(W - bw - 10, x)) + 'px';
    bulle.style.top = Math.max(10, Math.min(H - bh - 10, y)) + 'px';
  }
  function aller(n) {
    if (n < 0) return;
    if (n >= liste.length) return fin();
    i = n;
    const e = liste[i];
    bulle.querySelector('.vg-num').textContent = `${i + 1} / ${liste.length}`;
    bulle.querySelector('b').textContent = e.titre;
    bulle.querySelector('p').textContent = e.texte;
    bulle.querySelector('.vg-retour').hidden = i === 0;
    bulle.querySelector('.vg-suite').textContent = i === liste.length - 1 ? 'C\'est parti' : 'Suivant';
    const el = $(e.sel), r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) { el.scrollIntoView({ block: r.height > innerHeight * .6 ? 'start' : 'center' }); }
    placer(); setTimeout(placer, 60);
  }
  function lancer() {
    if (bulle) return;
    liste = ETAPES.filter(e => visible($(e.sel)));
    if (!liste.length) return;
    voile = document.createElement('div'); voile.className = 'vg-voile';
    bulle = document.createElement('div'); bulle.className = 'vg-bulle'; bulle.setAttribute('role', 'dialog'); bulle.setAttribute('aria-label', 'Visite guidée');
    bulle.innerHTML = '<div class="vg-tete"><span class="vg-num"></span><button type="button" class="vg-passer">Passer</button></div><b></b><p></p><div class="vg-pied"><button type="button" class="vg-retour">Retour</button><button type="button" class="primaire vg-suite">Suivant</button></div>';
    document.body.append(voile, bulle);
    bulle.querySelector('.vg-passer').onclick = fin;
    bulle.querySelector('.vg-retour').onclick = () => aller(i - 1);
    bulle.querySelector('.vg-suite').onclick = () => aller(i + 1);
    voile.onclick = () => aller(i + 1);
    addEventListener('keydown', touches, true); addEventListener('resize', placer); addEventListener('scroll', placer, true);
    aller(0);
    bulle.querySelector('.vg-suite').focus();
  }
  window.visiteGuidee = lancer;

  /* relancer depuis l'aide */
  const tete = document.querySelector('.aide-panneau .aide-tete');
  if (tete) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'aide-visite'; b.textContent = 'Visite guidée';
    b.title = 'Te montre où sont les choses dans la régie, en quelques bulles';
    b.onclick = () => { const f = tete.querySelector('.aide-fermer:not(.aide-son)'); if (f) f.click(); setTimeout(lancer, 150); };
    tete.querySelector('.aide-tout') ? tete.querySelector('.aide-tout').before(b) : tete.appendChild(b);
  }

  /* la première fois : quand rien d'autre n'est ouvert */
  let deja = false;
  try { deja = !!localStorage.getItem(CLE); } catch (e) { deja = true; }
  if (deja || /[?&#]visite=0/.test(location.href) || innerWidth <= 1000) return;   // sur téléphone : seulement depuis l'aide
  let essais = 0;
  const attendre = setInterval(() => {
    if (++essais > 600) return clearInterval(attendre);     // 10 minutes au plus
    const libre = !document.getElementById('visuel-panneau') && !(typeof etat === 'object' && etat && etat.direct)
      && !document.querySelector('.onglet-double, dialog[open], .modale:not([hidden])') && visible($('#scenes'));
    if (libre) { clearInterval(attendre); setTimeout(lancer, 600); }
  }, 1000);
})();
