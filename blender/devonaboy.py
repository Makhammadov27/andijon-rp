# Devonaboy jome' masjidi: tayyor 3D modelni (github.com/bilol-makhmudov/monuments) o'yin uchun yengillashtiradi.
# Faqat tashqaridan ko'rinadigan qismi olinadi, teksturasi saqlanadi, uch xil uzoqlik (LOD0/1/2) yasaladi.
# Ishga tushirish: blender -b --factory-startup -P blender/devonaboy.py -- devonaboy_web.glb [rasm papkasi]
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'public', 'models', 'b')
SRC, *REST = sys.argv[sys.argv.index('--')+1:]
ORQA = 30 # o'yindagi markazi peshtoq chizig'idan shuncha orqada (rp.mjs dagi kontur)
# rasmli materiallar: [rasm o'lchami, relyef o'lchami (0 - relyefsiz)]
TEX = dict(M_brick=(1024, 1024), M_trim=(2048, 1024), M_door=(512, 0), M_granite=(512, 0), M_girih_tile=(512, 0), M_cuttile=(512, 0), M_dome_tile=(1024, 512), M_panjara=(512, 0), M_credit_plaque=(1024, 0))
OYNA, OLTIN = ('M_glass_dark', 'M_window_glow'), ('M_gold',)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); me = o.data; nom = [m.name for m in me.materials]
V = [v.co.copy() for v in me.vertices]; P = [(tuple(p.vertices), p.normal.copy(), p.center.copy(), nom[p.material_index], p.area) for p in me.polygons]
# tashqaridan ko'rinadimi: osmonga qaragan 40 yo'nalishdan biri to'silmagan bo'lsa bas. Panjara teshik, uning orqasi ham ko'rinadi
T = BVHTree.FromPolygons(V, [p[0] for p in P if p[3] not in ('M_paving', 'M_panjara')]); D = []
for i in range(40): z = 1-(i+.5)/40*1.25; r = math.sqrt(max(0, 1-z*z)); D.append(Vector((r*math.cos(i*2.39996), r*math.sin(i*2.39996), z)))
def korinadi(vs, n, c, m, a):
    if m in ('M_paving', 'M_credit_plaque') or c.z < -.05 or '.0' in m or (abs(c.x) < 29.2 and 4.2 < c.y < 58.2 and c.z < 20.8): return False # ichki zal
    for p in [c]+[c.lerp(V[v], .88) for v in vs]+[c.lerp((V[v]+V[w])/2, .85) for v, w in zip(vs, vs[1:]+vs[:1])]:
        if any(d.dot(n) > .03 and T.ray_cast(p+n*.004, d)[0] is None for d in D): return True
    return False
KESH = SRC+'.korinish.json' # tekshiruv 8 daqiqacha: natijasi modelning yonida saqlanadi
if os.path.exists(KESH): ochiq = [c == '1' for c in json.load(open(KESH))]
else: ochiq = [korinadi(*p) for p in P]; json.dump(''.join('01'[a] for a in ochiq), open(KESH, 'w'))
# ko'ringan yuzaga tutashganlari ham qoladi: chetida ingichka tirqish ochilmasin
kal = lambda v: (round(V[v].x*200), round(V[v].y*200), round(V[v].z*200)); chet = {kal(v) for p, a in zip(P, ochiq) if a for v in p[0]}
ochiq = [a or p[3] == 'M_credit_plaque' or (p[3] not in ('M_paving', 'M_credit_plaque') and '.0' not in p[3] and p[2].z > -.05 and p[4] > .004 and sum(kal(v) in chet for v in p[0]) > 1) for p, a in zip(P, ochiq)]; print('KORINADI', sum(ochiq), '/', len(P), flush=True)
def rang(m):
    b = m.node_tree.nodes.get('Principled BSDF'); return tuple(b.inputs['Base Color'].default_value) if b else (.5, .5, .5, 1)
def rasm(m, uya): # materialdagi rasm: uya ga ulangan birinchi rasm tuguni
    def iz(n, k=0):
        if n.type == 'TEX_IMAGE': return n.image
        for i in n.inputs:
            for l in i.links:
                r = iz(l.from_node, k+1) if k < 6 else None
                if r: return r
    s = m.node_tree.nodes['Principled BSDF'].inputs[uya]; return iz(s.links[0].from_node) if s.links else None
yangi = {}
def mat(n, kesik=False):
    if n in yangi: return yangi[n]
    m = bpy.data.materials.new('t_'+n.replace('M_', '')); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8; m.use_backface_culling = n != 'M_panjara'
    if n not in TEX: c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Color'; t.links.new(c.outputs[0], b.inputs['Base Color'])
    if n in TEX:
        for uya, k in (('Base Color', 0), ('Normal', 1)):
            e = TEX[n][k]; im = rasm(bpy.data.materials[n], uya)
            if not e or not im: continue
            im = im.copy(); im.name = n.replace('M_', '')+('_rang' if not k else '_relyef'); w, h = im.size; f = min(1, e/max(w, h)); im.scale(max(4, int(w*f)), max(4, int(h*f)))
            q = t.nodes.new('ShaderNodeTexImage'); q.image = im
            if k: im.colorspace_settings.name = 'Non-Color'; nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(q.outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], b.inputs['Normal'])
            else:
                t.links.new(q.outputs[0], b.inputs['Base Color'])
                if n == 'M_panjara': c = t.nodes.new('ShaderNodeMath'); c.operation = 'ROUND'; t.links.new(q.outputs[1], c.inputs[0]); t.links.new(c.outputs[0], b.inputs['Alpha'])
    yangi[n] = m; return m
tur = lambda n: n if n in TEX else 'M_oyna' if n in OYNA else 'M_oltin' if n in OLTIN else 'M_oddiy'
RANG = {m.name: rang(m) for m in me.materials}
def lod(k):
    if k == 1: # o'rta masofada ham eng aniq nusxa: fayl kattalashmaydi, mesh bitta
        e = bpy.data.objects.new('LOD1', None); bpy.context.scene.collection.objects.link(e); L = [c for c in bpy.data.objects if c.name.startswith('LOD0_')]
        for c in L: x = bpy.data.objects.new('LOD1'+c.name[4:], c.data); bpy.context.scene.collection.objects.link(x); x.parent = e
        return sum(len(c.data.polygons) for c in L)
    zich = (.03, 0, .17)[k]
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); col = bm.loops.layers.color.new('Color')
    for f in bm.faces:
        n = nom[f.material_index]; c = RANG[n] if n not in TEX else (1, 1, 1, 1)
        if tur(n) == 'M_oddiy' and f.normal.z > .9 and f.calc_area() > 2 and f.calc_center_median().z > 14: c = (.36, .35, .32, 1) # tom
        for l in f.loops: l[col] = c
    bmesh.ops.delete(bm, geom=[f for f, a in zip(bm.faces, ochiq) if not a], context='FACES'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002)
    # panjara va eshik tepasidagi darcha orqasi: to'q oyna (kechasi ichidan yorug' ko'rinadi)
    g = nom.index('M_glass_dark'); pj = nom.index('M_panjara')
    for f in [f for f in bm.faces if f.material_index == pj]:
        q = bm.faces.new([bm.verts.new(v.co-f.normal*.22) for v in f.verts]); q.material_index = g
    for w, y, z0, z1 in ((3.3, 2.9, .6, 21),): q = bm.faces.new([bm.verts.new(c) for c in ((-w, y, z0), (w, y, z0), (w, y, z1), (-w, y, z1))]); q.material_index = g
    for f in bm.faces:
        if f.material_index == g:
            for l in f.loops: l[col] = (.03, .05, .06, 1)
    bm.normal_update()
    # yaqin nuqtalar birlashadi: mayda g'isht tishlari uzoqdan ko'rinmaydi, devorda teshik ochilmaydi. Yumaloq burchak va minoralarda kamroq
    gg = nom.index('M_brick'); G = [v for v in bm.verts if all(f.material_index == gg for f in v.link_faces)]; bur = lambda v: abs(v.co.x) > 25.5 and (v.co.y < 6 or v.co.y > 54)
    bmesh.ops.remove_doubles(bm, verts=[v for v in G if bur(v)], dist=min(zich, .05)); G = [v for v in bm.verts if all(f.material_index == gg for f in v.link_faces) and not bur(v)]; bmesh.ops.remove_doubles(bm, verts=G, dist=zich)
    m = bpy.data.meshes.new('q'); bm.to_mesh(m); bm.free(); ob = bpy.data.objects.new('q', m); bpy.context.scene.collection.objects.link(ob)
    for q in me.materials: m.materials.append(q)
    ob.modifiers.new('u', 'TRIANGULATE')
    bpy.context.view_layer.update(); w = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob)
    e = bpy.data.objects.new('LOD%d' % k, None); bpy.context.scene.collection.objects.link(e); jami = 0
    for t in sorted({tur(n) for n in nom}):
        bm = bmesh.new(); bm.from_mesh(w); bmesh.ops.delete(bm, geom=[f for f in bm.faces if tur(nom[f.material_index]) != t], context='FACES')
        if not bm.faces: bm.free(); continue
        for f in bm.faces: f.material_index = 0; f.smooth = True
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, -ORQA, 0)); x = bpy.data.meshes.new(t); bm.to_mesh(x); bm.free(); x.materials.clear(); x.materials.append(mat(t)); x.set_sharp_from_angle(angle=math.radians(24))
        while len(x.uv_layers) > 1: x.uv_layers.remove(x.uv_layers[-1])
        if t not in TEX:
            while x.uv_layers: x.uv_layers.remove(x.uv_layers[0])
        for a in [a.name for a in x.color_attributes if t in TEX or a.name != 'Color']: x.color_attributes.remove(x.color_attributes[a])
        if t not in TEX: x.color_attributes.active_color = x.color_attributes['Color']; x.color_attributes.render_color_index = 0
        c = bpy.data.objects.new('LOD%d_%s' % (k, t[2:]), x); bpy.context.scene.collection.objects.link(c); c.parent = e; jami += len(x.polygons); print('  LOD%d' % k, t, len(x.polygons))
    return jami
tr = [lod(k) for k in range(3)]; bpy.data.objects.remove(o)
fn = os.path.join(OUT, 'devonaboy.glb')
bpy.ops.export_scene.gltf(filepath=fn, export_format='GLB', export_yup=True, export_image_format='WEBP', export_image_quality=82, export_vertex_color='ACTIVE', export_animations=False, export_extras=False, export_cameras=False, export_lights=False, export_tangents=False)
MF = os.path.join(OUT, 'manifest.json'); man = json.load(open(MF, encoding='utf8')); W = []
def devor(q, h): W.extend(['w', *a, *b, -1, h] for a, b in zip(q, q[1:]))
g = ORQA # asosiy devor binoning konturidan olinadi, bu yerda faqat oldinga chiqqan peshtoq
for s in (1, -1): devor([(s*6.8, g), (s*6.8, g+2.4), (s*3.3, g+2.4), (s*3.3, g)], 17)
man['devonaboy'] = dict(tris=tr, h=54.3, r=46, col=W, deck=[], kb=os.path.getsize(fn)//1024, tex=1)
json.dump(man, open(MF, 'w'), separators=(',', ':')); print('BINO devonaboy', tr, os.path.getsize(fn)//1024, 'KB', flush=True)
if REST:
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.render.resolution_x = 1200; sc.render.resolution_y = 760; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .75, 1, 1)
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 3; l.rotation_euler = (.9, .2, .6); sc.collection.objects.link(l); cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co; cd.lens = 26
    for n, k, a, t in (('old', 0, (38, -88, 10), (0, -10, 17)), ('eshik', 0, (4, -46, 2), (0, -30, 7)), ('orqa', 0, (-70, 90, 40), (0, 0, 15)), ('lod1', 1, (38, -88, 10), (0, -10, 17)), ('lod2', 2, (38, -88, 10), (0, -10, 17))):
        for x in bpy.data.objects:
            if x.type == 'MESH': x.hide_render = not x.name.startswith('LOD%d' % k)
        co.location = a; co.rotation_euler = (Vector(t)-Vector(a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(REST[0], n+'.png'); bpy.ops.render.render(write_still=True)
