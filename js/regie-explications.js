/* MESA : mode « Explications » de la régie (18/12).
   Allumé d'office tant qu'on ne l'a pas éteint : une carte « Ton live pas à pas » (7 étapes qui se cochent toutes seules,
   chacune avec « Montre-moi ») et, en haut de chaque outil, une phrase qui dit à quoi il sert.
   Le bouton « Explications » de la barre du haut l'allume ou l'éteint ; la carte se replie en pastille. */
'use strict';
(() => {
  const CLE = 'studioSeb:explications', CLE_FAIT = 'studioSeb:explicFait:' + session.room, CLE_PLIE = 'studioSeb:explicPlie';
  const lire = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* rien */ } };
  let actif = lire(CLE, '1') === '1';
  let plie = lire(CLE_PLIE, innerWidth <= 600 ? '1' : '0') === '1';   // sur téléphone : repliée au départ (une pastille)
  let fait = {};
  try { fait = JSON.parse(lire(CLE_FAIT, '{}')) || {}; } catch (e) { fait = {}; }
  const noter = k => { if (fait[k]) return; fait[k] = true; ecrire(CLE_FAIT, JSON.stringify(fait)); maj(); };

  const ETAPES = [
    { id: 'titre', titre: 'Donne un nom à ton live', texte: 'Clique sur « Visuel » en haut : le nom s\'affiche dans l\'intro et dans le bandeau du bas. Tu peux aussi programmer une date.',
      ok: () => !!(session.titre && session.titre !== 'Mon live'), montrer: '#btn-visuel', agir: () => $('#btn-visuel').click() },
    { id: 'visuel', titre: 'Choisis ton look', texte: 'Toujours dans « Visuel » : le thème, les couleurs, ton logo et les textes de l\'intro. Ce que tu choisis se voit tout de suite dans l\'aperçu.',
      ok: () => fait.visuel, montrer: '#btn-visuel', agir: () => $('#btn-visuel').click() },
    { id: 'camera', titre: 'Allume ta caméra', texte: 'Dans « Ta caméra » : choisis ta caméra et ton micro (la barre doit bouger quand tu parles), puis « Démarrer ma caméra ».',
      ok: () => !$('#cam-direct').hidden, montrer: '#col-sources', agir: () => { if (typeof montrerPlateau === 'function') montrerPlateau(); } },
    { id: 'invite', titre: 'Invite tes potes', texte: '« Inviter » copie un lien à leur envoyer (WhatsApp, e-mail ou QR code). Ils arrivent en coulisses : clique sur leur image pour les mettre à l\'antenne.',
      ok: () => fait.invite, montrer: '#btn-invite', agir: () => $('#btn-invite').click() },
    { id: 'diffusion', titre: 'Choisis où ça part', texte: 'Deux façons. Avec OBS : bouton « OBS », copie le lien et colle-le dans une source navigateur. Sans OBS : onglet « Diffusion », active YouTube ou Twitch et colle ta clé de stream.',
      ok: () => fait.diffusion || (typeof destinationsActives === 'function' && destinationsActives().length > 0), montrer: '#zone-liens-obs', agir: () => ouvrirOnglet('comptes') },
    { id: 'scenes', titre: 'Prépare tes scènes', texte: 'Tu commences sur l\'Intro (compte à rebours en dessous). Pendant le live, un clic sur Solo, Réaction, Jeu ou Outro change ce que voit ton public.',
      ok: () => fait.scenes, montrer: '#scenes', agir: null },
    { id: 'direct', titre: 'Lance le direct', texte: '« Démarrer le direct » fait un petit check-up, puis c\'est parti. Tu peux aussi seulement « Enregistrer » une vidéo sur ton PC.',
      ok: () => !!(typeof etat === 'object' && etat && etat.direct), montrer: '#btn-direct', agir: null },
  ];

  /* ce qui coche les étapes qu'on ne peut pas lire ailleurs */
  const sur = (sel, k) => { const el = $(sel); if (el) el.addEventListener('click', () => noter(k), true); };
  sur('#btn-invite', 'invite'); sur('#inv-copier', 'invite'); sur('#btn-obs', 'diffusion'); sur('#btn-vertical', 'diffusion'); sur('#btn-cameras', 'diffusion');
  const sc = $('#scenes'); if (sc) sc.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !/intro/i.test(b.textContent)) noter('scenes'); }, true);
  addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.obsebVisuel === 'applique') { noter('visuel'); } });

  /* une phrase en haut de chaque outil */
  const PHRASES = {
    habillage: 'Ce qui s\'écrit à l\'écran : ce que ton public voit (noms, logo…), le bandeau du bas et le style de l\'intro et de l\'outro.',
    sources: 'Montre quelque chose à côté des caméras : ton écran, l\'écran d\'un invité, une console, une image ou un lien (vidéo YouTube…).',
    quiz: 'Prépare des questions, lance-les à l\'écran : tes invités répondent depuis leur page, ton public avec un QR code.',
    watch: 'Regarder un film ensemble : un minuteur synchronisé, chacun lance le film chez lui au même moment.',
    chat: 'Branche ta chaîne YouTube ou Twitch, puis clique sur un message pour l\'afficher en grand à l\'écran.',
    qr: 'Un QR code à l\'écran (ton lien, ta boutique…) que tes spectateurs scannent avec leur téléphone.',
    musique: 'Une musique par scène (intro, outro…) et des petits effets sonores. Elle baisse toute seule quand quelqu\'un parle.',
    comptes: 'Pour diffuser sans OBS : active une plateforme et colle sa clé de stream (YouTube Studio > Passer au direct).',
  };
  $$('.onglet[data-onglet]').forEach(o => {
    const t = PHRASES[o.dataset.onglet]; if (!t) return;
    const p = document.createElement('p'); p.className = 'explic-phrase'; p.innerHTML = '<span aria-hidden="true">💡</span> '; p.append(t);
    o.prepend(p);
  });

  /* le bouton de la barre du haut */
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'btn-explications'; btn.className = 'avec-ic btn-explic';
  btn.title = 'Mode Explications : chaque étape pour faire ton live, et une phrase sur chaque outil';
  btn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg><span>Explications</span><i class="interr"></i>';
  btn.onclick = () => { actif = !actif; ecrire(CLE, actif ? '1' : '0'); if (actif) { plie = false; ecrire(CLE_PLIE, '0'); } maj(); if (typeof toast === 'function') toast(actif ? 'Explications activées' : 'Explications désactivées (le bouton les rallume)'); };
  const place = $('.outils-haut'); if (place) place.after(btn); else document.querySelector('header').appendChild(btn);

  /* la carte « Ton live pas à pas » */
  const carte = document.createElement('aside'); carte.className = 'explic-carte'; carte.setAttribute('aria-label', 'Ton live pas à pas');
  carte.innerHTML = `<div class="explic-tete"><button type="button" class="explic-plier" title="Replier"><b>Ton live, pas à pas</b><span class="explic-compte"></span></button>
    <button type="button" class="explic-visite" title="Une visite en 8 bulles pour voir où sont les choses">Visite</button>
    <button type="button" class="explic-fermer" title="Éteindre les explications (le bouton « Explications » les rallume)">✕</button></div>
    <div class="explic-barre"><i></i></div><ol class="explic-liste"></ol>`;
  document.body.appendChild(carte);
  const liste = carte.querySelector('.explic-liste');
  liste.innerHTML = ETAPES.map((e, n) => `<li data-id="${e.id}"><button type="button" class="explic-ligne"><span class="explic-n">${n + 1}</span><span class="explic-t"></span></button>
    <div class="explic-detail"><p></p><button type="button" class="petit explic-montrer">Montre-moi</button></div></li>`).join('');
  ETAPES.forEach(e => { const li = liste.querySelector(`[data-id="${e.id}"]`); li.querySelector('.explic-t').textContent = e.titre; li.querySelector('p').textContent = e.texte; });
  let ouverte = null;   // l'étape dépliée (par défaut : la prochaine à faire)
  liste.addEventListener('click', ev => {
    const li = ev.target.closest('li'); if (!li) return;
    const e = ETAPES.find(x => x.id === li.dataset.id);
    if (ev.target.closest('.explic-montrer')) { montrer(e); return; }
    if (ev.target.closest('.explic-ligne')) { ouverte = ouverte === e.id ? '' : e.id; maj(); }
  });
  carte.querySelector('.explic-plier').onclick = () => { plie = !plie; ecrire(CLE_PLIE, plie ? '1' : '0'); maj(); };
  carte.querySelector('.explic-fermer').onclick = () => btn.click();
  carte.querySelector('.explic-visite').onclick = () => { if (typeof window.visiteGuidee === 'function') window.visiteGuidee(); };

  /* « Montre-moi » : un halo jaune sur l'endroit, puis l'action */
  function montrer(e) {
    if (e.agir) e.agir();
    setTimeout(() => {
      const el = $(e.montrer); if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el.classList.remove('explic-halo'); void el.offsetWidth; el.classList.add('explic-halo');
      setTimeout(() => el.classList.remove('explic-halo'), 2600);
    }, 250);
  }

  function maj() {
    document.body.classList.toggle('explications', actif);
    btn.classList.toggle('actif', actif); btn.setAttribute('aria-pressed', String(actif));
    carte.hidden = !actif; carte.classList.toggle('plie', plie);
    let n = 0, prochaine = null;
    ETAPES.forEach(e => { const ok = !!e.ok(); if (ok) n++; else if (!prochaine) prochaine = e.id; liste.querySelector(`[data-id="${e.id}"]`).classList.toggle('ok', ok); });
    const cible = ouverte === null ? prochaine : ouverte;
    ETAPES.forEach(e => { const li = liste.querySelector(`[data-id="${e.id}"]`); li.classList.toggle('ouvert', e.id === cible); li.classList.toggle('suivante', e.id === prochaine); });
    carte.querySelector('.explic-compte').textContent = n === ETAPES.length ? 'Tout est prêt 🎬' : `${n} / ${ETAPES.length}`;
    carte.querySelector('.explic-barre i').style.width = (100 * n / ETAPES.length) + '%';
  }
  maj();
  setInterval(maj, 1500);
})();
