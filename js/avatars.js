/* MESA : les avatars (montrés à la place de l'initiale quand une caméra est coupée ou absente) */
'use strict';
const AVATARS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10'];
const NOMS_AVATARS = ['Soleil', 'Lune', 'Planète', 'Fusée', 'Clap', 'Pop-corn', 'Manette', 'Micro', 'Éclair', 'Cœur'];
const avatarValide = v => typeof v === 'string' && AVATARS.includes(v);
/* Une grille de choix : « Initiale » + les 10 avatars. onChoix(v) reçoit '' (initiale) ou 'aN'. */
function grilleAvatars(conteneur, actuel, onChoix) {
  conteneur.classList.add('grille-avatars');
  conteneur.textContent = '';
  const ajouter = (v, titre) => {
    const b = document.createElement('button');
    b.type = 'button'; b.title = titre; b.setAttribute('aria-label', titre);
    b.className = 'av-choix' + ((actuel || '') === v ? ' choisi' : '');
    if (v) { const i = document.createElement('img'); i.src = 'img/avatars/' + v + '.svg'; i.alt = ''; b.appendChild(i); } else b.textContent = 'Aa';
    b.onclick = () => { actuel = v; for (const x of conteneur.children) x.classList.toggle('choisi', x === b); onChoix(v); };
    conteneur.appendChild(b);
  };
  ajouter('', 'Mon initiale');
  AVATARS.forEach((v, i) => ajouter(v, NOMS_AVATARS[i]));
}
/* Régie : l'avatar de l'animateur */
if (document.getElementById('avatar-hote') && typeof etat === 'object') {
  etat.avatars = etat.avatars || {};
  grilleAvatars(document.getElementById('avatar-hote'), etat.avatars[ID_HOTE] || '', v => {
    if (v) etat.avatars[ID_HOTE] = v; else delete etat.avatars[ID_HOTE];
    envoyer(); toast(v ? 'Avatar choisi : on le voit quand ta caméra est coupée' : 'Ton initiale est de retour');
  });
}
