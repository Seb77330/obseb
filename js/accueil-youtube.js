/* MESA : accueil, « Nouveau live » ou « Un live programmé sur YouTube ».
   On se connecte à YouTube (fenêtre Google, jeton d'une heure gardé dans cet onglet seulement, comme dans la régie),
   on voit les lives déjà programmés dans YouTube Studio, on clique : le live MESA est créé avec son titre et sa date,
   et la régie le relie tout seul au live YouTube (description, visibilité, clé de stream) en s'ouvrant (js/regie-youtube.js). */
'use strict';

const ID_CLIENT_YT = (typeof DIFFUSION_CONFIG !== 'undefined' && DIFFUSION_CONFIG.youtubeClientId) || '';
const CLE_JETON_YT = 'mesa:yt:jeton';          // le même que la régie : la régie, ouverte dans cet onglet, reste connectée
const CLE_CHAINE_YT = 'studioSeb:yt:chaine';
const PORTEE_YT = 'https://www.googleapis.com/auth/youtube';

function choisirNouveau() {
  if (!ID_CLIENT_YT) return creerEtOuvrir();
  const d = $('#dlg-nouveau');
  $('#dn-liste').hidden = true; $('#dn-liste').textContent = '';
  d.showModal();
}

(() => {
  const d = $('#dlg-nouveau');
  if (!d) return;
  const lireJ = (st, k) => { try { return JSON.parse(st.getItem(k) || 'null'); } catch (e) { return null; } };
  const ecrireJ = (st, k, v) => { try { st.setItem(k, JSON.stringify(v)); } catch (e) { /* rien */ } };
  let jeton = lireJ(sessionStorage, CLE_JETON_YT);
  const jetonValide = () => !!(jeton && jeton.v && jeton.exp > Date.now() + 120000);
  let attente = null;
  const canal = new BroadcastChannel('mesa-youtube');
  canal.onmessage = e => {
    const m = e.data || {};
    if (m.type !== 'jeton' || !attente || m.etat !== attente.etat) return;
    const a = attente; attente = null;
    if (m.erreur || !m.jeton) return a.ko(new Error(m.erreur === 'access_denied' || m.erreur === 'annule' ? 'Connexion YouTube annulée' : 'Google a refusé la connexion'));
    if (m.portee && !m.portee.split(' ').includes(PORTEE_YT)) return a.ko(new Error('Il faut cocher l\'accès à YouTube dans la fenêtre Google'));
    jeton = { v: m.jeton, exp: Date.now() + m.duree * 1000 };
    ecrireJ(sessionStorage, CLE_JETON_YT, jeton);
    a.ok();
  };
  // à appeler dans le clic, sinon le navigateur bloque la fenêtre
  function ouvrirGoogle() {
    const etat = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const q = new URLSearchParams({
      client_id: ID_CLIENT_YT, redirect_uri: new URL('youtube-retour.html', location.href).href.split('#')[0].split('?')[0],
      response_type: 'token', scope: PORTEE_YT, state: etat, include_granted_scopes: 'true',
    });
    const w = 520, h = 640;
    const f = window.open('https://accounts.google.com/o/oauth2/v2/auth?' + q, 'mesa-youtube',
      `popup,width=${w},height=${h},left=${Math.max(0, (screen.width - w) / 2)},top=${Math.max(0, (screen.height - h) / 2)}`);
    if (attente) attente.ko(new Error('Connexion remplacée'));
    return new Promise((ok, ko) => {
      if (!f) return ko(new Error('Ton navigateur a bloqué la fenêtre Google : autorise les fenêtres pour ce site'));
      attente = { etat, ok, ko };
      setTimeout(() => { if (attente && attente.etat === etat) { attente = null; ko(new Error('Connexion YouTube abandonnée')); } }, 600000);
    });
  }
  async function yt(chemin) {
    const r = await fetch('https://www.googleapis.com/youtube/v3/' + chemin, { headers: { Authorization: 'Bearer ' + jeton.v } });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { jeton = null; ecrireJ(sessionStorage, CLE_JETON_YT, null); throw new Error('Reconnecte YouTube (connexion expirée)'); }
    if (!r.ok) {
      const raison = ((j.error && j.error.errors && j.error.errors[0]) || {}).reason || '';
      if (/liveStreamingNotEnabled/i.test(raison)) throw new Error('Le direct n\'est pas activé sur cette chaîne YouTube (YouTube Studio → Créer → Passer en direct)');
      throw new Error((j.error && j.error.message) || `YouTube ne répond pas (${r.status})`);
    }
    return j;
  }

  const liste = $('#dn-liste');
  function info(t) { liste.hidden = false; liste.innerHTML = '<p class="dn-info"></p>'; liste.firstChild.textContent = t; }

  async function montrerProgrammes() {
    info('Je cherche tes lives programmés…');
    const ch = await yt('channels?part=snippet&mine=true');
    const it = (ch.items || [])[0];
    if (!it) throw new Error('Aucune chaîne YouTube sur ce compte Google');
    ecrireJ(localStorage, CLE_CHAINE_YT, { id: it.id, nom: it.snippet.title, image: ((it.snippet.thumbnails || {}).default || {}).url || '' });
    const x = await yt('liveBroadcasts?part=id,snippet,status,contentDetails&broadcastStatus=upcoming&maxResults=25');
    const progs = (x.items || []).filter(b => b.status && !['complete', 'revoked'].includes(b.status.lifeCycleStatus))
      .sort((a, b) => Date.parse(a.snippet.scheduledStartTime || 0) - Date.parse(b.snippet.scheduledStartTime || 0));
    if (!progs.length) { info(`Aucun live programmé sur « ${it.snippet.title} ». Crée-le dans YouTube Studio (Créer → Passer en direct → Programmer), ou choisis « Nouveau live ».`); return; }
    liste.hidden = false; liste.innerHTML = '';
    const tete = document.createElement('p'); tete.className = 'dn-info'; tete.textContent = `Tes lives programmés sur « ${it.snippet.title} » : clique sur celui que tu fais avec MESA.`;
    liste.appendChild(tete);
    for (const b of progs) {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'dn-live';
      const mini = ((b.snippet.thumbnails || {}).medium || (b.snippet.thumbnails || {}).default || {}).url;
      el.innerHTML = (mini && /^https:\/\//.test(mini) ? '<img alt="">' : '') + '<div><b></b><small></small></div>';
      if (el.querySelector('img')) el.querySelector('img').src = mini;
      el.querySelector('b').textContent = b.snippet.title;
      const t = Date.parse(b.snippet.scheduledStartTime || '');
      el.querySelector('small').textContent = (t ? quandTexte(t) : 'Sans date') + ' · ' + ({ public: 'Public', unlisted: 'Non répertorié', private: 'Privé' }[b.status.privacyStatus] || '');
      el.onclick = () => {
        el.disabled = true;
        creerEtOuvrir(undefined, { id: b.id, titre: b.snippet.title, description: b.snippet.description || '', visibilite: b.status.privacyStatus, debut: t || 0 });
      };
      liste.appendChild(el);
    }
  }

  d.querySelector('.dn-fermer').onclick = () => d.close();
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  $('#dn-vierge').onclick = () => { d.close(); creerEtOuvrir(); };
  $('#dn-youtube').onclick = async () => {
    const bouton = $('#dn-youtube');
    try {
      if (!jetonValide()) { const p = ouvrirGoogle(); info('Une fenêtre Google s\'ouvre : choisis ton compte YouTube et accepte.'); bouton.disabled = true; await p; }
      await montrerProgrammes();
    } catch (e) { info(e.message); } finally { bouton.disabled = false; }
  };
})();
