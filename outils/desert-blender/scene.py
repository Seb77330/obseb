"""Scène Blender du désert : mêmes dunes et même caméra que le shader, rendu Cycles.
usage : python scene.py <largeur> <hauteur> <échantillons> <sortie_dir> <travaux séparés par des virgules>
travaux : cle:<élévation en degrés> | lune | ciel | pos | etalon"""
import sys, math, time, os
import numpy as np
import bpy
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief as R

LARG, HAUT, ECH, SORTIE = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
TRAVAUX = sys.argv[5].split(',')
MARGE = 2048. / 1920.                                  # l'image dépasse un peu le cadre : de quoi avancer et dériver
t0 = time.time()
def log(*a): print('[%6.1f s]' % (time.time() - t0), *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
B = lambda v: Vector((float(v[0]), float(v[2]), float(v[1])))     # repère du shader (x, y haut, z devant) -> Blender (X, Y devant, Z haut)

# ---------- le relief ----------
oeil, fw, rt, up, foc = R.camera()
x, z, utile, err = R.grille(oeil, loin=5800.)
h, t1 = R.hauteur(x, z, True)
na, nu = x.shape
quad = (utile[:-1, :-1] | utile[1:, :-1] | utile[:-1, 1:] | utile[1:, 1:])
idx = np.arange(na * nu).reshape(na, nu)
f = np.stack([idx[:-1, :-1][quad], idx[1:, :-1][quad], idx[1:, 1:][quad], idx[:-1, 1:][quad]], axis=1)
garde = np.zeros(na * nu, bool); garde[f.ravel()] = True
nouv = np.cumsum(garde) - 1
f = nouv[f]
co = np.stack([x.ravel()[garde], z.ravel()[garde], h.ravel()[garde]], axis=1).astype(np.float32)
vent = (1. - R.smoothstep(R.C1 - .05, R.C1 + .01, t1)).ravel()[garde].astype(np.float32)
me = bpy.data.meshes.new('dunes')
me.vertices.add(len(co)); me.vertices.foreach_set('co', co.ravel())
me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32))
me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(f), 4, np.int32))
me.update(calc_edges=True); me.validate()
me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
at = me.attributes.new('vent', 'FLOAT', 'POINT'); at.data.foreach_set('value', vent)
try: me.set_sharp_from_angle(angle=math.radians(22.))
except Exception as e: log('set_sharp_from_angle', e)
ob = bpy.data.objects.new('dunes', me); sc.collection.objects.link(ob)
log('relief', len(co), 'sommets', len(f), 'facettes')

# ---------- le sable ----------
def N(nt, type, **k):
    n = nt.nodes.new(type)
    for a, b in k.items(): setattr(n, a, b)
    return n
mat = bpy.data.materials.new('sable'); mat.use_nodes = True
nt = mat.node_tree; nt.nodes.clear(); L = nt.links.new
geo = N(nt, 'ShaderNodeNewGeometry'); sep = N(nt, 'ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], sep.inputs[0])
def comb(cx, cy, k=0.):                                 # cx*X + cy*Y + k
    m1 = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); L(sep.outputs['X'], m1.inputs[0]); m1.inputs[1].default_value = cx
    m2 = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); L(sep.outputs['Y'], m2.inputs[0]); m2.inputs[1].default_value = cy; L(m1.outputs[0], m2.inputs[2])
    if k:
        m3 = N(nt, 'ShaderNodeMath', operation='ADD'); L(m2.outputs[0], m3.inputs[0]); m3.inputs[1].default_value = k; return m3.outputs[0]
    return m2.outputs[0]
v = comb(R.D1[0], R.D1[1]); u = comb(R.D1[1], -R.D1[0])   # v : dans le sens du vent, u : le long des crêtes
vec = N(nt, 'ShaderNodeCombineXYZ'); L(v, vec.inputs[0]); L(u, vec.inputs[1])
attr = N(nt, 'ShaderNodeAttribute', attribute_name='vent')
def bruit(echelle, detail=2., decal=0.):
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (echelle, echelle, 1.); mp.inputs['Location'].default_value = (decal, decal * .7, 0.)
    L(vec.outputs[0], mp.inputs['Vector'])
    n = N(nt, 'ShaderNodeTexNoise', noise_dimensions='2D'); n.inputs['Scale'].default_value = 1.; n.inputs['Detail'].default_value = detail
    L(mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
def rides(longueur, haut_m, etire, tordu, decal):
    """des rides perpendiculaires au vent : longueur d'onde en mètres, hauteur en mètres"""
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.31416 / longueur, .31416 / (longueur * etire), 1.); mp.inputs['Location'].default_value = (decal, decal * 1.7, 0.)
    L(vec.outputs[0], mp.inputs['Vector'])
    w = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X', wave_profile='SIN')
    w.inputs['Scale'].default_value = 1.; w.inputs['Distortion'].default_value = tordu; w.inputs['Detail'].default_value = 2.; w.inputs['Detail Scale'].default_value = .13
    L(mp.outputs[0], w.inputs['Vector'])
    p = N(nt, 'ShaderNodeMath', operation='POWER'); L(w.outputs['Fac'], p.inputs[0]); p.inputs[1].default_value = 1.6   # crêtes des rides plus fines que les creux
    m = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); L(p.outputs[0], m.inputs[0]); m.inputs[1].default_value = haut_m
    return m.outputs[0]
def plus(a, b):
    m = N(nt, 'ShaderNodeMath', operation='ADD'); L(a, m.inputs[0]); L(b, m.inputs[1]); return m.outputs[0]
def fois(a, b):
    m = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); L(a, m.inputs[0])
    if isinstance(b, (int, float)): m.inputs[1].default_value = b
    else: L(b, m.inputs[1])
    return m.outputs[0]
tache = N(nt, 'ShaderNodeMapRange'); L(bruit(1. / 90., 2., 40.), tache.inputs['Value'])
tache.inputs['From Min'].default_value = .38; tache.inputs['From Max'].default_value = .62; tache.inputs['To Min'].default_value = .3; tache.inputs['To Max'].default_value = 1.
ht = plus(rides(6., .035, 5., 9., 0.), fois(plus(rides(1.6, .02, 4., 12., 3.1), plus(rides(1.05, .009, 3., 14., 5.3), rides(.45, .008, 4., 10., 7.7))), tache.outputs[0]))
ht = plus(ht, fois(bruit(1. / .05, 3., 9.), .004))        # le grain
ht = fois(ht, attr.outputs['Fac'])                        # pas de rides sur la face d'avalanche
bump = N(nt, 'ShaderNodeBump'); bump.inputs['Strength'].default_value = 1.; bump.inputs['Distance'].default_value = 1.
L(ht, bump.inputs['Height'])
g = N(nt, 'ShaderNodeMix', data_type='RGBA')
gm = N(nt, 'ShaderNodeMix', data_type='FLOAT'); L(bruit(1. / 520., 3., 0.), gm.inputs[2]); L(bruit(1. / 55., 3., 5.), gm.inputs[3]); gm.inputs[0].default_value = .4
gr = N(nt, 'ShaderNodeMapRange'); L(gm.outputs[0], gr.inputs['Value']); gr.inputs['From Min'].default_value = .3; gr.inputs['From Max'].default_value = .7
L(gr.outputs[0], g.inputs[0]); g.inputs[6].default_value = (.72, .39, .18, 1.); g.inputs[7].default_value = (.9, .58, .31, 1.)
g2 = N(nt, 'ShaderNodeMix', data_type='RGBA'); L(attr.outputs['Fac'], g2.inputs[0]); g2.inputs[6].default_value = (.86, .54, .28, 1.); L(g.outputs[2], g2.inputs[7])
bsdf = N(nt, 'ShaderNodeBsdfPrincipled')
L(g2.outputs[2], bsdf.inputs['Base Color']); L(bump.outputs[0], bsdf.inputs['Normal'])
bsdf.inputs['Roughness'].default_value = .72
for nom, val in (('Specular IOR Level', float(os.environ.get('SPEC', '.08'))),):      # SPEC=0 : sable mat, sans reflet rasant
    if nom in bsdf.inputs: bsdf.inputs[nom].default_value = val
out = N(nt, 'ShaderNodeOutputMaterial'); L(bsdf.outputs[0], out.inputs['Surface'])
me.materials.append(mat)

# matière « position » : chaque point renvoie l'endroit où il est (pour la brume, la profondeur, les ombres qui glissent)
mpos = bpy.data.materials.new('position'); mpos.use_nodes = True
n2 = mpos.node_tree; n2.nodes.clear()
g_ = n2.nodes.new('ShaderNodeNewGeometry'); mp_ = n2.nodes.new('ShaderNodeMapping'); mp_.vector_type = 'POINT'
mp_.inputs['Location'].default_value = (.5, .5, .5); mp_.inputs['Scale'].default_value = (1 / 40000., 1 / 40000., 1 / 40000.)
em = n2.nodes.new('ShaderNodeEmission'); o_ = n2.nodes.new('ShaderNodeOutputMaterial')
n2.links.new(g_.outputs['Position'], mp_.inputs['Vector']); n2.links.new(mp_.outputs[0], em.inputs['Color']); n2.links.new(em.outputs[0], o_.inputs['Surface'])
mblanc = bpy.data.materials.new('blanc'); mblanc.use_nodes = True
mblanc.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1); mblanc.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1.
if 'Specular IOR Level' in mblanc.node_tree.nodes['Principled BSDF'].inputs: mblanc.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.

# ---------- la caméra ----------
cam = bpy.data.cameras.new('cam'); cob = bpy.data.objects.new('cam', cam); sc.collection.objects.link(cob); sc.camera = cob
cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24.; cam.lens = 12. * foc / (.5 * MARGE)
cam.clip_start = 1.; cam.clip_end = 20000.
Rm = Matrix((B(rt), B(up), -B(fw))).transposed()
cob.matrix_world = Matrix.Translation(B(oeil)) @ Rm.to_4x4()

# ---------- la lumière ----------
sol = bpy.data.lights.new('soleil', 'SUN'); sob = bpy.data.objects.new('soleil', sol); sc.collection.objects.link(sob)
sol.energy = 1.; sol.color = (1, 1, 1); sol.angle = math.radians(1.)
monde = bpy.data.worlds.new('monde'); monde.use_nodes = True; sc.world = monde
fond = monde.node_tree.nodes['Background']
def viser(direction):                                  # la lampe éclaire depuis cette direction
    sob.rotation_euler = B(direction).normalized().to_track_quat('Z', 'Y').to_euler()

# ---------- le rendu ----------
r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles
cy.device = 'CPU'; r.threads_mode = 'AUTO'
r.resolution_x, r.resolution_y, r.resolution_percentage = LARG, HAUT, 100
r.film_transparent = True; r.use_persistent_data = True
cy.max_bounces = 6; cy.diffuse_bounces = 4; cy.glossy_bounces = 2; cy.transmission_bounces = 0; cy.volume_bounces = 0
cy.caustics_reflective = False; cy.caustics_refractive = False
cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.adaptive_min_samples = 16
cy.pixel_filter_type = 'BLACKMAN_HARRIS'; cy.filter_width = 1.5
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'
try: r.image_settings.exr_codec = 'ZIP'
except Exception: pass
sc.view_settings.view_transform = 'Standard'
def debruiter(oui):
    cy.use_denoising = oui
    if oui:
        try: cy.denoiser = 'OPENIMAGEDENOISE'
        except Exception as e: log('pas de débruiteur', e); cy.use_denoising = False
def rendre(nom, ech, mat_, energie_sol, fond_, bruit_ok=True):
    me.materials.clear(); me.materials.append(mat_)
    sol.energy = energie_sol; fond.inputs['Strength'].default_value = fond_; fond.inputs['Color'].default_value = (1, 1, 1, 1)
    cy.samples = ech; debruiter(bruit_ok)
    r.filepath = os.path.join(SORTIE, nom + '.exr')
    t = time.time(); bpy.ops.render.render(write_still=True); log(nom, 'rendu en', round(time.time() - t, 1), 's')

os.makedirs(SORTIE, exist_ok=True)
cy.sample_clamp_direct = 8.; cy.sample_clamp_indirect = 3.
if os.environ.get('BORD'):
    b = [float(v) for v in os.environ['BORD'].split(',')]
    r.use_border = True; r.use_crop_to_border = True
    r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = b
for tr in TRAVAUX:
    if tr.startswith('cle:'):
        e = float(tr[4:]); a = math.radians(e)
        viser((0., math.sin(a), math.cos(a)))
        rendre('cle_%+05.1f' % e, ECH, mat, 1., 0.)
    elif tr == 'lune':
        viser((.5, .3, .62)); rendre('cle_lune', ECH, mat, 1., 0.)
    elif tr == 'ciel':
        rendre('ciel', max(ECH, 48), mat, 0., 1.)
    elif tr == 'cielmat':                              # la lumière du ciel sans le reflet rasant (il grisait le sable)
        sp = bsdf.inputs['Specular IOR Level'].default_value; bsdf.inputs['Specular IOR Level'].default_value = 0.
        rendre('cielmat', max(ECH, 64), mat, 0., 1.)
        bsdf.inputs['Specular IOR Level'].default_value = sp
    elif tr == 'pos':
        cy.pixel_filter_type = 'BOX'; cy.filter_width = .01; cy.use_adaptive_sampling = False
        r.image_settings.color_depth = '32'
        rendre('pos', 1, mpos, 0., 0., False)
        r.image_settings.color_depth = '16'; cy.pixel_filter_type = 'BLACKMAN_HARRIS'; cy.filter_width = 1.5; cy.use_adaptive_sampling = True
    elif tr == 'etalon':                               # un sol blanc mat, soleil à 30° : sert à connaître l'unité de lumière
        viser((0., .5, math.sqrt(.75))); rendre('etalon_cle', 8, mblanc, 1., 0., False); rendre('etalon_ciel', 16, mblanc, 0., 1., False)
log('fini')
