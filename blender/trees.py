# Daraxtlar: chinor, terak, tut, qarag'ay. Barglar 3D modellanib teksturaga render qilinadi, keyin toj shu bo'laklardan yig'iladi.
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix, Quaternion
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TMP = sys.argv[-1]
random.seed(60); np.random.seed(60); R = random.random; U = random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True); scn = bpy.context.scene
scn.render.engine = 'CYCLES'; scn.cycles.device = 'CPU'; scn.render.film_transparent = True; scn.view_settings.view_transform = 'Standard'; scn.cycles.use_denoising = False
w = scn.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
def mat(n, c, rough=.6, tr=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = .15; b.inputs['Transmission Weight'].default_value = 0; return m
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scn.collection.objects.link(cam); scn.camera = cam; cam.data.type = 'ORTHO'
def look(p, t, s): cam.location = p; cam.rotation_euler = (Vector(t)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.ortho_scale = s
def shot(path, res, samples=24):
    scn.render.resolution_x = scn.render.resolution_y = res; scn.cycles.samples = samples; scn.render.image_settings.file_format = 'PNG'; scn.render.image_settings.color_mode = 'RGBA'; scn.render.filepath = path; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path, check_existing=False); a = np.array(im.pixels[:], dtype=np.float32).reshape(res, res, 4); bpy.data.images.remove(im); return a
def new(name, bm, mats):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); scn.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    return o
# ---------- barg shakllari ----------
def leaf_shape(kind):
    if kind == 0: # chinor: besh bo'lakli
        pts = []; 
        for a, r in [(-90, .0), (-62, .34), (-38, .50), (-22, .34), (2, .66), (22, .42), (50, .80), (68, .52), (90, 1.0)]: pts.append((math.cos(math.radians(a))*r*.92, .22+math.sin(math.radians(a))*r*.8))
        return pts+[(-x, y) for x, y in reversed(pts[1:-1])]
    if kind == 1: p = [(0, 0), (.30, .12), (.42, .32), (.32, .58), (.14, .84), (0, 1.02)]        # terak: uchburchaksimon
    else: p = [(0, 0), (.22, .10), (.36, .30), (.36, .55), (.22, .80), (.08, .96), (0, 1.03)]      # tut: tuxumsimon
    return p+[(-x, y) for x, y in reversed(p[1:-1])]
GREEN = [((.115, .20, .040), (.20, .285, .060)), ((.085, .165, .040), (.155, .24, .060)), ((.105, .205, .035), (.215, .31, .055)), ((.045, .105, .045), (.095, .165, .062))]
def add_leaf(bm, kind, p, d, up, s, mi):
    d = d.normalized(); x = d.cross(up).normalized(); n = x.cross(d); L = leaf_shape(kind); c = bm.verts.new(p+d*s*.42-n*s*.03); vs = [bm.verts.new(p+(x*a+d*b)*s+n*s*(.20*abs(a)-.12*b*b)) for a, b in L]
    for i in range(len(vs)): f = bm.faces.new((c, vs[i], vs[(i+1) % len(vs)])); f.material_index = mi; f.smooth = True
def tube(bm, a, b, r0, r1, mi, k=5):
    d = (b-a).normalized(); q = d.to_track_quat('Z', 'Y'); A = [bm.verts.new(a+q @ Vector((math.cos(t*2*math.pi/k)*r0, math.sin(t*2*math.pi/k)*r0, 0))) for t in range(k)]; B = [bm.verts.new(b+q @ Vector((math.cos(t*2*math.pi/k)*r1, math.sin(t*2*math.pi/k)*r1, 0))) for t in range(k)]
    for i in range(k): f = bm.faces.new((A[i], A[(i+1) % k], B[(i+1) % k], B[i])); f.material_index = mi; f.smooth = True
def twig(kind): # 1x1 m shoxcha, yuqoriga
    bm = bmesh.new(); size = (.092, .062, .078)[kind]; Z = Vector((0, 0, 1))
    def br(p, d, L, dep):
        n = 10 if dep == 0 else 7; q = p.copy()
        for i in range(n):
            d2 = (d+Vector((U(-.18, .18), U(-.12, .12), U(-.05, .14)))).normalized(); e = q+d2*L/n; tube(bm, q, e, .008*(1-i/n)/(dep+1)+.002, .008*(1-(i+1)/n)/(dep+1)+.002, 4); d = d2; q = e
            for s in (1, -1):
                for _ in range(3 if kind != 0 else 2):
                    if R() < .92: ld = (d*U(.25, .8)+Vector((s*U(.5, 1), U(-.7, .7), U(-.45, .35)))).normalized(); add_leaf(bm, kind, q+ld*.02, ld, (Vector((U(-.5, .5), -1, U(-.1, .9)))).normalized(), size*U(.7, 1.15), random.randrange(4))
            if dep < 1 and i in (0, 1, 2, 3, 4, 6): 
                for s in (1, -1): br(q, (d*.75+Vector((s*U(.6, 1), U(-.3, .3), 0))).normalized(), L*U(.42, .6), dep+1)
        add_leaf(bm, kind, q, d, Vector((0, -1, .4)).normalized(), size, random.randrange(4))
    br(Vector((0, 0, .03)), Z, .78, 0); return bm
def pine_twig(): # qarag'ay shoxchasi: nina barglar
    bm = bmesh.new()
    def br(p, d, L, dep):
        n = 12 if dep == 0 else 8; q = p.copy()
        for i in range(n):
            d = (d+Vector((U(-.1, .1), U(-.1, .1), U(-.02, .1)))).normalized(); e = q+d*L/n; tube(bm, q, e, .009*(1-i/n)/(dep+1)+.003, .009*(1-(i+1)/n)/(dep+1)+.003, 4)
            for _ in range(26):
                a = U(0, 6.283); x = d.cross(Vector((0, -1, .1))).normalized(); y = x.cross(d); o = (d*U(.35, .95)+(x*math.cos(a)+y*math.sin(a))*U(.6, 1)).normalized(); s = U(.09, .15); b = q.lerp(e, R()); w_ = o.cross(Vector((0, -1, 0))).normalized()*.0042; f = bm.faces.new([bm.verts.new(v) for v in (b-w_, b+w_, b+o*s+w_*.3, b+o*s-w_*.3)]); f.material_index = random.randrange(4)
            q = e
            if dep == 0 and i in (1, 3, 5, 7, 9):
                for s in (1, -1): br(q, (d*.7+Vector((s*U(.6, .9), U(-.3, .3), .15))).normalized(), L*U(.38, .5)*(1-i/18), 1)
    br(Vector((0, 0, .03)), Vector((0, 0, 1)), .8, 0); return bm
A = np.zeros((2048, 2048, 4), np.float32) # atlas: pastki qator shoxchalar va po'stloq, yuqorida impostorlar
def put(img, x, y): h, w_ = img.shape[:2]; A[y:y+h, x:x+w_] = img
def bleed(img, col, dk=.85):
    a = img[..., 3:4]; m = a[..., 0] > .02; out = img.copy(); 
    if m.any(): c = np.average(img[..., :3][m], axis=0, weights=a[..., 0][m])
    else: c = np.array(col)
    c = np.asarray(c)*dk
    out[..., :3] = np.where(a > .35, img[..., :3], c); return out
key = bpy.data.objects.new('k', bpy.data.lights.new('k', 'SUN')); key.data.energy = 1.1; key.data.angle = .4; key.rotation_euler = (.5, .35, 0); scn.collection.objects.link(key)
for k in range(4):
    lo, hi = GREEN[k]; ms = [mat(f'l{k}{i}', tuple(lo[j]+(hi[j]-lo[j])*i/3 for j in range(3))) for i in range(4)]+[mat(f'tw{k}', (.10, .075, .05))]
    o = new('twig', twig(k) if k < 3 else pine_twig(), ms); look((0, -4, .5), (0, 0, .5), 1.06); put(bleed(shot(f'{TMP}/tw{k}.png', 512, 32), hi, .72), k*512 if k < 3 else 0, 0 if k < 3 else 512); bpy.data.objects.remove(o)
# po'stloq (takrorlanadigan shovqin)
def noise(n, fx, fy, p=1.6):
    f = np.fft.fft2(np.random.randn(n, n)); y = np.fft.fftfreq(n)[:, None]*n; x = np.fft.fftfreq(n)[None]*n; r = np.sqrt((x/fx)**2+(y/fy)**2); f *= np.exp(-r**2)*(1/(1+r))**p; v = np.real(np.fft.ifft2(f)); return (v-v.mean())/v.std()
n1, n2, n3 = noise(256, 5, 3), noise(256, 60, 14), noise(256, 90, 90, .3)
def stack(*c): return np.stack([*c, np.ones((256, 256))], -1).astype(np.float32)
pl = np.clip((n1 > .35)*1.0*.5+(n1 > -.5)*.5, 0, 1); b0 = stack(*[np.clip(a+(b-a)*pl+n3*.02+n2*.012, 0, 1) for a, b in ((.50, .72), (.48, .69), (.39, .58))])   # chinor: oqish-dog'li
cr = np.clip(1-np.exp(-(noise(256, 34, 7)/.45)**2), 0, 1); b1 = stack(*[np.clip(c*(.42+.58*cr)+n3*.02, 0, 1) for c in (.60, .54, .44)]); b2 = stack(*[np.clip(c*(.38+.62*cr)+n3*.025, 0, 1) for c in (.46, .37, .28)])
cr3 = np.clip(1-np.exp(-(noise(256, 26, 9)/.5)**2), 0, 1); b3 = stack(*[np.clip(c*(.4+.6*cr3)+n3*.02, 0, 1) for c in (.47, .33, .24)])
for i, b in enumerate((b0, b1, b2, b3)): put(b, 1536+(i % 2)*256, (i//2)*256)

# ---------- daraxt ----------
UVB = [(1536/2048, 0, .125, .125), (1792/2048, 0, .125, .125), (1536/2048, .125, .125, .125), (1792/2048, .125, .125, .125)]
def curve_tube(bm, uv, P, rad, k, box, vlen=1.1):
    prev = None; L = 0; x0, y0, bw, bh = box; pad = .004
    for i, p in enumerate(P):
        d = (P[min(i+1, len(P)-1)]-P[max(i-1, 0)]).normalized(); q = d.to_track_quat('Z', 'Y'); ring = [bm.verts.new(p+q @ Vector((math.cos(t*2*math.pi/k), math.sin(t*2*math.pi/k), 0))*rad[i]) for t in range(k)]
        if prev:
            for t in range(k):
                f = bm.faces.new((prev[t], prev[(t+1) % k], ring[(t+1) % k], ring[t])); f.smooth = True; f.material_index = 0
                for l, (a, b) in zip(f.loops, ((t, 0), (t+1, 0), (t+1, 1), (t, 1))): l[uv].uv = (x0+pad+(bw-2*pad)*a/k, y0+pad+(bh-2*pad)*((i-1) % 2 if b == 0 else ((i-1) % 2)+1)*.5)
        prev = ring
def grow(kind, detail):
    random.seed(100+kind); bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); nl = []; tips = []; box = UVB[kind]; k = 9 if detail else 5
    def br(p, d, L, r, dep, maxd, seg, up, spread, wob):
        P = [p]; rad = [r]; 
        for i in range(seg): d = (d+Vector((U(-wob, wob), U(-wob, wob), up))).normalized(); P.append(P[-1]+d*L/seg); rad.append(r*(1-.62*(i+1)/seg))
        curve_tube(bm, uv, P, rad, max(3, k-dep*3), box); return P, rad, d
    if kind == 0: # chinor: keng toj
        T, rd, _ = br(Vector((0, 0, -.05)), Vector((.02, 0, 1)), 4.6, .25, 0, 0, 5, .1, 0, .05); base = T[-1]
        for i in range(8):
            a = i*2.4+U(-.3, .3); e = U(.35, 1.0) if i < 6 else 1.6; s = T[3+(i % 3)]; P, r2, d = br(s, Vector((math.cos(a), math.sin(a), e)), U(2.5, 3.4), .105, 1, 2, 4, .12, 0, .14)
            for j in range(4):
                b = a+U(-1.1, 1.1); Q, _, d2 = br(P[1+j], Vector((math.cos(b), math.sin(b), U(.1, .8))), U(1.0, 1.7), .042, 2, 2, 2, .05, 0, .2) if detail else ([P[1+j], P[1+j]+Vector((math.cos(b), math.sin(b), .4)).normalized()*1.3], 0, 0); tips += [Q[-1], (Q[0]+Q[-1])/2]
            tips += [P[-1], P[-2]]
        cen, siz, n = Vector((0, 0, 6.5)), 1.7, 3
    elif kind == 1: # terak: tor va baland
        T, rd, _ = br(Vector((0, 0, -.05)), Vector((0, 0, 1)), 11.5, .20, 0, 0, 9, .3, 0, .03)
        for i in range(34): 
            h = 1.9+9.4*(i/33)**.95; a = i*2.39996; q = T[min(8, int(h/11.5*9))].lerp(T[min(9, int(h/11.5*9)+1)], (h/11.5*9) % 1); L = 1.15*math.sin(math.pi*min(1, .22+.74*(1-(h-1.9)/9.8)))+.2; e = q+Vector((math.cos(a)*L*.5, math.sin(a)*L*.5, L*.9))
            if detail: curve_tube(bm, uv, [q, e], [.03, .008], 3, box)
            tips += [q.lerp(e, .45), e]
        cen, siz, n = Vector((0, 0, 6.6)), 1.35, 3
    elif kind == 3: # qarag'ay: tik tana, qavat-qavat shoxlar
        T, rd, _ = br(Vector((0, 0, -.05)), Vector((.01, 0, 1)), 9.2, .19, 0, 0, 9, .3, 0, .025)
        for i in range(46):
            t = i/45; h = 2.6+6.5*t; a = i*2.39996+U(-.2, .2); q = T[min(8, int(h/9.2*9))].lerp(T[min(9, int(h/9.2*9)+1)], (h/9.2*9) % 1); L = (2.3*(1-t)**.75+.35)*(.55+.45*min(1, t*5+.3))*U(.8, 1.12); e = q+Vector((math.cos(a)*L, math.sin(a)*L, L*(.12+.45*t)))
            if detail: curve_tube(bm, uv, [q, e], [.045*(1-t*.6), .01], 3, box)
            tips += [q.lerp(e, .5), q.lerp(e, .8), e]
        tips += [T[-1], T[-1]+Vector((0, 0, .3))]; cen, siz, n = Vector((0, 0, 5.4)), 1.25, 3
    else: # tut: past, yumaloq
        T, rd, _ = br(Vector((0, 0, -.05)), Vector((0, .03, 1)), 2.3, .17, 0, 0, 4, .1, 0, .07)
        for i in range(8):
            a = i*2.4+U(-.3, .3); P, r2, d = br(T[2+(i % 3)], Vector((math.cos(a), math.sin(a), U(.45, 1.5))), U(1.5, 2.1), .06, 1, 2, 3, .05, 0, .17)
            for j in range(3): b = a+U(-1.2, 1.2); tips.append(P[1+j]+Vector((math.cos(b), math.sin(b), U(0, .8))).normalized()*U(.5, .9))
            tips += [P[-1], P[-2]]
        cen, siz, n = Vector((0, 0, 3.8)), 1.3, 3
    if kind in (0, 2): # tojni to'ldirish: bir necha bo'rtmali ellipsoid
        rx, rz, cnt = (3.0, 2.55, 95) if kind == 0 else (1.95, 1.6, 70)
        for i in range(cnt):
            z = 1-2*(i+.5)/cnt; a = i*2.39996; q = math.sqrt(1-z*z); lump = .86+.14*math.sin(a*3+z*5)*math.cos(z*4+1)+U(-.06, .06); rr = lump*(U(.72, 1) if i % 3 else U(.35, .7)); tips.append(cen+Vector((math.cos(a)*q*rx*rr, math.sin(a)*q*rx*rr, z*rz*rr if z > -.55 else -.55*rz*rr)))
    nt = len(bm.faces); random.seed(7+kind); random.shuffle(tips); step = 1
    cards = []
    for t in tips:
        for j in range(n if detail else max(1, n//3)):
            o = (t-cen); o.normalize(); d = (o*U(.5, 1.1)+Vector((U(-.8, .8), U(-.8, .8), U(-.55, .75) if kind != 1 else U(.2, 1.2)))).normalized(); s = siz*U(.72, 1.12)*(1 if detail else 1.55); x = d.cross(Vector((U(-1, 1), U(-1, 1), U(-1, 1)))).normalized(); nrm = x.cross(d); b = t-d*s*.35; bend = nrm*s*.12
            q = [b-x*s*.5, b+x*s*.5, b+x*s*.5+d*s-bend, b-x*s*.5+d*s-bend]; vs = [bm.verts.new(v) for v in q]; f = bm.faces.new(vs); f.material_index = 1; e = .004
            for l, (a, c) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = ((kind % 3)*.25+e+a*(.25-2*e), (.25 if kind == 3 else 0)+e+c*(.25-2*e))
            cards.append(f)
    bm.normal_update(); bm.faces.index_update(); me = bpy.data.meshes.new('t'); 
    nor = []; col = []; hs = [v.co.z for f in cards for v in f.verts]; h0, h1 = min(hs), max(hs); rm = max((v.co-cen).length for f in cards for v in f.verts)
    for f in bm.faces:
        for l in f.loops:
            v = l.vert
            if f.material_index == 1: o = Vector(((v.co.x-cen.x), (v.co.y-cen.y), (v.co.z-cen.z)*(.35 if kind == 1 else 1)+rm*.12)).normalized(); nor.append(o); q = (v.co-cen); q.z *= .55 if kind == 1 else 1; rr = min(1, Vector((q.x, q.y, 0)).length/(1.3 if kind == 1 else rm*.8)); c = .42+.40*max(rr, (v.co.z-cen.z)/(h1-cen.z))**1.4+.18*(v.co.z-h0)/(h1-h0); col.append(min(1, c))
            else: nor.append(v.normal.copy()); col.append(.95 if v.co.z < h0+1 else .55)
    bm.to_mesh(me); bm.free(); me.shade_smooth(); me.normals_split_custom_set(nor); ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    for c, d in zip(ca.data, col): c.color_srgb = (d, d, d, 1)
    me.color_attributes.active_color = ca
    o = bpy.data.objects.new('tree', me); scn.collection.objects.link(o); return o, h1
img = bpy.data.images.new('atlas', 2048, 2048, alpha=True); img.pixels.foreach_set(A.ravel()); img.update(); img.pack()
def tmat():
    m = bpy.data.materials.new('tree'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8; b.inputs['Specular IOR Level'].default_value = 0; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    nt.links.new(t.outputs[0], x.inputs[6]); nt.links.new(c.outputs[0], x.inputs[7]); nt.links.new(x.outputs[2], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1; b.inputs['Base Color'].default_value = (0, 0, 0, 1); g = nt.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .4; nt.links.new(t.outputs[1], g.inputs[0]); nt.links.new(g.outputs[0], b.inputs['Alpha']); return m
TM = tmat(); objs = []; key.data.energy = 1.4; key.rotation_euler = (.75, .25, 0); w.node_tree.nodes['Background'].inputs[1].default_value = .95; scn.cycles.transparent_max_bounces = 32; info = []
for k in range(4):
    o, H = grow(k, True); o.name = o.data.name = f'tree{k}'; o.data.materials.append(TM); o.data.materials.append(TM); w_ = max(abs(v.co.x) for v in o.data.vertices)*2; w_ = max(w_, max(abs(v.co.y) for v in o.data.vertices)*2); S = max(H, w_)*1.03
    look((0, -40, S/2-.05), (0, 0, S/2-.05), S); im = shot(f'{TMP}/imp{k}.png', 512, 24); put(bleed(im, GREEN[k][1]), k*512, 1024); o.hide_render = True; objs.append(o); info.append(round(S, 2))
    m, _ = grow(k, False); m.name = m.data.name = f'mid{k}'; m.data.materials.append(TM); m.data.materials.append(TM); m.hide_render = True; objs.append(m)
print('IMPOSTOR', info, 'TRIS', {o.name: sum(len(p.vertices)-2 for p in o.data.polygons) for o in objs})
f2 = A.copy(); out = bpy.data.images.new('out', 2048, 1536, alpha=True); out.pixels.foreach_set(f2[:1536].ravel()); out.filepath_raw = ROOT+'/public/models/trees.png'; out.file_format = 'PNG'; out.save()
for o in objs: o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new('x'+o.name)); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]
# atlas 2048x1536 ga qirqilgani uchun v qayta hisoblanadi
for o in objs:
    for l in o.data.uv_layers[0].data: l.uv = (l.uv[0], l.uv[1]*2048/1536)
bpy.ops.export_scene.gltf(filepath=ROOT+'/public/models/trees.glb', export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_animations=False)
print('KB', os.path.getsize(ROOT+'/public/models/trees.glb')//1024, os.path.getsize(ROOT+'/public/models/trees.png')//1024)
