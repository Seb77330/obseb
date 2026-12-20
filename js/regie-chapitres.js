/* MESA : les parties du live (jusqu'à 5 : un titre et une durée). La partie en cours et son minuteur
   s'affichent en haut à gauche du live (si « Afficher » est coché). Rien n'avance tout seul : c'est toi qui passes à la suivante. */
'use strict';
(function () {
  const N = 5;
  etat.chap = Object.assign({ slots: [], i: -1, debut: 0, visible: true }, etat.chap || {});
  while (etat.chap.slots.length < N) etat.chap.slots.push({ t: '', m: 20 });
  const c = etat.chap, lignes = $('#chap-lignes');
  const remplies = () => c.slots.map((s, i) => ({ s, i })).filter(x => x.s.t.trim());
  function dessiner() {
    lignes.textContent = '';
    c.slots.forEach((s, i) => {
      const l = document.createElement('div'); l.className = 'chap-ligne' + (i === c.i ? ' en-cours' : '');
      l.innerHTML = `<span class="chap-n">${i + 1}</span><input type="text" maxlength="60" placeholder="Titre de la partie"><input type="number" min="1" max="240" step="1" title="Minutes"><span class="aide">min</span><button type="button" class="petit" title="Commencer cette partie">▶</button>`;
      const [titre, min] = l.querySelectorAll('input');
      titre.value = s.t; min.value = s.m;
      titre.oninput = () => { s.t = titre.value; resume(); envoyerBientot(); };
      min.oninput = () => { s.m = Math.max(1, Math.min(240, Math.round(+min.value || 0))) || 1; resume(); envoyerBientot(); };
      l.querySelector('button').onclick = () => commencer(i);
      lignes.appendChild(l);
    });
    resume();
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
  $('#chap-visible').checked = c.visible !== false;
  $('#chap-visible').onchange = e => { c.visible = e.target.checked; envoyer(); };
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
