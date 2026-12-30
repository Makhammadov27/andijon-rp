# Bino yasash asboblari: haqiqiy kontur (OSM) atrofida deraza, eshik, arka, ustun, karniz, yozuv.
# Koordinata: x sharq, y tepa, z janub (o'yindagi bilan bir xil), metr. LV = LOD darajasi 0/1/2.
import bpy, bmesh, math, random
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
LV = 0; ACC = {}; COL = []; DECK = []; TXT = {}; FONT = [None]; pi = math.pi
MAT = {'tosh': (.8, 0), 'gisht': (.88, 0), 'metall': (.42, .35), 'oyna': (.06, .1), 'yozuv': (.45, 0), 'tom': (.9, 0), 'yashil': (.95, 0), 'bronza': (.36, .75), 'granit': (.25, 0), 'yogoch': (.6, 0)}
def lin(h):
    if isinstance(h, tuple): return h
    return tuple(((c/255+.055)/1.055)**2.4 if c > 10 else c/255/12.92 for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255))
def k(c, f): c = lin(c); return tuple(min(1, v*f) for v in c)
def mix(a, b, t): a, b = lin(a), lin(b); return tuple(x+(y-x)*t for x, y in zip(a, b))
def face(mat, col, *p):
    v, f, c = ACC.setdefault(mat, ([], [], [])); n = len(v); v.extend(p); f.append(tuple(range(n, n+len(p)))); c.append(lin(col))
class F: # fasad ramkasi: s o'ngga, y tepaga, o tashqariga
    def __init__(s, x, z, n, L=0): s.x, s.z, s.n, s.u, s.L = x, z, n, (n[1], -n[0]), L
    def p(f, s, y, o=0): return (f.x+f.u[0]*s+f.n[0]*o, y, f.z+f.u[1]*s+f.n[1]*o)
    def xz(f, s, o=0): q = f.p(s, 0, o); return (q[0], q[2])
    def sub(f, s, o=0, n=None, L=0): q = f.xz(s, o); return F(q[0], q[1], n or f.n, L)
    def side(f, s, o, d): return F(*f.xz(s, o), (f.u[0]*d, f.u[1]*d)) # d=1: o'ng yonbosh tomonga qaragan ramka
def rect(f, s0, s1, y0, y1, o, mat, col): face(mat, col, f.p(s0, y0, o), f.p(s1, y0, o), f.p(s1, y1, o), f.p(s0, y1, o))
def box(f, s0, s1, y0, y1, o0, o1, mat, col, back=False, bot=None):
    face(mat, col, f.p(s0, y0, o1), f.p(s1, y0, o1), f.p(s1, y1, o1), f.p(s0, y1, o1)); face(mat, col, f.p(s1, y0, o1), f.p(s1, y0, o0), f.p(s1, y1, o0), f.p(s1, y1, o1)); face(mat, col, f.p(s0, y0, o0), f.p(s0, y0, o1), f.p(s0, y1, o1), f.p(s0, y1, o0)); face(mat, col, f.p(s0, y1, o1), f.p(s1, y1, o1), f.p(s1, y1, o0), f.p(s0, y1, o0))
    if back: face(mat, col, f.p(s1, y0, o0), f.p(s0, y0, o0), f.p(s0, y1, o0), f.p(s1, y1, o0))
    if bot if bot is not None else y0 > .3: face(mat, k(col, .75), f.p(s0, y0, o0), f.p(s1, y0, o0), f.p(s1, y0, o1), f.p(s0, y0, o1))
def lathe(x, z, prof, n, mat, col, a0=0, a1=2*pi, sx=1, sz=1):
    n = max(6, n if LV == 0 else n*2//3 if LV == 1 else n//2); full = a1-a0 > 6.2
    P = lambda r, y, i: (x+math.cos(a0+(a1-a0)*i/n)*r*sx, y, z+math.sin(a0+(a1-a0)*i/n)*r*sz)
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        for i in range(n):
            q = [P(r0, y0, i+1), P(r0, y0, i), P(r1, y1, i), P(r1, y1, i+1)]
            if r0 < 1e-4: q = q[1:]
            elif r1 < 1e-4: q = q[:3]
            face(mat, col, *q)
def cyl(x, z, r, y0, y1, n, mat, col, r1=None, cap=True): r1 = r if r1 is None else r1; lathe(x, z, [(r, y0), (r1, y1)]+([(0, y1)] if cap else []), n, mat, col)
def ico(x, y, z, r, mat, col, n=8, sq=1): lathe(x, z, [(0 if i in (0, n//2+1) else math.sin(pi*i/(n//2+1))*r, y-math.cos(pi*i/(n//2+1))*r*sq) for i in range(n//2+2)], n, mat, col)
def beam(a, b, w, mat, col, h=None): # ikki nuqta orasidagi to'sin
    a, b = Vector(a), Vector(b); d = (b-a).normalized(); up = Vector((0, 1, 0)) if abs(d.y) < .95 else Vector((1, 0, 0)); r = d.cross(up).normalized()*w/2; t = r.cross(d).normalized()*(h or w)/2; q = [r+t, -r+t, -r-t, r-t]
    for i in range(4): m, n = q[i], q[(i+1) % 4]; face(mat, col, tuple(a+n), tuple(a+m), tuple(b+m), tuple(b+n))
    face(mat, col, *[tuple(b+v) for v in q]); face(mat, col, *[tuple(a+v) for v in q[::-1]])
def slab(poly, y, mat, col, up=True):
    P = [Vector((p[0], p[1], 0)) for p in poly]
    for t in tessellate_polygon([P]):
        a, b, c = (poly[i] for i in t); s = (b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]); q = (a, b, c) if (s > 0) == up else (a, c, b); face(mat, col, *[(v[0], y, v[1]) for v in q])
def edges(poly): # tashqi normal (dz,-dx); ramka b nuqtadan boshlanadi: chapdan o'ngga
    out = []
    for i, a in enumerate(poly): b = poly[(i+1) % len(poly)]; l = math.hypot(b[0]-a[0], b[1]-a[1]) or 1e-6; out.append(F(b[0], b[1], ((b[1]-a[1])/l, -(b[0]-a[0])/l), l))
    return out
def inset(poly, d):
    E = edges(poly); n = len(poly); out = []
    for i in range(n): # i-uch: i-1 va i qirralar kesishishi
        p, q = E[i-1], E[i]; den = p.n[0]*q.n[1]-p.n[1]*q.n[0]
        c1 = p.n[0]*poly[i][0]+p.n[1]*poly[i][1]-d; c2 = q.n[0]*poly[i][0]+q.n[1]*poly[i][1]-d
        if abs(den) < .12: m = (p.n[0]+q.n[0], p.n[1]+q.n[1]); l = math.hypot(*m) or 1; out.append((poly[i][0]-m[0]/l*d, poly[i][1]-m[1]/l*d))
        else: out.append(((c1*q.n[1]-c2*p.n[1])/den, (p.n[0]*c2-q.n[0]*c1)/den))
    return out
def rp(f, s0, s1, o0, o1): return [f.xz(s1, o1), f.xz(s0, o1), f.xz(s0, o0), f.xz(s1, o0)] # 0-qirra = old tomoni
# ---------- yozuv ----------
def glyphs(t, font):
    key = (t, font)
    if key in TXT: return TXT[key]
    if font not in FONT: FONT.append(font)
    c = bpy.data.curves.new('t', 'FONT'); c.font = bpy.data.fonts.load('C:/Windows/Fonts/'+font, check_existing=True); c.body = t; c.size = 1/.716; c.resolution_u = 2; c.fill_mode = 'FRONT'
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V = [tuple(v.co) for v in m.vertices]; T = [tuple(p.vertices) for p in m.polygons]; ec = {}
    for p in T:
        for a, b in zip(p, p[1:]+p[:1]): ec[(a, b)] = 1
    B = [e for e in ec if (e[1], e[0]) not in ec]; up = sum((V[p[1]][0]-V[p[0]][0])*(V[p[2]][1]-V[p[0]][1])-(V[p[2]][0]-V[p[0]][0])*(V[p[1]][1]-V[p[0]][1]) for p in T) > 0
    o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear(); bpy.data.objects.remove(o); x0 = min((v[0] for v in V), default=0); x1 = max((v[0] for v in V), default=0); TXT[key] = (V, T, B, up, x0, x1); return TXT[key]
def text(f, s, y, h, t, col, o=.05, d=.08, maxw=None, mat='yozuv', font='arialbd.ttf', side=None, lod=1):
    if LV > lod or not t: return 0
    V, T, B, up, x0, x1 = glyphs(t, font); w = (x1-x0)*h
    if maxw and w > maxw: h *= maxw/w; w = maxw
    q = lambda v, e: f.p(s-w/2+(v[0]-x0)*h, y+v[1]*h, o+e)
    if d > .03 and LV == 0:
        sc = side or k(col, .55)
        for a, b in B:
            if not up: a, b = b, a
            face('metall', sc, q(V[a], 0), q(V[b], 0), q(V[b], d), q(V[a], d))
    for p in T: p = p if up else p[::-1]; face(mat, col, *[q(V[i], d) for i in p])
    return w
def arctext(cx, cz, r, a, y, h, t, col, font='arialbd.ttf', d=.1): # silindr bo'ylab yozuv; a = o'rtasining burchagi
    if LV > 1: return
    ws = [(glyphs(c, font)[5]-glyphs(c, font)[4])*h if c != ' ' else h*.45 for c in t]; g = h*.16; W = sum(ws)+g*(len(t)-1); s = -W/2
    for c, w in zip(t, ws): b = a-(s+w/2)/r; f = F(cx+math.cos(b)*r, cz+math.sin(b)*r, (math.cos(b), math.sin(b))); text(f, 0, y, h, c, col, .02, d, font=font); s += w+g
# ---------- fasad bo'laklari ----------
GL = [0x1d2a33, 0x24343f, 0x18232b]
def holes(f, s0, s1, y0, y1, H, mat, col, o=0, d=.2, rev=None): # to'rtburchak teshikli devor
    if LV or not H: return rect(f, s0, s1, y0, y1, o, mat, col)
    xs = sorted({round(v, 3) for v in [s0, s1]+[h[0] for h in H]+[h[1] for h in H]})
    for a, b in zip(xs, xs[1:]):
        m = (a+b)/2; y = y0
        for h in sorted([h for h in H if h[0] < m < h[1]], key=lambda h: h[2]):
            if h[2] > y+.001: rect(f, a, b, y, h[2], o, mat, col)
            y = h[3]
        if y1 > y+.001: rect(f, a, b, y, y1, o, mat, col)
    rv = rev or k(col, .8)
    for a, b, c, e in H:
        face(mat, rv, f.p(a, c, o), f.p(a, c, o-d), f.p(a, e, o-d), f.p(a, e, o)); face(mat, rv, f.p(b, c, o-d), f.p(b, c, o), f.p(b, e, o), f.p(b, e, o-d)); face(mat, k(rv, .8), f.p(a, e, o-d), f.p(b, e, o-d), f.p(b, e, o), f.p(a, e, o)); face(mat, k(rv, 1.1), f.p(a, c, o), f.p(b, c, o), f.p(b, c, o-d), f.p(a, c, o-d))
def pane(f, a, b, c, e, fr, nx=2, o=0, d=.2, ny=0, gl=None, sill=None, tw=.07): # oyna + rom
    if LV: rect(f, a, b, c, e, o+.03*(2-LV)+.02, 'oyna', gl or GL[0]); [rect(f, a+(b-a)*i/nx-.05, a+(b-a)*i/nx+.05, c, e, o+.08, 'metall', fr) for i in range(1, nx)] if LV == 1 else 0; return
    g = o-d+.05; rect(f, a, b, c, e, g, 'oyna', gl or random.choice(GL)); q = g+.05; t = tw
    if random.random() < .35: w = (b-a)*random.uniform(.2, .42); s = a if random.random() < .5 else b-w; rect(f, s, s+w, c, e, g+.012, 'oyna', 0x8f8b80)
    rect(f, a, a+t, c, e, q, 'metall', fr); rect(f, b-t, b, c, e, q, 'metall', fr); rect(f, a+t, b-t, c, c+t, q, 'metall', fr); rect(f, a+t, b-t, e-t, e, q, 'metall', fr)
    for i in range(1, nx): s = a+(b-a)*i/nx; rect(f, s-t/2, s+t/2, c+t, e-t, q, 'metall', fr)
    for i in range(1, ny+1): y = c+(e-c)*i/(ny+1); rect(f, a+t, b-t, y-t/2, y+t/2, q-.004, 'metall', fr)
    if sill: box(f, a-.08, b+.08, c-.09, c, o-.02, o+.12, 'tosh', sill)
def door(f, a, b, y0, y1, fr=0x3a3f44, o=0, d=.25, gl=None, nx=2):
    if LV: return rect(f, a, b, y0, y1, o+.05, 'oyna', gl or GL[0])
    pane(f, a, b, y0, y1, fr, nx, o, d, 0, gl, tw=.1); g = o-d+.12
    for i in range(1, nx, 2):
        m = a+(b-a)*i/nx
        for s in (-.16, .11): box(f, m+s, m+s+.05, y0+.8, y0+1.45, g, g+.05, 'metall', 0xc8ccd0, True)
def arch(f, s0, s1, y0, y1, a, b, yb, ys, mat, col, o=0, d=.25, fr=None, gl=None, nx=2, rise=None, back=None, trim=None): # arkali teshik; ys = arka boshlanishi
    r = (b-a)/2; m = (a+b)/2; R = r if rise is None else rise; n = [12, 7, 4][LV]; A = [(m-math.cos(pi*i/n)*r, ys+math.sin(pi*i/n)*R) for i in range(n+1)]
    if yb > y0: rect(f, a, b, y0, yb, o, mat, col)
    if a > s0: rect(f, s0, a, y0, y1, o, mat, col)
    if s1 > b: rect(f, b, s1, y0, y1, o, mat, col)
    for p, q in zip(A, A[1:]): face(mat, col, f.p(p[0], p[1], o), f.p(q[0], q[1], o), f.p(q[0], y1, o), f.p(p[0], y1, o))
    out = [(a, yb)]+A+[(b, yb)]; rv = k(col, .8)
    if LV < 2 or d > .6:
        for p, q in zip(out, out[1:]): face(mat, rv, f.p(p[0], p[1], o), f.p(p[0], p[1], o-d), f.p(q[0], q[1], o-d), f.p(q[0], q[1], o))
    if fr is not None:
        g = o-d+.04; face('oyna', gl or GL[0], *[f.p(p[0], p[1], g) for p in ([(a, yb), (b, yb)]+A[::-1])])
        if LV < 2:
            t = .09
            for i in range(1, nx): s = a+(b-a)*i/nx; rect(f, s-t/2, s+t/2, yb, ys+math.sqrt(max(0, 1-((s-m)/r)**2))*R, g+.04, 'metall', fr)
            rect(f, a, b, ys-t/2, ys+t/2, g+.045, 'metall', fr)
            for y in ([yb+(ys-yb)*.5] if ys-yb > 3 and LV == 0 else []): rect(f, a, b, y-t/2, y+t/2, g+.045, 'metall', fr)
    elif back is not None: face(mat, back, *[f.p(p[0], p[1], o-d) for p in ([(a, yb), (b, yb)]+A[::-1])])
    if trim and LV == 0:
        for (p, q) in zip(A, A[1:]): e = lambda v: (m+(v[0]-m)*(1+.22/r), ys+(v[1]-ys)*(1+.22/R)); P, Q = e(p), e(q); face(mat, trim, f.p(p[0], p[1], o+.06), f.p(q[0], q[1], o+.06), f.p(Q[0], Q[1], o+.06), f.p(P[0], P[1], o+.06)); face(mat, k(trim, .8), f.p(P[0], P[1], o+.06), f.p(Q[0], Q[1], o+.06), f.p(Q[0], Q[1], o), f.p(P[0], P[1], o))
def cornice(f, s0, s1, y, h, o, mat, col, steps=3):
    if LV == 2: return box(f, s0-o*.6, s1+o*.6, y, y+h, 0, o*.7, mat, col)
    if LV: steps = 1
    for i in range(steps): e = o*(i+1)/steps; box(f, s0-e, s1+e, y+h*i/steps, y+h*(i+1)/steps, 0, e, mat, col)
def column(x, z, r, y0, y1, mat, col, cap=True, n=12): 
    if LV == 2: return cyl(x, z, r, y0, y1, 6, mat, col, cap=False)
    H = y1-y0; lathe(x, z, [(r*1.35, y0), (r*1.35, y0+r*.5), (r*1.08, y0+r*.9), (r, y0+r*1.1), (r*.88, y1-r*1.5), (r*1.05, y1-r*1.3), (r*1.4, y1-r*.45), (r*1.4, y1)] if cap else [(r, y0), (r, y1)], n, mat, col)
def ac(f, s, y, o=0):
    if LV: return
    box(f, s-.42, s+.42, y, y+.58, o+.06, o+.36, 'metall', 0xe6e6e0, bot=True); lathe_f(f, s-.12, y+.29, o+.365, .2)
def lathe_f(f, s, y, o, r, col=0x2c2e30, mat='metall', n=9): face(mat, col, *[f.p(s+math.cos(2*pi*i/n)*r, y+math.sin(2*pi*i/n)*r, o) for i in range(n)])
def disc(f, s, y, o, r, col, mat='metall', n=20, d=0):
    if LV == 2: n = 8
    P = [(s+math.cos(2*pi*i/n)*r, y+math.sin(2*pi*i/n)*r) for i in range(n)]; face(mat, col, *[f.p(a, b, o+d) for a, b in P])
    if d: [face(mat, k(col, .7), f.p(*P[i], o), f.p(*P[(i+1) % n], o), f.p(*P[(i+1) % n], o+d), f.p(*P[i], o+d)) for i in range(n)]
def rail(f, s0, s1, y, h, o, col, step=.16): # panjara
    if LV == 2: return
    for q in (y+h, y+.08): box(f, s0, s1, q-.04, q, o-.03, o+.03, 'metall', col, True)
    if LV: return
    n = max(1, int((s1-s0)/step))
    for i in range(n+1): s = s0+(s1-s0)*i/n; rect(f, s-.015, s+.015, y+.08, y+h-.04, o, 'metall', col); face('metall', col, f.p(s+.015, y+.08, o-.005), f.p(s-.015, y+.08, o-.005), f.p(s-.015, y+h-.04, o-.005), f.p(s+.015, y+h-.04, o-.005))
def baluster(f, s0, s1, y, h, o, col):
    if LV == 2: return
    box(f, s0, s1, y+h-.12, y+h, o-.12, o+.12, 'tosh', col, True, True); box(f, s0, s1, y, y+.1, o-.12, o+.12, 'tosh', col, True)
    if LV: return
    n = max(1, int((s1-s0)/.3)); 
    for i in range(n): x, z = f.xz(s0+(i+.5)*(s1-s0)/n, o); lathe(x, z, [(.05, y+.1), (.085, y+.1+h*.25), (.045, y+h*.55), (.06, y+h-.12)], 6, 'tosh', col)
def sign(f, s, y, w, h, t, bg, fg=0xffffff, o=.08, d=.16, font='arialbd.ttf', fill=.62):
    box(f, s-w/2, s+w/2, y, y+h, o, o+d, 'metall', bg, bot=True); text(f, s, y+h*(1-fill)/2, h*fill, t, fg, o+d, .05 if LV == 0 else .02, w*.92, font=font)
def steps(f, s0, s1, n, o, col, h=.15, t=.32, mat='granit', walk=True): # kirish zinasi
    for i in range(n if LV < 2 else 1): box(f, s0-(n-1-i)*.0, s1, 0, h*(n-i), o, o+t*(i+1), mat, k(col, 1-.04*(i % 2)), bot=False)
def awning(f, s0, s1, y, dp, dr, c1, c2=None, o=.05):
    n = max(1, int((s1-s0)/.6)) if c2 is not None and LV == 0 else 1
    for i in range(n):
        a, b = s0+(s1-s0)*i/n, s0+(s1-s0)*(i+1)/n; c = c1 if i % 2 == 0 or c2 is None else c2
        face('yozuv', c, f.p(a, y-dr, o+dp), f.p(b, y-dr, o+dp), f.p(b, y, o), f.p(a, y, o)); face('yozuv', k(c, .5), f.p(b, y-dr-.01, o+dp), f.p(a, y-dr-.01, o+dp), f.p(a, y-.01, o), f.p(b, y-.01, o)); face('yozuv', k(c, .85), f.p(a, y-dr-.25, o+dp), f.p(b, y-dr-.25, o+dp), f.p(b, y-dr, o+dp), f.p(a, y-dr, o+dp))
def flowers(f, s0, s1, o, col=0xb3202c, y=0, w=.5):
    box(f, s0, s1, y, y+.42, o, o+w, 'tosh', 0x8f8a80, True)
    if LV == 2: return
    for i in range(int((s1-s0)/.42)+1):
        x, z = f.xz(s0+.2+i*.42, o+w/2)
        if s0+.2+i*.42 < s1: ico(x, y+.55, z, .27, 'yashil', [col, 0x3f6b2c, col][i % 3], 6)
def tree(x, z, h, col=0x4a7034): cyl(x, z, .1, 0, h*.35, 6, 'yogoch', 0xd8d4c8); [ico(x+a, h*b, z+c, h*.22, 'yashil', k(col, e), 8) for a, b, c, e in ((0, .55, 0, 1), (.35, .72, .2, 1.15), (-.3, .75, -.25, .9))]
def dome(x, z, y, r, col, n=20, sq=1.05, drum=1.2, dc=0xe6dcc4, mat='metall'):
    lathe(x, z, [(r*1.02, y), (r*1.02, y+drum)], n, 'tosh', dc); lathe(x, z, [(r*1.08, y+drum), (r*1.08, y+drum+.15), (r, y+drum+.15)], n, 'tosh', k(dc, .92)); m = [9, 5, 3][LV]
    lathe(x, z, [(r*(1.0+.06*math.sin(pi*min(1, i/m*1.6)))*math.cos(pi/2*i/m) if i < m else 0, y+drum+.15+math.sin(pi/2*i/m)*r*sq) for i in range(m+1)], n, mat, col); t = y+drum+.15+r*sq; cyl(x, z, .06, t-.1, t+1.1, 6, 'metall', 0xd9b24a, .02); ico(x, t+.35, z, .16, 'metall', 0xd9b24a, 6)
# ---------- tom ----------
def roof(poly, y, par=.8, col=0xd8d2c6, rc=0x9c978d, mat='tosh', eq=3, seed=0, pw=.25, cap=None):
    q = inset(poly, pw) if par else poly
    if par:
        if LV < 2:
            for e, i in zip(edges(poly), range(len(poly))): a, b = q[(i+1) % len(q)], q[i]; f = e; A, B = f.p(0, y+par), f.p(f.L, y+par); face(mat, cap or col, A, B, (b[0], y+par, b[1]), (a[0], y+par, a[1])); face(mat, k(col, .8), (b[0], y, b[1]), (a[0], y, a[1]), (a[0], y+par, a[1]), (b[0], y+par, b[1]))
        for e in edges(poly): rect(e, 0, e.L, y, y+par, 0, mat, col)
    slab(q, y if LV < 2 else y+par, 'tom', rc)
    if LV < 2 and eq: # tomdagi uskunalar
        R = random.Random(seed+5); xs = [p[0] for p in poly]; zs = [p[1] for p in poly]; n = 0; T = 0; g = F(0, 0, edges(poly)[0].n)
        ins = lambda x, z: sum(((a[1] > z) != (b[1] > z)) and x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0] for a, b in zip(poly, poly[1:]+poly[:1])) % 2
        while n < eq and T < 60:
            T += 1; x, z = R.uniform(min(xs), max(xs)), R.uniform(min(zs), max(zs))
            if not all(ins(x+a, z+b) for a in (-2, 2) for b in (-2, 2)): continue
            f = F(x, z, g.n); n += 1; t = R.random()
            if t < .55: box(f, -.9, .9, y, y+1.1, -.6, .6, 'metall', 0xcfcfc9, True); disc(f, -.35, y+.6, .61, .35, 0x3a3c3e, n=10)
            elif t < .8: cyl(x, z, .75, y+.4, y+1.9, 12, 'metall', R.choice([0x2f6fa8, 0xe8e8e4, 0x2d3034])); [box(f, a-.06, a+.06, y, y+.4, b-.06, b+.06, 'metall', 0x777777, True) for a in (-.5, .5) for b in (-.5, .5)]
            else: box(f, -1.6, 1.6, y, y+2.2, -1.3, 1.3, mat, k(col, .95), True); rect(f, -.45, .45, y, y+1.95, 1.32, 'metall', 0x6b5a48)
# ---------- umumiy bino: har qirraga oraliqlar bo'yicha deraza ----------
def st(**o): 
    d = dict(wall=0xe9dcc0, mat='tosh', base=0x8b8378, bh=.7, bmat='granit', g=3.6, fl=3.3, bay=3.4, w=1.5, wh=1.75, sill=.85, fr=0x4a3526, nx=2, ny=0, trim=None, pil=None, pw=.45, corn=None, ch=.5, co=.4, band=None, ground='same', gcol=None, par=.8, rc=0x9c978d, eq=3, acs=.08, top='rect', bal=0, balc=0xd8d2c6, seed=1, skip=(), glass=None, blank=None); d.update(o); return type('S', (), d)
def facade(f, L, y0, H, lv, S, front=False, hook=None):
    if L < .4: rect(f, 0, L, y0, H, 0, S.mat, S.wall); 
    if L < .4: return
    R = random.Random(int(S.seed*977+L*31+f.x*7)); random.seed(int(L*13+f.z*5)); n = max(1, round(L/S.bay)) if L > 1.7 else 0; b = L/max(1, n); hs = []; fh = (H-y0-S.g)/max(1, lv-1) if lv > 1 else 0
    fl = [(y0, S.g if lv > 1 else H-y0)]+[(y0+S.g+fh*i, fh) for i in range(lv-1)]; y1 = H; ys = y0
    if S.ground in ('shop', 'arcade', 'bays') and n: # birinchi qavat alohida
        g = S.g if lv > 1 else min(S.g, H-y0); gc = S.gcol or S.wall; ys = y0+g; rest = fl[1:]; m = max(1, round(L/(5 if S.ground == 'shop' else 4.2))); B = L/m
        for i in range(m):
            a, c = i*B, (i+1)*B
            if S.ground == 'shop': holes(f, a, c, y0, ys, [(a+.3, c-.3, y0+.35, ys-.75)], S.mat, gc, 0, .3); (door(f, a+B/2-1, a+B/2+1, y0+.35, ys-.75, S.fr, d=.3), pane(f, a+.3, a+B/2-1, y0+.35, ys-.75, S.fr, 1, d=.3), pane(f, a+B/2+1, c-.3, y0+.35, ys-.75, S.fr, 1, d=.3)) if i % 2 == 0 else pane(f, a+.3, c-.3, y0+.35, ys-.75, S.fr, 3, d=.3)
            elif S.ground == 'arcade': arch(f, a, c, y0, ys, a+.55, c-.55, y0, ys-.6-min(B/2-.55, 1.4), S.mat, gc, 0, .5, S.fr, nx=3, rise=min(B/2-.55, 1.4), trim=S.trim)
        if lv > 1: cornice(f, 0, L, ys-.3, .3, .2, S.mat, S.trim or k(gc, .92), 2)
    else: rest = fl
    for j, (y, h) in enumerate(rest):
        J = j+(1 if rest is not fl else 0)
        for i in range(n):
            if (i, J) in S.skip or L < 1.75: continue
            m = (i+.5)*b; w = min(S.w, b-.5); a, e = y+S.sill, y+min(S.sill+S.wh, h-.35); a, e = (max(a, S.bh+.3), max(e, S.bh+1.7)) if J == 0 and S.top != 'glass' and y0 < .3 else (a, e)
            if S.top == 'strip': w = b-.5
            if S.top == 'glass': w, a, e = b-.12, y+.12, y+h-.45
            if S.bal and i % S.bal == 1 and J > 0: a = y+.15; w = min(b-.5, 2.2)
            if front and J == 0 and i == n//2 and S.top != 'arch': a = y+.1; w = min(2, b-.4)
            hs.append((m-w/2, m+w/2, a, e, i, J))
    if S.top == 'arch' and hs:
        done = {}
        for h in hs: done.setdefault(h[5], []).append(h)
        for j, (y, h) in enumerate(rest):
            row = done.get(j+(1 if rest is not fl else 0)); top = y+h if j < len(rest)-1 else H
            if not row: rect(f, 0, L, y, top, 0, S.mat, S.wall); continue
            for q in row: i = q[4]; w = q[1]-q[0]; arch(f, i*b, (i+1)*b, y, top, q[0], q[1], q[2], q[3]-w/2, S.mat, S.wall, 0, .25, S.fr, nx=S.nx, trim=S.trim)
    else:
        holes(f, 0, L, ys, y1, [h[:4] for h in hs], S.mat, S.wall)
        for a, e, c, d, i, J in hs:
            if front and J == 0 and i == n//2 and S.ground == 'same': door(f, a, e, c, d, S.fr); continue
            pane(f, a, e, c, d, S.fr, S.nx if e-a < 2.6 else S.nx+1, ny=S.ny, gl=S.glass, sill=None if S.top == 'glass' else (S.trim or k(S.wall, .95)))
            if S.trim and LV == 0 and S.top != 'glass': t = .14; [box(f, *q, 0, .07, S.mat, S.trim) for q in ((a-t, a, c, d), (e, e+t, c, d), (a-t-.05, e+t+.05, d, d+t*1.3))]
            if S.bal and i % S.bal == 1 and J > 0: box(f, a-.3, e+.3, c-.2, c-.05, 0, 1.05, S.mat, S.balc, bot=True); (rail if S.bal < 9 else rail)(f, a-.3, e+.3, c-.05, 1.05, 1.0, 0x2e3236, .14)
            elif R.random() < S.acs and J >= 0: ac(f, e+.05 if e+.6 < L else a-.05, c-.55 if c-.55 > y0+2 else c+.2)
    if S.bh and y0 < .3 and S.ground != 'arcade' and L > .6: box(f, 0, L, 0, S.bh if not front else S.bh*.5, 0, .06, S.bmat, S.base)
    if S.pil is not None and LV < 2 and n > 0:
        for i in range(n+1): s = max(S.pw/2, min(L-S.pw/2, i*b)); box(f, s-S.pw/2, s+S.pw/2, ys, H, 0, .16, S.mat, S.pil)
    if S.band is not None and lv > 1:
        for y, h in fl[1:]: box(f, 0, L, y-.16, y+.12, 0, .09, S.mat, S.band)
    if S.corn is not None: cornice(f, 0, L, H-S.ch, S.ch, S.co, S.mat, S.corn)
def mass(poly, y0, H, lv, S, free=None, front=0, hook=None, rf=True, plain=()):
    for i, f in enumerate(edges(poly)):
        if hook and hook(i, f): continue
        if (free and free[i] < 0) or i in plain: rect(f, 0, f.L, y0, H, 0, S.mat, k(S.wall, .93)); continue
        facade(f, f.L, y0, H, lv, S, i == front)
    if rf: roof(poly, H, S.par, S.corn if S.corn is not None else S.wall, S.rc, S.mat, S.eq, S.seed)
