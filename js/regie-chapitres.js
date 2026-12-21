/* MESA : les parties du live (jusqu'à 5 : un titre et une durée). La partie en cours et son minuteur
   s'affichent en haut à gauche du live (si « Afficher » est coché). Rien n'avance tout seul : c'est toi qui passes à la suivante. */
'use strict';
(function () {
  const N = 5;
  etat.chap = Object.assign({ slots: [], i: -1, debut: 0, visible: true }, etat.chap || {});
  // une partie lancée lors d'un live précédent (plus de 6 h) ne reste pas « en cours »
  if (etat.chap.debut && Date.now() - etat.chap.debut > 6 * 3600e3) { etat.chap.i = -1; etat.chap.debut = 0; }
  while (etat.chap.slots.length < N) etat.chap.slots.push({ t: '', m: 20 });
  const c = etat.chap, lignes = $('#chap-lignes');
  // Live DUNE : le conducteur préparé est posté une seule fois, si les parties sont encore vides (tu peux tout modifier)
  try {
    const drapeau = 'studioSeb:chap:dune:' + session.room;
    if (/dune/i.test(session.titre || '') && !localStorage.getItem(drapeau) && !c.slots.some(s => (s.t || '').trim())) {
      [['Dune, des livres à Jodorowsky', 20], ['Lynch et Villeneuve, Partie 1', 20], ['Dune\u00a0: Deuxième partie', 15],
       ['⚠️ Zone spoilers\u00a0: Troisième partie', 15], ['La trilogie, les thèmes et le mot de la fin', 33]]
        .forEach(([t, m], i) => { c.slots[i] = { t, m }; });
      localStorage.setItem(drapeau, '1');
      setTimeout(() => { envoyer(); toast('Conducteur DUNE prêt dans « Parties du live » (onglet Titres)'); }, 1500);
    }
  } catch (e) {}
  const remplies = () => c.slots.map((s, i) => ({ s, i })).filter(x => x.s.t.trim());
  function dessiner() {
    lignes.textContent = '';
    c.slots.forEach((s, i) => {
      const l = document.createElement('div'); l.className = 'chap-ligne' + (i === c.i ? ' en-cours' : '');
      l.innerHTML = `<span class="chap-n">${i + 1}</span><input type="text" maxlength="60" placeholder="Titre de la partie"><input type="number" min="1" max="240" step="1" title="Minutes"><span class="aide">min</span><button type="button" class="petit" title="Commencer cette partie">▶</button>`;
      const [titre, min] = l.querySelectorAll('input');
      titre.value = s.t; min.value = s.m;
      titre.oninput = () => { s.t = titre.value; montrerLignes(); resume(); envoyerBientot(); };
      min.oninput = () => { s.m = Math.max(1, Math.min(240, Math.round(+min.value || 0))) || 1; resume(); envoyerBientot(); };
      l.querySelector('button').onclick = () => commencer(i);
      lignes.appendChild(l);
    });
    montrerLignes();
    resume();
  }
  // seulement les parties écrites, plus une ligne vide pour en ajouter une
  function montrerLignes() {
    let vide = false;
    [...lignes.children].forEach((l, i) => {
      const plein = !!c.slots[i].t.trim();
      l.hidden = !plein && vide;
      if (!plein) { vide = true; l.querySelector('input').placeholder = '+ Nouvelle partie'; }
    });
  }
  function resume() {
    const r = remplies(), total = r.reduce((a, x) => a + (+x.s.m || 0), 0);
    const p = c.i >= 0 ? c.slots[c.i] : null;
    $('#chap-resume').textContent = p ? `en cours : ${p.t || 'partie ' + (c.i + 1)}` : r.length ? `${r.length} partie${r.length > 1 ? 's' : ''} · ${total} min en tout` : 'jusqu\'à 5 parties, avec leur durée';
    const suiv = r.find(x => x.i > c.i);
    $('#chap-suivant').textContent = c.i < 0 ? '▶ Commencer' : suiv ? `▶ Partie suivante : ${suiv.s.t.slice(0, 24)}` : '▶ Dernière partie en cours';
    $('#chap-suivant').disabled = !(c.i < 0 ? r.length : suiv);
    $('#chap-stop').hidden = c.i < 0;
  }
  let prevenu = -1;
  function commencer(i) {
    if (!c.slots[i] || !c.slots[i].t.trim()) return toast('Écris d\'abord le titre de cette partie');
    c.i = i; c.debut = Date.now(); prevenu = -1;
    envoyer(); dessiner();
    toast(`Partie ${i + 1} : ${c.slots[i].t} (${c.slots[i].m} min)`);
  }
  $('#chap-suivant').onclick = () => { const r = remplies(), suiv = r.find(x => x.i > c.i); if (suiv) commencer(suiv.i); };
  $('#chap-stop').onclick = () => { c.i = -1; c.debut = 0; envoyer(); dessiner(); };
  if (!['tous', 'invites', 'moi'].includes(c.voir)) c.voir = c.visible === false ? 'moi' : 'tous';
  $('#chap-voir').value = c.voir;
  $('#chap-voir').onchange = e => { c.voir = e.target.value; c.visible = c.voir === 'tous'; envoyer(); toast({ tous: 'Le public et tes invités voient la partie', invites: 'Seuls tes invités et toi voyez la partie', moi: 'Toi seul vois la partie' }[c.voir]); };
  // scène par scène : afficher ou non (par défaut cachée pendant les vidéos et images en plein écran)
  if (!Array.isArray(c.cacher)) c.cacher = [];
  if (!Array.isArray(c.connus)) c.connus = [];
  function dessinerScenes() {
    const box = $('#chap-scenes'); if (!box) return;
    const liste = (etat.plans || []).map(p => ({ id: p.id, nom: p.nom || 'Scène', media: p.media !== undefined })).concat([{ id: 'watch', nom: 'Watch party (film)', media: true }]);
    for (const x of liste) if (!c.connus.includes(x.id)) { c.connus.push(x.id); if (x.media && !c.cacher.includes(x.id)) c.cacher.push(x.id); }
    const sig = liste.map(x => x.id + x.nom).join('|') + '#' + c.cacher.join(',');
    if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    box.textContent = '';
    for (const x of liste) {
      const l = document.createElement('label'); l.className = 'chap-scene';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !c.cacher.includes(x.id);
      cb.onchange = () => { c.cacher = c.cacher.filter(v => v !== x.id); if (!cb.checked) c.cacher.push(x.id); box.dataset.sig = ''; envoyer(); };
      l.append(cb, document.createTextNode(' ' + x.nom)); box.appendChild(l);
    }
  }
  dessinerScenes(); setInterval(dessinerScenes, 2000);
  // le temps qui reste, dans la régie aussi (et un rappel quand c'est fini)
  setInterval(() => {
    const p = c.i >= 0 ? c.slots[c.i] : null;
    if (!p || !c.debut) return;
    const reste = Math.round((c.debut + p.m * 60000 - Date.now()) / 1000), a = Math.abs(reste);
    $('#chap-resume').textContent = `en cours : ${p.t} · ${reste < 0 ? 'dépassé de ' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
    $('#chap-resume').classList.toggle('chap-fini', reste < 0);
    if (reste <= 0 && prevenu !== c.i) { prevenu = c.i; toast(`Temps écoulé pour « ${p.t} » : passe à la suite quand tu veux`); }
  }, 1000);
  dessiner();
})();
