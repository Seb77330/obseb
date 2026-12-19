/* MESA : le désert en vraie 3D (fond « d », thème Désert).
   Un champ de dunes calculé pixel par pixel par la carte graphique : le relief est une formule, pas une image,
   donc les crêtes restent nettes à toutes les tailles. Ombres portées du soleil bas, sable soufflé à contre-jour
   au-dessus des crêtes, rides du sable, brume, deux lunes, muraille rocheuse au loin, et de temps en temps
   quelque chose qui passe sous le sable.
   Deux dessins par image (voir js/fonds3d.js) :
     frag  : le relief seul, à la finesse que la carte graphique peut tenir (couleur × couverture, couverture) ;
     final : le ciel, le soleil, les lunes, les étoiles et le grain, toujours en pleine définition, posés derrière le relief.
   Le même monde sert à l'intro, au direct et à l'outro : seule l'ambiance change (uniform M).
     M.x : hauteur du soleil en radians (7° heure dorée, 4° fin de journée, -9° nuit)
     M.y : éclipse, de 0 (aucune) à 1 (totale)
     M.z : brume en plus, de 0 à 1
   Chargé après js/fonds3d.js, qui fournit le moteur (rythme, finesse automatique).
   Mise au point : faire précéder frag et final de « #define LABO » et passer opt.vue à lancerFond3D pour une vue de contrôle
     (1 : nombre de pas du rayon, 2 : ombre, 3 : normales, 4 : bords et sable soufflé, 5 : relief brut, 6 : lumière).
   Dans l'adresse de la sortie : d3=max (pleine définition, sans réglage), d3e=.5 (finesse imposée), d3t=45 (temps arrêté). */
'use strict';

/* ----- Le relief, partagé par les trois programmes (la caméra et le ver sont placés par le vertex shader) ----- */
const FONDS3D_DESERT_RELIEF = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R; uniform float T; uniform vec3 A; uniform float F; uniform float E; uniform vec4 M;
uniform float TC; uniform vec3 Z;       // TC : le temps de la caméra (arrêté quand le relief vient des images rendues) ; Z : zoom et décalage du cadre
varying vec3 vO; varying vec4 vVer; varying vec2 vVerD;
const float L1=240., H1=34., C1=.76, L2=58., H2=2.;
const vec2 D1=vec2(-.878,-.479), D2=vec2(-.98,-.199);
/* profil d'une dune : longue pente au vent, crête vive, face d'avalanche raide */
float profil(float t){ float a=t/C1; return min(a*sqrt(a),(1.-t)/(1.-C1)); }
/* les grandes dunes, des crêtes qui serpentent. x : la phase (une crête quand phase - C1 passe un entier),
   yz : sa pente exacte, w : la densité locale des crêtes (pour leur hauteur) */
vec4 phase1(vec2 p){
  float a=dot(p,D1)/L1; vec2 g=D1/L1; float s;
  s=dot(p,vec2(-.00242,.01184))+1.3; a+=.21*sin(s); g+=.21*cos(s)*vec2(-.00242,.01184);
  s=dot(p,vec2(.00416,.00628))+4.1;  a+=.26*sin(s); g+=.26*cos(s)*vec2(.00416,.00628);
  float w=length(g);
  s=dot(p,vec2(-.01419,.01439))+.5;  a+=.06*sin(s); g+=.06*cos(s)*vec2(-.01419,.01439);
  return vec4(a,g,w);
}
float socle(vec2 p){ return 9.*sin(dot(p,vec2(.0021,.0021))+1.)+7.*sin(dot(p,vec2(-.0034,.0034))+2.7); }
/* hauteur des crêtes à cet endroit : des dunes plus espacées sont plus hautes */
float ampli(vec2 p, float g){ return H1*clamp(inversesqrt(L1*g),.72,1.4)*(.76+.24*sin(dot(p,vec2(.0024,.0016))+.6)*sin(dot(p,vec2(-.0012,.0021))+3.9)); }
/* ondulations douces posées sur la pente au vent des grandes dunes */
float dune2(vec2 p, float t1){
  float a=dot(p,D2)/L2+.25*sin(dot(p,vec2(.0131,-.0131))+2.)+.15*sin(dot(p,vec2(.011,.0312))+5.);
  float b=dot(p,vec2(.0263,-.0191))+1.7*sin(dot(p,vec2(.0052,.0071))+1.);
  return H2*(1.-smoothstep(C1-.22,C1,t1))*smoothstep(0.,.14,t1)*(.5-.5*cos(6.2832*a))*(.6+.4*sin(b));   // nulles sur la crête
}
`;

/* ----- L'heure qu'il fait, partagée par les deux dessins : lumière, couleur de l'air, caméra, rendu des couleurs ----- */
const FONDS3D_DESERT_AIR = `
float gPx, gDeg, gJour, gNuit, gVis;
vec3 gSol, gCle, gSolCol, gCleCol, gAmb, gOcc, gLune1, gLune2;

float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); i=mod(i,256.);
  vec2 j=mod(i+1.,256.);
  return mix(mix(h21(i),h21(vec2(j.x,i.y)),f.x), mix(h21(vec2(i.x,j.y)),h21(j),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*bruit(p); p=p*2.03+vec2(17.7,9.2); a*=.5; } return v; }

/* la caméra : elle avance vers le soleil, le regard à peine baissé, avec un très léger balancement */
float focale(float asp){ return asp>1.?1.25:1.05; }
void camera(float asp, out vec3 fw, out vec3 rt, out vec3 up){
  float lacet=.022*sin(TC*.043);
  float tang=(asp>1.?-.045:-.0286)+.006*sin(TC*.031);
  fw=vec3(sin(lacet)*cos(tang),sin(tang),cos(lacet)*cos(tang));
  rt=normalize(vec3(fw.z,0.,-fw.x)); up=cross(fw,rt);
}

void ambiance(float asp){
  gDeg=M.x*57.2958;
  gJour=smoothstep(-2.,14.,gDeg); gNuit=1.-smoothstep(-9.,-3.,gDeg);
  // le soleil est droit devant, au centre de l'image : on avance vers lui
  gSol=vec3(0.,sin(M.x),cos(M.x));
  // les deux lunes (plus hautes et resserrées quand l'image est verticale)
  gLune1=asp>1.?normalize(vec3(-.42,.172,.89)):normalize(vec3(-.146,.3,.92));
  gLune2=asp>1.?normalize(vec3(.27,.1,.96)):normalize(vec3(.135,.25,.959));
  // l'éclipse : la grande lune glisse devant le soleil
  vec3 tu=normalize(cross(gSol,vec3(0.,1.,0.))), tv=cross(tu,gSol);
  float ecart=(1.-M.y)*2.4*.019;
  gOcc=normalize(gSol+(tu*.8+tv*.6)*ecart);
  gVis=mix(.02,1.,smoothstep(.0,1.9,(1.-M.y)*2.4));
  vec3 teinte=mix(vec3(1.,.36,.1),vec3(1.,.72,.44),smoothstep(0.,11.,gDeg));
  teinte=mix(teinte,A*1.25,.15);
  gSolCol=teinte*3.6*smoothstep(-1.4,2.,gDeg)*gVis;
  // lumière principale : le soleil, puis la grande lune quand il fait nuit
  float n=smoothstep(.35,.8,gNuit);
  gCle=n>.5?normalize(vec3(.5,.3,.62)):gSol;
  gCleCol=n>.5?vec3(.3,.46,.95)*.46*smoothstep(.5,1.,n):gSolCol*(1.-smoothstep(0.,.5,n));
  gAmb=mix(mix(vec3(.05,.056,.115),vec3(.085,.105,.185),gJour),vec3(.016,.028,.066),gNuit)*mix(.22,1.,gVis);
}

/* le dégradé du ciel et le halo du soleil, sans les astres : sert aussi de couleur à la brume */
vec3 atmo(vec3 rd, float serre){
  float y=clamp(rd.y,0.,1.);
  float az=dot(normalize(rd.xz),normalize(gSol.xz))*.5+.5; az=az*az*az;
  float k=exp(-y*6.5);
  vec3 cJ=mix(vec3(.035,.07,.15),mix(vec3(.34,.25,.24),vec3(.8,.42,.17),az),k);
  vec3 cC=mix(vec3(.02,.035,.1),mix(vec3(.16,.13,.21),vec3(1.1,.4,.11),az),pow(k,.8));
  vec3 cN=mix(vec3(.004,.009,.026),mix(vec3(.016,.026,.058),vec3(.07,.05,.062),az),k);
  vec3 c=mix(mix(cC,cJ,gJour),cN,gNuit);
  // pendant l'éclipse : le ciel s'assombrit, une lueur de couchant reste tout autour de l'horizon
  c=mix(mix(vec3(.01,.018,.05),vec3(.55,.2,.06),k*k),c,gVis);
  float mu=max(dot(rd,gSol),0.);
  vec3 halo=mix(vec3(1.,.46,.16),vec3(1.,.8,.56),gJour)*smoothstep(-9.,2.,gDeg);
  c+=halo*(pow(mu,7.)*.1+(pow(mu,48.)*.26+pow(mu,420.)*.62)*serre)*mix(.05,1.,gVis);
  return c;
}

vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
/* de la lumière calculée à la couleur affichée (la nuit, la lumière de lune tire sur le bleu : nuit américaine) */
vec3 developper(vec3 c){ c*=mix(vec3(1.),vec3(.7,.9,1.32),gNuit); return pow(aces(c*F*.72),vec3(.4545)); }
`;

const FONDS3D_DESERT = {
vert: FONDS3D_DESERT_RELIEF + `
attribute vec2 a;
void main(){
  gl_Position=vec4(a,0.,1.);
  vec2 c=vec2(20.+60.*sin(TC*.017),TC*6.5);
  vec4 f=phase1(c);
  vO=vec3(c.x,socle(c)+ampli(c,f.w)+H2+14.,c.y);
  // le ver : un passage au loin toutes les 55 s, d'un bord à l'autre, une fois dans un sens, une fois dans l'autre
  float k=floor((T+29.)/55.), tt=T+29.-k*55.;
  float sens=mod(k,2.)<.5?1.:-1.;
  float h=fract(sin(k*12.9898+4.1)*43758.5453);
  vec2 dir=normalize(vec2(-sens,-.2+.12*h));
  vec2 tete=c+vec2(sens*660.,640.+220.*h)+dir*62.*tt;
  vec4 g=phase1(tete);
  vVer=vec4(tete,socle(tete)+.55*ampli(tete,g.w),smoothstep(0.,3.,tt)*(1.-smoothstep(18.,22.,tt))*step(.05,E));
  vVerD=dir;
}`,

/* ===== Premier dessin : le relief ===== */
frag: FONDS3D_DESERT_RELIEF + FONDS3D_DESERT_AIR + `
const float SE=.16, SF=.9, TMAX=5600.;
float gVerZone;
#ifdef LABO
vec3 gDbg, gDbgN;
#endif

/* le dos du ver : un long bourrelet de sable qui avance, annelé, plus haut à la tête */
float ver(vec2 p){
  if(vVer.w<=0.) return 0.;
  vec2 d=p-vVer.xy;
  float al=dot(d,vVerD), ac=dot(d,vec2(-vVerD.y,vVerD.x));
  if(abs(ac)>70.||al>45.||al<-560.) return 0.;
  gVerZone=1.;
  float env=(1.-smoothstep(-8.,34.,al))*exp(min(al,0.)/190.);
  return vVer.w*9.*env*exp(-ac*ac/480.)*(1.+.12*sin(al*.13));
}
float hauteurT(vec2 p, out float t1){ vec4 f=phase1(p); t1=fract(f.x); return socle(p)+ampli(p,f.w)*profil(t1)+dune2(p,t1)+ver(p); }
float hauteur(vec2 p){ float t1; return hauteurT(p,t1); }

/* Ombres portées : ce sont les crêtes qui font de l'ombre, et on sait où elles sont (là où la phase passe un entier).
   On suit le rayon vers le soleil en ne regardant que la phase, on tombe pile sur chaque crête traversée
   et on mesure de combien le rayon passe au-dessus. Bord net près de la crête, doux plus loin : une vraie pénombre. */
float phaseS(vec2 p){
  return dot(p,D1)/L1+.21*sin(dot(p,vec2(-.00242,.01184))+1.3)+.26*sin(dot(p,vec2(.00416,.00628))+4.1)+.06*sin(dot(p,vec2(-.01419,.01439))+.5)-C1;
}
/* gh : la pente du sable au point éclairé ; ev, eh : de combien ce point se déplace quand on passe au pixel du dessus
   et au pixel d'à côté (l'empreinte du pixel sur le sable). On en tire, pour chaque crête qui fait de l'ombre, de combien
   la marge du rayon de soleil change d'un pixel à l'autre : c'est la largeur à donner au bord de l'ombre pour qu'il
   soit lisse à l'écran, même quand le soleil rase une crête dans sa longueur. */
float ombre(vec3 p, vec3 l, vec2 gh, vec2 ev, vec2 eh){
  float res=1.;
  float pas=clamp(3.2/max(l.y,.02),30.,48.);
  float fa=phaseS(p.xz), ta=0.;
  float lh=length(l.xz); vec2 u=l.xz/lh; float pente=l.y/lh;
  for(int i=0;i<16;i++){
    float tb=ta+pas;
    float fb=phaseS(p.xz+l.xz*tb);
    float ka=floor(fa), kb=floor(fb);
    if(ka!=kb){
      float cible=max(ka,kb);
      float tc=ta+(cible-fa)/(fb-fa)*pas;
      float fc=phaseS(p.xz+l.xz*tc);
      float t2=(fc-cible)*(fa-cible)<0.?tc+(cible-fc)*(tc-ta)/(fc-fa+1e-9*sign(fc-fa)):tc+(cible-fc)*(tb-tc)/(fb-fc+1e-9*sign(fb-fc));
      tc=clamp(t2,ta,tb);
      vec2 q=p.xz+l.xz*tc;
      vec4 fq=phase1(q);
      float d=p.y+l.y*tc-(socle(q)+ampli(q,fq.w));
      float k=dot(fq.yz,u);
      vec2 gd=gh-pente*fq.yz*(k/(k*k+.015*dot(fq.yz,fq.yz)));    // variation de la marge quand le point éclairé bouge
      float flou=.75*length(vec2(dot(gd,ev),dot(gd,eh)));
      res=min(res,smoothstep(-1.,1.,d/(tc*.017+.03+flou)));
      if(res<.004) break;
    }
    fa=fb; ta=tb;
    if(p.y+l.y*tb>socle(p.xz)+72.) break;
  }
  return res;
}

vec3 sable(vec3 p, float t, vec3 rd){
  vec4 f=phase1(p.xz);
  float t1=fract(f.x), am=ampli(p.xz,f.w);
  float h0=socle(p.xz)+am*profil(t1)+dune2(p.xz,t1)+ver(p.xz);
  // la pente du sable, mesurée sur la vraie taille du pixel posé au sol : vu de biais, un pixel s'étire dans le sens
  // du regard, et c'est sur cette longueur qu'il faut lisser, sinon les lignes lointaines font des escaliers
  float e=max(.05,t*gPx*1.5);
  vec2 ax=normalize(rd.xz), ay=vec2(-ax.y,ax.x);
  float lx=length(rd.xz);
  float ras=max(am*(t1<C1?1.5*sqrt(t1/C1)/C1:-1./(1.-C1))*dot(f.yz,ax)*lx-rd.y,.035);
  float el=clamp(t*gPx/ras,e,16.);
  // jamais à cheval sur une crête dans le sens du regard : chaque versant garde sa vraie pente jusqu'au bord
  // (c'est la part du pixel couverte par la crête, calculée par la marche du rayon, qui fait la transition)
  float gc=f.x-C1;
  el=min(el,max(.9*min(fract(gc),1.-fract(gc))/max(abs(dot(f.yz,ax)),1e-5),.02));
  float sa=(hauteur(p.xz+ax*el)-hauteur(p.xz-ax*el))/(2.*el), sb=(hauteur(p.xz+ay*e)-hauteur(p.xz-ay*e))/(2.*e);
  vec3 n=normalize(vec3(-sa*ax.x-sb*ay.x,1.,-sa*ax.y-sb*ay.y));
  float vent=1.-smoothstep(C1-.05,C1+.01,t1);
  float emp=t*gPx/max(dot(-rd,n),.04);          // taille d'un pixel posé sur le sable
  float u=dot(p.xz,vec2(D1.y,-D1.x)), v=dot(p.xz,D1);
  // les rides du sable : trois tailles, chacune s'efface avant de devenir plus fine que le pixel (jamais de moirage)
  float f3=1.-smoothstep(.1,.3,emp/17.);
  if(f3>0.&&vent>0.){
    float f2=1.-smoothstep(.1,.3,emp/5.5), f1=1.-smoothstep(.1,.3,emp/1.7);
    vec2 w=vec2(bruit(p.xz*.035),bruit(p.xz*.035+31.7));        // lentes déformations : les rides ne sont jamais droites
    float tache=.3+.7*smoothstep(.25,.75,bruit(p.xz*.011+40.));
    float dr=cos(v*.37+w.x*9.+bruit(p.xz*.05)*4.)*.016*f3;
    if(f2>0.) dr+=cos(v*1.14+w.y*14.+bruit(p.xz*.17)*3.)*.034*f2*tache;
    if(f1>0.) dr+=cos(v*3.7+w.x*31.+bruit(p.xz*.5)*2.5)*.06*f1*tache;
    n=normalize(n+vec3(D1.x,0.,D1.y)*dr*vent);
  }
  float nl=max(dot(n,gCle),0.);
  float om=0.;
  if(nl>0.){
    // d'un pixel au suivant, le point touché se déplace de toute l'empreinte du pixel sur le sable (très longue quand
    // on rase la pente) : le bord des ombres est adouci sur cette distance, sinon il ferait des escaliers
    float lg=min(t*gPx/ras,60.);
    om=ombre(vec3(p.x,h0,p.z),gCle,sa*ax+sb*ay,ax*lg,(ay-ax*clamp(sb/ras,-8.,8.))*(t*gPx));
  }
#ifdef LABO
  gDbg=vec3(om,nl,vent); gDbgN=n;
#endif
  float g=bruit(p.xz*.012)*.6+bruit(p.xz*.11)*.4;
  vec3 alb=mix(vec3(.72,.39,.18),vec3(.9,.58,.31),g);
  alb=mix(vec3(.86,.54,.28),alb,vent);
  float large=t*gPx;                             // taille d'un pixel, de face
  // les coulées de sable sur la face d'avalanche : de fines traînées dans le sens de la pente
  if(vent<1.&&large<.6) alb*=1.-(1.-vent)*(1.-smoothstep(.2,.6,large))*.13*(bruit(vec2(u*.55,(t1-C1)*9.))-.5);
  // le sable qui court sur le sol : de longues traînées claires poussées par le vent
  float pres=1.-smoothstep(.25,.9,emp);
  if(pres>0.&&E>0.){
    // des nappes claires, étirées dans le sens du vent, qui filent avec lui
    float nappe=smoothstep(.5,.78,bruit(vec2(u*.045,v*.011-T*.22))*.65+bruit(vec2(u*.13+3.,v*.03-T*.5))*.35);
    float stries=.5+.5*bruit(vec2(u*1.1,v*.06-T*1.7));
    alb=mix(alb,vec3(1.,.86,.66),nappe*stries*vent*pres*.38*E);
  }
  vec3 c=alb*(gCleCol*nl*om+gAmb*(.55+.45*n.y)+gCleCol*alb*.045*(1.-n.y*.5));
  // reflet rasant : le sable brille un peu dans la direction du soleil
  vec3 hf=normalize(gCle-rd);
  c+=gCleCol*alb*pow(max(dot(n,hf),0.),9.)*.1*om*step(.001,nl);
  // l'épice : quelques grains qui accrochent la lumière, tout près
  if(emp<.5){
    vec2 q=p.xz*5., id=floor(q);
    float h=h21(id);
    if(h>.989){
      float d=length(fract(q)-(vec2(h21(id+3.1),h21(id+7.7))*.6+.2));
      float r=max(.1,large*7.);
      // les grains ne brillent que là où le sable renvoie le soleil vers nous
      c+=gCleCol*vec3(1.,.8,.5)*(1.-smoothstep(0.,r,d))*(.5+.5*sin(T*(2.+h*37.)+h*90.))*(1.-smoothstep(.2,.5,emp))*om*E*min(1.,.1/r)*2.2*smoothstep(.5,.92,dot(n,hf));
    }
  }
  return c;
}

float densBrume(){ return .00068*(1.+3.2*M.z); }
float brume(vec3 ro, vec3 rd, float t){
  float a=rd.y/110.;
  float q=abs(a*t)<.002?t:(1.-exp(-a*t))/a;
  return 1.-exp(-densBrume()*exp(-ro.y/110.)*q);
}
vec3 voile(vec3 c, vec3 ro, vec3 rd, float t){ return mix(c,atmo(normalize(vec3(rd.x,.012,rd.z)),.12),brume(ro,rd,t)); }

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  float asp=R.x/R.y, foc=focale(asp);
  vec3 fw, rt, up; camera(asp,fw,rt,up);
  vec3 rd=normalize(uv.x*rt+uv.y*up+foc*fw);
  gPx=1./(foc*R.y);
  ambiance(asp);
  vec3 ro=vO;
  float mu=max(dot(rd,gCle),0.);
  vec2 dx=rd.xz; float lx=length(dx);

  /* Marche du rayon. Loin au-dessus des crêtes : grands pas. Près du sable : on avance d'après la pente réelle
     du relief à cet endroit, sans jamais enjamber une crête sans la regarder : à chaque crête franchie, on sait
     exactement de combien le rayon passe au-dessus. C'est ce qui donne des silhouettes nettes, sans escaliers,
     et le sable soufflé juste au-dessus. */
  float t=0., pas=0.;
  bool touche=false, affiner=false, epuise=false;
  float bA=0., bB=0., tPlafond=1e9;
  float aBord=0., tBord=0.;          // un bord de dune coupe le pixel : la part qu'il couvre, et où
  float embrun=0.;                   // sable soufflé traversé au-dessus des crêtes
  float kc=SE*lx-rd.y;
  if(kc>0.){
    kc=1./kc;
    float kf=SF*lx-rd.y;
    float tSur=0., tA=0., gA=0., dA=0., limA=1.; bool suite=false, crete=false;
    for(int i=0;i<120;i++){
      vec3 p=ro+rd*t;
      vec4 f=phase1(p.xz);
      gVerZone=0.;
      float s=socle(p.xz), am=ampli(p.xz,f.w), vr=ver(p.xz);
      float lim=max(t*gPx,.03);
      float de=p.y-(s+am+H2+vr);
      pas+=1.;
      if(de>max(4.,3.*lim)){ tSur=t; t+=de*kc; suite=false; }
      else{
        float g=f.x-C1, t1=fract(f.x);
        float d=p.y-(s+am*profil(t1)+dune2(p.xz,t1)+vr);       // écart entre le rayon et le sable, ici
        if(suite){
          float ka=floor(gA), kb=floor(g);
          if(ka!=kb){
            // une crête entre le point précédent et celui-ci : où exactement, et à quelle hauteur ?
            float cible=g>gA?ka+1.:ka;
            float tc=tA+(cible-gA)/(g-gA)*(t-tA);
            vec4 fc=phase1(ro.xz+dx*tc);
            float dg=dot(fc.yz,dx);
            if(abs(dg)>1e-6) tc=clamp(tc+(cible-(fc.x-C1))/dg,tA,t);
            vec2 q=ro.xz+dx*tc;
            float limc=max(tc*gPx,.03);
            float hc=socle(q)+ampli(q,fc.w)+ver(q);
            float cw=ro.y+rd.y*tc-hc;                                  // marge au-dessus de la crête
            // La couleur du versant se prend toujours un peu avant la crête (de deux à six pixels selon son biais) :
            // pile dessus, la lumière hésite entre les deux versants et le bord se couvre de points clairs.
            float recul=limc*clamp(1.5*abs(fc.z*dx.x-fc.y*dx.y)/max(abs(dg),1e-6)+.5,2.,6.);
            // le rayon passe dessous : il a touché le sable avant
            if(cw<0.){ bA=tA; bB=tc; tPlafond=tc-recul; affiner=true; touche=true; break; }
            float c=cw/limc;                                           // la même, en pixels
            if(c<1.5){
              // si la crête est penchée à l'écran, la marge se compte perpendiculairement à sa ligne, pas à la verticale
              vec2 tau=normalize(vec2(-fc.z,fc.y)), q2=q+tau*4.;
              vec3 tg=vec3(tau.x,(socle(q2)+ampli(q2,phase1(q2).w)+ver(q2)-hc)*.25,tau.y);
              float kz=dot(tg,fw)/dot(rd,fw);
              float du=dot(tg,rt)-dot(rd,rt)*kz, dv=dot(tg,up)-dot(rd,up)*kz;
              c*=max(abs(du)*inversesqrt(du*du+dv*dv+1e-12),.5);
            }
            // à moins d'un pixel au-dessus : la crête couvre une part du pixel, le reste voit ce qu'il y a derrière
            float a=1.-c;
            if(a>aBord){ aBord=a; tBord=tc-recul; }
            // le sable soufflé : une lame de poussière dorée de deux mètres au-dessus de la crête, par rafales
            if(E>0.){
              float a0=max(cw-limc,0.), b0=cw;                        // la part du pixel qui passe au-dessus de la crête
              float uc=dot(q,vec2(D1.y,-D1.x));
              float raf=smoothstep(.28,.72,bruit(vec2(uc*.013+cible*7.3,T*.11+cible*3.1)));
              float meche=.5+bruit(vec2(uc*.09-T*.8,cw*.7-T*.5+cible*5.));
              embrun+=(1.-embrun)*1.9*(exp(-a0/1.9)-exp(-b0/1.9))/limc*raf*meche*exp(-tc*.0011)*(1.-smoothstep(700.,1900.,tc));
            }
            tSur=tc; crete=true;
          } else if(d>dA&&dA<limA&&!crete){
            // pas de crête, mais le rayon vient de frôler le sable à moins d'un pixel et s'en éloigne : un bord arrondi
            float a=1.-dA/limA;
            if(a>aBord){ aBord=a; tBord=tA; }
          }
        }
        if(d>=lim) crete=false;                  // on a quitté la crête qu'on venait de frôler
        if(d<0.){
          // dans le sable : le contact est entre les deux derniers points (et s'il est au ras d'une crête, même recul)
          bA=tSur; bB=t; affiner=true; touche=true;
          float dgr=dot(f.yz,dx);
          float xc=dgr>0.?(1.-fract(g))/dgr:(dgr<0.?-fract(g)/dgr:1e9);
          tPlafond=t+xc-lim*clamp(1.5*abs(f.z*dx.x-f.y*dx.y)/max(abs(dgr),1e-6)+.5,2.,6.);
          break;
        }
        // vitesse à laquelle le sable se rapproche du rayon, d'après la pente du profil ici (marge pour le reste)
        float dp=t1<C1?1.5*sqrt(t1/C1)/C1:-1./(1.-C1);
        float vit=am*dp*dot(f.yz,dx)+.22*lx-rd.y;
        if(gVerZone>.5) vit=max(vit,kf);
        // aucune crête à moins de delta*95 ; au-delà, des pas assez courts pour ne rien rater de plus gros qu'un pixel
        float delta=min(fract(g),1.-fract(g));
        float maxi=max(delta*95.,clamp(t*.02,4.,40.));
        float av=clamp(vit>1e-4?d/vit:1e5,lim,maxi);
        // à moins d'un pixel du sable, et il se rapproche encore : on vise le contact d'après les deux derniers écarts
        if(suite&&d<lim&&dA>d) av=clamp(d*(t-tA)/(dA-d),lim,min(maxi,8.*lim));
        gA=g; tA=t; dA=d; limA=lim; suite=true; tSur=t;
        t+=av;
      }
      if(t>TMAX) break;
      if(i==119) epuise=true;
    }
    if(epuise&&!touche&&suite) touche=true;
  }
  if(affiner){
    for(int j=0;j<7;j++){ float tm=.5*(bA+bB); vec3 pm=ro+rd*tm; if(pm.y-hauteur(pm.xz)>0.) bA=tm; else bB=tm; }
    t=min(bB,tPlafond);
  }

  vec3 col=vec3(0.); float aT=0.;
  if(touche){ col=voile(sable(ro+rd*t,t,rd),ro,rd,t); aT=1.-smoothstep(.72*TMAX,TMAX,t); }
  // bord d'une dune : elle ne couvre qu'une part du pixel, le reste voit ce qu'il y a derrière
  if(aBord>0.){
    vec3 pp=ro+rd*tBord; pp.y=hauteur(pp.xz);
    vec3 cb=voile(sable(pp,tBord,rd),ro,rd,tBord);
    float ab=aBord*(1.-smoothstep(.72*TMAX,TMAX,tBord));
    col=mix(col,cb,ab/max(ab+aT*(1.-ab),1e-4)); aT=ab+aT*(1.-ab);
  }
#ifdef LABO
  if(M.w>.5&&M.w<1.5){ gl_FragColor=vec4(vec3(pas/120.),1.); return; }
  if(M.w>1.5&&M.w<2.5){ gl_FragColor=vec4(touche?vec3(gDbg.x):vec3(0.,0.,.3),1.); return; }
  if(M.w>2.5&&M.w<3.5){ gl_FragColor=vec4(touche?gDbgN*.5+.5:vec3(0.),1.); return; }
  if(M.w>3.5&&M.w<4.5){ gl_FragColor=vec4(aBord,epuise?1.:0.,embrun,1.); return; }
  if(M.w>5.5&&M.w<6.5){ gl_FragColor=vec4(touche?vec3(gDbg.x,gDbg.y*2.,fract(t/40.)):vec3(0.),1.); return; }
#endif
  // le sable soufflé, allumé à contre-jour
  vec3 lueur=vec3(0.);
  if(embrun>0.) lueur=gCleCol*vec3(1.,.8,.56)*embrun*(.035+.5*pow(mu,5.))*E+gAmb*vec3(1.,.85,.7)*embrun*.5*E;
  // la poussière soulevée par le ver : cinq volutes le long de son dos
  float aV=0.; vec3 cV=vec3(0.);
  if(vVer.w>0.){
    float tH=touche?t:1e5, al=0.;
    for(int k=0;k<5;k++){
      float fk=float(k);
      vec3 b=vec3(vVer.x-vVerD.x*(fk*60.-10.),vVer.z+5.+4.*fk,vVer.y-vVerD.y*(fk*60.-10.));
      float r=17.+8.*fk;
      float tc=dot(b-ro,rd);
      vec3 dq=ro+rd*tc-b;
      al+=exp(-dot(dq,dq)/(r*r))*smoothstep(tc-r*.7,tc+r*.5,tH)*(1.-fk*.16);
    }
    al*=vVer.w*(.4+1.2*fbm(uv*vec2(7.,13.)+vec2(T*.3,-T*.12)));
    cV=vec3(.86,.6,.36)*(gAmb*1.6+gCleCol*(.16+.9*pow(mu,3.)));
    aV=(1.-exp(-al*1.5))*.58;
  }
  // sortie : couleur déjà développée, multipliée par la couverture (le ciel sera posé derrière par le second dessin)
  vec3 rgb=developper(col+lueur)*aT;
  if(aT<1.&&embrun>0.) rgb+=developper(lueur)*(1.-aT);
  rgb=rgb*(1.-aV)+developper(cV)*aV;
  gl_FragColor=vec4(rgb,1.-(1.-aT)*(1.-aV));
}`,

/* ===== Le relief en images rendues (Blender, Cycles) : même caméra, mêmes dunes, la lumière calculée rayon par rayon.
   Une image par hauteur de soleil (éclairée par un soleil blanc), une pour la lumière du ciel, et des données par pixel :
   la profondeur (pour la brume) et la hauteur de l'horizon vers le soleil (pour que les ombres glissent en continu
   entre deux images). La couleur de la lumière, la brume, l'éclipse et la nuit restent calculées ici, comme avant. ===== */
plaques: FONDS3D_DESERT_RELIEF + FONDS3D_DESERT_AIR + `
uniform sampler2D P0, P1, PC, PD, PM, PS;  // le soleil à deux hauteurs, le ciel, les données, le masque, le sable soufflé
uniform vec4 Q;                            // x, y : les deux hauteurs de soleil (degrés) ; z : force du soleil ; w : le temps qui passe
uniform vec3 V;                            // la caméra s'est déplacée depuis le point de vue des images (mètres : à droite, en haut, en avant)
const float MARGE=1.0666667, KMAX=1.5, SMAX=1.2, RIDES=.5;
float gFoc;
vec2 place(vec2 u){ return clamp(u/(MARGE*vec2(1.7777778,1.))+.5,0.,1.); }
/* distance lue dans les données (le long du rayon), et son inverse le long de l'axe de la caméra */
float distance1(vec2 u){ vec3 d=texture2D(PD,place(u)).rgb; return 10.*exp((d.r*65280.+d.g*255.)/65535.*6.39693); }
float proche(vec2 u){ return sqrt(dot(u,u)+gFoc*gFoc)/(gFoc*distance1(u)); }
float densBrume(){ return .00068*(1.+3.2*M.z); }
float brume(vec3 ro, vec3 rd, float t){
  float a=rd.y/110.;
  float q=abs(a*t)<.002?t:(1.-exp(-a*t))/a;
  return 1.-exp(-densBrume()*exp(-ro.y/110.)*q);
}
/* la hauteur du sable sans ses rides : sert à connaître la pente moyenne d'un versant */
float hLisse(vec2 q){ vec4 f=phase1(q); float t1=fract(f.x); return socle(q)+ampli(q,f.w)*profil(t1)+dune2(q,t1); }
/* le dos du ver (le même bourrelet que dans le relief calculé en direct) */
float ver(vec2 p){
  vec2 d=p-vVer.xy;
  float al=dot(d,vVerD), ac=dot(d,vec2(-vVerD.y,vVerD.x));
  if(abs(ac)>70.||al>45.||al<-560.) return 0.;
  float env=(1.-smoothstep(-8.,34.,al))*exp(min(al,0.)/190.);
  return vVer.w*9.*env*exp(-ac*ac/480.)*(1.+.12*sin(al*.13));
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  float asp=R.x/R.y, foc=focale(asp);
  uv=uv/Z.x+Z.yz; gFoc=foc;
  /* La caméra bouge pour de vrai : chaque point du paysage glisse selon sa distance (les dunes proches plus que les lointaines).
     Pour ce pixel, les points candidats sont alignés sur un segment, du plus proche possible au plus lointain : on le parcourt
     depuis le plus proche et on garde le premier vrai point de sable rencontré (une dune proche cache bien ce qui est derrière). */
  vec2 uo=uv;
  if(dot(V,V)>1e-6){
    vec2 D=foc*V.xy-uv*V.z;
    float w0=.03, f0=proche(uv+D*w0)-w0, wb=0.; bool vu=false;
    float ga=0., gb=0., fa=0., fb=0.;
    for(int i=1;i<=12;i++){
      float w1=.03*(1.-float(i)/12.), f1=proche(uv+D*w1)-w1;
      if(!vu&&f0<0.&&f1>=0.){ ga=w0; gb=w1; fa=f0; fb=f1; vu=true; }
      w0=w1; f0=f1;
    }
    // entre le dernier point devant le sable (ga) et le premier derrière (gb) : on resserre
    for(int i=0;i<5;i++){
      float wm=.5*(ga+gb), fm=proche(uv+D*wm)-wm;
      if(fm<0.){ ga=wm; fa=fm; } else { gb=wm; fb=fm; }
    }
    // un vrai point de sable : il est là. Un saut (le bord d'une dune devant une autre) : ce pixel voit ce que la dune cachait,
    // et faute de le connaître il reprend le sable lointain juste à côté du bord (un peu à l'écart, pour ne pas étirer le liseré)
    wb=fb-fa<.0012?mix(ga,gb,clamp(fa/min(fa-fb,-1e-7),0.,1.)):ga+2.5/(1152.*max(length(D),1e-4));
    uo=uv+D*wb;
  }
  vec2 st=place(uo);
  vec3 mk=texture2D(PM,st).rgb;
  float a=mk.r;
  vec3 fw, rt, up; camera(asp,fw,rt,up);
  vec3 rd=normalize(uv.x*rt+uv.y*up+foc*fw), rdo=normalize(uo.x*rt+uo.y*up+foc*fw);
  gPx=1./(foc*Z.x*R.y);
  ambiance(asp);
  // le sable soufflé au-dessus des crêtes, allumé à contre-jour : il part par rafales, en mèches, et glisse avec sa dune
  vec3 lueur=vec3(0.);
  if(E>0.){
    vec2 ue=uv, D=foc*V.xy-uv*V.z;
    for(int i=0;i<2;i++){ float te=10.*exp(texture2D(PS,place(ue)).g*6.39693); ue=uv+D*sqrt(dot(ue,ue)+foc*foc)/(foc*te); }
    float em=texture2D(PS,place(ue)).r; em*=em;
    if(em>.0004){
      float raf=smoothstep(.28,.72,bruit(vec2(ue.x*9.+3.,Q.w*.11)));
      float meche=.5+bruit(vec2(ue.x*70.-Q.w*.8,ue.y*120.-Q.w*.5));
      em*=raf*meche;
      lueur=(gCleCol*vec3(1.,.8,.56)*(.035+.5*pow(max(dot(rd,gCle),0.),5.))+gAmb*vec3(1.,.85,.7)*.5)*em*E;
    }
  }
  bool sable=a>=.004;
  float to=sable?distance1(uo):1e5;
  vec3 ro=vO+V.x*rt+V.y*up+V.z*fw, p=vO+rdo*to;      // l'œil, déplacé ; le point de sable, là où il est vraiment
  float t=sable?length(p-ro):1e5;
  // la poussière soulevée par le ver : cinq volutes le long de son dos (les mêmes que dans le relief calculé en direct)
  float aV=0.; vec3 cV=vec3(0.);
  if(vVer.w>0.){
    float al=0.;
    for(int k=0;k<5;k++){
      float fk=float(k);
      vec3 b=vec3(vVer.x-vVerD.x*(fk*60.-10.),vVer.z+5.+4.*fk,vVer.y-vVerD.y*(fk*60.-10.));
      float r=17.+8.*fk;
      float tc=dot(b-ro,rd);
      vec3 dq=ro+rd*tc-b;
      al+=exp(-dot(dq,dq)/(r*r))*smoothstep(tc-r*.7,tc+r*.5,t)*(1.-fk*.16);
    }
    al*=vVer.w*(.4+1.2*fbm(uv*vec2(7.,13.)+vec2(T*.3,-T*.12)));
    cV=vec3(.86,.6,.36)*(gAmb*1.6+gCleCol*(.16+.9*pow(max(dot(rd,gCle),0.),3.)));
    aV=(1.-exp(-al*1.5))*.58;
  }
  if(!sable){ gl_FragColor=vec4(developper(lueur)*(1.-aV)+developper(cV)*aV,aV); return; }
  // entre deux hauteurs de soleil : là où l'ombre arrive, elle arrive au bon moment (quand le soleil passe sous l'horizon
  // vu de ce point), au lieu d'un simple fondu ; ailleurs la lumière glisse d'une image à l'autre
  float e=gDeg, Hh=mk.b*16.;
  vec3 kA=texture2D(P0,st).rgb, kB=texture2D(P1,st).rgb; kA*=kA*KMAX; kB*=kB*KMAX;
  float tt=clamp((Q.x-e)/max(Q.x-Q.y,.001),0.,1.);
  float sA=smoothstep(Hh-.5,Hh+.5,Q.x), sB=smoothstep(Hh-.5,Hh+.5,Q.y), sE=smoothstep(Hh-.5,Hh+.5,e);
  float lam=clamp(sA-sB,0.,1.);
  float w=lam>.002?clamp((sA-sE)/lam,0.,1.):tt;
  vec3 cle=mix(kA,kB,mix(tt,w,lam));
  // un versant que la lumière rase : ses rides se font de l'ombre les unes aux autres, ce que le rendu ne voit pas
  // (il éclaire chaque ride comme si elle était seule). On ramène ce versant à ce qu'il reçoit vraiment.
  {
    float pe=max(.7,t*gPx*1.5);
    vec3 nL=normalize(vec3(hLisse(p.xz-vec2(pe,0.))-hLisse(p.xz+vec2(pe,0.)),2.*pe,hLisse(p.xz-vec2(0.,pe))-hLisse(p.xz+vec2(0.,pe))));
    float c=dot(nL,gCle);
    cle*=c>=RIDES?1.:c<=0.?0.:4.*RIDES*c/((c+RIDES)*(c+RIDES));
  }
  vec3 cl=texture2D(PC,st).rgb; cl*=cl*SMAX;
  // la lumière du soleil (ou de la lune) et celle du ciel, avec les couleurs du moment : les mêmes que dans le relief calculé en direct
  // (et le même rappel chaud dans les creux : la lumière que le sable d'en face renvoie)
  vec3 lin=(cle*gCleCol*Q.z+cl*(gAmb+vec3(.86,.54,.28)*gCleCol*.025))/a;
  // le dos du ver gonfle le sable : le relief des images ne bouge pas, alors on en dessine la lumière (un versant s'éclaire, l'autre s'éteint)
  if(vVer.w>0.){
    float h0=ver(p.xz);
    vec2 g=vec2(ver(p.xz+vec2(2.,0.))-h0,ver(p.xz+vec2(0.,2.))-h0)*.5;
    lin=max(lin-vec3(.86,.54,.28)*gCleCol*Q.z*dot(g,gCle.xz)*(gNuit>.5?1.:sE),lin*.3);
  }
  // le sable qui court sur le sol, près de nous : de longues nappes claires poussées par le vent
  float pres=(1.-smoothstep(90.,400.,t))*mk.g*E;
  if(pres>0.){
    float u=dot(p.xz,vec2(D1.y,-D1.x)), v=dot(p.xz,D1);
    float nappe=smoothstep(.5,.78,bruit(vec2(u*.045,v*.011-Q.w*.22))*.65+bruit(vec2(u*.13+3.,v*.03-Q.w*.5))*.35);
    float stries=.5+.5*bruit(vec2(u*1.1,v*.06-Q.w*1.7));
    lin*=1.+nappe*stries*pres*.32;
  }
  lin=mix(lin,atmo(normalize(vec3(rd.x,.012,rd.z)),.12),brume(ro,rd,t));
  float aT=a*(1.-smoothstep(.72*5600.,5600.,t));
  vec3 rgb=developper(lin+lueur)*aT+developper(lueur)*(1.-aT);
  gl_FragColor=vec4(rgb*(1.-aV)+developper(cV)*aV,1.-(1.-aT)*(1.-aV));
}`,

/* ===== Second dessin : le ciel et la finition, en pleine définition ===== */
final: FONDS3D_DESERT_RELIEF + FONDS3D_DESERT_AIR + `
uniform sampler2D S; uniform vec3 K;       // le relief ; K.xy : taille d'un de ses pixels, K.z : sa finesse (1 = pleine définition)

vec3 astre(vec3 rd, vec3 dir, float ray, float graine){
  float c=dot(rd,dir); if(c<.99) return vec3(0.);
  vec3 u=normalize(cross(dir,vec3(0.,1.,0.))), v=cross(u,dir);
  vec2 q=vec2(dot(rd,u),dot(rd,v))/ray;
  float r2=dot(q,q); if(r2>1.) return vec3(0.);
  vec3 n=normalize(u*q.x+v*q.y-dir*sqrt(1.-r2));
  float l=smoothstep(-.03,.3,dot(n,normalize(gSol-dir*.62)));   // croissant un peu plus épais que nature
  float mers=.72+.28*bruit(q*3.+graine)-.22*smoothstep(.45,.75,bruit(q*1.6+graine*2.));
  float bord=1.-smoothstep(1.-3.*gPx/ray,1.,r2);
  return vec3(1.,.93,.82)*mers*(l*mix(.4,1.6,gNuit)+.014*gNuit)*bord;
}

float etoiles(vec3 rd){
  vec2 q=rd.xz/(abs(rd.y)+.4)*46.;
  vec2 id=floor(q), g=fract(q)-.5;
  float h=h21(id);
  float d=length(g-(vec2(h21(id+7.1),h21(id+3.3))-.5)*.7);
  float r=max(.045,gPx*120.)*(.8+.9*pow(h,40.));
  return (1.-smoothstep(0.,r,d))*pow(h,9.)*1.5*(.75+.25*sin(T*(1.5+h*4.)+h*40.));
}

/* une muraille rocheuse au loin : plateaux presque plats, flancs raides, le haut jamais tout à fait droit */
float muraille(float th, float graine, float haut){
  float x=th*7.+graine;
  float p=.6*bruit(vec2(x,3.))+.28*(1.-abs(2.*bruit(vec2(x*2.7+7.,8.))-1.))+.12*bruit(vec2(x*8.3,1.));
  float g=p*4.; p=(floor(g)+smoothstep(.5,1.,fract(g)))/4.;
  p+=.045*bruit(vec2(x*19.,5.))+.022*bruit(vec2(x*57.,2.));
  return (.004+haut*p)*smoothstep(.08,.33,abs(th));          // rien devant le soleil
}

/* le ciel complet : dégradé, soleil (et son éclipse), lunes, étoiles, murailles au loin */
vec3 ciel(vec3 rd){
  vec3 c=atmo(rd,1.);
  // écart au soleil et à la lune qui l'éclipse (par le sinus : exact pour les petits angles, là où ça compte)
  float as=dot(rd,gSol)>0.?length(cross(rd,gSol)):2., ao=dot(rd,gOcc)>0.?length(cross(rd,gOcc)):2.;
  float rs=.019, rm=rs*1.045;
  float cache=(1.-smoothstep(rm-2.*gPx,rm,ao))*step(.001,M.y);
  float disque=(1.-smoothstep(rs-2.5*gPx,rs,as))*smoothstep(-1.6,.6,gDeg);
  c+=vec3(1.,.86,.66)*14.*disque*(1.-cache);
  // couronne de l'éclipse
  float tot=smoothstep(.75,1.,M.y);
  if(tot>0.){
    vec3 u=normalize(cross(gOcc,vec3(0.,1.,0.))), v=cross(u,gOcc);
    float th=atan(dot(rd,v),dot(rd,u));
    float x=max(ao/rm,1.);
    float jets=.55+.45*bruit(vec2(th*2.2,1.3))+.35*bruit(vec2(th*7.,5.1));
    float cour=(pow(x,-5.)*1.6+pow(x,-2.2)*.35*jets)*step(rm-2.*gPx,ao);
    c+=vec3(1.,.9,.78)*cour*tot*1.5;
    c=mix(c,vec3(.004,.004,.006),cache*tot);
  }
  c+=astre(rd,gLune1,.03,1.)*(1.-.75*smoothstep(.2,.9,M.y))+astre(rd,gLune2,.014,7.)*mix(.55,1.,gNuit);
  float nuit=max(gNuit,(1.-gVis)*.6);
  if(nuit>0.) c+=vec3(.9,.95,1.)*etoiles(rd)*nuit*smoothstep(.0,.12,rd.y)*(1.-cache);
  if(rd.y<.125){
    float th=atan(rd.x,rd.z);
    vec3 air=atmo(normalize(vec3(rd.x,.01,rd.z)),.3);
    // deux plans : le plus lointain presque fondu dans l'air, le plus proche plus sombre
    float h1=muraille(th,11.3,.108), h2=muraille(th,4.6,.062);
    float strates=.85+.15*bruit(vec2(th*4.,rd.y*340.+3.*bruit(vec2(th*31.,7.))));
    vec3 roc=vec3(.2,.11,.065)*strates*(gAmb*3.+gSolCol*.07);
    float fondu=mix(.5,1.,gVis);                  // pendant l'éclipse, des silhouettes plus sombres sur la lueur de l'horizon
    c=mix(c,mix(roc,air,(.8+.12*smoothstep(h1,0.,rd.y))*fondu),1.-smoothstep(h1-gPx,h1+gPx,rd.y));
    c=mix(c,mix(roc,air,(.56+.3*smoothstep(h2,0.,rd.y))*fondu),1.-smoothstep(h2-gPx,h2+gPx,rd.y));
  }
  return c;
}

/* l'épice dans l'air : des poussières dorées qui dérivent devant l'objectif, quelques-unes tout près et floues */
float poussieres(vec2 uv){
  float s=0.;
  for(int i=0;i<2;i++){
    float fi=float(i);
    vec2 q=uv*(5.+fi*6.)+vec2(T*(.22+.2*fi),T*.04+fi*7.3+.2*sin(T*.17+fi*2.));
    vec2 id=floor(q), g=fract(q)-.5;
    float h=h21(id+fi*31.);
    if(h>.5){
      vec2 c=(vec2(h21(id+1.7),h21(id+9.3))-.5)*.7;
      float flou=step(.95,h);
      float r=mix(.009+.013*fract(h*13.),.07,flou)*(1.-.25*fi);
      float d=length((g-c)*vec2(.8,1.));
      s+=(1.-smoothstep(r*mix(.3,.7,flou),r,d))*mix(1.,.13,flou)*(.35+.65*fract(h*7.))*(.5+.5*sin(T*(.7+h*2.4)+h*60.));
    }
  }
  return s;
}

/* Lecture du relief quand il est calculé à la taille de l'écran. Là où deux surfaces se touchent encore sans transition
   (ce que le premier dessin n'a pas su adoucir), on lisse le long du bord. */
vec4 lisse(vec2 st){
  vec4 m=texture2D(S,st);
  vec4 a=texture2D(S,st+vec2(-K.x,-K.y)), b=texture2D(S,st+vec2(K.x,-K.y)), c=texture2D(S,st+vec2(-K.x,K.y)), d=texture2D(S,st+K.xy);
  const vec4 L=vec4(.299,.587,.114,.5);
  float lm=dot(m,L), la=dot(a,L), lb=dot(b,L), lc=dot(c,L), ld=dot(d,L);
  float mn=min(lm,min(min(la,lb),min(lc,ld))), mx=max(lm,max(max(la,lb),max(lc,ld)));
  if(mx-mn<max(.04,mx*.13)) return m;
  vec2 dir=vec2((lc+ld)-(la+lb),(la+lc)-(lb+ld));
  dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((la+lb+lc+ld)*.03125,.0078)),-8.,8.)*K.xy;
  vec4 A=.5*(texture2D(S,st-dir*.1667)+texture2D(S,st+dir*.1667));
  vec4 B=.5*A+.25*(texture2D(S,st-dir*.5)+texture2D(S,st+dir*.5));
  float lB=dot(B,L);
  return (lB<mn||lB>mx)?A:B;
}
/* Lecture du relief quand il est calculé plus petit que l'écran : agrandissement bicubique (neuf lectures),
   bien plus net que l'agrandissement ordinaire et sans marches sur les lignes en biais. */
vec4 agrandi(vec2 st){
  vec2 px=st/K.xy-.5, i=floor(px), f=px-i;
  vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f);
  vec2 w12=w1+w2;
  vec2 t0=(i-.5)*K.xy, t12=(i+.5+w2/w12)*K.xy, t3=(i+2.5)*K.xy;
  vec4 c=texture2D(S,t0)*(w0.x*w0.y)+texture2D(S,vec2(t12.x,t0.y))*(w12.x*w0.y)+texture2D(S,vec2(t3.x,t0.y))*(w3.x*w0.y)
        +texture2D(S,vec2(t0.x,t12.y))*(w0.x*w12.y)+texture2D(S,t12)*(w12.x*w12.y)+texture2D(S,vec2(t3.x,t12.y))*(w3.x*w12.y)
        +texture2D(S,vec2(t0.x,t3.y))*(w0.x*w3.y)+texture2D(S,vec2(t12.x,t3.y))*(w12.x*w3.y)+texture2D(S,t3)*(w3.x*w3.y);
  return clamp(c,0.,1.);
}
vec4 relief(vec2 st){ return K.z>.995?lisse(st):agrandi(st); }

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  float asp=R.x/R.y, foc=focale(asp);
  uv=uv/Z.x+Z.yz;
  vec3 fw, rt, up; camera(asp,fw,rt,up);
  vec3 rd=normalize(uv.x*rt+uv.y*up+foc*fw);
  gPx=1./(foc*Z.x*R.y);
  ambiance(asp);
  vec2 st=gl_FragCoord.xy/R;
#ifdef LABO
  if(M.w>.5){ gl_FragColor=vec4(texture2D(S,st).rgb,1.); return; }
#endif
  vec4 s=relief(st);
  vec3 col=s.rgb;
  if(s.a<.997) col+=developper(ciel(rd))*(1.-s.a);
  // le soleil déborde sur ce qui l'entoure (crêtes, brume), sauf s'il est caché derrière une dune
  float mu=max(dot(rd,gSol),0.);
  vec2 ps=vec2(dot(gSol,rt),dot(gSol,up))*foc/max(dot(gSol,fw),.2);
  vec2 dq=uv-ps;
  float jour=smoothstep(-1.5,1.5,gDeg)*gVis;
  if(jour>0.&&abs(dq.y)<.3){
    vec2 sts=clamp((ps-Z.yz)*Z.x*R.y/R+.5,0.,1.), ds=vec2(.012*R.y/R.x,.012);
    float vu=1.-.25*(texture2D(S,sts+ds).a+texture2D(S,sts-ds).a+texture2D(S,sts+vec2(ds.x,-ds.y)).a+texture2D(S,sts-vec2(ds.x,-ds.y)).a);
    float d2=dot(dq,dq);
    vec3 teinte=mix(vec3(1.,.5,.2),vec3(1.,.82,.58),gJour);
    col+=teinte*(exp(-d2*70.)*.2+exp(-d2*700.)*.3)*s.a*vu*jour;                       // la lumière enveloppe les crêtes
    col+=teinte*exp(-abs(dq.y)*190.)/(1.+dq.x*dq.x*26.)*.07*vu*jour;                   // léger étirement horizontal de l'objectif
  }
  col+=vec3(1.,.82,.56)*poussieres(uv)*(.025+.5*pow(mu,4.))*min(1.,length(gCleCol)*.4)*E;

  // étalonnage : ombres un peu froides, hautes lumières chaudes, léger contraste
  float lum=dot(col,vec3(.3,.59,.11));
  col=mix(col,col*col*(3.-2.*col),.22);
  col+=vec3(-.012,.0,.02)*(1.-lum)*(1.-lum)+vec3(.014,.004,-.012)*lum*lum;
  col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,.96);
  col*=.82+.18*pow(16.*st.x*st.y*(1.-st.x)*(1.-st.y),.28);
  // grain de pellicule, toujours à la taille du pixel de l'écran (il casse aussi les bandes dans les dégradés)
  col+=(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*.014;
  gl_FragColor=vec4(col,1.);
}`
};
/* Les images rendues dans Blender (outils/desert-blender/) : une par hauteur de soleil, en degrés, de la plus haute à la plus basse.
   T : le moment du voyage où la caméra s'est arrêtée pour ces images. cle : force de la lumière du soleil. */
FONDS3D_DESERT.images = { dossier: 'img/desert/', v: '2', T: 45, cle: 1.1, sol: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] };
if (typeof FONDS3D === 'object') FONDS3D.d = FONDS3D_DESERT;
