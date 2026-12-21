/* MESA : le direct YouTube en un clic, sans OBS et sans clé à copier.
   1. « Connecter YouTube » : une fenêtre Google s'ouvre, on accepte, c'est fait (jeton d'une heure, gardé dans cet onglet seulement).
      MESA crée alors UNE fois deux « flux » réutilisables sur la chaîne (« MESA horizontal », « MESA vertical ») et range
      leurs clés tout seul dans la carte YouTube de l'onglet Diffusion.
   2. « Préparer le live » (ou directement « Démarrer le direct ») : MESA crée le live sur YouTube avec le titre, la description,
      la visibilité, et y pose la miniature que l'animateur a préparée lui-même (MESA ne fabrique pas de miniature).
      Horizontal + vertical : deux lives YouTube, chacun relié à son flux ; le vertical part dans le fil Shorts.
      Les lives démarrent et s'arrêtent tout seuls quand la vidéo arrive et s'arrête (enableAutoStart / enableAutoStop).
   La vidéo, elle, part du navigateur vers le relais MESA (js/regie-diffusion.js), qui la recopie vers YouTube.
   Tout passe par l'API officielle « YouTube Live Streaming » ; rien n'est envoyé à un autre serveur que Google. */
'use strict';

(() => {
  const ID_CLIENT = (typeof DIFFUSION_CONFIG !== 'undefined' && DIFFUSION_CONFIG.youtubeClientId) || '';
  if (!ID_CLIENT) return;   // pas d'application Google : on reste sur la clé collée à la main

  const API = 'https://www.googleapis.com/youtube/v3/';
  const PORTEE = 'https://www.googleapis.com/auth/youtube';
  const NOM_FLUX = { horizontal: 'MESA horizontal', vertical: 'MESA vertical' };
  const CLE_JETON = 'mesa:yt:jeton';               // sessionStorage : le jeton ne survit pas à l'onglet
  const CLE_CHAINE = 'studioSeb:yt:chaine';        // localStorage : nom et image de la chaîne (rien de secret)
  const cleLive = () => `studioSeb:yt:live:${session.room}`;   // les lives YouTube créés pour CE live MESA
  const POIDS_MAX = 2e6;                            // YouTube refuse une miniature de plus de 2 Mo
  const pfYoutube = PLATEFORMES_LIVE.find(p => p.id === 'youtube');

  /* Les clés suivent le format : « cle » sert au format seul (ou à l'horizontal quand il y a les deux), « cle2 » au vertical */
  function appliquerCles(c) {
    if (!c.auto || !c.cleH) return;
    c.cle = c.format === 'vertical' ? c.cleV : c.cleH;
    c.cle2 = c.cleV;
  }
  const lireJson = (st, k) => { try { return JSON.parse(st.getItem(k) || 'null'); } catch (e) { return null; } };
  const ecrireJson = (st, k, v) => { try { v == null ? st.removeItem(k) : st.setItem(k, JSON.stringify(v)); } catch (e) { /* rien */ } };
  let jeton = lireJson(sessionStorage, CLE_JETON);
  let chaine = lireJson(localStorage, CLE_CHAINE);
  const jetonValide = () => !!(jeton && jeton.v && jeton.exp > Date.now() + 120000);   // 2 min de marge
  const lives = () => lireJson(localStorage, cleLive()) || {};
  const reglages = () => Object.assign({ titre: session.titre || 'Live', description: '', visibilite: 'public', miniatureVerticale: true }, lives().reglages || {});

  /* ---------- Connexion Google (fenêtre, sans bibliothèque externe) ---------- */
  let attente = null;   // { etat, ok, ko }
  const canal = new BroadcastChannel('mesa-youtube');
  canal.onmessage = e => {
    const m = e.data || {};
    if (m.type !== 'jeton' || !attente || m.etat !== attente.etat) return;
    const a = attente; attente = null;
    if (m.erreur || !m.jeton) return a.ko(new Error(m.erreur === 'access_denied' || m.erreur === 'annule' ? 'Connexion YouTube annulée' : 'Google a refusé la connexion'));
    if (m.portee && !m.portee.split(' ').includes(PORTEE)) return a.ko(new Error('Il faut cocher l\'accès à YouTube dans la fenêtre Google'));
    jeton = { v: m.jeton, exp: Date.now() + m.duree * 1000 };
    ecrireJson(sessionStorage, CLE_JETON, jeton);
    a.ok(jeton);
  };
  /* À appeler directement dans un clic (sinon le navigateur bloque la fenêtre) */
  function ouvrirGoogle() {
    const etat = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const q = new URLSearchParams({
      client_id: ID_CLIENT, redirect_uri: new URL('youtube-retour.html', location.href).href.split('#')[0].split('?')[0],
      response_type: 'token', scope: PORTEE, state: etat, include_granted_scopes: 'true',
    });
    if (chaine && chaine.email) q.set('login_hint', chaine.email);
    const w = 520, h = 640;
    const f = window.open('https://accounts.google.com/o/oauth2/v2/auth?' + q, 'mesa-youtube',
      `popup,width=${w},height=${h},left=${Math.max(0, (screen.width - w) / 2)},top=${Math.max(0, (screen.height - h) / 2)}`);
    if (attente) attente.ko(new Error('Connexion remplacée'));
    return new Promise((ok, ko) => {
      if (!f) return ko(new Error('Ton navigateur a bloqué la fenêtre Google : autorise les fenêtres pour ce site'));
      attente = { etat, ok, ko };
      // fenêtre fermée sans réponse (on ne peut plus lire f.closed une fois chez Google : on attend 10 min au plus)
      setTimeout(() => { if (attente && attente.etat === etat) { attente = null; ko(new Error('Connexion YouTube abandonnée')); } }, 600000);
    });
  }

  /* ---------- Appels à l'API YouTube ---------- */
  async function yt(methode, chemin, corps, opts = {}) {
    if (!jetonValide()) throw Object.assign(new Error('Reconnecte YouTube (la connexion dure une heure)'), { reconnexion: true });
    const r = await fetch((opts.upload ? 'https://www.googleapis.com/upload/youtube/v3/' : API) + chemin, {
      method: methode,
      headers: Object.assign({ Authorization: 'Bearer ' + jeton.v }, corps && !opts.upload ? { 'Content-Type': 'application/json' } : {}, opts.type ? { 'Content-Type': opts.type } : {}),
      body: corps ? (opts.upload ? corps : JSON.stringify(corps)) : undefined,
    });
    if (r.status === 204) return {};
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { jeton = null; ecrireJson(sessionStorage, CLE_JETON, null); throw Object.assign(new Error('Reconnecte YouTube (connexion expirée)'), { reconnexion: true }); }
    if (!r.ok) throw new Error(messageErreur(j, r.status));
    return j;
  }
  function messageErreur(j, status) {
    const e = (j.error && j.error.errors && j.error.errors[0]) || {};
    const raison = e.reason || '';
    if (/liveStreamingNotEnabled/i.test(raison)) return 'Le direct n\'est pas activé sur cette chaîne YouTube (YouTube Studio → Créer → Passer en direct, 24 h d\'attente la première fois)';
    if (/insufficientLivePermissions|forbidden/i.test(raison)) return 'Ce compte Google n\'a pas le droit de faire un direct sur cette chaîne';
    if (/quotaExceeded|rateLimitExceeded/i.test(raison)) return 'YouTube limite les demandes pour aujourd\'hui : réessaie demain ou colle la clé à la main';
    if (/invalidImage|mediaBodyRequired/i.test(raison)) return 'YouTube refuse cette miniature (JPEG ou PNG, 2 Mo maximum)';
    if (/forbidden/i.test(raison) || status === 403 && /thumbnail/i.test(JSON.stringify(j))) return 'YouTube refuse la miniature : la chaîne doit être validée (YouTube Studio → Paramètres → Chaîne → Fonctionnalités)';
    if (/invalidTitle/i.test(raison)) return 'Titre refusé par YouTube (100 caractères maximum, sans < ni >)';
    if (/invalidDescription/i.test(raison)) return 'Description refusée par YouTube (5 000 caractères maximum, sans < ni >)';
    return (j.error && j.error.message) || `YouTube ne répond pas (${status})`;
  }

  /* ---------- Les flux réutilisables (les « clés ») ---------- */
  async function assurerFlux() {
    const l = await yt('GET', 'liveStreams?part=id,snippet,cdn,status&mine=true&maxResults=50');
    const flux = {};
    for (const f of ['horizontal', 'vertical']) {
      let s = (l.items || []).find(x => x.snippet && x.snippet.title === NOM_FLUX[f]);
      if (!s) {
        s = await yt('POST', 'liveStreams?part=snippet,cdn,contentDetails', {
          snippet: { title: NOM_FLUX[f], description: `Flux ${f} du studio MESA (créé tout seul, réutilisé à chaque live).` },
          cdn: { ingestionType: 'rtmp', resolution: 'variable', frameRate: 'variable' },
          contentDetails: { isReusable: true },
        });
      }
      const ing = s.cdn && s.cdn.ingestionInfo;
      if (!ing || !ing.streamName) throw new Error('YouTube n\'a pas donné de clé pour le flux ' + f);
      flux[f] = { id: s.id, adresse: ing.ingestionAddress || 'rtmp://a.rtmp.youtube.com/live2', cle: ing.streamName };
    }
    // la carte YouTube de l'onglet Diffusion se remplit toute seule
    const c = compte(pfYoutube);
    Object.assign(c, { actif: true, auto: true, serveur: flux.horizontal.adresse, cleH: flux.horizontal.cle, cleV: flux.vertical.cle, fluxH: flux.horizontal.id, fluxV: flux.vertical.id });
    appliquerCles(c);
    sauverComptes();
    if (typeof dessinerComptes === 'function') dessinerComptes();
    return flux;
  }

  async function connecter() {
    await ouvrirGoogle();
    const ch = await yt('GET', 'channels?part=snippet&mine=true');
    const it = (ch.items || [])[0];
    if (!it) throw new Error('Aucune chaîne YouTube sur ce compte Google');
    chaine = { id: it.id, nom: it.snippet.title, image: ((it.snippet.thumbnails || {}).default || {}).url || '' };
    ecrireJson(localStorage, CLE_CHAINE, chaine);
    await assurerFlux();
    await chargerProgrammes();
    toast(`YouTube connecté : ${chaine.nom}`);
  }
  /* Les lives déjà programmés dans YouTube Studio : on peut en reprendre un (son lien déjà partagé, son double format,
     sa clé) au lieu d'en créer un nouveau. */
  let programmes = [];
  async function chargerProgrammes() {
    try {
      const x = await yt('GET', 'liveBroadcasts?part=id,snippet,status,contentDetails&broadcastStatus=upcoming&maxResults=10');
      programmes = (x.items || []).filter(b => b.status && !['complete', 'revoked'].includes(b.status.lifeCycleStatus));
    } catch (e) { programmes = []; }
  }
  async function adopter(id) {
    const b = programmes.find(x => x.id === id); if (!b) return;
    const c = compte(pfYoutube), l = lives();
    const sid = b.contentDetails && b.contentDetails.boundStreamId;
    if (sid) {
      const s = ((await yt('GET', 'liveStreams?part=id,cdn&id=' + encodeURIComponent(sid))).items || [])[0];
      const ing = s && s.cdn && s.cdn.ingestionInfo;
      if (ing && ing.streamName) Object.assign(c, { serveur: ing.ingestionAddress || c.serveur, cleH: ing.streamName, fluxH: sid });
    } else if (!c.fluxH) await assurerFlux();
    c.format = 'horizontal'; c.actif = true; appliquerCles(c); sauverComptes();
    if (typeof dessinerComptes === 'function') dessinerComptes();
    l.horizontal = b.id; delete l.vertical;
    l.adopte = { id: b.id, debut: b.snippet.scheduledStartTime, lie: !!sid };
    l.reglages = Object.assign(reglages(), { titre: b.snippet.title, description: b.snippet.description || '', visibilite: b.status.privacyStatus });
    ecrireJson(localStorage, cleLive(), l);
    try { await demarrageAuto(b.id); } catch (e) { toast(e.message); }
    // le titre à l'écran suit celui de YouTube : plus de « Mon live » à l'image d'un live qui s'appelle autrement
    if (b.snippet.title && typeof renommerLive === 'function') renommerLive(b.snippet.title);
    if (typeof obsMettreCle === 'function') await obsMettreCle();
    toast('Ton live programmé est repris : sa clé est prête, il démarrera tout seul');
  }
  function deconnecter() {
    if (jeton) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(jeton.v), { method: 'POST' }).catch(() => {});
    jeton = null; chaine = null;
    ecrireJson(sessionStorage, CLE_JETON, null); ecrireJson(localStorage, CLE_CHAINE, null);
    const c = compte(pfYoutube);
    if (c.auto) { Object.assign(c, { auto: false, cle: '', cle2: '', cleH: '', cleV: '', fluxH: '', fluxV: '', actif: false }); sauverComptes(); if (typeof dessinerComptes === 'function') dessinerComptes(); }
    dessiner();
  }

  /* ---------- La miniature : celle que l'animateur a préparée ---------- */
  // celle déjà posée sur la carte du live (accueil → Programmer) sert d'office ; on peut aussi en choisir une ici
  const cleMini = f => `mini:${session.room}:${f}`;
  async function miniature(f) {
    try { return await fichiers.lire(cleMini(f)); } catch (e) { return null; }
  }
  /* Une image trop lourde ou d'un format refusé est remise en JPEG, sans la recadrer (tes proportions restent les tiennes) */
  async function conformer(fichier) {
    if (/^image\/(jpeg|png)$/.test(fichier.type) && fichier.size <= POIDS_MAX) return fichier;
    const bmp = await createImageBitmap(fichier);
    let k = Math.min(1, 2560 / Math.max(bmp.width, bmp.height));
    for (let essai = 0; essai < 4; essai++, k *= 0.8) {
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
      for (const q of [0.92, 0.85, 0.75]) {
        const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
        if (b && b.size <= POIDS_MAX) return b;
      }
    }
    throw new Error('Image trop lourde, même compressée');
  }
  async function choisirMiniature(f, fichier) {
    if (!fichier) return;
    if (!/^image\//.test(fichier.type)) return toast('Ce fichier n\'est pas une image');
    let b;
    try { b = await conformer(fichier); } catch (e) { return toast(e.message || 'Impossible de lire cette image'); }
    try { await fichiers.mettre(cleMini(f), b); } catch (e) { return toast('Ce navigateur refuse de garder l\'image'); }
    toast(f === 'v' ? 'Miniature du live vertical prête' : 'Miniature prête');
    // live déjà préparé : la nouvelle miniature part tout de suite sur YouTube
    const l = lives(), id = f === 'v' ? l.vertical : l.horizontal;
    if (id && jetonValide()) { try { await poserMiniature(id, b); toast('Miniature mise à jour sur YouTube'); } catch (e) { toast(e.message); } }
    dessiner();
  }
  const poserMiniature = (videoId, blob) => yt('POST', 'thumbnails/set?videoId=' + encodeURIComponent(videoId), blob, { upload: true, type: blob.type || 'image/jpeg' });

  /* ---------- Créer (ou mettre à jour) les lives YouTube de ce live MESA ---------- */
  const propre = (t, max) => String(t || '').replace(/[<>]/g, '').trim().slice(0, max);
  /* Démarrage et arrêt automatiques : sans eux, YouTube reçoit l'image mais attend un clic sur « Passer au direct » */
  async function demarrageAuto(id) {
    const x = await yt('GET', 'liveBroadcasts?part=id,contentDetails&id=' + encodeURIComponent(id));
    const cd = x.items && x.items[0] && x.items[0].contentDetails;
    if (!cd || (cd.enableAutoStart && cd.enableAutoStop)) return;
    const garder = ['monitorStream', 'enableDvr', 'enableEmbed', 'recordFromStart', 'enableClosedCaptions', 'closedCaptionsType', 'enableLowLatency', 'latencyPreference', 'projection'];
    const contentDetails = { enableAutoStart: true, enableAutoStop: true };
    for (const k of garder) if (cd[k] !== undefined) contentDetails[k] = cd[k];
    if (contentDetails.monitorStream) contentDetails.monitorStream = { enableMonitorStream: !!cd.monitorStream.enableMonitorStream, broadcastStreamDelayMs: cd.monitorStream.broadcastStreamDelayMs || 0 };
    await yt('PUT', 'liveBroadcasts?part=id,contentDetails', { id, contentDetails });
  }
  async function preparer() {
    const c = compte(pfYoutube);
    if (!c.auto || !c.fluxH) await assurerFlux();
    const r = reglages(), l = lives();
    const obs = typeof modeObs === 'function' && modeObs();   // OBS n'envoie qu'une image : le live horizontal
    const formats = obs || l.adopte ? ['horizontal'] : c.format === 'deux' ? ['horizontal', 'vertical'] : [c.format === 'vertical' ? 'vertical' : 'horizontal'];
    const debut = session.debut && session.debut > Date.now() ? session.debut : Date.now() + 60000;
    const liens = {};
    for (const f of formats) {
      const adopte = l.adopte && l.adopte.id === l[f];
      const snippet = { title: propre(r.titre, 100) || 'Live', description: propre(r.description, 5000), scheduledStartTime: adopte && l.adopte.debut ? l.adopte.debut : new Date(debut).toISOString() };
      const status = { privacyStatus: r.visibilite, selfDeclaredMadeForKids: false };
      let id = l[f], encore = false;
      if (id) {
        // déjà créé pour ce live : on le garde tant qu'il n'est pas terminé (titre, description, visibilité mis à jour)
        const x = await yt('GET', 'liveBroadcasts?part=id,status&id=' + encodeURIComponent(id)).catch(() => ({}));
        const st = x.items && x.items[0] && x.items[0].status.lifeCycleStatus;
        encore = !!st && !['complete', 'revoked'].includes(st);
        if (encore) {
          await yt('PUT', 'liveBroadcasts?part=id,snippet,status', { id, snippet, status });
          await demarrageAuto(id);   // un live repris de YouTube Studio peut avoir le démarrage automatique coupé
        }
      }
      if (!encore) {
        const b = await yt('POST', 'liveBroadcasts?part=id,snippet,status,contentDetails', {
          snippet, status,
          contentDetails: { enableAutoStart: true, enableAutoStop: true, enableDvr: true, recordFromStart: true, latencyPreference: 'low', enableEmbed: true },
        });
        id = b.id;
      }
      if (!encore) delete l.adopte;
      // un live repris garde sa clé (et son double format réglé dans YouTube Studio) : on ne le relie à rien d'autre
      if (!(encore && l.adopte && l.adopte.lie && l.adopte.id === id)) await yt('POST', `liveBroadcasts/bind?part=id&id=${encodeURIComponent(id)}&streamId=${encodeURIComponent(f === 'vertical' ? c.fluxV : c.fluxH)}`);
      l[f] = id; liens[f] = 'https://youtu.be/' + id;
      // la miniature : la verticale pour le live vertical si elle existe, sinon l'horizontale
      const mini = f === 'vertical' ? (await miniature('v')) || (await miniature('h')) : await miniature('h');
      if (mini) { try { await poserMiniature(id, mini); } catch (e) { toast(e.message); } }
    }
    for (const f of ['horizontal', 'vertical']) if (!formats.includes(f)) delete l[f];
    l.t = Date.now(); l.reglages = r;
    ecrireJson(localStorage, cleLive(), l);
    appliquerCles(c);
    sauverComptes();
    if (typeof obsMettreCle === 'function') await obsMettreCle();
    dessiner();
    return liens;
  }
  /* Juste avant « Démarrer le direct » : si YouTube est connecté et coché, le live est créé ou mis à jour tout seul.
     Sans connexion valide, on part quand même si le live a été préparé (YouTube le démarre dès que la vidéo arrive). */
  window.youtubeAvantDirect = async ids => {
    const c = compte(pfYoutube);
    const obs = typeof modeObs === 'function' && modeObs();
    if (!c.auto || !(ids.includes('youtube') || (obs && c.actif))) return;
    const l = lives();
    if (!jetonValide()) {
      // préparé il y a moins d'une heure : le live est encore bon. Plus vieux : il peut être terminé, ou avoir le démarrage
      // automatique coupé (YouTube attendrait un clic) : on demande de reconnecter, au lieu de partir sur un mauvais live
      if ((l.horizontal || l.vertical) && l.t && Date.now() - l.t < 3600e3) return;
      throw new Error('La connexion YouTube a expiré : clique sur « Reconnecter YouTube » (1 clic), puis démarre. Sinon YouTube garderait un ancien live, avec son ancien titre.');
    }
    await preparer();
  };
  /* « Arrêter le direct » : on termine aussi le live sur YouTube (sinon il reste « en direct » tant qu'OBS envoie,
     ou de longues minutes quand le démarrage automatique était coupé) */
  window.youtubeApresDirect = () => {
    const c = compte(pfYoutube), l = lives(), ids = [l.horizontal, l.vertical].filter(Boolean);
    if (!c.auto || !ids.length || !jetonValide()) return;
    setTimeout(async () => {
      for (const id of ids) {
        try {
          const x = await yt('GET', 'liveBroadcasts?part=status&id=' + encodeURIComponent(id));
          const st = x.items && x.items[0] && x.items[0].status && x.items[0].status.lifeCycleStatus;
          if (st === 'live' || st === 'liveStarting') {
            await yt('POST', 'liveBroadcasts/transition?broadcastStatus=complete&part=status&id=' + encodeURIComponent(id));
            toast('Live terminé sur YouTube');
          }
        } catch (e) { toast('YouTube n\'a pas terminé le live : termine-le dans YouTube Studio (' + e.message + ')'); }
      }
    }, 4000);
  };
  /* Commentaires du live : dès que le live YouTube de MESA existe, son chat arrive dans l'onglet Chat (sans coller de lien) */
  let chatVerifie = '';
  async function brancherCommentaires() {
    if (!jetonValide() || typeof chatYoutubeDirect !== 'function') return;
    const l = lives();
    let id = l.horizontal;
    // live lancé ailleurs (YouTube Studio…) : on prend ton live en cours
    if (!id) {
      try { const x = await yt('GET', 'liveBroadcasts?part=id&broadcastStatus=active&broadcastType=all&maxResults=1'); id = x.items && x.items[0] && x.items[0].id; } catch (e) { return; }
      if (!id) return;
    }
    if (typeof chatYoutubeId === 'function' && chatYoutubeId() && chatVerifie === id) return;
    try {
      const x = await yt('GET', 'liveBroadcasts?part=snippet&id=' + encodeURIComponent(id));
      const chat = x.items && x.items[0] && x.items[0].snippet && x.items[0].snippet.liveChatId;
      if (!chat) return;
      chatVerifie = id;
      chatYoutubeDirect(chat, chemin => yt('GET', chemin));
    } catch (e) { /* on réessaie plus tard */ }
  }
  // écrire dans le chat du live, avec ta chaîne (visible par tout le public)
  window.ytEcrireChat = (chatId, texte) => yt('POST', 'liveChat/messages?part=snippet', { snippet: { liveChatId: chatId, type: 'textMessageEvent', textMessageDetails: { messageText: texte } } });
  /* La connexion Google dure une heure. Pendant un direct, on prévient 5 min avant et on garde un bouton bien visible :
     sans elle, plus de commentaires automatiques, et YouTube ne serait pas terminé à l'arrêt. */
  const bandeauYt = document.createElement('div');
  bandeauYt.id = 'yt-rappel'; bandeauYt.hidden = true;
  bandeauYt.innerHTML = '<span></span><button class="rouge petit" data-yt-connecter>Reconnecter YouTube (1 clic)</button>';
  document.body.appendChild(bandeauYt);
  setInterval(() => {
    const reste = jeton && jeton.exp ? jeton.exp - Date.now() : 0;
    const montrer = !!(chaine && etat.direct && reste < 7 * 60e3);
    bandeauYt.hidden = !montrer;
    if (montrer) bandeauYt.querySelector('span').textContent = reste > 2 * 60e3 ? `La connexion YouTube expire dans ${Math.ceil((reste - 2 * 60e3) / 60e3)} min : reconnecte-la pour garder les commentaires.` : 'Connexion YouTube expirée : les commentaires sont en pause.';
  }, 15000);
  setTimeout(brancherCommentaires, 4000);
  setInterval(brancherCommentaires, 30000);
  /* Une ligne dans le menu « Démarrer le direct » */
  window.ligneYoutube = () => {
    const c = compte(pfYoutube);
    if (!c.auto || !c.actif) return '';
    const l = lives(), pret = !!(l.horizontal || l.vertical);
    if (jetonValide() || (pret && l.t && Date.now() - l.t < 3600e3)) return `<p class="aide yt-pop">YouTube : ${pret ? 'live prêt' : 'le live sera créé au démarrage'}, il démarre tout seul quand l'image arrive.</p>`;
    return '<p class="aide yt-pop">YouTube : la connexion a expiré. <button type="button" class="petit" data-yt-connecter>Reconnecter YouTube</button></p>';
  };

  /* ---------- La carte « YouTube en un clic » (onglet Diffusion) ---------- */
  const zone = document.createElement('div');
  zone.className = 'yt-carte';
  const liste = $('#comptes-liste');
  if ($('#yt-place')) $('#yt-place').appendChild(zone); else liste.parentNode.insertBefore(zone, liste);
  let plusOuvert = false;   // « Plus de réglages » reste ouvert d'un dessin à l'autre
  zone.addEventListener('toggle', e => { if (e.target.matches('.yt-plus')) plusOuvert = e.target.open; }, true);
  let occupe = false;

  function dessiner() {
    const c = compte(pfYoutube), r = reglages(), l = lives();
    if (!chaine) {
      zone.innerHTML = `<div class="yt-tete"><i>▶</i><b>YouTube en un clic</b></div>
        <p>Connecte ta chaîne une fois : MESA crée le live, met ta miniature et règle les clés tout seul. Plus besoin d'OBS ni de copier une clé.</p>
        <button class="rouge" data-yt-connecter>Connecter YouTube</button>`;
      return;
    }
    const pret = !!(l.horizontal || l.vertical);
    const jour = b => new Date(b.snippet.scheduledStartTime || Date.now()).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    const lien = l.horizontal || l.vertical;
    zone.innerHTML = `<div class="yt-tete">${chaine.image ? `<img src="${esc(chaine.image)}" alt="">` : '<i>▶</i>'}<b>${esc(chaine.nom)}</b>
        ${jetonValide() ? '' : '<button class="petit" data-yt-connecter>Reconnecter</button>'}</div>
      ${pret ? `<div class="yt-choisi"><span>Ton live : <b>${esc(r.titre)}</b></span>
          <a href="https://youtu.be/${esc(lien)}" target="_blank" rel="noopener">Voir ↗</a>
          <button type="button" class="lien" data-yt-copier="${esc(lien)}">Copier le lien</button>
          <button type="button" class="lien" data-yt-changer>Changer</button></div>`
        : programmes.length ? `<div class="yt-progs"><span>Quel live ?</span>${programmes.map(b => `<button class="petit" data-yt-adopter="${esc(b.id)}">« ${esc(b.snippet.title)} »<small>${esc(jour(b))}</small></button>`).join('')}<em>Ou un nouveau live, réglé ci-dessous.</em></div>` : ''}
      <label class="yt-champ">Titre sur YouTube<input type="text" maxlength="100" data-yt="titre" value="${esc(r.titre)}"></label>
      <div class="yt-ligne"><span>Visibilité</span>
        ${[['public', 'Public'], ['unlisted', 'Non répertorié'], ['private', 'Privé']].map(([v, n]) => `<button class="petit ${r.visibilite === v ? 'actif' : ''}" data-yt-visi="${v}">${n}</button>`).join('')}</div>
      <details class="yt-plus" ${plusOuvert ? 'open' : ''}><summary>Plus de réglages</summary>
      <label class="yt-champ">Description<textarea rows="3" maxlength="5000" data-yt="description" placeholder="Facultatif">${esc(r.description)}</textarea></label>
      <div class="yt-ligne"><span>Format</span>
        ${['horizontal', 'vertical', 'deux'].map(f => `<button class="petit ${c.format === f ? 'actif' : ''}" data-yt-format="${f}">${{ horizontal: 'Horizontal', vertical: 'Vertical', deux: 'Les deux' }[f]}</button>`).join('')}</div>
      <div class="yt-minis">
        <label class="yt-mini" data-f="h"><span>Ta miniature</span><img hidden alt=""><em>Ajouter</em><input type="file" accept="image/*" hidden></label>
        ${c.format !== 'horizontal' ? '<label class="yt-mini v" data-f="v"><span>Miniature du vertical</span><img hidden alt=""><em>Facultatif</em><input type="file" accept="image/*" hidden></label>' : ''}
      </div>
      <button type="button" class="lien yt-deco" data-yt-deco>Déconnecter ma chaîne YouTube</button>
      </details>
      <button class="${pret ? 'petit' : 'rouge'}" data-yt-preparer ${jetonValide() ? '' : 'disabled'}>${pret ? 'Envoyer les changements à YouTube' : 'Préparer le live sur YouTube'}</button>`;
    zone.querySelectorAll('.yt-mini').forEach(async el => {
      const b = await miniature(el.dataset.f);
      if (b) { const img = el.querySelector('img'); img.src = URL.createObjectURL(b); img.hidden = false; el.querySelector('em').textContent = 'Changer'; }
      el.querySelector('input').onchange = e => choisirMiniature(el.dataset.f, e.target.files[0]);
    });
  }
  function sauverReglage(k, v) {
    const l = lives(); l.reglages = Object.assign(reglages(), { [k]: v }); ecrireJson(localStorage, cleLive(), l);
  }
  async function action(btn, f) {
    if (occupe) return;
    occupe = true; const t = btn.textContent; btn.disabled = true; btn.textContent = 'Un instant…';
    try { await f(); } catch (e) { toast(e.message); } finally { occupe = false; if (btn.isConnected) { btn.disabled = false; btn.textContent = t; } dessiner(); }
  }
  // un seul écouteur : la carte et le menu du direct se redessinent souvent
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-yt-changer],[data-yt-connecter],[data-yt-deco],[data-yt-preparer],[data-yt-format],[data-yt-visi],[data-yt-copier],[data-yt-adopter]');
    if (!b) return;
    if (b.matches('[data-yt-connecter]')) {
      const p = connecter();   // la fenêtre Google s'ouvre ici, dans le clic
      return action(b, async () => { await p; if (!programmes.length) await chargerProgrammes(); if (lives().aAdopter) await adopterDemande(); if (typeof dessinerPop === 'function' && !$('#direct-pop').hidden) dessinerPop(); });
    }
    if (b.matches('[data-yt-changer]')) return action(b, async () => {
      // annuler le live choisi : MESA l'oublie (rien n'est supprimé sur YouTube), puis on rechoisit
      const l = lives(); delete l.horizontal; delete l.vertical; delete l.adopte; ecrireJson(localStorage, cleLive(), l);
      const c = compte(pfYoutube); Object.assign(c, { cle: '', cle2: '', cleH: '', cleV: '', fluxH: '', fluxV: '' }); sauverComptes();
      await chargerProgrammes().catch(() => {});
      toast('Choisis ton live : rien n\'a été supprimé sur YouTube');
    });
    if (b.matches('[data-yt-deco]')) return confirmer('Déconnecter YouTube de MESA ? Tu pourras le reconnecter en un clic.', { oui: 'Déconnecter', non: 'Annuler' }).then(ok => ok && deconnecter());
    if (b.matches('[data-yt-preparer]')) return action(b, async () => { const liens = await preparer(); toast('Live prêt sur YouTube'); const l = liens.horizontal || liens.vertical; if (l) copier(l, 'Lien du live copié'); });
    if (b.matches('[data-yt-adopter]')) return action(b, () => adopter(b.dataset.ytAdopter));
    if (b.matches('[data-yt-copier]')) return copier('https://youtu.be/' + b.dataset.ytCopier, 'Lien du live copié');
    if (b.matches('[data-yt-format]')) {
      const c = compte(pfYoutube); c.format = b.dataset.ytFormat;
      appliquerCles(c); sauverComptes();
      if (typeof dessinerComptes === 'function') dessinerComptes();
      return dessiner();
    }
    if (b.matches('[data-yt-visi]')) { sauverReglage('visibilite', b.dataset.ytVisi); return dessiner(); }
  });
  zone.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.yt; if (k) sauverReglage(k, e.target.value); });
  dessiner();
  // live choisi sur l'accueil parmi les lives programmés de YouTube Studio : on le relie tout de suite (clé, description)
  async function adopterDemande() {
    const id = lives().aAdopter;
    if (!id || !jetonValide()) return;
    try {
      await chargerProgrammes();
      if (!programmes.some(b => b.id === id)) throw new Error('Ce live n\'est plus programmé sur YouTube');
      await adopter(id);
    } catch (e) { toast(e.message); }
    const l = lives(); delete l.aAdopter; ecrireJson(localStorage, cleLive(), l);
    dessiner();
  }
  window.ytAdopterDemande = adopterDemande;
  setTimeout(adopterDemande, 1500);
  // la connexion expire au bout d'une heure : la carte le montre
  setInterval(() => { const v = jetonValide(); if (v !== dessiner.v) { dessiner.v = v; if (!zone.contains(document.activeElement)) dessiner(); } }, 30000);
})();
