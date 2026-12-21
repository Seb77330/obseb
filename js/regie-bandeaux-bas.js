/* MESA : régie, les bandeaux du bas (jusqu'à 10).
   Chaque bandeau a un titre, un message, et les scènes où il s'affiche (aucune cochée = toutes les scènes de caméras).
   Plusieurs bandeaux sur la même scène : ils passent à tour de rôle, dans l'ordre de la liste (toutes les 15 s).
   Ce module choisit le bandeau du moment et le pose dans etat.bandeau / etat.message : OBS n'a rien à changer. */
'use strict';
(() => {
  const MAX = 10, TOUR = 15000;
  const zone = document.querySelector('.onglet[data-onglet="habillage"] .grille2');
  if (!zone || typeof etat === 'undefined') return;
  const rnd = () => Math.random().toString(36).slice(2, 8);
  const propre = b => ({ id: String(b.id || rnd()).slice(0, 12), titre: String(b.titre || '').slice(0, 80), message: String(b.message || '').slice(0, 120), scenes: Array.isArray(b.scenes) ? b.scenes.filter(x => typeof x === 'string').slice(0, 20) : [] });
  etat.bandeauxBas = Array.isArray(etat.bandeauxBas) && etat.bandeauxBas.length
    ? etat.bandeauxBas.slice(0, MAX).map(propre)
    : [propre({ titre: etat.bandeau || session.titre || '', message: etat.message || '' })];

  // les scènes où le bandeau peut s'afficher : les scènes de caméras, Réaction et Jeu
  const choix = () => {
    const l = (etat.plans || []).filter(p => !p.media).map(p => ['plan:' + p.id, typeof nomPlan === 'function' ? nomPlan(p) : p.nom]);
    if (typeof SCENES_MODE !== 'undefined') for (const m of Object.keys(SCENES_MODE)) l.push(['mode:' + m, SCENES_MODE[m][0]]);
    return l;
  };
  const sceneDuMoment = () => {
    if (etat.scene !== 'live') return '';
    const m = typeof modeCourant === 'function' ? modeCourant() : 'plateau';
    return m === 'plateau' ? 'plan:' + etat.plan : 'mode:' + m;
  };

  /* La liste */
  const bloc = document.createElement('div'); bloc.className = 'bdb';
  zone.replaceWith(bloc);
  const titreSec = bloc.previousElementSibling;
  if (titreSec && titreSec.tagName === 'H3') titreSec.textContent = 'Bandeaux du bas';
  // les anciens champs restent (d'autres réglages les lisent), cachés
  zone.hidden = true; bloc.after(zone);

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let enCours = '';
  function dessiner() {
    const sc = choix(), l = etat.bandeauxBas;
    bloc.innerHTML = l.map((b, i) => `
      <div class="bdb-carte${b.id === enCours ? ' actif' : ''}" data-id="${b.id}">
        <div class="bdb-apercu">
          <span class="bdb-num" title="${b.id === enCours ? 'À l\'écran en ce moment' : 'Bandeau ' + (i + 1)}">${i + 1}</span>
          <span class="bdb-textes">
            <input type="text" class="bdb-titre" maxlength="80" placeholder="Titre du bandeau" value="${esc(b.titre)}" aria-label="Titre du bandeau ${i + 1}">
            <input type="text" class="bdb-msg" maxlength="120" placeholder="Phrase en dessous (facultatif)" value="${esc(b.message)}" aria-label="Phrase sous le titre">
          </span>
          <span class="bdb-outils">
            ${i ? `<button type="button" class="bdb-ic" data-a="monter" title="Passer avant" aria-label="Passer avant"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>` : ''}
            ${l.length > 1 ? `<button type="button" class="bdb-ic" data-a="oter" title="Supprimer ce bandeau" aria-label="Supprimer ce bandeau"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>` : ''}
          </span>
        </div>
        <div class="bdb-scenes" role="group" aria-label="Scènes où il s'affiche">
          <button type="button" data-s="" aria-pressed="${!b.scenes.length}">Toutes les scènes</button>
          ${sc.map(([k, nom]) => `<button type="button" data-s="${esc(k)}" aria-pressed="${b.scenes.includes(k)}">${esc(nom)}</button>`).join('')}
        </div>
      </div>`).join('') + (l.length < MAX ? `<button type="button" class="bdb-plus">+ Ajouter un bandeau</button>` : '');
  }
  const trouver = el => { const c = el.closest('.bdb-carte'); return c && etat.bandeauxBas.find(b => b.id === c.dataset.id); };
  bloc.addEventListener('input', e => {
    const b = trouver(e.target); if (!b) return;
    if (e.target.classList.contains('bdb-titre')) b.titre = e.target.value.slice(0, 80);
    if (e.target.classList.contains('bdb-msg')) b.message = e.target.value.slice(0, 120);
    appliquer(true);
  });
  bloc.addEventListener('click', e => {
    if (e.target.closest('.bdb-plus')) {
      if (etat.bandeauxBas.length >= MAX) return;
      etat.bandeauxBas.push(propre({ titre: '', message: '' }));
      dessiner(); appliquer(true);
      const t = bloc.querySelectorAll('.bdb-titre'); t[t.length - 1].focus();
      return;
    }
    const b = trouver(e.target); if (!b) return;
    const l = etat.bandeauxBas, i = l.indexOf(b);
    const a = e.target.closest('[data-a]');
    if (a && a.dataset.a === 'oter') { l.splice(i, 1); dessiner(); appliquer(true); return; }
    if (a && a.dataset.a === 'monter' && i > 0) { l.splice(i - 1, 2, l[i], l[i - 1]); dessiner(); appliquer(true); return; }
    const s = e.target.closest('.bdb-scenes button');
    if (s) {
      const k = s.dataset.s;
      if (!k) b.scenes = [];
      else if (b.scenes.includes(k)) b.scenes = b.scenes.filter(x => x !== k);
      else b.scenes.push(k);
      dessiner(); appliquer(true);
    }
  });

  /* Le bandeau du moment : ceux de la scène, à tour de rôle */
  let tour = 0, depuis = Date.now(), cleAvant = '';
  function appliquer(force) {
    const sc = sceneDuMoment();
    const ok = etat.bandeauxBas.filter(b => (b.titre.trim() || b.message.trim()) && (!b.scenes.length || b.scenes.includes(sc)));
    const cle = sc + '|' + ok.map(b => b.id).join(',');
    if (cle !== cleAvant) { cleAvant = cle; tour = 0; depuis = Date.now(); }
    else if (ok.length > 1 && Date.now() - depuis >= TOUR) { tour = (tour + 1) % ok.length; depuis = Date.now(); }
    const b = ok[tour % (ok.length || 1)];
    const titre = b ? b.titre : '', message = b ? b.message : '';
    const id = b ? b.id : '';
    if (id !== enCours) { enCours = id; bloc.querySelectorAll('.bdb-carte').forEach(c => c.classList.toggle('actif', c.dataset.id === id)); }
    if (force || titre !== etat.bandeau || message !== etat.message) {
      etat.bandeau = titre; etat.message = message;
      const t = document.getElementById('bandeau'), m = document.getElementById('message');
      if (t && document.activeElement !== t) t.value = titre;
      if (m && document.activeElement !== m) m.value = message;
      envoyerBientot();
    }
  }
  // le titre du live change (panneau Visuel) : le 1er bandeau suit, s'il avait encore l'ancien titre
  const champ = document.getElementById('bandeau');
  if (champ) champ.addEventListener('change', () => { const b0 = etat.bandeauxBas[0]; if (b0) { b0.titre = champ.value; dessiner(); appliquer(true); } });
  let titreLive = session.titre;
  setInterval(() => {
    if (session.titre !== titreLive) { const b0 = etat.bandeauxBas[0]; if (b0 && (!b0.titre || b0.titre === titreLive)) { b0.titre = session.titre; dessiner(); } titreLive = session.titre; }
    appliquer(false);
  }, 1000);
  // une scène ajoutée ou renommée : les puces suivent (sans couper une saisie en cours)
  let nomsAvant = '';
  setInterval(() => { const n = JSON.stringify(choix()); if (n !== nomsAvant && !bloc.contains(document.activeElement)) { nomsAvant = n; dessiner(); } }, 2000);
  nomsAvant = JSON.stringify(choix());
  dessiner(); appliquer(true);
})();
