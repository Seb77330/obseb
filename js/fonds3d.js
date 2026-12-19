/* MESA : fonds en 3D calculés par la carte graphique (WebGL) pour les visuels Bande-annonce, Plateau, Motion
   et Désert (ce dernier, plus lourd, a son propre fichier : js/fonds3d-desert.js).
   Optimisé pour presque toutes les machines : dessin en petite taille puis agrandi, 30 images par seconde au plus,
   rien quand la scène n'est pas à l'écran, finesse qui baisse toute seule si l'ordinateur peine, image fixe en dernier recours.
   Seules les couleurs du thème (--accent) entrent dans le calcul. */
'use strict';

const FONDS3D_COMMUN = `precision mediump float;
uniform vec2 R; uniform float T; uniform vec3 A; uniform float F; uniform float E;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*bruit(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
vec3 finition(vec3 c, vec2 p){
  c*=1.-.5*dot(p*vec2(.75,1.15),p*vec2(.75,1.15));
  c=1.-exp(-c*1.5);
  c+=(h21(gl_FragCoord.xy+fract(T*7.)*91.)-.5)*.035;
  return c; }
`;
const FONDS3D = {
/* A : brume, faisceaux volumétriques, poussière, reflet anamorphique */
a: `
void main(){
  vec2 uv=gl_FragCoord.xy/R; vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  vec3 chaud=mix(vec3(1.,.92,.78),A,.4);
  vec3 c=mix(vec3(.004,.006,.012),vec3(.016,.022,.04),uv.y);
  c+=A*.35*exp(-pow((p.y+.62)*3.2,2.))*(1.-abs(p.x)*.5);
  float f=fbm(vec2(p.x*1.3+T*.035,p.y*1.8-T*.015)*2.2);
  float f2=fbm(vec2(p.x*2.6-T*.06,p.y*2.4+T*.02)*1.6+5.);
  float brume=pow(f*f2*2.,1.6)*1.6;
  float fx=0.;
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 src=vec2(-.78+k*.78,.66);
    float ang=(k-1.)*.38+sin(T*.22+k*2.1)*.13;
    vec2 dir=vec2(sin(ang),-cos(ang));
    vec2 d=p-src; float le=dot(d,dir); vec2 pe=d-le*dir;
    float w=.006+le*.11;
    float b=smoothstep(w,w*.15,length(pe))*smoothstep(0.,.12,le)*exp(-le*.75);
    fx+=b*(i==1?.55:1.);
  }
  c+=chaud*fx*(.18+brume*1.15)*E;
  c+=vec3(.45,.55,.8)*.07*f*E;
  for(int l=0;l<3;l++){
    float k=float(l), sc=5.+k*6.;
    vec2 q=p*sc+vec2(T*.03*(k+1.),-T*.06*(1.+k*.4))+k*7.3;
    vec2 id=floor(q), gv=fract(q)-.5;
    float hh=h21(id+k*17.);
    vec2 o=vec2(h21(id+3.1),h21(id+7.7))-.5;
    float r=length(gv-o*.6);
    float taille=.03+.09*hh*(1.-k*.28);
    float flou=l==0?.15:.75;
    float g=smoothstep(taille,taille*flou,r)*step(.72,hh);
    c+=chaud*g*(.12+fx*1.6+brume*.2)*(l==0?.45:.8);
  }
  float ph=fract(T/9.), m=smoothstep(.3,.95,ph);
  float x=mix(-1.3,1.3,m), a=sin(3.1416*m);
  float fy=.105;
  float trait=exp(-abs(p.y-fy)*140.)*exp(-abs(p.x-x)*1.1)*a;
  float large=exp(-abs(p.y-fy)*22.)*exp(-abs(p.x-x)*2.5)*a;
  float coeur=exp(-length(p-vec2(x,fy))*16.)*a;
  c+=vec3(.42,.66,1.)*(trait*1.6+large*.25)*E+vec3(1.)*coeur*.9*E;
  for(int g=1;g<4;g++){ float k=float(g); vec2 gp=vec2(-x*(.3*k),fy-(.05*k)); float rr=abs(length(p-gp)-.03*k);
    c+=mix(vec3(.4,.6,1.),A,k/3.)*exp(-rr*90.)*a*.18*E; }
  c=finition(c*F,p);
  gl_FragColor=vec4(c,1.);
}`,
/* B : studio 3D, mur LED émissif, sol réfléchissant, colonnes de lumière */
b: `
vec3 mur(vec2 w, float flou){
  if(abs(w.x)>9.5||w.y<0.||w.y>6.) return vec3(0.);
  vec3 base=mix(vec3(.01,.02,.05),A*.25+vec3(.02,.03,.08),smoothstep(0.,6.,w.y));
  float b=fract(w.x*.11+w.y*.06-T*.12);
  float bandes=smoothstep(.0,.03,b)*smoothstep(.32,.29,b);
  float b2=fract(w.x*.11+w.y*.06-T*.12+.5);
  float fines=smoothstep(.0,.01,b2)*smoothstep(.05,.04,b2);
  vec3 col=base+A*bandes*.28+vec3(.5,.7,1.)*fines*.22;
  col+=A*1.2*exp(-length(w-vec2(sin(T*.31)*5.,3.2))*.6);
  col+=vec3(.6,.75,1.)*.5*exp(-length(w-vec2(cos(T*.23)*6.,1.6))*.8);
  vec2 g=fract(w*vec2(20.,20.))-.5;
  float pix=smoothstep(.48,.28,max(abs(g.x),abs(g.y)));
  col*=mix(.45+.75*pix,1.,flou)*.7;
  col*=smoothstep(9.5,9.,abs(w.x))*smoothstep(0.,.15,w.y);
  return col;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  vec3 ro=vec3(sin(T*.11)*1.6,1.65+sin(T*.17)*.12,-7.);
  vec3 ta=vec3(0.,1.6,0.);
  vec3 ww=normalize(ta-ro), uu=normalize(cross(vec3(0,1,0),ww)), vv=cross(ww,uu);
  vec3 rd=normalize(p.x*uu+p.y*vv+1.55*ww);
  vec3 c=vec3(.004,.006,.014);
  float zw=6.;
  float tw=(zw-ro.z)/rd.z;
  float tf=rd.y<0.?-ro.y/rd.y:1e9;
  if(tf<tw){
    vec3 pos=ro+rd*tf;
    vec2 gg=abs(fract(pos.xz*.5)-.5);
    float ligne=smoothstep(.025,0.,min(gg.x,gg.y));
    float loin=exp(-tf*.06);
    vec3 rr=reflect(rd,vec3(0,1,0));
    rr.xz+=(vec2(bruit(pos.xz*6.),bruit(pos.xz*6.+9.))-.5)*.02;
    float t2=(zw-pos.z)/rr.z;
    vec3 wp=pos+rr*t2;
    float fres=.25+.75*pow(1.-max(dot(-rd,vec3(0,1,0)),0.),4.);
    c=vec3(.006,.008,.016)+mur(wp.xy,1.)*fres*.75*E;
    c+=A*ligne*.55*loin*(.5+.5*smoothstep(10.,0.,abs(pos.x)));
    c*=loin*1.2+.15;
  } else if(tw>0.){
    vec3 wp=ro+rd*tw;
    c=mur(wp.xy,0.)*E;
  }
  for(int i=0;i<2;i++){
    vec2 col2=vec2(i==0?-7.:7.,3.5);
    vec2 dxz=rd.xz; vec2 o=ro.xz;
    float t=dot(col2-o,dxz)/dot(dxz,dxz);
    float d=length(o+dxz*t-col2);
    float y=ro.y+rd.y*t;
    float lum=.0035/(d*d+.0025)*smoothstep(6.5,5.5,y)*smoothstep(-.2,.3,y);
    if(t>0.&&t<tf) c+=mix(A,vec3(1.),.35)*lum*.35*E;
  }
  float s=fract((p.x+p.y*.45)*.6-T*.16);
  c+=A*.08*smoothstep(.0,.05,s)*smoothstep(.12,.06,s)*E;
  c+=A*.06*exp(-abs(p.y+.02)*6.);
  c=finition(c*F,p);
  gl_FragColor=vec4(c,1.);
}`,
/* C : métal liquide (gouttes qui fusionnent), reflets irisés */
c: `
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float carte(vec3 q){
  float d=1e5;
  for(int i=0;i<5;i++){
    float k=float(i);
    vec3 cc=vec3(sin(T*.37+k*1.9)*1.7+(k-2.)*.45, cos(T*.29+k*2.6)*.9, sin(T*.23+k*1.3)*.7);
    d=smin(d,length(q-cc)-(.5+.16*sin(k*3.7)),1.15);
  }
  return d;
}
vec3 normale(vec3 q){ vec2 e=vec2(.002,0.); return normalize(vec3(carte(q+e.xyy)-carte(q-e.xyy),carte(q+e.yxy)-carte(q-e.yxy),carte(q+e.yyx)-carte(q-e.yyx))); }
vec3 env(vec3 d){
  vec3 c=mix(vec3(.03,.025,.06),vec3(.75,.78,.9),smoothstep(-.2,1.,d.y));
  c=mix(c,c*(A*1.2+.25),.55);
  c+=vec3(1.)*smoothstep(.9,.97,sin(d.x*3.+T*.25)*.5+.5)*smoothstep(-.2,.6,d.y)*1.6;
  c+=vec3(1.)*smoothstep(.85,.95,sin(d.y*5.-1.)*.5+.5)*.5;
  c+=A.zxy*.6*exp(-length(d.xy-vec2(-.7,.2))*2.);
  c+=A*1.1*exp(-length(d.xy-vec2(.8,-.1))*2.4);
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  vec3 c=vec3(.025,.018,.05);
  c+=A*.55*exp(-length(p-vec2(-.6+sin(T*.2)*.15,.35))*2.2);
  c+=A.zxy*.35*exp(-length(p-vec2(.7,-.3+cos(T*.17)*.1))*2.);
  c+=A.yzx*.25*exp(-length(p-vec2(.1,-.55))*2.6);
  vec3 ro=vec3(0.,0.,-5.4), rd=normalize(vec3(p,1.65));
  float t=0., d=1., dm=1e5, tm=0.;
  for(int i=0;i<56;i++){ vec3 q=ro+rd*t; d=carte(q); if(d<dm){ dm=d; tm=t; } if(d<.002||t>9.) break; t+=d*.95; }
  float px=2.2/R.y*tm;
  float cov=1.-smoothstep(0.,px,dm);
  if(cov>0.){
    vec3 q=ro+rd*tm, n=normale(q), r=reflect(rd,n);
    float fr=pow(1.+dot(rd,n),4.);
    vec3 iri=.5+.5*cos(6.2832*(fr*.9+vec3(0.,.33,.67))+T*.3);
    vec3 m=env(r)*(.75+.25*iri)+iri*fr*.35;
    m+=pow(max(dot(r,normalize(vec3(.5,.8,-.6))),0.),70.)*1.6;
    m*=.65+.35*max(n.y,0.)+.2;
    c=mix(c,m,E*cov);
  }
  c=finition(c*F,p);
  gl_FragColor=vec4(c,1.);
}`
};
const FONDS3D_VERT = 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }';

/* ----- Le moteur : un seul rythme pour tous les fonds de la page ----- */
const FONDS3D_ACTIFS = [];
const FONDS3D_PAS = 1000 / 30;                 // 30 images par seconde suffisent pour un fond
const FONDS3D_CLE = 'obseb:materiel3d';
let fonds3dT0 = performance.now(), fonds3dAvant = 0, fonds3dBoucle = false;
/* Réglages par fond. Les trois premiers sont doux : dessinés en petit puis agrandis.
   Le désert (d) se dessine en deux temps : le relief, à une finesse qui suit la vraie vitesse de la carte graphique
   (mesure : on attend la fin du dessin en relisant un pixel, de temps en temps), puis l'image finale, toujours en
   pleine définition : le ciel, le soleil, les lunes et le grain restent nets même quand le relief est calculé plus petit. */
const FONDS3D_REGLAGES = {
  a: { depart: .38, min: .18, max: .5, large: 1280 }, b: { depart: .38, min: .18, max: .5, large: 1280 }, c: { depart: .3, min: .18, max: .5, large: 1280 },
  d: { depart: .5, min: .25, max: 1, large: 1920, mesure: true, puissance: 'default',
       calme: T => { const tt = (T + 29) % 55; return tt < 23 ? T + 23 - tt : T; } }     // une image fixe se prend quand rien ne passe sous le sable
};
const FONDS3D_ESSAI = /[?&]d3=max\b/.test(location.search);    // essais et captures : pleine définition, sans réglage automatique
const FONDS3D_FINESSE = +((/[?&]d3e=([\d.]+)/.exec(location.search) || [])[1] || 0);   // essais : finesse imposée
const FONDS3D_TFIXE = (/[?&]d3t=([\d.]+)/.exec(location.search) || [])[1];             // essais : le temps arrêté

/* L'ambiance du désert, la même pour tous ses fonds : hauteur du soleil (degrés), éclipse (0 à 1), brume (0 à 1).
   fonds3dAmbiance({ sol: -9, duree: 8 }) : on y va en douceur, en `duree` secondes.
   Une cible peut être une fonction (le soleil qui suit le compte à rebours) : on la rejoint en douceur, puis on la suit
   image par image, sans à-coup. `relance` repart de ce qui est à l'écran même si la cible est la même
   (elle vient de sauter : le minuteur a été changé). */
const FONDS3D_AMB = { sol: { de: 7, vers: 7, t0: 0, duree: 0 }, ecl: { de: 0, vers: 0, t0: 0, duree: 0 }, brume: { de: 0, vers: 0, t0: 0, duree: 0 } };
const FONDS3D_VU = { sol: 7, ecl: 0, brume: 0, quand: -1e9 };          // ce que la dernière image a montré
function fonds3dValeur(k, now, arrivee) {
  const a = FONDS3D_AMB[k], vers = typeof a.vers === 'function' ? a.vers() : a.vers;
  if (arrivee || !a.duree || now >= a.t0 + a.duree) return vers;
  const x = Math.max(0, (now - a.t0) / a.duree);
  return a.de + (vers - a.de) * x * x * (3 - 2 * x);
}
function fonds3dAmbiance(o) {
  const now = performance.now(), duree = Math.max(0, (o.duree || 0) * 1000);
  for (const k of ['sol', 'ecl', 'brume']) {
    const v = o[k];
    if ((typeof v !== 'number' && typeof v !== 'function') || (v === FONDS3D_AMB[k].vers && !o.relance)) continue;
    const de = o.relance && now - FONDS3D_VU.quand < 1500 ? FONDS3D_VU[k] : fonds3dValeur(k, now);
    FONDS3D_AMB[k] = { de, vers: v, t0: now, duree };
  }
  /* Image fixe (ordinateur trop juste) : elle montre tout de suite la nouvelle lumière. Le minuteur a changé : on la refait sur place.
     La scène a changé : fondu au noir, et l'image suivante se dessine pendant le noir (classe « change », voir scene.css). */
  for (const f of FONDS3D_ACTIFS) {
    if (!f.fige || f.fx !== 'd') continue;
    if (o.relance || f.cv.classList.contains('change')) { if (!f.refaire || f.refaire < now) f.refaire = now; }
    else { f.cv.classList.add('change'); f.refaire = now + FONDS3D_NOIR; }
  }
}
/* Image fixe (ordinateur trop juste) et ciel qui bouge : on la refait quand le ciel a vraiment changé, pas plus d'une fois toutes les 4 s.
   L'éclipse totale, elle, arrive à l'heure : c'est l'image de 0:00. */
const FONDS3D_NOIR = 750;                        // durée du fondu au noir d'une image fixe (ms), un peu plus que la transition CSS
function fonds3dCielBouge(f, now) {
  if (!f.u || !f.u.uM || f.refaire) return false;     // seul le désert a un ciel
  const sol = fonds3dValeur('sol', now, true), ecl = fonds3dValeur('ecl', now, true);
  if ((ecl >= .999) !== (f.figeEcl >= .999)) return true;
  if (now - f.figeQuand < 4000) return false;
  return Math.abs(sol - f.figeSol) > .3 || Math.abs(ecl - f.figeEcl) > .05;
}

function fonds3dCouleur(el) {
  const v = getComputedStyle(el).getPropertyValue('--accent').trim() || '#FFD21F';
  const m = /^#?([0-9a-f]{6})$/i.exec(v);
  if (!m) return [1, .82, .12];
  const n = parseInt(m[1], 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}
/* Lance la fabrication d'un programme sans attendre le résultat : la page continue pendant que la carte graphique travaille */
function fonds3dLier(gl, vsrc, fsrc) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vsrc)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fsrc));
  gl.bindAttribLocation(pr, 0, 'a');
  gl.linkProgram(pr);
  return pr;
}
function fonds3dUniformes(gl, pr) {
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    if (FONDS3D_ESSAI) console.warn('fond 3D :', gl.getProgramInfoLog(pr), (gl.getAttachedShaders(pr) || []).map(x => gl.getShaderInfoLog(x)).join(' | '));
    return null;
  }
  const U = n => gl.getUniformLocation(pr, n);
  return { pr, uR: U('R'), uT: U('T'), uA: U('A'), uF: U('F'), uE: U('E'), uM: U('M'), uS: U('S'), uK: U('K'),
    uTC: U('TC'), uZ: U('Z'), uQ: U('Q'), uV: U('V'), uP: ['P0', 'P1', 'PC', 'PD', 'PM', 'PS'].map(U) };
}
function fonds3dTriangle(gl) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
/* Un fond simple, prêt tout de suite (sert au test du matériel) */
function fonds3dProgramme(gl, fx) {
  if (typeof FONDS3D[fx] !== 'string') return null;
  const u = fonds3dUniformes(gl, fonds3dLier(gl, FONDS3D_VERT, FONDS3D_COMMUN + FONDS3D[fx]));
  if (!u) return null;
  gl.useProgram(u.pr); fonds3dTriangle(gl);
  return u;
}
/* Prépare les programmes d'un fond : un seul dessin (a, b, c) ou deux (le désert : le relief, puis l'image finale) */
function fonds3dPreparer(f) {
  const gl = f.gl, src = FONDS3D[f.fx], seul = typeof src === 'string';
  fonds3dTriangle(gl);
  f.u = null; f.fin = null; f.up = null; f.cible = null;
  f.attente = [fonds3dLier(gl, seul ? FONDS3D_VERT : src.vert, seul ? FONDS3D_COMMUN + src : src.frag)];
  if (!seul && src.final) f.attente.push(fonds3dLier(gl, src.vert, src.final));
  if (!seul && src.final && src.plaques && src.images && !FONDS3D_SANS_IMAGES) { f.attente.push(fonds3dLier(gl, src.vert, src.plaques)); fonds3dImages(f); }
  f.para = gl.getExtension('KHR_parallel_shader_compile');
}
/* ----- Le désert en images rendues (Blender) : le relief vient d'images calculées rayon par rayon, la lumière reste vivante.
   On les charge pendant que les programmes se préparent ; s'il en manque une, le relief est calculé en direct, comme avant. ----- */
/* Sans les images rendues : pour les essais (d3p=0), et dans le retour des invités (preview=1), qui garde le relief calculé en direct :
   rien à télécharger, presque pas de mémoire, et il s'adapte tout seul aux petits appareils. Les images sont pour le live et la régie. */
const FONDS3D_SANS_IMAGES = /[?&](d3p=0|preview=1)\b/.test(location.search);
function fonds3dImages(f) {
  const P = FONDS3D[f.fx].images;
  if (f.plq) { f.plq.tex = {}; return; }                 // carte graphique réinitialisée : seules les textures sont à refaire
  const nom = e => 's' + String(e).padStart(2, '0') + '.webp';
  const q = f.plq = { P, nom, img: {}, tex: {}, vu: {}, pret: false, echec: false, debut: performance.now() };
  const noms = ['ciel.webp', 'donnees.png', 'masque.png', 'sable.png', 'lune.webp'].concat(P.sol.map(nom));
  let reste = noms.length;
  for (const n of noms) {
    const im = new Image();
    im.onload = () => { const fin = () => { q.img[n] = im; if (!--reste) q.pret = true; }; if (im.decode) im.decode().then(fin, fin); else fin(); };
    im.onerror = () => { q.echec = true; };
    im.src = P.dossier + n + '?v=' + P.v;
  }
}
/* Pose une image sur une unité de texture (et la fabrique la première fois) */
function fonds3dTexture(f, n, unite) {
  const gl = f.gl, q = f.plq;
  gl.activeTexture(gl.TEXTURE0 + unite);
  let t = q.tex[n];
  if (t) gl.bindTexture(gl.TEXTURE_2D, t);
  else {
    t = q.tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); q.neuve = true;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, q.img[n]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
    const fl = n === 'donnees.png' ? gl.NEAREST : gl.LINEAR;       // la profondeur tient sur deux octets : jamais mélangée entre voisins
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  q.vu[n] = performance.now();
}
/* Quelles images pour cette hauteur de soleil : les deux qui l'encadrent (ou la nuit, éclairée par la grande lune), et la suivante */
function fonds3dImagesChoix(q, sol) {
  const li = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  if (li(.35, .8, 1 - li(-9, -3, sol)) > .5) return ['lune.webp', 'lune.webp', -9, -9, null];
  const S = q.P.sol; let i = 0;
  while (i < S.length - 2 && sol < S[i + 1]) i++;
  return [q.nom(S[i]), q.nom(S[i + 1]), S[i], S[i + 1], i + 2 < S.length ? q.nom(S[i + 2]) : 'lune.webp'];
}
/* Les programmes sont-ils prêts ? true : oui ; false : pas encore ; null : la carte graphique n'en veut pas. */
function fonds3dPret(f, attendre) {
  if (!f.attente) return !!f.u;
  const gl = f.gl;
  if (!attendre && f.para && !f.attente.every(p => gl.getProgramParameter(p, f.para.COMPLETION_STATUS_KHR))) return false;
  const u = f.attente.map(p => fonds3dUniformes(gl, p));
  const n = f.attente.length;
  f.attente = null;
  if (!u[0] || (n > 1 && !u[1])) return null;
  f.u = u[0]; f.fin = u[1] || null; f.up = u[2] || null;      // sans le programme des images rendues, le relief se calcule en direct
  return true;
}
/* Lance un fond sur un <canvas>. Renvoie false si la carte graphique ne suit pas (le CSS de repli reste alors visible).
   opt.max : finesse à ne pas dépasser.
   opt.trous : fonction qui renvoie les éléments opaques posés devant le fond (les caméras) : inutile de calculer derrière.
   opt.racines : éléments à surveiller pour savoir tout de suite quand ces caméras bougent ou s'en vont.
   opt.echec : appelée si la carte graphique refuse le fond après coup (le désert se prépare sans bloquer la page). */
function lancerFond3D(cv, fx, force = 1, opt = {}) {
  if (!cv || !FONDS3D[fx]) return false;
  const reg = FONDS3D_REGLAGES[fx] || FONDS3D_REGLAGES.a;
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: reg.puissance || 'low-power', preserveDrawingBuffer: false });
  if (!gl) return false;
  const max = Math.min(reg.max, opt.max || reg.max);
  const f = { cv, gl, fx, force, reg, max, opt, u: null, fin: null, cible: null, attente: null, echelle: FONDS3D_FINESSE || (FONDS3D_ESSAI ? max : Math.min(reg.depart, max)), temps: [], fige: false, mort: false,
    couleur: fonds3dCouleur(cv), image: 0, sonde: 2, lourd: 0, refaire: 0, figeSol: 0, figeEcl: 0, figeQuand: 0, figeT: 0, px: new Uint8Array(4), trousCle: '', trousStables: 0, zones: null, masque: false, troue: false, memo: {},
    figeImages: false, sondeQuand: 0, essais: 0, reprise: 0, decal: 0 };
  fonds3dPreparer(f);
  if (typeof FONDS3D[fx] === 'string') {
    if (fonds3dPret(f, true) !== true) return false;       // les fonds simples répondent tout de suite, comme avant
    cv.classList.add('actif');
  }
  FONDS3D_ACTIFS.push(f);
  // carte graphique réinitialisée (veille, pilote) : on repart proprement plutôt que de rester noir
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', () => { fonds3dPreparer(f); f.image = 0; f.sonde = 2; if (f.fige) f.refaire = 1; });
  // une caméra qui bouge, s'estompe ou s'en va : on rebouche derrière elle tout de suite, avant même que la page ne l'affiche
  if (opt.trous && opt.racines && typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => { if (fonds3dBouge(f)) fonds3dDessiner(f, performance.now(), true); });
    for (const el of opt.racines) obs.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
  }
  if (!fonds3dBoucle) { fonds3dBoucle = true; requestAnimationFrame(fonds3dTour); setInterval(fonds3dAjuster, 2000); }
  return true;
}
function fonds3dVisible(f) {
  if (!f.cv.isConnected) return false;
  if (f.cv.closest('.cachee')) return false;          // scène pas à l'écran
  return f.cv.offsetWidth > 0;
}
function fonds3dTour(now) {
  requestAnimationFrame(fonds3dTour);
  if (document.hidden) return;
  const tour = now - fonds3dAvant >= FONDS3D_PAS - 2;
  if (tour) fonds3dAvant = now;
  for (let i = FONDS3D_ACTIFS.length - 1; i >= 0; i--) {
    const f = FONDS3D_ACTIFS[i];
    if (!f.cv.isConnected) { const e = f.gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); FONDS3D_ACTIFS.splice(i, 1); continue; }
    if (tour && f.fige && fonds3dCielBouge(f, now)) f.refaire = now;
    if (tour) fonds3dDessiner(f, now, false);
    else if (fonds3dBouge(f)) fonds3dDessiner(f, now, true);      // entre deux images, on vérifie quand même que rien n'a bougé
  }
}

/* ----- Derrière les caméras, inutile de calculer le désert : on ne dessine que ce qui dépasse ----- */
/* Un élément cache-t-il vraiment tout ce qui est derrière lui ? (opaque, droit, à angles presque vifs, ni découpé ni en fondu) */
function fonds3dOpaque(el, fin, vus) {
  const cs = getComputedStyle(el);
  if (cs.opacity !== '1' || cs.visibility !== 'visible' || cs.display === 'none') return false;
  if (cs.clipPath && cs.clipPath !== 'none') return false;
  const mq = cs.maskImage || cs.webkitMaskImage; if (mq && mq !== 'none') return false;
  if (parseFloat(cs.borderTopLeftRadius) > 6 || /%/.test(cs.borderTopLeftRadius)) return false;
  if (!/^rgb\(/.test(cs.backgroundColor)) return false;                         // fond transparent ou translucide
  const tr = cs.transform;
  if (tr && tr !== 'none') { const m = /^matrix\(([^)]+)\)$/.exec(tr); if (!m) return false; const v = m[1].split(',').map(Number); if (Math.abs(v[1]) > 1e-4 || Math.abs(v[2]) > 1e-4) return false; }
  // ses parents non plus ne doivent pas être en fondu
  for (let p = el.parentElement; p && p !== fin; p = p.parentElement) {
    if (!vus.has(p)) { const c = getComputedStyle(p); vus.set(p, c.opacity === '1' && c.visibility === 'visible' && (!c.clipPath || c.clipPath === 'none')); }
    if (!vus.get(p)) return false;
  }
  return true;
}
/* Les rectangles que les caméras cachent en ce moment (en parts de l'image, origine en bas à gauche), et leur signature */
function fonds3dTrous(f, r) {
  const els = f.opt.trous();
  let cle = '';
  const trous = [], vus = new Map(), fin = f.cv.parentElement;
  const m = 3 * r.width / (f.cv.offsetWidth || r.width);                        // 3 px de marge, à l'échelle de la page
  for (const el of els || []) {
    const b = el.getBoundingClientRect();
    if (b.width < 80 * m / 3 || b.height < 80 * m / 3 || !fonds3dOpaque(el, fin, vus)) continue;
    const t = [Math.max(0, (b.left + m - r.left) / r.width), Math.max(0, (r.bottom - b.bottom + m) / r.height), Math.min(1, (b.right - m - r.left) / r.width), Math.min(1, (r.bottom - b.top - m) / r.height)];
    if (t[2] - t[0] < .02 || t[3] - t[1] < .02) continue;
    trous.push(t); cle += t.map(v => v.toFixed(4)).join(',') + ';';
  }
  return { trous, cle };
}
/* La dernière image a été dessinée avec des trous, et une caméra a bougé depuis : il faut reboucher. */
function fonds3dBouge(f) {
  if (!f.troue || !f.image || f.mort || !fonds3dVisible(f)) return false;
  return fonds3dTrous(f, f.cv.getBoundingClientRect()).cle !== f.trousCle;
}
/* Renvoie les zones encore visibles, ou null s'il faut tout dessiner (rien à cacher, ou des caméras encore en mouvement). */
function fonds3dZones(f, r) {
  if (!f.opt.trous || r.width < 2) return null;
  const { trous, cle } = fonds3dTrous(f, r);
  if (cle !== f.trousCle) { f.trousCle = cle; f.trousStables = 0; f.zones = null; return null; }
  if (!cle || ++f.trousStables < 3) return null;
  if (!f.zones) f.zones = fonds3dDecouper(trous);
  return f.zones.length <= 72 ? f.zones : null;
}
/* L'image moins les rectangles cachés : une liste de rectangles qui ne se chevauchent pas */
function fonds3dDecouper(trous) {
  let zones = [[0, 0, 1, 1]];
  for (const t of trous) {
    const suite = [];
    for (const z of zones) {
      if (t[0] >= z[2] || t[2] <= z[0] || t[1] >= z[3] || t[3] <= z[1]) { suite.push(z); continue; }
      if (t[1] > z[1]) suite.push([z[0], z[1], z[2], t[1]]);
      if (t[3] < z[3]) suite.push([z[0], t[3], z[2], z[3]]);
      const y0 = Math.max(z[1], t[1]), y1 = Math.min(z[3], t[3]);
      if (t[0] > z[0]) suite.push([z[0], y0, t[0], y1]);
      if (t[2] < z[2]) suite.push([t[2], y0, z[2], y1]);
    }
    zones = suite;
  }
  return zones;
}

/* Dessine une image d'un fond. `entier` : sans rien sauter derrière les caméras. */
function fonds3dDessiner(f, now, entier) {
  const gl = f.gl;
  if (f.mort || !fonds3dVisible(f) || gl.isContextLost()) return;
  if (f.attente) {
    const p = fonds3dPret(f, false);
    if (p === false) return;
    if (p === null) { f.mort = true; f.cv.classList.remove('actif'); if (f.opt.echec) f.opt.echec(); return; }
  }
  // le désert en images rendues : on les attend un instant plutôt que de montrer d'abord un autre paysage
  const q = f.plq, r = f.cv.getBoundingClientRect(), asp = r.width / Math.max(1, r.height);
  if (q && !q.pret && !q.echec && !f.image && now - q.debut < 8000) return;
  const plq = !!(q && q.pret && f.up && asp > 1.6 && asp < 1.9);
  if (plq && f.fige && !f.figeImages) { f.fige = false; f.refaire = 0; f.cv.classList.remove('fige', 'change'); }
  // image fixe décidée avec les images rendues (appareil qui peinait) : on réessaie un peu plus tard, il n'était peut-être qu'occupé.
  // Le paysage repart exactement de là où il s'était arrêté : pas de saut à l'écran.
  if (plq && f.fige && f.figeImages && f.reprise && now > f.reprise && !f.refaire && !FONDS3D_TFIXE) {
    f.decal = f.figeT - (now - fonds3dT0) / 1000;
    f.fige = f.figeImages = false; f.lourd = 0; f.reprise = 0; f.sondeQuand = now + 1500; f.cv.classList.remove('fige');
  }
  if (f.fige) { if (!f.refaire || now < f.refaire) return; f.refaire = 0; entier = true; }
  // une image fixe garde le même paysage d'une fois sur l'autre : seule la lumière change
  if (f.fige && !f.figeT) { const t = (now - fonds3dT0) / 1000 + f.decal; f.figeT = f.reg.calme ? f.reg.calme(t) : t; }
  const T = FONDS3D_TFIXE ? +FONDS3D_TFIXE : f.fige ? f.figeT : (now - fonds3dT0) / 1000 + f.decal;
  // taille réelle à l'écran (la page est mise à l'échelle : on se base sur ce qui est vraiment affiché)
  const plein = Math.min(f.reg.large, r.width * Math.min(devicePixelRatio || 1, 2));
  const t1 = performance.now();
  const sol = fonds3dValeur('sol', now, f.fige), ecl = fonds3dValeur('ecl', now, f.fige), brume = fonds3dValeur('brume', now, f.fige);
  FONDS3D_VU.sol = sol; FONDS3D_VU.ecl = ecl; FONDS3D_VU.brume = brume; FONDS3D_VU.quand = now;
  if (f.fige) { f.figeSol = sol; f.figeEcl = ecl; f.figeQuand = now; }
  const uniformes = (u, w, h) => {
    gl.useProgram(u.pr);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.uR, w, h); gl.uniform1f(u.uT, T);
    gl.uniform3f(u.uA, f.couleur[0], f.couleur[1], f.couleur[2]);
    gl.uniform1f(u.uF, .65 + .35 * f.force); gl.uniform1f(u.uE, f.force);
    if (u.uM) gl.uniform4f(u.uM, sol * Math.PI / 180, ecl, brume, f.opt.vue || 0);
    if (u.uTC) gl.uniform1f(u.uTC, plq ? q.P.T : T);
    if (u.uZ) gl.uniform3f(u.uZ, cadre[0], cadre[1], cadre[2]);
  };
  // images rendues : la caméra ne bouge plus, alors le cadre respire (il se resserre et dérive très lentement)
  const cadre = [1, 0, 0];
  /* ... et la caméra bouge pour de vrai, de quelques mètres : elle avance à mesure que le soleil descend (trois mètres en tout)
     et flotte très légèrement. Chaque dune glisse selon sa distance : c'est ce qui donne le relief. */
  const pas = [0, 0, 0];
  if (plq) {
    const x = Math.min(1, Math.max(0, (12 - sol) / 21)), mouv = FONDS3D_TFIXE && /[?&]d3v=0\b/.test(location.search) ? 0 : 1;
    pas[0] = .8 * Math.sin(T * .05) * mouv; pas[1] = .22 * Math.sin(T * .037 + 2) * mouv;
    pas[2] = Math.max(0, 3.2 * x * x * (3 - 2 * x) + .5 + .5 * Math.sin(T * .031)) * mouv;
  }
  let zones = null;
  if (!f.fin) {
    // un seul dessin, en petite taille, que la page agrandit
    const w = Math.max(160, Math.round(plein * f.echelle)), h = Math.max(90, Math.round(w * r.height / Math.max(1, r.width)));
    if (f.cv.width !== w || f.cv.height !== h) { f.cv.width = w; f.cv.height = h; }
    uniformes(f.u, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  } else {
    // deux dessins : le relief dans une image intermédiaire, puis l'image finale à la taille de l'écran
    // Les images rendues affichées en petit (l'aperçu de la régie) : on dessine jusqu'à deux fois plus grand et le navigateur réduit,
    // sinon les rides du sable, plus fines qu'un pixel, fourmilleraient.
    const W = Math.max(160, Math.round(plq ? Math.max(plein, Math.min(1280, plein * 2)) : plein)), H = Math.max(90, Math.round(W * r.height / Math.max(1, r.width)));
    const w = plq ? W : Math.max(96, Math.round(W * f.echelle)), h = plq ? H : Math.max(54, Math.round(H * f.echelle));
    if (f.cv.width !== W || f.cv.height !== H) { f.cv.width = W; f.cv.height = H; }
    if (!f.cible) {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      f.cible = { tex, fb: gl.createFramebuffer(), w: 0, h: 0 };
    }
    gl.bindTexture(gl.TEXTURE_2D, f.cible.tex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.cible.fb);
    let neuf = false;
    if (f.cible.w !== w || f.cible.h !== h) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.cible.tex, 0);
      f.cible.w = w; f.cible.h = h; neuf = true;
    }
    zones = entier || neuf ? null : fonds3dZones(f, r);
    const passe = (u, cw, ch, marge) => {
      uniformes(u, cw, ch);
      if (u.uS) gl.uniform1i(u.uS, 0);
      if (u.uK) gl.uniform3f(u.uK, 1 / w, 1 / h, w / W);
      if (!zones) { gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
      gl.enable(gl.SCISSOR_TEST);
      for (const z of zones) {
        const x0 = Math.max(0, Math.floor(z[0] * cw) - marge), y0 = Math.max(0, Math.floor(z[1] * ch) - marge);
        const x1 = Math.min(cw, Math.ceil(z[2] * cw) + marge), y1 = Math.min(ch, Math.ceil(z[3] * ch) + marge);
        if (x1 > x0 && y1 > y0) { gl.scissor(x0, y0, x1 - x0, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      }
      gl.disable(gl.SCISSOR_TEST);
    };
    if (plq) {
      const c = fonds3dImagesChoix(q, sol);
      fonds3dTexture(f, c[0], 1); fonds3dTexture(f, c[1], 2); fonds3dTexture(f, 'ciel.webp', 3); fonds3dTexture(f, 'donnees.png', 4); fonds3dTexture(f, 'masque.png', 5); fonds3dTexture(f, 'sable.png', 6);
      if (c[4] && !q.tex[c[4]]) fonds3dTexture(f, c[4], 7);              // la suivante, d'avance : pas d'à-coup au moment d'en changer
      const soleils = Object.keys(q.tex).filter(n => /^(s\d|lune)/.test(n));
      if (soleils.length > 4) { soleils.sort((a, b) => q.vu[a] - q.vu[b]); gl.deleteTexture(q.tex[soleils[0]]); delete q.tex[soleils[0]]; }
      gl.activeTexture(gl.TEXTURE0);
      gl.useProgram(f.up.pr);
      f.up.uP.forEach((l, i) => { if (l) gl.uniform1i(l, i + 1); });
      gl.uniform4f(f.up.uQ, c[2], c[3], q.P.cle || 1, T % 3600);
      gl.uniform3f(f.up.uV, pas[0], pas[1], pas[2]);
      passe(f.up, w, h, 3);
    } else passe(f.u, w, h, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (zones) {
      // derrière les caméras : un aplat couleur sable plutôt que du noir, au cas où l'une d'elles s'estompe entre deux images
      const nuit = Math.min(1, Math.max(0, (-sol - 2) / 6));
      gl.clearColor(.42 * (1 - nuit) + .03 * nuit, .28 * (1 - nuit) + .045 * nuit, .17 * (1 - nuit) + .09 * nuit, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    passe(f.fin, W, H, 0);
    // la finesse se règle à part selon que les caméras cachent le décor ou non : on retrouve la bonne en changeant de scène
    const masque = !!zones || f.trousCle !== '';
    if (!entier && masque !== f.masque) {
      if (!FONDS3D_ESSAI && !FONDS3D_FINESSE) {
        f.memo[f.masque ? 'm' : 'p'] = f.echelle;
        f.echelle = f.memo[masque ? 'm' : 'p'] || (masque ? f.echelle : Math.min(f.echelle, f.reg.depart));
        f.sonde = 3;
      }
      f.masque = masque;
    }
    f.troue = !!zones;
  }
  if (!f.image++) f.cv.classList.add('actif');
  if (f.fige) f.cv.classList.remove('change');
  if (plq) {
    /* Des images rendues : la carte graphique a peu à faire, et rien à régler. Un appareil très juste (vieux portable, téléphone
       d'un invité) peut quand même peiner : de temps en temps, on attend la fin réelle du dessin pour savoir ce qu'il coûte. S'il
       coûte trop cher plusieurs secondes de suite, on garde une image fixe, refaite quand la lumière change (voir fonds3dCielBouge). */
    const neuve = q.neuve; q.neuve = false;
    if (!f.sondeQuand) f.sondeQuand = now + 4000;                 // la mise en route de la page ne compte pas
    if (FONDS3D_ESSAI || FONDS3D_FINESSE || FONDS3D_TFIXE || f.fige || entier || neuve || now < f.sondeQuand) return;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, f.px);
    const ms = performance.now() - t1;
    if (ms <= 15) { f.lourd = 0; f.sondeQuand = now + (ms > 9 ? 1500 : 5000); return; }
    f.sondeQuand = now + 700;
    if (++f.lourd < (ms > 150 ? 2 : 4)) return;
    // quelque chose passe sous le sable : on attend qu'il soit passé (sauf si l'appareil n'avance vraiment plus)
    const t = (now - fonds3dT0) / 1000 + f.decal, calme = f.reg.calme ? f.reg.calme(t) : t;
    if (calme !== t && ms <= 150) { f.lourd--; f.sondeQuand = now + 1000; return; }
    f.fige = f.figeImages = true; f.figeT = calme; f.refaire = now; f.cv.classList.add('fige');
    f.reprise = ++f.essais <= 3 ? now + 20000 * (1 << (f.essais - 1)) : 0;      // on réessaie après 20 s, 40 s, 80 s, puis on n'insiste plus
    return;
  }
  if (!f.reg.mesure) { f.temps.push(performance.now() - t1); return; }
  // le désert : de temps en temps, on attend la fin réelle du dessin pour savoir ce qu'il coûte
  if (FONDS3D_ESSAI || FONDS3D_FINESSE || f.fige || entier || (f.masque && !zones) || --f.sonde > 0) return;
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, f.px);
  fonds3dRegler(f, performance.now() - t1);
}
/* Finesse du désert d'après une mesure (ms pour une image). On vise 11 ms : à 30 images par seconde,
   la carte graphique garde les deux tiers de son temps pour les caméras et l'encodage. */
function fonds3dRegler(f, ms) {
  if (f.image <= 3) { f.sonde = 2; return; }                    // les premières images comptent la mise en route
  if (ms > 15) {
    if (f.echelle <= f.reg.min + .001) {
      // au plus petit et toujours trop lourd : trois mesures de suite, puis une seule belle image, fixe
      // (fondu au noir, et la belle image revient : pas de saut à l'écran)
      if (ms > 26 && ++f.lourd >= 3) { f.fige = true; f.echelle = Math.min(f.max, .8); f.refaire = performance.now() + FONDS3D_NOIR; f.cv.classList.add('fige', 'change'); return; }
    } else f.lourd = 0;
    f.echelle = Math.max(f.reg.min, f.echelle * Math.min(.92, Math.max(.6, Math.sqrt(11 / ms))));
    f.sonde = 6;
  } else if (ms < 6.5 && f.echelle < f.max - .001) {
    f.lourd = 0;
    f.echelle = Math.min(f.max, f.echelle * Math.min(1.25, Math.sqrt(9 / Math.max(ms, .5))));
    f.sonde = 12;
  } else { f.lourd = 0; f.sonde = 90; }
}
/* Toutes les 2 s, pour les fonds doux : trop lent → moins fin ; toujours trop lent au plus bas → image fixe. Assez rapide → un peu plus fin. */
function fonds3dAjuster() {
  for (const f of FONDS3D_ACTIFS) {
    f.couleur = fonds3dCouleur(f.cv);
    if (f.reg.mesure || f.temps.length < 5) continue;
    const moy = f.temps.reduce((a, b) => a + b, 0) / f.temps.length; f.temps = [];
    if (moy > 9 && f.echelle > f.reg.min) f.echelle = Math.max(f.reg.min, f.echelle * .8);
    else if (moy > 14) { f.fige = true; f.cv.classList.add('fige'); }
    else if (moy < 3 && f.echelle < f.max) f.echelle = Math.min(f.max, f.echelle * 1.1);
  }
}

/* ----- Test du matériel (au clic sur « Nouveau live ») : la carte graphique suit-elle ? ----- */
function resultatMateriel3D() {
  try { const r = JSON.parse(localStorage.getItem(FONDS3D_CLE) || 'null'); return r && typeof r.ok === 'boolean' ? r : null; } catch (e) { return null; }
}
/* Les visuels 3D sont proposés si le test est bon, ou s'il n'a pas encore été fait et que WebGL existe */
function fonds3dDispo() {
  const r = resultatMateriel3D();
  if (r) return r.ok;
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl'); } catch (e) { return false; }
}
function testerMateriel3D() {
  return new Promise(fin => {
    const garder = r => { try { localStorage.setItem(FONDS3D_CLE, JSON.stringify(Object.assign(r, { quand: Date.now() }))); } catch (e) {} fin(r); };
    const cv = document.createElement('canvas'); cv.width = 480; cv.height = 270;
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return garder({ ok: false, raison: 'webgl' });
    const u = fonds3dProgramme(gl, 'c');                 // le plus lourd des trois
    if (!u) return garder({ ok: false, raison: 'shader' });
    gl.viewport(0, 0, 480, 270); gl.uniform2f(u.uR, 480, 270); gl.uniform3f(u.uA, 1, .82, .12); gl.uniform1f(u.uF, 1); gl.uniform1f(u.uE, 1);
    const px = new Uint8Array(4);
    const dessin = t => { gl.uniform1f(u.uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    dessin(0);                                           // la première image compte la mise en route, on l'écarte
    const t0 = performance.now();
    for (let i = 1; i <= 8; i++) dessin(i * .2);
    const ms = (performance.now() - t0) / 8;
    const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext();
    // 480×270 ≈ la taille d'un fond en finesse moyenne : moins de 12 ms laisse de la marge à 30 images par seconde
    garder({ ok: ms < 12, ms: Math.round(ms * 10) / 10, raison: ms < 12 ? '' : 'lent' });
  });
}
