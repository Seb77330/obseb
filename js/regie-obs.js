/* MESA : « Connecter OBS », pour ceux qui gardent OBS. Plus aucun copier-coller.
   OBS (version 28 ou plus) contient un petit serveur « WebSocket » (Outils → Paramètres du serveur WebSocket).
   La régie lui parle directement, sur ton ordinateur (ws://127.0.0.1:4455) : rien ne passe par internet.
   Un clic : MESA met le lien du live dans la source navigateur d'OBS (ou la crée), y range la clé YouTube si OBS n'en a pas,
   fait le check-up « OBS prêt ? » (image vraiment visible, son, clé, taille), puis « Démarrer le direct » / « Arrêter »
   lancent et coupent aussi le streaming d'OBS.
   Le mot de passe d'OBS reste dans ce navigateur. Protocole : obs-websocket 5 (op 0 Hello, 1 Identify, 2 Identified,
   5 évènement, 6/7 requête et réponse). */
'use strict';

(() => {
  const CLE = 'studioSeb:obs';
  const NOM_SOURCE = 'MESA';
  let reglage = {};
  try { reglage = JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { /* rien */ }
  reglage = Object.assign({ port: 4455, mdp: '', pilote: true, vu: false }, reglage);
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(reglage)); } catch (e) { /* rien */ } };

  let ws = null, pret = false, n = 0, phase = 'deconnecte', detail = '', enStream = false, source = null, verif = null;
  const attente = new Map();

  /* ---------- Le protocole ---------- */
  async function sha256b64(t) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return btoa(String.fromCharCode(...new Uint8Array(h)));
  }
  /* Chrome demande la permission avant qu'un site parle à un programme de l'ordinateur (« loopback-network »).
     La demande part du clic sur « Connecter OBS » ; si elle a été refusée, on dit où la rendre. */
  async function permissionLocale() {
    try { return (await navigator.permissions.query({ name: 'loopback-network' })).state; } catch (e) { return 'inconnu'; }   // Chrome sans cette permission : pas de demande
  }
  const REFUS_CHROME = 'Chrome bloque l\'accès à OBS : clique sur l\'icône à gauche de l\'adresse du site, puis autorise « Applications et services de cet appareil » (ou « Réseau local »), et réessaie.';
  const PAS_DE_REPONSE = 'OBS ne répond pas : est-il ouvert, avec le serveur WebSocket activé ?';
  function connecterWs() {
    return new Promise((ok, ko) => {
      try { if (ws) ws.close(); } catch (e) { /* rien */ }
      pret = false;
      let s, fini = false;
      const fin = (f, x) => { if (!fini) { fini = true; clearTimeout(minuteur); f(x); } };
      const minuteur = setTimeout(() => { fin(ko, new Error(PAS_DE_REPONSE)); try { s.close(); } catch (e) { /* rien */ } }, 6000);
      try { s = new WebSocket(`ws://127.0.0.1:${+reglage.port || 4455}`); } catch (e) { return fin(ko, new Error('Le navigateur refuse de parler à OBS')); }
      ws = s;
      s.onerror = () => fin(ko, new Error(PAS_DE_REPONSE));
      s.onclose = e => {
        if (e.code === 4009) fin(ko, Object.assign(new Error('Mot de passe OBS incorrect'), { mdp: true }));
        else fin(ko, new Error(PAS_DE_REPONSE));
        for (const a of attente.values()) a.ko(new Error('OBS s\'est déconnecté'));
        attente.clear();
        if (ws === s) { ws = null; const etaitPret = pret; pret = false; enStream = false; if (etaitPret) poser('perdu'); }
      };
      s.onmessage = async ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.op === 0) {
          const d = { rpcVersion: 1, eventSubscriptions: 64 };   // 64 = sorties (début et fin du streaming)
          const a = m.d && m.d.authentication;
          if (a) {
            if (!reglage.mdp) { fin(ko, Object.assign(new Error('OBS demande son mot de passe (une seule fois)'), { mdp: true })); try { s.close(); } catch (e) { /* rien */ } return; }
            d.authentication = await sha256b64(await sha256b64(reglage.mdp + a.salt) + a.challenge);
          }
          s.send(JSON.stringify({ op: 1, d }));
        } else if (m.op === 2) { pret = true; fin(ok); }
        else if (m.op === 7) {
          const a = attente.get(m.d.requestId); if (!a) return;
          attente.delete(m.d.requestId);
          if (m.d.requestStatus && m.d.requestStatus.result) a.ok(m.d.responseData || {});
          else a.ko(new Error((m.d.requestStatus && m.d.requestStatus.comment) || 'OBS a refusé'));
        } else if (m.op === 5 && m.d && m.d.eventType === 'StreamStateChanged') {
          enStream = !!(m.d.eventData && m.d.eventData.outputActive); dessiner();
          if (typeof majDirect === 'function') majDirect();
        }
      };
    });
  }
  function requete(type, data) {
    if (!ws || !pret) return Promise.reject(new Error('OBS n\'est pas connecté'));
    const id = 'm' + (++n);
    return new Promise((ok, ko) => {
      attente.set(id, { ok, ko });
      ws.send(JSON.stringify({ op: 6, d: { requestType: type, requestId: id, requestData: data || {} } }));
      setTimeout(() => { if (attente.has(id)) { attente.delete(id); ko(new Error('OBS ne répond pas')); } }, 8000);
    });
  }

  /* ---------- Trouver ou créer la source, y mettre le lien ---------- */
  // la source navigateur de MESA : celle dont le nom parle de MESA, sinon celle qui affiche déjà une sortie MESA
  async function trouverSource() {
    const l = (await requete('GetInputList', { inputKind: 'browser_source' })).inputs || [];
    const parNom = l.find(x => /mesa/i.test(x.inputName));
    if (parNom) return parNom.inputName;
    for (const x of l) {
      const s = await requete('GetInputSettings', { inputName: x.inputName }).catch(() => null);
      if (s && /sortie\.html/.test((s.inputSettings && s.inputSettings.url) || '')) return x.inputName;
    }
    return null;
  }
  const sceneProgramme = async () => (await requete('GetCurrentProgramScene')).currentProgramSceneName;
  async function mettreLien() {
    let nom = await trouverSource(), cree = false;
    if (nom) {
      // déjà le bon lien : on n'y touche pas (changer le réglage recharge la page dans OBS, donc un saut à l'image)
      const s = await requete('GetInputSettings', { inputName: nom });
      // au premier contact hors direct, on recharge aussi : une page déjà ouverte dans OBS peut garder un ancien live
      const premier = !mettreLien.fait && !(typeof etat !== 'undefined' && etat.direct);
      mettreLien.fait = true;
      if (premier && ((s.inputSettings || {}).url || '') === L.sortie) await requete('PressInputPropertiesButton', { inputName: nom, propertyName: 'refreshnocache' }).catch(() => {});
      if (((s.inputSettings || {}).url || '') !== L.sortie) {
        await requete('SetInputSettings', { inputName: nom, inputSettings: { url: L.sortie }, overlay: true });
        // seul le « #… » change d'un live à l'autre : on force OBS à recharger la page, sinon l'ancien live reste à l'image
        await requete('PressInputPropertiesButton', { inputName: nom, propertyName: 'refreshnocache' }).catch(() => {});
      }
    }
    else {
      await requete('CreateInput', { sceneName: await sceneProgramme(), inputName: NOM_SOURCE, inputKind: 'browser_source',
        inputSettings: { url: L.sortie, width: 1920, height: 1080, reroute_audio: true, shutdown: false, restart_when_active: false } });
      nom = NOM_SOURCE; cree = true;
    }
    source = nom;
    return { nom, cree };
  }
  // la clé YouTube : seulement si OBS n'en a pas encore (on n'écrase jamais une clé que tu as mise toi-même)
  function cleYoutubeMesa() {
    const p = typeof PLATEFORMES_LIVE !== 'undefined' && PLATEFORMES_LIVE.find(x => x.id === 'youtube');
    const c = p && compte(p);
    if (!c || !c.actif) return '';
    return c.cleH || (c.format !== 'vertical' ? c.cle : '') || '';
  }
  async function mettreCle(forcer) {
    const k = cleYoutubeMesa();
    const s = await requete('GetStreamServiceSettings');
    const actuelle = ((s.streamServiceSettings || {}).key || '').trim();
    // YouTube connecté à MESA (« Connecter YouTube ») : sa clé fait foi, elle remplace l'ancienne
    const p = PLATEFORMES_LIVE.find(x => x.id === 'youtube'), auto = !!(p && compte(p).auto);
    if (actuelle === k && k) return 'deja';
    // une clé collée à la main dans MESA remplace celle d'OBS (sinon on ne touche pas à une clé déjà là)
    if ((actuelle && !auto && !forcer) || !k) return actuelle ? 'deja' : 'aucune';
    await requete('SetStreamServiceSettings', { streamServiceType: 'rtmp_common',
      streamServiceSettings: Object.assign({}, s.streamServiceSettings || {}, { service: 'YouTube - RTMPS', server: 'rtmps://a.rtmps.youtube.com:443/live2', key: k }) });
    return 'envoyee';
  }

  /* ---------- Le check-up « OBS prêt ? » ----------
     Chaque point : ok (vert), att (orange, ça peut marcher), ko (rouge, à corriger). Un bouton « Corriger » quand MESA peut le faire seul. */
  async function imageVisible(nom) {
    // une petite capture de la source, prise par OBS lui-même : si elle n'est pas toute noire ou toute unie, l'image arrive
    const r = await requete('GetSourceScreenshot', { sourceName: nom, imageFormat: 'png', imageWidth: 160, imageHeight: 90 });
    const img = new Image(); img.src = r.imageData;
    await img.decode();
    const c = document.createElement('canvas'); c.width = 160; c.height = 90;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 160, 90);
    const d = x.getImageData(0, 0, 160, 90).data;
    let min = 255, max = 0, somme = 0;
    for (let i = 0; i < d.length; i += 16) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; min = Math.min(min, v); max = Math.max(max, v); somme += v; }
    return { contraste: max - min, moyenne: somme / (d.length / 16), apercu: r.imageData };
  }
  async function checkup() {
    const pts = [];
    const ajoute = (id, nom, niveau, texte, corriger) => pts.push({ id, nom, niveau, texte, corriger });
    ajoute('obs', 'OBS joint', 'ok', 'MESA parle à OBS sur ton ordinateur');
    let nom = source;
    try { if (!nom) nom = await trouverSource(); } catch (e) { /* rien */ }
    if (!nom) { ajoute('source', 'Source MESA', 'ko', 'Aucune source MESA dans OBS', 'lien'); return pts; }
    // le lien
    try {
      const s = await requete('GetInputSettings', { inputName: nom });
      const url = (s.inputSettings && s.inputSettings.url) || '';
      if (url === L.sortie) ajoute('lien', 'Lien du live', 'ok', `La source « ${nom} » affiche ce live`);
      else ajoute('lien', 'Lien du live', 'ko', /sortie\.html/.test(url) ? 'La source affiche un AUTRE live MESA' : 'La source n\'a pas le lien du live', 'lien');
      const w = s.inputSettings && s.inputSettings.width, h = s.inputSettings && s.inputSettings.height;
      if (w && h && (w < 1280 || h < 720) && w > h) ajoute('taille', 'Taille de la source', 'att', `${w} × ${h} : mets 1920 × 1080 pour une image nette`, 'taille');
    } catch (e) { ajoute('lien', 'Lien du live', 'ko', e.message); }
    // dans la scène à l'antenne, et visible
    try {
      const scene = await sceneProgramme();
      const items = (await requete('GetSceneItemList', { sceneName: scene })).sceneItems || [];
      const it = items.find(i => i.sourceName === nom);
      if (!it) ajoute('scene', 'Dans la scène', 'ko', `La source n'est pas dans la scène « ${scene} » (celle qui part en direct)`, 'scene');
      else if (!it.sceneItemEnabled) ajoute('scene', 'Dans la scène', 'ko', `La source est cachée (œil barré) dans « ${scene} »`, 'scene');
      else ajoute('scene', 'Dans la scène', 'ok', `Visible dans « ${scene} »`);
    } catch (e) { ajoute('scene', 'Dans la scène', 'att', 'Impossible de lire la scène'); }
    // l'image arrive vraiment
    try {
      const v = await imageVisible(nom);
      if (v.contraste < 6) ajoute('image', 'Image', 'ko', v.moyenne < 8 ? 'Écran noir dans OBS : la page MESA ne s\'affiche pas' : 'Image unie : la page MESA ne s\'affiche pas', 'recharger');
      else ajoute('image', 'Image', 'ok', 'OBS reçoit bien l\'image du live');
      pts.apercu = v.apercu;
    } catch (e) { ajoute('image', 'Image', 'att', 'OBS n\'a pas pu faire de capture (OBS trop ancien ?)'); }
    // le son de la page passe par OBS et n'est pas coupé
    try {
      const m = await requete('GetInputMute', { inputName: nom });
      ajoute('son', 'Son de MESA', m.inputMuted ? 'ko' : 'ok', m.inputMuted ? 'La source MESA est coupée dans le mixeur d\'OBS' : 'Le son du live passe par OBS', m.inputMuted ? 'son' : null);
    } catch (e) { /* rien */ }
    // taille de sortie
    try {
      const vs = await requete('GetVideoSettings');
      const ow = vs.outputWidth, oh = vs.outputHeight, fps = vs.fpsNumerator / (vs.fpsDenominator || 1);
      if (oh >= 1080 || ow >= 1080) ajoute('video', 'Qualité', 'ok', `${ow} × ${oh}, ${Math.round(fps)} i/s`);
      else ajoute('video', 'Qualité', 'att', `${ow} × ${oh} : OBS envoie moins que du 1080p (Paramètres → Vidéo)`);
    } catch (e) { /* rien */ }
    // la clé
    try {
      const s = await requete('GetStreamServiceSettings');
      const k = ((s.streamServiceSettings || {}).key || '').trim();
      const k2 = cleYoutubeMesa();
      // les 4 derniers caractères seulement, pour comparer avec la clé du live dans YouTube Studio ; on peut la remplacer ici
      if (k) ajoute('cle', 'Clé de stream', 'ok', 'OBS a une clé' + (/youtube/i.test(JSON.stringify(s.streamServiceSettings || {})) ? ' YouTube' : '') + ' qui finit par « ' + String(k).trim().slice(-4) + ' ». Elle doit être celle de ton live dans YouTube Studio ; sinon colle la bonne ici.', 'saisir');
      else ajoute('cle', 'Clé de stream', 'ko', k2 ? 'OBS n\'a pas de clé : MESA peut y mettre celle de ta carte YouTube' : 'OBS n\'a pas de clé YouTube : colle-la ici, MESA la met dans OBS', k2 ? 'cle' : 'saisir');
    } catch (e) { /* rien */ }
    // la machine suit
    try {
      const st = await requete('GetStats');
      const perdues = st.renderTotalFrames ? st.renderSkippedFrames / st.renderTotalFrames : 0;
      if (st.cpuUsage > 85 || perdues > 0.02) ajoute('pc', 'Ordinateur', 'att', `OBS peine (processeur ${Math.round(st.cpuUsage)} %, images sautées ${Math.round(perdues * 100)} %)`);
      else ajoute('pc', 'Ordinateur', 'ok', `OBS est à l'aise (processeur ${Math.round(st.cpuUsage)} %)`);
    } catch (e) { /* rien */ }
    try { enStream = !!(await requete('GetStreamStatus')).outputActive; } catch (e) { /* rien */ }
    return pts;
  }
  async function corriger(quoi) {
    const nom = source || NOM_SOURCE;
    if (quoi === 'lien') await mettreLien();
    if (quoi === 'taille') await requete('SetInputSettings', { inputName: nom, inputSettings: { width: 1920, height: 1080 }, overlay: true });
    if (quoi === 'recharger') { await requete('PressInputPropertiesButton', { inputName: nom, propertyName: 'refreshnocache' }); await new Promise(r => setTimeout(r, 2500)); }
    if (quoi === 'son') await requete('SetInputMute', { inputName: nom, inputMuted: false });
    if (quoi === 'cle') await mettreCle();
    if (quoi === 'saisir') {
      const champ = bloc.querySelector('[data-obs-cle]');
      const k = champ && champ.value.trim();
      if (!k) throw new Error('Colle d\'abord ta clé YouTube');
      // elle est aussi rangée dans la carte YouTube de l'onglet Diffusion (même navigateur, jamais envoyée ailleurs qu'à OBS)
      const p = PLATEFORMES_LIVE.find(x => x.id === 'youtube'), c = compte(p);
      Object.assign(c, { actif: true, cle: k }); if (c.format === 'vertical') c.format = 'horizontal';
      sauverComptes(); if (typeof dessinerComptes === 'function') dessinerComptes();
      await mettreCle(true); toast('Clé YouTube mise dans OBS');
    }
    if (quoi === 'scene') {
      const scene = await sceneProgramme();
      const items = (await requete('GetSceneItemList', { sceneName: scene })).sceneItems || [];
      const it = items.find(i => i.sourceName === nom);
      if (it) await requete('SetSceneItemEnabled', { sceneName: scene, sceneItemId: it.sceneItemId, sceneItemEnabled: true });
      else await requete('CreateSceneItem', { sceneName: scene, sourceName: nom, sceneItemEnabled: true });
    }
  }

  /* ---------- Les gestes ---------- */
  async function connecter() {
    poser('connexion');
    try {
      if (await permissionLocale() === 'denied') throw new Error(REFUS_CHROME);
      try { await connecterWs(); }
      catch (e) { if (!e.mdp && await permissionLocale() === 'denied') throw new Error(REFUS_CHROME); throw e; }
      await mettreLien();
      let cle = 'aucune';
      try { cle = await mettreCle(); } catch (e) { /* OBS ancien : le lien suffit */ }
      if (!reglage.vu) { reglage.vu = true; sauver(); }
      if (cle === 'envoyee') toast('OBS connecté : lien du live et clé YouTube mis dans OBS');
      else toast('OBS connecté : le lien du live est dans OBS');
      await verifier();
    } catch (e) {
      poser(e.mdp ? 'mdp' : 'erreur', e.message);
    }
  }
  async function verifier() {
    poser('verif');
    try { verif = await checkup(); poser('connecte'); }
    catch (e) { verif = null; poser(pret ? 'connecte' : 'erreur', e.message); }
    if (typeof dessinerPop === 'function' && !$('#direct-pop').hidden && !etat.direct) dessinerPop();
  }
  const niveauGlobal = () => !verif ? null : verif.some(p => p.niveau === 'ko') ? 'ko' : verif.some(p => p.niveau === 'att') ? 'att' : 'ok';

  /* « Démarrer le direct » / « Arrêter » de la régie pilotent aussi OBS (si l'option est cochée) */
  const cleObs = async () => (((await requete('GetStreamServiceSettings')).streamServiceSettings || {}).key || '').trim();
  window.obsDemarrer = async () => {
    if (!pret || !reglage.pilote) return;
    // YouTube connecté à MESA : OBS doit envoyer sur la clé du live créé par MESA, jamais sur une autre (ex. un live programmé)
    const p = PLATEFORMES_LIVE.find(x => x.id === 'youtube'), k = cleYoutubeMesa(), auto = !!(p && compte(p).auto && k);
    if (enStream) {
      if (!auto || (await cleObs()) === k) return;
      // OBS diffuse déjà, mais vers une autre clé : on l'arrête, puis on repart sur la bonne (OBS refuse de changer la clé en plein streaming)
      await requete('StopStream').catch(() => {});
      for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 250)); if (!(await requete('GetStreamStatus')).outputActive) break; }
      enStream = false;
    }
    // la clé du live YouTube créé par MESA doit être dans OBS AVANT le démarrage (sinon OBS part avec l'ancienne)
    try { await mettreCle(); }
    catch (e) { if (auto) throw new Error('OBS n\'a pas pris la clé de ton live YouTube (' + e.message + '). Rien n\'est parti.'); }
    if (auto && (await cleObs()) !== k) throw new Error('OBS n\'a pas pris la clé de ton live YouTube. Rien n\'est parti : réessaie.');
    try { await requete('StartStream'); }
    catch (e) { throw new Error('OBS n\'a pas démarré : ' + (/key|cl[ée]/i.test(e.message) ? 'il manque la clé de stream (menu OBS de MESA)' : e.message)); }
    // OBS confirme en général en moins d'une seconde ; sinon on le dit, sans bloquer
    setTimeout(() => { if (pret && !enStream) requete('GetStreamStatus').then(r => { enStream = !!r.outputActive; if (!enStream) toast('OBS ne confirme pas le streaming : regarde OBS'); dessiner(); }).catch(() => {}); }, 4000);
  };
  window.obsArreter = async () => {
    if (!pret || !reglage.pilote || !enStream) return;
    try { await requete('StopStream'); } catch (e) { toast('OBS : ' + e.message); }
  };
  window.obsBranche = () => pret;
  /* Pastille « OBS » dans la barre du haut, à côté de la roue : vert = branché, orange = il manque le mot de passe,
     gris = pas branché. Un clic ouvre Paramètres › OBS. Taille fixe : rien ne bouge. */
  setInterval(() => {
    const roue = document.querySelector('.btn-param');
    if (!roue) return;
    let b = document.getElementById('obs-pastille');
    if (!b) {
      b = document.createElement('button');
      b.id = 'obs-pastille'; b.type = 'button'; b.setAttribute('data-obs-pop', 'go');
      b.innerHTML = '<i></i>OBS';
      roue.after(b);
    }
    const e = pret ? 'ok' : phase === 'mdp' || mauvaisMdp ? 'mdp' : 'non';
    if (b.dataset.e !== e) {
      b.dataset.e = e;
      b.title = e === 'ok' ? 'OBS est branché' : e === 'mdp' ? 'OBS attend son mot de passe : clique ici' : 'OBS n\'est pas branché : clique ici';
    }
  }, 1000);
  window.obsRequete = (type, data) => requete(type, data);
  window.obsNomSource = () => source;
  // renvoie une promesse : « Démarrer le direct » attend que la clé soit dans OBS avant de lancer le streaming
  window.obsMettreCle = () => pret ? mettreCle().then(r => { if (r === 'envoyee') toast('Clé YouTube mise dans OBS'); verifier(); return r; }).catch(e => { toast('OBS : ' + e.message); }) : Promise.resolve();
  window.modeObs = () => pret && reglage.pilote;
  /* Une ligne dans le menu « Démarrer le direct » */
  window.ligneObs = () => {
    if (!pret) return reglage.vu ? '<p class="aide obs-pop">OBS : pas connecté. <button type="button" class="petit" data-obs-pop="go">Connecter OBS</button></p>' : '';
    const g = niveauGlobal();
    const txt = g === 'ok' ? 'OBS prêt' : g === 'ko' ? 'OBS : un point à corriger' : g === 'att' ? 'OBS prêt, avec une remarque' : 'OBS connecté';
    return `<p class="aide obs-pop ${g || ''}"><b>${txt}</b>${reglage.pilote ? ' · le streaming d\'OBS partira avec ce bouton' : ''}${enStream ? ' · OBS envoie déjà' : ''}
      <button type="button" class="petit" data-obs-pop="verif">${g === 'ko' ? 'Voir' : 'Vérifier'}</button></p>
      <p class="aide obs-pop-yt">Sur YouTube, si ton live programmé n'a pas le démarrage automatique, clique ensuite « Passer au direct » dans YouTube Studio.</p>`;
  };

  /* ---------- Dans le menu « OBS » ---------- */
  const menu = $('#menu-liens');
  const bloc = document.createElement('div');
  bloc.className = 'obs-co';
  menu.insertBefore(bloc, menu.firstChild);
  function poser(e, d = '') { phase = e; detail = d; dessiner(); }
  const ICONE = { ok: '✓', att: '!', ko: '✕' };
  let voirDetail = false;
  /* Un voyant sur le bouton « OBS » de la barre du haut : vert = connecté et prêt, orange = à vérifier, rouge = problème */
  function voyant(g) {
    const b = $('#btn-liens'); if (!b) return;
    b.classList.remove('obs-v-ok', 'obs-v-att', 'obs-v-ko');
    if (pret) b.classList.add('obs-v-' + (g || 'ok'));
    else if (phase === 'perdu' || (reglage.vu && phase === 'erreur')) b.classList.add('obs-v-ko');
    b.title = pret ? (g === 'ko' ? 'OBS connecté, un point à corriger' : 'Connecté à OBS') : 'OBS : pas connecté';
  }
  const ligneCk = p => `<li class="${p.niveau}"><i>${ICONE[p.niveau]}</i><span><b>${esc(p.nom)}</b> ${esc(p.texte)}</span>${p.corriger === 'saisir' ? `<div class="obs-cle"><input type="password" data-obs-cle placeholder="Clé de stream YouTube" autocomplete="off"><button type="button" class="petit" data-obs-corriger="saisir">Mettre dans OBS</button><a href="https://www.youtube.com/live_dashboard" target="_blank" rel="noopener">Où est ma clé ↗</a></div>` : p.corriger && p.niveau !== 'ok' ? `<button type="button" class="petit" data-obs-corriger="${p.corriger}">Corriger</button>` : ''}</li>`;
  function dessiner() {
    const vert = pret && ['connecte', 'verif'].includes(phase);
    const g = niveauGlobal();
    voyant(g);
    // 1. pas connecté : un seul bouton
    if (!vert) {
      const sous = phase === 'connexion' ? 'Un instant…'
        : phase === 'perdu' ? 'OBS s\'est fermé : rouvre-le, puis clique ici'
          : phase === 'erreur' || phase === 'mdp' ? detail : 'Ouvre OBS (il peut rester réduit), puis clique ici';
      bloc.innerHTML = `<button type="button" class="obs-co-btn ${phase === 'erreur' || phase === 'mdp' || phase === 'perdu' ? 'ko' : ''}" data-obs="go" ${phase === 'connexion' ? 'disabled' : ''}>
          <span class="obs-etat"><i class="obs-point"></i>${phase === 'connexion' ? 'Connexion à OBS…' : 'Se connecter avec OBS'}</span><small>${esc(sous)}</small></button>
        ${phase === 'mdp' || phase === 'erreur' ? `<div class="obs-co-reglage">
          <label>Mot de passe OBS<input type="password" data-obs="mdp" value="${esc(reglage.mdp)}" autocomplete="off" placeholder="Colle-le ici, puis Entrée"></label>
          <label class="obs-port">Port<input type="number" data-obs="port" value="${+reglage.port || 4455}" min="1" max="65535"></label>
          <p>Une seule fois : dans OBS, <b>Outils → Paramètres du serveur WebSocket</b>, coche « Activer le serveur WebSocket », clique « Afficher les infos de connexion » et copie le mot de passe. Si Chrome demande l'accès aux applications de cet appareil, clique « Autoriser ».</p>
        </div>` : ''}`;
      return;
    }
    // 2. connecté : le voyant, et seulement ce qui demande une action
    const aFaire = verif ? verif.filter(p => p.niveau !== 'ok') : [];
    const titre = phase === 'verif' ? 'Vérification…' : g === 'ko' ? 'Connecté à OBS · à corriger' : 'Connecté à OBS';
    const sous = phase === 'verif' ? 'MESA regarde si tout est prêt dans OBS'
      : enStream ? 'OBS envoie ton live en ce moment' : g === 'ko' ? 'Un point bloque le direct, corrige-le ci-dessous' : 'Tout est prêt : « Démarrer le direct » lance aussi OBS';
    bloc.innerHTML = `<div class="obs-co-btn ${g || 'ok'}"><span class="obs-etat"><i class="obs-point"></i>${esc(titre)}${enStream ? ' <em class="obs-live">EN DIRECT</em>' : ''}</span><small>${esc(sous)}</small></div>
      ${aFaire.length ? `<ul class="obs-ck">${aFaire.map(ligneCk).join('')}</ul>` : ''}
      <div class="obs-co-actions"><button type="button" class="petit" data-obs="go">Revérifier</button><button type="button" class="petit" data-obs="detail">${voirDetail ? 'Masquer le détail' : 'Voir le détail'}</button></div>
      ${voirDetail && verif ? `<ul class="obs-ck">${verif.filter(p => p.niveau === 'ok').map(ligneCk).join('')}</ul>
        ${verif.apercu ? `<img class="obs-apercu" src="${verif.apercu}" alt="Ce que voit OBS">` : ''}
        <label class="obs-co-pilote"><input type="checkbox" data-obs="pilote" ${reglage.pilote ? 'checked' : ''}> « Démarrer le direct » lance aussi le streaming d'OBS</label>` : ''}`;
  }
  bloc.addEventListener('click', async e => {
    e.stopPropagation();   // le menu reste ouvert
    const c = e.target.closest('[data-obs-corriger]');
    if (c) {
      c.disabled = true; c.textContent = '…';
      try { await corriger(c.dataset.obsCorriger); } catch (er) { toast('OBS : ' + er.message); }
      verifier();
      return;
    }
    if (e.target.closest('[data-obs="detail"]')) { voirDetail = !voirDetail; dessiner(); return; }
    if (e.target.closest('[data-obs="go"]') && !['connexion', 'verif'].includes(phase)) {
      if (pret) { try { await mettreLien(); } catch (er) { toast('OBS : ' + er.message); } verifier(); }
      else connecter();
    }
  });
  bloc.addEventListener('change', e => {
    const k = e.target.dataset.obs;
    if (k === 'mdp') { reglage.mdp = e.target.value.trim(); sauver(); mauvaisMdp = false; connecter(); }
    if (k === 'port') { reglage.port = +e.target.value || 4455; sauver(); }
    if (k === 'pilote') { reglage.pilote = e.target.checked; sauver(); }
  });
  // depuis le menu du direct
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-obs-pop]'); if (!b) return;
    $('#direct-pop').hidden = true; $('#menu-liens').hidden = false;
    if (b.dataset.obsPop === 'go') connecter(); else verifier();
  });
  dessiner();
  // déjà connecté une fois sur cet ordinateur : on se reconnecte tout seul, sans bruit (OBS fermé = rien ne se passe)
  // (Edge répond « prompt » sans jamais rien demander : on tente quand même, sauf refus net)
  // essai discret : déjà branché une fois, ou le navigateur l'autorise déjà (aucune fenêtre de permission sans clic)
  const peutEssayer = st => st === 'granted' || (reglage.vu && st !== 'denied');
  permissionLocale().then(st => { if (peutEssayer(st)) connecterWs().then(mettreLien).then(() => verifier()).catch(e => poser(e && e.mdp ? 'mdp' : 'deconnecte', e && e.mdp ? e.message : '')); });
  // OBS ouvert APRÈS la régie : on réessaie sans bruit toutes les 10 s, et le lien du live en cours est remis dans OBS
  let essai = false, mauvaisMdp = false;
  setInterval(() => {
    if (!['deconnecte', 'perdu'].includes(phase) || essai || mauvaisMdp) return;
    essai = true;
    permissionLocale().then(st => !peutEssayer(st) ? null : connecterWs().then(mettreLien).then(() => verifier()))
      .catch(e => { if (e && e.mdp) { mauvaisMdp = true; poser('mdp', e.message); } else if (phase !== 'perdu') poser('deconnecte'); }).finally(() => { essai = false; });
  }, 10000);
})();
