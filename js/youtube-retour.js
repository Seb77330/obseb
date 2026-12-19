/* MESA : retour de Google après « Connecter YouTube ».
   Google renvoie ici le jeton d'accès (dans le # de l'adresse, jamais envoyé à un serveur). On le passe à la régie,
   ouverte dans le même navigateur, puis la fenêtre se ferme. Le jeton n'est valable qu'une heure. */
'use strict';
(() => {
  const p = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname);   // le jeton ne reste pas dans l'adresse ni dans l'historique
  const msg = {
    type: 'jeton', etat: p.get('state') || '', jeton: p.get('access_token') || '', duree: +p.get('expires_in') || 3600,
    portee: p.get('scope') || '', erreur: p.get('error') || (p.get('access_token') ? '' : 'annule'),
  };
  try { const c = new BroadcastChannel('mesa-youtube'); c.postMessage(msg); c.close(); } catch (e) { /* rien */ }
  const el = document.getElementById('msg');
  el.innerHTML = msg.erreur
    ? '<b>YouTube n\'est pas connecté</b>Tu peux fermer cette fenêtre et réessayer depuis la régie.'
    : '<b>C\'est bon, YouTube est connecté</b>Tu peux fermer cette fenêtre.';
  setTimeout(() => window.close(), msg.erreur ? 4000 : 600);
})();
