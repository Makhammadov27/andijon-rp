# "Asaka" sedani: Blender'da kod bilan yasaladi.
# blender -b --factory-startup -P blender/car.py -- [preview]
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
ZF, ZR, WR = 1.3, -1.25, 0.3   # g'ildirak o'qlari (oldinga musbat), radius

# ---------- yordamchilar ----------
def V(x, f, h): return Vector((x, -f, h))         # x yon, f oldinga, h balandlik
def pchip(k):
    xs = [a for a, _ in k]; ys = [b for _, b in k]; n = len(xs)
    d = [(ys[i+1]-ys[i])/(xs[i+1]-xs[i]) for i in range(n-1)]; m = [d[0]]+[0]*(n-2)+[d[-1]]
    for i in range(1, n-1):
        if d[i-1]*d[i] > 0:
            a, b = xs[i]-xs[i-1], xs[i+1]-xs[i]; w1, w2 = 2*b+a, b+2*a; m[i] = (w1+w2)/(w1/d[i-1]+w2/d[i])
    def f(x):
        if x <= xs[0]: return ys[0]
        if x >= xs[-1]: return ys[-1]
        i = max(j for j in range(n-1) if xs[j] <= x); h = xs[i+1]-xs[i]; t = (x-xs[i])/h
        return (2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*h*m[i]+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*h*m[i+1]
    return f
def ss(a, b, x): t = max(0, min(1, (x-a)/(b-a))); return t*t*(3-2*t)
def mat(name, col, metal=0, rough=.5, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if 'coat' in k: b.inputs['Coat Weight'].default_value = k['coat']; b.inputs['Coat Roughness'].default_value = .03
    if 'alpha' in k: b.inputs['Alpha'].default_value = k['alpha']; m.surface_render_method = 'BLENDED'
    if 'emit' in k: b.inputs['Emission Color'].default_value = (*k['emit'], 1); b.inputs['Emission Strength'].default_value = 0
    m.use_backface_culling = False; return m
M = dict(paint=mat('paint', (.82, .82, .79), .0, .28, coat=1), glass=mat('glass', (.012, .018, .02), 0, .03, alpha=.62), black=mat('black', (.012, .012, .013), 0, .6), rubber=mat('rubber', (.018, .018, .018), 0, .88),
         chrome=mat('chrome', (.78, .79, .8), 1, .12), alloy=mat('alloy', (.55, .57, .59), .9, .28), disc=mat('disc', (.32, .31, .3), .9, .4), cloth=mat('cloth', (.055, .055, .06), 0, .92), trim=mat('trim', (.03, .03, .032), 0, .7),
         lens=mat('lens', (.75, .8, .84), 0, .04, alpha=.22), reflector=mat('reflector', (.85, .86, .88), 1, .1), bulb=mat('head', (.9, .9, .88), 0, .3, emit=(1, .93, .8)), tail=mat('tail', (.36, .006, .008), 0, .08, emit=(1, .06, .03)), rev=mat('reverse', (.8, .8, .8), 0, .1, emit=(1, 1, 1)), amber=mat('amber', (.75, .24, .02), 0, .1), plate=mat('plate', (.9, .9, .9), 0, .5))
def obj(name, bm, m, smooth=30):
    if name not in ('body',) and bm.faces and all(len(e.link_faces) == 2 for e in bm.edges) and bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); scn.collection.objects.link(o)
    if m: me.materials.append(M[m])
    if smooth is not None:
        me.shade_smooth()
        if smooth < 180: me.set_sharp_from_angle(angle=math.radians(smooth))
    return o
def mod(o, kind, **k):
    x = o.modifiers.new(kind, kind)
    for a, b in k.items(): setattr(x, a, b)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=x.name); return o
def rbox(name, c, s, m, r=.01, seg=3, rot=None, taper=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x*s[0], -v.co.y*s[1], v.co.z*s[2]))
    if taper:
        for v in bm.verts:
            if v.co.z > 0: v.co.x *= taper[0]; v.co.y = v.co.y*taper[1]+taper[2]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(s)*.49), segments=seg, affect='EDGES', profile=.5)
    if rot: bmesh.ops.rotate(bm, verts=bm.verts, matrix=rot)
    bmesh.ops.translate(bm, verts=bm.verts, vec=V(*c)); return obj(name, bm, m, 40)
def cyl(name, c, r, d, m, axis='X', seg=32, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d)
    R = {'X': Matrix.Rotation(math.pi/2, 3, 'Y'), 'F': Matrix.Rotation(math.pi/2, 3, 'X'), 'H': Matrix.Identity(3)}[axis]
    bmesh.ops.rotate(bm, verts=bm.verts, matrix=R); bmesh.ops.translate(bm, verts=bm.verts, vec=V(*c)); return obj(name, bm, m, 40)

# ---------- kuzov yuzasi ----------
FE, RE = 2.0, -2.02                    # gumbazli uchlar shu yerdan boshlanadi
belt = pchip([(-2.3, .90), (-2.0, .955), (-1.6, .985), (-1.0, .975), (0, .945), (.95, .935), (1.5, .885), (2.0, .79), (2.3, .72)])
roof = pchip([(-1.80, 0), (-1.70, .035), (-1.36, .21), (-1.0, .375), (-.72, .435), (-.3, .47), (.05, .455), (.32, .40), (.66, .235), (1.0, .06), (1.1, .018), (1.2, 0)])
wid = pchip([(-2.3, .80), (-1.7, .835), (-1.0, .85), (0, .853), (1.0, .85), (1.7, .825), (2.3, .775)])
side = pchip([(.17, .925), (.24, .962), (.36, .985), (.55, 1.0), (.70, .998), (.735, .988), (.85, .972), (.95, .945), (1.1, .93)])
def section(f):
    T, H, W = belt(f), belt(f)+max(0, roof(f) if -1.8 < f < 1.2 else 0), wid(f); g = H-T
    P = [(0, .17), (W*.45, .17), (W*.80, .17), (W*.90, .175)]
    for t in [.0, .06, .13, .22, .31, .40, .49, .57, .64, .685, .71, .735, .77, .82, .88, .93]:
        h = .19+(T-.035-.19)*t/.93; P.append((W*side(h), h))
    e = W*side(T-.035); P += [(e-.006, T-.020), (e-.018, T-.008), (e-.034, T-.001)]
    # oyna-tom qismi: ichkariga og'gan yon devor
    b = e-.05; tw = b-.34*g-.05*ss(0, .4, g); r = min(.055, g*.42)
    Q = [(b, T+.003)]
    for t in [.12, .25, .4, .55, .7, .82]: hh = T+.003+(g-r)*t; x = b+(tw-b)*(t*.93)-.012*math.sin(math.pi*t)*-1; Q.append((x, hh))
    for a in [0, 18, 36, 54, 72, 90]:
        a = math.radians(a); Q.append((tw+(b-tw)*.07-r*1.25+r*1.25*math.cos(a), H-r+r*math.sin(a)))
    crown = .018+.012*ss(.1, .4, g); w = ss(.0, .07, g); N = len(Q) # oynasiz joyda nuqtalar tekis taqsimlanadi
    for k, (x, h) in enumerate(Q): fx = b*(1-.45*k/(N-1)); fh = T+.003+crown*(1-(fx/b)**2); P.append((fx+(x-fx)*w, fh+(h-fh)*w))
    x0 = P[-1][0]; h0 = P[-1][1]; ce = H+crown+.003*(1-w)
    for t in [.82, .62, .42, .21, 0]: P.append((x0*t, h0+(ce-h0)*(1-t*t)))
    return P
def deform(x, f, h):
    a = min(1, abs(x)/.84)
    # rejada yumaloqlik
    if f > .9: f -= .30*a**3.2*ss(.9, 2.24, f)
    if f < -1.2: f += .20*a**3.6*ss(-1.2, -2.24, f)
    # bamper bo'rtmasi va choklari
    bu = ss(.17, .27, h)*(1-ss(.515, .54, h))
    if f > 1.4: f += .055*bu*ss(1.45, 1.75, f)
    if f < -1.4: f -= .05*ss(.17, .27, h)*(1-ss(.54, .565, h))*ss(-1.45, -1.75, f)
    # arka qopqoq qirrasi
    if f < -1.95: f -= .02*ss(.86, .93, h)
    # g'ildirak arkasi qirrasi
    for c in (ZF, ZR):
        r = math.hypot(f-c, h-.3)
        if abs(x) > .6 and h > .2: x += math.copysign(.014*math.exp(-((r-.385)/.032)**2), x)
    return x, f, h
def body_surface():
    st = [RE+(FE-RE)*i/96 for i in range(97)]; rows = [(f, section(f), 1.0) for f in st]
    dome = [.16, .32, .47, .60, .71, .80, .87, .925, .965, .99]
    fr = [(FE+.235*t, section(FE+.235*t*.6), (1-t**4.2)**(1/4.2)) for t in dome]; rr = [(RE-.21*t, section(RE-.21*t*.5), (1-t**5.5)**(1/5.5)) for t in dome]
    rows = list(reversed(rr))+rows+fr; bm = bmesh.new(); G = []
    for f, P, s in rows:
        c = .47 if f > 0 else .55; full = [(x, h) for x, h in P]+[(-x, h) for x, h in reversed(P[1:-1])]; row = []
        for x, h in full:
            X, H = x*s, c+(h-c)*s; row.append(bm.verts.new(V(*deform(X, f, H))))
        G.append(row)
    n = len(G[0])
    for a, b in zip(G, G[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j+1) % n], b[(j+1) % n], b[j]))
    for row in (G[0], G[-1]): # uchlarini yopish
        m = n//2
        for j in range(m): 
            q = [row[j], row[j+1], row[(n-j-1) % n], row[(n-j) % n]]; q = list(dict.fromkeys(q))
            if len(q) > 2: bm.faces.new(q)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.0003); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    print('KUZOV hajmi', round(bm.calc_volume(), 3), 'ochiq qirra', sum(1 for e in bm.edges if len(e.link_faces) != 2)); return bm
src_bm = body_surface(); src_bm.normal_update(); SRC = src_bm.copy(); SRC.verts.ensure_lookup_table(); SRC.faces.ensure_lookup_table()
for f in SRC.faces: f.smooth = True
SRC.normal_update(); TREE = BVHTree.FromBMesh(SRC)
def surf(origin, d):
    p, n, i, _ = TREE.ray_cast(origin, d); return p, n
def surf_normal(p):
    loc, n, i, d = TREE.find_nearest(p); f = SRC.faces[i]; w = poly_3d_calc([v.co for v in f.verts], loc); r = Vector()
    for k, v in zip(w, f.verts): r += v.normal*k
    return r.normalized(), n, d
body = obj('body', src_bm, 'paint', 180)

# ---------- shakllar (2D) ----------
def rounded(p, r, n=5):
    out = []
    for i, b in enumerate(p):
        a, c = Vector(p[i-1]), Vector(p[(i+1) % len(p)]); b = Vector(b); u, w = (a-b), (c-b); q = r[i] if isinstance(r, (list, tuple)) else r; q = min(q, u.length*.45, w.length*.45); s, e = b+u.normalized()*q, b+w.normalized()*q
        for k in range(n+1): t = k/n; out.append(((1-t)**2*s+2*t*(1-t)*b+t*t*e))
    return out
def offset(p, d):
    n = len(p); A = sum(p[i].x*p[(i+1) % n].y-p[(i+1) % n].x*p[i].y for i in range(n)); s = 1 if A > 0 else -1; out = []
    for i in range(n):
        a, b, c = p[i-1], p[i], p[(i+1) % n]; e1 = (b-a); e2 = (c-b)
        if e1.length < 1e-6: e1 = e2
        if e2.length < 1e-6: e2 = e1
        n1 = Vector((e1.y, -e1.x)).normalized()*s; n2 = Vector((e2.y, -e2.x)).normalized()*s; m = (n1+n2); m = m.normalized() if m.length > 1e-6 else n1; out.append(b+m*d/max(.4, m.dot(n1)))
    return out
def prism(poly, plane, a, b, hole=None): # plane 'side': (f,h) x bo'ylab; 'front': (x,h) f bo'ylab
    bm = bmesh.new(); P = (lambda p, t: V(t, p.x, p.y)) if plane == 'side' else (lambda p, t: V(p.x, t, p.y)) if plane == 'front' else (lambda p, t: V(p.x, p.y, t))
    def ring(q): return [bm.verts.new(P(p, a)) for p in q], [bm.verts.new(P(p, b)) for p in q]
    A, B = ring(poly); n = len(poly)
    for i in range(n): bm.faces.new((A[i], A[(i+1) % n], B[(i+1) % n], B[i]))
    if hole:
        C, D = ring(hole)
        for i in range(n): j = (i+1) % n; bm.faces.new((C[j], C[i], D[i], D[j])); bm.faces.new((A[j], A[i], C[i], C[j])); bm.faces.new((B[i], B[j], D[j], D[i]))
    else: bm.faces.new(list(reversed(A))); bm.faces.new(B)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
cutters = []
def cut(bm): cutters.append(obj('cut', bm, None, None))
def patch(name, poly, plane, sign, m, off=0.0, keep=None): # yuzadan bo'lak kesib olish (qavariq shakl)
    bm = SRC.copy(); n = len(poly); A = sum(poly[i].x*poly[(i+1) % n].y-poly[(i+1) % n].x*poly[i].y for i in range(n)); s = 1 if A > 0 else -1
    P = (lambda p: V(0, p.x, p.y)) if plane == 'side' else (lambda p: V(p.x, 0, p.y)); ax = Vector((1, 0, 0)) if plane == 'side' else Vector((0, 1, 0))
    dele = [f for f in bm.faces if (f.calc_center_median().x*sign < .3 if plane == 'side' else (-f.calc_center_median().y)*sign < keep)]
    bmesh.ops.delete(bm, geom=dele, context='FACES')
    for i in range(n):
        a, b = P(poly[i]), P(poly[(i+1) % n]); e = b-a
        if e.length < 1e-6: continue
        no = e.cross(ax).normalized(); c = P(sum(poly, Vector((0, 0)))/n)
        if (c-a).dot(no) > 0: no = -no
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=a, plane_no=no, clear_outer=True)
    nor = {v: surf_normal(v.co)[0] for v in bm.verts}
    for v in bm.verts: v.co += nor[v]*off
    return obj(name, bm, m, 180)
G = .0045 # tirqish kengligi
def seam(poly, plane, a, b): cut(prism(offset(poly, G/2), plane, a, b, offset(poly, -G/2)))
XY = lambda *p: [Vector(q) for q in p]

# yon oynalar (f, h)
wf = rounded(XY((.885, .985), (.245, 1.325), (-.13, 1.352), (-.13, .985)), [.03, .05, .02, .02]); wr = rounded(XY((-.205, .985), (-.205, 1.352), (-.70, 1.335), (-.99, 1.225), (-.99, 1.0)), [.02, .02, .05, .03, .02]); wq = rounded(XY((-1.035, 1.0), (-1.035, 1.205), (-1.385, 1.045), (-1.36, 1.005)), [.02, .02, .02, .015])
doorF = rounded(XY((.93, .30), (.955, .62), (.915, .965), (.25, 1.352), (-.168, 1.378), (-.168, .245), (.86, .235)), [.03, .1, .05, .06, .015, .03, .06]); doorR = rounded(XY((-.168, .245), (-.168, 1.378), (-.72, 1.362), (-1.02, 1.25), (-1.02, .84), (-.82, .56), (-.75, .245)), [.03, .015, .06, .05, .12, .14, .05])
for s in (1, -1):
    for i, w in enumerate((wf, wr, wq)):
        cut(prism(w, 'side', s*.35, s*1.2)); patch(f'glass{i}{s}', offset(w, .006), 'side', s, 'glass', -.006)
        cut_ring = offset(w, .016)
        t = patch(f'seal{i}{s}', cut_ring, 'side', s, 'black', .0015); c = obj('c', prism(offset(w, .001), 'side', s*.35, s*1.2), None, None); mod(t, 'BOOLEAN', object=c, solver='FAST' if False else 'EXACT'); bpy.data.objects.remove(c)
    seam(doorF, 'side', s*.62, s*1.2); seam(doorR, 'side', s*.62, s*1.2)
    seam(rounded(XY((-1.50, .70), (-1.50, .82), (-1.65, .82), (-1.65, .70)), .03), 'side', .7, 1.2) if s > 0 else None
    seam([Vector(p) for p in [(1.72, .545), (1.72, .20), (1.728, .20), (1.728, .545)]], 'side', s*.55, s*1.2); seam([Vector(p) for p in [(-1.72, .57), (-1.72, .20), (-1.728, .20), (-1.728, .57)]], 'side', s*.55, s*1.2)
    for c in (ZF, ZR): o = cyl('cut', (s*.80, c, .30), .362, .42, None, 'X', 48); cutters.append(o)
# old va orqa oyna (x, h)
ws = rounded(XY((-.69, .985), (-.535, 1.352), (.535, 1.352), (.69, .985)), [.05, .06, .06, .05]); rw = rounded(XY((-.655, 1.045), (-.525, 1.352), (.525, 1.352), (.655, 1.045)), [.05, .06, .06, .05])
cut(prism(ws, 'front', .12, 1.6)); cut(prism(rw, 'front', -.80, -2.0))
for nm, w, sg, k in (('ws', ws, 1, .1), ('rw', rw, -1, .78)):
    patch('glass'+nm, offset(w, .008), 'front', sg, 'glass', -.005, k); t = patch('seal'+nm, offset(w, .015), 'front', sg, 'black', .0015, k); c = obj('c', prism(offset(w, -.004), 'front', sg*k, sg*2.1), None, None); mod(t, 'BOOLEAN', object=c, solver='EXACT'); bpy.data.objects.remove(c)
# kapot va yukxona qopqog'i (tepadan qaraganda x, f)
hood = rounded(XY((-.70, 1.10), (-.635, 1.90), (-.36, 1.99), (.36, 1.99), (.635, 1.90), (.70, 1.10)), [.03, .06, .2, .2, .06, .03]); trunk = rounded(XY((-.63, -1.735), (-.62, -2.09), (.62, -2.09), (.63, -1.735)), [.04, .02, .02, .04])
seam(hood, 'top', .72, 1.05); seam(trunk, 'top', .86, 1.15)
for w, a, b in ((rounded(XY((-.62, .60), (-.62, 1.02), (.62, 1.02), (.62, .60)), [.05, .01, .01, .05]), -1.98, -2.5),): seam(w, 'front', a, b)
# faralar, panjara, pastki havo olish
HL = rounded(XY((.345, .605), (.36, .735), (.70, .742), (.735, .70), (.725, .60)), [.02, .03, .04, .03, .04]); TL = rounded(XY((.395, .685), (.395, .865), (.74, .875), (.765, .84), (.75, .69)), [.03, .03, .04, .03, .04]); neg = lambda p: [Vector((-q.x, q.y)) for q in reversed(p)]
GR = rounded(XY((-.315, .625), (-.325, .735), (.325, .735), (.315, .625)), .025); LO = rounded(XY((-.50, .275), (-.56, .395), (.56, .395), (.50, .275)), .035); FG = lambda s: [Vector((s*.655+.05*math.cos(a*math.pi/8), .335+.036*math.sin(a*math.pi/8))) for a in range(16)]
for s in (1, -1):
    h, t = (HL, TL) if s > 0 else (neg(HL), neg(TL))
    cut(prism(h, 'front', 1.72, 2.6)); patch(f'lens{s}', offset(h, -.0025), 'front', s and 1, 'lens', -.002, 1.5)
    cut(prism(t, 'front', -1.75, -2.6)); patch(f'tail{s}', offset(t, -.0025), 'front', -1, 'tail', -.001, 1.6)
    cut(prism(FG(s), 'front', 1.7, 2.6))
cut(prism(GR, 'front', 1.8, 2.6)); cut(prism(LO, 'front', 1.8, 2.6))
bpy.ops.object.select_all(action='DESELECT')
def vol(o):
    b = bmesh.new(); b.from_mesh(o.data); v = b.calc_volume(signed=True); b.free(); return v
bad = 0
for i, c in enumerate(cutters):
    v0, cv, keep = vol(body), abs(vol(c)), body.data.copy()
    for tr in range(3):
        if tr == 1: c.scale = (1.0007, 1.0007, 1.0007); bpy.context.view_layer.update()
        mod(body, 'BOOLEAN', object=c, operation='DIFFERENCE', solver='EXACT' if tr < 2 else 'FAST'); v1 = vol(body)
        if v0-cv*1.05-.002 < v1 < v0-1e-6: break
        body.data = keep.copy()
    else: bad += 1; print('KESILMADI', i, round(v0, 3), round(v1, 3), round(cv, 3))
print('kesish', len(cutters), 'xato', bad)
for c in cutters: bpy.data.objects.remove(c)
# silliq kuzov normallari: kesilgan joylarda ham dastlabki yuzadan olinadi
me = body.data; bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.dissolve_degenerate(bm, dist=.0002, edges=bm.edges)
inner = []
for f in bm.faces: # faqat tashqi yuza qoladi
    c = f.calc_center_median(); n, fn, d = surf_normal(c)
    if d > .012 or max(surf_normal(v.co)[2] for v in f.verts) > .0025: inner.append(f)
bmesh.ops.delete(bm, geom=inner, context='FACES'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0003); bm.to_mesh(me); bm.free()
mod(body, 'SOLIDIFY', thickness=.014, offset=-1, use_even_offset=False); me = body.data
bm = bmesh.new(); bm.from_mesh(me); hid = [f for f in bm.faces if surf_normal(f.calc_center_median())[2] > .011 and f.calc_center_median().z < .95]; bmesh.ops.delete(bm, geom=hid, context='FACES'); bm.to_mesh(me); bm.free(); me.shade_smooth()
nl = []
for p in me.polygons:
    n, _, d = surf_normal(p.center); same = p.normal.dot(n) > .7 and d < .004
    for li in p.loop_indices: nl.append(surf_normal(me.vertices[me.loops[li].vertex_index].co)[0] if same else p.normal.copy())
me.normals_split_custom_set(nl)

# ---------- mayda qismlar ----------
def sp(x, f, h, d): # yuzadagi nuqta
    o = V(x, f, h); p, n = surf(o, d); return p, n
rb = lambda *a, **k: rbox(*a, **k)
for s in (1, -1):
    # fara ichi: qaytargich, lampa, burilish chirog'i
    rb('hback', (s*.54, 1.90, .672), (.37, .02, .15), 'trim', .01)
    for x, r in ((.455, .058), (.60, .054)):
        cyl('refl', (s*x, 1.965-(x-.45)*.35, .67), r*.45, .06, 'reflector', 'F', 28, r); cyl('bulb', (s*x, 1.985-(x-.45)*.35, .67), r*.62, .012, 'bulb', 'F', 24)
    cyl('amb', (s*.695, 1.845, .672), .026, .04, 'amber', 'F', 18)
    cyl('fogl', (s*.655, 2.03, .335), .034, .03, 'bulb', 'F', 22); cyl('fogr', (s*.655, 2.02, .335), .043, .03, 'black', 'F', 22)
    rb('tback', (s*.57, -2.0, .775), (.36, .05, .18), 'trim', .01); rb('rev', (s*.455, -2.165, .735), (.09, .03, .045), 'rev', .008)
    # eshik tutqichi, molding, oyna, ostona
    for f in (-.03, -.90):
        p, n = sp(s*1.2, f, .845, Vector((-s, 0, 0))); x = abs(p.x); rb('cup', (s*(x-.004), f, .843), (.012, .125, .05), 'trim', .02); rb('hnd', (s*(x+.012), f, .85), (.022, .15, .022), 'paint', .01)
    for a, b in ((.90, -.15), (-.19, -.72)):
        n = 12; bm = bmesh.new(); L = []
        for i in range(n+1):
            f = a+(b-a)*i/n; p, _ = sp(s*1.2, f, .50, Vector((-s, 0, 0))); x = abs(p.x); L.append([bm.verts.new(V(s*(x+o), f, h)) for o, h in ((-.004, .467), (.008, .474), (.012, .50), (.008, .526), (-.004, .533))])
        for u, w in zip(L, L[1:]):
            for k in range(4): bm.faces.new((u[k], u[k+1], w[k+1], w[k]))
        for e in (L[0], L[-1]): bm.faces.new(e)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj('mold', bm, 'trim', 50)
    m = rb('mir', (s*.945, .80, 1.035), (.19, .10, .125), 'paint', .045, 5, Matrix.Rotation(s*.18, 3, 'Z')); rb('mirg', (s*.948, .752, 1.036), (.155, .012, .095), 'chrome', .03, 3, Matrix.Rotation(s*.18, 3, 'Z')); rb('mirs', (s*.85, .80, .99), (.09, .05, .03), 'trim', .012)
    rb('sill', (s*.79, .02, .20), (.05, 1.72, .07), 'trim', .02)
    # g'ildirak uyasi qoplamasi
    for c in (ZF, ZR):
        bm = bmesh.new(); L = []
        for i in range(19): a = math.radians(-20+220*i/18); L.append([bm.verts.new(V(s*x, c+.368*math.cos(a), .30+.368*math.sin(a))) for x in (.835, .53)])
        for u, w in zip(L, L[1:]): bm.faces.new((u[0], u[1], w[1], w[0]))
        bm.faces.new([l[1] for l in L]); obj('liner', bm, 'black', 60)
# panjara
rb('gback', (0, 2.03, .68), (.66, .03, .13), 'black', .01)
for i in range(4): rb('slat', (0, 2.145-i*.002, .645+i*.026), (.63, .035, .009), 'chrome' if i == 3 else 'trim', .003, 2)
rb('badge', (0, 2.165, .69), (.085, .02, .05), 'chrome', .02, 4)
rb('lback', (0, 2.08, .335), (1.1, .03, .13), 'black', .01)
for i in range(3): rb('lsl', (0, 2.165, .305+i*.03), (1.02, .03, .007), 'trim', .002, 2)
p, _ = sp(0, 3, .455, Vector((0, 1, 0))); ff = -p.y; rb('phold', (0, ff+.004, .462), (.54, .014, .125), 'black', .006); p, _ = sp(0, -3, .775, Vector((0, -1, 0))); fr = -p.y
rb('prec', (0, fr-.002, .775), (.56, .012, .14), 'black', .012); rb('tbar', (0, fr-.008, .872), (.60, .022, .022), 'chrome', .008)
for nm, f, h, s in (('plateF', ff+.0135, .462, -1), ('plateR', fr-.030, .758, 1)):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); q = [bm.verts.new(V(x*s, f, h+z)) for x, z in ((.26, -.056), (-.26, -.056), (-.26, .056), (.26, .056))]; F = bm.faces.new(q)
    for l, t in zip(F.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = t
    obj(nm, bm, 'plate', None)
cyl('exh', (.52, -2.17, .225), .028, .16, 'chrome', 'F', 20); cyl('exh2', (.52, -2.245, .225), .022, .012, 'black', 'F', 20)
rb('under', (0, 0, .185), (1.40, 3.7, .05), 'black', .02); rb('eng', (0, 1.35, .45), (1.02, .9, .5), 'black', .02); rb('boot', (0, -1.72, .55), (1.02, .62, .6), 'black', .02)
for x, a in ((-.30, .20), (.26, .20)): # tozalagichlar
    p0, _ = sp(x, 3, .985, Vector((0, 1, 0))); o = rb('wip', (x+.20, -p0.y-.035, .999), (.52, .014, .012), 'black', .004, 2); o.rotation_euler = (0, -.05, 0) if False else (0, 0, 0)
# salon
rb('floor', (0, -.2, .30), (1.36, 2.3, .06), 'cloth', .02); rb('dash', (0, .80, .83), (1.38, .42, .22), 'trim', .07, 5); rb('shelf', (0, -1.38, .955), (1.22, .42, .03), 'cloth', .01); rb('cons', (0, .2, .50), (.22, .9, .22), 'trim', .04)
def seat(x, f, w):
    rb('seat', (x, f, .52), (w, .50, .17), 'cloth', .06, 4); rb('sback', (x, f-.30, .82), (w*.96, .14, .60), 'cloth', .06, 4, Matrix.Rotation(-.2, 3, 'X')); return
for s in (1, -1): seat(s*.36, .10, .49); rb('hr', (s*.36, -.30, 1.19), (.25, .09, .16), 'cloth', .04, 4)
seat(0, -.80, 1.24)
for s in (1, -1): rb('hr', (s*.36, -1.19, 1.13), (.24, .08, .12), 'cloth', .035, 4)
bm = bmesh.new(); R, r = .175, .015; N, K = 32, 8; ring = [[bm.verts.new(Vector(((R+r*math.cos(b*6.2832/K))*math.cos(a*6.2832/N), r*math.sin(b*6.2832/K), (R+r*math.cos(b*6.2832/K))*math.sin(a*6.2832/N)))) for b in range(K)] for a in range(N)]
for a in range(N):
    for b in range(K): bm.faces.new((ring[a][b], ring[a][(b+1) % K], ring[(a+1) % N][(b+1) % K], ring[(a+1) % N][b]))
bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(.42, 3, 'X')); bmesh.ops.translate(bm, verts=bm.verts, vec=V(.36, .50, .93)); obj('stw', bm, 'trim', 180); rb('sth', (.36, .515, .925), (.30, .03, .06), 'trim', .012, 3, Matrix.Rotation(.42, 3, 'X')); rb('imir', (0, .33, 1.285), (.22, .03, .06), 'trim', .012)

# ---------- g'ildirak ----------
parts0 = set(bpy.data.objects)
def lathe(name, prof, m, seg=48, smooth=35):
    bm = bmesh.new(); L = [[bm.verts.new(Vector((x, r*math.cos(a*2*math.pi/seg), r*math.sin(a*2*math.pi/seg)))) for r, x in prof] for a in range(seg)]
    for a in range(seg):
        for k in range(len(prof)-1): bm.faces.new((L[a][k], L[(a+1) % seg][k], L[(a+1) % seg][k+1], L[a][k+1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(name, bm, m, smooth)
tw = .092
tp = [(.190, -tw*.82), (.205, -tw*.95), (.235, -tw*1.06), (.262, -tw*1.05), (.284, -tw*.95), (.296, -tw*.80)]
for g in (-.52, 0, .52): tp += [(.300, tw*(g-.14)), (.2925, tw*(g-.12)), (.2925, tw*(g+.12)), (.300, tw*(g+.14))]
tp += [(.296, tw*.80), (.284, tw*.95), (.262, tw*1.05), (.235, tw*1.06), (.205, tw*.95), (.190, tw*.82)]
lathe('tire', tp, 'rubber', 56, 40)
lathe('barrel', [(.190, tw*.80), (.197, tw*.90), (.193, tw*.94), (.180, tw*.86), (.172, tw*.5), (.168, -tw*.8), (.190, -tw*.82)], 'alloy', 56)
lathe('hub', [(0, tw*.70), (.024, tw*.70), (.030, tw*.62), (.058, tw*.56), (.064, tw*.30), (.02, tw*.25)], 'alloy', 40); lathe('cap', [(0, tw*.76), (.020, tw*.755), (.024, tw*.70)], 'chrome', 28)
for i in range(5):
    a = i*2*math.pi/5
    for d in (-.17, .17): # qo'shaloq kegaylar
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            u = v.co.z+.5; w = .026-.006*u; x = tw*(.50+.26*u-.10*u*u) if v.co.x > 0 else tw*(.18+.25*u); v.co = Vector((x, v.co.y*w*1.15, .045+u*.138))
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.0045, segments=2, affect='EDGES'); bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(a+d*.95, 3, 'X')); obj('spoke', bm, 'alloy', 40)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.0085, radius2=.0085, depth=.012); bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi/2, 3, 'Y')); bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((tw*.60, .042*math.cos(a+.6), .042*math.sin(a+.6)))); obj('bolt', bm, 'chrome', 30)
lathe('bdisc', [(.03, .012), (.128, .012), (.130, .006), (.130, -.006), (.03, -.006)], 'disc', 40)
wheel = [o for o in bpy.data.objects if o not in parts0]
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o
W = join(wheel, 'wheel')
B = join([o for o in bpy.data.objects if o != W], 'carbody')
print('TRIS', {o.name: sum(len(p.vertices)-2 for p in o.data.polygons) for o in (B, W)}, 'SIZE', [round(v, 3) for v in B.dimensions])

# ---------- AO uchlarga pishiriladi ----------
scn.render.engine = 'CYCLES'; scn.cycles.device = 'CPU'; scn.world = bpy.data.worlds.new('w'); scn.world.light_settings.distance = .6
demo = []
for x, f, s in ((.735, ZF, 1), (-.735, ZF, -1), (.735, ZR, 1), (-.735, ZR, -1)):
    o = bpy.data.objects.new('w', W.data); o.location = V(x, f, WR); o.scale = (s, 1, 1) if s > 0 else (-1, 1, 1); scn.collection.objects.link(o); demo.append(o)
W.location = (0, 0, -50)
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=6); gnd = obj('gnd', bm, None, None)
tr = [M[k] for k in ('glass', 'lens')]
ca = B.data.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER'); B.data.color_attributes.active_color = ca
bpy.ops.object.select_all(action='DESELECT'); B.select_set(True); bpy.context.view_layer.objects.active = B; scn.cycles.samples = 48; scn.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
cw = W.data.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER')
for c in cw.data: c.color = (1, 1, 1, 1)
W.location = (0, 0, 0)
bpy.ops.object.select_all(action='DESELECT'); B.select_set(True); W.select_set(True)
# ---------- yengil model (to'xtab turgan mashinalar) ----------
def lod():
    me = bpy.data.meshes.new('l'); SRC.to_mesh(me); o = bpy.data.objects.new('l', me); scn.collection.objects.link(o)
    for s in (1, -1):
        for c in (ZF, ZR): k = cyl('k', (s*.80, c, .30), .365, .46, None, 'X', 14); mod(o, 'BOOLEAN', object=k, solver='EXACT'); bpy.data.objects.remove(k)
    mod(o, 'DECIMATE', ratio=1150/max(1, sum(len(p.vertices)-2 for p in o.data.polygons))); P, Rr = [], []; me = o.data; me.calc_loop_triangles()
    for t in me.loop_triangles:
        q = [me.vertices[i].co for i in t.vertices]; c = sum(q, Vector())/3; n, fn, d = surf_normal(c); dark = d > .03 and abs(c.x) < .84 and min(math.hypot(-c.y-z, c.z-.3) for z in (ZF, ZR)) < .40; h = c.z
        for v in q: (Rr if dark else P).append((v.copy(), Vector((0, 0, 1)) if dark else surf_normal(v)[0], (.01, .01, .01) if dark else (min(1, .45+.6*ss(.1, .75, v.z)),)*3))
    bpy.data.objects.remove(o)
    def add(ob, col):
        mod(ob, 'DECIMATE', ratio=.22); m = ob.data; m.calc_loop_triangles()
        for t in m.loop_triangles:
            for i in t.vertices: v = m.vertices[i].co; Rr.append((v.copy(), surf_normal(v)[0], col))
        bpy.data.objects.remove(ob)
    for s in (1, -1):
        for w in (wf, wr, wq): add(patch('x', offset(w, .012), 'side', s, 'glass', .006), (.018, .024, .028))
        h, t = (HL, TL) if s > 0 else (neg(HL), neg(TL)); add(patch('x', h, 'front', 1, 'glass', .006, 1.5), (.50, .53, .55)); add(patch('x', t, 'front', -1, 'glass', .006, 1.6), (.30, .008, .01))
        for c in (ZF, ZR):
            for r, x, col in ((.30, .835, (.02, .02, .02)), (.185, .842, (.36, .37, .38)), (.05, .848, (.08, .08, .08))):
                N = 14 if r > .1 else 6
                for i in range(N):
                    a, b = i*2*math.pi/N, (i+1)*2*math.pi/N
                    for u in ((0, 0), (math.cos(a)*r, math.sin(a)*r), (math.cos(b)*r, math.sin(b)*r)): Rr.append((V(s*x, c+u[0], .3+u[1]), Vector((s, 0, 0)), col))
                    if r == .30:
                        A, D = (c+math.cos(a)*r, .3+math.sin(a)*r), (c+math.cos(b)*r, .3+math.sin(b)*r)
                        for X, Q in ((.835, A), (.62, A), (.62, D), (.835, A), (.62, D), (.835, D)): Rr.append((V(s*X, *Q), V(0, Q[0]-c, Q[1]-.3).normalized(), col))
    for w, sg, k in ((ws, 1, .1), (rw, -1, .78)): add(patch('x', offset(w, .012), 'front', sg, 'glass', .006, k), (.018, .024, .028))
    for g, sg in ((GR, 1), (LO, 1)): add(patch('x', g, 'front', sg, 'glass', .016, 1.5), (.012, .012, .013))
    for T in (P, Rr): # uchburchak yo'nalishi normalga mos bo'lsin
        for i in range(0, len(T), 3):
            a, b, c = T[i], T[i+1], T[i+2]
            if (b[0]-a[0]).cross(c[0]-a[0]).dot(a[1]+b[1]+c[1]) < 0: T[i+1], T[i+2] = c, b
    out = []
    for nm, T in (('lodpaint', P), ('lodrest', Rr)):
        m = bpy.data.meshes.new(nm); m.from_pydata([t[0] for t in T], [], [(i, i+1, i+2) for i in range(0, len(T), 3)]); m.shade_smooth(); m.normals_split_custom_set([t[1] for t in T]); c = m.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER')
        for i, t in enumerate(T): c.data[i].color = (*t[2], 1)
        m.color_attributes.active_color = c; ob = bpy.data.objects.new(nm, m); scn.collection.objects.link(ob); m.materials.append(M['paint' if nm == 'lodpaint' else 'black']); out.append(ob)
    print('LOD', len(P)//3, len(Rr)//3); return out
L = lod(); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in (B, W, *L)]
bpy.ops.export_scene.gltf(filepath=ROOT+'/public/models/asaka.glb', export_format='GLB', use_selection=True, export_apply=True, export_vertex_color='ACTIVE', export_yup=True, export_animations=False)
for o in L: o.hide_render = True
print('GLB KB', os.path.getsize(ROOT+'/public/models/asaka.glb')//1024)

if 'preview' in sys.argv:
    out = sys.argv[-1]; W.hide_render = True
    gm = mat('g', (.18, .18, .18), 0, .7); gnd.data.materials.append(gm)
    w = scn.world; w.use_nodes = True; nt = w.node_tree; sk = nt.nodes.new('ShaderNodeTexSky'); sk.sun_elevation = .75; sk.sun_rotation = 2.3; sk.sun_intensity = .5; nt.links.new(sk.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = .13
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scn.collection.objects.link(cam); scn.camera = cam; cam.data.lens = 58
    scn.cycles.samples = 40; scn.cycles.use_denoising = True; scn.render.resolution_x = 900; scn.render.resolution_y = 520; scn.view_settings.view_transform = 'AgX'
    for n, p, t in (('f', (3.7, 6.4, 1.5), (.1, .3, .6)), ('r', (-4.0, -6.3, 1.7), (0, -.3, .6)), ('s', (7.2, 0, 1.1), (0, 0, .65))):
        cam.location = V(*p); cam.rotation_euler = (V(*t)-V(*p)).to_track_quat('-Z', 'Y').to_euler(); scn.render.filepath = f'{out}/car_{n}.png'; bpy.ops.render.render(write_still=True)
