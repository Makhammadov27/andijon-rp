# 2026-yilgi ko'cha panoramasi va suratlarga qarab chizilgan binolar. bino.py shu yerdan oladi.
# Har funksiya: b = data/bino-kirish.json yozuvi. Ramka f: s chapdan o'ngga, o devordan tashqariga (kit.F).
import math
import kit
from kit import *

lv = lambda: kit.LV
P = lambda b: [tuple(p) for p in b['poly']]
def Fr(b, i=None): return edges(P(b))[b['front'] if i is None else i]
def post(f, s, o, r, h=9): kit.COL.append(['c', *f.xz(s, o), r, h])
def boxc(f, s0, s1, o0, o1, h):
    for a, b, c, d in ((s0, o0, s1, o0), (s1, o0, s1, o1), (s1, o1, s0, o1), (s0, o1, s0, o0)):
        kit.COL.append(['w', *f.xz(a, b), *f.xz(c, d), -1, h])
def stairs(f, s0, s1, h, n, o, col, t=.34, mat='granit'): # yurib chiqiladigan zina: h balandlikdan yergacha
    steps(f, s0, s1, n, o, col, h/n, t, mat)
    m = (s0+s1)/2; kit.DECK.append([*f.xz(m, o), *f.xz(m, o+n*t), h, 0, s1-s0])
def terrace(f, s0, s1, h, o0, o1, mat, col):
    box(f, s0, s1, 0, h, o0, o1, mat, col); m = (s0+s1)/2; kit.DECK.append([*f.xz(m, o0), *f.xz(m, o1), h, h, s1-s0])
def glaze(f, s0, s1, y0, y1, n, fr, gl, rows=(), t=.09, o=.02): # vitraj: oyna, tik va yotiq romlar
    rect(f, s0, s1, y0, y1, o, 'oyna', gl)
    if lv() > 1: return
    for i in range(n+1): s = s0+(s1-s0)*i/n; box(f, max(s0, s-t/2), min(s1, s+t/2), y0, y1, o, o+.07, 'metall', fr)
    for y in (y0+t/2, *rows, y1-t/2): rect(f, s0, s1, y-t/2, y+t/2, o+.05, 'metall', fr)
def archface(f, m, w, y0, ys, rise, o, mat, col, trim=None, tw=.2, sharp=True): # devor yuzidagi arka (naqsh yoki ko'r tokcha); sharp = o'tkir uchli
    n = [10, 6, 4][lv()]; r = w/2; u = lambda k: (1-abs(math.cos(pi*k/n)))**.6 if sharp else math.sin(pi*k/n)**.8; q = lambda k, e=0: (m-math.cos(pi*k/n)*(r+e), ys+u(k)*(rise+e*1.3))
    A = [q(i) for i in range(n+1)]; face(mat, col, f.p(m-r, y0, o), f.p(m+r, y0, o), *[f.p(a, y, o) for a, y in A[::-1]])
    if trim is None or lv() > 1: return
    B = [q(i, tw) for i in range(n+1)]
    for i in range(n): face(mat, trim, f.p(*A[i], o+.05), f.p(*A[i+1], o+.05), f.p(*B[i+1], o+.05), f.p(*B[i], o+.05))
    for d in (-1, 1): a, c = sorted((m+d*r, m+d*(r+tw))); rect(f, a, c, y0, ys, o+.05, mat, trim)
def ribdome(x, z, y, r, col, dark, n=24, lantern=0): # qovurg'ali gumbaz
    m = [8, 5, 3][lv()]; n = [n, n//2, 8][lv()]
    pr = [(r*(1+.09*math.sin(pi*min(1, i/m*1.5)))*math.cos(pi/2*i/m), y+math.sin(pi/2*i/m)*r*1.02) for i in range(m+1)]; pr[-1] = (0, pr[-1][1])
    for (r0, y0), (r1, y1) in zip(pr, pr[1:]):
        for i in range(n):
            a, b = 2*pi*i/n, 2*pi*(i+1)/n; v = lambda q, e, h: (x+math.cos(e)*q, h, z+math.sin(e)*q)
            c = [v(r0, b, y0), v(r0, a, y0), v(r1, a, y1), v(r1, b, y1)]; face('metall', col if i % 2 else dark, *(c if r1 > 1e-4 else c[:3]))
    t = pr[-1][1]; cyl(x, z, .06, t-.1, t+1.3, 6, 'metall', 0xd9b24a, .02); ico(x, t+.45, z, .17, 'metall', 0xd9b24a, 6)

# ---------- Andijon shahar hokimligi: gov.uz surati, Toshkent ko'chasi panoramasi ----------
def hokimlik(b):
    p = P(b); LG, DG, BD, GR = 0xc6c8ca, 0x5b5e64, 0x4b4f56, 0x3d4045; H = 12.4; y0 = 1.9 # eshik oldi 2 m dan past bo'lsin: o'yin eshikni shu balandlikkacha taniydi
    def wall(f, L):
        n = max(1, round(L/3.3)); B = L/n; W = []
        if L > 1.8:
            for i in range(n): m = (i+.5)*B; W += [(m-.6, m+.6, 3.5, 5.7), (m-.6, m+.6, 7.6, 9.8)]
        holes(f, 0, L, y0, 10.7, W, 'tosh', LG, 0, .22, DG)
        for a, e, c, d in W: pane(f, a, e, c, d, 0x26282b, 2, gl=0x4a4538 if (int(a*7)+int(c)) % 3 else 0x26333c)
        if L > 1.8:
            for i in range(n):
                m = (i+.5)*B
                for c, d in ((y0, 3.5), (5.7, 7.6), (9.8, 10.7)): box(f, m-.8, m+.8, c, d, 0, .05, 'tosh', DG)
                if lv() < 2: [box(f, m+e-.1, m+e+.1, c, d, 0, .05, 'tosh', DG) for e in (-.7, .7) for c, d in ((3.5, 5.7), (7.6, 9.8))]
        box(f, 0, L, 0, y0, 0, .1, 'granit', GR); box(f, -.1, L+.1, 10.7, H, 0, .14, 'metall', BD); box(f, -.2, L+.2, H-.12, H+.05, 0, .35, 'metall', 0x2f3237)
    for e in edges(p): wall(e, e.L)
    roof(p, H, .5, BD, 0x8f9296, 'metall', 9, b['seed']); f = Fr(b)
    for s, w, T in ((8.6, 4, ('XALQ', 'QABULXONASI')), (28, 4.2, ('ANDIJON SHAHAR', 'HOKIMLIGI')), (70, 4, ('XALQ DEPUTATLARI', 'ANDIJON SHAHAR', 'KENGASHI'))):
        a, c = s-w, s+w
        [box(f, *q, 'metall', BD, bot=True) for q in ((a, c, 9.9, H+.75, 0, 1.3), (a, a+.9, y0, 9.9, 0, 1.3), (c-.9, c, y0, 9.9, 0, 1.3), (a-.5, c+.5, 6.3, 6.9, 0, 2.7), (a-.5, a-.1, y0, 6.3, 0, 2.7), (c+.1, c+.5, y0, 6.3, 0, 2.7))]
        slab(rp(f, a, c, 0, 1.3), H+.76, 'metall', BD); glaze(f, a+.9, c-.9, 6.9, 9.9, 6, 0x2b2d30, 0x55503f, (7.7,), o=.3)
        [box(f, *q, y0, 6.3, .02, 2.5, 'yogoch', 0xa9742f) for q in ((a-.1, a+.5), (c-.5, c+.1))]; glaze(f, a+.5, c-.5, y0, 6.3, 6, 0x1d1f22, 0x1f2a31, (5.1,), o=.05); lv() or door(f, s-1.1, s+1.1, y0+.05, 5.05, 0xe8eaec, .3, .15, nx=2)
        terrace(f, a-.5, c+.5, y0, 0, 2.7, 'granit', 0x2e3033); stairs(f, a+.2, c-.2, y0, 11, 2.7, 0x35373b)
        if lv() < 2:
            for q in (a-.1, c+.1): beam(f.p(q, y0+.95, 2.6), f.p(q, .95, 6.4), .06, 'metall', 0xc9ccd0); [beam(f.p(q, y0*(1-i/3)+(0 if i else .02), 2.7+i*1.22), f.p(q, y0*(1-i/3)+.95, 2.7+i*1.22), .05, 'metall', 0xc9ccd0) for i in range(4)]
        k = len(T); [text(f, s, H+.05-(i*.72 if k > 2 else i*.85), .52 if k > 2 else .62, t, 0xf4f5f6, 1.32, .1, w*1.8) for i, t in enumerate(T)]
        disc(f, s, 10.35 if k < 3 else 10.22, 1.32, .42 if k < 3 else .3, 0xd9c98a, d=.06)
    for s in (2, 15.5, 21, 35.5, 48, 58, 78, 92, 108, 122): # maydondagi tik chiroqlar
        for d in (-.16, .16): box(F(*f.xz(s+d, 12), f.n), -.05, .05, 0, 4.4, -.05, .05, 'metall', 0x24272a, True)
        post(f, s, 12, .3, 4)

# ---------- Jiddai Muborak jome' masjidi: panorama (uch tomoni) va masjid kanali suratlari ----------
def masjid(b):
    p = P(b); G, G2, T, RG = 0xc9a468, 0xb38e55, 0xdcc08a, 0x6b2f26; TQ, TD = 0x2c8f7c, 0x1c6b5e; H = 8.6; E = edges(p)
    for i, f in enumerate(E):
        rect(f, 0, f.L, 0, H, 0, 'gisht', G)
        if f.L < 3: continue
        n = max(1, round(f.L/4.6)); B = f.L/n; front = i == b['front']
        for j in range(n):
            m = (j+.5)*B
            if front: archface(f, m, 2.5, 1.7, 4.1, 1.7, .06, 'oyna', 0x2b5f86, 0x3f86b0, .22); lv() or [rect(f, m-1.2+.4*q, m-1.16+.4*q, 1.8, 4.6, .09, 'metall', 0xcfe0e6) for q in range(1, 6)]
            elif i in (7, 10): archface(f, m, 1.9, .9, 3, 1.3, .06, 'oyna', 0x2f3b40, 0x7a4524, .22)
            elif i == 12: archface(f, m, B-1.3, 1.5, 3.4, 1.3, .03, 'gisht', G2, T); archface(f, m, B-1.3, 5.6, 6.7, 1.1, .03, 'gisht', G2, T); box(f, m-B/2+.7, m+B/2-.7, 5, 5.25, 0, .1, 'gisht', T)
            else: archface(f, m, B-1.3, 1.5, 4.6, 2, .03, 'gisht', G2, T)
            if lv() < 2: box(f, j*B-.3 if j else 0, j*B+.3, 1.3, H-.7, 0, .12, 'gisht', T)
        box(f, 0, f.L, 0, 1.3, 0, .1, 'granit', RG if i in (0, 1, 2, 11, 12) else 0x9a8f7e); cornice(f, 0, f.L, H-.6, .6, .4, 'gisht', T)
    roof(p, H, .4, T, 0x8d9296, 'gisht', 0)
    f = E[b['front']]; c = f.L/2; W = 6.2; o = 1.15; HH = 13.2 # janubi-sharqiy peshtoq
    arch(f, c-W, c+W, 0, HH, c-3.9, c+3.9, 0, 6.4, 'gisht', G, o, .9, back=0xd9c293, rise=4.2, trim=T); [rect(f.side(c+d*W, 0, d), *((-o, 5) if d > 0 else (-5, o)), 0, HH, 0, 'gisht', k(G, .9)) for d in (-1, 1)]
    slab(rp(f, c-W, c+W, -5, o), HH, 'tom', T); face('gisht', G, f.p(c+W, H, -5), f.p(c-W, H, -5), f.p(c-W, HH, -5), f.p(c+W, HH, -5)); cornice(f.sub(0, o), c-W, c+W, HH-.5, .7, .4, 'gisht', T); g = f.sub(0, .25); archface(g, c, 2.8, 0, 3, 1.5, .05, 'yogoch', 0x6b3f22, T, .25); [archface(g, c+d*2.6, 1.3, 1.2, 2.7, .9, .05, 'oyna', 0x2b5f86, 0x3f86b0, .16) for d in (-1, 1)]; archface(g, c, 5.4, 5.4, 6.4, 3, .03, 'tosh', 0x2c7fa3, 0x1f5f8f, .25)
    if lv() < 2: [box(f, c+d*5-.7, c+d*5+.7, y, y+1.5, o, o+.06, 'tosh', q) for d in (-1, 1) for y, q in ((1.6, 0x2c7fa3), (3.7, 0x1f5f8f), (5.8, 0x2c7fa3), (7.9, 0x1f5f8f), (10, 0x2c7fa3))]; box(f, c-5.6, c+5.6, 11.4, 12.5, o, o+.06, 'tosh', 0x1f5f8f); text(f, c, 11.65, .62, "JIDDAI MUBORAK JOME' MASJIDI", 0xf4e9c4, o+.07, .05, 10.6)
    [boxc(f, a, d, 0, o, 12) for a, d in ((c-W, c-3.9), (c+3.9, c+W))]
    x, z = E[0].xz(1.4, 1.6); lathe(x, z, [(1.55, 0), (1.45, 1), (1.3, 11.5), (1.6, 11.8), (1.6, 12.2), (1.25, 12.2), (1.25, 14.4), (1.5, 14.6)], 14, 'gisht', T); dome(x, z, 14.5, 1.3, 0x1f7a5a, 14, drum=.2, dc=T); kit.COL.append(['c', x, z, 1.6, 14]) # janubiy burchak minorasi
    if lv() < 2: [archface(F(x+math.cos(a)*1.26, z+math.sin(a)*1.26, (math.cos(a), math.sin(a))), 0, .6, 12.5, 13.5, .35, .03, 'oyna', 0x2c3436) for a in (0, pi/2, pi, 3*pi/2)]
    # hovli ayvoni: o'yma yog'och ustunlar
    for i in (7, 10):
        f = E[i]; o = 4.2; n = round(f.L/3.4); box(f, .3, f.L-.3, 5.6, 6.2, 0, o, 'yogoch', 0x7a4a26, True, True); box(f, .1, f.L-.1, 6.2, 6.5, 0, o+.3, 'tosh', T); terrace(f, .3, f.L-.3, .45, 0, o, 'granit', 0xa8a095)
        for j in range(n+1): s = .7+(f.L-1.4)*j/n; lathe(*f.xz(s, o-.4), [(.24, .45), (.24, .8), (.13, 1), (.2, 1.5), (.14, 3.6), (.1, 4.4), (.26, 5.1), (.3, 5.6)], 8, 'yogoch', 0x6b3c1e); post(f, s, o-.4, .25, 5)
    # shimoliy ko'cha darvozasi (hovli yo'lagi shu yerdan kiradi, tabaqalari ochiq) va yonidagi gumbazli minora
    e = E[12]; q = F(*e.xz(e.L, 0), e.n); c = 11.5; W = 17.6; r = q.sub(0, .5); BC = F(*q.xz(c+2.6, -1), (-q.n[0], -q.n[1])) # devor davomi: q.s 0..W
    for s0, s1, N in ((0, c-2.6, 2), (c+2.6, W, 1)):
        box(q, s0, s1, 0, 6.8, -1, 0, 'gisht', G, True); box(q, s0, s1, 0, 1.3, 0, .1, 'granit', RG); cornice(q, s0, s1, 6.3, .5, .3, 'gisht', T)
        for j in range(N): m = s0+(s1-s0)*(j+.5)/N; archface(q, m, 1.7, 1.5, 3, 1.2, .04, 'gisht', G2, T)
    arch(q, c-2.6, c+2.6, 0, 8.4, c-2.2, c+2.2, 0, 4.2, 'gisht', G, .5, 1.5, rise=2.5); arch(BC, 0, 5.2, 0, 8.4, .4, 4.8, 0, 4.2, 'gisht', G, 0, .02, rise=2.5); [rect(q.side(c+d*2.6, 0, d), *((-.5, 1) if d > 0 else (-1, .5)), 0, 8.4, 0, 'gisht', k(G, .9)) for d in (-1, 1)]; cornice(r, c-2.6, c+2.6, 8, .6, .4, 'gisht', T); slab(rp(q, c-2.6, c+2.6, -1, .5), 8.5, 'tom', T)
    for d in (-1, 1): # ochiq tabaqa
        s0, s1 = sorted((c+d*2.2, c+d*2.08)); box(q, s0, s1, .08, 4.3, -3.1, -1, 'metall', 0x2f3b40, True, True); lv() > 1 or [box(q, s0-.02, s1+.02, y, y+.1, -3, -1.1, 'metall', 0x8f7a48, True, True) for y in (.5, 2.1, 3.7)]
    lv() > 1 or box(q, c-2.2, c+2.2, 6.95, 7.8, .5, .56, 'tosh', 0x2b4f7d); boxc(q, 0, c-2.2, -1, .5, 8); boxc(q, c+2.2, W, -1, .5, 8)
    x, z = q.xz(W+4.4, -5.4); lathe(x, z, [(5.6, 0), (5.6, 1.4)], 8, 'granit', RG); lathe(x, z, [(5.4, 1.4), (5.2, 13), (5.7, 13.4), (5.7, 14), (4.7, 14), (4.7, 16.2), (5, 16.5)], 16, 'gisht', G); ribdome(x, z, 16.4, 4.7, TQ, 0x9fc4a8, 28)
    lathe(x, z, [(2.2, 19), (2.1, 22), (2.4, 22.3), (1.8, 22.4), (1.8, 25), (2.1, 25.2)], 8, 'gisht', T); ribdome(x, z, 25.1, 1.9, TQ, TD, 16); kit.COL.append(['c', x, z, 5.7, 20])
    if lv() < 2:
        for i in range(8):
            a = pi/8+i*pi/4; g = lambda r: F(x+math.cos(a)*r, z+math.sin(a)*r, (math.cos(a), math.sin(a))); archface(g(5.36), 0, 2.4, 3, 7, 1.6, .02, 'gisht', G2, T); archface(g(4.75), 0, 1.1, 14.4, 15.2, .6, .02, 'oyna', 0x2c3436, T); archface(g(1.82), 0, .8, 22.8, 24, .5, .02, 'oyna', 0x20282a, T)
    for a, d, r in ((E[12], 15, 3.4), (E[0], 34, 5)): x, z = a.xz(a.L-d if r < 4 else d, -7.5); lathe(x, z, [(r*1.05, H), (r*1.05, H+2.4), (r*1.15, H+2.6)], 16, 'gisht', G); ribdome(x, z, H+2.6, r, TQ, TD, 24)

# ---------- Hyundai saloni: Amir Temur shoh ko'chasi ----------
def hyundai(b):
    p = P(b); BR, FR = 0x6d584a, 0x1d1f22; H = 10; Y = 6.9
    for i, f in enumerate(edges(p)):
        if i in (b['front'], 8):
            n = max(2, round(f.L/2.5)); glaze(f, 0, f.L, .35, 3.5, n, FR, 0x1a252c); glaze(f, 0, f.L, 3.5, Y, n, FR, 0x8d9496 if i else 0x7f888b); box(f, 0, f.L, 0, .35, 0, .12, 'granit', 0x7a4a3c)
            if lv() < 2: [box(f, s-.22, s+.22, .35, 3.5, .02, .16, 'tosh', 0xe8eaea) for s in [f.L*(j+.5)/max(1, round(f.L/7.5)) for j in range(max(1, round(f.L/7.5)))] if abs(s-f.L/2) > 3]
        else: rect(f, 0, f.L, 0, Y, 0, 'metall', 0xa9adb0); box(f, 0, f.L, 0, .5, 0, .06, 'granit', 0x55585c); f.L > 8 and [pane(f, s-1.4, s+1.4, 4.2, 5.4, FR, 3, d=.02) for s in (f.L*.25, f.L*.75)]
        box(f, -.3, f.L+.3, Y, H, 0, .5, 'metall', BR, bot=True)
        if lv() == 0: # fibrobeton kassetalar chizig'i
            n = max(1, round(f.L/2.6)); [box(f, f.L*j/n-.02, f.L*j/n+.02, Y, H, .5, .515, 'metall', k(BR, .55)) for j in range(1, n)]; box(f, -.3, f.L+.3, (Y+H)/2-.02, (Y+H)/2+.02, .5, .515, 'metall', k(BR, .55))
    roof(p, H, .3, BR, 0xb4b7b9, 'metall', 6, b['seed']); f = Fr(b); c = f.L/2
    s = 7; y = 8.45 # belgi: qiya H, ellips ichida
    face('yozuv', 0xf2f3f4, *[f.p(s+math.cos(2*pi*i/24)*1.25, y+math.sin(2*pi*i/24)*.72, .56) for i in range(24)]); face('metall', BR, *[f.p(s+math.cos(2*pi*i/24)*1.08, y+math.sin(2*pi*i/24)*.57, .58) for i in range(24)])
    for d in (-.42, .42): face('yozuv', 0xf2f3f4, *[f.p(s+d+a, y+e, .6) for a, e in ((-.22, -.5), (.02, -.5), (.24, .5), (0, .5))])
    face('yozuv', 0xf2f3f4, *[f.p(s+a, y+e, .6) for a, e in ((-.45, -.16), (.42, .02), (.46, .16), (-.4, -.02))]); text(f, 13.4, 7.95, 1.05, 'HYUNDAI', 0xf4f5f6, .54, .12, 8.6)
    [box(f, *q, 'metall', BR, bot=True) for q in ((c-2.7, c-1.9, 0, 3.9, 0, 1.2), (c+1.9, c+2.7, 0, 3.9, 0, 1.2), (c-2.7, c+2.7, 3.2, 3.9, 0, 1.2))]; door(f, c-1.9, c+1.9, .05, 3.2, 0xe4e6e8, .4, .2, nx=4); [boxc(f, *q, 0, 1.2, 4) for q in ((c-2.7, c-1.9), (c+1.9, c+2.7))]
    for s in (12, 24, 46, 58): # bayroqli ustunlar
        x, z = f.xz(s, 9); cyl(x, z, .08, 0, 7.6, 6, 'metall', 0xe2e4e6); q = F(x, z, f.n); rect(q, .1, 1.1, 3.6, 7.3, 0, 'yozuv', 0x1b2f6b); face('yozuv', 0x1b2f6b, q.p(1.1, 3.6, -.01), q.p(.1, 3.6, -.01), q.p(.1, 7.3, -.01), q.p(1.1, 7.3, -.01)); post(q, 0, 0, .12, 7)

# ---------- «O'zbekiston» tantanalar saroyi ----------
def ozbekiston(b):
    p = P(b); W, W2, GN, GD = 0xd8c6a0, 0xc9b58c, 0x4c5c54, 0xb8963e; H = 10.4; f = Fr(b)
    def crown(g, m, w, y): # deraza ustidagi o'yma toj
        if lv() < 2: box(g, m-w/2-.2, m+w/2+.2, y, y+.16, 0, .16, 'tosh', GN); [face('tosh', GN, g.p(m-r, y+.16+e, .1), g.p(m+r, y+.16+e, .1), g.p(m, y+.16+e+r*.55, .1)) for r, e in ((w*.42, 0), (w*.2, .22))]
    def awin(g, m, w, y0, ys, back=0x3b2f2c): archface(g, m, w, y0, ys, w*.42, .05, 'oyna', back, 0xeadfc6, .16, False); crown(g, m, w, ys+w*.42+.12); lv() or [rect(g, m-.03, m+.03, y0, ys+w*.38, .08, 'metall', 0x2a2422), rect(g, m-w/2, m+w/2, ys-.03, ys+.03, .08, 'metall', 0x2a2422)]
    for i, e in enumerate(edges(p)):
        rect(e, 0, e.L, 0, H, 0, 'tosh', W if i != 0 else W2)
        if lv() == 0: [rect(e, 0, e.L, y, y+.035, .012, 'tosh', k(W, .72)) for y in [1.1+.62*j for j in range(14)]]
        box(e, 0, e.L, 0, .8, 0, .08, 'granit', 0x5a5148); cornice(e, 0, e.L, H-.5, .5, .45, 'tosh', 0xe6d8b8)
        if i != b['front']:
            n = max(1, round(e.L/4.4))
            for j in range(n): m = (j+.5)*e.L/n; awin(e, m, 1.5, 5.9, 7.6); pane(e, m-.75, m+.75, 1.5, 3.9, 0x4a3526, 2, .03, .02)
    roof(p, H, .7, W, 0x9c978d, 'tosh', 4, b['seed']); L = f.L; c = L/2; o = 5.2; hw = 7.2
    for d in (-1, 1): # yon qanotlar: baland tor vitraj, chetda arkali deraza
        m = c+d*9.6; box(f, m-1.5, m+1.5, .8, H-.2, 0, .3, 'tosh', W2); rect(f, m-.75, m+.75, 1.1, 8.9, .33, 'oyna', 0x2d2523); lv() > 1 or [rect(f, m-.75, m+.75, y, y+.07, .36, 'metall', 0x1e1a18) for y in (2.9, 4.9, 6.9)]; crown(f.sub(0, .3), m, 1.6, 8.95)
        for q in (12.8, 16): m = c+d*q; awin(f, m, 1.9, 5.7, 7.7); rect(f, m-.95, m+.95, 1.2, 4, .04, 'oyna', 0x4a3328); box(f, m-1.1, m+1.1, 4, 4.16, 0, .12, 'tosh', GN)
    for d, w in ((0, 1.3), (-1.7, 1.3), (1.7, 1.3), (-4.8, 2.2), (4.8, 2.2)): awin(f, c+d, w, 5.9, 7.7 if w > 2 else 7.4)
    # to'lqinsimon peshtoq va yozuvlar
    box(f, c-7.4, c+7.4, H, H+1.1, -.5, .25, 'tosh', W, True); n = 12; Q = [(c-3.6+7.2*i/n, H+1.1+math.sin(pi*i/n)*1.3) for i in range(n+1)]
    face('tosh', W, f.p(c-3.6, H, .35), f.p(c+3.6, H, .35), *[f.p(s, y, .35) for s, y in Q[::-1]]); [face('tosh', GN, f.p(a, y, .5), f.p(a2, y2, .5), f.p(a2, y2+.22, .5), f.p(a, y+.22, .5)) for (a, y), (a2, y2) in zip(Q, Q[1:])]; [face('tosh', k(W, .8), f.p(a2, y2, .35), f.p(a, y, .35), f.p(a, y, -.5), f.p(a2, y2, -.5)) for (a, y), (a2, y2) in zip(Q, Q[1:])]
    text(f, c, H+.95, .72, "O'ZBEKISTON", GD, .37, .12, 6.2); text(f, c-5.6, H+.25, .5, 'TANTANALAR', GD, .27, .1, 3.5); text(f, c+5.6, H+.25, .5, 'SAROYI', GD, .27, .1, 3.2)
    # ayvon: qora ustunlar, naqshli peshayvon
    pl = [(c-hw, 0), (c-hw, 3.4), (c-3.2, o), (c+3.2, o), (c+hw, 3.4), (c+hw, 0)]; xz = [f.xz(s, d) for s, d in pl]; slab(xz, 5.35, 'tosh', W); slab(xz, 4.3, 'tosh', 0xe9dfca, False); slab(xz, .75, 'tosh', 0xcfc8ba)
    for (s0, d0), (s1, d1) in zip(pl, pl[1:]):
        a, z = f.p(s0, 0, d0), f.p(s1, 0, d1); u = lambda y: (face('tosh', W, (a[0], 4.3, a[2]), (z[0], 4.3, z[2]), (z[0], 5.35, z[2]), (a[0], 5.35, a[2])),) if y else face('granit', 0x3a3532, (a[0], 0, a[2]), (z[0], 0, z[2]), (z[0], .75, z[2]), (a[0], .75, a[2])); u(1); u(0)
        l = math.hypot(z[0]-a[0], z[2]-a[2]); nn = ((z[2]-a[2])/l, -(z[0]-a[0])/l); nn = nn if nn[0]*f.n[0]+nn[1]*f.n[1] > -.01 and (nn[0]*f.n[0]+nn[1]*f.n[1] > .1 or True) else (-nn[0], -nn[1]); g = F(a[0], a[2], nn, l)
        if (g.p(l, 0)[0]-z[0])**2+(g.p(l, 0)[2]-z[2])**2 > .01: g = F(z[0], z[2], (-nn[0], -nn[1]) if (F(z[0], z[2], nn).p(l, 0)[0]-a[0])**2+(F(z[0], z[2], nn).p(l, 0)[2]-a[2])**2 > .01 else nn, l)
        box(g, 0, l, 5.35, 5.6, -.2, .15, 'tosh', GN, True); lv() > 1 or [box(g, l*j/3+.2, l*(j+1)/3-.2, 4.5, 5.1, 0, .05, 'tosh', GN) for j in range(3)]
    for s, d in ((c-hw+.4, 3.1), (c-3, o-.4), (c+3, o-.4), (c+hw-.4, 3.1), (c-3, .5), (c+3, .5)): column(*f.xz(s, d), .24, .75, 4.3, 'granit', 0x22282a, n=12); post(f, s, d, .28, 4.3)
    kit.DECK.append([*f.xz(c, 0), *f.xz(c, o-.3), .75, .75, 12]); stairs(f, c-3, c+3, .75, 5, o, 0xb9b1a2, mat='tosh')
    glaze(f, c-2.1, c+2.1, .8, 4, 4, 0x3a2418, 0x3a2a20, (3,)); [glaze(f, c+d*4.9-1.7, c+d*4.9+1.7, .9, 3.9, 3, 0x3a2418, 0x4a3326) for d in (-1, 1)]; [box(f, c+d*2.7-.35, c+d*2.7+.35, .8, 4, 0, .06, 'tosh', 0x9c7436) for d in (-1, 1)]

# ---------- Islomobod choyxonasi turgan burchak: Samarqand va Muhiddinov ko'chalari, 77-uy ----------
def choyxona(b):
    p = P(b); OR, WH = 0xd4703f, 0xf2f0ea; H = 7.8; E = edges(p)
    S = st(wall=OR, trim=WH, g=4.1, bay=3.7, w=1.5, wh=1.9, sill=1.15, fr=0x7a4320, seed=b['seed'], base=0x5b4636, bh=.9, eq=0, acs=0, glass=0x2a2f33); mass(p, 0, H, 2, S, b['free'], -1, rf=False)
    for f in E:
        if f.L < 2: continue
        cornice(f, 0, f.L, 3.95, .4, .28, 'tosh', WH, 2); box(f, 0, f.L, H-.35, H, 0, .15, 'tosh', WH)
        if lv() < 2: [box(f, s0, s1, .9, H-.35, 0, .1, 'tosh', WH) for s0, s1 in ((0, .55), (f.L-.55, f.L))]
        if lv() == 0: [box(f, s0, s1, 1.1+j*.42, 1.14+j*.42, .1, .115, 'tosh', OR) for s0, s1 in ((0, .55), (f.L-.55, f.L)) for j in range(6)]
    a, q = inset(p, -1), inset(p, 3.2); n = len(p); slab(a, H, 'tosh', 0xe6e2d8, False); slab(q, H+2, 'tom', 0x7d6a5c)
    for i in range(n):
        j = (i+1) % n; A, B, C, D = a[i], a[j], q[j], q[i]; face('tom', 0x846e5f, (B[0], H+.2, B[1]), (A[0], H+.2, A[1]), (D[0], H+2, D[1]), (C[0], H+2, C[1])); face('metall', 0x5a4032, (B[0], H, B[1]), (A[0], H, A[1]), (A[0], H+.2, A[1]), (B[0], H+.2, B[1]))
    f = Fr(b); c = f.L/2; box(f, c-2, c+2, 0, 4.1, 0, .35, 'tosh', WH); arch(f, c-1.7, c+1.7, .1, 4, c-1.2, c+1.2, .1, 2.6, 'tosh', OR, .42, .06, back=0x6b3f22, rise=.9, trim=WH); lv() or door(f, c-1, c+1, .1, 2.6, 0x4a2a16, .52, .12); sign(f, c, 4.5, min(9, f.L*.6), 1, 'ISLOMOBOD CHOYXONASI', 0x5a2412, 0xffe7b0, .12)

# ---------- «Gumbaz» restorani: Mashrab ko'chasi ----------
def gumbaz(b):
    p = P(b); WH, BR = 0xeceae4, 0x7a4430; H = 8.4; E = edges(p); S = st(wall=WH, trim=None, corn=WH, g=4.4, bay=4.2, w=2.6, wh=1.8, sill=.9, fr=0x6b3a22, nx=3, seed=b['seed'], base=BR, bh=1.1, eq=5, acs=.2, ch=.7, co=.55); mass(p, 0, H, 2, S, b['free'], -1); f = Fr(b); L = f.L; c = L/2; o = 3.4
    for i in (3, 5): box(E[i], 0, E[i].L, 0, 3.7, 0, .12, 'gisht', 0x8a4a34); box(E[i], 0, E[i].L, 3.7, 4.6, 0, .3, 'tosh', WH, bot=True)
    rect(f, .4, L-.4, .3, 3.7, .06, 'tosh', BR); n = 9; B = (L-.8)/n # oldi: oynavand ayvon, tepasida uzun balkon
    for i in range(n): glaze(f, .4+i*B+.25, .4+(i+1)*B-.25, .5, 3.4, 3, 0x4a2a1a, 0x1e262a, (2.7,), o=.1)
    lv() or door(f, c-1, c+1, .35, 2.75, 0xd8b06a, .3, .12)
    box(f, 0, L, 3.8, 4.35, 0, o, 'tosh', WH, bot=True); rail(f, .1, L-.1, 4.35, 1, o-.1, 0x5a3626, .2); [(column(*f.xz(.6+(L-1.2)*i/n, o-.4), .26, .3, 3.8, 'tosh', BR, n=10), post(f, .6+(L-1.2)*i/n, o-.4, .3, 3.8)) for i in range(n+1)]
    terrace(f, 0, L, .3, 0, o, 'granit', 0xb08a72); box(f, 0, L, 0, .15, o, o+.4, 'granit', 0x9c7862); text(f, c, H+.95, 1.1, 'GUMBAZ', 0xb5231c, -.1, .16, 9); sign(f, c, 4.45, 8, .85, 'MILLIY TAOMLAR', 0x7a1f1f, 0xffe7b0, o-.05)

# ---------- «Latin» joylashgan uy: Mangulik ko'chasi ----------
def latin(b):
    p = P(b); WL, BK, DK = 0xd6d8d9, 0x9a7259, 0x2c2f33; H = 33; n = 10; g = 4.2; fh = (H-g-1)/(n-1); E = edges(p)
    for i, f in enumerate(E):
        m = max(1, round(f.L/4.4)); B = f.L/m; W = []
        for q in range(n-1): y = g+fh*q; W += [((j+.5)*B-.65, (j+.5)*B+.65, y+.8, y+2.4) for j in range(m)]
        holes(f, 0, f.L, g, H, W, 'tosh', WL, 0, .2)
        for a, e, c, d in W: pane(f, a, e, c, d, 0x2a2c2e, 2)
        for j in range(m):
            s = (j+.5)*B
            if lv() < 2: [box(f, s-.72, s+.72, W[q*m][3], W[q*m][3]+fh-1.6, 0, .05, 'yogoch', BK) for q in range(n-1)]; rect(f, s-.72, s+.72, g, g+.8, .05, 'yogoch', BK)
            else: rect(f, s-.7, s+.7, g+.8, H-.4, .05, 'tosh', k(BK, .75))
        [box(f, s0, s1, g, H, 0, .12, 'tosh', 0x4a4e54) for s0, s1 in ((0, .8), (f.L-.8, f.L))]; box(f, -.7, f.L+.7, H, H+.5, 0, .8, 'metall', 0x3a3d42, bot=True)
        w = max(1, round(f.L/4.7)); A = f.L/w; rect(f, 0, f.L, 0, g, 0, 'granit', DK); [glaze(f, j*A+.35, (j+1)*A-.35, .9, 3.1, 3, 0x141517, 0x24343d, o=.05) for j in range(w)]; box(f, -.3, f.L+.3, 3.3, g+.2, 0, .9, 'metall', 0x24272b, bot=True)
        if i in (0, 2): # burchakdagi balkonlar
            for q in range(n-1): y = g+fh*q; box(f, .9, 3.4, y-.05, y+.12, 0, 1.2, 'tosh', 0xc2c4c6, bot=True); rail(f, .9, 3.4, y+.12, 1, 1.15, 0x34383c, .2)
    roof(p, H, .9, 0x5a5e63, 0x8d9094, 'tosh', 5, b['seed']); f = Fr(b); text(f, f.L*.28, 3.5, .56, 'LATIN', 0xf4f5f6, .92, .08, f.L*.4); text(f, f.L*.72, 3.52, .5, 'RESTORAN', 0xe05a5a, .92, .08, f.L*.4); f2 = E[0]; text(f2, f2.L/2, 3.5, .56, 'LATIN', 0xf4f5f6, .92, .08, 6)
    c = f.L/2; lv() or door(f, c-.9, c+.9, .1, 3, 0xd8dadc, .12, .1); stairs(f, c-1.2, c+1.2, .3, 2, .1, 0x777a7e)

# ---------- Royal Garden: oq sopol qoplamali minoralar ----------
def royal(b):
    p = P(b); WL, DK = 0xe4e6e8, 0x474c52; H = 33.5; n = 10; g = 4.2; fh = (H-g-1.4)/(n-1)
    for i, f in enumerate(edges(p)):
        end = f.L < 25; m = 2 if end else max(1, round(f.L/3.5)); B = f.L/m; W = []
        for q in range(n-1):
            y = g+fh*q; W += [(s-.75, s+.75, y+.75, y+2.4) for s in ([f.L*.5-1.5, f.L*.5+1.5] if end else [(j+.5)*B for j in range(m)])]
        holes(f, 0, f.L, g, H-1.4, W, 'tosh', WL, 0, .2)
        for a, e, c, d in W: pane(f, a, e, c, d, 0x1c1e20, 2)
        box(f, 0, f.L, H-1.4, H, 0, .12, 'tosh', DK)
        if end: # o'rtadagi qora yo'lak
            c = f.L/2; Z = [(g, g+.75)]+[(g+fh*q+2.4, g+fh*(q+1)+.75 if q < n-2 else H-1.4) for q in range(n-1)]; [rect(f, s0, s1, g, H-1.4, .03, 'tosh', DK) for s0, s1 in ((c-3.2, c-2.25), (c-.75, c+.75), (c+2.25, c+3.2))]; [rect(f, s0, s0+1.5, y, y2, .03, 'tosh', DK) for y, y2 in Z for s0 in (c-2.25, c+.75)]
        else:
            if lv() == 0: [rect(f, 0, f.L, g+fh*q+.3, g+fh*q+.335, .012, 'tosh', k(WL, .75)) for q in range(n-1)]; [rect(f, j*B-.02, j*B+.02, g, H-1.4, .012, 'tosh', k(WL, .75)) for j in range(1, m)]
            for j in range(1, m, 4): [(box(f, j*B+.3, (j+1)*B-.3, g+fh*q+.1, g+fh*q+.25, 0, 1.2, 'tosh', 0xc9ccd0, bot=True), rail(f, j*B+.3, (j+1)*B-.3, g+fh*q+.25, 1, 1.15, 0x2a2d30, .22)) for q in range(n-1)] if lv() < 2 else 0
            [box(f, s0, s1, g, H-1.4, 0, .06, 'tosh', DK) for s0, s1 in ((0, .9), (f.L-.9, f.L))]
        w = max(1, round(f.L/5)); A = f.L/w; rect(f, 0, f.L, 0, g, 0, 'granit', 0x3a3e43); [glaze(f, j*A+.3, (j+1)*A-.3, .4, 3.2, 3, 0x141517, 0x24343d, o=.05) for j in range(w)]; box(f, 0, f.L, 3.5, g, 0, .5, 'metall', 0x25282c, bot=True)
    roof(p, H, 1, DK, 0x8d9094, 'tosh', 6, b['seed']); f = Fr(b); lv() or door(f, f.L/2-1.1, f.L/2+1.1, .1, 3.1, 0xd8dadc, .3, .12); text(f, f.L/2, 3.55, .5, 'ROYAL GARDEN', 0xe8c868, .52, .08, 9); text(f, f.L/2, H-1.15, .9, 'ROYAL GARDEN', 0xf0f1f2, .14, .1, 14)

# ---------- Toshkent mehmonxonasi: dumaloq kirish, oq ustunlar ----------
def toshkent(b):
    p = P(b); WL, GR, BL = 0xdeddd8, 0x15876a, 0x8c9bb0; H = 8.4; E = edges(p); R = range(1, 13)
    for i, f in enumerate(E):
        if i in R: continue
        if i in (0, 13, 14):
            n = max(1, round(f.L/3.6)); B = f.L/n; rect(f, 0, f.L, 6.5, H, 0, 'tosh', WL); rect(f, 0, f.L, 0, .8, 0, 'granit', 0x4b4d50)
            for j in range(n): glaze(f, j*B+.3, (j+1)*B-.3, .8, 6.5, 3, 0x23262a, 0x26221a, (2.7, 4.6), o=-.35); rect(f, j*B+.3, (j+1)*B-.3, 5.7, 6.5, -.2, 'tosh', 0xb9b7b0)
            [box(f, max(0, j*B-.32), min(f.L, j*B+.32), 0, 6.5, -.4, .3, 'tosh', WL) for j in range(n+1)]; box(f, 0, f.L, H-.25, H+.1, 0, .3, 'tosh', 0xeceae4)
        else: facade(f, f.L, 0, H, 2, st(wall=0xd6d2c6, g=4.2, bay=3.4, w=1.6, wh=1.9, fr=0xe8e8e4, seed=b['seed'], base=0x6a6c6e, acs=.2))
    roof(p, H, .4, WL, 0x9a9c9e, 'tosh', 7, b['seed'])
    V = [p[i] for i in range(1, 14)]; cx, cz = (V[0][0]+V[-1][0])/2, (V[0][1]+V[-1][1])/2
    for i in R: # rotonda
        f = E[i]; glaze(f, 0, f.L, .3, 6.2, 1, 0x3a3a34, 0x3b3322, (2.9, 4.6)); box(f, -.05, f.L+.05, 0, .3, 0, .3, 'granit', 0x55585c); box(f, -.1, f.L+.1, 6.2, 6.9, 0, .5, 'tosh', 0xeceae4, bot=True); rect(f, 0, f.L, 6.9, 9.4, .2, 'tosh', BL); box(f, -.1, f.L+.1, 9.4, 9.9, 0, .5, 'tosh', 0xeceae4, bot=True)
        if lv() == 0: [beam(f.p(a, 7, .22), f.p(c, 9.35, .22), .05, 'tosh', 0xe9ebee) for a, c in ((0, f.L), (f.L, 0))]; disc(f, f.L/2, 8.2, .23, .3, 0xe9ebee, 'tosh', 6)
    slab(inset(p, -.4)[1:14], 9.9, 'tom', 0xd8d6d0); f = E[7]; a = math.atan2(E[6].n[1]+E[7].n[1], E[6].n[0]+E[7].n[0]); r = max(math.hypot(v[0]-cx, v[1]-cz) for v in V); arctext(cx, cz, r*.82, a, 10, 1.3, 'TOSHKENT', GR, d=.14)
    f = E[0]; box(f, f.L/2-1.2, f.L/2+1.2, .05, 3.1, -.35, -.2, 'metall', 0x2a2c30); lv() or door(f, f.L/2-1.1, f.L/2+1.1, .1, 3, 0xd9b45a, 0, .15); text(f, f.L*.78, H+.45, 1, 'HOTEL', GR, .05, .12, 6); f = E[13]; text(f, f.L*.5, H+.45, .9, 'MEHMONXONA', GR, .05, .12, 9); g = E[6]; door(g, g.L/2-.75, g.L/2+.75, .3, 2.85, 0xd9b45a, .1, .08)

# ---------- Andijon kuranti: mehmonxona hovlisidagi qovurg'ali minora (tepasi daraxt ortida: soati taxminiy) ----------
def kuranti(b):
    f = F(0, 0, tuple(b['dir'])); A, B = 0xb9c2c9, 0x7e8b96; a0 = math.atan2(f.n[1], f.n[0]); box(f, -2.6, 2.6, 0, .35, -2.6, 2.6, 'granit', 0x8f9498, True); box(f, -2.1, 2.1, .35, .7, -2.1, 2.1, 'granit', 0xa3a8ac, True)
    for i in range(4):
        n = (math.cos(a0+i*pi/2), math.sin(a0+i*pi/2)); g = F(n[0]*1.25, n[1]*1.25, n); rect(g, -1.25, 1.25, .7, 15.2, 0, 'tosh', B)
        for j, h in enumerate((13.2, 14.6, 16, 14.6, 13.2)): s = -1.12+j*.56; box(g, s-.15, s+.15, .7, h, 0, .42 if j != 2 else .55, 'tosh', A, True) # qovurg'alar
        q = F(n[0]*1.85, n[1]*1.85, n); box(q, -1.05, 1.05, 10.6, 12.7, -.3, 0, 'tosh', 0x4a545c, True, True); disc(q, 0, 11.65, .01, .92, 0xd8dde0, d=.06); disc(q, 0, 11.65, .08, .82, 0xf7f6f0, 'yozuv')
        if lv() < 2: [box(q, math.sin(j*pi/6)*.68-.03, math.sin(j*pi/6)*.68+.03, 11.65+math.cos(j*pi/6)*.68-.07, 11.65+math.cos(j*pi/6)*.68+.07, .08, .1, 'metall', 0x222222) for j in range(12)]
        beam(q.p(0, 11.65, .12), q.p(.34, 11.95, .12), .08, 'metall', 0x1a1a1a); beam(q.p(0, 11.65, .13), q.p(-.12, 12.3, .13), .05, 'metall', 0x1a1a1a)
    slab(rp(F(0, 0, f.n), -1.25, 1.25, -1.25, 1.25), 15.2, 'tom', A); cyl(0, 0, .05, 15, 17.6, 6, 'metall', 0xd8dadc); boxc(f, -2, 2, -2, 2, 14)

# ---------- EVOS va Penta Zone Mini: Lermontov ko'chasi panoramasi ----------
def evos(b):
    p = P(b); E = edges(p); f = Fr(b); L = f.L; H = b['h']; W, W2, OR, GR = 0xe9ebed, 0xc9cdd1, 0xe8521c, 0x0b8a50; n = len(p)
    def panels(e, y0, y1, o, step=1.6): # alyukobond choklari
        if lv() == 0: [box(e, e.L*j/m-.012, e.L*j/m+.012, y0, y1, o, o+.008, 'metall', k(W, .5)) for m in [max(1, round(e.L/step))] for j in range(1, m)]
    def evosign(e, m, y, h, o): # E uchta chiziqdan iborat
        a = m-h*1.92
        for j, (w0, w1) in enumerate(((0, .98), (.12, .9), (0, .98))): box(e, a+w0*h, a+w1*h, y+j*h*.375, y+j*h*.375+h*.25, o, o+.16, 'yozuv', GR, bot=True)
        text(e, m+h*.62, y, h, 'VOS', GR, o, .16, h*3.6, font='ariblk.ttf')
    for i, e in enumerate(E):
        if i == b['front']: continue
        rect(e, 0, e.L, 0, H, 0, 'metall', W2); box(e, 0, e.L, 0, .4, 0, .06, 'granit', 0x6c6f73); box(e, 0, e.L, H-.85, H, 0, .5, 'metall', OR, bot=True); panels(e, .4, H-.85, 0, 2)
    e = E[(b['front']+1) % n]; m = max(1, round(e.L/4)) # g'arbiy (chorraha) tomoni
    glaze(e, 0, e.L, .4, 3.2, m*2, 0x3a3d40, 0x26353c); [box(e, max(0, e.L*j/m-.2), min(e.L, e.L*j/m+.2), 0, 3.3, 0, .2, 'metall', OR) for j in range(m+1)]
    box(e, 0, e.L+1.1, 3.35, 4.2, 0, 1.1, 'metall', W, bot=True); box(e, 0, e.L, 4.2, H-.85, 0, .45, 'metall', W); glaze(e, .8, e.L-.8, 4.5, 6.4, m, 0x3a3d40, 0x33454f, o=.47); evosign(e, e.L-3.6, 6.85, .85, .5)
    # old tomoni
    N = 5; B = L/N; rect(f, 0, L, 0, 3.35, -.01, 'metall', W2)
    for j in range(N):
        a, c = j*B+.2, (j+1)*B-.2; m = (a+c)/2; dr = j in (1, 3)
        rect(f, a, c, .15, 3.3, .02, 'yozuv', 0xb99c74 if j < 2 else 0xa08a78); glaze(f, a, c, .15, 3.3, 4, 0x2d3033, 0x2a3a41 if j < 2 else 0x4a4440, (2.7,), o=.05)
        if j > 1 and lv() < 2: [face('yozuv', 0xd9c6b4, f.p(m+q*1.95-.22, .4, .075), f.p(m+q*1.95+.22, .4, .075), f.p(m+q*(1.95-.55)+.3, 3.2, .075), f.p(m+q*1.95-.3, 3.2, .075)) for q in (-1, 1)] # pardalar
        if dr: box(f, m-1.15, m-1.05, .12, 2.7, .05, .16, 'metall', 0x1d1f21); box(f, m+1.05, m+1.15, .12, 2.7, .05, .16, 'metall', 0x1d1f21); door(f, m-1.05, m+1.05, .12, 2.65, 0x1d1f21, .3, .2, nx=2); j == 1 and rect(f, m-1.05, m+1.05, 2.72, 3.1, .14, 'yozuv', GR); j == 1 and text(f, m, 2.8, .22, 'EVOS', 0xffffff, .14, .02, font='ariblk.ttf')
    for j in range(N+1): s = min(L-.2, max(.2, j*B)); box(f, s-.2, s+.2, 0, 3.35, 0, .3, 'metall', OR)
    box(f, -.4, L+.4, 0, .14, 0, 1.2, 'granit', 0x9b9ea1); box(f, -1.1, L+.4, 3.35, 4.2, 0, 1.1, 'metall', W, bot=True); panels(f, 3.35, 4.2, 1.1); box(f, 0, L, 4.2, H, 0, .45, 'metall', W, bot=True); panels(f, 6.95, H, .45, 1.2)
    if lv() < 2: [box(f, s-.1, s+.1, 3.33, 3.36, .5, .7, 'yozuv', 0xfff2cf, bot=True) for s in [1.2+2.1*i for i in range(int((L-1)/2.1)+1)]]
    # bannerlar
    for a, c, T, img in ((.7, L*.5-.12, ('Quvnoq', 'lahzalar', 'shu yerda!'), 1), (L*.5+.12, L-.5, ('Har kuni', 'yangi', 'sarguzasht!'), 2)):
        box(f, a, c, 4.35, 6.35, .45, .53, 'yozuv', 0xd9261c); w = c-a
        if lv() > 1: continue
        [text(f, a+1.75, 5.52-i*.5, .34, t, 0xffffff, .53, .01, 2.9, font='ariblk.ttf') for i, t in enumerate(T)]; text(f, a+1.2, 6.05, .17, 'PENTA ZONE', 0xffffff, .53, .01)
        m = a+w*.56; face('yozuv', 0xf6a51c, *[f.p(m+math.cos(2*pi*i/18)*2.05, 5.33+math.sin(2*pi*i/18)*.88, .535) for i in range(18)])
        for dx, dy, r, q in ((-.9, .2, .34, 0x2f7fd0), (-.35, -.3, .4, 0xf4e1c8), (.15, .3, .38, 0x35a853), (.65, -.25, .42, 0xf4e1c8), (1.15, .2, .34, 0xffd23e), (-.1, .02, .22, 0xd9261c), (.5, .35, .2, 0x8b4fc0)): disc(f, m+dx, 5.33+dy, .54+abs(dx)*.003, r, q, 'yozuv', 12)
        if img == 2: [text(f, c-1.35, 5.52-i*.5, .3, t, 0xffffff, .53, .01, 2.1, font='ariblk.ttf') for i, t in enumerate(("O'yin.", 'Kulgi.', "Do'stlik!"))]
    # to'lqin: chapda ingichka, o'ngda keng to'q sariq maydon
    q = lambda s: (lambda t: t*t*(3-2*t))(max(0, min(1, (s-L*.44)/(L*.22)))); m = [26, 12, 6][lv()]; yb = lambda s: H-.75-q(s)*1.45; yt = lambda s: H+.02+q(s)*.35+.12*math.sin(q(s)*pi); o = .62
    X = [-.05+(L+.1)*i/m for i in range(m+1)]; gy = lambda s: 6.42+.5*(1-q(s))
    for a, c in zip(X, X[1:]):
        face('metall', OR, f.p(a, yb(a), o), f.p(c, yb(c), o), f.p(c, yt(c), o), f.p(a, yt(a), o)); face('metall', k(OR, .6), f.p(a, yb(a), .45), f.p(c, yb(c), .45), f.p(c, yb(c), o), f.p(a, yb(a), o)); face('metall', OR, f.p(a, yt(a), o), f.p(c, yt(c), o), f.p(c, yt(c), -.3), f.p(a, yt(a), -.3)); face('metall', k(OR, .8), f.p(c, H-.4, -.3), f.p(a, H-.4, -.3), f.p(a, yt(a), -.3), f.p(c, yt(c), -.3))
        gy(a) > 6.44 and face('oyna', 0x3c5a70, f.p(a, 6.4, .47), f.p(c, 6.4, .47), f.p(c, gy(c), .47), f.p(a, gy(a), .47))
    for s, d in ((-.05, -1), (L+.05, 1)): g = f.side(s, 0, d); rect(g, *((-o, .3) if d > 0 else (-.3, o)), yb(s), yt(s), 0, 'metall', OR)
    evosign(f, 4.1, 7, .95, .47); r = L*.8; text(f, r-1.95, 7.85, .7, 'PENTA', 0xf7f8f9, o, .14, font='ariblk.ttf'); text(f, r+2.05, 7.85, .7, 'ZONE', 0xf7f8f9, o, .14, font='ariblk.ttf'); text(f, r+.4, 7.0, .62, 'MINI', 0xf7f8f9, o, .14, font='ariblk.ttf')
    if lv() < 2: face('yozuv', 0x7fb2dd, *[f.p(r+.1+x*.62, 8.15+y*.75, o+.17) for x, y in ((-.75, -.1), (.55, -.05), (.95, .3), (.35, .55), (.2, 1), (-.15, .6), (-.6, .4))])
    roof(p, H-.3, .3, W, 0x9b9fa3, 'metall', 6, b['seed'])

# ---------- Bananza: Toshkent ko'chasi panoramasi va kechki suratlar. Moviy uy + oldidagi uzun kafe ----------
def bananza(b):
    p = P(b); i = b['front']; n = len(p); f = Fr(b); L = f.L; D = b['old'][0]; c = L/2; H = b['h']; Y = 4.35
    Q = [v for j, v in enumerate(p) if (j-i) % n not in (n-1, 0, 1, 2)]; SK, TL, OG, WH, RD = 0x62b2d6, 0x16828e, 0xd8784a, 0xefebe1, 0xd9261c
    # uy
    for e in edges(Q):
        fr = e.n[0]*f.n[0]+e.n[1]*f.n[1] > .9; N = max(1, round(e.L/3.3)); B = e.L/N; W = []; y0 = Y if fr else 0; end = e.L < 20
        for a in range(N):
            for z in range(4):
                y = 1.1+z*2.95
                if y > y0 and not (end and a in (0, N-1)): W.append((a*B+B/2-.62, a*B+B/2+.62, y, y+1.5, a, z))
        if lv() < 2: holes(e, 0, e.L, y0, H, [w[:4] for w in W], 'tosh', TL, 0, .16, 0xe6e8e6)
        else: rect(e, 0, e.L, y0, H, 0, 'tosh', TL)
        for a, d, y, z, j, fl in W: pane(e, a, d, y, z, 0xf2f3f2, 2, d=.16); lv() or (a > 1 and (j*7+fl*3) % 11 == 0 and ac(e, a-.65, y-.2))
        if lv() < 2:
            for a in range(N): # moviy va to'q sariq maydonlar
                for z in range(4):
                    y = 1.1+z*2.95
                    if y+1.5 < y0: continue
                    q = OG if (a*5+z*3) % 13 in (0, 1) or (a % 6 == 4 and z > 1) else SK; x = a*B; m = max(y0, y-.62)
                    if a % 6 == 5: continue
                    if any(w[4] == a and w[5] == z for w in W): [rect(e, *r, .015, 'tosh', q) for r in ((x+.12, x+B/2-.62, m, y+1.95), (x+B/2+.62, x+B-.12, m, y+1.95), (x+B/2-.62, x+B/2+.62, y+1.5, y+1.95), (x+B/2-.62, x+B/2+.62, m, y)) if r[3] > r[2]]
                    else: rect(e, x+.12, x+B-.12, m, y+1.95, .015, 'tosh', q)
        cornice(e, 0, e.L, H-.35, .35, .35, 'tosh', 0x0f6b76)
        if fr and lv() < 2: [box(e, s-.16, s+.16, Y, H, .02, .3, 'metall', 0xb9bdc1) for s in (e.L*.2, e.L*.74)]
    slab(inset(Q, .25), H+.02, 'tom', 0x8d8a84); e = max((e for e in edges(Q)), key=lambda e: e.n[0]*f.n[0]+e.n[1]*f.n[1])
    for s0, s1 in ((1, e.L*.36), (e.L*.62, e.L-1)): # tomdagi qiya shiyponlar
        a, z = [e.p(s, H+1.1, .7) for s in (s0, s1)]; d, g = [e.p(s, H+2.7, -8) for s in (s0, s1)]; face('metall', 0x6b5447, a, z, g, d); face('metall', 0x4d3c33, z, a, d, g); [beam(e.p(s, H, -.4), e.p(s, H+1.25, -.4), .1, 'metall', 0x4d3c33) for s in (s0+.2, (s0+s1)/2, s1-.2)]; [beam(e.p(s, H, -7.6), e.p(s, H+2.6, -7.6), .1, 'metall', 0x4d3c33) for s in (s0+.2, (s0+s1)/2, s1-.2)]
    # kafe: qora romli vitrina, iliq yorug', oq peshtoq
    mx = L-13.5; BK = 0x1c1b1b
    for d, s in ((-1, 0), (1, L)): g = f.side(s, 0, d); a, z = (-D, 0) if d < 0 else (0, D); rect(g, a, z, 0, Y, 0, 'metall', 0x3a3230); glaze(g, a+.3, z-.3, .9, 3.1, 4, BK, 0x26302f, o=.03)
    rect(f, 0, L, 0, 3.4, 0, 'metall', 0x2a2422)
    for a, z in ((.2, c-1.7), (c+1.7, mx-.3)):
        rect(f, a, z, 1, 2.45, .015, 'yozuv', 0x8f6a42); m = round((z-a)/2.3); glaze(f, a, z, .95, 3.2, m, BK, 0x231f1c, (2.5,), o=.04)
        for j in range(m):
            s = a+(z-a)*(j+.5)/m; w = (z-a)/m*.42
            box(f, s-w, s+w, .12, .9, .02, .1, 'yogoch', 0x4a2f1e if j % 3 else 0xb98f5a)
            if lv() == 0:
                if j % 3: [box(f, s-w+q*2*w/7, s-w+q*2*w/7+.05, .16, .86, .1, .13, 'yogoch', 0x2b1b12) for q in range(1, 7)]
                rect(f, s-.42, s+.42, 1.02, 1.5, .06, 'yozuv', [0xd8a23a, 0xc4381f, 0x6f8f3a][j % 3]); [disc(f, s+q, 2.05, .062, .1, 0xffd99a, 'yozuv', 8) for q in (-.45, .45)]
    for j, s in enumerate((c-5.6, c-4.35, c-3.1, c+3.1, c+4.35, c+5.6)): # menyu suratlari
        box(f, s-.56, s+.56, 2.48, 3.22, .06, .12, 'yozuv', 0xe9ded0 if j % 2 else 0xc22a1e); lv() or [disc(f, s+q*.27, 2.85+.06*q, .125, .2, [0x8a4a1f, 0xd9962c, 0x5f7f2e][(j+q) % 3], 'yozuv', 10) for q in (-1, 0, 1)]
    box(f, c-1.7, c-1.4, 0, 3.3, 0, .3, 'metall', 0x5a2019); box(f, c+1.4, c+1.7, 0, 3.3, 0, .3, 'metall', 0x5a2019); door(f, c-1.4, c+1.4, .12, 2.6, 0x2b2b2c, .3, .2, nx=2, gl=0x5a4a38); rect(f, c-1.4, c+1.4, 2.62, 3.2, .1, 'metall', 0x141212); text(f, c, 2.78, .26, 'XUSH KELIBSIZ', 0xff3326, .1, .02, 2.5)
    # Mixup burchagi: ochiq peshtaxta, tepasida ekranlar
    rect(f, mx, L-.3, 1.2, 3.2, .02, 'yozuv', 0xf1ede0); box(f, mx, L-.3, 0, 1.12, 0, .35, 'metall', 0x33373b); box(f, mx-.1, L-.2, 1.12, 1.22, 0, .5, 'granit', 0x202224, bot=True)
    if lv() == 0: [box(f, s, s+.06, .1, 1.1, .35, .38, 'metall', 0x24272a) for s in [mx+.12+.22*j for j in range(int((L-.5-mx)/.22))]]; [box(f, s-.03, s+.03, 1.22, 2.5, .03, .1, 'metall', 0xb9bec2) for s in (mx+3, mx+5.8, mx+9.4)]; [box(f, a, z, 1.3, y, .03, .12, 'metall', q) for a, z, y, q in ((mx+.5, mx+1.7, 2.3, 0xc9ced2), (mx+3.4, mx+4.4, 1.9, 0xaeb4b9), (mx+6.2, mx+8.9, 1.75, 0xc9ced2), (mx+9.8, mx+11.6, 2.1, 0xaeb4b9))]
    for j in range(7 if lv() < 2 else 0): s = mx+1.1+j*1.82; box(f, s-.86, s+.86, 2.45, 3.18, .2, .28, 'yozuv', 0x201c1b); [disc(f, s+q*.5, 2.86, .285, .19, [0xd9962c, 0xb5461f, 0xe9d9b0][(j+q) % 3], 'yozuv', 10) for q in (-1, 0, 1)]
    def mixup(m, y, h, o): # sariq ikki yoy, qizil hoshiya
        if lv() > 1: return
        for q in (-1, 1):
            for w, z, qq in ((.2, 0, RD), (.11, .03, 0xffc21a)):
                A = [(m+q*h*.36+math.cos(pi*t/10)*h*.34, y+math.sin(pi*t/10)*h*1.25) for t in range(11)]
                for a, d in zip(A, A[1:]): beam(f.p(a[0], a[1], o+z+.06), f.p(d[0], d[1], o+z+.06), w*h, 'yozuv', qq)
        text(f, m+h*1.28, y, h*.8, 'ix', 0xf0861a, o, .1, font='ARLRDBD.TTF'); text(f, m+h*2.42, y, h*.8, 'up', RD, o, .1, font='ARLRDBD.TTF')
    # peshtoq
    box(f, -.8, L+.8, 3.35, Y, -.4, 1.5, 'metall', WH, bot=False); face('yogoch', 0x4a3021, *[f.p(s, 3.34, o) for s, o in ((-.8, 0), (L+.8, 0), (L+.8, 1.5), (-.8, 1.5))]); box(f, -.8, L+.8, 4.02, 4.14, 1.5, 1.53, 'metall', RD); box(f, -.8, L+.8, 3.35, 3.44, 1.5, 1.53, 'metall', 0x3a2a22)
    slab(rp(f, -.8, L+.8, -D, 1.5), Y+.01, 'tom', 0xc9c4b8); [rect(f.side(s, 0, d), *((-D, 0) if d < 0 else (0, D)), 3.35, Y, .02, 'metall', WH) for s, d in ((0, -1), (L, 1))]
    if lv() == 0: [box(f, s-.05, s+.05, 3.27, 3.34, 1.3, 1.4, 'yozuv', 0xffe3a6, bot=True) for s in [j*.9 for j in range(int(L/.9)+1)]]
    box(f, c-4.3, c+4.3, 3.2, 5.25, .9, 1.75, 'metall', RD, True, True); box(f, c-4.2, c+4.2, 3.3, 5.15, 1.75, 1.8, 'metall', 0xf4f1ea); text(f, c-1.25, 3.86, .98, 'Bananza', RD, 1.8, .1, 5.2, font='ARLRDBD.TTF')
    s, y, r = c+2.75, 3.75, 1.12 # belgi: quyoshsimon yarim doira va oq yoylar
    if lv() < 2:
        h = lambda r, q, o, a0=0, a1=pi, dx=0: face('yozuv', q, *[f.p(s+dx+math.cos(a0+(a1-a0)*t/16)*r, y+math.sin(a0+(a1-a0)*t/16)*r*1.08, o) for t in range(17)])
        h(r, 0xe8421c, 1.82); h(r*.7, 0xf4f1ea, 1.825, dx=.12); h(r*.6, 0xf28a1e, 1.83, dx=.12); h(r*.3, 0xf4f1ea, 1.835, dx=.2); [face('yozuv', 0xe8421c, *[f.p(s+.12+math.cos(a+e)*q, y+math.sin(a+e)*q*1.08, 1.84) for q, e in ((r*.3, .05), (r*.3, -.05), (r*.6, -.1), (r*.6, .1))]) for a in (.7, 1.3, 1.9, 2.5)]
    text(f, 9, 3.52, .42, 'Bananza', RD, 1.53, .06, font='ARLRDBD.TTF'); text(f, 12.4, 3.52, .36, 'CAFE & SWEETS', RD, 1.53, .06)
    m = L-10; mixup(m, Y+.05, 1, 1.25); text(f, m+4.4, Y+.08, .5, 'by', RD, 1.25, .1, font='ARLRDBD.TTF'); text(f, m+7.1, Y+.05, .82, 'Bananza', RD, 1.25, .1, 4.4, font='ARLRDBD.TTF'); box(f, mx, L-.3, Y, Y+.06, 1.2, 1.35, 'metall', 0x8a8d90); mixup(L-7.6, .38, .5, .4)
    # oldidagi g'ishtin ustunchalar, oq shar chiroqlar, panjara va gultuvaklar
    box(f, -.4, L+.4, 0, .1, 0, 1.7, 'granit', 0xa08a78); S = [1.2+(c-4.4)*j/4 for j in range(5)]; S = S+[L-s for s in S[::-1]]
    for s in S: box(f, s-.24, s+.24, 0, 1, 2.1, 2.58, 'gisht', 0x9a4636, True); box(f, s-.3, s+.3, 1, 1.1, 2.04, 2.64, 'tosh', 0xd8cfc0, True); ico(*[f.p(s, 1.3, 2.34)[q] for q in (0, 1, 2)], .22, 'yozuv', 0xfbf6e6, 8)
    for a, z in zip(S, S[1:]):
        if a < c < z: continue
        rail(f, a+.24, z-.24, .08, .75, 2.34, 0x1b1c1d, .2); kit.COL.append(['w', *f.xz(a, 2.34), *f.xz(z, 2.34), -1, 1]); lv() < 2 and flowers(f, a+.9, z-.9, 1.55, 0x4a7a34, 0, .42)
    q = F(*f.xz(c-7.2, 2.34), f.n); x, z = q.xz(0); cyl(x, z, .05, 0, 2.3, 6, 'metall', 0xd8dadc); lathe(x, z, [(.02, 2.15), (.3, 3.05), (.36, 3.1)], 12, 'yogoch', 0xd09a52); lathe(x, z, [(.4, 3.1), (.42, 3.3), (.3, 3.42), (.34, 3.55), (.2, 3.7), (.22, 3.8), (0, 4.1)], 12, 'yozuv', 0xf8f6f0) # muzqaymoq

# ---------- Oqtepa Lavash: Bobur shoh ko'chasi 8, Makro yonida (ochilish kuni surati) ----------
def oqtepa(b):
    p = P(b); f = Fr(b); L = f.L; H = b['h']; BR, DK, RD, YL = 0xb59a72, 0x2b2c31, 0xc2141d, 0xf8b916
    for i, e in enumerate(edges(p)):
        if i == b['front']: continue
        rect(e, 0, e.L, 0, H-.4, 0, 'gisht', BR); box(e, 0, e.L, 0, .5, 0, .06, 'granit', 0x6c655c); cornice(e, 0, e.L, H-.7, .3, .2, 'gisht', 0x8a6a4a)
        if e.L > 20: n = round(e.L/3.4); [(pane(e, (j+.12)*e.L/n, (j+.88)*e.L/n, .5, 2.7, 0x4a4038, 2), awning(e, (j+.08)*e.L/n, (j+.92)*e.L/n, 3.3, .9, .35, 0x7a3326)) for j in range(n) if abs((j+.5)*e.L/n-e.L*.15) > 0 and j not in (0, 1, 2)]
    roof(p, H-.4, .35, BR, 0x8f8a82, 'gisht', 3, b['seed'])
    # vitrina
    rect(f, 0, L, 0, 3.6, 0, 'tosh', 0xe9e4da); X = [(0, .55), (5.35, 5.95), (9.75, 10.3), (12.7, 13.2), (L-.5, L)]; FR = 0x7b6a5c
    for a, c in X: box(f, a, c, 0, 3.55, 0, .3, 'metall', RD)
    for a, c, m in ((.55, 5.35, 4), (5.95, 9.75, 3)): # yorug' oshxona ko'rinib turadigan oyna
        rect(f, a, c, 1, 3.3, .02, 'yozuv', 0xf6efdf); box(f, a, c, .1, .95, 0, .14, 'metall', RD if a > 1 else 0x3a3d42)
        if lv() == 0: [box(f, a+(c-a)*q, a+(c-a)*(q+.2), 1, y, .03, .06, 'metall', z) for q, y, z in ((.04, 2.1, 0xc4c9cd), (.3, 1.7, 0xaeb4b9), (.52, 1.9, 0xc4c9cd), (.76, 2.2, 0x9aa0a5))]
        for j in range(3): s = a+(c-a)*(j+.5)/3; box(f, s-(c-a)/6+.06, s+(c-a)/6-.06, 2.6, 3.25, .05, .1, 'yozuv', [0xf8b916, 0x1f1d1d, 0xf8b916][j]); lv() or [disc(f, s+q*.33, 2.93, .105, .2, [0xb5461f, 0xe9d9b0, 0x6f8f3a][(j+q) % 3], 'yozuv', 10) for q in (-1, 0, 1)]
        if lv() < 2: [box(f, s-.04, s+.04, .95, 3.4, .1, .2, 'metall', FR) for s in [a+(c-a)*j/m for j in range(1, m)]]; [box(f, a, c, y, y+.09, .1, .2, 'metall', FR) for y in (.95, 3.33)]
    door(f, 10.3, 12.7, .12, 2.75, FR, .3, .2, nx=2, gl=0x6d6250); box(f, 10.3, 12.7, 2.75, 2.87, .05, .25, 'metall', FR); rect(f, 10.3, 12.7, 2.87, 3.5, .06, 'oyna', 0x5a5348)
    rect(f, 13.2, L-.5, 0, 3.55, .02, 'metall', RD); m = (13.2+L-.5)/2; box(f, m-1, m+1, .9, 3, .04, .1, 'yozuv', YL)
    if lv() < 2: text(f, m, 2.62, .24, 'ISSIQ LAVASH', 0x9c0f16, .1, .01, 1.8, font='ariblk.ttf'); face('yozuv', 0xe9cf9f, *[f.p(m+x, 1.72+y, .105) for x, y in ((-.7, -.45), (-.45, -.6), (.75, .25), (.6, .55), (.35, .6))]); [disc(f, m+.5+x, 2.05+y, .11, .13, q, 'yozuv', 8) for x, y, q in ((0, .12, 0x6f8f3a), (.16, -.02, 0xc4381f), (-.12, .02, 0x8a4a1f))]
    # peshtoq
    box(f, -.3, L+.3, 3.55, 5.55, -.3, 1, 'metall', DK, True, True); lv() or [box(f, s, s+.03, 3.6, 5.5, 1, 1.012, 'metall', 0x1c1d21) for s in [.55*j for j in range(int(L/.55)+1)]]
    box(f, -.3, L+.3, 3.5, 3.56, .9, 1, 'yozuv', 0xfff1d0, bot=True); text(f, 6.5, 4.05, 1.02, 'OQTEPA LAVASH', 0xffffff, 1.02, .14, 10.4, font='ariblk.ttf')
    for r in (1.55, 1.08, .61): # uch sariq yoy
        N = [18, 9, 5][lv()]; A = [math.radians(-38+188*t/N) for t in range(N+1)]; g = lambda a, q, o: f.p(13.9+math.cos(a)*q, 4.55+math.sin(a)*q, o)
        for a, c in zip(A, A[1:]): face('yozuv', YL, g(a, r-.26, 1.18), g(a, r, 1.18), g(c, r, 1.18), g(c, r-.26, 1.18)); face('metall', k(YL, .5), g(a, r, 1.02), g(c, r, 1.02), g(c, r, 1.18), g(a, r, 1.18)); face('metall', k(YL, .5), g(c, r-.26, 1.02), g(a, r-.26, 1.02), g(a, r-.26, 1.18), g(c, r-.26, 1.18)); r > 1.5 and face('metall', 0x6a5a20, g(c, r-.26, 1.0), g(c, r, 1.0), g(a, r, 1.0), g(a, r-.26, 1.0))
    box(f, -.3, L+.3, 0, .12, 0, 1.3, 'granit', 0x8d8a86)
    for s, q in ((2.6, RD), (6.6, YL)): # soyabonli stollar
        x, z = f.xz(s, 3); cyl(x, z, .035, 0, 2.5, 6, 'metall', 0xe4e4e2); lathe(x, z, [(1.35, 2.15), (0, 2.75)], 8, 'yozuv', q); lathe(x, z, [(0, 2.7), (1.35, 2.14)], 8, 'yozuv', k(q, .6)); lathe(x, z, [(.5, .72), (.5, .76), (0, .76)], 12, 'metall', 0xf0eee8); post(f, s, 3, .5, 1)
        for d in (-.85, .85): box(F(*f.xz(s+d, 3), f.n), -.2, .2, .42, .46, -.2, .2, 'metall', q, True, True); box(F(*f.xz(s+d*1.2, 3), f.n), -.03, .03, .46, .9, -.2, .2, 'metall', q, True); [cyl(*f.xz(s+d+a, 3+c), .02, 0, .42, 6, 'metall', 0x9a9da0) for a in (-.17, .17) for c in (-.17, .17)]
