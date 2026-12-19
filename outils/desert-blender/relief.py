"""Le relief du désert, porté tel quel du shader (js/fonds3d-desert.js) : mêmes dunes, même caméra."""
import numpy as np
L1, H1, C1, L2, H2 = 240., 34., .76, 58., 2.
D1 = (-.878, -.479); D2 = (-.98, -.199)
PLAQUE_T = 45.0

def fract(x): return x - np.floor(x)
def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t)

def phase1(x, z, pente=False):
    a = (x * D1[0] + z * D1[1]) / L1
    gx = np.full_like(a, D1[0] / L1); gz = np.full_like(a, D1[1] / L1)
    s = x * -.00242 + z * .01184 + 1.3; a = a + .21 * np.sin(s); k = .21 * np.cos(s); gx = gx + k * -.00242; gz = gz + k * .01184
    s = x * .00416 + z * .00628 + 4.1;  a = a + .26 * np.sin(s); k = .26 * np.cos(s); gx = gx + k * .00416;  gz = gz + k * .00628
    w = np.sqrt(gx * gx + gz * gz)
    s = x * -.01419 + z * .01439 + .5;  a = a + .06 * np.sin(s)
    if pente:
        k = .06 * np.cos(s); gx = gx + k * -.01419; gz = gz + k * .01439
        return a, w, gx, gz
    return a, w

def socle(x, z): return 9. * np.sin((x + z) * .0021 + 1.) + 7. * np.sin((z - x) * .0034 + 2.7)
def ampli(x, z, g):
    return H1 * np.clip(1. / np.sqrt(L1 * g), .72, 1.4) * (.76 + .24 * np.sin(x * .0024 + z * .0016 + .6) * np.sin(-x * .0012 + z * .0021 + 3.9))
def profil(t):
    a = t / C1; return np.minimum(a * np.sqrt(a), (1. - t) / (1. - C1))
def dune2(x, z, t1):
    a = (x * D2[0] + z * D2[1]) / L2 + .25 * np.sin((x - z) * .0131 + 2.) + .15 * np.sin(x * .011 + z * .0312 + 5.)
    b = x * .0263 - z * .0191 + 1.7 * np.sin(x * .0052 + z * .0071 + 1.)
    return H2 * (1. - smoothstep(C1 - .22, C1, t1)) * smoothstep(0., .14, t1) * (.5 - .5 * np.cos(6.2832 * a)) * (.6 + .4 * np.sin(b))
def hauteur(x, z, avec_phase=False):
    a, w = phase1(x, z); t1 = fract(a)
    h = socle(x, z) + ampli(x, z, w) * profil(t1) + dune2(x, z, t1)
    return (h, t1) if avec_phase else h

def camera(T=PLAQUE_T, vertical=False):
    """œil, avant, droite, haut (repère du shader : x à droite, y en haut, z vers le soleil) et focale."""
    c = np.array([20. + 60. * np.sin(T * .017), T * 6.5])
    a, w = phase1(c[:1], c[1:]); 
    oeil = np.array([c[0], float(socle(c[:1], c[1:])[0] + ampli(c[:1], c[1:], w)[0] + H2 + 14.), c[1]])
    lacet = .022 * np.sin(T * .043)
    tang = (-.0286 if vertical else -.045) + .006 * np.sin(T * .031)
    fw = np.array([np.sin(lacet) * np.cos(tang), np.sin(tang), np.cos(lacet) * np.cos(tang)])
    rt = np.array([fw[2], 0., -fw[0]]); rt /= np.linalg.norm(rt)
    up = np.cross(fw, rt)
    return oeil, fw, rt, up, (1.05 if vertical else 1.25)

def grille(oeil, loin=9000., demi=.95):
    """Sommets alignés sur les dunes : une ligne de sommets court exactement sur chaque crête et chaque pied de dune,
    fine près de la caméra, large au loin. Renvoie x, z (tableaux 2D) et le masque des sommets utiles."""
    P = (D1[1], -D1[0])                                    # le long des crêtes
    cx, cz = oeil[0], oeil[2]
    # zone utile : l'éventail devant la caméra
    coins = np.array([[cx - 80 * demi - 150, cz - 80], [cx + 80 * demi + 150, cz - 80], [cx - (loin + 150) * demi, cz + loin], [cx + (loin + 150) * demi, cz + loin]])
    ac, _ = phase1(coins[:, 0], coins[:, 1])
    a_cam = float(phase1(np.array([cx]), np.array([cz]))[0][0])
    n_cam = np.floor(a_cam - C1) + 1                        # la période de la caméra va de n_cam+C1-1 à n_cam+C1
    n0, n1 = int(np.floor(ac.min() - C1)) - 1, int(np.ceil(ac.max() - C1)) + 2
    lignes = []
    for n in range(n0, n1):
        ecart = abs(n - n_cam)
        N = 200 if ecart <= 1 else 100 if ecart <= 4 else 50 if ecart <= 12 else 25
        lignes.append(n + C1 - 1 + np.arange(N) / N)
    A = np.concatenate(lignes + [np.array([n1 + C1 - 1.])])
    u_cam = cx * P[0] + cz * P[1]
    us = [0.]
    while us[-1] < loin * 1.08: us.append(us[-1] + max(1.5, .006 * us[-1]))
    neg = [0.]
    while neg[-1] > -900.: neg.append(neg[-1] - max(1.5, .012 * -neg[-1]))
    U = u_cam + np.array(neg[:0:-1] + us)
    Ag, Ug = np.meshgrid(A, U, indexing='ij')
    S = Ag * L1
    for _ in range(12):
        x = D1[0] * S + P[0] * Ug; z = D1[1] * S + P[1] * Ug
        a, w, gx, gz = phase1(x, z, True)
        S = S + (Ag - a) / (gx * D1[0] + gz * D1[1])
    x = D1[0] * S + P[0] * Ug; z = D1[1] * S + P[1] * Ug
    a, w = phase1(x, z)
    err = float(np.abs(a - Ag).max())
    dz = z - cz
    utile = (dz > -80.) & (dz < loin) & (np.abs(x - cx) < demi * (dz + 80.) + 150.)
    return x, z, utile, err
