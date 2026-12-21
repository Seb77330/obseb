/* MESA : fonctions communes (sessions, thèmes, liens vdo.ninja) */
'use strict';

const VDO = 'https://vdo.ninja/';
const HANDLE_DEFAUT = '';   // plus de compte par défaut : chacun met le sien
/* Ton nom et ton compte, retenus dans ce navigateur pour tes prochains lives */
function identiteRetenue() { try { const m = JSON.parse(localStorage.getItem('studioSeb:moi') || '{}'); return { hote: typeof m.hote === 'string' ? m.hote.slice(0, 28) : '', handle: typeof m.handle === 'string' ? m.handle.slice(0, 40) : '' }; } catch (e) { return { hote: '', handle: '' }; } }
function retenirIdentite(champ, v) { try { const m = identiteRetenue(); m[champ] = String(v || '').trim(); localStorage.setItem('studioSeb:moi', JSON.stringify(m)); } catch (e) { /* rien */ } }

/* ---------- Thèmes prêts à l'emploi ---------- */
const THEMES = {
  minimal: {
    nom: 'Signature', desc: 'Noir et jaune, net et lisible : le look MESA.',
    bg: '#0b0b0d', bg2: '#1a1a1f', accent: '#FFD21F', text: '#ffffff', muted: '#a8a8b0',
    fontTitle: 'Outfit', fontBody: 'Inter', deco: 'minimal'
  },
  bond: {
    nom: 'Espion', desc: 'Noir et or, façon générique de film d\'espionnage.',
    bg: '#050505', bg2: '#17130a', accent: '#D4AF37', text: '#f5f1e6', muted: '#9c9480',
    fontTitle: 'Cinzel', fontBody: 'Inter', deco: 'barillet'
  },
  heros: {
    nom: 'Super-héros (rouge et bleu)',
    bg: '#070b1a', bg2: '#13214a', accent: '#E62429', text: '#ffffff', muted: '#9fb0d8',
    fontTitle: 'Bangers', fontBody: 'Inter', deco: 'trame'
  },
  horreur: {
    nom: 'Horreur (rouge sang)',
    bg: '#070000', bg2: '#250303', accent: '#C1121F', text: '#f2e9e9', muted: '#a07a7a',
    fontTitle: 'Creepster', fontBody: 'Inter', deco: 'brume'
  },
  polar: {
    nom: 'Polar (noir et blanc)',
    bg: '#0a0a0a', bg2: '#262626', accent: '#EDEDED', text: '#ffffff', muted: '#9a9a9a',
    fontTitle: 'Special Elite', fontBody: 'Inter', deco: 'stores'
  },
  arene: {
    nom: 'Arène (façon Hunger Games)',
    bg: '#0c0a08', bg2: '#2a1608', accent: '#E0892B', text: '#f4ead9', muted: '#a8977f',
    fontTitle: 'Cinzel Decorative', fontBody: 'Inter', deco: 'aucun', pack: 'arene', packJs: true
  },
  studio: {
    nom: 'Studio', desc: 'Sobre et moderne : gris anthracite, touche bleue.',
    bg: '#0e1013', bg2: '#1b2129', accent: '#5AB0FF', text: '#f4f6f8', muted: '#9aa4b1',
    fontTitle: 'Space Grotesk', fontBody: 'Inter', deco: 'aucun'
  },
  cinema: {
    nom: 'Cinéma', desc: 'Élégant : noir profond, rouge velours, titres fins.',
    bg: '#0a0607', bg2: '#2a0b10', accent: '#D7263D', text: '#f6efe6', muted: '#b39f97',
    fontTitle: 'Cormorant Garamond', fontBody: 'Inter', deco: 'aucun'
  },
  neon: {
    nom: 'Néon', desc: 'Nuit électrique : rose et violet.',
    bg: '#07051a', bg2: '#22104a', accent: '#FF3EA5', text: '#ffffff', muted: '#b6a8e0',
    fontTitle: 'Outfit', fontBody: 'Inter', deco: 'aucun'
  },
  clair: {
    nom: 'Clair', desc: 'Lumineux et éditorial : fond crème, texte noir.',
    bg: '#f4f1ea', bg2: '#e4ddcf', accent: '#1d1d1f', text: '#141414', muted: '#6b6559',
    fontTitle: 'Fraunces', fontBody: 'Inter', deco: 'aucun'
  },
  anime: {
    nom: 'Animation (orange vif)',
    bg: '#120a1f', bg2: '#2b1650', accent: '#FF8A00', text: '#ffffff', muted: '#c6b5e8',
    fontTitle: 'Luckiest Guy', fontBody: 'Inter', deco: 'bulles'
  },
  /* Chaque thème ci-dessous change aussi la forme des cadres (forme), l'étiquette des noms (etiquette),
     le bandeau du bas (bandeau), le fond (fond, deco) et la casse des titres (casse). */
  jt: {
    nom: 'Journal télé', desc: 'Façon JT : bleu nuit, grand bandeau en bas, rouge direct.',
    bg: '#071226', bg2: '#12305f', accent: '#E11D2E', accent2: '#3B82F6', text: '#ffffff', muted: '#a9b8d4',
    fontTitle: 'Barlow Condensed', fontBody: 'Barlow', deco: 'monde', forme: 'net', etiquette: 'bas', bandeau: 'barre'
  },
  retro: {
    nom: 'Rétro 80', desc: 'Synthwave : soleil couchant et grille néon.',
    bg: '#12021f', bg2: '#3b0a57', accent: '#FF2E97', accent2: '#21E6F0', text: '#ffffff', muted: '#c9a7e8',
    fontTitle: 'Audiowide', fontBody: 'Inter', deco: 'grille', forme: 'neon', etiquette: 'plein', bandeau: 'ligne', fond: 'horizon'
  },
  vaisseau: {
    nom: 'Vaisseau', desc: 'Passerelle de vaisseau : affichage tête haute, angles coupés.',
    bg: '#03121a', bg2: '#0a2c3a', accent: '#22D3EE', accent2: '#F59E0B', text: '#e6fbff', muted: '#7fb4c2',
    fontTitle: 'Orbitron', fontBody: 'Rajdhani', deco: 'hud', forme: 'biseau', etiquette: 'plein', bandeau: 'boite'
  },
  cosmos: {
    nom: 'Cosmos', desc: 'Ciel étoilé, titres larges et fins.',
    bg: '#04040c', bg2: '#141433', accent: '#B9A6FF', accent2: '#4f46e5', text: '#f3f1ff', muted: '#9c98c4',
    fontTitle: 'Michroma', fontBody: 'Inter', deco: 'etoiles', forme: 'doux', etiquette: 'ligne', bandeau: 'centre', fond: 'uni'
  },
  terminal: {
    nom: 'Terminal', desc: 'Écran de hacker : vert sur noir, police machine.',
    bg: '#020603', bg2: '#06170b', accent: '#39FF7A', text: '#d6ffe3', muted: '#5fae79',
    fontTitle: 'VT323', fontBody: 'IBM Plex Mono', deco: 'scan', forme: 'ecran', etiquette: 'console', bandeau: 'ligne'
  },
  arcade: {
    nom: 'Arcade', desc: 'Borne de jeu rétro : pixels et gros scores.',
    bg: '#0d0221', bg2: '#261447', accent: '#FFE600', accent2: '#00E5FF', text: '#ffffff', muted: '#a99bd6',
    fontTitle: 'Press Start 2P', fontBody: 'Inter', deco: 'pixels', forme: 'pixel', etiquette: 'pixel', bandeau: 'classique', fond: 'uni'
  },
  manga: {
    nom: 'Manga', desc: 'Lignes de vitesse, noir, blanc et rouge.',
    bg: '#0a0a0a', bg2: '#1c1c1c', accent: '#ff1f3d', text: '#ffffff', muted: '#b5b5b5',
    fontTitle: 'Dela Gothic One', fontBody: 'Inter', deco: 'vitesse', forme: 'incline', etiquette: 'plein', bandeau: 'etiquette', fond: 'uni'
  },
  pop: {
    nom: 'Pop art', desc: 'Jaune vif et traits noirs épais, comme une case de BD.',
    bg: '#ffd93b', bg2: '#ffb703', accent: '#e4002b', text: '#111111', muted: '#5a4a00',
    fontTitle: 'Bungee', fontBody: 'Inter', deco: 'rayons', forme: 'dur', etiquette: 'plein', bandeau: 'etiquette', fond: 'uni'
  },
  western: {
    nom: 'Western', desc: 'Affiche de saloon : bois, cuir et lettres à empattements.',
    bg: '#1c0f07', bg2: '#4a2710', accent: '#E2A64B', text: '#f3e2c4', muted: '#b89a72',
    fontTitle: 'Rye', fontBody: 'Inter', deco: 'papier', forme: 'photo', etiquette: 'plein', bandeau: 'classique', fond: 'lineaire'
  },
  fantasy: {
    nom: 'Fantasy', desc: 'Parchemin et enluminures, pour les grandes sagas.',
    bg: '#e8d9b8', bg2: '#d2bd90', accent: '#7a1f1f', text: '#2a1a0e', muted: '#6f5a3d',
    fontTitle: 'Almendra', fontBody: 'Inter', deco: 'parchemin', forme: 'photo', etiquette: 'ligne', bandeau: 'centre', casse: 'normal', fond: 'lineaire'
  },
  artdeco: {
    nom: 'Gala', desc: 'Art déco, émeraude et or : soirée de remise de prix.',
    bg: '#04160f', bg2: '#0d3a2a', accent: '#E3C16F', text: '#f6efd9', muted: '#9fb3a5',
    fontTitle: 'Poiret One', fontBody: 'Inter', deco: 'artdeco', forme: 'cadre', etiquette: 'ligne', bandeau: 'centre'
  },
  gazette: {
    nom: 'Gazette', desc: 'La une d\'un journal : papier, encre noire et filets.',
    bg: '#efeae0', bg2: '#e2dccd', accent: '#111111', accent2: '#b3261e', text: '#141414', muted: '#5d574c',
    fontTitle: 'Abril Fatface', fontBody: 'Inter', deco: 'colonnes', forme: 'net', etiquette: 'plein', bandeau: 'ligne', casse: 'normal', fond: 'uni'
  },
  pastel: {
    nom: 'Douceur', desc: 'Pastel et tout en rondeurs.',
    bg: '#fdeff4', bg2: '#e6e0ff', accent: '#ff6fa3', accent2: '#7c9cff', text: '#3a2a4a', muted: '#8a7a9a',
    fontTitle: 'Fredoka', fontBody: 'Nunito', deco: 'confettis', forme: 'doux', etiquette: 'capsule', bandeau: 'boite', casse: 'normal', fond: 'lineaire'
  },
  stade: {
    nom: 'Stade', desc: 'Soir de match : pelouse et tableau d\'affichage.',
    bg: '#062414', bg2: '#0f4a26', accent: '#C6FF3D', text: '#ffffff', muted: '#9cc4a7',
    fontTitle: 'Teko', fontBody: 'Barlow', deco: 'pelouse', etiquette: 'bas', bandeau: 'barre'
  },
  /* Thèmes en 3D : fond calculé par la carte graphique pendant le direct (fond3d) + intro et outro 3D par défaut */
  trailer3d: {
    nom: 'Bande-annonce 3D', desc: 'Faisceaux dans la brume, poussière, titre en métal.',
    bg: '#05070b', bg2: '#141018', accent: '#E8C36A', text: '#f6f1e6', muted: '#a39a86',
    fontTitle: 'Cinzel', fontBody: 'Inter', deco: 'aucun', fond3d: 'a', introStyle: 'bandeannonce', outroStyle: 'bandeannonce'
  },
  plateau3d: {
    nom: 'Plateau TV 3D', desc: 'Studio avec mur LED, sol qui brille, ouverture en lames.',
    bg: '#04060c', bg2: '#0d1630', accent: '#FFC21A', text: '#ffffff', muted: '#9fb0d0',
    fontTitle: 'Barlow Condensed', fontBody: 'Barlow', deco: 'aucun', fond3d: 'b', introStyle: 'plateau', outroStyle: 'plateau'
  },
  motion3d: {
    nom: 'Motion 3D', desc: 'Métal liquide irisé derrière du verre dépoli.',
    bg: '#07060d', bg2: '#1a1240', accent: '#FF4FA3', text: '#ffffff', muted: '#c2b6e0',
    fontTitle: 'Montserrat', fontBody: 'Inter', deco: 'aucun', fond3d: 'c', introStyle: 'motion', outroStyle: 'motion'
  },
  /* Thème « Désert » (fait pour la rétrospective Dune) : un seul désert en vraie 3D (js/fonds3d-desert.js) derrière l'intro, les caméras et l'outro */
  dune: {
    nom: 'Désert (façon Dune)', desc: 'En vraie 3D : on avance dans les dunes, le soleil descend au rythme du compte à rebours jusqu\'à l\'éclipse, nuit étoilée à la fin.',
    bg: '#0d0704', bg2: '#2b1408', accent: '#D9822B', accent2: '#F1C27D', text: '#f4e7d2', muted: '#b39a7d',
    fontTitle: 'Syncopate', fontBody: 'Inter', deco: 'aucun', fond3d: 'd', introStyle: 'desert', outroStyle: 'desert',
    pack: 'dune', plateau: 'mur'
  },
  /* Thèmes spéciaux (fêtes et grands soirs) */
  halloween: {
    nom: 'Halloween', desc: 'Pleine lune, brume orange et nuit violette.',
    bg: '#0a0612', bg2: '#2a1240', accent: '#FF7A1A', accent2: '#9B5CFF', text: '#fbf3ea', muted: '#b9a5c9',
    fontTitle: 'Creepster', fontBody: 'Inter', deco: 'halloween'
  },
  noel: {
    nom: 'Noël', desc: 'Neige qui tombe, rouge sapin et lumières dorées.',
    bg: '#06140f', bg2: '#0f3324', accent: '#E8323C', accent2: '#F2C14E', text: '#fffaf2', muted: '#a9c4b6',
    fontTitle: 'Mountains of Christmas', fontBody: 'Inter', deco: 'neige'
  },
  ceremonie: {
    nom: 'Cérémonie', desc: 'Soirée de remise de prix : projecteurs, tapis rouge, or.',
    bg: '#07050a', bg2: '#2a0d14', accent: '#E3C06B', accent2: '#B3122E', text: '#fbf6ea', muted: '#b3a78f',
    fontTitle: 'Italiana', fontBody: 'Inter', deco: 'ceremonie'
  }
};
/* Les thèmes rangés par catégorie, dans l'ordre de la galerie */
const CATEGORIES_THEMES = [
  { id: 'essentiels', nom: 'Essentiels', themes: ['minimal', 'studio', 'clair', 'pastel', 'neon'] },
  { id: '3d', nom: '3D', themes: ['dune', 'trailer3d', 'plateau3d', 'motion3d'] },
  { id: 'cinema', nom: 'Cinéma et séries', themes: ['cinema', 'bond', 'polar', 'horreur', 'western', 'fantasy', 'heros'] },
  { id: 'pop', nom: 'Pop culture', themes: ['arene', 'anime', 'manga', 'pop', 'arcade', 'retro', 'vaisseau', 'cosmos', 'terminal'] },
  { id: 'speciaux', nom: 'Spéciaux', themes: ['halloween', 'noel', 'ceremonie', 'artdeco', 'jt', 'gazette', 'stade'] }
];
function categorieDuTheme(id) { const c = CATEGORIES_THEMES.find(c => c.themes.includes(id)); return c ? c.id : 'essentiels'; }
// Polices fines en premier ; les plus grasses restent disponibles pour certains thèmes
/* Thèmes mis en avant dans la galerie ; les autres restent dans « Plus de thèmes » */
const GALERIE = ['minimal', 'studio', 'cinema', 'bond', 'neon', 'clair', 'jt', 'retro', 'vaisseau'];
/* L'ordre de toute la galerie (les thèmes mis en avant, puis les autres) */
const ORDRE_THEMES = [...GALERIE, 'cosmos', 'terminal', 'arcade', 'manga', 'pop', 'heros', 'anime', 'horreur', 'polar', 'western', 'fantasy', 'artdeco', 'arene', 'gazette', 'pastel', 'stade', 'halloween', 'noel', 'ceremonie', 'dune', 'trailer3d', 'plateau3d', 'motion3d'];
const FONTS = ['Outfit', 'Inter', 'Cormorant Garamond', 'Marcellus', 'Italiana', 'Cinzel', 'Josefin Sans', 'DM Serif Display',
  'Fraunces', 'Space Grotesk', 'Playfair Display', 'Cinzel Decorative', 'Bebas Neue', 'Oswald', 'Montserrat',
  'Special Elite', 'Creepster', 'Bangers', 'Luckiest Guy', 'Anton', 'Abril Fatface', 'Righteous',
  'Barlow Condensed', 'Teko', 'Poiret One', 'Almendra', 'Rye', 'Fredoka', 'Audiowide', 'Orbitron', 'Michroma', 'VT323', 'Bungee', 'Dela Gothic One', 'Press Start 2P', 'Mountains of Christmas', 'Syncopate'];
/* Certaines polices sont très larges ou très étroites : on ajuste la taille des titres, et leur graisse */
const ECHELLE_POLICES = { Syncopate: .7, 'Press Start 2P': .44, Michroma: .64, Orbitron: .76, Audiowide: .78, Bungee: .76, 'Dela Gothic One': .78, Rye: .84, Fredoka: .92,
  'Abril Fatface': .92, 'Barlow Condensed': 1.14, Teko: 1.22, VT323: 1.2 };
const POIDS_TITRE = { Syncopate: 400, 'Mountains of Christmas': 700, 'Barlow Condensed': 700, Orbitron: 700, Teko: 600, Fredoka: 600 };
const POIDS_POLICES = { Syncopate: '400;700', 'Mountains of Christmas': '400;700', 'Barlow Condensed': '500;600;700', Barlow: '400;500;600;700', 'IBM Plex Mono': '400;500;600', Orbitron: '500;700', Rajdhani: '500;600;700', Fredoka: '400;500;600', Nunito: '400;600;700', Teko: '400;500;600',
  Inter: '400;500;600;700', Outfit: '300;400;500;600', Montserrat: '500;700;800', 'Josefin Sans': '300;400;600',
  'Cormorant Garamond': '400;500;600', 'Space Grotesk': '400;500;600', Fraunces: '300;400;500' };

/* ---------- Affichage de l'interface : auto / sombre / clair, daltonien, contraste, taille ---------- */
const CLE_AFFICHAGE = 'studioSeb:affichage';
function lireAffichage() {
  try { return Object.assign({ mode: 'sombre', couleur: 'jaune', daltonien: false, contraste: false, taille: 'normal' }, JSON.parse(localStorage.getItem(CLE_AFFICHAGE) || '{}')); }
  catch (e) { return { mode: 'sombre', couleur: 'jaune', daltonien: false, contraste: false, taille: 'normal' }; }
}
function appliquerAffichage(a = lireAffichage()) {
  const r = document.documentElement;
  const clair = a.mode === 'clair' || (a.mode === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
  if (clair) r.dataset.mode = 'clair'; else delete r.dataset.mode;
  if (/^(bleu|gris|blanc)$/.test(a.couleur)) r.dataset.couleur = a.couleur; else delete r.dataset.couleur;     // jaune : la couleur d'origine
  if (a.daltonien) r.dataset.daltonien = ''; else delete r.dataset.daltonien;
  if (a.contraste) r.dataset.contraste = ''; else delete r.dataset.contraste;
  r.dataset.taille = /^(grand|tresgrand)$/.test(a.taille) ? a.taille : 'normal';
}
/* Bouton « Affichage » : petit menu avec les réglages, mémorisés dans ce navigateur */
function boutonAffichage(conteneur) {
  const box = document.createElement('div'); box.className = 'bouton-affichage';
  box.innerHTML = `<button type="button" title="Affichage : mode clair, sombre, daltonien…"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" stroke="none"/></svg><span>Affichage</span></button>
    <div class="affichage-pop" hidden role="dialog" aria-label="Affichage">
      <div class="titre-pop">Thème</div>
      <div class="af-themes" data-r="mode">
        <button type="button" data-v="auto"><i class="af-vue auto"><b></b><b></b></i>Auto</button>
        <button type="button" data-v="sombre"><i class="af-vue sombre"><b></b><b></b></i>Sombre</button>
        <button type="button" data-v="clair"><i class="af-vue clair"><b></b><b></b></i>Clair</button>
      </div>
      <div class="titre-pop">Couleur des boutons</div>
      <div class="couleurs" data-r="couleur"><button type="button" data-v="jaune" style="--c:#FFD21F" title="Jaune"><i></i>Jaune</button><button type="button" data-v="bleu" style="--c:#4DA3FF" title="Bleu"><i></i>Bleu</button><button type="button" data-v="gris" style="--c:#AEB6C2" title="Gris"><i></i>Gris</button><button type="button" data-v="blanc" style="--c:#ffffff"><i></i><span>Blanc</span></button></div>
      <div class="titre-pop">Taille du texte</div>
      <div class="af-tailles" data-r="taille"><button type="button" data-v="normal" title="Normale"><span style="font-size:13px">Aa</span>Normale</button><button type="button" data-v="grand" title="Grande"><span style="font-size:17px">Aa</span>Grande</button><button type="button" data-v="tresgrand" title="Très grande"><span style="font-size:21px">Aa</span>Très grande</button></div>
      <div class="af-options">
        <label class="af-inter"><span>Mode daltonien<small>Bleu et orange à la place du vert et du rouge</small></span><input type="checkbox" role="switch" data-r="daltonien"><i aria-hidden="true"></i></label>
        <label class="af-inter"><span>Contraste élevé<small>Textes plus nets, contours bien visibles</small></span><input type="checkbox" role="switch" data-r="contraste"><i aria-hidden="true"></i></label>
      </div>
    </div>`;
  const pop = box.querySelector('.affichage-pop');
  const maj = () => {
    const a = lireAffichage();
    pop.querySelectorAll('div[data-r]').forEach(sg => sg.querySelectorAll('button').forEach(b => { const oui = a[sg.dataset.r] === b.dataset.v; b.classList.toggle('actif', oui); b.setAttribute('aria-pressed', String(oui)); }));
    pop.querySelectorAll('input[data-r]').forEach(i => { i.checked = !!a[i.dataset.r]; });
    pop.querySelector('.couleurs [data-v=blanc] span').textContent = document.documentElement.dataset.mode === 'clair' ? 'Noir' : 'Blanc';     // sur fond clair, le blanc devient noir
  };
  const changer = (k, v) => { const a = lireAffichage(); a[k] = v; try { localStorage.setItem(CLE_AFFICHAGE, JSON.stringify(a)); } catch (e) { /* rien */ } appliquerAffichage(a); maj(); };
  pop.querySelectorAll('div[data-r] > button').forEach(b => b.onclick = () => changer(b.parentElement.dataset.r, b.dataset.v));
  pop.querySelectorAll('input[data-r]').forEach(i => i.onchange = () => changer(i.dataset.r, i.checked));
  box.firstElementChild.onclick = e => { e.stopPropagation(); pop.hidden = !pop.hidden; maj(); };
  document.addEventListener('click', e => { if (!box.contains(e.target)) pop.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { pop.hidden = true; box.firstElementChild.focus(); } });
  conteneur.appendChild(box);
  return box;
}
if (!/sortie\.html/.test(location.pathname)) {
  appliquerAffichage();
  if (window.matchMedia) matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => appliquerAffichage());
}

/* ---------- Outils ---------- */
function rnd(n = 8) {
  const a = 'abcdefghijkmnpqrstuvwxyz23456789';
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, x => a[x % a.length]).join('');
}
/* SHA-256 en calcul direct (synchrone), pour tirer la clé de la sortie OBS de celle de la régie.
   Même résultat que crypto.createHash('sha256') côté serveur. */
function sha256Hex(texte) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const o = new TextEncoder().encode(texte), n = ((o.length + 9 + 63) >> 6) << 6, m = new Uint8Array(n);
  m.set(o); m[o.length] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(n - 4, o.length * 8); dv.setUint32(n - 8, Math.floor(o.length / 0x20000000));
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Uint32Array(64);
  const r = (x, k) => (x >>> k) | (x << (32 - k));
  for (let i = 0; i < n; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = r(w[t - 15], 7) ^ r(w[t - 15], 18) ^ (w[t - 15] >>> 3), s1 = r(w[t - 2], 17) ^ r(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, j) => { H[j] = (H[j] + v) | 0; });
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
/* Clé de la sortie OBS : tirée de la clé de la régie, mais on ne peut pas revenir en arrière.
   Le lien OBS ne permet donc que de REGARDER le live : impossible d'en refaire un lien de régie.
   Même calcul que cleSortie() dans serveur/moteur.js. */
function cleSortie(cle) { return 'v' + sha256Hex('obseb-sortie-v1:' + cle).slice(0, 32); }
/* ---------- Signature des ordres de la régie ----------
   La régie signe chaque état qu'elle envoie (ECDSA P-256). Sa clé privée est tirée de la clé de la régie (k), donc la même
   sur tous tes ordinateurs, et ne quitte jamais la régie. Les liens invité et OBS portent la clé publique (&sg=…) :
   ils n'acceptent que les états signés par TA régie. Quelqu'un qui aurait le lien invité ne peut donc pas se faire passer
   pour l'animateur (même en prenant sa place dans la salle). Calcul de courbe fait ici en BigInt : aucun serveur, rien à payer. */
const P256 = {
  p: 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn,
  n: 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n,
  b: 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn,
  gx: 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n,
  gy: 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n
};
function p256Mod(a, m = P256.p) { const r = a % m; return r < 0n ? r + m : r; }
function p256Pow(b, e, m = P256.p) { let r = 1n; b = p256Mod(b, m); while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; }
function p256Fois(k) {
  // double-and-add en coordonnées jacobiennes (a = -3), une seule inversion à la fin
  const P = P256.p;
  const dbl = ([X, Y, Z]) => {
    if (Y === 0n) return [0n, 1n, 0n];
    const Z2 = Z * Z % P, M = 3n * (X - Z2) * (X + Z2) % P, Y2 = Y * Y % P, S = 4n * X * Y2 % P;
    const X3 = p256Mod(M * M - 2n * S), Y3 = p256Mod(M * (S - X3) - 8n * Y2 * Y2), Z3 = 2n * Y * Z % P;
    return [X3, Y3, Z3];
  };
  const add = (A, B) => {
    if (A[2] === 0n) return B; if (B[2] === 0n) return A;
    const [X1, Y1, Z1] = A, [X2, Y2, Z2] = B;
    const Z1s = Z1 * Z1 % P, Z2s = Z2 * Z2 % P, U1 = X1 * Z2s % P, U2 = X2 * Z1s % P, S1 = Y1 * Z2s * Z2 % P, S2 = Y2 * Z1s * Z1 % P;
    if (U1 === U2) return S1 === S2 ? dbl(A) : [0n, 1n, 0n];
    const H = p256Mod(U2 - U1), R = p256Mod(S2 - S1), H2 = H * H % P, H3 = H2 * H % P;
    const X3 = p256Mod(R * R - H3 - 2n * U1 * H2), Y3 = p256Mod(R * (U1 * H2 - X3) - S1 * H3), Z3 = H * Z1 * Z2 % P;
    return [X3, Y3, Z3];
  };
  let R = [0n, 1n, 0n], G = [P256.gx, P256.gy, 1n];
  while (k > 0n) { if (k & 1n) R = add(R, G); G = dbl(G); k >>= 1n; }
  const zi = p256Pow(R[2], P - 2n), zi2 = zi * zi % P;
  return { x: R[0] * zi2 % P, y: R[1] * zi2 % P * zi % P };
}
const octetsDe = (n, l = 32) => { const o = new Uint8Array(l); for (let i = l - 1; i >= 0; i--) { o[i] = Number(n & 255n); n >>= 8n; } return o; };
const nombreDe = o => o.reduce((a, x) => (a << 8n) | BigInt(x), 0n);
const b64uOctets = o => btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const octetsB64u = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)), c => c.charCodeAt(0));
const cachesSig = new Map();
function cleSignature(cle) {
  if (!cle || typeof BigInt !== 'function') return null;
  if (cachesSig.has(cle)) return cachesSig.get(cle);
  const h = sha256Hex('obseb-signature-v1:' + cle);
  const d = BigInt('0x' + h) % (P256.n - 1n) + 1n;
  const { x, y } = p256Fois(d);
  const pub = new Uint8Array(33); pub[0] = 2 + Number(y & 1n); pub.set(octetsDe(x), 1);   // point compressé : 44 caractères dans le lien
  const r = { jwk: { kty: 'EC', crv: 'P-256', d: b64uOctets(octetsDe(d)), x: b64uOctets(octetsDe(x)), y: b64uOctets(octetsDe(y)), ext: false }, pub: b64uOctets(pub) };
  cachesSig.set(cle, r);
  return r;
}
let clePriveeSig = null;
async function signerEtat(cle, texte) {
  if (!crypto.subtle) return null;
  if (!clePriveeSig) { const c = cleSignature(cle); if (!c) return null; clePriveeSig = crypto.subtle.importKey('jwk', c.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); }
  const k = await clePriveeSig;
  return b64uOctets(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(texte))));
}
/* Côté invité et OBS : la clé publique du lien (&sg=), ou null pour un ancien lien sans signature */
const SIG_LIEN = (() => { try { const t = hashParams().get('sg'); return t && /^[\w-]{44}$/.test(t) ? t : null; } catch (e) { return null; } })();
let clePubliqueSig = null;
function importerPublique(t) {
  const o = octetsB64u(t); if (o.length !== 33 || (o[0] !== 2 && o[0] !== 3)) return Promise.resolve(null);
  const x = nombreDe(o.slice(1)), P = P256.p;
  let y = p256Pow(p256Mod(x * x * x - 3n * x + P256.b), (P + 1n) / 4n);
  if (Number(y & 1n) !== (o[0] & 1)) y = P - y;
  const brut = new Uint8Array(65); brut[0] = 4; brut.set(octetsDe(x), 1); brut.set(octetsDe(y), 33);
  return crypto.subtle.importKey('raw', brut, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']).catch(() => null);
}
/* Rend l'état si la signature est bonne (ou si le lien n'en demande pas), sinon null */
async function etatVerifie(dataReceived, canal) {
  const sg = dataReceived && dataReceived.studioSebSigne;
  if (!SIG_LIEN) {
    if (sg && typeof sg.d === 'string') { try { return JSON.parse(sg.d); } catch (e) { return null; } }
    return dataReceived ? dataReceived[canal] || null : null;
  }
  if (!sg || typeof sg.d !== 'string' || typeof sg.s !== 'string' || sg.d.length > 2000000) return null;
  if (!clePubliqueSig) clePubliqueSig = importerPublique(SIG_LIEN);
  const k = await clePubliqueSig; if (!k) return null;
  let ok = false;
  try { ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, octetsB64u(sg.s), new TextEncoder().encode(sg.d)); } catch (e) { ok = false; }
  if (!ok) return null;
  try { return JSON.parse(sg.d); } catch (e) { return null; }
}
function slug(s, max = 12) {
  return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '').slice(0, max) || 'invite';
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function b64e(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64d(str) {
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
}
function hashParams() {
  return new URLSearchParams(location.hash.replace(/^#/, ''));
}
/* ---------- Visuel du live (thème, titre) : la régie le change avant le direct ----------
   La sortie OBS et les invités ont le visuel dans leur lien. Quand la régie le change, elle envoie sa version
   (etat.visuel) ; une page qui a une autre version se recharge toute seule avec le nouveau visuel.
   Les images importées depuis le PC (data:) ne voyagent pas : elles sont remplacées par « local:<empreinte> »
   et chaque page garde la sienne si l'empreinte est la même. */
function empreinteTexte(t) { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length.toString(36); }
function jsonTrie(o) {
  if (Array.isArray(o)) return '[' + o.map(jsonTrie).join(',') + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + jsonTrie(o[k])).join(',') + '}';
  return JSON.stringify(o === undefined ? null : o);
}
/* ----- Les textes de l'intro et de l'outro : modifiables dans le panneau Visuel (session.textes) -----
   Une case vide = le texte par défaut ci-dessous. */
/* Le logo MESA (le M au sommet plat), dessiné à la couleur du texte : il prend les couleurs du thème.
   C'est le logo par défaut d'un live tant qu'on n'a mis ni image ni texte de logo. */
const MESA_M = '<svg class="mesa-m" viewBox="0 0 32 32" aria-label="MESA" role="img"><path d="M8 23.5V9.5h4.2L16 15.6l3.8-6.1H24v14" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const logoHTML = t => t.logo ? `<img src="${esc(t.logo)}" alt="">` : (t.logoTexte ? esc(t.logoTexte) : MESA_M);

const TEXTES_DEFAUT = {
  introSur: 'Le live commence dans un instant', introInfo: 'Installe-toi, on arrive', introCompte: 'Début du live dans',
  introAvec: 'avec', introParti: "C'est parti", introBandeau: 'À suivre',
  finSur: "Merci d'avoir regardé", finInfo: 'Abonne-toi pour ne rien rater', finBandeau: 'Abonne-toi',
  finPresente: 'Présenté par', finAvec: 'Avec', finRetrouve: 'Retrouve-nous', finAdieu: 'À très vite', finTypo: 'Merci'
};
function texteDe(s, k) {
  const v = s && s.textes && typeof s.textes[k] === 'string' ? s.textes[k].trim() : '';
  return v || TEXTES_DEFAUT[k] || '';
}
function visuelDe(s) {
  const t = {};
  for (const [k, v] of Object.entries((s && s.theme) || {})) t[k] = typeof v === 'string' && v.startsWith('data:') ? 'local:' + empreinteTexte(v) : v;
  const o = { theme: t, titre: (s && s.titre) || '', hote: (s && s.hote) || '', handle: (s && s.handle) || '' };
  if (s && s.textes && Object.keys(s.textes).length) o.textes = s.textes;
  return { v: empreinteTexte(jsonTrie(o)), o };
}
function queryParams() {
  return new URLSearchParams(location.search);
}

/* ---------- Session ----------
   Une session = un live. Tout est dans le lien (aucun serveur) :
   { v, titre, hote, handle, room, theme:{preset,...surcharges} } */
/* Sécurité : le nom de la salle est tiré de la clé de la régie (PBKDF2, 100 000 tours ; même calcul dans serveur/moteur.js).
   Le serveur peut ainsi vérifier que c'est bien l'animateur, sans rien retenir, et personne ne peut lui prendre sa place. */
async function salleDepuisCle(cle) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(cle), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode('obseb-salle-v1'), iterations: 100000, hash: 'SHA-256' }, base, 96));
  const a = 'abcdefghijkmnpqrstuvwxyz23456789';
  return 'sebk' + Array.from(bits, x => a[x % 32]).join('');
}
function nouvelleSession(titre, preset = 'minimal') {
  return {
    v: 1, titre: titre ?? 'Mon live', hote: identiteRetenue().hote, handle: identiteRetenue().handle, limite: 0,   // jamais d'arrêt tout seul par défaut (le live DUNE du 20/12 le rappelle : rien ne doit couper sans toi)
    room: 'sebcs' + rnd(10), theme: { preset }, cree: Date.now()
  };
}
/* ----- Un live programmé : sa date en clair, le temps qu'il reste, et le rendez-vous pour l'agenda ----- */
function quandTexte(ts) {
  const d = new Date(ts), j = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return j.charAt(0).toUpperCase() + j.slice(1) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
function dansTexte(ts) {
  const min = Math.round((ts - Date.now()) / 60000);
  if (min < -10) return 'heure dépassée';
  if (min <= 5) return 'c\'est l\'heure';
  if (min < 60) return `dans ${min} min`;
  const jour = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const jours = Math.round((jour(ts) - jour(Date.now())) / 86400000);
  if (jours === 0) return `aujourd'hui, dans ${Math.round(min / 60)} h`;
  return jours === 1 ? 'demain' : `dans ${jours} jours`;
}
function telechargerAgenda(session, lien) {
  if (!session.debut) return;
  const z = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const echap = s => String(s).replace(/([\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const plier = l => l.match(/.{1,72}/g).join('\r\n ');          // une ligne d'agenda ne dépasse pas 75 caractères
  const fin = session.debut + Math.min(session.limite || 120, 240) * 60000;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MESA//Live//FR', 'BEGIN:VEVENT', `UID:${session.room}@obseb`, `DTSTAMP:${z(Date.now())}`,
    `DTSTART:${z(session.debut)}`, `DTEND:${z(fin)}`, `SUMMARY:${echap('Live : ' + session.titre)}`,
    `DESCRIPTION:${echap('Avec ' + session.hote + (lien ? '\nTon lien : ' + lien : ''))}`, lien ? `URL:${lien}` : '',
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Le live commence dans 15 minutes', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']
    .filter(Boolean).map(plier).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `live-${slug(session.titre, 30) || 'obseb'}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
/* Un code QR en SVG (js/vendor/qrcode.js). Vide si le texte est trop long pour un code. */
function svgQR(texte, niveau = 'M') {
  if (typeof qrcode !== 'function' || !texte) return '';
  let q;
  try { q = qrcode(0, niveau); q.addData(String(texte)); q.make(); } catch (e) { return ''; }
  const n = q.getModuleCount(), m = 2;       // marge blanche de 2 cases : la carte blanche autour fait le reste
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!q.isDark(r, c)) continue;
    let l = 1; while (c + l < n && q.isDark(r, c + l)) l++;      // les cases voisines sont dessinées d'un seul trait
    d += `M${c + m} ${r + m}h${l}v1h-${l}z`; c += l - 1;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="Code QR"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
function lireSession() {
  const s = hashParams().get('s');
  if (!s) return null;
  try { return b64d(s); } catch (e) { console.error('Lien de session illisible', e); return null; }
}
function themeComplet(session) {
  const t = session.theme || {};
  return Object.assign({}, THEMES[t.preset] || THEMES.minimal, t);
}
function baseUrl() {
  return location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
}
/* Images importées depuis le PC : gardées dans le lien OBS et la régie, retirées du lien invités (trop long à partager) */
function sansImagesLocales(session) {
  const t = Object.assign({}, session.theme);
  for (const k of Object.keys(t)) if (typeof t[k] === 'string' && t[k].startsWith('data:')) delete t[k];
  return Object.assign({}, session, { theme: t });
}
function liens(session, cle) {
  const s = b64e(session);
  const sInvite = b64e(sansImagesLocales(session));
  const kv = cleSortie(cle);
  const sig = cleSignature(cle), sg = sig ? `&sg=${sig.pub}` : '';
  return {
    regie: `${baseUrl()}regie.html#s=${s}&k=${cle}`,
    invite: `${baseUrl()}invite.html#s=${sInvite}${sg}`,
    // la sortie (OBS) porte seulement la clé de LECTURE (kv) : elle peut regarder les coulisses sans être vue,
    // mais quelqu'un qui voit ce lien à l'écran ne peut pas en tirer la régie
    sortie: `${baseUrl()}sortie.html#s=${s}&kv=${kv}${sg}`,
    vertical: `${baseUrl()}sortie.html?format=vertical#s=${s}&kv=${kv}${sg}`,
    // « Je garde mon OBS » : les caméras seules, sur fond transparent
    cameras: `${baseUrl()}sortie.html?decor=0#s=${s}&kv=${kv}${sg}`,
    camerasVertical: `${baseUrl()}sortie.html?decor=0&format=vertical#s=${s}&kv=${kv}${sg}`
  };
}
const idHote = s => s.room + '_seb';
const idCam = (s, n) => s.room + '_cam' + n;             // tes autres caméras, branchées sur ce PC : 2 à 4
const estCamLocale = id => /_cam\d$/.test(id);
const estCamDistante = id => /_rc_[a-z0-9]{6}$/.test(id);   // caméra à distance (téléphone, autre PC)
const estMaCamera = id => /_seb$/.test(id) || estCamLocale(id) || estCamDistante(id);
/* Scènes où l'on voit les caméras */
const sceneCameras = sc => sc === 'live' || sc === 'partage' || sc === 'watch';
const idEcran = (s, n = 1) => s.room + '_ecran' + n;   // tes partages d'écran : 1 à 4
const estEcran = id => /_ecran\d$|ecr$/.test(id);
/* Invités de test : de faux invités avec une fausse caméra dessinée, pour voir les scènes quand on est seul (1 à 4) */
const idFaux = (s, n) => s.room + '_test' + n;
const estFaux = id => /_test[1-4]$/.test(id);
const NOMS_FAUX = ['Elsa', 'Margaux', 'Inès', 'Yanis'];
const fauxNumero = id => +String(id).slice(-1);
const imageFaux = id => personnage([2, 0, 4, 1][(fauxNumero(id) - 1) % 4], true);   // un personnage différent par invité de test

/* ---------- Thème -> page ---------- */
function appliquerTheme(theme, el = document.documentElement) {
  const v = {
    '--bg': theme.bg, '--bg2': theme.bg2, '--accent': theme.accent, '--text': theme.text,
    '--muted': theme.muted, '--font-title': `'${theme.fontTitle}', Impact, sans-serif`,
    '--font-body': `'${theme.fontBody}', Arial, sans-serif`
  };
  for (const k in v) el.style.setProperty(k, v[k]);
  el.style.setProperty('--bg-image', theme.bgImage ? `url("${theme.bgImage}")` : 'none');
  el.dataset.deco = theme.deco || 'minimal';
  // fond clair : pas d'ombres sombres ni de vignette
  const m = /^#?([0-9a-f]{6})$/i.exec(theme.bg || '');
  const lum = m ? (parseInt(m[1].slice(0, 2), 16) * 299 + parseInt(m[1].slice(2, 4), 16) * 587 + parseInt(m[1].slice(4, 6), 16) * 114) / 255000 : 0;
  if (lum > 0.6) el.dataset.clair = ''; else delete el.dataset.clair;
  // forme des cadres, étiquette des noms, bandeau, casse des titres, style de fond
  el.dataset.forme = theme.forme || 'arrondi'; el.dataset.etiquette = theme.etiquette || 'barre'; el.dataset.bandeau = theme.bandeau || 'classique';
  el.dataset.casse = theme.casse || 'maj'; el.dataset.fond = theme.fond || 'radial';
  const ma = /^#?([0-9a-f]{6})$/i.exec(theme.accent || '');
  const lumA = ma ? (parseInt(ma[1].slice(0, 2), 16) * 299 + parseInt(ma[1].slice(2, 4), 16) * 587 + parseInt(ma[1].slice(4, 6), 16) * 114) / 255000 : 0;
  el.style.setProperty('--sur-accent', lumA > 0.6 ? '#111111' : '#ffffff');
  el.style.setProperty('--accent2', theme.accent2 || theme.accent);
  el.style.setProperty('--kt', ECHELLE_POLICES[theme.fontTitle] || 1);
  el.style.setProperty('--pt', POIDS_TITRE[theme.fontTitle] || 400);
  el.dataset.pack = theme.pack || '';
  el.dataset.plateau = plateauDe(theme);
  el.dataset.logo = /^(hg|hd|bg|bd)$/.test(theme.logoPlace) ? theme.logoPlace : 'bg';   // coin où se pose le logo
  chargerPolices([theme.fontTitle, theme.fontBody]);
  if (theme.pack) chargerPack(theme.pack, false);
}
/* Pack de thème : un dossier packs/<nom>/ avec pack.css (et pack.js pour les animations) */
function chargerPack(nom, avecJs) {
  const n = String(nom).replace(/[^a-z0-9-]/gi, '');
  if (!document.getElementById('pack-css-' + n)) {
    const l = document.createElement('link');
    l.id = 'pack-css-' + n; l.rel = 'stylesheet'; l.href = `packs/${n}/pack.css`;
    document.head.appendChild(l);
  }
  if (avecJs && !document.getElementById('pack-js-' + n)) {
    const sc = document.createElement('script');
    sc.id = 'pack-js-' + n; sc.src = `packs/${n}/pack.js`;
    document.body.appendChild(sc);
  }
}
function chargerPolices(liste) {
  const fams = [...new Set(liste.filter(Boolean))];
  const id = 'gf-' + fams.join('-').replace(/\s/g, '');
  if (document.getElementById(id)) return;
  const l = document.createElement('link');
  l.id = id; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?' +
    fams.map(f => 'family=' + f.replace(/ /g, '+') + (POIDS_POLICES[f] ? ':wght@' + POIDS_POLICES[f] : '')).join('&') + '&display=swap';
  document.head.appendChild(l);
}

/* ---------- Transport vidéo : serveur MESA (LiveKit) ou vdo.ninja ----------
   Avec un serveur MESA dans la session (session.serveur), les fenêtres vidéo passent par lk.html,
   qui parle le même langage que vdo.ninja et y bascule tout seul si le serveur ne répond pas. */
function transportSession() {
  const s = (typeof lireSession === 'function' && location.hash.includes('s=')) ? lireSession() : null;
  return s && s.serveur ? { serveur: s.serveur } : null;
}
/* Anti-bruit : 'doux' (réduction de bruit normale du navigateur + gain automatique : les voix faibles restent),
   'fort' (en plus, isolation de la voix de Chrome/Edge : pour une pièce bruyante, peut avaler une voix très basse),
   'aucun' (son brut, pour un casque et un bon micro). Anciennes valeurs : case cochée = doux, décochée = aucun. */
/* Webcam sombre : lumière moyenne mesurée (0 à 1) -> facteur d'éclaircissement (1 = rien, 1,8 au plus).
   On ne touche à rien au-dessus de 0,32 (une image normale) ; on vise 0,42 sans jamais pousser au point de tout griser. */
function facteurEclat(lum) {
  if (!(lum > 0.02) || lum >= 0.32) return 1;
  return Math.round(Math.min(1.8, 0.42 / lum) * 20) / 20;
}
const facteurEclatSur = v => { v = +v; return v > 1 ? Math.min(1.8, Math.round(v * 20) / 20) : 1; };
const filtreEclat = f => f > 1 ? `brightness(${f}) contrast(${(1 + (f - 1) * 0.12).toFixed(3)}) saturate(${(1 + (f - 1) * 0.15).toFixed(3)})` : '';
function niveauAntibruit(v, defaut = 'doux') {
  if (v === 'doux' || v === 'fort' || v === 'aucun') return v;
  if (v === true) return 'doux';
  if (v === false) return 'aucun';
  return defaut;
}
const texteAntibruit = v => ({ doux: 'anti-bruit doux', fort: 'anti-bruit fort' })[niveauAntibruit(v, 'aucun')] || '';
function vdo(params) {
  const t = transportSession();
  const p = Object.assign({}, params);
  /* Effets de l'invité, calculés dans son navigateur (aucun serveur) : flou = 'leger' | 'fort', antibruit = 'doux' | 'fort' | 'aucun'.
     Le serveur MESA (lk.html) lit flou / antibruit tels quels ; vdo.ninja a ses propres mots pour la même chose. */
  // gain : micro amplifié à la source (en %, 100 = normal) ; seulement au-dessus de 100, le reste se règle par le volume
  if (t || !(+p.gain > 100)) delete p.gain; else p.gain = String(Math.min(300, Math.round(+p.gain)));
  if (!t) {
    const flou = p.flou, antibruit = p.antibruit, cadrage = p.cadrage;
    delete p.flou; delete p.antibruit; delete p.cadrage;
    if (cadrage && !flou) p.autofacecrop = true;   // cadrage automatique sur le visage, calculé chez la personne (détecteur de visage du navigateur ou MediaPipe)
    if (flou === 'leger') p.effects = '3';        // flou d'arrière-plan de vdo.ninja (MediaPipe)
    else if (flou === 'fort') p.effects = '3a';   // le même, plus appuyé
    const nb = niveauAntibruit(antibruit, 'aucun');
    if (nb === 'fort') {
      p.denoise = '1'; p.isolation = '1';   // réduction de bruit + isolation de la voix de Chrome/Edge
      // porte de bruit, comme le filtre d'OBS : quand on ne parle pas, le micro est coupé (bruit de fond, bruits de bouche).
      // noisegatesettings = volume quand c'est fermé (0 = rien), seuil, temps de maintien en ms (la fin des phrases n'est pas coupée)
      p.noisegate = '1'; p.noisegatesettings = '0,25,500';
    }
    // 'doux' : rien à ajouter, la réduction de bruit et le gain automatique du navigateur sont déjà actifs
  }
  if (t) {
    p.lk = t.serveur;
    // l'animateur (sa caméra, ses écrans, sa régie, sa sortie OBS) prouve qui il est avec la clé de la régie ;
    // l'aperçu d'un invité dit pour qui il regarde (le serveur vérifie que cet invité a bien été admis)
    // la sortie OBS regarde avec sa clé de lecture (kv), qui ne donne aucun droit de régie
    const h = hashParams(), k = h.get('k'), kv = h.get('kv'), moi = h.get('moi');
    if (k && (!p.push || /_(seb|ecran\d|cam\d)$/.test(p.push))) p.cle = k;
    else if (kv && !p.push) p.vue = kv;
    else if (moi && !p.push) p.pour = moi;
  }
  const parts = [];
  for (const [k, val] of Object.entries(p)) {
    if (val === false || val === null || val === undefined) continue;
    // une valeur vide (« label= » quand le live n'a pas de nom d'animateur) fait tomber vdo.ninja sur sa page d'accueil :
    // la caméra restait bloquée sur « Démarrage… » (vu en vrai le 20/12). Vide = paramètre absent.
    if (val === '' && !t) continue;
    parts.push(val === true ? k : `${k}=${encodeURIComponent(val)}`);
  }
  return (t ? baseUrl() + 'lk.html' : VDO) + '?' + parts.join('&');
}
/* Publier sa caméra dans la salle (invité ou hôte). */
/* La même demande pour TOUTES les caméras, sans rien supposer de l'appareil : quality=0, « du 1080p si tu peux ».
   La salle essaie le 1080p et, si la caméra refuse, redescend toute seule (720p, puis 360p…). Vérifié le 17/11 avec
   six fausses caméras (4K, 1080p, capteur large, webcam 720p, vieille 640 x 480, 4/3) : chacune démarre, au mieux
   de ce qu'elle sait faire.
   JAMAIS de width / height ni de qualité choisie d'après une mesure : imposés, ils bloquent la caméra qui ne sait
   pas les faire (panne du 17/11 au matin) ; devinés, ils brident celle qui sait faire mieux. */
/* Relais vidéo (bêta, gratuit, service Meshcast de VDO.Ninja) : la vidéo de chaque personne part une seule fois vers un serveur,
   qui la redistribue (régie, OBS, autres invités) ; le son reste en direct, plus rapide. Allumé par l'animateur, suivi par tous. */
var RELAIS_VIDEO = false;
function urlPublier(session, streamId, label, opts = {}) {
  if (RELAIS_VIDEO && !transportSession() && opts.vd !== '0' && !opts.datamode) opts = Object.assign({ meshcast: 'video' }, opts);
  return vdo(Object.assign({
    room: session.room, push: streamId, label, webcam: true, quality: 0, ln: 'fr',
    novideo: true,          // ne reçoit pas la vidéo des autres (économise la connexion)
    cleanish: true,
    nocontrols: true       // pas de barre de lecture vdo.ninja qui clignote sur l'image au branchement (téléphone)
  }, opts));
}
/* Regarder un seul flux (programme, vignettes de régie, aperçu invité). */
function urlVoir(session, streamId, opts = {}) {
  return vdo(Object.assign({
    room: session.room, view: streamId, scene: true, cleanoutput: true, cover: true,
    ln: 'fr', transparent: true
  }, opts));
}
const IFRAME_ALLOW = 'camera *; microphone *; autoplay *; display-capture *; fullscreen *; encrypted-media *';

/* Envoie un ordre à une iframe vdo.ninja */
function ordre(iframe, msg) {
  try { iframe?.contentWindow?.postMessage(msg, '*'); } catch (e) { /* iframe pas prête */ }
}
/* Volume voulu dans le live (0 à 2) → gain du micro à la source, en % (100 = normal, jamais en dessous) */
function gainVoulu(v) { v = +v; return v > 1 ? Math.min(200, Math.round(v * 20) * 5) : 100; }
function niveauSonore(data) {
  // data.loudness peut être un nombre ou un objet {streamID: niveau}
  const l = data.loudness;
  if (typeof l === 'number') return l;
  if (l && typeof l === 'object') return Math.max(0, ...Object.values(l).map(Number).filter(n => !isNaN(n)));
  return 0;
}

/* ---------- Mises en page (scène 1920x1080) ---------- */
const SCENE_W = 1920, SCENE_H = 1080;
const ZONE = { x: 70, y: 70, w: 1780, h: 790 };   // zone vidéo (laisse la place au bandeau)

function grilleCols(n) {
  if (n <= 1) return [1, 1];
  if (n === 2) return [2, 1];
  if (n <= 4) return [2, 2];
  if (n <= 6) return [3, 2];
  if (n <= 9) return [3, 3];
  if (n <= 12) return [4, 3];
  if (n <= 16) return [4, 4];
  return [5, 4];   // jusqu'à 20 : la formule Entreprises en annonce 18
}
/* Rectangle 16:9 le plus grand qui tient dans (w,h), centré */
function fit169(x, y, w, h) {
  let rw = w, rh = w * 9 / 16;
  if (rh > h) { rh = h; rw = h * 16 / 9; }
  return { x: x + (w - rw) / 2, y: y + (h - rh) / 2, w: rw, h: rh };
}
function calculerDisposition(layout, ids, focus, zone = ZONE, gap = 22) {
  const r = {};
  const n = ids.length;
  if (!n) return r;
  if (layout === 'solo') {
    const id = ids.includes(focus) ? focus : ids[0];
    r[id] = fit169(zone.x, zone.y, zone.w, zone.h);
    return r;
  }
  if (layout === 'interview' && n >= 2) {
    const grandW = (zone.w - gap) * 0.7;
    r[ids[0]] = fit169(zone.x, zone.y, grandW, zone.h);
    const reste = ids.slice(1);
    const colX = zone.x + grandW + gap, colW = zone.w - grandW - gap;
    const nc = reste.length > 4 ? 2 : 1, nr = Math.ceil(reste.length / nc);
    const cw = (colW - gap * (nc - 1)) / nc, cellH = (zone.h - gap * (nr - 1)) / nr;
    reste.forEach((id, i) => { r[id] = fit169(colX + (i % nc) * (cw + gap), zone.y + Math.floor(i / nc) * (cellH + gap), cw, cellH); });
    return r;
  }
  // grille (par défaut) : rangées centrées, dernière rangée centrée
  const [cols, rows] = grilleCols(n);
  const cellW = (zone.w - gap * (cols - 1)) / cols;
  const cellH = (zone.h - gap * (rows - 1)) / rows;
  const t = fit169(0, 0, cellW, cellH);
  const totalH = rows * t.h + (rows - 1) * gap;
  const y0 = zone.y + (zone.h - totalH) / 2;
  ids.forEach((id, i) => {
    const row = Math.floor(i / cols);
    const dansRangee = row === rows - 1 ? n - row * cols : cols;
    const col = i - row * cols;
    const largeur = dansRangee * t.w + (dansRangee - 1) * gap;
    const x0 = zone.x + (zone.w - largeur) / 2;
    r[id] = { x: x0 + col * (t.w + gap), y: y0 + row * (t.h + gap), w: t.w, h: t.h };
  });
  return r;
}
/* ---------- Plateau « mur » : la signature du studio ----------
   Un seul écran partagé au lieu de cartes flottantes : les caméras remplissent toute la zone, collées les unes
   aux autres par un joint fin (elles sont recadrées, jamais déformées), et chaque rangée occupe toute la largeur.
   C'est le plateau de tous les thèmes qui n'ont pas de cadre à eux (forme, pack). */
const ZONE_MUR = { x: 70, y: 70, w: 1780, h: 826 };   // descend jusqu'au socle du titre, qui s'y colle
const JOINT_MUR = 6;
const plateauDe = theme => theme.plateau || (theme.forme || theme.pack ? 'cartes' : 'mur');   // un thème qui dessine ses propres cadres les garde
/* Combien de caméras par rangée : le découpage où la caméra la plus recadrée l'est le moins
   (une image trop large coupe les têtes : elle compte un peu plus qu'une image trop étroite) */
function rangeesMur(n, w, h, gap) {
  let mieux = null;
  for (let R = 1; R <= n; R++) {
    const base = Math.floor(n / R), plus = n % R, ch = (h - gap * (R - 1)) / R;
    const rangs = Array.from({ length: R }, (_, i) => base + (i >= R - plus ? 1 : 0));   // les rangées les moins pleines en haut : toi en plus grand
    const pire = Math.max(...rangs.map(k => {
      const ratio = (w - gap * (k - 1)) / k / ch;
      return ratio > 16 / 9 ? Math.log(ratio / (16 / 9)) * 1.3 : Math.log(16 / 9 / ratio);
    }));
    if (!mieux || pire < mieux.pire - 1e-9) mieux = { rangs, pire };
  }
  return mieux.rangs;
}
function mosaique(ids, zone, gap) {
  const r = {};
  if (!ids.length) return r;
  const rangs = rangeesMur(ids.length, zone.w, zone.h, gap);
  const ch = (zone.h - gap * (rangs.length - 1)) / rangs.length;
  let i = 0;
  rangs.forEach((k, row) => {
    const cw = (zone.w - gap * (k - 1)) / k;
    for (let col = 0; col < k; col++) r[ids[i++]] = { x: zone.x + col * (cw + gap), y: zone.y + row * (ch + gap), w: cw, h: ch };
  });
  return r;
}
function dispositionMur(layout, ids, focus, zone, vertical = false, gap = JOINT_MUR) {
  const n = ids.length;
  if (!n) return {};
  if (layout === 'solo') return { [ids.includes(focus) ? focus : ids[0]]: { x: zone.x, y: zone.y, w: zone.w, h: zone.h } };
  // une grande image et les autres à côté : en interview, et à trois (trois colonnes couperaient les épaules)
  if (n >= 2 && (layout === 'interview' || (n === 3 && !vertical))) {
    const reste = ids.slice(1);
    if (vertical) {
      const hautH = Math.round((zone.h - gap) * 0.56);
      return Object.assign({ [ids[0]]: { x: zone.x, y: zone.y, w: zone.w, h: hautH } }, mosaique(reste, { x: zone.x, y: zone.y + hautH + gap, w: zone.w, h: zone.h - hautH - gap }, gap));
    }
    const grandW = Math.round((zone.w - gap) * 0.62);
    return Object.assign({ [ids[0]]: { x: zone.x, y: zone.y, w: grandW, h: zone.h } }, mosaique(reste, { x: zone.x + grandW + gap, y: zone.y, w: zone.w - grandW - gap, h: zone.h }, gap));
  }
  return mosaique(ids, zone, gap);
}

/* ---------- Les six cadrages ----------
   grille, interview, solo (plus haut) et trois autres : vedette (une personne en grand, les autres en bande dessous),
   incrust (une personne en plein cadre, les autres en médaillons posés dessus) et duel (deux personnes face à face,
   séparées par une diagonale). Une case peut porter `z` (elle passe au-dessus) et `pts` (son contour, en pixels
   depuis son coin : la sortie en fait une découpe). `mur` : caméras collées et recadrées ; sinon cartes 16:9. */
const CADRAGES = ['grille', 'interview', 'solo', 'vedette', 'incrust', 'duel'];
function dispositionCadrage(layout, ids, focus, zone, { vertical = false, mur = false } = {}) {
  const n = ids.length, gap = mur ? JOINT_MUR : vertical ? 18 : 22;
  const classique = l => vertical ? (mur ? dispositionMur(l, ids, focus, zone, true) : calculerDispositionV(l, ids, focus, zone))
    : (mur ? dispositionMur(l, ids, focus, zone) : calculerDisposition(l, ids, focus, zone));
  if (!['vedette', 'incrust', 'duel'].includes(layout)) return classique(layout);
  if (n < 2) return classique('solo');
  const r = {};
  const plein = z => mur || vertical ? { x: z.x, y: z.y, w: z.w, h: z.h } : fit169(z.x, z.y, z.w, z.h);
  /* les autres, en bande sous la grande image */
  const bande = (reste, y, h) => {
    if (!reste.length) return;
    if (vertical) { const c = Math.min(reste.length, 3); Object.assign(r, grilleCellules(reste, zone.x, y, zone.w, h, gap, [c, Math.ceil(reste.length / c)])); return; }
    const w = Math.min((zone.w - gap * (reste.length - 1)) / reste.length, h * (mur ? 2.1 : 16 / 9)), hh = mur ? h : Math.min(h, w * 9 / 16);
    const x0 = zone.x + (zone.w - (reste.length * w + (reste.length - 1) * gap)) / 2;
    reste.forEach((id, i) => { r[id] = { x: x0 + i * (w + gap), y: y + (h - hh) / 2, w, h: hh }; });
  };
  if (layout === 'vedette') {
    const hautH = Math.round((zone.h - gap) * (vertical ? 0.62 : 0.72));
    r[ids[0]] = plein({ x: zone.x, y: zone.y, w: zone.w, h: hautH });
    bande(ids.slice(1), zone.y + hautH + gap, zone.h - hautH - gap);
    return r;
  }
  if (layout === 'incrust') {
    const g = r[ids[0]] = plein(zone), reste = ids.slice(1), marge = vertical ? 18 : 26, e = vertical ? 12 : 16;
    const parRang = vertical ? 3 : 4, k = Math.min(reste.length, parRang);      // jamais jusqu'au nom de la personne en grand, en bas à gauche
    const w = Math.min(g.w * (vertical ? 0.3 : 0.2), (g.w - 2 * marge - e * (k - 1)) / k), h = w * (vertical ? 1 : 9 / 16);
    reste.forEach((id, i) => {
      const rang = Math.floor(i / parRang), dans = Math.min(parRang, reste.length - rang * parRang), col = i - rang * parRang;
      r[id] = { x: g.x + g.w - marge - (dans - col) * w - (dans - 1 - col) * e, y: g.y + g.h - marge - (rang + 1) * h - rang * e, w, h, z: 2 };
    });
    return r;
  }
  // duel : les deux premières personnes face à face ; s'il y en a d'autres, elles passent en bande dessous
  const reste = ids.slice(2), H = reste.length ? Math.round((zone.h - gap) * 0.72) : zone.h, j = Math.max(gap, 8) / 2;
  if (vertical) {
    const d = Math.round(H * 0.08), a = (H + d) / 2;
    r[ids[0]] = { x: zone.x, y: zone.y, w: zone.w, h: a, pts: [[0, 0], [zone.w, 0], [zone.w, a - d - j], [0, a - j]] };
    r[ids[1]] = { x: zone.x, y: zone.y + H - a, w: zone.w, h: a, pts: [[0, d + j], [zone.w, j], [zone.w, a], [0, a]] };
  } else {
    const d = Math.round(zone.w * 0.09), a = (zone.w + d) / 2;
    r[ids[0]] = { x: zone.x, y: zone.y, w: a, h: H, pts: [[0, 0], [a - j, 0], [a - d - j, H], [0, H]] };
    r[ids[1]] = { x: zone.x + zone.w - a, y: zone.y, w: a, h: H, pts: [[d + j, 0], [a, 0], [a, H], [j, H]] };
  }
  bande(reste, zone.y + H + gap, zone.h - H - gap);
  return r;
}

/* Scène Partage : jusqu'à 4 sources (écrans, images, vidéos, pages web) + colonne de caméras */
function dispositionPartage(ids, sources = ['__ecran'], zone = ZONE, gap = 22) {
  const r = {};
  const nc = Math.min(3, Math.ceil(ids.length / 4));
  const colW = ids.length ? [360, 480, 540][nc - 1] : 0;
  const zoneW = zone.w - (colW ? colW + gap : 0);
  const n = sources.length;
  if (n === 1) r[sources[0]] = fit169(zone.x, zone.y, zoneW, zone.h);
  else if (n === 2) {
    const w = (zoneW - gap) / 2;
    sources.forEach((k, i) => { r[k] = fit169(zone.x + i * (w + gap), zone.y, w, zone.h); });
  } else if (n > 2) {
    const w = (zoneW - gap) / 2, h = (zone.h - gap) / 2;
    const t = fit169(0, 0, w, h);
    const x0 = zone.x + (zoneW - (2 * t.w + gap)) / 2, y0 = zone.y + (zone.h - (2 * t.h + gap)) / 2;
    sources.slice(0, 4).forEach((k, i) => {
      const row = Math.floor(i / 2), col = i % 2;
      // 3 sources : la dernière centrée sur la 2e ligne
      const dx = n === 3 && i === 2 ? (t.w + gap) / 2 : 0;
      r[k] = { x: x0 + col * (t.w + gap) + dx, y: y0 + row * (t.h + gap), w: t.w, h: t.h };
    });
  }
  const max = Math.min(ids.length, 18);
  const g2 = 12, cw = (colW - g2 * (nc - 1)) / (nc || 1), cellH = cw * 9 / 16;
  const nr = Math.ceil(max / (nc || 1));
  const totalH = nr * cellH + (nr - 1) * g2;
  const y0 = zone.y + (zone.h - totalH) / 2;
  ids.slice(0, max).forEach((id, i) => {
    r[id] = { x: zone.x + zoneW + gap + (i % nc) * (cw + g2), y: y0 + Math.floor(i / nc) * (cellH + g2), w: cw, h: cellH };
  });
  return r;
}

/* ---------- Format vertical (1080x1920, TikTok, Shorts) ---------- */
const SCENE_VW = 1080, SCENE_VH = 1920;
/* Zones sûres du vertical : en haut, TikTok/Instagram affichent ton profil et les spectateurs (0-230 px) ;
   en bas, les commentaires et le champ de saisie (à partir de ~1360 px) ; à droite, les boutons (cadeaux, partage).
   Les visages restent entre 400 et 1320 px, le bandeau juste en dessous de l'en-tête. */
const SURES_V = { haut: 230, bas: 1360, droite: 120 };
const ZONE_V = { x: 40, y: 400, w: 1080 - 40 - SURES_V.droite, h: 920 };   // marge à droite pour les boutons
function grilleV(n) {
  if (n <= 1) return [1, 1];
  if (n <= 3) return [1, n];
  if (n === 4) return [2, 2];
  if (n <= 6) return [2, 3];
  if (n <= 8) return [2, 4];
  if (n === 9) return [3, 3];
  if (n <= 12) return [3, 4];
  if (n <= 15) return [3, 5];
  return [3, 6];   // jusqu'à 18
}
/* Grille de cellules qui remplissent la zone (les vidéos sont recadrées) */
function grilleCellules(ids, x, y, w, h, gap, [cols, rows]) {
  const r = {};
  const cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows;
  ids.forEach((id, i) => {
    const row = Math.floor(i / cols);
    const dansRangee = row === rows - 1 ? ids.length - row * cols : cols;
    const col = i - row * cols;
    const x0 = x + (w - (dansRangee * cw + (dansRangee - 1) * gap)) / 2;
    r[id] = { x: x0 + col * (cw + gap), y: y + row * (ch + gap), w: cw, h: ch };
  });
  return r;
}
function calculerDispositionV(layout, ids, focus, zone = ZONE_V, gap = 18) {
  const n = ids.length;
  if (!n) return {};
  if (layout === 'solo') {
    const id = ids.includes(focus) ? focus : ids[0];
    return { [id]: { x: zone.x, y: zone.y, w: zone.w, h: zone.h } };
  }
  if (layout === 'interview' && n >= 2) {
    const hautH = zone.h * 0.56;
    const r = { [ids[0]]: { x: zone.x, y: zone.y, w: zone.w, h: hautH } };
    const reste = ids.slice(1);
    const g = reste.length <= 2 ? [reste.length, 1] : [2, Math.ceil(reste.length / 2)];
    return Object.assign(r, grilleCellules(reste, zone.x, zone.y + hautH + gap, zone.w, zone.h - hautH - gap, gap, g));
  }
  return grilleCellules(ids, zone.x, zone.y, zone.w, zone.h, gap, grilleV(n));
}
function dispositionPartageV(ids, sources, zone = ZONE_V, gap = 18) {
  const r = {};
  const n = sources.length;
  let hautH = 0;
  if (n === 1) { hautH = zone.w * 9 / 16; r[sources[0]] = { x: zone.x, y: zone.y, w: zone.w, h: hautH }; }
  else if (n >= 2) {
    const w = (zone.w - gap) / 2, h = w * 9 / 16;
    const rows = Math.ceil(Math.min(n, 4) / 2);
    hautH = rows * h + (rows - 1) * gap;
    sources.slice(0, 4).forEach((k, i) => {
      const row = Math.floor(i / 2), col = i % 2;
      const dx = n === 3 && i === 2 ? (w + gap) / 2 : 0;
      r[k] = { x: zone.x + col * (w + gap) + dx, y: zone.y + row * (h + gap), w, h };
    });
  }
  if (ids.length) {
    const y = zone.y + hautH + (hautH ? gap : 0), h = zone.h - (y - zone.y);
    const m = Math.min(ids.length, 18);
    const nc = m <= 2 ? m : m <= 6 ? 2 : m <= 9 ? 3 : 4;
    Object.assign(r, grilleCellules(ids.slice(0, m), zone.x, y, zone.w, h, gap, [nc, Math.ceil(m / nc)]));
  }
  return r;
}

/* ---------- Modes Réaction et Jeu ----------
   Ce qui est partagé (bande-annonce, jeu) prend tout l'écran, bord à bord ; les caméras se posent par-dessus.
   etat.reaction = { coin: 'hg'|'hd'|'bg'|'bd', taille: 'p'|'m'|'g', cote: 'haut'|'bas' (vertical : où va le partage) }.
   Horizontal : caméra dans un coin, « m » = environ un huitième de l'écran (la moitié d'un quart).
   Vertical : l'écran coupé en deux, le partage d'un côté (en entier, jamais rogné) et les caméras de l'autre.
   Avec plusieurs sources, elles se partagent la place du partage (2 côte à côte, 3-4 en carré). */
const MODES = ['plateau', 'reaction', 'jeu'];
const TAILLES_REACTION = { p: 0.29, m: 0.354, g: 0.43 };   // part de la largeur (0,354² ≈ 1/8 de l'écran)
function reglageReaction(st) {
  const r = (st && st.reaction) || {};
  return {
    coin: ['hg', 'hm', 'hd', 'mg', 'md', 'bg', 'bm', 'bd'].includes(r.coin) ? r.coin : 'bd',   // 1re lettre : haut, milieu, bas ; 2e : gauche, milieu, droite
    taille: TAILLES_REACTION[r.taille] ? r.taille : 'm',
    cote: r.cote === 'bas' ? 'bas' : 'haut',
    petit: r.petit === 'partage' ? 'partage' : 'camera',   // ce qui est en petit : la caméra (par défaut) ou ce qui est partagé
    vdispo: r.vdispo === 'coin' ? 'coin' : 'pile',          // en vertical : l'un au-dessus de l'autre (par défaut), ou en petit dans un coin
    vchoix: !!r.vchoix                                     // la personne a choisi un réglage vertical (sinon rien n'est surligné dans la régie)
  };
}
function modeDe(st) { return st && MODES.includes(st.mode) ? st.mode : 'plateau'; }
function sourcesPlein(sources, z, gap) {
  const r = {}, n = sources.length;
  if (n === 1) r[sources[0]] = { x: z.x, y: z.y, w: z.w, h: z.h };
  else if (n === 2) { const w = (z.w - gap) / 2; sources.forEach((k, i) => { r[k] = fit169(z.x + i * (w + gap), z.y, w, z.h); }); }
  else if (n > 2) {
    const w = (z.w - gap) / 2, h = (z.h - gap) / 2;
    sources.slice(0, 4).forEach((k, i) => {
      const dx = n === 3 && i === 2 ? (w + gap) / 2 : 0;
      r[k] = { x: z.x + (i % 2) * (w + gap) + dx, y: z.y + Math.floor(i / 2) * (h + gap), w, h };
    });
  }
  return r;
}
/* Des vignettes 16:9 posées dans un coin de la zone z, rangées côte à côte depuis ce coin (un peu plus petites à plusieurs) */
function vignettesCoin(cles, coin, w0, z, e, r) {
  const m = cles.length; if (!m) return;
  const k = m === 1 ? 1 : m === 2 ? 0.78 : 0.62;
  const w = Math.round(Math.min(w0 * k, (z.w - (m - 1) * e) / m)), h = Math.round(w * 9 / 16);
  const droite = coin[1] === 'd', centre = coin[1] === 'm', bas = coin[0] === 'b', milieu = coin[0] === 'm';
  const large = m * w + (m - 1) * e;   // centré : la rangée entière se pose au milieu
  cles.forEach((id, i) => {
    const x = centre ? Math.round(z.x + (z.w - large) / 2) + i * (w + e) : droite ? z.x + z.w - (i + 1) * w - i * e : z.x + i * (w + e);
    r[id] = { x, y: milieu ? Math.round(z.y + (z.h - h) / 2) : bas ? z.y + z.h - h : z.y, w, h, z: 2 };
  });
}
/* Réaction inversée : les caméras prennent tout l'écran, ce qui est partagé (YouTube, un lien) se pose en petit dans un coin */
const TAILLES_REACTION_V = { p: 0.46, m: 0.56, g: 0.68 };   // en vertical, part de la largeur de l'écran
function dispositionReactionInverse(ids, sources, reg, vertical) {
  const W = vertical ? SCENE_VW : SCENE_W, H = vertical ? SCENE_VH : SCENE_H, r = {};
  const m = Math.min(ids.length, vertical ? 6 : 9);
  if (!m) return sourcesPlein(sources, { x: 0, y: 0, w: W, h: H }, 12);   // personne à l'écran : le partage reprend toute la place
  const g = vertical ? [m <= 2 ? 1 : 2, m <= 2 ? m : Math.ceil(m / 2)] : [m <= 1 ? 1 : m <= 4 ? 2 : 3, m <= 2 ? 1 : m <= 6 ? 2 : 3];
  Object.assign(r, grilleCellules(ids.slice(0, m), 0, 0, W, H, m > 1 ? 8 : 0, g));
  // en vertical, on reste dans la zone que TikTok / Instagram ne recouvrent pas (boutons à droite, texte en bas)
  const z = vertical ? { x: 40, y: SURES_V.haut, w: W - 40 - SURES_V.droite, h: SURES_V.bas - SURES_V.haut } : { x: 36, y: 36, w: W - 72, h: H - 72 };
  vignettesCoin(sources.slice(0, 3), reg.coin, W * (vertical ? TAILLES_REACTION_V : TAILLES_REACTION)[reg.taille], z, vertical ? 14 : 18, r);
  return r;
}
/* Vertical « empilé » : la vidéo au-dessus de la caméra (ou l'inverse).
   La vidéo garde toujours son format 16:9 sur toute la largeur (rien de rogné) et reste dans la bande que
   TikTok / Instagram / YouTube ne recouvrent pas. La caméra prend le reste, en plus grand :
   sous la vidéo, elle peut descendre un peu sous les commentaires (ton visage reste au-dessus) ;
   au-dessus de la vidéo, elle ne monte jamais dans la zone du profil. S / M / L règle la hauteur de la caméra. */
const CAM_PILE_BAS = { p: 560, m: 680, g: 790 }, CAM_PILE_HAUT = { p: 400, m: 460, g: 510 };
function dispositionPile(ids, sources, reg) {
  const W = SCENE_VW, y0 = SURES_V.haut, yb = SURES_V.bas, gap = 12, r = {};
  const hV = sources.length > 1 ? Math.round(W / 2 * 9 / 16) : Math.round(W * 9 / 16);   // 608 (deux vidéos : côte à côte)
  if (!ids.length) return sourcesPlein(sources, { x: 0, y: y0 + (yb - y0 - hV) / 2, w: W, h: hV }, 8);
  let yVideo, yCam, hCam;
  if (reg.cote === 'haut') { yVideo = y0; yCam = y0 + hV + gap; hCam = CAM_PILE_BAS[reg.taille]; }
  else {   // caméra en haut : les deux blocs centrés dans la bande sûre
    hCam = Math.min(CAM_PILE_HAUT[reg.taille], yb - y0 - hV - gap);
    yCam = y0 + Math.round((yb - y0 - hV - gap - hCam) / 2); yVideo = yCam + hCam + gap;
  }
  Object.assign(r, sourcesPlein(sources, { x: 0, y: yVideo, w: W, h: hV }, 8));
  const m = Math.min(ids.length, 6), nc = m <= 1 ? 1 : m <= 4 ? 2 : 3;
  Object.assign(r, grilleCellules(ids.slice(0, m), 0, yCam, W, hCam, 8, [nc, Math.ceil(m / nc)]));
  return r;
}
function dispositionReaction(ids, sources, st, vertical = false) {
  const reg = reglageReaction(st), r = {};
  if (vertical && reg.vdispo === 'pile') return dispositionPile(ids, sources, reg);
  if (reg.petit === 'partage') return dispositionReactionInverse(ids, sources, reg, vertical);
  if (vertical) {   // vertical « coin » : la vidéo plein écran, la caméra en petit dans un coin de la bande sûre
    const W = SCENE_VW, H = SCENE_VH;
    Object.assign(r, sourcesPlein(sources, { x: 0, y: 0, w: W, h: H }, 12));
    const z = { x: 40, y: SURES_V.haut, w: W - 40 - SURES_V.droite, h: SURES_V.bas - SURES_V.haut };
    vignettesCoin(ids.slice(0, 3), reg.coin, W * TAILLES_REACTION_V[reg.taille], z, 14, r);
    return r;
  }
  const W = SCENE_W, H = SCENE_H, marge = 36, e = 18;
  Object.assign(r, sourcesPlein(sources, { x: 0, y: 0, w: W, h: H }, 12));
  const m = Math.min(ids.length, 4);
  if (!m) return r;
  // à plusieurs, les caméras se rangent côte à côte depuis le coin, un peu plus petites
  vignettesCoin(ids.slice(0, m), reg.coin, W * TAILLES_REACTION[reg.taille], { x: marge, y: marge, w: W - 2 * marge, h: H - 2 * marge }, e, r);
  return r;
}

/* Pendant un quiz, trois dispositions au choix (etat.quiz.dispo) :
   « centre » (par défaut) : jusqu'à 4 personnes, les caméras en rangée et la question juste dessous, de la même largeur ;
                             à partir de 5, la question au milieu, les caméras réparties au-dessus et en dessous ;
   « plein »  : la question en très grand, les caméras en petite rangée en bas ;
   « bas »    : les caméras en grand, la question en bandeau en bas.
   Renvoie la place de chaque caméra, plus `__panneau` : la place de la question (absente en « bas » et en vertical). */
const ZONE_QUIZ = { x: 70, y: 40, w: 1780, h: 620 };   // disposition « bas »
const ZONE_QUIZ_V = { x: 40, y: 240, w: 1080 - 40 - SURES_V.droite, h: 420 };
function rangeeCentree(ids, y, w, h, gap, r) {
  const total = ids.length * w + (ids.length - 1) * gap, x0 = (SCENE_W - total) / 2;
  ids.forEach((id, i) => { r[id] = { x: x0 + i * (w + gap), y, w, h }; });
  return total;
}
function dispositionQuiz(ids, vertical, dispo = 'centre') {
  const n = ids.length; if (!n) return {};
  const r = {};
  if (vertical || dispo === 'bas') {
    const z = vertical ? ZONE_QUIZ_V : ZONE_QUIZ, gap = 12;
    const rows = vertical ? (n <= 4 ? 1 : n <= 8 ? 2 : 3) : (n <= 7 ? 1 : 2);
    const cols = Math.ceil(n / rows);
    if (vertical) return grilleCellules(ids, z.x, z.y, z.w, z.h, gap, [cols, rows]);
    const cw = (z.w - gap * (cols - 1)) / cols, ch = (z.h - gap * (rows - 1)) / rows;
    const t = fit169(0, 0, cw, ch);
    const yc = z.y + (z.h - (rows * t.h + (rows - 1) * gap)) / 2;   // rangées centrées dans la hauteur disponible
    ids.forEach((id, i) => {
      const row = Math.floor(i / cols), dans = row === rows - 1 ? n - row * cols : cols, col = i - row * cols;
      const x0 = z.x + (z.w - (dans * t.w + (dans - 1) * gap)) / 2;
      r[id] = { x: x0 + col * (t.w + gap), y: yc + row * (t.h + gap), w: t.w, h: t.h };
    });
    return r;
  }
  const X = 70, W = 1780, HAUT = 40, BAS = 1032, gap = 20, esp = 24;
  const largeur = (nb, hMax) => Math.min((W - gap * (nb - 1)) / nb, hMax * 16 / 9);
  if (dispo === 'plein') {
    const w = largeur(n, 200), h = w * 9 / 16;
    rangeeCentree(ids, BAS - h, w, h, n > 7 ? 12 : gap, r);
    r.__panneau = { x: X, y: HAUT, w: W, h: BAS - h - esp - HAUT };
    return r;
  }
  if (n <= 4) {
    // caméras en rangée, la question dessous, alignée sur la même largeur
    const w = largeur(n, 380), h = w * 9 / 16;
    const total = rangeeCentree(ids, HAUT, w, h, gap, r);
    const pw = Math.max(total, 1180);
    r.__panneau = { x: (SCENE_W - pw) / 2, y: HAUT + h + esp, w: pw, h: BAS - (HAUT + h + esp) };
    return r;
  }
  // 5 personnes et plus : la question au milieu, une rangée au-dessus, une rangée en dessous
  const haut = ids.slice(0, Math.ceil(n / 2)), bas = ids.slice(haut.length);
  const w = largeur(haut.length, 240), h = w * 9 / 16;
  const ph = Math.min(BAS - HAUT - 2 * h - 2 * esp, 520);
  const y0 = HAUT + (BAS - HAUT - (2 * h + 2 * esp + ph)) / 2;
  const total = rangeeCentree(haut, y0, w, h, gap, r);
  rangeeCentree(bas, y0 + h + esp + ph + esp, w, h, gap, r);
  const pw = Math.max(total, 1300);
  r.__panneau = { x: (SCENE_W - pw) / 2, y: y0 + h + esp, w: pw, h: ph };
  return r;
}

/* ---------- Watch Party ----------
   etat.watch = { titre, pos, ref, lecture, duree, top, pastille } : le film en est à `pos` secondes à l'instant `ref`
   (heure de l'animateur) ; s'il est en lecture, il avance depuis. `top` : instant du top départ, s'il y en a un.
   Les horloges des ordinateurs ne sont pas à la même heure : on mesure le décalage avec celle de l'animateur. */
let decalageHote = Infinity;
function calerHorloge(ts) { if (typeof ts === 'number' && isFinite(ts)) decalageHote = Math.min(decalageHote, Date.now() - ts); }
const maintenantHote = () => Date.now() - (isFinite(decalageHote) ? decalageHote : 0);
function positionFilm(w, t = maintenantHote()) {
  if (!w) return 0;
  return Math.max(0, (+w.pos || 0) + (w.lecture ? Math.max(0, (t - w.ref) / 1000) : 0));
}
function texteFilm(s) {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
/* Scène Watch Party : les caméras en haut, le minuteur du film en grand en bas */
const ZONE_WATCH = { x: 70, y: 50, w: 1780, h: 770 };
const ZONE_WATCH_V = { x: 40, y: 420, w: 1080 - 40 - SURES_V.droite, h: 900 };

/* ---------- État envoyé par la régie ---------- */
function etatParDefaut(session) {
  return {
    scene: 'intro', layout: 'grille', onair: [idHote(session)], noms: { [idHote(session)]: session.hote },
    vol: {}, focus: null, bandeau: session.titre, message: '', fin: null, surbrillance: true,
    sources: [], bandeaux: [], bandeauActif: null, defilant: { texte: '', actif: false },
    playlist: [], musique: { idx: 0, lecture: false, n: 0 }, ts: Date.now()
  };
}
const CANAL = 'studioSeb';

/* ---------- Musique : la suite des morceaux à jouer, et où on en est ----------
   Partagé par la régie (qui décide) et par chaque lecteur (la sortie du live, les retours du studio) :
   tous trouvent le même morceau au même moment.
   etat.musique = { idx, lecture, n, t0, pos0, suite, boucle, auto }
     suite : les morceaux d'une scène (ids), joués à la suite puis repris au début ;
     sans suite : toute la liste à partir du morceau lancé ; t0 / pos0 : quand la lecture est partie, et d'où. */
/* Le moment où un morceau démarre (« Démarrer la musique ici »), en secondes */
function debutPiste(p) { const d = +(p && p.deb) || 0; return d > 0 && !(p.d > 0 && d >= p.d - 1) ? d : 0; }
function suiteMusique(st) {
  const l = (st && st.playlist) || [], m = (st && st.musique) || {};
  if (!l.length) return [];
  if (Array.isArray(m.suite)) { const ids = m.suite.filter(id => l.some(p => p.id === id)); if (ids.length) return ids; }
  const i = l[m.idx] ? m.idx : 0;
  if (m.boucle) return [l[i].id];
  return l.slice(i).concat(l.slice(0, i)).map(p => p.id);
}
/* Le morceau en cours à l'instant t (heure de la régie) et la position dedans. Sans les durées, on ne connaît que le premier. */
function positionMusique(st, t) {
  const suite = suiteMusique(st), m = (st && st.musique) || {};
  if (!suite.length) return null;
  const debs = suite.map(id => debutPiste(st.playlist.find(p => p.id === id)));
  const durees = suite.map((id, i) => { const d = +((st.playlist.find(p => p.id === id) || {}).d) || 0; return d > 0 ? Math.max(1, d - debs[i]) : 0; });
  if (durees.some(d => !(d > 0))) return { id: suite[0], t: debs[0], connu: false };
  let p = Math.max(0, (+m.pos0 || 0) + (m.lecture && m.t0 ? (t - m.t0) / 1000 : 0)) % durees.reduce((a, b) => a + b, 0);
  for (let i = 0; i < suite.length; i++) { if (p < durees[i]) return { id: suite[i], t: p + debs[i], connu: true }; p -= durees[i]; }
  return { id: suite[0], t: debs[0], connu: true };
}

/* Résumé des statistiques vdo.ninja (format variable selon les versions) :
   on cherche la plus grande résolution « L x H » et le plus grand débit en kbps */
function resumeStats(stats) {
  const r = { w: 0, h: 0, kbps: 0 };
  const racine = (stats && (stats.outbound || stats.outbound_stats)) || stats;
  (function parcourir(o, prof) {
    if (!o || typeof o !== 'object' || prof > 6) return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string') {
        const m = v.match(/(\d{3,4})\s*x\s*(\d{3,4})/);
        if (m && +m[2] > r.h) { r.w = +m[1]; r.h = +m[2]; }
      } else if (typeof v === 'number' && /bitrate|kbps/i.test(k) && !/audio|target|max/i.test(k)) {
        if (v > r.kbps && v < 100000) r.kbps = Math.round(v);
      } else if (typeof v === 'object') parcourir(v, prof + 1);
      if (/^(height|frameHeight)$/.test(k) && typeof v === 'number' && v > r.h) r.h = v;
      if (/^(width|frameWidth)$/.test(k) && typeof v === 'number' && v > r.w) r.w = v;
    }
  })(racine, 0);
  // la définition se lit sur le petit côté : un téléphone tenu debout (1080 × 1920) donne du 1080p, pas du « 1920p »
  r.grand = Math.max(r.w, r.h);
  if (r.w && r.h) { r.debout = r.h > r.w; r.h = Math.min(r.w, r.h); }
  return r;
}

/* ---------- Fenêtre de confirmation « Oui / Non » (remplace confirm()) ---------- */
function confirmer(texte, { oui = 'Oui', non = 'Non', danger = true } = {}) {
  return new Promise(ok => {
    const f = document.createElement('div');
    f.className = 'confirmation';
    f.innerHTML = `<div class="confirmation-boite" role="alertdialog" aria-modal="true"><p></p><div class="confirmation-boutons"><button class="non"></button><button class="oui ${danger ? 'rouge' : 'primaire'}"></button></div></div>`;
    f.querySelector('p').textContent = texte;
    f.querySelector('.oui').textContent = oui; f.querySelector('.non').textContent = non;
    const fin = v => { f.remove(); document.removeEventListener('keydown', touche); ok(v); };
    const touche = e => { if (e.key === 'Escape') fin(false); };
    f.querySelector('.oui').onclick = () => fin(true);
    f.querySelector('.non').onclick = () => fin(false);
    f.addEventListener('click', e => { if (e.target === f) fin(false); });
    document.addEventListener('keydown', touche);
    document.body.appendChild(f);
    f.querySelector('.non').focus();
  });
}

/* ----- Petits fichiers gardés dans ce navigateur (les musiques ajoutées depuis l'ordinateur) ----- */
const fichiers = (() => {
  let base = null;
  const ouvrir = () => base || (base = new Promise((ok, ko) => {
    const r = indexedDB.open('studioSeb', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fichiers');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { base = null; ko(r.error); };
  }));
  const op = (mode, f) => ouvrir().then(db => new Promise((ok, ko) => {
    const t = db.transaction('fichiers', mode), q = f(t.objectStore('fichiers'));
    t.oncomplete = () => ok(q.result);
    t.onerror = t.onabort = () => ko(t.error);
  }));
  return {
    mettre: (id, blob) => op('readwrite', s => s.put(blob, id)),
    lire: id => op('readonly', s => s.get(id)).then(b => b || null),
    oter: id => op('readwrite', s => s.delete(id)),
  };
})();

/* ----- Ce que chaque formule permet.
   « beta » : la formule de Sebastian et des bêta-testeurs, tout au maximum. Tant que les comptes n'existent pas,
   c'est celle de tout le monde (demande de Sebastian, 17/11). ----- */
/* antenne : personnes à l'écran en même temps, toi compris ; heures : heures de live par mois (affichées, pas encore bloquantes).
   Le webinaire et l'équipe sont réservés à MESA Entreprises (un accès par code, voir plus bas). */
const LIMITES = {
  beta: { musiques: 50, antenne: 12, heures: 0 }, gratuit: { musiques: 3, antenne: 6, heures: 15 }, essentiel: { musiques: 10, antenne: 10, heures: 25 },
  pro: { musiques: 50, antenne: 12, heures: 40 }, regie: { musiques: 50, antenne: 12, heures: 0 },
  entreprise: { musiques: 50, antenne: 18, heures: 80, webinaire: true, equipe: true }
};
/* ---------- MESA Entreprises : l'accès par code ----------
   Un code = des infos (nom de l'entreprise, date de fin) signées avec la clé privée de MESA, que seul Sebastian garde
   (outils/codes.html). Le site vérifie la signature avec la clé publique ci-dessous : personne ne peut fabriquer de code. */
const CLE_PUBLIQUE_CODES = 'BBFDMOCzcqyipxB7yOYOr_3bZdK3vbqaXq40ArHr2m0CNEfNDlGFfolVfhRLScdMX_NtZXtBT4iBlPyLqk64sMo';
const CLE_ACCES_ENT = 'studioSeb:entreprise';
const THEMES_ENTREPRISE = ['studio', 'clair', 'minimal'];
function b64uVersOctets(t) { const b = atob(String(t).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); }
async function verifierCodeEntreprise(code) {
  try {
    const [charge, sig] = String(code || '').trim().split('.');
    if (!charge || !sig) return null;
    const cle = await crypto.subtle.importKey('raw', b64uVersOctets(CLE_PUBLIQUE_CODES), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, cle, b64uVersOctets(sig), new TextEncoder().encode(charge));
    if (!ok) return null;
    const d = JSON.parse(new TextDecoder().decode(b64uVersOctets(charge)));
    if (!d || typeof d.n !== 'string' || !(d.f > Date.now())) return null;
    return { nom: d.n.slice(0, 60), fin: d.f, code: String(code).trim() };
  } catch (e) { return null; }
}
function accesEntreprise() {
  try { const a = JSON.parse(localStorage.getItem(CLE_ACCES_ENT) || 'null'); return a && a.code && a.fin > Date.now() ? a : null; } catch (e) { return null; }
}
/* revérifie l'accès gardé à chaque page (un accès modifié à la main est retiré) */
if (typeof crypto !== 'undefined' && crypto.subtle) { const a = accesEntreprise(); if (a) verifierCodeEntreprise(a.code).then(v => { if (!v) try { localStorage.removeItem(CLE_ACCES_ENT); } catch (e) { /* rien */ } }); }
/* Pendant la bêta (jusqu'au 1er janvier 2027), tout le monde a tout, quelle que soit la formule choisie ou affichée */
const FIN_BETA = Date.UTC(2027, 0, 1);
function enBeta() { return Date.now() < FIN_BETA; }
function formuleActuelle() {
  if (accesEntreprise()) return 'entreprise';
  if (enBeta()) return 'beta';
  try { const f = localStorage.getItem('studioSeb:formule'); return LIMITES[f] ? f : 'beta'; } catch (e) { return 'beta'; }
}

/* ---------- Heures de direct du mois (compteur affiché dans « Mes lives ») ---------- */
const CLE_HEURES = 'studioSeb:heures';
const moisCle = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
function ajouterTempsLive(ms) {
  if (!(ms > 0)) return;
  try { const o = JSON.parse(localStorage.getItem(CLE_HEURES) || '{}') || {}; const k = moisCle(); o[k] = (o[k] || 0) + ms; localStorage.setItem(CLE_HEURES, JSON.stringify(o)); } catch (e) { /* rien */ }
}
function tempsLiveMois() { try { return (JSON.parse(localStorage.getItem(CLE_HEURES) || '{}') || {})[moisCle()] || 0; } catch (e) { return 0; } }
function dureeHeures(ms) { const m = Math.floor(ms / 60000), h = Math.floor(m / 60); return h ? `${h}\u00A0h${m % 60 ? '\u00A0' + String(m % 60).padStart(2, '0') : ''}` : `${m}\u00A0min`; }

/* ---------- Téléphone et tablette : l'écran ne se met pas en veille pendant le live ---------- */
function garderEcranAllume() {
  if (!('wakeLock' in navigator)) return;
  let verrou = null;
  const demander = async () => { if (verrou || document.visibilityState !== 'visible') return; try { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } catch (e) { /* refusé : tant pis */ } };
  document.addEventListener('visibilitychange', demander);
  document.addEventListener('pointerdown', demander);
  demander();
}

/* Petits personnages dessinés dans leur pièce (vitrine, invités de test). Aucune vraie photo de personne.
   anime : la personne bouge un peu, cligne des yeux et parle par moments (fausse caméra des invités de test) */
function personnage(i, anime = false) {
  const P = [
    { mur: '#2c3e57', mur2: '#1a2433', peau: '#e7b48f', cheveux: '#2a1b12', coupe: 'court', haut: '#e8a33d', deco: 'affiche', casque: false },
    { mur: '#4a2f3f', mur2: '#271a24', peau: '#8d5a3b', cheveux: '#14100e', coupe: 'boucles', haut: '#3fa7a0', deco: 'lampe', casque: true },
    { mur: '#2f4a3b', mur2: '#18271f', peau: '#f1c7a5', cheveux: '#b5652e', coupe: 'long', haut: '#d9534f', deco: 'plante', casque: false },
    { mur: '#3d3557', mur2: '#211c33', peau: '#c98d64', cheveux: '#1e1a17', coupe: 'casquette', haut: '#f2f2f2', deco: 'etagere', casque: false },
    { mur: '#55402a', mur2: '#2e2216', peau: '#a86b47', cheveux: '#2b1d16', coupe: 'chignon', haut: '#6c7ae0', deco: 'affiche', casque: true },
    { mur: '#2a4752', mur2: '#16262c', peau: '#f0c09a', cheveux: '#d8b25a', coupe: 'court', haut: '#2e2e33', deco: 'lampe', casque: false }
  ][i % 6];
  const deco = {
    affiche: '<rect x="1130" y="120" width="250" height="340" rx="10" fill="#0f0f14" opacity=".55"/><rect x="1150" y="140" width="210" height="300" rx="6" fill="' + P.haut + '" opacity=".55"/><circle cx="1255" cy="250" r="55" fill="#fff" opacity=".18"/>',
    lampe: '<circle cx="1300" cy="230" r="230" fill="#ffd27a" opacity=".16"/><rect x="1280" y="250" width="14" height="330" fill="#111" opacity=".5"/><path d="M1220 260h140l-40-110h-60z" fill="#ffcf6a" opacity=".85"/>',
    plante: '<rect x="1190" y="560" width="150" height="140" rx="12" fill="#5a3b28"/><path d="M1265 570c-80-90-120-210-60-300 30 110 50 190 60 300zm0 0c40-120 120-190 200-200-60 80-110 140-200 200zm0 0c-60-60-170-90-240-60 80 10 160 30 240 60z" fill="#3f8f55"/>',
    etagere: '<rect x="1080" y="300" width="380" height="16" fill="#0d0d12" opacity=".6"/><rect x="1100" y="200" width="40" height="100" fill="#e0b24b"/><rect x="1145" y="215" width="34" height="85" fill="#c4473f"/><rect x="1185" y="190" width="44" height="110" fill="#4d8ac9"/><circle cx="1330" cy="262" r="38" fill="#9ad0c2"/>'
  }[P.deco];
  const tete = 'cx="800" cy="400" r="150"';
  const cheveux = {
    court: '<path d="M650 395c0-110 70-175 150-175s150 65 150 175c-30-60-80-90-150-90s-120 30-150 90z" fill="' + P.cheveux + '"/>',
    boucles: '<g fill="' + P.cheveux + '"><circle cx="680" cy="320" r="70"/><circle cx="760" cy="265" r="75"/><circle cx="850" cy="265" r="75"/><circle cx="925" cy="325" r="70"/></g>',
    long: '<path d="M640 420c-10-150 60-210 160-210s170 60 160 210l10 260h-70l-20-250c-20-50-50-70-80-80-40 30-90 40-140 40l-20 290h-60z" fill="' + P.cheveux + '"/>',
    casquette: '<path d="M648 360c0-100 70-150 152-150s152 50 152 150z" fill="#d9534f"/><path d="M930 350h130c10 0 10 30-5 32l-125 8z" fill="#b8403c"/>',
    chignon: '<circle cx="800" cy="215" r="62" fill="' + P.cheveux + '"/><path d="M650 400c0-115 70-175 150-175s150 60 150 175c-40-55-90-80-150-80s-110 25-150 80z" fill="' + P.cheveux + '"/>'
  }[P.coupe];
  const casque = P.casque ? '<path d="M630 420c0-140 75-215 170-215s170 75 170 215" fill="none" stroke="#1b1b20" stroke-width="26"/><rect x="608" y="390" width="54" height="110" rx="22" fill="#1b1b20"/><rect x="938" y="390" width="54" height="110" rx="22" fill="#1b1b20"/>' : '';
  // fausse caméra : balancement lent, clignement, bouche qui parle par moments (chacun à son rythme)
  const dec = (i * 1.7) % 6, bal = (7 + i * 1.3).toFixed(1);
  const yeux = anime
    ? '<g fill="#1d1410"><ellipse cx="745" cy="420" rx="13" ry="13"><animate attributeName="ry" values="13;13;1;13" keyTimes="0;.94;.97;1" dur="' + (4.2 + i * .6).toFixed(1) + 's" repeatCount="indefinite"/></ellipse>'
      + '<ellipse cx="855" cy="420" rx="13" ry="13"><animate attributeName="ry" values="13;13;1;13" keyTimes="0;.94;.97;1" dur="' + (4.2 + i * .6).toFixed(1) + 's" repeatCount="indefinite"/></ellipse></g>'
    : '<g fill="#1d1410"><circle cx="745" cy="420" r="13"/><circle cx="855" cy="420" r="13"/></g>';
  const bouche = anime
    ? '<ellipse cx="800" cy="484" rx="34" ry="6" fill="#5a2620"><animate attributeName="ry" values="6;20;8;24;10;18;6;6" keyTimes="0;.06;.12;.18;.24;.3;.36;1" dur="6s" begin="-' + dec + 's" repeatCount="indefinite"/></ellipse>'
    : '<path d="M752 478q48 38 96 0" fill="none" stroke="#7a3b2e" stroke-width="10" stroke-linecap="round"/>';
  const corps = '<path d="M470 900c0-190 140-310 330-310s330 120 330 310z" fill="' + P.haut + '"/>'
    + '<rect x="750" y="520" width="100" height="110" rx="40" fill="' + P.peau + '"/>'
    + '<circle ' + tete + ' fill="' + P.peau + '"/>' + cheveux + yeux + bouche
    + '<g fill="#e46b6b" opacity=".25"><circle cx="715" cy="465" r="22"/><circle cx="885" cy="465" r="22"/></g>' + casque;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><radialGradient id="m" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="' + P.mur + '"/><stop offset="1" stop-color="' + P.mur2 + '"/></radialGradient></defs>'
    + '<rect width="1600" height="900" fill="url(#m)"/>' + deco
    + (anime ? '<g>' + corps + '<animateTransform attributeName="transform" type="rotate" values="-1.6 800 900;1.6 800 900;-1.6 800 900" dur="' + bal + 's" repeatCount="indefinite"/></g>' : corps)
    + '</svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* ---------- Fonctions des formules payantes : un petit cadenas « Essentiel » ou « Pro » ----------
   Mettre data-formule="essentiel" ou "pro" sur l'élément. Pendant la bêta, le cadenas informe seulement (tout reste ouvert).
   Ensuite, en Gratuit : l'élément est grisé et un clic dit avec quelle formule il se débloque. */
const RANG_FORMULE = { gratuit: 0, essentiel: 1, pro: 2, regie: 2, entreprise: 2, beta: 2 };
function formuleSuffit(min) { return (RANG_FORMULE[formuleActuelle()] || 0) >= (RANG_FORMULE[min] || 0); }
function marquerFormules(racine) {
  if (formuleActuelle() === 'entreprise') return;
  (racine || document).querySelectorAll('[data-formule]').forEach(el => {
    if (el.dataset.formuleVu) return;
    el.dataset.formuleVu = '1';
    const min = el.dataset.formule, nom = min === 'pro' ? 'Pro' : 'Essentiel', ok = formuleSuffit(min), beta = enBeta();
    if (ok && !beta) return;
    const b = document.createElement('span');
    b.className = 'badge-formule';
    b.title = beta ? `Offert pendant la bêta, puis débloqué avec ${nom}` : `Débloqué avec ${nom}`;
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg><b>${nom}</b>`;
    (el.tagName === 'DETAILS' ? el.querySelector('summary') : el).appendChild(b);
    if (!ok) {
      el.classList.add('verrouille');
      el.querySelectorAll('input, select, textarea').forEach(i => { i.disabled = true; });
      el.addEventListener('click', e => {
        e.preventDefault(); e.stopImmediatePropagation();
        if (typeof toast === 'function') toast(`Débloqué avec la formule ${nom}`);
      }, true);
    }
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => marquerFormules()); else setTimeout(() => marquerFormules(), 0);

/* Parties du live : cachées pendant l'intro, l'outro et les scènes que l'animateur a décochées (st.chap.cacher : ids de scènes, 'watch') */
function chapitreCacheDansScene(st) {
  if (!st) return true;
  const sc = st.scene === 'partage' ? 'live' : st.scene;
  if (sc === 'intro' || sc === 'fin') return true;
  const cacher = st.chap && Array.isArray(st.chap.cacher) ? st.chap.cacher : [];
  if (sc === 'watch') return cacher.includes('watch');
  if (sc === 'video' && !st.plan) return true;
  return !!st.plan && cacher.includes(st.plan);
}
