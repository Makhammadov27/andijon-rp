# Eski shaharning taniqli binolari: Wikimedia Commons suratlari, ko'cha panoramasi va sun'iy yo'ldoshdan
# ko'rilgan shakl. bino.py shu yerdan oladi. Ramka va yordamchilar: kit.py, surat.py.
import math, random
import kit
from kit import *
from surat import P, Fr, lv, post, boxc, stairs, terrace, glaze, archface, ribdome

GISHT, GISHT2, GOCH, TILLA = 0xd2bb8a, 0xb89c68, 0xe2d2a8, 0x8a5a2e # och g'isht, soyasi, bo'rtiq, yog'och
KOK, KOK2, FIR = 0x1f5f9a, 0x2c86b0, 0x2a8f9c # koshin ranglari

def up(mat, col, *q): # doim tepaga qaragan yuza
    (ax, ay, az), (bx, by, bz), (cx, cy, cz) = q[:3]
    face(mat, col, *(q if (bz-az)*(cx-ax)-(bx-ax)*(cz-az) > 0 else q[::-1]))
def nishab(p, y, h, col, d=.5, mat='metall', yon=GISHT, ym='tosh'): # to'rt burchakli binoning ikki nishabli tomi, uzun tomoni bo'ylab
    q = inset(p, -d); L = [math.dist(q[i], q[(i+1) % 4]) for i in range(4)]; i = 0 if L[0]+L[2] > L[1]+L[3] else 1
    a, b, c, e = (q[(i+j) % 4] for j in range(4)); m = lambda u, v: ((u[0]+v[0])/2, y+h, (u[1]+v[1])/2); t = lambda u: (u[0], y, u[1]); r0, r1 = m(e, a), m(b, c)
    up(mat, col, t(a), t(b), r1, r0); up(mat, k(col, .93), t(c), t(e), r0, r1)
    for u, v, r, w in ((b, c, r1, r0), (e, a, r0, r1)): # yon uchburchak tashqariga qaraydi
        A, B = t(u), t(v); tash = -(B[2]-A[2])*(r[0]-w[0])+(B[0]-A[0])*(r[2]-w[2]); face(ym, yon, *((A, B, r) if tash < 0 else (B, A, r)))
    slab(q, y, 'yogoch', TILLA, False)
    if lv() == 0: # tunuka choklari
        n = max(2, int(math.dist(a, b)/3)); w = lambda u, v, s: tuple(u[j]+(v[j]-u[j])*s for j in range(3))
        for s in [j/n for j in range(1, n)]:
            for u, v, r, z in ((t(a), t(b), r0, r1), (t(e), t(c), r0, r1)): g, h0 = w(u, v, s), w(r, z, s); beam((g[0], g[1]+.03, g[2]), (h0[0], h0[1]+.03, h0[2]), .07, mat, k(col, .8))
def tokcha(f, s0, s1, y0, y1, n, w, col=GISHT, back=0x3a4a4c, mat='gisht', oyna=True, tr=GOCH): # bir qator uchli arkali deraza
    B = (s1-s0)/max(1, n); h = y1-y0; rise = min(w*.62, h*.36)
    for i in range(n): m = s0+(i+.5)*B; archface(f, m, w, y0, y1-rise, rise, .05, 'oyna' if oyna else mat, back, tr, .16)
def bayroqsiz(f, L, H, col, tag, tagh=.9, mat='gisht', gul=GOCH): rect(f, 0, L, 0, H, 0, mat, col); box(f, 0, L, 0, tagh, 0, .1, 'granit', tag); L > 1.5 and cornice(f, 0, L, H-.5, .5, .35, mat, gul)
def minorcha(x, z, y, r, h, gz=KOK2, col=GISHT): # peshtoq ustidagi kichik minora
    lathe(x, z, [(r*1.15, y), (r, y+.3), (r*.92, y+h*.6), (r*1.25, y+h*.66), (r*1.25, y+h*.7), (r*.85, y+h*.7), (r*.85, y+h), (r*1.15, y+h+.1)], 10, 'gisht', col); kit_dome(x, z, y+h+.1, r*.95, gz)
def kit_dome(x, z, y, r, col): kit.dome(x, z, y, r, col, 14, 1.15, .15, GOCH)
def azon(x, z, h, r, col, belbog=KOK, gz=KOK2, mat='gisht', tag=True): # mustaqil minora: torayib boradi, tepasida ravoqli xona
    t = r*.72; H = h-r*2.6
    if tag: lathe(x, z, [(r*1.3, 0), (r*1.3, 1), (r*1.12, 1.3)], 16, 'granit', 0x9a8f7e)
    lathe(x, z, [(r, 1 if tag else 0), (t, H*.8)], 18, mat, col); lathe(x, z, [(t*1.03, H*.8), (t*1.01, H*.87)], 18, 'tosh', belbog); lathe(x, z, [(t, H*.87), (t*.98, H*.95), (t*1.3, H*.985), (t*1.3, H), (t*.95, H)], 18, mat, col)
    lathe(x, z, [(t*.95, H), (t*.95, h-r*1.1)], 12, 'tosh', k(belbog, 1.5)); lathe(x, z, [(t*.95, h-r*1.1), (t*1.3, h-r*.95), (t*1.3, h-r*.8)], 18, mat, col)
    if lv() < 2:
        for i in range(6): a = i*pi/3; n = (math.cos(a), math.sin(a)); archface(F(x+n[0]*t*.95, z+n[1]*t*.95, n), 0, t*.55, H+.3, h-r*1.1-.9, .6, .04, 'oyna', 0x1c2326, GOCH, .1)
    kit_dome(x, z, h-r*.8, t*1.12, gz); kit.COL.append(['c', x, z, r*1.15, h])
def koshin(f, s0, s1, y0, y1, o, c1=KOK, c2=KOK2, n=4): # koshinkor tasma
    rect(f, s0, s1, y0, y1, o, 'tosh', c1)
    if lv(): return
    h = y1-y0; m = max(1, round((s1-s0)/h/1.1)); B = (s1-s0)/m
    for i in range(m): c = s0+(i+.5)*B; y = (y0+y1)/2; r = min(B, h)*.38; face('tosh', c2, f.p(c-r, y, o+.02), f.p(c, y-r, o+.02), f.p(c+r, y, o+.02), f.p(c, y+r, o+.02)); r *= .5; face('tosh', 0xe9c65a, f.p(c-r, y, o+.03), f.p(c, y-r, o+.03), f.p(c+r, y, o+.03), f.p(c, y+r, o+.03))
def peshtoq(f, c, W, HH, a, ys, rise, o=1.2, orqa=4, col=GISHT, mat='gisht', ich=None, nom=None, gul=KOK, zina=0, tom=0): # baland ravoqli peshtoq
    arch(f, c-W, c+W, 0, HH, c-a, c+a, zina, ys, mat, col, o, o-.05, back=ich or k(col, .85), rise=rise, trim=GOCH)
    for d in (-1, 1): rect(f.side(c+d*W, 0, d), *((-o, orqa) if d > 0 else (-orqa, o)), 0, HH, 0, mat, k(col, .9))
    slab(rp(f, c-W, c+W, -orqa, o), HH, 'tom', GOCH); face(mat, k(col, .9), f.p(c+W, tom, -orqa), f.p(c-W, tom, -orqa), f.p(c-W, HH, -orqa), f.p(c+W, HH, -orqa)); cornice(f.sub(0, o), c-W, c+W, HH-.4, .5, .3, mat, GOCH)
    y = ys+rise+.5
    if lv() < 2:
        w = (W-a)*.42; HH-y > 1.6 and koshin(f, c-W+.5, c+W-.5, HH-1.5, HH-.7, o+.05, gul)
        for d in (-1, 1): m = c+d*(a+W)/2; rect(f, m-w/2, m+w/2, 1.4, y-.3, o+.05, 'tosh', gul); lv() or [rect(f, m-w/2+.1, m+w/2-.1, q, q+.5, o+.07, 'tosh', KOK2) for q in [1.7+1.1*j for j in range(int((y-2.4)/1.1))]]
    if nom: text(f, c, HH-1.42 if HH-y > 1.6 else HH-1.2, .6, nom, 0xf4e9c4, o+.08, .05, 2*W-1.6)
    g = f.sub(0, .06); archface(g, c, min(2.6, a*1.1), zina, zina+2.6, 1.1, .05, 'yogoch', 0x6b3f22, GOCH, .2)
    [boxc(f, *sorted((c+d*a, c+d*W)), 0, o, HH) for d in (-1, 1)]

# ---------- Viloyat hokimligi: maydon tomoni ko'zgu oynali, tepasida shior (panorama) ----------
def viloyat(b):
    p = P(b); OQ, KO = 0xe6e8ea, 0x4f78a6; H = 16.4; E = edges(p); fr = b['front']
    S = st(wall=0xe2dfd6, trim=0xf2f2ee, g=4.2, bay=3.6, w=1.8, wh=2, fr=0xdfe3e6, seed=b['seed'], base=0x6a6e73, glass=0x35506a, corn=OQ, acs=.1, rc=0x8f9499, eq=7, par=.5); mass(p, 0, H, 4, S, b['free'], -1, plain=(fr,))
    f = E[fr]; L = f.L; n = round(L/6); B = L/n; box(f, 0, L, 0, 1.1, 0, .35, 'granit', 0x5b5f66); glaze(f, .2, L-.2, 1.1, 13.3, n*4, 0x3a4f6b, KO, (3.9, 4.6, 7.2, 7.9, 10.4, 11.1), .07, .12)
    for i in range(n+1): s = min(L-.35, max(.35, i*B)); box(f, s-.35, s+.35, 0, 13.3, 0, .7, 'tosh', OQ, bot=True)
    box(f, -.3, L+.3, 13.3, H+.5, 0, .9, 'tosh', OQ, bot=True); cornice(f.sub(0, .9), -.3, L+.3, H+.1, .4, .25, 'tosh', 0xf6f7f8); text(f, L/2, 14.2, 1.5, "O'ZBEKISTONDA ERKIN VA FAROVON YASHAYLIK", 0x1f4fb0, .93, .12, L*.8, lod=2)
    c = L/2; box(f, c-7, c+7, 4.3, 5, 0, 4.4, 'tosh', OQ, bot=True); text(f, c, 4.38, .5, 'ANDIJON VILOYATI HOKIMLIGI', 0x1f4fb0, 4.43, .06, 12.6)
    for d in (-6.3, -2.2, 2.2, 6.3): column(*f.xz(c+d, 3.8), .3, .6, 4.3, 'granit', 0xd9dbde); post(f, c+d, 3.8, .35, 4)
    terrace(f, c-7.4, c+7.4, .6, 0, 4.6, 'granit', 0x8b8f94); stairs(f, c-7, c+7, .6, 4, 4.6, 0x9a9ea3); door(f, c-3, c+3, .65, 3.7, 0xe8eaec, .5, .2, nx=4)
    for d in (-11, 11): from_flag(f, c+d, 8)
def from_flag(f, s, o): # bayroq ustuni
    x, z = f.xz(s, o); cyl(x, z, .07, 0, 9, 6, 'metall', 0xd8dadc); g = F(x, z, f.n)
    for sg in (0, 1): [face('yozuv', c, *((g.p(.07, 7.2+a, .01), g.p(2.3, 7.2+a, .01), g.p(2.3, 7.2+e, .01), g.p(.07, 7.2+e, .01))[::(-1 if sg else 1)])) for a, e, c in ((0, .5, 0x1f9a4b), (.5, .55, 0xd8232a), (.55, 1.05, 0xffffff), (1.05, 1.1, 0xd8232a), (1.1, 1.6, 0x1a9ad6))]
    post(f, s, o, .15, 8)

# ---------- Viloyat musiqali drama teatri: Commons suratlari ----------
def drama(b):
    p = P(b); SA, OQ, TG = 0xe3b765, 0xf3f1ea, 0x7a3f34; H = 11.2; f = Fr(b); L = f.L; c = L/2; y0 = 1.2; o = 4.6
    S = st(wall=SA, trim=OQ, g=4.4, bay=4.2, w=1.5, wh=2, fr=0x5a4632, seed=b['seed'], base=TG, bh=1.2, corn=OQ, pil=OQ, acs=0, rc=0xa8a49a, eq=3); mass(p, 0, H, 3, S, b['free'], -1, plain=(b['front'],))
    # ichkariga kirgan devor: uch eshik, tepasida derazalar
    W = L/2-5.2; g = f.sub(0, .05); rect(f, c-W, c+W, y0, H, .04, 'tosh', SA)
    for d in (-1, 0, 1): door(g, c+d*3.6-1, c+d*3.6+1, y0, y0+3, 0x6b3a1e, .1, .1, 0x54301c); box(f, c+d*3.6-1.25, c+d*3.6+1.25, y0+3, y0+3.25, 0, .25, 'tosh', OQ)
    for d in (-1.5, -.5, .5, 1.5) if W > 6 else (-1, 0, 1): m = c+d*(W*.6); pane(g, m-.75, m+.75, 6.4, 8.6, 0x5a4632, 2, .1, .08); lv() > 1 or [box(f, m-.95, m+.95, y, y+.16, 0, .22, 'tosh', OQ) for y in (6.2, 8.7)]
    for s0, s1 in ((0, 5.2), (L-5.2, L)): # yon qanotlar: o'ymakor oq panel
        box(f, s0, s1, 0, H, 0, o, 'tosh', SA); m = (s0+s1)/2; q = f.sub(0, o)
        for a in (s0+.05, s1-.75): box(q, a, a+.7, y0, H-1.5, 0, .25, 'tosh', OQ); box(q, a-.1, a+.8, H-1.9, H-1.5, 0, .35, 'tosh', OQ)
        rect(q, m-1.5, m+1.5, 2, H-2.2, .05, 'tosh', OQ)
        if lv() == 0:
            for i in range(3):
                for j in range(8): u, y = m-1+i, 2.5+j*.86; r = .36; face('tosh', 0xd9cfb4, q.p(u-r, y, .08), q.p(u, y-r, .08), q.p(u+r, y, .08), q.p(u, y+r, .08)); r = .17; face('tosh', OQ, q.p(u-r, y, .1), q.p(u, y-r, .1), q.p(u+r, y, .1), q.p(u, y+r, .1))
        boxc(f, s0, s1, 0, o, H)
    N = 6
    for i in range(N): s = c-W+.7+(2*W-1.4)*i/(N-1); column(*f.xz(s, o-.5), .46, y0, H-1.5, 'tosh', OQ, n=16); post(f, s, o-.5, .5, 9)
    box(f, 0, L, H-1.5, H, 0, o+.05, 'tosh', OQ, bot=True); cornice(f.sub(0, o), 0, L, H-.45, .6, .7, 'tosh', OQ); slab(rp(f, 0, L, 0, o+.05), H+.16, 'tom', 0xc9c4b8)
    w = W+.6; box(f, c-w, c+w, H+.15, H+3.3, -6, o-.5, 'tosh', SA, True); q = f.sub(0, o-.5); box(q, c-w+.9, c+w-.9, H+.6, H+2.5, 0, .12, 'tosh', OQ); text(q, c, H+1.05, .95, 'VILOYAT MUSIQALI DRAMA TEATRI', 0x8a6a2a, .13, .08, 2*w-2.6)
    for g2 in (q, F(*f.xz(c-w, 0), (-f.u[0], -f.u[1])), F(*f.xz(c+w, 0), f.u)): pass
    cornice(q, c-w, c+w, H+2.7, .7, .6, 'tosh', OQ); slab(rp(f, c-w, c+w, -6, o-.5), H+3.4, 'tom', 0xc9c4b8)
    terrace(f, -.6, L+.6, y0, 0, o+1, 'granit', TG); stairs(f, -.2, L+.2, y0, 6, o+1, 0x86483c)

# ---------- Bobur nomidagi kutubxona: ko'cha tomoni (panorama) ----------
def kutubxona(b):
    p = P(b); OQ, KU, JI = 0xeef0f2, 0x3b3f45, 0x8a4a22; H = 13.6; f = Fr(b); L = f.L
    S = st(wall=OQ, trim=0xdfe3e7, g=4.6, bay=4.2, w=1.7, wh=2.1, fr=JI, seed=b['seed'], base=KU, bh=1.9, corn=0xdde1e5, acs=.1, rc=0x9a9fa4, eq=4); mass(p, 0, H, 3, S, b['free'], -1, plain=(b['front'],))
    box(f, 0, L, 0, 1.9, 0, .15, 'granit', KU); c = L/2; W = L/2-4.8; box(f, c-W, c+W, 1.9, H+1.6, 0, .7, 'tosh', OQ, True); q = f.sub(0, .7); n = max(3, round(2*W/3.8)); B = 2*W/n
    for i in range(n):
        m = c-W+(i+.5)*B; archface(q, m, 2, 6.9, 10.1, 1.5, .05, 'oyna', 0x5a2f18, 0xb9c0c8, .2); lv() or [rect(q, m+e-.04, m+e+.04, 6.9, 10.9, .09, 'metall', JI) for e in (-.5, 0, .5)]; lv() or rect(q, m-1, m+1, 9.3, 9.4, .09, 'metall', JI)
        if i != n//2: pane(q, m-1, m+1, 2.6, 5.2, JI, 3, .06, .02)
        box(q, m-1.15, m+1.15, 6.2, 6.7, 0, .12, 'tosh', 0xd5dae0)
    for a in (0, L-4.8): # chetdagi panjarali panellar
        m = a+2.4; rect(f, m-1, m+1, 2.8, H-1.6, .05, 'tosh', 0xc2c9d1)
        if lv() == 0: [face('tosh', 0x5f6b78, f.p(m+u-.26, y, .08), f.p(m+u, y-.26, .08), f.p(m+u+.26, y, .08), f.p(m+u, y+.26, .08)) for u in (-.6, 0, .6) for y in [3.3+.6*j for j in range(int((H-5.4)/.6))]]
    for y, g2, s0, s1 in ((H+1.1, q, c-W, c+W), (H+.1, q, c-W, c+W)): cornice(g2, s0, s1, y, .5, .4, 'tosh', 0xf7f8f9)
    slab(rp(f, c-W, c+W, -.3, .7), H+1.62, 'tom', 0xb9bdc2); m = c-W+(n//2+.5)*B; terrace(f, m-2.6, m+2.6, 1.5, 0, 3.4, 'granit', 0x6c7077); stairs(f, m-2.4, m+2.4, 1.5, 7, 3.4, 0x777b82); door(q, m-1.1, m+1.1, 1.5, 4.6, JI, .1, .08); box(f, m-2.4, m+2.4, 4.9, 5.3, .7, 3.2, 'tosh', OQ, bot=True)
    [(column(*f.xz(m+d, 2.9), .2, 1.5, 4.9, 'tosh', OQ), post(f, m+d, 2.9, .25, 5)) for d in (-2.1, 2.1)]; text(q, c, H+.68, .42, "BOBUR NOMIDAGI VILOYAT KUTUBXONASI", KU, .05, .06, 2*W-3)

# ---------- O'lkashunoslik muzeyi: jigarrang g'isht, maydon tomonida barelyef ----------
def muzey(b):
    p = P(b); JG, TT = 0x8a6a52, 0xd8c9a0; H = 12.6; f = Fr(b)
    for i, e in enumerate(edges(p)):
        rect(e, 0, e.L, 0, H, 0, 'gisht', JG); box(e, 0, e.L, 0, 1, 0, .12, 'granit', 0x7d3f35); koshin(e, 0, e.L, H-1.9, H-1.1, .06, 0x59636b, TT); box(e, 0, e.L, H-.5, H, 0, .2, 'gisht', k(JG, .8))
        if i != b['front']:
            n = max(1, round(e.L/3.2)); [pane(e, (j+.5)*e.L/n-1.2, (j+.5)*e.L/n+1.2, 1.3, 2.7, 0xe6e6e2, 3, .03, .01) for j in range(n)]
    roof(p, H, .5, k(JG, .8), 0x8b8f92, 'gisht', 5, b['seed']); L = f.L; c = L/2
    w = L*.16; a = L*.24; rect(f, a-w, a+w, 3.4, 9.2, .1, 'tosh', 0x8f9a98); random.seed(7) # barelyef
    if lv() < 2:
        box(f, a-w-.25, a+w+.25, 3.1, 3.4, 0, .25, 'tosh', TT); box(f, a-w-.25, a+w+.25, 9.2, 9.5, 0, .25, 'tosh', TT); n = 22 if lv() == 0 else 9
        for j in range(n): s = a-w+.3+(2*w-.9)*j/n; y = 3.6+random.random()*1.2; h = 1.6+random.random()*2.6; box(f, s, s+(2*w/n)*random.uniform(.5, .9), y, min(8.9, y+h), .1, .22, 'tosh', random.choice((0x5f7f8c, 0x9a8a6c, 0x7c9a98, 0xb5a582)))
    m = L*.66; d = L*.22; glaze(f, m-d, m+d, 1.5, 9.4, max(4, round(2*d/1.8)), 0x3a2f26, 0x3f4f58, (4.6, 5.2), .12, .08); box(f, m-d-.4, m+d+.4, 9.4, 10, 0, .5, 'tosh', TT); text(f, m, 9.46, .46, "O'LKASHUNOSLIK MUZEYI", 0x5a3a20, .52, .06, 2*d-1)
    terrace(f, m-d, m+d, 1.2, 0, 4, 'granit', 0x9b9184); stairs(f, m-d+.3, m+d-.3, 1.2, 6, 4, 0xa69c8e); door(f, m-1.4, m+1.4, 1.2, 4.2, 0x6b4a2c, .3, .15)

# ---------- Jome masjidi: ayvon, peshtoq va tunuka tom ----------
def jome(b):
    p = P(b); E = edges(p); H = 7.2; f = Fr(b); L = f.L; c = L/2
    for i, e in enumerate(E):
        bayroqsiz(e, e.L, H, GISHT, 0x9a8f7e, .8); n = max(1, round(e.L/4.6)); tokcha(e, 0, e.L, 1.5, 5.4, n, 1.7, back=0x4a5a58 if i == b['front'] else GISHT2, oyna=i == b['front'])
    nishab(p, H, 3.4, 0x9fb0ba, .9); o = 5.2; y0 = .9
    for s0, s1 in ((.3, c-5.6), (c+5.6, L-.3)): # ikki yon ayvon: o'ymakor ustun, bo'yalgan shift
        terrace(f, s0, s1, y0, 0, o, 'tosh', 0xd9d2c2); box(f, s0, s1, 6.1, 6.6, o-.55, o-.15, 'yogoch', 0x6b3c1e, True, True); slab(rp(f, s0, s1, 0, o+1.2), 6.62, 'yogoch', 0x2f7a5c, False)
        a, d = f.p(s0, 6.64, o+1.2), f.p(s1, 6.64, o+1.2); up('metall', 0x9fb0ba, a, d, f.p(s1, 7.5, -.4), f.p(s0, 7.5, -.4)); box(f, s0, s1, 6.42, 6.68, o+1.1, o+1.22, 'yogoch', 0x5a3018, True)
        for s, g in ((s0, -1), (s1, 1)): t = f.side(s, 0, g); face('yogoch', 0x6b3c1e, *[f.p(s, 6.62, 0), f.p(s, 6.62, o+1.2), f.p(s, 7.45, 0)][::(-1 if g > 0 else 1)])
        n = max(2, round((s1-s0)/3.6))
        for j in range(n+1): s = s0+.4+(s1-s0-.8)*j/n; lathe(*f.xz(s, o-.35), [(.3, y0), (.3, y0+.4), (.15, y0+.65), (.24, y0+1.2), (.19, 3.4), (.13, 5), (.3, 5.7), (.36, 6.1)], 8, 'yogoch', 0x8a5228); post(f, s, o-.35, .28, 6)
        if lv() == 0: [box(f, s0, s1, 6.5, 6.6, q, q+.16, 'yogoch', 0x9c4a2c, True, True) for q in (1, 2.2, 3.4)]; m = (s0+s1)/2; [slab([(x, z) for x, z in [(f.xz(u+math.cos(t*pi/6)*1.3, 2.6+math.sin(t*pi/6)*1.3)) for t in range(12)]], 6.58, 'yogoch', 0xc9b25a, False) for u in (m-7, m+7)]
        stairs(f, s0+2, s1-2, y0, 4, o, 0xd2cabb, mat='tosh')
    peshtoq(f, c, 5.4, 12.4, 2.9, 6, 3.2, 5.6, 2.5, zina=y0, ich=0xefe9da, tom=H); terrace(f, c-3, c+3, y0, 0, 5.6, 'tosh', 0xd9d2c2); stairs(f, c-3.6, c+3.6, y0, 4, 5.6, 0xd2cabb, mat='tosh')

# ---------- Jome majmuasi madrasasi (muzey) va shimoliy qanot: ikki qator tokcha ----------
def madrasa(b):
    p = P(b); E = edges(p); H = 8.6; f = Fr(b); kichik = b.get('col') == 'qanot'; n0 = f.n
    for i, e in enumerate(E):
        old = e.n[0]*n0[0]+e.n[1]*n0[1] > .95; bayroqsiz(e, e.L, H, GISHT, 0xa39a8a, 1)
        if e.L < 3: continue
        n = max(1, round(e.L/4.4)); tokcha(e, 0, e.L, 1.5, 4.9, n, 2.1, back=0x6d5236 if old else GISHT2, oyna=False, mat='yogoch' if old else 'gisht')
        if old: tokcha(e, 0, e.L, 5.6, 7.7, n, 1.5, back=0x49606a); box(e, 0, e.L, 5.1, 5.35, 0, .14, 'gisht', GOCH)
        if lv() < 2 and old: [box(e, s-.18, s+.18, 1, H-.5, 0, .12, 'gisht', GOCH) for s in [e.L*j/n for j in range(1, n)]]
    roof(p, H, .5, GISHT, 0x9fa9ae, 'gisht', 0); O = [e for e in E if e.n[0]*n0[0]+e.n[1]*n0[1] > .95 and e.L > 20]
    if kichik: peshtoq(f, f.L/2, 4, 11, 1.9, 4.6, 2, 1, 3, zina=.9, ich=0x8a6a44, tom=H); terrace(f, f.L/2-2.6, f.L/2+2.6, .9, 0, 1.6, 'tosh', 0xd9d2c2); stairs(f, f.L/2-2.6, f.L/2+2.6, .9, 5, 1.6, 0xd2cabb, mat='tosh'); return
    if len(O) > 1: a, d = O[0], O[1]; q = min(((a.xz(s), d.xz(t)) for s in (0, a.L) for t in (0, d.L)), key=lambda v: math.dist(*v))[0]; n = (a.n[0]+d.n[0], a.n[1]+d.n[1]); l = math.hypot(*n); g = F(*q, (n[0]/l, n[1]/l))
    else: g = f.sub(f.L/2)
    W = 7.4; HH = 13.6; o = 2.2; peshtoq(g, 0, W, HH, 4, 7.4, 3.6, o, 5, zina=1.5, ich=0xcdb98c, tom=H)
    box(g, -3.9, 3.9, 5.4, 5.6, .1, o-.2, 'yogoch', TILLA, bot=True); rail(g, -3.9, 3.9, 5.6, .9, o-.3, TILLA, .2) # ravoq ichidagi ayvoncha
    if lv() < 2: [rect(g, s-.45, s+.45, HH-.62, HH-.1, o+.32, 'tosh', FIR) for s in (-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4)]
    for d in (-1, 1): x, z = g.xz(d*(W-1), .9); minorcha(x, z, HH+.1, .85, 3.6)
    terrace(g, -4.4, 4.4, 1.5, 0, o+1.4, 'tosh', 0xd9d2c2); stairs(g, -7, 7, 1.5, 9, o+1.4, 0x9fc4cc, .42, mat='tosh')

def minora(b): # Jome minorasi, 32 metr
    azon(0, 0, 31, 3, GISHT, 0x3f6f9c, 0x2f93c0)
def qubba(b): # majmua burchagidagi g'isht gumbaz
    p = P(b); E = edges(p); H = 4.6
    for e in E: bayroqsiz(e, e.L, H, GISHT, 0xa39a8a, .7); e.L > 3.4 and tokcha(e, 0, e.L, 1, 3.7, max(1, round(e.L/3.6)), 1.5, back=GISHT2, oyna=False)
    roof(p, H, .25, GISHT, 0xb9ab88, 'gisht', 0); w = max(q[0] for q in p)-min(q[0] for q in p); h = max(q[1] for q in p)-min(q[1] for q in p)
    r = min(w, h)/2*.94; x = min(q[0] for q in p)+r/.94 if w > h*1.5 else (max(q[0] for q in p)+min(q[0] for q in p))/2; z = (max(q[1] for q in p)+min(q[1] for q in p))/2
    lathe(x, z, [(r*1.06, H), (r*1.06, H+.9), (r, H+.9), (r, H+1.3)], 8, 'gisht', GOCH); lathe(x, z, [(r*.95, H+1.3), (r*.95, H+4)], 24, 'tosh', 0x8fa6a8); lathe(x, z, [(r*.97, H+4), (r*1.06, H+4.4), (r*1.06, H+4.8), (r, H+4.8)], 24, 'gisht', GISHT2)
    if lv() < 2:
        for i in range(12): a = i*pi/6; n = (math.cos(a), math.sin(a)); archface(F(x+n[0]*r*.95, z+n[1]*r*.95, n), 0, r*.32, H+1.6, H+3.1, .6, .05, 'oyna', 0x39464a, GOCH, .14)
    m = [9, 6, 4][lv()]; pr = [(r*.99*math.cos(pi/2*i/m), H+4.8+math.sin(pi/2*i/m)*r*.86) for i in range(m)]+[(0, H+4.8+r*.86)]; lathe(x, z, pr, 24, 'gisht', 0xd9b98f); t = H+4.8+r*.86; cyl(x, z, .05, t-.1, t+1.5, 6, 'metall', 0x3a3f44)
    if lv() == 0: # feruza zigzag
        q = lambda a, u: (x+math.cos(a)*r*1.005*math.cos(u), H+4.8+math.sin(u)*r*.875, z+math.sin(a)*r*1.005*math.cos(u)); n = 32
        for i in range(n): a, d = 2*pi*i/n, 2*pi*(i+1)/n; u, v = (.22, .5) if i % 2 else (.5, .22); face('tosh', FIR, q(d, v), q(a, u), q(a, u+.1), q(d, v+.1))

# ---------- Mahalla va jome masjidlari. col: devor, tag, gumbaz, minora, ko'rinish turi ----------
def jamoat(b):
    c0 = b['col']; p = P(b); E = edges(p); f = Fr(b); L = f.L; D, H, tur = c0['devor'], b['h'], c0['tur']; mat = 'gisht' if tur == 'gisht' else 'tosh'; G = c0['gumbaz']; T = mix(D, 0xffffff, .35); c = L/2
    for i, e in enumerate(E):
        rect(e, 0, e.L, 0, H, 0, mat, D); box(e, 0, e.L, 0, 1, 0, .12, 'granit', c0['tag']); e.L > 1.5 and cornice(e, 0, e.L, H-.6, .6, .45, mat, T)
        if e.L < 3: continue
        n = max(1, round(e.L/(5.4 if tur == 'marmar' else 4))); B = e.L/n
        for j in range(n):
            m = (j+.5)*B
            if i == b['front'] and (tur == 'ravoq' or abs(m-c) < 5.4): continue
            if tur == 'marmar': # juft tor ravoqli deraza, yo'l-yo'l hoshiya
                for d in (-1, 1): archface(e, m+d*1.05, 1.15, 1.8, H-4.3, 1, .05, 'oyna', 0x22343c, 0xe0b98c, .3); lv() > 1 or [column(*e.xz(m+d*1.05+q*.78, .12), .13, 1.2, H-4.3, 'tosh', 0xf4f4f1, n=8) for q in (-1, 1)]
            else: archface(e, m, 1.6, 1.6, min(H-2.6, 4.4), 1, .05, 'oyna', 0x2c3a38 if tur != 'oq' else 0x4f5a3a, T, .2); tur == 'gisht' and H > 7 and archface(e, m, 1.3, 5.9, H-1.9, .7, .05, 'oyna', 0x2c3a38, T, .16)
    roof(p, H, .6, D, 0xa9aba8, mat, 0); R = c0['r']; x, z = c0.get('joy', (0, 0)); lathe(x, z, [(R*1.12, H), (R*1.12, H+1.2)], 8, mat, T); lathe(x, z, [(R*1.01, H+1.2), (R*1.01, H+3), (R*1.08, H+3.1), (R*1.08, H+3.4)], 20, mat, D); ribdome(x, z, H+3.3, R, G, k(G, .78), 28)
    if lv() < 2: [archface(F(x+math.cos(a)*R*1.01, z+math.sin(a)*R*1.01, (math.cos(a), math.sin(a))), 0, .9, H+1.5, H+2.3, .5, .03, 'oyna', 0x24313a, T, .12) for a in [i*pi/5 for i in range(10)]]
    if tur == 'ravoq': # old tomonda besh ravoqli ayvon
        o = 4.4; y0 = 1.5; w = min(L/2-1.6, 13); n = 5; B = 2*w/n; q = f.sub(0, o)
        for j in range(n): a = c-w+j*B; arch(f, a, a+B, y0, H+1, a+.55, a+B-.55, y0, 5.2, mat, D, o, .7, rise=1.9, trim=T); archface(f, a+B/2, 2, y0, 4.6, 1.3, .06, 'oyna', 0x3a2a20, T, .18)
        for j in range(n+1): s = min(c+w-.4, max(c-w+.4, c-w+j*B)); boxc(f, s-.4, s+.4, o-.7, o, H)
        for d in (-1, 1): rect(f.side(c+d*w, 0, d), *((-o, 0) if d > 0 else (0, o)), 0, H+1, 0, mat, k(D, .95)); rect(f.side(c+d*(w-.5), 0, -d), *((-o+.7, 0) if d < 0 else (0, o-.7)), y0, H, 0, mat, k(D, .8))
        slab(rp(f, c-w, c+w, -.3, o), H+1, 'tom', T); slab(rp(f, c-w, c+w, 0, o), H-.4, mat, T, False); cornice(q, c-w, c+w, H+.4, .7, .5, mat, T); terrace(f, c-w, c+w, y0, 0, o+.5, 'granit', 0xb9ab94); stairs(f, c-w+.5, c+w-.5, y0, 7, o+.5, 0xc2b59f); text(f, c, H-.42, .55, b['sign'].upper(), 0x8a6430, o+.04, .05, 2*w-3)
    else: peshtoq(f, c, 5, H+c0.get('pesh', 3), 2.7, 5.2, 2.8, 1.3, 4, D, mat, nom=b['sign'].upper(), gul=c0.get('koshin', KOK), tom=H)
    for s, h in c0['minora']: azon(*f.xz(s if s >= 0 else L+s, -1.7), h, c0.get('mr', 1.5), D, c0.get('koshin', KOK), G, mat, False)
    if c0.get('burchak'): # dumaloq burchak minorasi (Taxtako'prik)
        s = c0['burchak']; x, z = f.xz(s if s >= 0 else L+s, -3); r = 5; lathe(x, z, [(r*1.03, 0), (r*1.03, 1.1)], 20, 'granit', c0['tag']); lathe(x, z, [(r, 1.1), (r, H+1)], 20, 'tosh', 0xd8cdb6); lathe(x, z, [(r*1.03, H+1), (r*1.06, H+1.3), (r*1.06, H+2.4), (0, H+2.9)], 20, 'metall', 0xb9bcbd)
        for i in range(10):
            a = i*pi/5; g = F(x+math.cos(a)*r, z+math.sin(a)*r, (math.cos(a), math.sin(a))); [archface(g, 0, 1.3, y, y+1.5, .8, .04, 'oyna', 0x34434a, 0xefe6d2, .18) for y in (2, 5.7)]

# ---------- Andijon davlat universiteti bosh binosi ----------
def universitet(b):
    p = P(b); OQ, TQ, KO, QZ = 0xe9ebed, 0x3a3f47, 0x3f6f9c, 0xb8332c; H = 18.4; f = Fr(b); L = f.L; c = L/2
    S = st(wall=OQ, g=4, bay=3, w=2.2, wh=1.7, top='strip', fr=0xe4e7ea, seed=b['seed'], base=0x50555c, bh=1.1, acs=0, rc=0x94989c, eq=8, par=.6, glass=0x2b3b49, corn=0xf4f5f6); mass(p, 0, H, 5, S, b['free'], -1)
    if lv() < 2: n = round(L/12); [box(f, s-.4, s+.4, 1.1, H-.5, 0, .2, 'metall', TQ) for s in [L*i/n for i in range(1, n)] if abs(s-c) > 15]
    o = 1.6; box(f, c-13, c+13, 0, H+3, -8, o, 'metall', OQ, True); q = f.sub(0, o); glaze(q, c-9, c+9, 1.5, H+2.2, 12, 0x24405e, KO, (4.6, 7.9, 11.2, 14.5, 17.8), .1, .08); slab(rp(f, c-13, c+13, -8, o), H+3.02, 'tom', 0xb9bdc0)
    for d in (-1, 1):
        for a, w, h in ((9.4, .9, TQ), (10.4, .9, QZ), (11.4, .9, OQ), (12.2, .6, TQ)): s0, s1 = sorted((c+d*a, c+d*(a+w))); box(q, s0, s1, 1.2, H+2.8, 0, .18, 'metall', h)
    boxc(f, c-13, c+13, 0, o, H); w = 10; d = 7; box(f, c-w, c+w, 7, 8.3, o, o+d, 'tosh', OQ, True, True); text(f, c, 7.3, .7, 'ANDIJON DAVLAT UNIVERSITETI', 0x23508c, o+d+.03, .07, 2*w-2)
    for s in (-9, -5.4, -2, 2, 5.4, 9): column(*f.xz(c+s, o+d-.9), .4, .9, 7, 'tosh', OQ, n=14); post(f, c+s, o+d-.9, .45, 7)
    terrace(f, c-w, c+w, .9, o, o+d, 'granit', 0x8d9197); stairs(f, c-w+.4, c+w-.4, .9, 5, o+d, 0x999da3); door(q, c-3, c+3, .95, 4.1, 0xe8eaec, .2, .1, nx=4)

# ---------- Dehqon bozori yopig'i: temir tom, atrofida do'konchalar ----------
def tim(b):
    p = P(b); H = 6.4; TM = 0x9aa9b4
    for i, e in enumerate(edges(p)):
        rect(e, 0, e.L, 3.6, H, 0, 'metall', 0xbfc8ce); n = max(1, round(e.L/5)); B = e.L/n; rect(e, 0, e.L, 0, 3.6, 0, 'tosh', 0xcdc4b2)
        for j in range(n):
            s = j*B; box(e, s-.15 if j else 0, s+.15, 0, H, 0, .2, 'metall', 0x66727c)
            if i == b['front'] and abs(s+B/2-e.L/2) < 6: continue
            random.seed(i*50+j); ochiq = random.random() < .55; rect(e, s+.4, s+B-.4, .2, 2.9, .03, 'oyna' if ochiq else 'metall', 0x3a3f42 if ochiq else random.choice((0x3d6fa5, 0x8c9297, 0x2f7d5b, 0xa34b3a)))
            if ochiq: awning(e, s+.3, s+B-.3, 3.5, 1.8, .7, random.choice((0x2f6fb0, 0xc8403a, 0x2f8a55, 0xe0a532)), 0xf1efe8)
    nishab(p, H, 3.6, TM, .8, yon=0xbfc8ce, ym='metall'); f = Fr(b); c = f.L/2; box(f, c-6, c+6, 0, 8.6, -.5, .9, 'tosh', 0xe2d3b0, True); glaze(f, c-3.2, c+3.2, .1, 4, 6, 0x5a3a22, 0x33403f, (3,), o=.95); archface(f.sub(0, .9), c, 7, 4.1, 4.2, 2, .05, 'oyna', 0x2f6f86, 0x2c86b0, .25, False); text(f, c, 7.1, .95, 'DEHQON BOZORI', 0x1f5f3a, .95, .1, 11); boxc(f, c-6, c+6, 0, .9, 8)
