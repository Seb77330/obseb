/* MESA : réglage caméra + micro, avant de rejoindre le live (régie et coulisses invité).
   On choisit ici ses appareils avec un vrai aperçu et un indicateur de son,
   puis la caméra démarre toute seule dans la salle avec ces appareils (plus d'écran de réglage compliqué). */
'use strict';
const SANS_CAM = 'aucune';   // « Sans caméra (micro seulement) » dans la liste des caméras

function nomAppareil(label) {
  // « Par défaut - Micro (Cam Link 4K) (0fd9:0066) » -> « Micro (Cam Link 4K) »
  return String(label || '')
    .replace(/^(par défaut|default|communications)\s*-\s*/i, '')
    .replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '')
    .trim();
}
const estMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
function paramAppareil(label) { return nomAppareil(label).replace(/\s+/g, '_'); }

/* effets = true : on propose aussi le flou d'arrière-plan et l'anti-bruit (doux, fort ou aucun).
   Les deux sont calculés dans le navigateur de la personne : rien ne passe par un serveur, rien ne coûte. */
function ReglagesMedia({ boite, cle, texteBouton = 'Démarrer ma caméra', surDemarrer, effets = false, antibruitDefaut = 'doux' }) {
  boite.innerHTML = `
    <div class="rm">
      <div class="rm-video"><video autoplay muted playsinline></video><div class="rm-vide">Autorise la caméra et le micro dans la fenêtre du navigateur</div><span class="rm-res"></span></div>
      <label class="rm-champ">Caméra</label>
      <select class="rm-cam"></select>
      <label class="rm-champ">Micro</label>
      <select class="rm-mic"></select>
      <div class="rm-vu" title="Parle : la barre doit bouger"><i></i></div>${effets ? `
      <label class="rm-champ">Arrière-plan</label>
      <select class="rm-flou">
        <option value="">Net (aucun effet)</option>
        <option value="leger">Flou léger</option>
        <option value="fort">Flou fort (on ne voit plus la pièce)</option>
      </select>
      <label class="rm-case"><input type="checkbox" class="rm-cadrage"> <span>Cadrage automatique <small class="rm-cadrage-note">l'image suit ton visage, même si tu bouges</small></span></label>
      <label class="rm-champ">Qualité de ta vidéo</label>
      <select class="rm-qualite">
        <option value="0">1080p, la meilleure</option>
        <option value="1">720p</option>
        <option value="2">Basse, pour une connexion faible</option>
      </select>
      <label class="rm-champ">Anti-bruit</label>
      <select class="rm-antibruit">
        <option value="doux">Doux (conseillé)</option>
        <option value="fort">Fort, comme OBS : seule ta voix passe</option>
        <option value="aucun">Aucun : casque et bon micro</option>
      </select>
      <p class="rm-note rm-bruit-note"></p>
      <p class="rm-note">Le flou s'affiche dans ta caméra dès que tu entres. Sur un vieil ordinateur, garde « Net ».</p>` : ''}
      <p class="rm-note rm-eclat" hidden></p>
      <p class="rm-aide"></p>
      <button class="primaire rm-go">${texteBouton}</button>
    </div>`;
  const video = boite.querySelector('video'), selCam = boite.querySelector('.rm-cam'), selMic = boite.querySelector('.rm-mic');
  const vu = boite.querySelector('.rm-vu i'), aide = boite.querySelector('.rm-aide'), res = boite.querySelector('.rm-res');
  let flux = null, ctx = null, boucle = null, mesureLumiere = null;
  let choix = {};
  /* Webcam sombre : pendant le réglage, on mesure la lumière moyenne de l'image (une toute petite copie, rien n'est envoyé).
     Si la pièce est sombre, l'image est éclaircie dans le live (filtre d'affichage), et la personne le voit tout de suite ici. */
  let eclat = 1;
  const lumieres = [];
  function mesurer() {
    if (!video.videoWidth) return;
    const c = mesurer.c || (mesurer.c = Object.assign(document.createElement('canvas'), { width: 32, height: 18 }));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(video, 0, 0, 32, 18);
    const d = g.getImageData(0, 0, 32, 18).data;
    let y = 0; for (let i = 0; i < d.length; i += 4) y += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    lumieres.push(y / (d.length / 4) / 255);
    if (lumieres.length > 7) lumieres.shift();
    const med = [...lumieres].sort((a, b) => a - b)[Math.floor(lumieres.length / 2)];
    eclat = facteurEclat(med);
    video.style.filter = '';   // image telle quelle, sans retouche
    const n = boite.querySelector('.rm-eclat');
    if (n) { n.hidden = eclat <= 1; n.textContent = 'Ta pièce est sombre : ton image est éclaircie automatiquement. Une lampe face à toi, c\'est encore mieux.'; }
  }
  try { choix = JSON.parse(localStorage.getItem(cle) || '{}'); } catch (e) { /* rien */ }
  let camEchec = '', micEvite = '', mainsLibresEvite = false;   // une seule tentative (pas de boucle si l'autre micro refuse de s'ouvrir)
  if (choix.camForcee) { delete choix.cam; delete choix.camForcee; }   // micro seul imposé la dernière fois : on retente la caméra

  function arreter() {
    if (flux) flux.getTracks().forEach(t => t.stop());
    flux = null;
    if (boucle) cancelAnimationFrame(boucle);
    clearInterval(mesureLumiere); lumieres.length = 0;
    if (ctx) ctx.close().catch(() => {});
    ctx = null;
  }
  async function ouvrir() {
    arreter();
    aide.textContent = '';
    try {
      flux = await navigator.mediaDevices.getUserMedia({
        video: choix.cam === SANS_CAM ? false : { deviceId: choix.cam ? { exact: choix.cam } : undefined, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: { deviceId: choix.mic ? { exact: choix.mic } : undefined }
      });
    } catch (e) {
      // appareil retenu débranché : on réessaie avec ceux par défaut
      if ((choix.cam && choix.cam !== SANS_CAM) || choix.mic) { choix = {}; return ouvrir(); }
      // aucune caméra branchée : on entre avec le micro seulement (caméra prise par OBS : on le dit, plus bas)
      if (choix.cam !== SANS_CAM && ['NotFoundError', 'OverconstrainedError'].includes(e.name)) { choix.cam = SANS_CAM; return ouvrir(); }
      // caméra qui ne s'ouvre pas (prise par un autre logiciel, caméra virtuelle éteinte, refusée…) : on n'empêche pas d'entrer,
      // on passe au micro seul (sinon la salle essaie la caméra et affiche « Problem with Camera »). Retentée à la prochaine visite.
      if (choix.cam !== SANS_CAM) { camEchec = e.name || 'erreur'; choix.cam = SANS_CAM; choix.camForcee = true; return ouvrir(); }
      boite.querySelector('.rm-vide').textContent = e.name === 'NotReadableError'
        ? 'La caméra est déjà utilisée par un autre logiciel (OBS, Teams…). Ferme-la là-bas puis clique ici.'
        : 'Caméra ou micro refusé. Clique sur le cadenas à gauche de l\'adresse pour autoriser, puis ici.';
      boite.querySelector('.rm-vide').onclick = ouvrir;
      return;
    }
    boite.querySelector('.rm-vide').hidden = true;
    video.srcObject = flux;
    if (camEchec && choix.cam === SANS_CAM) {
      aide.textContent = camEchec === 'NotReadableError'
        ? 'Ta caméra est déjà utilisée par un autre logiciel (OBS, Teams…) : tu entres au micro seulement. Ferme-la là-bas puis choisis-la dans la liste pour réessayer.'
        : 'Ta caméra ne répond pas : tu entres au micro seulement, on t\'entend et ton nom s\'affiche. Choisis-la dans la liste pour réessayer.';
      camEchec = '';
    }
    mesureLumiere = setInterval(mesurer, 600);
    const vt = flux.getVideoTracks()[0], at = flux.getAudioTracks()[0];
    const s = vt && vt.getSettings();
    if (!vt) { res.textContent = 'Micro seulement'; res.title = 'Tu entres sans caméra : on t\'entend, ton nom s\'affiche à la place de l\'image.'; }
    if (s) {
      // la définition se lit sur le petit côté : un téléphone tenu debout (1080 × 1920) filme en 1080p, pas en « 1920p »
      const def = s.width && s.height ? Math.min(s.width, s.height) : s.height;
      const debout = s.width && s.height && s.height > s.width;
      res.textContent = def ? `${def}p${debout ? ' debout' : ''}${s.frameRate ? ' · ' + Math.round(s.frameRate) + ' i/s' : ''}` : '';
      res.title = s.width && s.height ? `${s.width} × ${s.height}${debout ? ' : caméra tenue à la verticale, l\'image sera recadrée en 16:9 dans le live' : ''}` : '';
      if (def && def < 1080) aide.textContent = `Cette caméra donne ${def}p. Pour du 1080p, choisis ta Cam Link.`;
    }
    if (choix.cam !== SANS_CAM) choix.cam = s && s.deviceId;
    choix.mic = at && at.getSettings().deviceId;
    choix.h = (s && (s.width && s.height ? Math.min(s.width, s.height) : s.height)) || 0;   // ce que la caméra donne ici (pour l'affichage seulement : la salle demande toujours le mieux, voir urlPublier)
    // liste des appareils (les noms n'apparaissent qu'une fois l'accès autorisé)
    const app = await navigator.mediaDevices.enumerateDevices();
    // micro « mains libres » d'un casque Bluetooth (Windows : « Hands-Free », « AG Audio ») : s'il est pris, le casque passe en mode appel
    // (son mono, faible, parfois muet, pour la personne ET pour ce qu'elle entend). Choisi d'office : on prend un autre micro s'il y en a un.
    const MAINS_LIBRES = /hands[- ]?free|mains[- ]libres|\bAG Audio\b/i;
    const micActuel = app.find(d => d.kind === 'audioinput' && d.deviceId === choix.mic);
    if (micActuel && MAINS_LIBRES.test(micActuel.label) && !estMobile()) {
      const autre = app.find(d => d.kind === 'audioinput' && !['default', 'communications'].includes(d.deviceId) && d.label && !MAINS_LIBRES.test(d.label));
      if (autre && !choix.micManuel && !mainsLibresEvite) { mainsLibresEvite = true; choix.mic = autre.deviceId; micEvite = nomAppareil(micActuel.label); return ouvrir(); }
      aide.textContent = 'Ce micro est celui d\'un casque Bluetooth : le casque passe en mode appel et le son devient faible et mono. Choisis un autre micro si tu peux.';
    }
    if (micEvite) { aide.textContent = `Micro du casque Bluetooth évité (${micEvite}) : il dégrade le son. On prend ${nomAppareil(app.find(d => d.deviceId === choix.mic)?.label || '') || 'un autre micro'}.`; micEvite = ''; }
    const remplir = (sel, type, actuel) => {
      sel.innerHTML = '';
      app.filter(d => d.kind === type && d.deviceId !== 'communications').forEach((d, i) => {
        const o = document.createElement('option');
        o.value = d.deviceId; o.textContent = (d.deviceId === 'default' ? 'Par défaut : ' : '') + (nomAppareil(d.label) || (type === 'videoinput' ? 'Caméra ' : 'Micro ') + (i + 1));
        o.selected = d.deviceId === actuel;
        o.dataset.reel = d.label ? '1' : '';   // un vrai nom d'appareil (sinon « Micro 1 » : la salle ne pourrait pas le retrouver)
        sel.appendChild(o);
      });
    };
    remplir(selCam, 'videoinput', choix.cam);
    // on peut toujours entrer sans caméra (micro seulement)
    const sans = document.createElement('option'); sans.value = SANS_CAM; sans.textContent = 'Sans caméra (micro seulement)'; sans.selected = choix.cam === SANS_CAM;
    selCam.appendChild(sans);
    remplir(selMic, 'audioinput', choix.mic);
    // indicateur de son
    if (at) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const an = ctx.createAnalyser(); an.fftSize = 512;
      ctx.createMediaStreamSource(new MediaStream([at])).connect(an);
      const d = new Uint8Array(an.fftSize);
      const tic = () => {
        an.getByteTimeDomainData(d);
        let m = 0; for (const v of d) m = Math.max(m, Math.abs(v - 128));
        vu.style.width = Math.min(100, m / 128 * 220) + '%';
        boucle = requestAnimationFrame(tic);
      };
      tic();
    }
  }
  // effets : retenus d'une fois sur l'autre ; anti-bruit doux par défaut (il enlève le souffle sans couper une voix qui parle bas)
  const selFlou = boite.querySelector('.rm-flou'), caseBruit = boite.querySelector('.rm-antibruit');
  if (selFlou) selFlou.value = ['leger', 'fort'].includes(choix.flou) ? choix.flou : '';
  // cadrage automatique (la salle recadre sur le visage, dans le navigateur de la personne) : un seul effet d'image à la fois avec le flou
  const caseCadrage = boite.querySelector('.rm-cadrage');
  const majCadrage = () => {
    if (!caseCadrage) return;
    const avecFlou = !!(selFlou && selFlou.value);
    caseCadrage.disabled = avecFlou;
    caseCadrage.closest('label').classList.toggle('rm-off', avecFlou);
    boite.querySelector('.rm-cadrage-note').textContent = avecFlou ? 'pas avec le flou : choisis « Net » pour l\'activer' : 'l\'image suit ton visage, même si tu bouges';
  };
  if (caseCadrage) { caseCadrage.checked = choix.cadrage === true; majCadrage(); }
  if (selFlou) selFlou.addEventListener('change', majCadrage);
  if (caseBruit) caseBruit.value = niveauAntibruit(choix.antibruit, antibruitDefaut);
  const selQualite = boite.querySelector('.rm-qualite');
  if (selQualite) selQualite.value = ['0', '1', '2'].includes(String(choix.qualite)) ? String(choix.qualite) : '0';
  const NOTE_BRUIT = { doux: 'Enlève le souffle et les petits bruits, sans couper une voix qui parle bas.', fort: 'Comme le filtre d\'OBS : quand tu ne parles pas, le micro se coupe (bruit de fond, bruits de bouche, voix derrière toi). Parle près du micro.', aucun: 'Son brut et naturel, sans aucun traitement.' };
  const noteBruit = () => { const n = boite.querySelector('.rm-bruit-note'); if (n && caseBruit) n.textContent = NOTE_BRUIT[caseBruit.value]; };
  if (caseBruit) { caseBruit.onchange = noteBruit; noteBruit(); }
  selCam.onchange = () => { choix.cam = selCam.value; delete choix.camForcee; ouvrir(); };
  selMic.onchange = () => { choix.mic = selMic.value; choix.micManuel = true; ouvrir(); };
  const boutonGo = boite.querySelector('.rm-go');
  boutonGo.onclick = () => {
    const cam = selCam.selectedOptions[0], mic = selMic.selectedOptions[0];
    // clic avant que la liste des caméras soit remplie : on attend qu'elle le soit (sinon on entrerait sans caméra)
    if (!cam && !boutonGo.dataset.attente) {
      boutonGo.dataset.attente = '1';
      const t0 = Date.now();
      const attendre = () => {
        if (selCam.options.length || Date.now() - t0 > 8000) { boutonGo.onclick(); delete boutonGo.dataset.attente; }
        else setTimeout(attendre, 100);
      };
      return attendre();
    }
    // aucune caméra dans la liste (l'aperçu n'a pas pu s'ouvrir) : micro seul, jamais une caméra au hasard
    const sansCam = !cam || cam.value === SANS_CAM;
    const appCam = cam && !sansCam ? cam.textContent.replace(/^Par défaut : /, '') : '';
    const appMic = mic ? mic.textContent.replace(/^Par défaut : /, '') : '';
    // micro : sur téléphone, ou micro par défaut, ou nom inconnu, la salle prend le micro par défaut (un nom qu'elle ne retrouve pas = aucun son)
    const micDefaut = !mic || estMobile() || mic.value === 'default' || !mic.dataset.reel;
    choix.nomCam = appCam; choix.nomMic = appMic; choix.sansCam = sansCam; choix.micDefaut = micDefaut;
    if (selFlou) choix.flou = selFlou.value || '';
    if (caseBruit) choix.antibruit = caseBruit.value;
    if (selQualite) choix.qualite = +selQualite.value || 0;
    if (caseCadrage) choix.cadrage = caseCadrage.checked;
    try { localStorage.setItem(cle, JSON.stringify(choix)); } catch (e) { /* rien */ }
    arreter();   // libère la caméra avant que la salle l'ouvre (évite le conflit Cam Link)
    choix.eclat = eclat;
    // téléphone : caméra avant ou arrière dite aussi à la salle ; et on lui laisse un instant pour libérer la caméra (sinon la salle retombe sur la caméra arrière)
    const facing = sansCam ? undefined : /front|avant|user|frontale/i.test(appCam) ? 'user' : /back|rear|arri[eè]re|environment/i.test(appCam) ? 'environment' : undefined;
    const lancer = () => surDemarrer(Object.assign({ facing, vd: sansCam ? '0' : appCam ? paramAppareil(appCam) : '1', sansCam, ad: appMic && !micDefaut ? paramAppareil(appMic) : '1', nomCam: appCam, nomMic: appMic, h: choix.h || 0, eclat },
      effets ? { flou: choix.flou || '', antibruit: niveauAntibruit(choix.antibruit, antibruitDefaut), cadrage: !choix.flou && choix.cadrage === true, qualite: [1, 2].includes(choix.qualite) ? choix.qualite : 0 } : {}));
    if (estMobile()) setTimeout(lancer, 800); else lancer();
  };
  return { ouvrir, arreter, choix: () => choix };
}

/* Appareils retenus la dernière fois (pour redémarrer sans repasser par le réglage) */
function appareilsRetenus(cle, antibruitDefaut = 'doux') {
  try {
    const c = JSON.parse(localStorage.getItem(cle) || '{}');
    if (!c.nomCam && !c.nomMic) return null;
    return { vd: c.sansCam ? '0' : c.nomCam ? paramAppareil(c.nomCam) : '1', sansCam: !!c.sansCam, ad: c.nomMic && !c.micDefaut ? paramAppareil(c.nomMic) : '1', nomCam: c.nomCam, nomMic: c.nomMic, h: c.h || 0, eclat: facteurEclatSur(c.eclat),
      flou: ['leger', 'fort'].includes(c.flou) ? c.flou : '', antibruit: niveauAntibruit(c.antibruit, antibruitDefaut), cadrage: !c.flou && c.cadrage === true, qualite: [1, 2].includes(c.qualite) ? c.qualite : 0 };
  } catch (e) { return null; }
}
