/* Diffusion en ronds (21/12) : les plateformes sont des ronds avec leur vrai logo (Simple Icons, CC0).
   Un clic ouvre une fenêtre : se connecter (YouTube) ou coller la clé. En dessous, une carte par live : « Mon live YouTube », « Mon live Twitch »…
   Les comptes restent ceux de js/regie-comptes.js (même stockage) ; la carte YouTube reste celle de js/regie-youtube.js. */
(() => {
  if (typeof PLATEFORMES_LIVE === 'undefined' || !document.body.classList.contains('regie-simple')) return;
  const onglet = document.querySelector('.onglet[data-onglet="comptes"]');
  const liste = document.getElementById('comptes-liste');
  if (!onglet || !liste) return;
  const LOGOS = {
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  twitch: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
  facebook: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z',
  x: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z',
  kick: 'M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z',
  tiktok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  rumble: 'M14.4528 13.5458c.8064-.6542.9297-1.8381.2756-2.6445a1.8802 1.8802 0 0 0-.2756-.2756 21.2127 21.2127 0 0 0-4.3121-2.776c-1.066-.51-2.256.2-2.4261 1.414a23.5226 23.5226 0 0 0-.14 5.5021c.116 1.23 1.292 1.964 2.372 1.492a19.6285 19.6285 0 0 0 4.5062-2.704v-.008zm6.9322-5.4002c2.0335 2.228 2.0396 5.637.014 7.8723A26.1487 26.1487 0 0 1 8.2946 23.846c-2.6848.6713-5.4168-.914-6.1662-3.5781-1.524-5.2002-1.3-11.0803.17-16.3045.772-2.744 3.3521-4.4661 6.0102-3.832 4.9242 1.174 9.5443 4.196 13.0764 8.0121v.002z',
  dailymotion: 'M21.823 7.327a11.928 11.928 0 0 0-2.606-3.814 12.126 12.126 0 0 0-3.866-2.57A12.246 12.246 0 0 0 10.617 0H1.831a.602.602 0 0 0-.609.603v3.764c0 .162.064.312.179.426l4.164 4.123a.612.612 0 0 0 .439.177h4.56c.806 0 1.56.313 2.125.88.557.559.856 1.296.843 2.075-.029 1.571-1.343 2.849-2.931 2.849h-6.74a.613.613 0 0 0-.432.176.619.619 0 0 0-.178.427v3.764c0 .162.063.312.178.427l4.139 4.099a.647.647 0 0 0 .476.21h2.572a12.276 12.276 0 0 0 4.733-.945 12.145 12.145 0 0 0 3.866-2.571 11.959 11.959 0 0 0 2.607-3.813c.633-1.479.956-3.051.956-4.67 0-1.619-.321-3.19-.956-4.669l.001-.005ZM2.441 4.118V1.982l2.945 2.755.001 2.297-2.946-2.916Zm4.975 17.813-2.945-2.917v-2.137l2.945 2.755v2.299Zm-2.004-5.832h5.19c2.248 0 4.107-1.807 4.147-4.03a4.027 4.027 0 0 0-1.192-2.937 4.203 4.203 0 0 0-2.996-1.239H6.606V5.216h3.996c1.831 0 3.553.706 4.849 1.986a6.724 6.724 0 0 1-.152 9.736 6.875 6.875 0 0 1-4.697 1.84H8.275L5.412 16.1v-.001Zm15.289.1a10.753 10.753 0 0 1-2.345 3.431 10.91 10.91 0 0 1-3.48 2.314 11.018 11.018 0 0 1-4.26.847H8.633v-2.814h1.916c2.145 0 4.161-.802 5.675-2.254a7.88 7.88 0 0 0 2.451-5.728c0-2.177-.87-4.21-2.451-5.728-1.514-1.454-3.528-2.254-5.675-2.254h-4.16L3.383 1.202h7.234c1.479 0 2.911.285 4.259.847a10.957 10.957 0 0 1 3.48 2.313 10.769 10.769 0 0 1 2.345 3.432c.571 1.33.86 2.743.86 4.202 0 1.46-.289 2.873-.86 4.203Z',
  vimeo: 'M23.9765 6.4168c-.105 2.338-1.739 5.5429-4.894 9.6088-3.2679 4.247-6.0258 6.3699-8.2898 6.3699-1.409 0-2.578-1.294-3.553-3.881l-1.9179-7.1138c-.719-2.584-1.488-3.878-2.312-3.878-.179 0-.806.378-1.8809 1.132l-1.129-1.457a315.06 315.06 0 003.501-3.1279c1.579-1.368 2.765-2.085 3.5539-2.159 1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.5069.5389 2.45 1.1309 3.674 1.7759 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.8679 3.434-5.7568 6.7619-5.6368 2.4729.06 3.6279 1.664 3.4929 4.7969z',
  telegram: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z'
  };
  const FOND = {"youtube": "#FF0000", "twitch": "#9146FF", "facebook": "#0866FF", "x": "#000000", "kick": "#53FC18", "tiktok": "#000000", "instagram": "#E4405F", "rumble": "#85C742", "dailymotion": "#0A0A0A", "vimeo": "#1AB7EA", "telegram": "#26A5E4"};
  const PRINCIPALES = ['youtube', 'twitch', 'facebook', 'x', 'kick', 'tiktok', 'instagram'];
  const pf = id => PLATEFORMES_LIVE.find(p => p.id === id);
  const logo = (p, taille = 22) => LOGOS[p.id]
    ? `<svg viewBox="0 0 24 24" width="${taille}" height="${taille}" aria-hidden="true"><path fill="${p.id === 'kick' ? '#000' : '#fff'}" d="${LOGOS[p.id]}"/></svg>`
    : `<b style="color:${p.texte || '#fff'}">${esc(p.court)}</b>`;
  const fond = p => FOND[p.id] || p.couleur;

  /* la nouvelle mise en page */
  liste.hidden = true;
  const resume = document.getElementById('comptes-resume'); if (resume) resume.hidden = true;
  onglet.querySelectorAll('.diff-etape').forEach(h => h.hidden = true);
  const ytPlace = document.getElementById('yt-place');
  const zone = document.createElement('div');
  zone.className = 'diff-ronds-zone';
  zone.innerHTML = `<h3 class="sous-titre">Où part ton live</h3><div class="diff-ronds" role="list"></div>
    <h3 class="sous-titre diff-lives-titre">Tes lives</h3><div class="diff-lives"></div>`;
  const intro = onglet.querySelector('.onglet-intro');
  (intro || liste).after(zone);
  const ronds = zone.querySelector('.diff-ronds'), lives = zone.querySelector('.diff-lives');

  const etatDe = p => { const c = compte(p); return !c.actif ? 'off' : comptePret(c) || (p.id === 'youtube' && c.auto) ? 'ok' : 'ko'; };

  function dessinerRonds() {
    ronds.innerHTML = '';
    const autresActifs = PLATEFORMES_LIVE.filter(p => !PRINCIPALES.includes(p.id) && compte(p).actif);
    for (const p of [...PRINCIPALES.map(pf).filter(Boolean), ...autresActifs]) {
      const e = etatDe(p);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'diff-rond ' + e; b.setAttribute('role', 'listitem');
      b.title = p.nom + (e === 'ok' ? ' : prêt' : e === 'ko' ? ' : il manque la clé' : ' : pas activé');
      b.innerHTML = `<span class="rond" style="background:${fond(p)}">${logo(p)}<i class="pastille" aria-hidden="true"></i></span><small>${esc(p.nom)}</small>`;
      b.onclick = () => ouvrir(p.id);
      ronds.appendChild(b);
    }
    const plus = document.createElement('button');
    plus.type = 'button'; plus.className = 'diff-rond plus'; plus.title = 'Autres plateformes';
    plus.innerHTML = '<span class="rond"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><small>Autres</small>';
    plus.onclick = () => ouvrir('@autres');
    ronds.appendChild(plus);
  }

  function dessinerLives() {
    const actifs = PLATEFORMES_LIVE.filter(p => compte(p).actif);
    lives.innerHTML = '';
    zone.querySelector('.diff-lives-titre').hidden = !actifs.length;
    if (!actifs.length) { lives.innerHTML = '<p class="diff-vide">Clique sur un rond pour choisir où part ton live.</p>'; if (ytPlace) ytPlace.hidden = true; return; }
    for (const p of actifs) {
      const carte = document.createElement('div');
      carte.className = 'diff-live';
      const e = etatDe(p);
      carte.innerHTML = `<div class="diff-live-tete"><span class="rond petit" style="background:${fond(p)}">${logo(p, 15)}</span><b>Mon live ${esc(p.nom)}</b>
        <span class="diff-statut ${e}">${e === 'ok' ? 'Prêt' : p.id === 'youtube' ? 'À connecter' : 'Il manque la clé'}</span>
        <button type="button" class="petit diff-regler">Régler</button></div>`;
      carte.querySelector('.diff-regler').onclick = () => ouvrir(p.id);
      if (p.id === 'youtube' && ytPlace) { ytPlace.hidden = false; carte.appendChild(ytPlace); }
      else {
        const c = compte(p);
        if (c.serveur && c.cle) {
          const cp = document.createElement('div'); cp.className = 'diff-copier';
          cp.innerHTML = '<button type="button" class="petit" data-c="s">Copier le serveur</button><button type="button" class="petit" data-c="k">Copier la clé</button>';
          cp.querySelector('[data-c="s"]').onclick = () => copier(c.serveur, 'Serveur copié');
          cp.querySelector('[data-c="k"]').onclick = () => copier(c.cle, 'Clé copiée');
          carte.appendChild(cp);
        }
        const t = document.createElement('p'); t.className = 'diff-live-aide';
        t.innerHTML = `Le titre et la visibilité se règlent sur ${esc(p.nom)}${p.page ? ` : <a href="${p.page}" target="_blank" rel="noopener">ouvrir ${esc(p.nom)} ↗</a>` : '.'}`;
        carte.appendChild(t);
      }
      lives.appendChild(carte);
    }
    if (ytPlace && !compte(pf('youtube')).actif) ytPlace.hidden = true;
    /* plusieurs plateformes : OBS n'envoie qu'à YouTube, le module gratuit « Multiple RTMP outputs » envoie aux autres */
    if (actifs.some(p => p.id !== 'youtube')) {
      const g = document.createElement('details'); g.className = 'diff-multi';
      g.innerHTML = `<summary>Envoyer à plusieurs plateformes en même temps</summary>
        <ol>
          <li>Installe une fois le module gratuit pour OBS : <a href="https://obsproject.com/forum/resources/multiple-rtmp-outputs.964/" target="_blank" rel="noopener">Multiple RTMP outputs ↗</a>.</li>
          <li>Dans OBS, panneau « Multiple output », clique « Add new target ».</li>
          <li>Colle le serveur et la clé de chaque live ci-dessus, et coche « Sync start with OBS ».</li>
        </ol>
        <p>YouTube reste réglé par MESA. Les autres partent en même temps que « Démarrer le direct ». Chaque plateforme en plus demande environ 6 Mb/s d'envoi.</p>`;
      lives.appendChild(g);
    }
  }

  /* la fenêtre d'une plateforme : le bloc de js/regie-comptes.js, toujours ouvert, plus « Se connecter » pour YouTube */
  const fen = document.createElement('div');
  fen.className = 'param-fenetre diff-fenetre'; fen.hidden = true;
  fen.innerHTML = '<div class="diff-boite" role="dialog" aria-modal="true"><div class="diff-boite-tete"><span class="rond"></span><h2></h2><button type="button" class="diff-fermer" aria-label="Fermer">✕</button></div><div class="diff-boite-corps"></div></div>';
  document.body.appendChild(fen);
  let ouverte = null;
  const fermer = () => { if (fen.hidden) return; fen.hidden = true; ouverte = null; if (typeof dessinerComptes === 'function') dessinerComptes(); };
  fen.addEventListener('click', e => { if (e.target === fen || e.target.closest('.diff-fermer')) fermer(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !fen.hidden) fermer(); });

  function ouvrir(id) {
    ouverte = id;
    const corps = fen.querySelector('.diff-boite-corps'), rond = fen.querySelector('.diff-boite-tete .rond');
    corps.innerHTML = '';
    if (id === '@autres') {
      rond.style.background = 'var(--ui-line, #333)'; rond.innerHTML = '';
      fen.querySelector('h2').textContent = 'Autres plateformes';
      const g = document.createElement('div'); g.className = 'diff-ronds';
      PLATEFORMES_LIVE.filter(p => !PRINCIPALES.includes(p.id)).forEach(p => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'diff-rond ' + etatDe(p);
        b.innerHTML = `<span class="rond" style="background:${fond(p)}">${logo(p)}<i class="pastille" aria-hidden="true"></i></span><small>${esc(p.nom)}</small>`;
        b.onclick = () => ouvrir(p.id); g.appendChild(b);
      });
      corps.appendChild(g);
    } else {
      const p = pf(id); if (!p) return;
      rond.style.background = fond(p); rond.innerHTML = logo(p, 20);
      fen.querySelector('h2').textContent = p.nom;
      const bloc = liste.querySelector(`.compte[data-id="${id}"]`);
      if (id === 'youtube') {
        const c = compte(p);
        const co = document.createElement('div'); co.className = 'diff-connexion';
        co.innerHTML = c.auto
          ? '<p><b>Connecté à YouTube.</b> MESA crée ton live et règle la clé tout seul.</p>'
          : '<button type="button" class="rouge diff-connecter" data-yt-connecter>Se connecter avec YouTube</button><p class="aide">Ou colle ta clé de stream en dessous.</p>';
        corps.appendChild(co);
      }
      if (bloc) { bloc.classList.add('ouvert', 'dans-fenetre'); corps.appendChild(bloc); }
    }
    fen.hidden = false;
  }

  /* on suit les redessins de js/regie-comptes.js */
  const origDessiner = window.dessinerComptes, origResume = window.resumeComptes;
  window.dessinerComptes = function () { origDessiner.apply(this, arguments); if (ouverte && ouverte !== '@autres' && !fen.hidden) { const id = ouverte; ouvrir(id); } majTout(); };
  window.resumeComptes = function () { origResume.apply(this, arguments); majTout(); };
  function majTout() { dessinerRonds(); dessinerLives(); }
  majTout();
})();
