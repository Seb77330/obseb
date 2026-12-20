/* MESA : coulisses des invités, le chat privé (toi, l'animateur et les autres invités)
   et les commentaires du public (YouTube, Twitch), relayés par la régie de l'animateur. */
'use strict';

(function () {
  const boite = $('#boite-chat');
  if (!boite) return;
  if (ESSAI || CAM_DISTANTE) { boite.remove(); return; }

  let ongletChat = 'prive';
  const nonLu = { prive: 0, public: 0 };
  const vus = { prive: '', public: '' };

  function majPastilles() {
    for (const k of ['prive', 'public']) {
      const p = boite.querySelector(`[data-ch="${k}"] .nl`);
      p.hidden = !nonLu[k]; p.textContent = nonLu[k] > 99 ? '99+' : nonLu[k];
    }
  }
  function montrer(k) {
    ongletChat = k;
    boite.querySelectorAll('[data-ch]').forEach(b => b.classList.toggle('actif', b.dataset.ch === k));
    $('#ch-prive').hidden = k !== 'prive';
    $('#ch-public').hidden = k !== 'public';
    $('#ch-form').hidden = k !== 'prive';
    nonLu[k] = 0; majPastilles();
    const l = $(k === 'prive' ? '#ch-prive' : '#ch-public'); l.scrollTop = l.scrollHeight;
  }
  boite.querySelectorAll('[data-ch]').forEach(b => { b.onclick = () => montrer(b.dataset.ch); });

  const PLATS = { youtube: ['YT', '#FF0000'], twitch: ['TW', '#9146FF'], question: ['Q', '#D99A00'], test: ['TEST', '#6b7280'] };

  // la régie renvoie toute la liste : on redessine seulement si elle a changé
  function remplir(k, liste, ligne) {
    const cle = JSON.stringify(liste);
    if (cle === vus[k]) return;
    const avant = vus[k] ? JSON.parse(vus[k]).length : 0;
    vus[k] = cle;
    const box = $(k === 'prive' ? '#ch-prive' : '#ch-public');
    const enBas = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    if (!liste.length) return;
    box.textContent = '';
    for (const m of liste) box.appendChild(ligne(m));
    if (enBas || ongletChat !== k) box.scrollTop = box.scrollHeight;
    const nouveaux = Math.max(0, liste.length - avant);
    if (ongletChat !== k && nouveaux) { nonLu[k] += nouveaux; majPastilles(); }
  }
  function lignePrive(m) {
    const el = document.createElement('div');
    const deMoi = m.k && m.k.startsWith(moi.id.slice(-6));
    el.className = 'ch-msg' + (m.h && m.n !== 'Animateur' ? ' hote' : '') + (deMoi ? ' moi' : '');
    el.innerHTML = '<b></b><span></span>';
    el.querySelector('b').textContent = deMoi ? 'Toi' : String(m.n || '').slice(0, 28);
    el.querySelector('span').textContent = String(m.t || '').slice(0, 300);
    return el;
  }
  function lignePublic(m) {
    const el = document.createElement('div');
    el.className = 'ch-msg';
    const [court, couleur] = PLATS[m.p] || ['', '#666'];
    el.innerHTML = (court ? '<i></i>' : '') + '<b></b><span></span>';
    if (court) { el.querySelector('i').textContent = court; el.querySelector('i').style.background = couleur; }
    el.querySelector('b').textContent = String(m.a || '').slice(0, 30);
    el.querySelector('span').textContent = String(m.t || '').slice(0, 300);
    return el;
  }

  // seul l'animateur envoie ces listes : un autre invité ne peut pas glisser de faux messages
  addEventListener('message', e => {
    const dr = e.data && e.data.dataReceived;
    if (!dr || !(dr.studioSebPrives || dr.studioSebComs)) return;
    if (typeof e.data.streamID === 'string' && e.data.streamID !== idHote(session)) return;
    if (Array.isArray(dr.studioSebPrives)) remplir('prive', dr.studioSebPrives.slice(-60), lignePrive);
    if (Array.isArray(dr.studioSebComs)) remplir('public', dr.studioSebComs.slice(-40), lignePublic);
  });

  $('#ch-form').onsubmit = e => {
    e.preventDefault();
    const t = $('#ch-texte').value.trim().slice(0, 300);
    if (!t || !maCamera || !moi) return;
    $('#ch-texte').value = '';
    const k = moi.id.slice(-6) + Date.now().toString(36);
    const msg = { sendData: { studioSebPrive: { id: moi.id, nom: moi.nom, t, k } }, type: 'rpcs' };
    // renvoyé une fois par sécurité : la régie ignore le double
    ordre(maCamera, msg); setTimeout(() => ordre(maCamera, msg), 1500);
    // il s'affiche tout de suite chez moi, la liste de la régie le confirme ensuite
    const box = $('#ch-prive');
    box.querySelector('.vide')?.remove();
    box.appendChild(lignePrive({ n: moi.nom, t, k })); box.scrollTop = box.scrollHeight;
  };
})();
