"""Des rendus Blender (EXR) aux images du site : lumière du soleil à chaque hauteur, lumière du ciel, et données
(profondeur, hauteur de l'horizon vers le soleil, couverture, versant). usage : plaques.py <dir exr> <dir sortie> [donnees]"""
import sys, os, glob, math, re, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief as R, exr
from PIL import Image
SRC, DST = sys.argv[1], sys.argv[2]
MAT, BRILLANT = os.environ.get('MAT'), float(os.environ.get('BRILLANT', '0'))      # MAT : dossier des mêmes rendus faits avec SPEC=0
os.makedirs(DST, exist_ok=True)
KMAX, SMAX = 1.5, 1.2                      # plus grande valeur gardée (lumière du soleil × pi, lumière du ciel)
T0, T1, HMAX = 10., 6000., 16.
def webp(a, nom, q=95):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(DST, nom), 'WEBP', quality=q, method=6)
t0 = time.time()
if len(sys.argv) > 3 or not os.path.exists(os.path.join(DST, 'donnees.png')):
    p = exr.lire(os.path.join(SRC, 'pos.exr')); ciel = exr.lire(os.path.join(SRC, 'ciel.exr'))
    h, w = p.shape[:2]
    P = (p[..., :3] - .5) * 40000.; x, y, z = P[..., 0].astype(np.float64), P[..., 2].astype(np.float64), P[..., 1].astype(np.float64)
    sol = p[..., 3] > .5                                     # là où il y a du sable
    oeil = R.camera()[0]
    t = np.sqrt((x - oeil[0]) ** 2 + (y - oeil[1]) ** 2 + (z - oeil[2]) ** 2)
    t = np.where(sol, t, T1)
    # hauteur de l'horizon dans la direction du soleil (droit devant, +z) : le point est au soleil tant que le soleil est plus haut
    cache = os.path.join(SRC, 'horizon.npy')
    if os.path.exists(cache): H = np.load(cache)
    else:
        H = np.full(x.shape, -1e9)
        xs, ys, zs = x[sol], y[sol], z[sol]
        Hs = np.full(xs.shape, -1e9)
        s = 1.2
        while s < 6500.:
            Hs = np.maximum(Hs, (R.hauteur(xs, zs + s) - ys) / s)
            s *= 1.03
        H[sol] = np.degrees(np.arctan(Hs))
        np.save(cache, H)
    print('horizon : min %.2f max %.2f, part au-dessus de 12° : %.3f, de 4° : %.3f (%.0f s)' % (H[sol].min(), H[sol].max(), (H[sol] > 12).mean(), (H[sol] > 4).mean(), time.time() - t0))
    d16 = np.clip(np.log(np.clip(t, T0, T1) / T0) / math.log(T1 / T0), 0, 1) * 65535.
    d16 = d16.astype(np.uint32)
    Hb = np.clip(H / HMAX, 0, 1) * 255.
    Hb = np.where(sol, Hb, 0)
    don = np.stack([(d16 >> 8).astype(np.uint8), (d16 & 255).astype(np.uint8), np.zeros(d16.shape, np.uint8)], -1)
    Image.fromarray(don).save(os.path.join(DST, 'donnees.png'), optimize=True)
    a, _ = R.phase1(x, z); t1 = R.fract(a)
    vent = np.where(sol, 1. - R.smoothstep(R.C1 - .05, R.C1 + .01, t1), 0.)
    alpha = np.clip(ciel[..., 3], 0, 1)
    msk = np.stack([alpha, vent, Hb / 255.], -1)
    Image.fromarray((msk * 255 + .5).astype(np.uint8)).save(os.path.join(DST, 'masque.png'), optimize=True)
    cm = os.path.join(SRC, 'cielmat.exr')
    if os.path.exists(cm): ciel = exr.lire(cm)
    webp(np.sqrt(np.clip(ciel[..., :3] / SMAX, 0, 1)), 'ciel.webp')
    # le sable soufflé au-dessus des crêtes : pour chaque pixel, ce que son rayon traverse au-dessus des crêtes avant de toucher
    # le sable (ou le ciel), et à quelle distance (pour que cette poussière glisse avec sa dune quand la caméra bouge)
    oe, fw, rt, up, foc = R.camera()
    hh, ww = h, w
    yy, xx = np.mgrid[0:hh, 0:ww]
    marge = 2048. / 1920.
    ux = ((xx + .5) / ww - .5) * (ww / hh) * marge; uy = (.5 - (yy + .5) / hh) * marge
    rd = ux[..., None] * rt + uy[..., None] * up + foc * fw; rd /= np.linalg.norm(rd, axis=-1, keepdims=True)
    th = t.copy(); th[~sol] = 1e9
    px = marge / (foc * hh)                               # taille d'un pixel, à un mètre
    libre = np.ones(hh * ww); poids_max = np.zeros(hh * ww); tc_dom = np.full(hh * ww, 6000.)
    rx, ry, rz = rd[..., 0].ravel(), rd[..., 1].ravel(), rd[..., 2].ravel(); thr = th.ravel()
    # on avance le long de chaque rayon : dès qu'il passe au-dessus d'une crête, on sait où et de combien (comme le dessin d'origine)
    tA = np.full(hh * ww, 12.); gA = R.phase1(oe[0] + rx * tA, oe[2] + rz * tA)[0] - R.C1
    tk = 12.
    while tk < 1900.:
        tk *= 1.04
        g = R.phase1(oe[0] + rx * tk, oe[2] + rz * tk)[0] - R.C1
        i = np.nonzero((np.floor(gA) != np.floor(g)) & (tA < thr))[0]
        if len(i):
            ga, gb, ta = gA[i], g[i], tA[i]
            cible = np.where(gb > ga, np.floor(ga) + 1., np.floor(ga))
            tc = ta + (cible - ga) / (gb - ga) * (tk - ta)
            for _ in range(2):
                a_, w_, gx, gz = R.phase1(oe[0] + rx[i] * tc, oe[2] + rz[i] * tc, True)
                dg = gx * rx[i] + gz * rz[i]
                tc = np.clip(tc + np.where(np.abs(dg) > 1e-7, (cible - (a_ - R.C1)) / np.where(np.abs(dg) > 1e-7, dg, 1.), 0.), ta, tk)
            qx = oe[0] + rx[i] * tc; qz = oe[2] + rz[i] * tc
            a_, w_, gx, gz = R.phase1(qx, qz, True)
            # un rayon qui frôle la crête sans vraiment la traverser : la poussière s'efface en douceur (sinon elle s'arrête net)
            franc = np.minimum((np.abs(gx * rx[i] + gz * rz[i]) / (np.hypot(gx, gz) * np.hypot(rx[i], rz[i]) + 1e-12) / .55) ** 2, 1.3)
            cw = oe[1] + ry[i] * tc - (R.socle(qx, qz) + R.ampli(qx, qz, w_))
            lim = np.maximum(tc * px, .03)                  # la lame de poussière, moyennée sur la hauteur du pixel : pas d'escalier le long des crêtes
            cwp = np.maximum(cw, 0.)
            c = np.where((cw > 0.) & (tc < thr[i]), 1.9 * (np.exp(-np.maximum(cwp - lim, 0.) / 1.9) - np.exp(-cwp / 1.9)) / lim * np.exp(-tc * .0011) * (1. - R.smoothstep(700., 1900., tc)), 0.)
            c = np.clip(c * franc, 0., 1.)
            dom = c > poids_max[i]; tc_dom[i] = np.where(dom, tc, tc_dom[i]); poids_max[i] = np.maximum(poids_max[i], c)
            libre[i] *= 1. - c
        tA = np.full(hh * ww, tk); gA = g
    libre = libre.reshape(hh, ww); poids_max = poids_max.reshape(hh, ww); tc_dom = tc_dom.reshape(hh, ww)
    W = 1. - libre
    # la distance de la poussière déborde un peu autour d'elle : quand la caméra bouge, la poussière suit sa crête sans s'en détacher
    for _ in range(20):
        v = tc_dom.copy()
        v[1:, :] = np.minimum(v[1:, :], tc_dom[:-1, :]); v[:-1, :] = np.minimum(v[:-1, :], tc_dom[1:, :])
        v[:, 1:] = np.minimum(v[:, 1:], tc_dom[:, :-1]); v[:, :-1] = np.minimum(v[:, :-1], tc_dom[:, 1:])
        tc_dom = np.where(poids_max > .002, tc_dom, v)
    sab = np.stack([np.sqrt(np.clip(W, 0, 1)), np.clip(np.log(np.clip(tc_dom, T0, T1) / T0) / math.log(T1 / T0), 0, 1), np.zeros_like(W)], -1)
    Image.fromarray((sab * 255 + .5).astype(np.uint8)).save(os.path.join(DST, 'sable.png'), optimize=True)
    print('sable soufflé : part des pixels touchés %.3f, max %.2f' % ((W > .02).mean(), W.max()))
    print('données écrites', w, h, round(time.time() - t0), 's')
for f in sorted(glob.glob(os.path.join(SRC, 'cle_*.exr'))):
    nom = os.path.basename(f)[4:-4]
    m = re.match(r'([+-])(\d+)\.(\d)', nom)
    sortie = 'lune.webp' if nom == 'lune' else 's%s%02d%s.webp' % ('m' if m.group(1) == '-' else '', int(m.group(2)), '' if m.group(3) == '0' else m.group(3))
    if not MAT and os.path.exists(os.path.join(DST, sortie)) and os.path.getmtime(os.path.join(DST, sortie)) > os.path.getmtime(f): continue
    c = exr.lire(f)
    if MAT and os.path.exists(os.path.join(MAT, os.path.basename(f))):       # sable mat, plus une part choisie du reflet rasant
        m_ = exr.lire(os.path.join(MAT, os.path.basename(f)))
        c = m_ + (c - m_) * BRILLANT
    webp(np.sqrt(np.clip(c[..., :3] * math.pi / KMAX, 0, 1)), sortie)
    print(sortie, 'max', float(c[..., :3].max() * math.pi), round(time.time() - t0), 's')
