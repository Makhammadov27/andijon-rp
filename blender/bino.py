# Andijondagi taniqli binolar: OSM konturi + suratlardan olingan ko'rinish. Har biri alohida GLB (LOD0/1/2).
# Ishga tushirish: blender -b --factory-startup -P blender/bino.py -- [id1 id2 ...]
import bpy, os, sys, json, math, random
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'blender'))
import kit; from kit import *
from mathutils import Vector
OUT = os.path.join(ROOT, 'public', 'models', 'b'); os.makedirs(OUT, exist_ok=True)
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
WH, BEJ, CREAM = 0xf1ede2, 0xe3d3b0, 0xf0e4c8
lv = lambda: kit.LV
def P(b): return [tuple(p) for p in b['poly']]
def Fr(b, i=None): return edges(P(b))[b['front'] if i is None else i]
def post(f, s, o, r, h=9): x, z = f.xz(s, o); kit.COL.append(['c', x, z, r, h])
def wallc(f, s0, o0, s1, o1, h, y0=-1): kit.COL.append(['w', *f.xz(s0, o0), *f.xz(s1, o1), y0, h])
def boxc(f, s0, s1, o0, o1, h): [wallc(f, *q, h) for q in ((s0, o0, s1, o0), (s1, o0, s1, o1), (s1, o1, s0, o1), (s0, o1, s0, o0))]
def flag(x, z, h=7): cyl(x, z, .06, 0, h, 6, 'metall', 0xd8dadc); f = F(x, z, (0, 1)); [rect(f, .06, 1.7, h-1.2+a, h-1.2+b, 0, 'yozuv', c) for a, b, c in ((0, .36, 0x1f9a4b), (.36, .4, 0xd8232a), (.4, .76, 0xffffff), (.76, .8, 0xd8232a), (.8, 1.15, 0x1a9ad6))] + [face('yozuv', 0x9fc9dc, f.p(1.7, h-1.2, -.01), f.p(.06, h-1.2, -.01), f.p(.06, h-.05, -.01), f.p(1.7, h-.05, -.01))]
def lampost(x, z, h=3.4, col=0x2a2d30): cyl(x, z, .07, 0, h, 6, 'metall', col); ico(x, h+.22, z, .24, 'yozuv', 0xf6f2e4, 8)

def vokzal(b):
    f = Fr(b); L, D = f.L, 23.5; c = L/2; W, SA, BL, HB = 0xe6d8b8, 0xf0e6cc, 0x1f5f9c, 0x2a5e86; g0, g1 = c-27, c+27; Ho = 12.6; Hw = 9.4; pw = 9.5
    # ikki yon galereya: bir qavatli arkadalar
    S = st(wall=W, trim=SA, corn=SA, seed=3, eq=2, fr=0x35566e, rc=0x6f6a62)
    for s0, s1 in ((0, g0), (g1, L)):
        n = 11; w = (s1-s0)/n; H = 5.2
        for i in range(n): arch(f, s0+i*w, s0+(i+1)*w, 0, H, s0+i*w+.5, s0+(i+1)*w-.5, 0, 2.9, 'tosh', W, 0, .5, rise=1.55, trim=SA)
        h = f.sub(0, -3); 
        for i in range(n): a = s0+i*w; holes(h, a, a+w, 0, H-.3, [(a+.8, a+w-.8, .1 if i % 3 == 1 else .9, 3.6)], 'tosh', k(W, .97)); (door if i % 3 == 1 else pane)(h, a+.8, a+w-.8, .1 if i % 3 == 1 else .9, 3.6, 0x35566e)
        face('tosh', 0xf3ecd9, h.p(s1, H-.3, 0), h.p(s0, H-.3, 0), h.p(s0, H-.3, 3), h.p(s1, H-.3, 3)); face('granit', 0xa9a298, h.p(s0, .05, 3), h.p(s1, .05, 3), h.p(s1, .05, 0), h.p(s0, .05, 0)); cornice(f, s0, s1, H-.1, .55, .45, 'tosh', SA)
        q = rp(f, s0, s1, -D, 0); E = edges(q); roof(q, H+.45, .15, SA, 0x6d6861, eq=0, seed=int(s0)+4)
        for i in (1, 2, 3): facade(E[i], E[i].L, 0, H+.45, 1, S)
    # markaziy zal: qanotlar
    for s0, s1, sd in ((g0, c-pw, -1), (c+pw, g1, 1)):
        w = (s1-s0)/3
        for i in range(3): arch(f, s0+i*w, s0+(i+1)*w, 0, Ho-1.2, s0+i*w+.85, s0+(i+1)*w-.85, .5, 7.2, 'tosh', W, .6, .45, 0x2f6da3, 0x23506f, 3, trim=SA)
        for i in range(4): s = s0+i*w; s = min(max(s, s0+.3), s1-.3); box(f, s-.35, s+.35, 0, Ho-1.2, .6, .85, 'tosh', SA); box(f, s-.5, s+.5, 0, .9, .6, 1, 'granit', 0x8f887c)
        cornice(f.sub(0, .6), s0, s1, Ho-1.2, .8, .7, 'tosh', SA); box(f, s0, s1, Ho-.4, Ho+1.5, -1, .6, 'tosh', W, True); cornice(f.sub(0, .6), s0, s1, Ho+1.4, .25, .25, 'tosh', 0x5b5148, 1)
        text(f, (s0+s1)/2, Ho-.05, 1.15, 'ANDIJON', 0x1457b0, .66, .16, lod=2)
    # markaziy ravoq (portal)
    H = 17.2; o = 2.2; arch(f, c-pw, c+pw, 0, H, c-6.2, c+6.2, 0, 7.6, 'tosh', SA, o, 1.6, 0x2f6da3, 0x2a6389, 6, rise=5.6, trim=0xd9c8a0)
    for s, d in ((c-pw, -1), (c+pw, 1)): q = f.side(s, 0, d); rect(q, -o if d > 0 else -4, 4 if d > 0 else o, 0, H, 0, 'tosh', k(SA, .92))
    if lv() < 2:
        g = f.sub(0, o-1.55)
        for y in (3.4, 6.4): box(g, c-6.2, c+6.2, y, y+.22, 0, .12, 'metall', 0xe9edf0)
        for i in range(1, 9): s = c-6.2+12.4*i/9; rect(g, s-.05, s+.05, 0, 7.6, .1, 'metall', 0xe9edf0)
        for i in range(3): door(g, c-4.4+i*3.1, c-1.8+i*3.1, 0, 3, 0xe9edf0, .2, .12)
        for s in (c-8.4, c+7.0): box(f, s, s+1.4, 0, H-2.4, o, o+.25, 'tosh', 0xeadfc2); [box(f, s-.15, s+1.55, y, y+.35, o, o+.4, 'tosh', SA) for y in (1.1, H-2.6)]
    text(f, c, 13.55, 1.75, 'VOKZAL', 0x1457b0, o+.05, .22, lod=2); cornice(f.sub(0, o), c-pw, c+pw, H-.4, .9, .7, 'tosh', SA); cornice(f.sub(0, o), c-pw, c+pw, H+.45, .3, .3, 'tosh', 0x5b5148, 1)
    roof(rp(f, c-pw, c+pw, -8, o), H+.1, .6, SA, 0x6d6861, eq=0)
    q = rp(f, g0, g1, -D, 0); E = edges(q); S2 = st(wall=W, trim=SA, corn=SA, g=5, bay=6, w=3.2, wh=6, sill=.8, top='arch', seed=5, fr=0x2f6da3); slab(inset(q, .2), Ho-.2, 'tom', 0x6d6861)
    for i in (1, 2, 3): facade(E[i], E[i].L, 0, Ho+1.2, 1, S2)
    if lv() < 2:
        for i, s in enumerate((c-22, c-12, c+12, c+22)): x, z = f.xz(s, -12); lathe(x, z, [(1.4, Ho), (1.4, Ho+.6), (0, Ho+1.2)], 12, 'metall', 0xb9c4cc)
    box(f, c-9, c+9, 0, .16, .3, 5.2, 'granit', 0xa49a8c); box(f, c-9, c+9, 0, .08, 5.2, 5.7, 'granit', 0x8f8678); disc(f, c, 15.9, o+.05, .55, 0xf4f4ee, n=20, d=.12) if lv() < 1 else 0
    for s in (-60, -34, 34, 60): x, z = f.xz(c+s, 8); lampost(x, z, 3.6); kit.COL.append(['c', x, z, .1, 4])
    [flag(*f.xz(c+s, 11)) for s in (-6, 6)]; [post(f, c+s, 11, .08) for s in (-6, 6)]
    boxc(f, g0, g1, -D, 0, 14); boxc(f, c-pw, c+pw, 0, o, H); kit.DECK.append([*f.xz(c-9, 2.75), *f.xz(c+9, 2.75), .16, .16, 5])

def horse(ox, y, oz, dx, dz, s): # otliq haykal: skelet + skin modifikatori
    n = math.hypot(dx, dz); dx, dz = dx/n, dz/n; W = lambda a, h, r: Vector((ox+dx*a*s-dz*r*s, -(oz+dz*a*s+dx*r*s), y+h*s))
    def skin(pts, links, lv_, name):
        me = bpy.data.meshes.new(name); me.from_pydata([W(*p[:3]) for p in pts], links, []); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SKIN'); m.use_smooth_shade = True
        for v, p in zip(me.skin_vertices[0].data, pts): v.radius = (p[3]*s*(1.32 if p[3] > .13 else 1.15), (p[4] if len(p) > 4 else p[3])*s*(1.32 if p[3] > .13 else 1.15))
        me.skin_vertices[0].data[0].use_root = True; q = o.modifiers.new('u', 'SUBSURF'); q.levels = 2 if kit.LV == 0 else 1
        if kit.LV == 2: o.modifiers.remove(q)
        bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); t = e.to_mesh(); V = [(v.co.x, v.co.z, -v.co.y) for v in t.vertices]
        for p in t.polygons: face('bronza', 0x6b4c2a, *[V[i] for i in p.vertices])
        e.to_mesh_clear(); bpy.data.objects.remove(o)
    # tana, bo'yin, bosh, oyoqlar, dum
    H = [(0, 1.42, 0, .34, .38), (.55, 1.46, 0, .33, .37), (-.55, 1.45, 0, .33, .36), (-.95, 1.45, 0, .27, .3), (.95, 1.6, 0, .25, .3), (1.2, 2.06, 0, .135, .25), (1.36, 2.46, 0, .11, .18), (1.62, 2.46, 0, .115, .15), (2.08, 2.1, 0, .085, .1), (1.38, 2.74, .07, .028), (1.38, 2.74, -.07, .028),
         (.86, 1.15, .2, .15), (.98, .74, .2, .085), (.92, .36, .2, .06), (.98, .05, .2, .08), (.95, 1.18, -.2, .15), (1.42, 1.02, -.2, .085), (1.38, .62, -.2, .058), (1.5, .5, -.2, .07),
         (-.95, 1.1, .2, .18), (-1.12, .72, .2, .09), (-1.02, .34, .2, .06), (-.95, .05, .2, .08), (-1.0, 1.1, -.2, .18), (-1.3, .74, -.2, .09), (-1.28, .36, -.2, .06), (-1.2, .05, -.2, .08), (-1.28, 1.5, 0, .1), (-1.6, 1.2, 0, .12), (-1.72, .7, 0, .08)]
    skin(H, [(0, 1), (0, 2), (2, 3), (1, 4), (4, 5), (5, 6), (6, 7), (7, 8), (6, 9), (6, 10), (4, 11), (11, 12), (12, 13), (13, 14), (4, 15), (15, 16), (16, 17), (17, 18), (3, 19), (19, 20), (20, 21), (21, 22), (3, 23), (23, 24), (24, 25), (25, 26), (3, 27), (27, 28), (28, 29)], 2, 'ot')
    R = [(0, 1.9, 0, .27, .24), (.04, 2.22, 0, .25, .2), (.06, 2.54, 0, .3, .2), (.07, 2.72, 0, .09), (.09, 2.92, 0, .13, .15), (.08, 3.1, 0, .17, .17), (.08, 3.24, 0, .1), (.1, 2.5, .3, .1), (.42, 2.24, .34, .07), (.78, 2.2, .2, .06), (.1, 2.5, -.3, .1), (.3, 2.2, -.4, .07), (.66, 2.1, -.24, .06), (.2, 1.72, .36, .14), (.42, 1.3, .44, .1), (.3, .92, .44, .08), (.48, .84, .44, .07), (.2, 1.72, -.36, .14), (.42, 1.3, -.44, .1), (.3, .92, -.44, .08), (.48, .84, -.44, .07)]
    skin(R, [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (2, 7), (7, 8), (8, 9), (2, 10), (10, 11), (11, 12), (0, 13), (13, 14), (14, 15), (15, 16), (0, 17), (17, 18), (18, 19), (19, 20)], 2, 'chavandoz')
    # hilpiragan choponi
    n = [7, 4, 2][kit.LV]; g = lambda i, j: (lambda u, v: W(-.12-u*1.55+.12*math.sin(v*5), 2.62-u*.75-abs(v)*.5*(1-u)+.22*math.sin(u*4+v*3), v*(.34+u*.75)))(i/n, j/n*2-1)
    for i in range(n):
        for j in range(n):
            q = [g(i, j), g(i+1, j), g(i+1, j+1), g(i, j+1)]; q = [(v.x, v.z, -v.y) for v in q]; face('bronza', 0x5e4224, *q); face('bronza', 0x5e4224, *q[::-1])

def bobur(b):
    f = F(0, 0, tuple(b['dir'])); G, G2 = 0x6e4a3a, 0x4d3329
    for i, (r, h) in enumerate(((5.4, .22), (4.4, .44), (3.4, .66))): box(f, -r, r, h-.22, h, -r, r, 'granit', k(G, 1.1+.12*i), True)
    box(f, -1.65, 1.65, .66, 1.3, -2.5, 2.5, 'granit', G2, True); box(f, -1.35, 1.35, 1.3, 4.7, -2.15, 2.15, 'granit', G, True); box(f, -1.6, 1.6, 4.7, 5.1, -2.4, 2.4, 'granit', G2, True); 
    text(f, 0, 3.3, .3, 'ZAHIRIDDIN', 0xd9b765, 2.16, .04, 2.3); text(f, 0, 2.8, .3, 'MUHAMMAD', 0xd9b765, 2.16, .04, 2.3); text(f, 0, 2.2, .42, 'BOBUR', 0xd9b765, 2.16, .04, 2.2); text(f, 0, 1.65, .26, '1483 - 1530', 0xd9b765, 2.16, .04, 2.2)
    horse(0, 5.06, 0, f.n[0], f.n[1], 1.62)
    [kit.DECK.append([*f.xz(-r, 0), *f.xz(r, 0), h, h, 2*r]) for r, h in ((5.4, .22), (4.4, .44), (3.4, .66))]
    # past tosh devorcha va fonarlar
    r = 9.2
    for a, c in ((-r, -3), (3, r)): box(f, a, c, 0, .55, r-.4, r, 'tosh', 0xb9ab93, True); boxc(f, a, c, r-.4, r, .55)
    for d in (-1, 1): q = f.side(0, 0, d); box(q, -r, r, 0, .55, r-.4, r, 'tosh', 0xb9ab93, True); boxc(q, -r, r, r-.4, r, .55); flowers(q, -7, 7, r-1.3, 0xc23a4a)
    for s in (-r+.4, r-.4, -3.2, 3.2): x, z = f.xz(s, r-.2); lampost(x, z, 3.2)
    boxc(f, -2.6, 2.6, -2.6, 2.6, 9)

def bozor(b):
    S = st(wall=0xe8d9b6, trim=0xf4ead0, corn=0xf4ead0, ground='shop', gcol=0xdccaa2, g=4.4, bay=4.2, w=2, wh=2.2, pil=0xf4ead0, fr=0x3b3a38, seed=11, eq=9, rc=0xa8523c); H = 9.2; mass(P(b), 0, H, 2, S, front=-1)
    q = inset(P(b), 1.2); E = edges(q)
    for i, e in enumerate(E): # qizil tom nishabi
        a, c = q[i], q[(i+1) % len(q)]; r = inset(P(b), 5)
        if lv() < 2: face('tom', 0xa2452f, (c[0], H+.75, c[1]), (a[0], H+.75, a[1]), (r[i][0], H+2.2, r[i][1]), (r[(i+1) % len(r)][0], H+2.2, r[(i+1) % len(r)][1]))
    if lv() < 2: slab(inset(P(b), 5), H+2.2, 'tom', 0xa2452f)
    for i in (0, 1):
        f = Fr(b, i); c = f.L/2; box(f, c-11, c+11, 0, H+2.6, 0, .9, 'tosh', 0xefe2c0); arch(f, c-3.4, c+3.4, 0, H-1, c-2.4, c+2.4, 0, 3.6, 'tosh', 0xf4ead0, 1.0, .1, 0x3b3a38, nx=4, trim=0xd3b97e); cornice(f.sub(0, .9), c-11, c+11, H+2.2, .6, .5, 'tosh', 0xf4ead0); text(f, c, H+.55, 1.2, 'YANGI BOZOR SAVDO MAJMUASI', 0x0f8a3c, .95, .16, 20.6)
        for s in (c-9.6, c-5, c+5, c+9.6): column(*f.xz(s, 1.3), .42, 0, H-.6, 'tosh', 0xf6eed8)
        sign(f, f.L*.16, 5, 9, 1.5, 'ANDIJONIM', 0x1c6e3a); sign(f, f.L*.84, 5.2, 7, 2, 'BYD', 0xc8102e); boxc(f, c-11, c+11, 0, 1.7, 9)
    f = Fr(b, 5); sign(f, f.L/2, 5.4, 14, 1.4, 'DEHQON BOZORI', 0x1c6e3a)

def moida(b):
    S = st(wall=0xe4d4b2, trim=0xf2e7cc, corn=0xf2e7cc, ground='shop', bay=4.6, w=3.4, wh=2.6, sill=.5, g=4, fr=0x20242a, nx=3, seed=4); H = 8.6; mass(P(b), 0, H, 2, S, front=b['front']); f = Fr(b); c = f.L/2; box(f, c-8, c+8, H-.2, H+2.2, -.5, .5, 'tosh', 0xefe3c4, True); text(f, c, H+.4, 1.3, "MO'DA", 0x2a2018, .55, .14); 
    if lv() < 2: [face('metall', 0xd6ac3c, f.p(c+a, H+2.3, .3), f.p(c+a+.7, H+2.3, .3), f.p(c+a+.35, H+3.2, .3)) for a in (-1.05, -.35, .35)]

def mumtoz(b):
    S = st(wall=0x8a5b42, mat='gisht', trim=0x5d3a2a, ground='shop', gcol=0x3b3431, g=4.4, bay=3.6, w=2.3, wh=2.1, fr=0x1e1f22, corn=0x2b2a2c, ch=.7, seed=7, band=0x4a2f24, eq=6); H = 18.6; mass(P(b), 0, H, 5, S, b['free'], b['front'])
    for i in (2, 3, 4): f = Fr(b, i); box(f, 0, f.L, H-3.2, H+.9, 0, .35, 'metall', 0x2a2b2f); text(f, f.L/2, H-2.1, 1.9, ['PREMIER', 'MUMTOZ', 'PREMIER'][i-2], 0xf5e9d0, .4, .16, f.L*.86)
    f = Fr(b, 3); sign(f, f.L*.5, 4.1, 11, 1.2, 'UNIVERSAM', 0xb3261e)

def akmal(b):
    S = st(wall=0xf3f3ef, trim=None, corn=0xffffff, ground='shop', gcol=0xf3f3ef, g=4, bay=3.1, w=2.1, wh=1.8, fr=0xe6e8ea, seed=9, eq=4); H = 14; p = P(b); mass(p, 0, H, 4, S, b['free'], b['front'])
    for i, f in enumerate(edges(p)):
        if b['free'][i] < 0: continue
        for y, c in ((3.75, 0x1b57a8), (4.05, 0xd2232a), (H-1.1, 0x1b57a8), (H-.8, 0xd2232a)): box(f, -.05, f.L+.05, y, y+.28, 0, .14, 'metall', c)
    for i in (6, 5): f = Fr(b, i); text(f, f.L/2, H-2.4, 1, 'AKMAL FARM', 0x1b57a8, .1, .14, f.L*.9); 
    f = Fr(b, 6); sign(f, f.L/2, 2.95, 9, .75, 'DORIXONA 24/7', 0x12864a); x, z = f.xz(1, 1.2); q = f.sub(f.L-1.2, .9); box(q, -.2, .2, 5.4, 6.6, -.5, .7, 'metall', 0x12a04a, True)

def giotto(b, nm='GIOTTO', gl=0x2a3a42):
    p = P(b); H = 7.6; S = st(wall=0xf0eee8, mat='metall', top='glass', bay=3.1, g=3.9, fr=0xe9e9e4, nx=2, seed=2, glass=gl, bh=.25, base=0x55524c, eq=6, corn=0xf4f3ee, ch=.6, co=.5); mass(p, 0, H, 2, S, front=b['front'])
    for i, f in enumerate(edges(p)):
        for j in range(1, 5): s = f.L*j/5; box(f, s-.14, s+.14, 0, H-.6, 0, .35, 'metall', 0xf4f3ee)
        if lv() < 2: # tom chetidan osilgan glitsiniya
            random.seed(i+3)
            for j in range(int(f.L/.8)):
                s = j*.8+random.random()*.5
                if i == b['front'] and abs(s-f.L/2) < 5.6: continue
                h = random.uniform(.5, 1.7); x, z = f.xz(s, .35); lathe(x, z, [(0, H-h), (.28, H-h*.6), (.5, H-.1), (.4, H+.3), (0, H+.5)], 6, 'yashil', random.choice([0x4e7c3a, 0x5f8f46, 0x7d5fa8, 0x3f6b30]))
    f = Fr(b); box(f, 0, f.L, 3.55, 4.45, 0, .55, 'metall', 0x1f58a0); text(f, f.L*.5, 3.72, .58, nm, 0xffffff, .55, .08); sign(f, f.L*.5, H-.1, 8, 1.6, nm, 0x1f58a0, d=.3); awning(f, 2, f.L-2, 3.5, 3.4, .5, 0xf4f1e8, 0xf4f1e8)
    for s in (2.2, f.L/2-3, f.L/2+3, f.L-2.2): x, z = f.xz(s, 3.3); cyl(x, z, .06, 0, 3, 6, 'metall', 0xe9e9e4); post(f, s, 3.3, .1)
    if lv() == 0:
        for i in range(5):
            s = 4+i*(f.L-8)/4; x, z = f.xz(s, 1.9)
            if abs(s-f.L/2) > 2: cyl(x, z, .42, .7, .74, 10, 'yogoch', 0x8a5a34); cyl(x, z, .04, 0, .7, 5, 'metall', 0x333333); [box(f, s+a-.2, s+a+.2, 0, .45, 1.7, 2.1, 'yogoch', 0x5c3d26) or box(f, s+a*1.25-.03, s+a*1.25+.03, .45, .95, 1.7, 2.1, 'yogoch', 0x5c3d26) for a in (-.75, .75)]
    flowers(f, 0, f.L/2-2.4, 3.9, 0xb23a86); flowers(f, f.L/2+2.4, f.L, 3.9, 0xb23a86)

def ipak(b):
    p = P(b); C = 0xe6dabe; S = st(wall=C, trim=0xf3ead4, corn=0xf3ead4, pil=0xf0e6cf, base=0x5b4034, bh=1.3, g=4.2, bay=3.7, w=1.7, wh=2.1, fr=0x3a2b22, seed=8, eq=9, ch=.8, co=.6, nx=2); H = 14.2; mass(p, 0, H, 4, S, b['free'], -1)
    v = max(p, key=lambda q: q[0]+q[1]); i = p.index(v); a = Vector(p[i-1])-Vector(v); c = Vector(p[(i+1) % len(p)])-Vector(v); d = -(a.normalized()+c.normalized()).normalized(); R = 7.2; cx, cz = v[0]-d.x*R*.72, v[1]-d.y*R*.72; A = math.atan2(d.y, d.x)
    lathe(cx, cz, [(R, 0), (R, 1.3)], 40, 'granit', 0x5b4034); lathe(cx, cz, [(R-.6, 1.3), (R-.6, 11.4)], 40, 'oyna', 0x26353f); H2 = 16.4
    lathe(cx, cz, [(R-.6, 11.4), (R+.5, 11.4), (R+.5, 13.9), (R+.9, 14.1), (R+.9, 14.5), (R, 14.5), (R, H2), (R+.4, H2+.1), (R+.4, H2+.4), (R-.4, H2+.4), (R-.4, H2), (0, H2+.2)], 40, 'tosh', 0xf0e6cf)
    for j in range(-4, 5):
        t = A+j*.36; x, z = cx+math.cos(t)*(R+.1), cz+math.sin(t)*(R+.1); column(x, z, .42, 1.3, 11.4, 'tosh', 0xf6efdc, n=14)
        if lv() < 2 and j < 4: t += .18; f = F(cx+math.cos(t)*(R-.62), cz+math.sin(t)*(R-.62), (math.cos(t), math.sin(t))); [box(f, -1.3, 1.3, y, y+.35, 0, .12, 'metall', 0x4a3a2e) for y in (4.6, 8)]; rect(f, -.05, .05, 1.3, 11.4, .1, 'metall', 0x4a3a2e)
    arctext(cx, cz, R+.52, A, 12.15, 1.15, "IPAK YO'LI BANKI", 0x7a4a1e)
    f = F(cx+math.cos(A)*(R-.4), cz+math.sin(A)*(R-.4), (math.cos(A), math.sin(A))); door(f, -1.5, 1.5, 1.3, 4.5, 0x4a3a2e, .5, .1, nx=4)
    for j in range(7): lathe(cx, cz, [(R+1.4+.34*(6-j), .186*j), (R+1.4+.34*(6-j), .186*(j+1)), (R-.5, .186*(j+1))], 24, 'granit', 0x7d6456, A-.75, A+.75) if lv() < 2 or j == 3 else 0
    kit.COL.append(['c', cx, cz, R+1.4, 14]); e = edges(p); sign(e[17], e[17].L*.55, 4.4, 9, 1.3, 'AGROBANK', 0x1a8a3f)

def vella(b):
    p = P(b); C, T = 0xe4d6bb, 0xf1e8d4; S = st(wall=C, trim=T, corn=T, ground='shop', gcol=0x5a4032, g=4.4, bay=3.6, w=1.7, wh=2.2, sill=.5, fr=0x241d19, seed=12, ch=.9, co=.7, eq=5, bh=.6, base=0x40302a); H = 15.6; mass(p, 0, H, 4, S, b['free'], b['front'])
    for i, f in enumerate(edges(p)):
        if b['free'][i] < 0 or lv() == 2: continue
        n = max(1, round(f.L/3.6)); w = f.L/n; fh = (H-4.4)/3
        for j in range(3):
            for q in range(n): s = (q+.5)*w; y = 4.4+fh*j+.32; box(f, s-1.05, s+1.05, y-.12, y, 0, .5, 'tosh', T, bot=True); rail(f, s-1.0, s+1.0, y, .8, .45, 0x1c1c1e, .13)
    f = Fr(b); c = f.L/2; box(f, c-9.5, c+9.5, 0, 4.6, 0, 4.6, 'metall', 0x1e1f22); [pane(f, c-9.3+i*3.1, c-6.4+i*3.1, .3, 3.9, 0x101113, 2, 4.85, .2, gl=0x1a2227) if i != 3 else door(f, c-9.3+i*3.1, c-6.4+i*3.1, .15, 3.6, 0xb08a4a, 4.85, .2) for i in range(6)]
    box(f, c-9.8, c+9.8, 4.5, 4.9, 0, 5, 'metall', 0x2b2b2e); arch(f, c-4.2, c+4.2, 4.9, 8.0, c-3.4, c+3.4, 4.9, 5.4, 'metall', 0x2a2321, 4.7, .3, back=0x2a2321, rise=1.9); text(f, c, 6.15, .52, 'RESTAURANT', 0xe9c987, 4.72, .08); text(f, c, 5.4, .5, 'STEAK HOUSE', 0xe9c987, 4.72, .08)
    text(f, f.L*.5, H+.85, 1.8, 'VELLA ELEGANT', 0xc79a45, -.2, .2); sign(f, f.L*.14, 4.0, 8, .9, 'VELLA HOTEL', 0x33241c, 0xe9c987)
    flowers(f, c-9.6, c-1, 5.1, 0xc3202f); flowers(f, c+1.8, c+9.6, 5.1, 0xc3202f); boxc(f, c-9.8, c+9.8, 0, 5, 5)
    for s in (3, 7, f.L-7, f.L-3): # palmalar
        x, z = f.xz(s, 3); cyl(x, z, .2, 0, 4.2, 8, 'yogoch', 0x7a5b3c, .15); post(f, s, 3, .25)
        for i in range(9 if lv() < 2 else 5): a = i*.7; q = lambda t, w: (x+math.cos(a)*t-math.sin(a)*w, 4.2+.9*math.sin(t*1.25)-.18*t*t, z+math.sin(a)*t+math.cos(a)*w); [face('yashil', 0x4c7a34, *(o if m else o[::-1])) for m in (0, 1) for o in ([q(0, -.05), q(1.1, -.26), q(1.1, .26), q(0, .05)], [q(1.1, -.26), q(2.3, -.05), q(2.3, .05), q(1.1, .26)])]

def gulnora(b):
    S = st(wall=0xe9e2d2, trim=None, ground='shop', gcol=0xd8d4cb, g=3.7, bay=3.3, w=1.6, wh=1.6, fr=0xf2f2ee, seed=14, bal=3, balc=0xd4cbb8, acs=.3, band=0xcfc6b4, eq=5); H = 13.4; mass(P(b), 0, H, 4, S, b['free'], -1); f = Fr(b); c = f.L*.3
    box(f, 0, f.L, 3.1, 4.0, 0, .35, 'metall', 0x8b9094); sign(f, c, 3.15, 13, 1.25, 'GULNORA FARM', 0x7d8287, 0xffffff, 1.3); q = f.sub(c-7.4, .5); box(q, -.5, .5, 3.2, 4.3, 0, 1.2, 'metall', 0xffffff, True); box(q, -.12, .12, 3.35, 4.15, 1.2, 1.25, 'yozuv', 0x18a04a); box(q, -.4, .4, 3.63, 3.87, .25, .31, 'yozuv', 0x18a04a); [sign(f, s, 3.15, 7, .8, t, c2, o=.35) for s, t, c2 in ((f.L*.62, 'OZIQ-OVQAT', 0x1c6e3a), (f.L*.86, 'OPTIKA', 0x1b57a8))]
    x = f.sub(c+7.4, 0); box(x, -.14, .14, 4.6, 5.9, .2, 1.5, 'metall', 0x18a04a, True)

def navruz(b):
    p = P(b); C, T = 0xe5cd97, 0xf3e4bf; S = st(wall=C, trim=T, corn=T, ground='arcade', gcol=C, g=5, bay=4.4, w=2, wh=2.6, fr=0x4a3a2a, top='arch', seed=15, pil=T, ch=.8, co=.6, eq=10, rc=0x8f8c86); H = 11; mass(p, 0, H, 2, S, front=b['front']); E = edges(p)
    for i, f in enumerate(E): # burchak minoralari
        if f.L < 25: continue
        r = 4.2; q = rp(f, -.6, r*2-.6, -r*2+.6, .6); top = H+4.6
        for g in edges(q): arch(g, 0, g.L, 0, top, g.L/2-2, g.L/2+2, H+.4, H+2, 'tosh', C, 0, .4, 0x2c3a42, rise=1.7, trim=T); cornice(g, 0, g.L, top-.6, .7, .6, 'tosh', T); lv() < 2 and arch(g, .9, g.L-.9, .1, 9, g.L/2-2, g.L/2+2, .1, 6, 'tosh', T, .12, .1, 0x4a3a2a, nx=3)
        x = sum(v[0] for v in q)/4; z = sum(v[1] for v in q)/4; lathe(x, z, [(r*1.35, top+.1), (r*.75, top+1.5), (0, top+3)], 4 if lv() else 8, 'tom', 0x8c4a32)
    f = E[b['front']]; c = f.L/2; o = 2.4; W = 9
    for sgn in (0,): arch(f, c-W, c+W, 0, H+6, c-5.6, c+5.6, 0, 6.5, 'tosh', T, o, 1.4, 0x3b3a38, nx=5, rise=4.4, trim=0xcfae68)
    [rect(f.side(c+d*W, 0, d), *((-o, 1) if d > 0 else (-1, o)), 0, H+6, 0, 'tosh', C) for d in (-1, 1)]; slab(rp(f, c-W, c+W, -1, o), H+6, 'tom', T); cornice(f.sub(0, o), c-W, c+W, H+5.4, .8, .7, 'tosh', T); text(f, c, H+2.6, 1.7, 'NAVRUZ MALL', 0x8a1f24, o+.06, .2, 16); boxc(f, c-W, c+W, 0, o, 12); face('tosh', C, f.p(c+W, H, -1), f.p(c-W, H, -1), f.p(c-W, H+6, -1), f.p(c+W, H+6, -1))
    if b.get('big'): box(f, c-4.6, c+4.6, 7.2, 10.6, o-1.2, o-.8, 'yozuv', 0x173a68, True); text(f, c, 8.5, .9, 'XUSH KELIBSIZ', 0xffe9a8, o-.78, .03, 8)
    for i, g in enumerate(E):
        for j, (t, bg) in enumerate((('BURGER KING', 0xd62300), ('PAPA JOHNS', 0x0a6b3d), ('KFC', 0xc4122f), ('KIYIMLAR', 0x22252b), ('BOLALAR OLAMI', 0x1b77b8), ('SPORT', 0x1c1c1e))[i % 2*3:i % 2*3+3]):
            s = g.L*(.2+.3*j)
            if g.L > 40 and abs(s-g.L/2) > 11: sign(g, s, 4.55, 7.5, 1.1, t, bg, o=.25)
    if lv() < 2: # tomdagi quyosh panellari
        x = [v[0] for v in p]; m = sum(x)/len(x), sum(v[1] for v in p)/len(p); g = F(m[0], m[1], f.n)
        for i in range(-4, 5): [face('oyna', 0x14233f, g.p(i*4.6-2, H+.5, j*5+1), g.p(i*4.6+2, H+.5, j*5+1), g.p(i*4.6+2, H+1.5, j*5-1), g.p(i*4.6-2, H+1.5, j*5-1)) for j in (-1, 0, 1)]

def korzinka(b):
    p = P(b); S = st(wall=0xc9743a, trim=None, top='strip', bay=6, wh=1.3, sill=1.9, g=4.4, fr=0x3a3a3a, seed=16, corn=0xf1e4c6, ch=.35, co=.3, base=0x7d3f22, bh=.8, eq=9); H = 8.4; mass(p, 0, H, 1, S, front=-1)
    for i, f in enumerate(edges(p)): # qizil ustunlar, qizil-krem karniz
        n = max(1, round(f.L/6)); w = f.L/n; [box(f, max(0, j*w-.35), min(f.L, j*w+.35), 0, H-1.6, 0, .4, 'metall', 0xb3202a) for j in range(n+1)]; box(f, -.2, f.L+.2, H-1.7, H-.9, 0, .5, 'metall', 0xb3202a); box(f, -.2, f.L+.2, H-.9, H-.3, 0, .55, 'metall', 0xf1e4c6)
    f = Fr(b); c = f.L*.36; box(f, c-8, c+8, 0, H+2, 0, .8, 'metall', 0xf4efe4); [pane(f, c-7+i*2.8, c-4.2+i*2.8, .2, 3.6, 0xb3202a, 2, 1.0, .2) if i not in (2,) else door(f, c-7+i*2.8, c-4.2+i*2.8, .1, 3.6, 0xb3202a, 1.0, .2) for i in range(5)]; boxc(f, c-8, c+8, 0, .9, 9)
    disc(f, c, H-1.2, .85, 1.9, 0xffffff, n=28, d=.25); text(f, c, 4.55, 1.0, 'korzinka.uz', 0xb3202a, .85, .14); g = f.sub(0, 1.12)
    if lv() < 2: box(g, c-.95, c-.65, H-.3, H-.15, 0, .05, 'yozuv', 0xb3202a); [face('yozuv', 0xb3202a, g.p(c-.7, H-.3, .04), g.p(c-.35, H-1.6, .04), g.p(c+.75, H-1.6, .04), g.p(c+1.0, H-.5, .04))]; [disc(g, c+a, H-2.05, .04, .2, 0xb3202a, 'yozuv', 12) for a in (-.2, .6)]
    s = f.L*.8; box(f, s-2, s+2, 0, 2.7, 4, 6.4, 'metall', 0xc2202c, True); pane(f, s-1.6, s+1.6, 1, 2.2, 0xffffff, 2, 6.5, .1); text(f, s, 2.3, .3, 'QAHVA', 0xffffff, 6.42, .03); boxc(f, s-2, s+2, 4, 6.4, 2.7)

def makro(b):
    p = P(b); S = st(wall=0xdedfdb, trim=None, corn=0xb5652f, pil=0xb5652f, pw=.5, ground='shop', gcol=0xcfd0cb, g=4.6, bay=3.5, w=2, wh=1.9, fr=0xf4f4f2, seed=17, ch=.7, co=.5, eq=8); H = 19.8; mass(p, 0, H, 5, S, b['free'], -1); E = edges(p)
    for i in (16, 18, 20, 23, 24): f = E[i]; f.L > 9 and (box(f, .4, f.L-.4, 3.3, 4.5, .1, .3, 'metall', 0x0f9a46), text(f, f.L/2, 3.55, .7, 'MAKRO', 0xffffff, .3, .06, f.L*.8))
    f = E[18]; c = f.L/2; [beam(f.p(c+s, H+.6, -.5), f.p(c+s, H+4, -.5), .12, 'metall', 0x777777) for s in (-6, -2, 2, 6)]; text(f, c, H+2.2, 2.1, 'makro', 0x1f58b0, 0, .3, 12, lod=2); text(f, c, H+.95, .85, 'SUPERMARKET', 0xd2232a, 0, .2, 12)

def elite(b):
    p = P(b); S = st(wall=0xc9835a, trim=0xe8d6b4, corn=0xe8d6b4, ground='arcade', gcol=0xe5d5b3, g=4.4, bay=3.2, w=1.5, wh=1.9, fr=0x8a4a2a, band=0xe0cda8, seed=18, bal=2, balc=0xe5d5b3); H = 18.6; mass(p, 0, H, 5, S, front=b['front']); f = Fr(b); c = f.L/2
    for i in range(7): column(*f.xz(1.5+i*(f.L-3)/6, 2), .3, 0, 3.7, 'tosh', 0xf0e4c8); post(f, 1.5+i*(f.L-3)/6, 2, .35)
    box(f, .4, f.L-.4, 3.7, 4.5, 0, 2.6, 'tosh', 0xecdfc0, bot=True); text(f, c, 3.85, .5, 'MEHMONXONA', 0x7a4a1e, 2.62, .06); text(f, c, H+.85, 1.7, 'ELITE HOTEL', 0x8a2f1e, -.2, .2); sign(f.sub(f.L-.7, .1), 0, 6, .9, 9, '', 0x7a2018)
    for i, t in enumerate('ELITE'): text(f, f.L-.7, 13.4-i*1.6, .9, t, 0xffffff, .28, .06)

def teatr(b):
    p = P(b); S = st(wall=0xd9dcdc, trim=0xf2f3f1, corn=0xf2f3f1, bay=5, w=2.2, wh=3, g=5, fr=0x2f6da3, seed=19, top='arch', eq=5, ch=.8, co=.6); H = 12.5; mass(p, 0, H, 2, S, front=-1); f = Fr(b); c = f.L/2; o = 3; W = 15; n = 5; w = 2*W/n
    for i in range(n): arch(f, c-W+i*w, c-W+(i+1)*w, 0, H+2.2, c-W+i*w+.7, c-W+(i+1)*w-.7, 0, 6.2, 'tosh', 0xe7e9e8, o, 1.5, 0x2f7fc0, 0x27536e, 3, rise=2.6, trim=0x3b86c4)
    [rect(f.side(c+d*W, 0, d), *((-o, 1) if d > 0 else (-1, o)), 0, H+2.2, 0, 'tosh', 0xd9dcdc) for d in (-1, 1)]; roof(rp(f, c-W, c+W, -9, o), H+1.6, .6, 0xe7e9e8, eq=0); cornice(f.sub(0, o), c-W, c+W, H+1.5, .8, .6, 'tosh', 0xf6f7f5); text(f, c, H-.6, 1.15, "QO'G'IRCHOQ TEATRI", 0x1c5fa8, o+.05, .16, 27); boxc(f, c-W, c+W, 0, o, 12)
    for i, s in enumerate((c-W-2.5, c+W+2.5)): text(f, s, 5.2, 2.6, '*', [0xd8232a, 0xf0b429][i], .1, .1)
    box(f, c-W, c+W, 0, .3, 0, o+1.6, 'granit', 0xa8a39a); kit.DECK.append([*f.xz(c-W, (o+1.6)/2), *f.xz(c+W, (o+1.6)/2), .3, .3, o+1.6]); box(f, c-W, c+W, 0, .15, o+1.6, o+2.1, 'granit', 0x928d84)

def xolis(b):
    p = P(b); S = st(wall=0xe3b9a6, trim=0xf4e4da, corn=0xf4e4da, ground='shop', gcol=0xd9ab97, g=4.2, bay=3.8, w=2.4, wh=1.9, fr=0xf2f2ee, seed=20, pil=0xf0d9cc, eq=8, acs=.25); H = 9; mass(p, 0, H, 2, S, front=-1); f = Fr(b); c = f.L/2; box(f, c-6, c+6, 0, H+2.4, 0, .8, 'tosh', 0xf0d9cc); arch(f, c-3, c+3, .1, 5.4, c-2.2, c+2.2, .1, 2.8, 'tosh', 0xf4e4da, .9, .1, 0x44464a, nx=4, trim=0xc98a6e); text(f, c, H+.4, 1.3, 'XOLIS', 0x8a1f3a, .85, .16); text(f, c, 6.4, .7, 'SAVDO MARKAZI', 0x8a1f3a, .85, .1); boxc(f, c-6, c+6, 0, .8, 9)
    [sign(f, f.L*s, 4.05, 7, 1, t, c2) for s, t, c2 in ((.1, 'KIYIM-KECHAK', 0x26303c), (.27, 'POYABZAL', 0x7a3a1c), (.73, "ZARGARLIK", 0x8a6a1c), (.9, 'TELEFONLAR', 0x1b57a8))]

def avtodarvoza(b):
    f = F(0, 0, tuple(b['dir'])); G, T = 0xd9b368, 0xecd9a8; W = 4.4
    for s in (-W-1.2, W+1.2): arch(f, s-W-1, s+W+1, 0, 10.6, s-W+.8, s+W-.8, 0, 5.2, 'gisht', G, .9, 1.8, rise=2.9, trim=T); g = F(*f.xz(s, -.9), (-f.n[0], -f.n[1])); arch(g, -W-1, W+1, 0, 10.6, -W+.8, W-.8, 0, 5.2, 'gisht', G, 0, .05, rise=2.9, trim=T)
    for s in (-2*W-2.2, 0, 2*W+2.2): box(f, s-1.1, s+1.1, 0, 12.4, -1.2, 1.2, 'gisht', k(G, .94), True); box(f, s-1.35, s+1.35, 12.4, 13.1, -1.45, 1.45, 'tosh', T, True); box(f, s-1.3, s+1.3, 0, 1, -1.4, 1.4, 'granit', 0x7b6a55, True); boxc(f, s-1.3, s+1.3, -1.4, 1.4, 12); [box(f, s-.6, s+.6, y, y+1.5, 1.2, 1.28, 'tosh', c) for y, c in ((3, T), (5.2, 0x2f86b8), (7.4, T), (9.6, 0x2f86b8))]
    slab(rp(f, -2*W-2.2, 2*W+2.2, -.9, .9), 10.6, 'tom', T); box(f, -2*W-2, 2*W+2, 8.7, 10.2, .9, 1.05, 'tosh', T); box(f, -8, 8, 8.6, 10.3, 1.05, 1.34, 'tosh', T, True, True); text(f, 0, 8.95, .95, 'ANDIJON AVTOVOKZALI', 0x1b4f9a, 1.35, .1, 15)
    s = 2*W+2.2+9; box(f, s-7, s+7, 0, 6.4, -8, 0, 'tosh', 0xeceae2, True); [pane(f, s-6.6+i*2.7, s-4.2+i*2.7, .3, 5, 0xf4f4f0, 2, .25, .2, 1) if i != 2 else door(f, s-6.6+i*2.7, s-4.2+i*2.7, .1, 3, 0xf4f4f0, .25, .2) for i in range(5)]; text(f, s, 5.45, .6, 'KUTISH ZALI', 0x1b4f9a, .06, .08); cornice(f, s-7, s+7, 6.2, .4, .4, 'tosh', 0x2b6ea8, 1); slab(rp(f, s-7, s+7, -8, 0), 6.45, 'tom', 0x9c978d); boxc(f, s-7, s+7, -8, .3, 6)

def hokimlik(b):
    p = P(b); S = st(wall=0xf0ece0, trim=0xffffff, corn=0xffffff, pil=0xffffff, g=4.2, bay=3.6, w=1.8, wh=2.2, fr=0x2b5f8a, seed=22, bh=1, base=0x8c867c, eq=9, ch=.8, co=.6); H = 12.4; mass(p, 0, H, 3, S, front=b['front']); f = Fr(b); c = f.L/2; o = 4.2; W = 12
    box(f, c-W, c+W, 10.6, 13.2, -.5, o, 'tosh', 0xf6f3ea, True, True); face('tosh', 0xf6f3ea, f.p(c-W-.6, 13.6, o), f.p(c+W+.6, 13.6, o), f.p(c, 17, o)); cornice(f.sub(0, o), c-W, c+W, 13.1, .5, .6, 'tosh', 0xffffff); [face('tom', 0x7b8f9c, *q) for q in ([f.p(c+W+.6, 13.6, o), f.p(c+W+.6, 13.6, -6), f.p(c, 17, -6), f.p(c, 17, o)], [f.p(c-W-.6, 13.6, -6), f.p(c-W-.6, 13.6, o), f.p(c, 17, o), f.p(c, 17, -6)])]
    for i in range(8): s = c-W+.9+i*(2*W-1.8)/7; column(*f.xz(s, o-.8), .55, .6, 10.6, 'tosh', 0xffffff, n=16); post(f, s, o-.8, .7)
    [box(f, c-W, c+W, 0, .6-.15*i, 0, o+.35*i, 'granit', k(0xb5afa4, 1-.05*(i % 2))) for i in range(4)]; text(f, c, 11.3, .95, 'ANDIJON SHAHAR HOKIMLIGI', 0x1b4f9a, o+.05, .12, 22); disc(f, c, 14.9, o+.05, .95, 0xd9b24a, d=.12); [flag(*f.xz(c+s, o+7), 9) for s in (-5, 0, 5)]; [post(f, c+s, o+7, .1) for s in (-5, 0, 5)]

def masjid(b):
    p = P(b); G, T = 0xdcb873, 0xf0e2bd; TQ = 0x2f8fa3; S = st(wall=G, mat='gisht', trim=T, corn=T, bay=4.4, w=2, wh=3.4, sill=.7, top='arch', fr=0x6b4526, seed=23, g=6, base=0xa58a5c, eq=0, ch=.6, co=.4); H = 7.4; mass(p, 0, H, 1, S, front=-1); f = Fr(b); c = f.L/2; o = 1.6; W = 8.5; HH = 16
    arch(f, c-W, c+W, 0, HH, c-5.4, c+5.4, 0, 7, 'gisht', G, o, 4.2, back=0x3b8aa0, rise=5.4, trim=T); g = f.sub(0, o-4.1); arch(g, c-3, c+3, 0, 6.6, c-1.6, c+1.6, 0, 3, 'yogoch', 0x7a4a26, .1, .1, back=0x4a2c18, rise=1.5, trim=T)
    [rect(f.side(c+d*W, 0, d), *((-o, 6) if d > 0 else (-6, o)), 0, HH, 0, 'gisht', k(G, .9)) for d in (-1, 1)]; slab(rp(f, c-W, c+W, -6, o), HH, 'tom', T); face('gisht', G, f.p(c+W, H, -6), f.p(c-W, H, -6), f.p(c-W, HH, -6), f.p(c+W, HH, -6)); cornice(f.sub(0, o), c-W, c+W, HH-.5, .8, .5, 'tosh', T)
    if lv() < 2: [box(f, c+d*7-.8, c+d*7+.8, y, y+1.6, o, o+.07, 'tosh', TQ if j % 2 else 0x1f5f8f) for d in (-1, 1) for j, y in enumerate((1.5, 3.7, 5.9, 8.1, 10.3, 12.5))]; box(f, c-6, c+6, 13.4, 15, o, o+.07, 'tosh', 0x1f5f8f); text(f, c, 13.8, .8, "JOME' MASJIDI", 0xf4e9c4, o+.08, .06, 11)
    x, z = f.xz(c, -15); dome(x, z, H, 7.2, TQ, 28, drum=4.6, dc=G); [dome(*f.xz(c+d*15, -9), H, 3, TQ, 18, drum=1.6, dc=G) for d in (-1, 1)]
    for d in (-1, 1): x, z = f.xz(c+d*(W+2.4), .6); lathe(x, z, [(1.7, 0), (1.5, 1), (1.15, 19), (1.8, 19.6), (1.8, 20.6), (1.0, 20.6), (1.0, 23.4), (1.35, 23.7)], 16, 'gisht', G); dome(x, z, 23.4, 1.05, TQ, 14, drum=.3, dc=G); [lathe(x, z, [(1.62-y*.022, y), (1.62-y*.022, y+.5)], 16, 'tosh', TQ) for y in (5, 10, 15)] if lv() < 2 else 0; kit.COL.append(['c', x, z, 1.7, 20])
    boxc(f, c-W, c+W, 0, o, 14)

def salon(b):
    p = P(b); R = random.Random(b['seed']); H = max(5.4, min(b['h'], 9)); L2 = 2 if H > 7 else 1; ACC_ = R.choice([0x10243f, 0x1b1c1f, 0x8f1620, 0x1b57a8]); S = st(wall=0xdfe1e2, mat='metall', top='glass', bay=3, g=H/L2, fr=0x24272b, seed=b['seed'], bh=.2, base=0x3c3d3f, eq=5, glass=0x22313b); mass(p, 0, H, L2, S, b['free'], b['front'])
    for i, f in enumerate(edges(p)):
        if b['free'][i] >= 0 and f.L > 2: box(f, -.1, f.L+.1, H-1.1, H+.9, 0, .35, 'metall', 0xe9ebec if i != b['front'] else ACC_)
    f = Fr(b); text(f, f.L/2, H-.65, 1.05, b['sign'].upper(), 0xffffff, .37, .1, f.L*.8); c = f.L/2; box(f, c-2.4, c+2.4, 0, 3.6, 0, 1.3, 'metall', ACC_); door(f, c-1.7, c+1.7, .1, 3, 0xe4e6e8, 1.5, .18, nx=4); boxc(f, c-2.4, c+2.4, 0, 1.3, 3.6)
    for i in range(3): x, z = f.xz(min(f.L-1, 1+i*(f.L-2)/2), 6); cyl(x, z, .07, 0, 8, 6, 'metall', 0xd8dadc); q = F(x, z, f.n); rect(q, .08, 1.1, 4.6, 7.8, 0, 'yozuv', ACC_); face('yozuv', ACC_, q.p(1.1, 4.6, -.01), q.p(.08, 4.6, -.01), q.p(.08, 7.8, -.01), q.p(1.1, 7.8, -.01)); kit.COL.append(['c', x, z, .1, 8])

def kfc(b):
    p = P(b); S = st(wall=0xd9d4ca, trim=None, corn=0xb8202c, ground='shop', gcol=0xcfcac0, g=4.2, bay=4, w=2.6, wh=2, fr=0x2b2b2d, seed=25, eq=8); H = 8.6; mass(p, 0, H, 2, S, b['free'], -1)
    for i in (b['front'], 0): f = Fr(b, i); c = f.L/2; w = min(12, f.L-.6); box(f, c-w/2, c+w/2, 0, H+1.6, 0, .5, 'metall', 0xc4122f); [box(f, c+s-.35, c+s+.35, 5, H+1.6, .5, .56, 'metall', 0xffffff) for s in (-w/2+.8, w/2-.8)]; text(f, c, 5.6, 2.4, 'KFC', 0xffffff, .52, .16, w*.6); [pane(f, c-w/2+.4+j*(w-.8)/3, c-w/2+.4+(j+1)*(w-.8)/3, .2, 3.9, 0x1c1c1e, 2, .7, .2) for j in (0, 2)]; door(f, c-(w-.8)/6, c+(w-.8)/6, .1, 3.6, 0x1c1c1e, .7, .2)

def idora(b):
    S = st(wall=0xe7e3d6, trim=0xf6f4ec, corn=0xf6f4ec, g=4.2, bay=3.2, w=1.7, wh=2.2, pil=0xf6f4ec, fr=0x6b4a30, seed=b['seed'], eq=4); H = 9; mass(P(b), 0, H, 2, S, b['free'], b['front']); f = Fr(b); c = f.L/2; o = 3
    for s in (-4.5, -1.6, 1.6, 4.5): column(*f.xz(c+s, o-.5), .32, .3, 4.6, 'tosh', 0xffffff); post(f, c+s, o-.5, .4)
    box(f, c-5.2, c+5.2, 4.6, 5.8, 0, o, 'tosh', 0xf6f4ec, bot=True); box(f, c-5.2, c+5.2, 0, .3, 0, o, 'granit', 0xa09a90); box(f, c-5.2, c+5.2, 0, .15, o, o+.4, 'granit', 0x8c867c); text(f, c, 4.95, .6, 'KUTUBXONA', 0x7a4a1e, o+.03, .08, 9.6)

def park(b):
    f = F(0, 0, tuple(b['dir'])); R, D = 0x9c4a34, 0x2c3034
    for d in (-1, 1):
        for s in (5.2, 9.4): box(f, d*s-.75, d*s+.75, 0, 6.6 if s < 6 else 4.6, -.75, .75, 'gisht', R, True); box(f, d*s-1, d*s+1, 6.6 if s < 6 else 4.6, 7 if s < 6 else 5, -1, 1, 'tosh', 0xefe6d2, True); boxc(f, d*s-.75, d*s+.75, -.75, .75, 6); x, z = f.xz(d*s, 0); ico(x, (7 if s < 6 else 5)+.45, z, .5, 'yozuv', [0xf0b429, 0x2c78c4, 0x3a9d5d, 0xd23b32][(d > 0)*2+(s > 6)], 10)
        for i in range(5): s = 9.4+4.2*(i+1); box(f, d*s-.3, d*s+.3, 0, 2.7, -.3, .3, 'gisht', R, True); a = min(d*s, d*(s-4.2))+.3; rail(f, a, a+3.6, .3, 2, 0, D, .15); box(f, a, a+3.6, 0, .35, -.15, .15, 'tosh', 0xb9b0a2, True)
        wallc(f, d*9.4, 0, d*30.6, 0, 2.4)
    n = 14; A = [(math.cos(pi*i/n), math.sin(pi*i/n)) for i in range(n+1)]
    for r0, h0, c in ((5.2, 6.6, 0x2c78c4), (4.7, 6.2, 0xf0b429), (4.2, 5.8, 0xd23b32)): [beam(f.p(p[0]*r0, h0-.4+p[1]*3.2, 0), f.p(q[0]*r0, h0-.4+q[1]*3.2, 0), .22, 'metall', c, .5) for p, q in zip(A, A[1:])]
    cs = [0xd23b32, 0xf0b429, 0x3a9d5d, 0x2c78c4, 0xe06a1c, 0x8a4fb0]; t = "BOLALAR BOG'I"; w = .5
    for i, ch in enumerate(t): text(f, (i-len(t)/2+.5)*w, 6.05, .62, ch, cs[i % 6], .1, .2)
    box(f, -4.4, 4.4, 5.75, 5.95, -.1, .1, 'metall', D, True); s = 13; g = f.sub(s, -3); box(g, -1.4, 1.4, 0, 2.7, -2, 0, 'metall', 0xe8b23a, True); pane(g, -1, 1, 1, 2.1, 0xffffff, 2, .1, .08); text(g, 0, 2.25, .34, 'KASSA', 0xb3202a, .02, .04); lathe(*g.xz(0, -1), [(2.4, 2.7), (0, 4)], 8, 'metall', 0xd23b32); boxc(g, -1.4, 1.4, -2, 0, 2.7)

def gorka(b): # qizil amerika tog'i
    n = [90, 45, 26][lv()]; pt = lambda t: (math.cos(t)*(13+3*math.sin(2*t)), 4.6+3.1*math.sin(2*t+.6)+1.6*math.cos(3*t), math.sin(t)*(9+1.5*math.cos(3*t)))
    Q = [pt(2*pi*i/n) for i in range(n+1)]; O = [(q[0]*.93, q[1], q[2]*.93) for q in Q]
    for i in range(n):
        beam(Q[i], Q[i+1], .2, 'metall', 0xc4202a); beam(O[i], O[i+1], .2, 'metall', 0xc4202a)
        if lv() == 0 and i % 2 == 0: beam(Q[i], O[i], .1, 'metall', 0xe8e6e0)
        if i % (n//13) == 0: q = [(a+c)/2 for a, c in zip(Q[i], O[i])]; beam((q[0], 0, q[2]), (q[0], q[1]-.1, q[2]), .24, 'metall', 0xf0eee8); kit.COL.append(['c', q[0], q[2], .2, 4])
    for j in range(4): i = int(n*.12)+j*max(1, n//45); q = Q[i % n]; ico((q[0]+O[i % n][0])/2, q[1]+.55, (q[2]+O[i % n][2])/2, .75, 'metall', [0xf0b429, 0x2c78c4][j % 2], 8, .7)
    f = F(0, 12.5, (0, 1)); box(f, -4, 4, 0, .5, -2, 1, 'metall', 0x6b7075, True); [cyl(*f.xz(s, .6), .08, .5, 3, 6, 'metall', 0x2f8f4f) for s in (-3.6, 3.6)]; box(f, -4.4, 4.4, 3, 3.25, -2, 1.2, 'metall', 0x2f8f4f, True, True); boxc(f, -4, 4, -2, 1, 2)

def qala(b):
    f = F(0, 0, tuple(b['dir'])); G, T = 0xbf9a68, 0xd4b382; arch(f, -5.5, 5.5, 0, 9.4, -2.6, 2.6, 0, 3.8, 'gisht', G, 1.5, 1.6, back=0x5a3a20, rise=2.4, trim=T); g = f.sub(0, 0)
    if lv() < 2: [box(g, s, s+.12, 0, 5.6, -.08, .06, 'yogoch', 0x3b2413) for s in (-2.0, -1.2, -.1, .9, 1.8)]; [disc(g, s*.6, y, -.02, .07, 0xc9a24a, n=8, d=.05) for s in (-3, -2, 1, 2, 3) for y in (1, 2.2, 3.4)]
    box(f, -5.5, 5.5, 0, 9.4, -2.5, -.2, 'gisht', k(G, .9), True); slab(rp(f, -5.5, 5.5, -2.5, 1.5), 9.4, 'tom', T); [rect(f.side(d*5.5, 0, d), *((-1.5, .3) if d > 0 else (-.3, 1.5)), 0, 9.4, 0, 'gisht', k(G, .9)) for d in (-1, 1)]
    def cren(q, s0, s1, y, o): n = max(1, int((s1-s0)/1.3)); [box(q, s0+(s1-s0)*(i+.2)/n, s0+(s1-s0)*(i+.8)/n, y, y+.9, o-.5, o, 'gisht', k(G, 1.05), True) for i in range(n)] if lv() < 2 else 0
    cren(f, -5.5, 5.5, 9.4, 1.5)
    for d in (-1, 1):
        x, z = f.xz(d*7.4, .2); lathe(x, z, [(3, 0), (2.5, 8.6), (2.75, 8.8), (2.75, 10.8)], 18, 'gisht', k(G, .96)); lathe(x, z, [(2.75, 10.8), (0, 10.85)], 18, 'tom', T); kit.COL.append(['c', x, z, 2.9, 10])
        for j in range(3): box(f, *sorted((d*9.6, d*21)), 0, 6.6-.0*j, -1.6, .2, 'gisht', k(G, .98), True) if j == 0 else 0
        cren(f, *sorted((d*9.8, d*21)), 6.6, .2); boxc(f, *sorted((d*9, d*21)), -1.6, .2, 6); box(f, *sorted((d*9.8, d*20)), 0, 1.2, .8, 1.6, 'tosh', 0xa89272, True)
        x, z = f.xz(d*22, -.7); lathe(x, z, [(2.4, 0), (2, 7.4), (2.2, 7.6), (2.2, 8.8), (0, 8.85)], 16, 'gisht', k(G, .96)); kit.COL.append(['c', x, z, 2.3, 8])
    boxc(f, -5.5, 5.5, -2.5, 1.5, 9); text(f, 0, 7.1, .85, "ANDIJON QAL'ASI", 0x3b2413, 1.52, .1, 9)

def kuranti(b):
    f = F(0, 0, tuple(b['dir'])); G, T, Q = 0xd8b478, 0xf0e4c4, 0x2f8fa3
    for r, y0, y1, c, m in ((3.4, 0, .3, 0x9c948a, 'granit'), (2.9, .3, .6, 0xb0a89e, 'granit')): box(f, -r, r, y0, y1, -r, r, m, c, True)
    for i in range(4):
        a = math.atan2(f.n[1], f.n[0])+i*pi/2; n = (math.cos(a), math.sin(a)); g = F(n[0]*2, n[1]*2, n); arch(g, -2, 2, .6, 9, -1, 1, .6, 4.4, 'gisht', G, 0, .5, back=0x2b6d80, rise=1.3, trim=T); box(g, -1.2, 1.2, 6.6, 8.4, 0, .06, 'tosh', Q); cornice(g, -2, 2, 9, .5, .45, 'tosh', T); rect(F(n[0]*1.7, n[1]*1.7, n), -1.7, 1.7, 9.5, 13, 0, 'gisht', G); h = F(n[0]*1.7, n[1]*1.7, n); disc(h, 0, 11.2, .02, 1.3, 0xb8923c, d=.1); disc(h, 0, 11.2, .13, 1.14, 0xf8f5e8, 'yozuv')
        if lv() < 2: [box(h, -.05+math.sin(j*pi/6)*.96, .05+math.sin(j*pi/6)*.96, 11.13+math.cos(j*pi/6)*.96, 11.27+math.cos(j*pi/6)*.96, .13, .16, 'metall', 0x222222) for j in range(12)]; beam(h.p(0, 11.2, .17), h.p(.45, 11.6, .17), .09, 'metall', 0x1a1a1a); beam(h.p(0, 11.2, .19), h.p(-.2, 12.05, .19), .06, 'metall', 0x1a1a1a)
        cornice(h, -1.7, 1.7, 13, .45, .4, 'tosh', T)
    slab(rp(F(0, 0, f.n), -2.4, 2.4, -2.4, 2.4), 9.5, 'tom', T); slab(rp(F(0, 0, f.n), -2.1, 2.1, -2.1, 2.1), 13.45, 'tom', T); dome(0, 0, 13.4, 1.6, Q, 20, drum=.9, dc=G); boxc(f, -2.9, 2.9, -2.9, 2.9, 9)

def otish(b): # Bobur shoh ko'chasi ustidagi oq yopiq piyodalar ko'prigi
    f = F(0, 0, tuple(b['dir'])); E = b['ext']; H = 5.7; w = 1.6; g = f.side(0, 0, 1); WHT, ST = 0xeef0f0, 0x5a6066 # g: s = yo'lga ko'ndalang
    box(g, -E, E, H-.7, H, -w, w, 'metall', 0xd9dcdc, True, True); 
    for d in (-1, 1):
        q = F(*g.xz(0, d*w), (g.n[0]*d, g.n[1]*d)); box(q, -E, E, H, H+1.1, -.06, .02, 'metall', 0x3c4a55, True); box(q, -E, E, H+2.7, H+3.0, -.1, .1, 'metall', WHT, True); n = int(E/1.6)
        for i in range(-n, n+1): s = i*E/n; box(q, s-.06, s+.06, H, H+2.8, -.06, .06, 'metall', WHT, True); i < n and lv() < 2 and beam(q.p(s, H+1.1, 0), q.p(s+E/n, H+2.75, 0), .07, 'metall', WHT)
    m = [6, 3, 2][lv()]; A = [(math.cos(pi*i/m)*(w+.15), H+2.95+math.sin(pi*i/m)*.9) for i in range(m+1)]
    for p, q in zip(A, A[1:]): face('metall', WHT, g.p(-E, p[1], p[0]), g.p(E, p[1], p[0]), g.p(E, q[1], q[0]), g.p(-E, q[1], q[0])); face('metall', k(WHT, .7), g.p(E, p[1]-.03, p[0]), g.p(-E, p[1]-.03, p[0]), g.p(-E, q[1]-.03, q[0]), g.p(E, q[1]-.03, q[0]))
    for s in (-E+.8, 0, E-.8):
        for o in ((0,) if s else (0,)): x, z = g.xz(s, o); cyl(x, z, .45, 0, H-.7, 12, 'tosh', 0xc9c8c2); kit.COL.append(['c', x, z, .45, 5])
    sign(F(*g.xz(0, w), g.n), 0, H-.65, 16, 1.5, "YO'LDA EHTIYOT BO'LING", 0x0b4c9c); r = F(*g.xz(0, -w), (-g.n[0], -g.n[1])); sign(r, 0, H-.65, 16, 1.5, "ANDIJON - BOBUR SHAHRI", 0x0b4c9c)
    kit.DECK.append([*g.xz(-E, 0), *g.xz(E, 0), H, H, 2*w-.2]); N = 34; T = .34
    for e in (-1, 1): # zinalar yo'l bo'ylab ikki tomonga
        s = e*(E-w)
        for d in (1,):
            q = g.sub(s, 0) if e < 0 else F(*g.xz(s, 0), (-g.n[0], -g.n[1])); L = N*T
            for i in range(N if lv() < 2 else 8): j = i if lv() < 2 else i*N/8; y = H*(1-(j+1)/N) if lv() < 2 else H*(1-(i+1)/8); o = w+T*j; box(q, -w+.1, w-.1, max(0, y-.2), y, o, o+(T if lv() < 2 else L/8), 'granit', 0x9aa0a2, True, True)
            for sd in (-w+.05, w-.05): beam(q.p(sd, H-.35, w), q.p(sd, -.1, w+L), .1, 'metall', ST, .4); beam(q.p(sd, H+1, w), q.p(sd, 1, w+L), .07, 'metall', WHT); [beam(q.p(sd, H*(1-i/8), w+L*i/8), q.p(sd, H*(1-i/8)+1, w+L*i/8), .05, 'metall', WHT) for i in range(9)] if lv() < 2 else 0; wallc(q, sd, w+L*.45, sd, w+L, 2.2)
            beam(q.p(0, 0, w+L*.5), q.p(0, H*.5-.3, w+L*.5), .3, 'tosh', 0xc9c8c2); kit.DECK.append([*q.xz(0, w-.3), *q.xz(0, w+L), H, 0, 2*w-.2])

def royal(b):
    p = P(b); S = st(wall=0xefe9dc, trim=None, corn=0x6b4e3c, ground='shop', gcol=0x4a3a30, g=4.2, bay=3.5, w=2.1, wh=2.1, sill=.6, fr=0x2b2b2d, bal=2, balc=0xc9a27c, seed=30, band=0xdcd2be, eq=6, acs=.05); H = 33.5; mass(p, 0, H, 10, S, front=b['front']); f = Fr(b)
    for e in edges(p): n = max(1, int(e.L/14)); [box(e, e.L*(i+1)/(n+1)-1.4, e.L*(i+1)/(n+1)+1.4, 4.2, H+1.6, 0, .3, 'tosh', 0x8a5f45) for i in range(n)]
    text(f, f.L/2, H+1.7, 2.2, 'ROYAL GARDEN', 0xd9b24a, -.1, .2, f.L*.6, lod=2)

# ---------- turdosh kichik bizneslar ----------
def moyka(b):
    p = P(b); R = random.Random(b['seed']*7); H = max(4.4, min(5.4, b['h']+1)); c1 = R.choice([0x0f6fb0, 0x1c8a9c, 0x2456a8, 0xc4272f]); W = R.choice([0xf0f2f2, 0xdfe6ea, 0xf0ead8]); f = Fr(b); E = edges(p); n = max(1, min(6, int((f.L-.6)/4.3))); w = (f.L-.6)/n; D = 5.5
    for i, e in enumerate(E):
        if i != b['front']: rect(e, 0, e.L, 0, H, 0, 'tosh', W); b['free'][i] >= 0 and box(e, 0, e.L, 0, 1.2, 0, .05, 'tosh', c1)
    holes(f, 0, f.L, 0, H, [(.3+i*w+.3, .3+(i+1)*w-.3, 0, 3.5) for i in range(n)], 'tosh', W, d=.35)
    if 'red' in b['sign'].lower(): c1 = 0xb3202a
    for i in range(n): # ochiq bokslar
        a, c = .3+i*w+.3, .3+(i+1)*w-.3
        if lv(): rect(f, a, c, 0, 3.5, .06, 'tosh', 0x39434a); continue
        rect(f, a, c, 0, 3.5, -D, 'tosh', 0xcfe0e8); rect(f, a, c, 0, 1.3, -D+.02, 'tosh', c1); face('tosh', 0xbfd3dc, f.p(a, 0, -.3), f.p(a, 0, -D), f.p(a, 3.5, -D), f.p(a, 3.5, -.3)); face('tosh', 0xbfd3dc, f.p(c, 0, -D), f.p(c, 0, -.3), f.p(c, 3.5, -.3), f.p(c, 3.5, -D)); face('granit', 0x7f878a, f.p(a, .04, 0), f.p(c, .04, 0), f.p(c, .04, -D), f.p(a, .04, -D)); face('tosh', 0xe8eeee, f.p(a, 3.5, -D), f.p(c, 3.5, -D), f.p(c, 3.5, -.3), f.p(a, 3.5, -.3)); [box(f, s, s+.12, 3.3, 3.4, -D+.6, -1, 'yozuv', 0xffffff, True, True) for s in (a+.5, c-.62)]; box(f, a+.15, a+.75, .1, 1.1, -1.6, -.9, 'metall', 0xe8b21c, True); disc(f, c-.5, 2, -D+.05, .3, 0x1a1a1a, n=12, d=.1)
        box(f, a-.02, c+.02, 3.3, 3.62, -.1, .12, 'metall', k(c1, .8), bot=True)
    box(f, -.15, f.L+.15, H-.9, H+.7, 0, .4, 'metall', c1); text(f, f.L/2, H-.55, .9, b['sign'].upper() if 'moyka' in b['sign'].lower() or 'wash' in b['sign'].lower() else 'AVTOMOYKA '+b['sign'].upper(), 0xffffff, .42, .1, f.L*.9); roof(p, H, .35, W, seed=b['seed'], eq=2)
    if lv() < 2: [box(f, s-.12, s+.12, 0, 2.2, .1, .3, 'metall', c1) for s in (.3, f.L-.3)]
def servis(b):
    p = P(b); R = random.Random(b['seed']*5); H = max(4.6, min(6, b['h']+1)); W = R.choice([0xd9d3c4, 0xb9bcbd, 0xe2d6bc]); c1 = R.choice([0x1b4f9a, 0xb3202a, 0x2b2e33, 0xd07a14]); f = Fr(b); n = max(1, min(6, int((f.L-.6)/4.4))); w = (f.L-.6)/n; D = 6; S = st(wall=W, bay=4, w=1.6, wh=1.1, sill=2.2, fr=0xf0f0ee, seed=b['seed'], base=0x6d6a64)
    mass(p, 0, H, 1, S, b['free'], -1, lambda i, e: i == b['front'], rf=False); roof(p, H, .4, W, eq=2, seed=b['seed']); H3 = 3.7; holes(f, 0, f.L, 0, H, [(.3+i*w+.35, .3+(i+1)*w-.35, 0, H3) for i in range(n)], 'tosh', W, d=.35)
    for i in range(n):
        a, c = .3+i*w+.35, .3+(i+1)*w-.35; op = R.random() < .65 or n == 1
        if not op or lv(): rect(f, a, c, 0, H3, -.2 if not lv() else .05, 'metall', 0x3a3d40 if op else [0x8f979c, 0x2f6da3, 0x4d7a5a][i % 3]); [box(f, a, c, y*.42, y*.42+.05, -.2, -.14, 'metall', 0x70787c) for y in range(1, 9)] if not op and not lv() else 0; continue
        rect(f, a, c, 0, H3, -D, 'tosh', 0x6e6c66); face('tosh', 0x7b7972, f.p(a, 0, -.3), f.p(a, 0, -D), f.p(a, H3, -D), f.p(a, H3, -.3)); face('tosh', 0x7b7972, f.p(c, 0, -D), f.p(c, 0, -.3), f.p(c, H3, -.3), f.p(c, H3, -D)); face('granit', 0x55534f, f.p(a, .04, 0), f.p(c, .04, 0), f.p(c, .04, -D), f.p(a, .04, -D)); face('tosh', 0x8a8880, f.p(a, H3, -D), f.p(c, H3, -D), f.p(c, H3, -.3), f.p(a, H3, -.3))
        box(f, a+.1, a+.6, .05, 1.2, -3, -1.6, 'metall', 0xc4202a, True); [box(f, s, s+.18, 0, 2.6, -3.4, -3.1, 'metall', 0x2a62b0, True) for s in (a+.9, c-1.0)]; [lathe(*f.xz(c-.45, -5.2), [(.2, .05+j*.24), (.33, .05+j*.24), (.33, .27+j*.24), (.2, .27+j*.24)], 10, 'metall', 0x1c1c1c) for j in range(4)]; box(f, a+.5, c-.5, 3.3, 3.38, -3, -2.85, 'yozuv', 0xf6f8ff, True, True)
    text(f, f.L/2, H-.8, .75, 'AVTO SERVIS' if b['sign'].lower() in ('avtoservis', 'servis') else b['sign'].upper(), c1, .08, .12, f.L*.85); s = f.L-.7
    if lv() < 2: [lathe(*f.xz(.8+j*.75, .55), [(.2, .22*i), (.34, .22*i), (.34, .2+.22*i), (.2, .2+.22*i)], 10, 'metall', 0x202020) for j in range(1) for i in range(4)]; sign(f, max(2.4, f.L*.2), H-.2, 3.6, .7, 'MOY ALMASHTIRISH', 0xf0b429, 0x1a1a1a) if f.L > 12 else 0
def yoqilgi(b):
    f = F(0, 0, tuple(b['dir'])); R = random.Random(b['seed']); c1, c2 = R.choice([(0xc4141f, 0x26282c), (0x12864a, 0xf4f4f0), (0xe06a12, 0x26282c)]); H = 5.1
    for s in (-6.2, 6.2):
        for o in (-.6, 3.6): cyl(*f.xz(s, o), .22, 0, H, 10, 'metall', 0xe8e9ea); post(f, s, o, .3)
    box(f, -9, 9, H, H+1.15, -2.6, 5.6, 'metall', 0xf2f3f3, True, True); g4 = [(f.sub(0, 5.6), 9), (F(*f.xz(0, -2.6), (-f.n[0], -f.n[1])), 9), (F(*f.xz(9, 1.5), f.u), 4.1), (F(*f.xz(-9, 1.5), (-f.u[0], -f.u[1])), 4.1)]
    for g, w in g4: box(g, -w-.06, w+.06, H+.1, H+.75, 0, .08, 'metall', c1); box(g, -w-.06, w+.06, H+.75, H+1.05, 0, .06, 'metall', c2)
    text(g4[0][0], 0, H+.18, .5, "YOQILG'I", 0xffffff, .09, .06); [box(f, s-.7, s+.7, H-.06, H, o-.4, o+.4, 'yozuv', 0xffffff, bot=True) for s in (-5, 0, 5) for o in (0, 3)] if lv() < 2 else 0
    for s in (-3.6, 3.6): # kolonkalar
        box(f, s-2, s+2, 0, .18, .7, 2.3, 'tosh', 0xb9b6ae, True); boxc(f, s-2, s+2, .8, 2.2, 1.6)
        for d in (-1.1, 1.1): box(f, s+d-.45, s+d+.45, .18, 1.9, 1.15, 1.85, 'metall', 0xf0f0ee, True); box(f, s+d-.46, s+d+.46, 1.5, 1.9, 1.13, 1.87, 'metall', c1, True); lv() < 2 and [rect(q, -.3, .3, 1.0, 1.4, .01, 'oyna', 0x1a2a22) for q in (F(*f.xz(s+d, 1.87), f.n), F(*f.xz(s+d, 1.13), (-f.n[0], -f.n[1])))]
    g = f.sub(0, -4.2); box(g, -5, 5, 0, 3.4, -3, 0, 'metall', 0xe9ebeb, True); [pane(g, -4.6+i*1.9, -2.8+i*1.9, .3, 2.6, 0x2a2c30, 1, .22, .2) if i != 2 else door(g, -4.6+i*1.9, -2.8+i*1.9, .05, 2.6, 0x2a2c30, .22, .2) for i in range(5)]; box(g, -5.1, 5.1, 2.8, 3.6, -3.1, .25, 'metall', c1, True); text(g, 0, 2.98, .42, "DO'KON", 0xffffff, .26, .05); boxc(g, -5, 5, -3, .1, 3.4)
    t = f.sub(10.4, 5.4); box(t, -.85, .85, 0, 6, -.2, .2, 'metall', c1, True); [(box(q, -.7, .7, y, y+.72, .2, .24, 'yozuv', 0x14171a), text(q, -.32, y+.2, .34, a, 0xffffff, .24, .01), text(q, .3, y+.2, .3, n, 0x7dff8a, .24, .01)) for q in (t, F(t.x, t.z, (-t.n[0], -t.n[1]))) for y, a, n in ((4.2, '80', '8700'), (3.35, '92', '11200'), (2.5, '95', '13500'), (1.65, 'DT', '11900'))]; boxc(t, -.85, .85, -.2, .2, 6)
def restoran(b):
    p = P(b); R = random.Random(b['seed']*3+1); v = R.randrange(4); L2 = max(1, min(3, b['lv'])); H = max(b['h'], 4.4 if L2 == 1 else 8.2); f = Fr(b); c = f.L/2; nm = b['sign'].upper()
    if v == 0: S = st(wall=R.choice([0xe9d6b0, 0xe2c49a, 0xf0e6d0]), trim=0xf6eedb, corn=0xf6eedb, top='arch', bay=3.6, w=1.9, wh=2.7, sill=.5, g=H/L2, fr=0x5a3520, pil=0xf6eedb, seed=b['seed'])
    elif v == 1: S = st(wall=0x5c4030, mat='yogoch', top='glass', bay=2.9, g=H/L2, fr=0x1c1c1e, seed=b['seed'], corn=0x1f1f22, ch=.7, bh=.4, base=0x3a3a3c)
    elif v == 2: S = st(wall=R.choice([0xb8694a, 0xa65a40]), mat='gisht', trim=0xe9dcc4, corn=0xe9dcc4, bay=3.6, w=2, wh=2.2, g=H/L2, fr=0xf0ece2, seed=b['seed'])
    else: S = st(wall=0xf2ead8, trim=0xc98f4e, corn=0x9c5a2c, bay=3.3, w=1.6, wh=2, g=H/L2, fr=0x6b3f22, seed=b['seed'], base=0x9c8c70)
    mass(p, 0, H, L2, S, b['free'], b['front']); w = min(f.L*.8, 12)
    if v == 3 and lv() < 2 and f.L > 8: # milliy ayvon: o'yma ustunlar
        o = 2.6; n = max(2, int(f.L/3)); [lathe(*f.xz(.4+i*(f.L-.8)/n, o-.3), [(.2, 0), (.2, .35), (.11, .5), (.17, .9), (.13, 2.4), (.09, 2.7), (.22, 3.0), (.22, 3.15)], 8, 'yogoch', 0x7a4a26) for i in range(n+1)]; [post(f, .4+i*(f.L-.8)/n, o-.3, .2, 3) for i in range(n+1)]; box(f, 0, f.L, 3.15, 3.5, 0, o, 'yogoch', 0x8a5a32, True, True); rect(f, 0, f.L, 3.18, 3.46, o+.02, 'tosh', 0x2f8fa3)
    elif f.L > 7: awning(f, max(.3, c-w/2), min(f.L-.3, c+w/2), 3.35, 1.7, .55, [0x8a1f24, 0x1f5a3c, 0xb5651d, 0x7a3a1c][b['seed'] % 4], 0xf3ecdc)
    y = H-.2 if L2 == 1 else min(H-1.6, H/L2+.1); (box(f, c-w/2-.2, c+w/2+.2, H-.3, H+1.3, -.2, .3, 'metall', [0x7a1f1f, 0x1f1f22, 0x24402f, 0x5a2f16][v], True), text(f, c, H+.05, .85, nm, 0xffe7b0, .32, .1, w*.94)) if L2 == 1 else sign(f, c, y+(.4 if v != 1 else 0), w, 1.25, nm, [0x7a1f1f, 0x1f1f22, 0x24402f, 0x5a2f16][v], 0xffe7b0, .12)
    [lampost(*f.xz(s, 3.4), 2.6) for s in ((.6, f.L-.6) if f.L > 6 else ())]
def market(b):
    p = P(b); R = random.Random(b['seed']); c1 = R.choice([0x0f8a3c, 0xc4202a, 0xe07a12, 0x1b57a8]); L2 = max(1, min(2, b['lv'])); H = max(b['h'], 4.6); S = st(wall=0xeceae3, mat='metall', trim=None, corn=0xf6f6f2, ground='shop', gcol=0xe2e0d8, g=4, bay=4.4, w=3, wh=1.5, fr=0x2c2e32, seed=b['seed']); mass(p, 0, H, L2, S, b['free'], -1); f = Fr(b)
    for i, e in enumerate(edges(p)): b['free'][i] >= 0 and e.L > 2 and box(e, -.1, e.L+.1, 3.35, 4.4, 0, .35, 'metall', c1)
    nm = b['sign'].upper(); text(f, f.L/2, 3.52, .7, nm if 'MARKET' in nm else nm+' SUPERMARKET', 0xffffff, .37, .08, f.L*.86); L2 > 1 and sign(f, f.L/2, H-1.9, min(f.L*.6, 11), 1.8, nm, 0xffffff, c1, .1)
def mehmonxona(b):
    p = P(b); R = random.Random(b['seed']*11); L2 = max(1, min(6, b['lv'])); H = max(b['h'], 4.6)+(.6 if L2 > 1 else 0); W = R.choice([0xe9d9b8, 0xf0ebe0, 0xd9a882, 0xe0c8a0, 0xcfd6d8]); S = st(wall=W, trim=0xf8f3e6, corn=0xf8f3e6, g=min(4.2, H) if L2 > 1 else H, bay=3.3, w=1.5, wh=1.95, fr=R.choice([0x4a3020, 0xf2f2ee, 0x2a2a2c]), seed=b['seed'], bal=R.choice([0, 2, 3]), balc=0xf0e8d6, pil=R.choice([None, 0xf8f3e6]), acs=.16); mass(p, 0, H, L2, S, b['free'], b['front']); f = Fr(b); c = f.L/2; w = min(4, f.L/2-.4); o = 2.4
    if f.L > 6: [(column(*f.xz(c+s, o-.3), .22, 0, 3.3, 'tosh', 0xf8f3e6), post(f, c+s, o-.3, .3)) for s in (-w+.3, w-.3)]; box(f, c-w, c+w, 3.3, 3.9, 0, o, 'tosh', 0xf8f3e6, bot=True); text(f, c, 3.42, .34, 'MEHMONXONA', 0x7a4a1e, o+.02, .05, w*1.8); box(f, c-w, c+w, 0, .15, 0, o, 'granit', 0x9c8c80)
    nm = b['sign'].upper(); text(f, c, H+.85 if L2 > 1 else H-.95, 1.15 if L2 > 1 else .6, nm, R.choice([0x7a1f1f, 0x1b4f9a, 0x8a6a1c]), -.2 if L2 > 1 else .16, .12, f.L*.8)

# ---------- yig'ish va eksport ----------
def flush(name):
    obs = []
    for m, (V, FC, C) in ACC.items():
        me = bpy.data.meshes.new(name); me.from_pydata([(v[0], -v[2], v[1]) for v in V], [], FC); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); i = 0; buf = []
        for f, c in zip(FC, C): buf.extend((c[0], c[1], c[2], 1)*len(f))
        ca.data.foreach_set('color', buf); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(180 if m == 'bronza' else 46))
        mt = bpy.data.materials.get('m_'+m)
        if not mt:
            mt = bpy.data.materials.new('m_'+m); mt.use_nodes = True; bs = mt.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value, bs.inputs['Metallic'].default_value = MAT[m]; mt.use_backface_culling = True; vc = mt.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; mt.node_tree.links.new(vc.outputs[0], bs.inputs['Base Color'])
        me.materials.append(mt); o = bpy.data.objects.new(f'{name}_{m}', me); bpy.context.scene.collection.objects.link(o); obs.append(o)
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e); [setattr(o, 'parent', e) for o in obs]; n = sum(len(o.data.polygons) for o in obs); ACC.clear(); return e, n
data = json.load(open(os.path.join(ROOT, 'data', 'bino-kirish.json'), encoding='utf8')); MF = os.path.join(OUT, 'manifest.json'); man = json.load(open(MF, encoding='utf8')) if os.path.exists(MF) and args else {}
for b in data:
    if args and not any(b['id'] == a or b['gen'] == a for a in args): continue
    bpy.ops.wm.read_factory_settings(use_empty=True); TXT.clear(); tr = []; extra = None
    for l in (0, 1, 2):
        kit.LV = l; kit.COL.clear(); kit.DECK.clear(); random.seed(b['seed']); globals()[b['gen']](b); ys = [v[1] for a in ACC.values() for v in a[0]]; rr = max(math.hypot(v[0], v[2]) for a in ACC.values() for v in a[0])
        if l == 0: extra = ([[round(q, 2) if not isinstance(q, str) else q for q in c] for c in kit.COL], [[round(q, 2) for q in d] for d in kit.DECK], round(max(ys), 1), round(rr, 1))
        tr.append(flush('LOD%d' % l)[1])
    fn = os.path.join(OUT, b['id']+'.glb'); bpy.ops.export_scene.gltf(filepath=fn, export_format='GLB', export_yup=True, export_texcoords=False, export_vertex_color='ACTIVE', export_apply=False, export_animations=False, export_extras=False, export_cameras=False, export_lights=False)
    man[b['id']] = dict(tris=tr, h=extra[2], r=extra[3], col=extra[0], deck=extra[1], kb=os.path.getsize(fn)//1024); print('BINO', b['id'], tr, os.path.getsize(fn)//1024, 'KB', flush=True)
json.dump(man, open(MF, 'w'), separators=(',', ':'))
