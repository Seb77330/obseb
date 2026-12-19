"""Aperçu numpy : assemble les plaques comme le fera le shader (pour régler la lumière avant de brancher le site)."""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief as R, exr
from PIL import Image
def mix(a, b, t): return a + (b - a) * t
def ss(a, b, x): return float(R.smoothstep(a, b, np.float64(x)))
def ambiance(deg, ecl=0., A=(1., .82, .12)):
    v = lambda *c: np.array(c, float)
    jour = ss(-2., 14., deg); nuit = 1. - ss(-9., -3., deg)
    vis = mix(.02, 1., ss(0., 1.9, (1. - ecl) * 2.4))
    teinte = mix(v(1., .36, .1), v(1., .72, .44), ss(0., 11., deg)); teinte = mix(teinte, np.array(A) * 1.25, .15)
    sol = teinte * 3.6 * ss(-1.4, 2., deg) * vis
    n = ss(.35, .8, nuit)
    cle = v(.3, .46, .95) * .46 * ss(.5, 1., n) if n > .5 else sol * (1. - ss(0., .5, n))
    amb = mix(mix(v(.05, .056, .115), v(.085, .105, .185), jour), v(.016, .028, .066), nuit) * mix(.22, 1., vis)
    return dict(deg=deg, jour=jour, nuit=nuit, vis=vis, sol=sol, cle=cle, amb=amb, lune=n > .5, gsol=v(0., math.sin(math.radians(deg)), math.cos(math.radians(deg))))
def atmo(rd, am, serre=1.):
    y = np.clip(rd[..., 1], 0., 1.)
    hz = rd[..., [0, 2]]; hz = hz / np.maximum(np.linalg.norm(hz, axis=-1, keepdims=True), 1e-6)
    az = (hz[..., 1] * 1.) * .5 + .5; az = (az ** 3)[..., None]          # le soleil est droit devant (x = 0)
    k = np.exp(-y * 6.5)[..., None]; v = lambda *c: np.array(c, float)
    cJ = mix(v(.035, .07, .15), mix(v(.34, .25, .24), v(.8, .42, .17), az), k)
    cC = mix(v(.02, .035, .1), mix(v(.16, .13, .21), v(1.1, .4, .11), az), k ** .8)
    cN = mix(v(.004, .009, .026), mix(v(.016, .026, .058), v(.07, .05, .062), az), k)
    c = mix(mix(cC, cJ, am['jour']), cN, am['nuit'])
    c = mix(mix(v(.01, .018, .05), v(.55, .2, .06), k * k), c, am['vis'])
    mu = np.maximum((rd * am['gsol']).sum(-1), 0.)[..., None]
    halo = mix(v(1., .46, .16), v(1., .8, .56), am['jour']) * ss(-9., 2., am['deg'])
    return c + halo * (mu ** 7 * .1 + (mu ** 48 * .26 + mu ** 420 * .62) * serre) * mix(.05, 1., am['vis'])
def developper(c, am, F=1.):
    c = c * mix(np.ones(3), np.array([.7, .9, 1.32]), am['nuit']); x = c * F * .72
    return np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.) ** .4545
def assembler(cle, ciel, pos, deg, kc=1., ka=1., ecl=0., F=1., brume=0.):
    """cle, ciel : plaques (h, w, 4) linéaires ; pos : positions du monde (h, w, 3) dans le repère du shader"""
    am = ambiance(deg, ecl)
    h, w = cle.shape[:2]
    oeil, fw, rt, up, foc = R.camera()
    marge = 2048. / 1920.
    yy, xx = np.mgrid[0:h, 0:w]
    uvx = ((xx + .5) / w - .5) * (w / h) * marge; uvy = (.5 - (yy + .5) / h) * marge
    rd = uvx[..., None] * rt + uvy[..., None] * up + foc * fw; rd /= np.linalg.norm(rd, axis=-1, keepdims=True)
    a = np.clip(ciel[..., 3:4], 0., 1.)
    lin = cle[..., :3] * am['cle'] * kc + ciel[..., :3] * am['amb'] * ka
    t = np.linalg.norm(pos - oeil, axis=-1)
    ay = rd[..., 1] / 110.
    q = np.where(np.abs(ay * t) < .002, t, (1. - np.exp(-ay * t)) / np.where(np.abs(ay) < 1e-9, 1e-9, ay))
    br = (1. - np.exp(-.00068 * (1. + 3.2 * brume) * math.exp(-oeil[1] / 110.) * q))[..., None]
    rdh = rd.copy(); rdh[..., 1] = .012; rdh /= np.linalg.norm(rdh, axis=-1, keepdims=True)
    lin = mix(lin, atmo(rdh, am, .12) * a, br)                  # (plaques prémultipliées par la couverture)
    aT = a * (1. - R.smoothstep(.72 * 5600., 5600., t))[..., None]
    img = developper(lin, am, F) * (aT / np.maximum(a, 1e-4)) + developper(atmo(rd, am, 1.), am, F) * (1. - aT)
    return img
if __name__ == '__main__':
    d, deg = sys.argv[1], float(sys.argv[2]); kc, ka = float(sys.argv[3]), float(sys.argv[4])
    cle = exr.lire(os.path.join(d, sys.argv[5])); ciel = exr.lire(os.path.join(d, 'ciel.exr')); p = exr.lire(os.path.join(d, 'pos.exr'))
    P = (p[..., :3] - .5) * 40000.; pos = np.stack([P[..., 0], P[..., 2], P[..., 1]], -1)
    print('cle max', cle[..., :3].max(), 'moy', cle[..., :3].mean(), 'ciel max', ciel[..., :3].max(), 'alpha', ciel[..., 3].min(), ciel[..., 3].max())
    img = assembler(cle, ciel, pos, deg, kc, ka)
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).save(sys.argv[6])
