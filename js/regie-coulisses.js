/* MESA : régie, le chat des coulisses (toi et tes invités, le public ne le voit pas)
   et les commentaires du public renvoyés aux invités, pour qu'ils les lisent eux aussi.
   Tout passe par ta régie : un invité écrit, ta régie ajoute son nom et renvoie la liste à tout le monde. */
'use strict';

const prives = [];                 // { n: nom, t: texte, h: true si c'est toi, ts }
const MAX_PRIVES = 60;
let dernierEnvoiCoulisses = '';

function envoyerCoulisses(force) {
  const coms = (typeof messagesChat !== 'undefined' ? messagesChat : []).slice(-25)
    .map(m => ({ p: m.p, a: String(m.auteur || '').slice(0, 30), t: String(m.texte || '').slice(0, 300) }));
  const paquet = { studioSebPrives: prives.slice(-40), studioSebComs: coms };
  const texte = JSON.stringify(paquet);
  if (!force && texte === dernierEnvoiCoulisses) return;
  dernierEnvoiCoulisses = texte;
  if (!prives.length && !coms.length) return;
  for (const f of [maCamera, ecouteSalle]) ordre(f, { sendData: paquet, type: 'pcs' });
}
// un invité qui arrive reçoit la liste au prochain envoi : on renvoie régulièrement, même sans nouveauté
setInterval(() => envoyerCoulisses(true), 6000);

function afficherPrive(m) {
  const box = $('#cp-liste');
  box.querySelector('.vide')?.remove();
  const enBas = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  const el = document.createElement('div');
  el.className = 'cp-msg' + (m.h ? ' moi' : '');
  el.innerHTML = '<b></b><span></span>';
  el.querySelector('b').textContent = m.h ? 'Toi' : m.n;
  el.querySelector('span').textContent = m.t;
  box.appendChild(el);
  while (box.children.length > MAX_PRIVES) box.firstChild.remove();
  if (enBas || m.h) box.scrollTop = box.scrollHeight;
}

function ajouterPrive(m) {
  prives.push(m);
  if (prives.length > MAX_PRIVES) prives.shift();
  afficherPrive(m);
  if (!m.h && $('[data-onglet="chat"]').hidden) {
    nonLus++; majNonLus();
    toast(`Coulisses · ${m.n} : ${m.t.slice(0, 80)}`);
  }
  envoyerCoulisses();
}

$('#cp-form').onsubmit = e => {
  e.preventDefault();
  const t = $('#cp-texte').value.trim().slice(0, 300);
  if (!t) return;
  $('#cp-texte').value = '';
  ajouterPrive({ n: session.hote || 'Animateur', t, h: true, ts: Date.now() });
};

// un message d'un invité : seulement de quelqu'un de ce live, et sous son propre nom (pas d'usurpation)
addEventListener('message', e => {
  const p = e.data && e.data.dataReceived && e.data.dataReceived.studioSebPrive;
  if (!p || typeof p.id !== 'string' || !p.id.startsWith(session.room + '_')) return;
  if (typeof e.data.streamID === 'string' && e.data.streamID !== p.id) return;
  const t = String(p.t || '').trim().slice(0, 300);
  if (!t) return;
  // le même message arrive parfois deux fois (renvoi de sécurité côté invité)
  if (typeof p.k === 'string' && prives.some(m => m.k === p.k)) return;
  const n = String((etat.noms && etat.noms[p.id]) || p.nom || 'Invité').slice(0, 28);
  ajouterPrive({ n, t, h: false, ts: Date.now(), k: typeof p.k === 'string' ? p.k.slice(0, 20) : undefined });
});

// un nouveau commentaire du public : il part aussi chez les invités
if (typeof ajouterMessage === 'function') {
  const ajouterMessageAvant = ajouterMessage;
  ajouterMessage = function (m) { ajouterMessageAvant(m); clearTimeout(envoyerCoulisses.t); envoyerCoulisses.t = setTimeout(envoyerCoulisses, 400); };
}
