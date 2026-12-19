import numpy as np, bpy
def lire(chemin):
    im = bpy.data.images.load(chemin, check_existing=False)
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1].copy()          # ligne 0 en haut
