# O'yinchi va yo'lovchilar uchun past poligonli odam: alohida bo'g'inlar (JS'da jonlantiriladi)
import bpy, bmesh, math, os, sys
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
C = lambda h: tuple((((h >> s) & 255)/255)**2.2 for s in (16, 8, 0))
SKIN, HAIR, SHIRT, PANT, SHOE, DOPPI = C(0xc99670), C(0x1d1712), C(0xffffff), C(0x2b303a), C(0x1a1716), C(0x111214)
P = {}
def ring(bm, y, rx, rz, cx=0, cz=0, n=10, p=1): return [bm.verts.new((cx+math.copysign(abs(math.cos(a))**p, math.cos(a))*rx, -(cz+math.copysign(abs(math.sin(a))**p, math.sin(a))*rz), y)) for a in (2*math.pi*(i+.5)/n for i in range(n))]
def loft(part, secs, col, n=10, p=.85): # secs: (y, rx, rz, cx, cz)
    bm = bmesh.new(); R = [ring(bm, *s, n=n, p=p) for s in secs]
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); P.setdefault(part, []).append((bm, col))
# tana (bel = 0,96 m; koordinata bo'g'in markazidan)
loft('tana', [(-.06, .155, .115, 0, 0), (.02, .17, .12, 0, 0), (.16, .16, .11, 0, 0), (.32, .19, .125, 0, 0), (.45, .205, .12, 0, 0), (.52, .17, .1, 0, 0), (.56, .075, .07, 0, 0)], SHIRT, 12)
loft('tana', [(-.1, .15, .112, 0, 0), (-.055, .16, .118, 0, 0), (.0, .173, .124, 0, 0)], PANT, 12); loft('tana', [(-.005, .176, .127, 0, 0), (.025, .176, .127, 0, 0)], SHOE, 12); loft('tana', [(.54, .06, .06, 0, 0), (.62, .055, .058, 0, .008)], SKIN)
loft('bosh', [(0, .05, .055, 0, .01), (.04, .07, .085, 0, .02), (.1, .078, .098, 0, .012), (.17, .08, .1, 0, .005), (.22, .074, .092, 0, 0), (.255, .045, .06, 0, 0)], SKIN, 12, 1); loft('bosh', [(.075, .03, .02, 0, -.09), (.12, .081, .055, 0, -.05), (.19, .085, .075, 0, -.033), (.235, .08, .098, 0, -.006), (.262, .05, .064, 0, -.004)], HAIR, 12, 1); loft('bosh', [(.095, .014, .02, 0, .105), (.135, .009, .012, 0, .1)], SKIN, 6, 1)
[loft('bosh', [(.128, .011, .006, s*.032, .098), (.142, .011, .006, s*.032, .098)], HAIR, 6, 1) for s in (1, -1)]
loft('doppi', [(.2, .087, .102, 0, -.004), (.265, .083, .096, 0, -.004), (.275, .076, .088, 0, -.004), (.3, .03, .035, 0, -.004)], DOPPI, 12, .8); [loft('doppi', [(.218, .012, .004, math.sin(a)*.0865, math.cos(a)*.1-.004), (.25, .006, .004, math.sin(a)*.085, math.cos(a)*.098-.004)], C(0xf4f4f0), 5, 1) for a in (i*math.pi/4 for i in range(8))]
loft('yelka', [(-.29, .042, .045, 0, 0), (-.15, .05, .052, 0, 0), (-.03, .058, .06, 0, 0), (.03, .045, .05, 0, 0)], SHIRT); loft('bilak', [(-.24, .03, .034, 0, 0), (-.12, .038, .04, 0, 0), (.02, .042, .044, 0, 0)], SKIN); loft('bilak', [(-.37, .018, .03, 0, .01), (-.33, .026, .042, 0, .008), (-.25, .027, .035, 0, 0)], SKIN, 8)
loft('son', [(-.43, .058, .064, 0, 0), (-.25, .072, .078, 0, 0), (-.06, .088, .095, 0, 0), (.03, .08, .09, 0, 0)], PANT); loft('boldir', [(-.41, .048, .054, 0, -.005), (-.2, .056, .064, 0, -.008), (.0, .058, .064, 0, 0)], PANT); loft('boldir', [(-.485, .048, .125, 0, .045), (-.455, .05, .128, 0, .045), (-.415, .045, .075, 0, .0), (-.39, .04, .05, 0, -.005)], SHOE)
for name, L in P.items():
    out = bmesh.new(); me = bpy.data.meshes.new(name); V, F, K = [], [], []
    for bm, c in L: bm.verts.index_update(); o = len(V); V += [tuple(v.co) for v in bm.verts]; F += [tuple(v.index+o for v in f.verts) for f in bm.faces]; K += [c]*len(bm.faces)
    me.from_pydata(V, [], F); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); i = 0
    for f, c in zip(F, K):
        for _ in f: ca.data[i].color = (*c, 1); i += 1
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(55)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
bpy.ops.export_scene.gltf(filepath=ROOT+'/public/models/odam.glb', export_format='GLB', export_texcoords=False, export_vertex_color='ACTIVE', export_animations=False, export_materials='NONE'); print('ODAM', os.path.getsize(ROOT+'/public/models/odam.glb')//1024, 'KB', sum(len(o.data.polygons) for o in sc.objects))
