/* MESA : ton écran capturé par OBS (21/12). Quand OBS est branché, « Mon écran » ne passe plus par le navigateur :
   OBS capture l'écran (ou le jeu) lui-même, en qualité native, sans compression en plus, sans décalage de couleurs.
   La page du live garde la place de l'écran et y découpe un trou ; la capture est posée juste sous la page dans OBS,
   à la position et à la taille que la régie lit dans son aperçu (même mise en page, en 1920 × 1080). */
'use strict';

(() => {
  const NOMS = { ecran: 'MESA écran (capture)', jeu: 'MESA jeu (capture)' };
  const TYPES = { ecran: 'monitor_capture', jeu: 'game_capture' };
  const R = (t, d) => window.obsRequete(t, d);
  const branche = () => typeof obsBranche === 'function' && obsBranche();
  let ecrans = [];          // [{ nom, val }] les écrans vus par OBS
  let dernier = '', canevas = null, scene = '', items = {};

  async function sceneDuLive() {
    const nom = typeof obsNomSource === 'function' && obsNomSource();
    const l = (await R('GetSceneList')).scenes || [];
    for (const s of l) {
      const it = ((await R('GetSceneItemList', { sceneName: s.sceneName })).sceneItems || []);
      if (nom && it.some(x => x.sourceName === nom)) return s.sceneName;
    }
    return (await R('GetCurrentProgramScene')).currentProgramSceneName;
  }
  // crée (ou retrouve) la capture et la range juste sous la page du live
  async function preparer(type) {
    scene = await sceneDuLive();
    const nom = NOMS[type];
    const existe = ((await R('GetInputList')).inputs || []).some(x => x.inputName === nom);
    let id;
    if (!existe) id = (await R('CreateInput', { sceneName: scene, inputName: nom, inputKind: TYPES[type],
      inputSettings: type === 'jeu' ? { capture_mode: 'any_fullscreen', capture_cursor: false } : { capture_cursor: true } })).sceneItemId;
    else id = await R('GetSceneItemId', { sceneName: scene, sourceName: nom }).then(r => r.sceneItemId)
      .catch(() => R('CreateSceneItem', { sceneName: scene, sourceName: nom }).then(r => r.sceneItemId));
    items[type] = id;
    const page = typeof obsNomSource === 'function' && obsNomSource();
    if (page) {
      const ip = (await R('GetSceneItemIndex', { sceneName: scene, sceneItemId: await R('GetSceneItemId', { sceneName: scene, sourceName: page }).then(r => r.sceneItemId) })).sceneItemIndex;
      const ic = (await R('GetSceneItemIndex', { sceneName: scene, sceneItemId: id })).sceneItemIndex;
      if (ic > ip) await R('SetSceneItemIndex', { sceneName: scene, sceneItemId: id, sceneItemIndex: ip });
    }
    if (type === 'ecran') {
      try {
        const p = await R('GetInputPropertiesListPropertyItems', { inputName: nom, propertyName: 'monitor_id' });
        ecrans = (p.propertyItems || []).filter(x => x.itemEnabled !== false).map(x => ({ nom: x.itemName, val: x.itemValue }));
      } catch (e) { ecrans = []; }
    }
    dernier = '';
    return id;
  }
  async function allumer(type) {
    for (const t of Object.keys(NOMS)) {
      if (t === type) continue;
      if (items[t] != null) await R('SetSceneItemEnabled', { sceneName: scene, sceneItemId: items[t], sceneItemEnabled: false }).catch(() => {});
    }
    await preparer(type);
  }
  async function eteindreTout() {
    for (const t of Object.keys(NOMS)) if (items[t] != null && scene) await R('SetSceneItemEnabled', { sceneName: scene, sceneItemId: items[t], sceneItemEnabled: false }).catch(() => {});
    dernier = '';
  }

  const srcObs = () => (etat.sources || []).map((s, i) => [s, i]).filter(([s]) => s && s.obs && s.actif && s.ref);

  /* ---------- « Mon écran » : par OBS quand il est branché ---------- */
  const demarrerAvant = demarrerMonEcran;
  demarrerMonEcran = function (i, parNavigateur) {
    if (parNavigateur || !branche()) return demarrerAvant(i);
    const src = etat.sources[i];
    Object.assign(src, { ui: 'monecran', type: 'ecran', nom: 'Mon écran', ref: idEcran(session, i + 1), actif: true, obs: true, obsCible: src.obsCible || 'ecran' });
    presents.set(src.ref, { vu: Date.now() });
    remplirCorps(i); envoyer(); majSlots();
    allumer(src.obsCible === 'jeu' ? 'jeu' : 'ecran').then(() => remplirCorps(i))
      .catch(e => { toast('OBS n\'a pas pu capturer ton écran : ' + e.message + '. On passe par le navigateur.'); delete src.obs; demarrerAvant(i); });
  };
  const viderAvant = viderSource;
  viderSource = function (i) {
    const src = etat.sources[i];
    if (src && src.obs) { delete src.obs; delete src.obsCible; if (!srcObs().length) eteindreTout(); }
    return viderAvant(i);
  };
  const remplirAvant = remplirCorps;
  remplirCorps = function (i) {
    const src = etat.sources[i];
    if (!src || src.ui !== 'monecran' || !src.obs) return remplirAvant(i);
    const el = slotsEl[i]; if (!el) return;
    const corps = el.querySelector('.corps');
    corps.innerHTML = '';
    el.querySelector('.src-ic').innerHTML = ICONE_SRC[src.ui] || '';
    const choix = [...ecrans.map(e => [e.val, e.nom]), ['jeu', 'Jeu en plein écran']];
    const sel = document.createElement('select');
    sel.className = 'ecran-obs';
    sel.innerHTML = choix.map(([v, n]) => `<option value="${esc(String(v))}">${esc(n)}</option>`).join('');
    sel.value = src.obsCible === 'jeu' ? 'jeu' : (src.obsEcran != null ? String(src.obsEcran) : (choix[0] ? String(choix[0][0]) : 'jeu'));
    sel.onchange = async () => {
      try {
        if (sel.value === 'jeu') { src.obsCible = 'jeu'; await allumer('jeu'); }
        else { src.obsCible = 'ecran'; src.obsEcran = sel.value; await allumer('ecran'); await R('SetInputSettings', { inputName: NOMS.ecran, inputSettings: { monitor_id: sel.value } }); }
      } catch (e) { toast('OBS : ' + e.message); }
    };
    const p = document.createElement('p');
    p.className = 'src-partage-ok';
    p.innerHTML = '<span class="voyant ok"></span>Capturé par OBS, qualité native';
    const arreter = document.createElement('button');
    arreter.type = 'button'; arreter.className = 'petit'; arreter.textContent = 'Arrêter';
    arreter.onclick = () => { viderSource(i); envoyer(); majSlots(); };
    const nav = document.createElement('button');
    nav.type = 'button'; nav.className = 'petit'; nav.textContent = 'Passer par le navigateur';
    nav.onclick = () => { delete src.obs; if (!srcObs().length) eteindreTout(); demarrerAvant(i); };
    corps.append(p, sel, arreter, nav);
    if (typeof majSonSource === 'function') majSonSource(i);
  };

  /* ---------- Position et taille : on lit l'aperçu de la régie, même mise en page que la page dans OBS ---------- */
  function lireTuile(ref) {
    const f = document.getElementById('apercu');
    let d; try { d = f && f.contentDocument; } catch (e) { return null; }
    if (!d || /format=vertical/.test(f.src)) return null;
    const el = d.querySelector(`#ecran .tuile[data-id="${CSS.escape(ref)}"]`), stage = d.getElementById('stage');
    if (!el || !stage) return null;
    let o = 1;
    for (let e = el; e && e !== stage; e = e.parentElement) o *= parseFloat(d.defaultView.getComputedStyle(e).opacity || '1');
    const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(), k = s.width / 1920 || 1;
    return { vu: o > 0.5, x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  }
  let occupe = false;
  setInterval(async () => {
    if (occupe || !branche()) return;
    const l = srcObs();
    if (!l.length) return;
    const [src] = l[0];
    presents.set(src.ref, { vu: Date.now() });
    const type = src.obsCible === 'jeu' ? 'jeu' : 'ecran';
    const t = lireTuile(src.ref);
    if (!t) return;
    const cle = JSON.stringify([type, t.vu, Math.round(t.x), Math.round(t.y), Math.round(t.w), Math.round(t.h)]);
    if (cle === dernier) return;
    occupe = true;
    try {
      if (items[type] == null) await allumer(type);
      if (!canevas) { const v = await R('GetVideoSettings'); canevas = { kx: v.baseWidth / 1920, ky: v.baseHeight / 1080 }; }
      await R('SetSceneItemTransform', { sceneName: scene, sceneItemId: items[type], sceneItemTransform: {
        positionX: t.x * canevas.kx, positionY: t.y * canevas.ky, alignment: 5,
        boundsType: 'OBS_BOUNDS_SCALE_INNER', boundsAlignment: 0, boundsWidth: Math.max(2, t.w * canevas.kx), boundsHeight: Math.max(2, t.h * canevas.ky) } });
      await R('SetSceneItemEnabled', { sceneName: scene, sceneItemId: items[type], sceneItemEnabled: t.vu });
      dernier = cle;
    } catch (e) { items = {}; canevas = null; }
    finally { occupe = false; }
  }, 250);
})();
