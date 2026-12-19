# Le désert du thème « Désert (façon Dune) », rendu dans Blender

Les dunes du thème sont calculées dans Blender (moteur Cycles), puis affichées par le site avec une lumière vivante :
le soleil suit le compte à rebours, les ombres avancent, la caméra flotte de quelques mètres.

Ce dossier permet de refaire les images de `img/desert/`. Il faut Python 3.11 et le module `bpy` (Blender en module Python),
`numpy` et `pillow` : `pip install bpy numpy pillow`.

1. `SPEC=0 python scene.py 2048 1152 48 sortie "pos,ciel,cielmat,cle:12,cle:11,cle:10,cle:9,cle:8,cle:7,cle:6,cle:5,cle:4,cle:3,cle:2,cle:1,cle:0,lune"`
   Construit les dunes (le même relief et la même caméra que `js/fonds3d-desert.js`, repris dans `relief.py`) et rend :
   une image par hauteur de soleil (éclairée par un soleil blanc), la nuit sous la grande lune, la lumière du ciel, et la position de chaque point.
   Environ une minute par image sur quatre cœurs, sans carte graphique.
   `SPEC=0` rend un sable mat : avec le reflet rasant de Blender, le sable à contre-jour devenait gris.
   (Pour garder une part de ce reflet : rendre aussi sans `SPEC=0` dans un autre dossier, puis `MAT=<dossier mat> BRILLANT=0.2` à l'étape 2.)
2. `python plaques.py sortie ../../img/desert donnees`
   Fabrique les images du site : `sNN.webp` (soleil à NN degrés), `lune.webp`, `ciel.webp`, `donnees.png` (profondeur),
   `masque.png` (couverture, versant, hauteur de l'horizon vers le soleil) et `sable.png` (sable soufflé au-dessus des crêtes).
3. Dans `js/fonds3d-desert.js`, `FONDS3D_DESERT.images` liste les hauteurs de soleil disponibles ; changer `v` pour que les navigateurs rechargent les images.

`apercu.py` assemble une image hors du site pour régler la lumière. Sans ces images (ou en format vertical), le site calcule le relief en direct, comme avant.
