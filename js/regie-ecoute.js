/* MESA : « M'écouter » (demandé le 20/12) : entendre sa propre voix dans son casque, comme le monitoring d'OBS.
   Le micro choisi est rejoué tout de suite par le navigateur (Web Audio, latence minimale), sans traitement, et
   seulement chez toi : rien ne part dans le live. Avec des enceintes, ça ferait un larsen : on le rappelle. */
'use strict';
(function () {
  const CLE = 'studioSeb:ecouteMoi';
  const ligne = document.querySelector('#cam-direct .cam-ligne'); if (!ligne) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'petit'; b.id = 'btn-ecoute-moi';
  ligne.insertBefore(b, document.getElementById('btn-cam-changer'));
  let flux = null, ctx = null, actif = false;
  const dessiner = () => {
    // une icône seule : la ligne sous ta caméra est étroite (le texte chevauchait l'état de la caméra)
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>';
    b.setAttribute('aria-label', actif ? 'Arrêter de m\'écouter' : 'M\'écouter');
    b.setAttribute('aria-pressed', String(actif));
    b.classList.toggle('primaire', actif);
    b.title = actif ? 'Tu entends ta voix dans ton casque. Clique pour arrêter.' : 'Entendre ta propre voix dans ton casque (rien ne part dans le live). Mets un casque : avec des enceintes, ça siffle.';
  };
  async function demarrer() {
    try {
      const mic = typeof reglageCam !== 'undefined' && reglageCam.choix ? reglageCam.choix().mic : '';
      flux = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: mic ? { exact: mic } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: 0 } });
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      ctx.createMediaStreamSource(flux).connect(ctx.destination);
      if (ctx.state === 'suspended') await ctx.resume();
      actif = true; dessiner();
      try { localStorage.setItem(CLE, '1'); } catch (e) { /* rien */ }
      toast('Tu t\'entends dans ton casque. Avec des enceintes, ça siffle : mets un casque.');
    } catch (e) {
      arreter(true);
      toast('Impossible d\'ouvrir ton micro pour t\'écouter : ' + (e && e.message ? e.message : 'refusé'));
    }
  }
  function arreter(silence) {
    if (flux) flux.getTracks().forEach(t => t.stop());
    if (ctx) ctx.close().catch(() => {});
    flux = null; ctx = null; actif = false; dessiner();
    try { localStorage.removeItem(CLE); } catch (e) { /* rien */ }
    if (!silence) toast('Tu ne t\'entends plus');
  }
  b.onclick = () => (actif ? arreter() : demarrer());
  // « Changer » de micro : on arrête l'écoute (elle reprendrait l'ancien micro)
  document.getElementById('btn-cam-changer')?.addEventListener('click', () => { if (actif) arreter(true); });
  dessiner();
})();
