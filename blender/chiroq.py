# Andijon RP - Ko'cha chiroqlari va favvoralar (chiroq.glb)
# 4 ta chiroq (+ _uzoq): chiroq_oddiy, chiroq_tilla, chiroq_yashil, chiroq_qosh
# 2 ta favvora (faqat tosh qismi, suv yo'q): favvora_kichik (r=4.6), favvora_katta (r=7.5)
#   blender -b --factory-startup -P blender/chiroq.py -- [--preview export]
# Natija: public/models/chiroq.glb (Y tepaga, oldi +Z, faqat COLOR_0 vertex color, material/skelet/animatsiya yo'q)
import bpy, bmesh, math, os, sys
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'chiroq.glb')
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREV = ARG[ARG.index('--preview') + 1] if '--preview' in ARG else None

# sRGB hex -> linear RGB
C = lambda h: tuple((((h >> s) & 255) / 255.0) ** 2.2 for s in (16, 8, 0))
# GLB (x, y tepaga, z oldinga) -> Blender (x, -z, y)
PT = lambda x, y, z: Vector((x, -z, y))


def lerp_c(a, b, t):
    t = max(0.0, min(1.0, t))
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


# Palitra
POLE_GR = C(0x7c858b)
POLE_GR_DK = C(0x4b5359)
POLE_ST = C(0x98a1a6)
HEAD_BLK = C(0x282d33)
LAMP_WHT = C(0xf6f2e2)
LAMP_WARM = C(0xfff0cc)

GOLD = C(0xc2922e)
GOLD_LT = C(0xe2b64e)
GOLD_DK = C(0x7e5a1c)

GREEN = C(0x1f7648)
GREEN_DK = C(0x145030)
GREEN_LEAF = C(0x37a866)
GREEN_LEAF_LT = C(0x52c07a)

STONE = C(0xd2c7b4)
STONE_LT = C(0xe2d9c8)
STONE_DK = C(0xa69984)
STONE_WET = C(0x8a8274)
BRONZE = C(0x6e5534)


class Part:
    def __init__(self, name):
        self.name = name
        self.V = []
        self.F = []
        self.K = []

    def add_raw(self, verts, faces, cols):
        off = len(self.V)
        self.V.extend(verts)
        self.F.extend(tuple(i + off for i in f) for f in faces)
        if isinstance(cols, tuple):
            self.K.extend([cols] * len(faces))
        else:
            self.K.extend(cols)

    def tri_count(self):
        return sum(max(1, len(f) - 2) for f in self.F)

    def to_object(self, col=None, name=None):
        me = bpy.data.meshes.new(name or self.name)
        me.from_pydata([tuple(v) for v in self.V], [], self.F)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        idx = 0
        for f, c in zip(self.F, self.K):
            for k in range(len(f)):
                q = c[k] if isinstance(c, list) else c
                ca.data[idx].color = (q[0], q[1], q[2], 1.0)
                idx += 1
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(48))
        o = bpy.data.objects.new(name or self.name, me)
        (col or bpy.context.scene.collection).objects.link(o)
        return o


def _finalize_bm(part, verts, faces, cols):
    bm = bmesh.new()
    bv = [bm.verts.new(v) for v in verts]
    bm.verts.ensure_lookup_table()
    for f in faces:
        bm.faces.new([bv[k] for k in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    part.add_raw([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], cols)
    bm.free()


def add_box(part, cx, cy, cz, wx, wy, wz, col, rx=0.0, ry=0.0, rz=0.0,
            top_col=None, bot_col=None, cap0=True, cap1=True):
    hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
    raw = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
    ]
    rot = Euler((rx, ry, rz), 'XYZ').to_matrix()
    verts = [PT(*(rot @ Vector(p) + Vector((cx, cy, cz)))) for p in raw]
    fdefs = [
        ((0, 3, 2, 1), col),
        ((4, 5, 6, 7), col),
        ((0, 4, 7, 3), col),
        ((1, 2, 6, 5), col),
    ]
    if cap0:
        fdefs.append(((0, 1, 5, 4), bot_col or col))
    if cap1:
        fdefs.append(((2, 3, 7, 6), top_col or col))
    _finalize_bm(part, verts, [f for f, _ in fdefs], [c for _, c in fdefs])


def add_lathe(part, cx, cz, profile, n=12, cap0=True, cap1=True, bot_col=None, top_col=None):
    """profile: [(y, r, col), ...]"""
    verts = []
    for y, r, _ in profile:
        for i in range(n):
            a = 2.0 * math.pi * i / n
            verts.append(PT(cx + r * math.cos(a), y, cz + r * math.sin(a)))
    faces, cols = [], []
    for ri in range(len(profile) - 1):
        a = ri * n
        b = (ri + 1) * n
        c = profile[ri][2]
        for i in range(n):
            j = (i + 1) % n
            faces.append((a + i, a + j, b + j, b + i))
            cols.append(c)
    if cap0:
        faces.append(tuple(range(n - 1, -1, -1)))
        cols.append(bot_col or profile[0][2])
    if cap1:
        ts = (len(profile) - 1) * n
        faces.append(tuple(range(ts, ts + n)))
        cols.append(top_col or profile[-1][2])
    _finalize_bm(part, verts, faces, cols)


def add_rod(part, a, b, r0, r1, col, n=6, cap0=False, cap1=False):
    A, B = Vector(a), Vector(b)
    d = B - A
    if d.length < 1e-5:
        return
    u = d.normalized()
    ref = Vector((0, 1, 0)) if abs(u.y) < 0.9 else Vector((1, 0, 0))
    t1 = u.cross(ref).normalized()
    t2 = u.cross(t1).normalized()
    verts = []
    for P, r in ((A, r0), (B, r1)):
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            verts.append(PT(*(P + (t1 * math.cos(ang) + t2 * math.sin(ang)) * r)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if cap0:
        faces.append(tuple(range(n - 1, -1, -1)))
    if cap1:
        faces.append(tuple(range(n, 2 * n)))
    _finalize_bm(part, verts, faces, col)


def add_tube(part, pts, radii, col, n=6, cap0=False, cap1=False):
    """Bir nechta nuqtadan o'tadigan silliq egri shox/novda."""
    rings = []
    verts = []
    for k, pt in enumerate(pts):
        P = Vector(pt)
        if k == 0:
            t = (Vector(pts[1]) - P).normalized()
        elif k == len(pts) - 1:
            t = (P - Vector(pts[-2])).normalized()
        else:
            t = (Vector(pts[k + 1]) - Vector(pts[k - 1])).normalized()
        ref = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))
        u = t.cross(ref).normalized()
        v = t.cross(u).normalized()
        r = radii[k]
        base = len(verts)
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            verts.append(PT(*(P + (u * math.cos(ang) + v * math.sin(ang)) * r)))
        rings.append(list(range(base, base + n)))
    faces = []
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            faces.append((a[i], a[j], b[j], b[i]))
    if cap0:
        faces.append(tuple(rings[0][::-1]))
    if cap1:
        faces.append(tuple(rings[-1]))
    _finalize_bm(part, verts, faces, col)


def add_sphere(part, cx, cy, cz, r, col, nu=8, nv=4):
    verts = [PT(cx, cy + r, cz)]
    rings = []
    for iv in range(1, nv):
        phi = math.pi * iv / nv
        sp, cp = math.sin(phi), math.cos(phi)
        ring = []
        for iu in range(nu):
            th = 2.0 * math.pi * iu / nu
            verts.append(PT(cx + r * sp * math.cos(th), cy + r * cp, cz + r * sp * math.sin(th)))
            ring.append(len(verts) - 1)
        rings.append(ring)
    bot = len(verts)
    verts.append(PT(cx, cy - r, cz))
    faces = []
    for iu in range(nu):
        j = (iu + 1) % nu
        faces.append((0, rings[0][j], rings[0][iu]))
    for iv in range(len(rings) - 1):
        a, b = rings[iv], rings[iv + 1]
        for iu in range(nu):
            j = (iu + 1) % nu
            faces.append((a[iu], a[j], b[j], b[iu]))
    last = rings[-1]
    for iu in range(nu):
        j = (iu + 1) % nu
        faces.append((last[iu], last[j], bot))
    _finalize_bm(part, verts, faces, col)


def add_leaf_blade(part, a, r0, y0, r1, y1, r2, y2, w, col):
    """Yashil chiroq atrofidagi egri barg."""
    sa, ca = math.sin(a), math.cos(a)
    tx, tz = ca, -sa
    p0 = PT(sa * r0, y0, ca * r0)
    p1 = PT(sa * r1 + tx * w, y1, ca * r1 + tz * w)
    p2 = PT(sa * r2, y2, ca * r2)
    p3 = PT(sa * r1 - tx * w, y1, ca * r1 - tz * w)
    part.add_raw([p0, p1, p2, p3], [(0, 1, 2, 3)], [[col, col, GREEN_LEAF_LT, col]])


def add_luminaire(part, cx, cy, cz, sign_z=1.0):
    """Zamonaviy LED ko'cha chiroq kallagi (markaz: cy, cz)."""
    # Korpus (ustki kulrang qopqoq, pastki iliq oyna)
    add_box(part, cx, cy + 0.025, cz, 0.34, 0.095, 0.68, POLE_ST, top_col=POLE_GR, bot_col=HEAD_BLK)
    add_box(part, cx, cy + 0.005, cz - sign_z * 0.28, 0.24, 0.085, 0.16, POLE_GR_DK)
    add_box(part, cx, cy - 0.028, cz + sign_z * 0.06, 0.26, 0.024, 0.50, LAMP_WARM, bot_col=LAMP_WHT)
    # Kichik sovutgich qovurg'asi
    add_box(part, cx, cy + 0.076, cz - sign_z * 0.06, 0.22, 0.018, 0.38, POLE_GR_DK)


# =====================================================================
# 1. CHIROQ_ODDIY (ustun 8 m, chiroq: y = 7.92, z = 2.10)
# =====================================================================
def build_chiroq_oddiy():
    p = Part('chiroq_oddiy')
    # Beton/po'lat asos va pog'onali sokol
    add_lathe(p, 0.0, 0.0, [
        (0.00, 0.26, POLE_GR_DK),
        (0.08, 0.26, POLE_GR_DK),
        (0.14, 0.19, POLE_GR),
        (0.72, 0.15, POLE_GR_DK),
        (0.82, 0.11, POLE_GR),
        (1.00, 0.10, POLE_GR),
        (6.85, 0.072, POLE_GR),
        (7.96, 0.062, POLE_GR_DK),
        (8.00, 0.056, POLE_GR_DK),
    ], n=10, cap0=True, cap1=True, bot_col=POLE_GR_DK, top_col=POLE_GR_DK)
    # Egri konsol shox (+Z, z = 2.10 gacha)
    add_tube(p, [
        (0.0, 6.85, 0.05),
        (0.0, 7.38, 0.38),
        (0.0, 7.76, 1.05),
        (0.0, 7.95, 1.82),
    ], [0.052, 0.044, 0.038, 0.034], POLE_GR, n=8, cap0=False, cap1=True)
    # Pastki bezak tirgak
    add_rod(p, (0.0, 6.45, 0.05), (0.0, 7.62, 0.85), 0.024, 0.020, POLE_GR_DK, n=6)
    # Chiroq kallagi ANIQ (0, 7.92, 2.10)
    add_luminaire(p, 0.0, 7.92, 2.10, sign_z=1.0)

    u = Part('chiroq_oddiy_uzoq')
    add_lathe(u, 0.0, 0.0, [(0.0, 0.12, POLE_GR_DK), (8.0, 0.065, POLE_GR)], n=5, cap0=True, cap1=True)
    add_rod(u, (0.0, 7.20, 0.0), (0.0, 7.92, 2.00), 0.045, 0.035, POLE_GR, n=4)
    add_box(u, 0.0, 7.92, 2.10, 0.32, 0.12, 0.68, LAMP_WHT, top_col=POLE_ST)
    return p, u


# =====================================================================
# 2. CHIROQ_TILLA (Amir Temur, 5 shox + markaziy globus)
#    Tashqi globuslar: (sin(a)*0.95, 7.89, cos(a)*0.95), markaz: (0, 7.90, 0)
# =====================================================================
def build_chiroq_tilla():
    p = Part('chiroq_tilla')
    # Naqshli tilla taglik va o'rtadagi sharcha (y = 3.20)
    add_lathe(p, 0.0, 0.0, [
        (0.00, 0.34, GOLD_DK),
        (0.14, 0.34, GOLD_DK),
        (0.24, 0.28, GOLD),
        (0.62, 0.22, GOLD_DK),
        (0.84, 0.16, GOLD),
        (0.95, 0.13, GOLD_LT),
        (3.02, 0.105, GOLD),
        (3.20, 0.20, GOLD_LT),
        (3.38, 0.102, GOLD),
        (6.35, 0.082, GOLD),
        (6.50, 0.14, GOLD_LT),
        (6.62, 0.075, GOLD),
        (7.68, 0.052, GOLD_DK),
    ], n=8, cap0=True, cap1=True, bot_col=GOLD_DK, top_col=GOLD_LT)

    # 5 ta gulsafsar shoxi va dumaloq lampalar
    for i in range(5):
        a = (i / 5.0) * math.pi * 2.0
        sa, ca = math.sin(a), math.cos(a)
        add_tube(p, [
            (sa * 0.06, 6.45, ca * 0.06),
            (sa * 0.56, 6.72, ca * 0.56),
            (sa * 0.90, 7.18, ca * 0.90),
            (sa * 0.95, 7.72, ca * 0.95),
        ], [0.044, 0.036, 0.030, 0.032], GOLD, n=5, cap0=False, cap1=False)
        # Kosacha (lamp ushlagich)
        add_lathe(p, sa * 0.95, ca * 0.95, [
            (7.67, 0.034, GOLD_DK),
            (7.74, 0.105, GOLD_LT),
            (7.77, 0.115, GOLD),
        ], n=6, cap0=False, cap1=False)
        # Dumaloq lampa ANIQ (sin(a)*0.95, 7.89, cos(a)*0.95)
        add_sphere(p, sa * 0.95, 7.89, ca * 0.95, 0.175, LAMP_WARM, nu=6, nv=3)

    # Markaziy kattaroq lampa ANIQ (0, 7.90, 0)
    add_lathe(p, 0.0, 0.0, [
        (7.62, 0.056, GOLD_DK),
        (7.70, 0.145, GOLD_LT),
    ], n=8, cap0=False, cap1=False)
    add_sphere(p, 0.0, 7.90, 0.0, 0.235, LAMP_WHT, nu=8, nv=3)

    u = Part('chiroq_tilla_uzoq')
    add_lathe(u, 0.0, 0.0, [
        (0.0, 0.22, GOLD_DK), (6.5, 0.09, GOLD), (7.7, 0.05, GOLD),
    ], n=5, cap0=True, cap1=True)
    for i in range(5):
        a = (i / 5.0) * math.pi * 2.0
        sa, ca = math.sin(a), math.cos(a)
        add_rod(u, (0.0, 6.50, 0.0), (sa * 0.95, 7.72, ca * 0.95), 0.038, 0.032, GOLD, n=4)
        add_sphere(u, sa * 0.95, 7.89, ca * 0.95, 0.175, LAMP_WARM, nu=4, nv=2)
    add_sphere(u, 0.0, 7.90, 0.0, 0.235, LAMP_WHT, nu=4, nv=2)
    return p, u


# =====================================================================
# 3. CHIROQ_YASHIL (Bobur shoh, 4 shox + 6 barg + markaziy globus)
#    Tashqi globuslar: (sin(a)*0.80, 7.29, cos(a)*0.80), markaz: (0, 7.50, 0)
# =====================================================================
def build_chiroq_yashil():
    p = Part('chiroq_yashil')
    add_lathe(p, 0.0, 0.0, [
        (0.00, 0.30, GREEN_DK),
        (0.14, 0.30, GREEN_DK),
        (0.24, 0.24, GREEN),
        (0.60, 0.18, GREEN_DK),
        (0.82, 0.125, GREEN),
        (6.25, 0.075, GREEN),
        (6.40, 0.135, GREEN_LEAF),
        (6.55, 0.072, GREEN),
        (7.28, 0.052, GREEN_DK),
    ], n=10, cap0=True, cap1=True, bot_col=GREEN_DK, top_col=GREEN_LEAF)

    # 4 ta gul shoxi va lampalar
    for i in range(4):
        a = (i / 4.0) * math.pi * 2.0
        sa, ca = math.sin(a), math.cos(a)
        add_tube(p, [
            (sa * 0.05, 6.32, ca * 0.05),
            (sa * 0.48, 6.52, ca * 0.48),
            (sa * 0.78, 6.84, ca * 0.78),
            (sa * 0.80, 7.12, ca * 0.80),
        ], [0.042, 0.034, 0.030, 0.032], GREEN, n=5, cap0=False, cap1=False)
        add_lathe(p, sa * 0.80, ca * 0.80, [
            (7.07, 0.034, GREEN_DK),
            (7.14, 0.105, GREEN_LEAF),
        ], n=6, cap0=False, cap1=False)
        # Dumaloq lampa ANIQ (sin(a)*0.80, 7.29, cos(a)*0.80)
        add_sphere(p, sa * 0.80, 7.29, ca * 0.80, 0.175, LAMP_WARM, nu=7, nv=4)

    # 6 ta bezak yashil barg
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0 + 0.25
        add_leaf_blade(p, a, 0.06, 6.38, 0.34, 6.95, 0.56, 7.46, 0.095, GREEN_LEAF)

    # Markaziy lampa ANIQ (0, 7.50, 0)
    add_lathe(p, 0.0, 0.0, [
        (7.24, 0.055, GREEN_DK),
        (7.32, 0.135, GREEN_LEAF),
    ], n=8, cap0=False, cap1=False)
    add_sphere(p, 0.0, 7.50, 0.0, 0.220, LAMP_WHT, nu=8, nv=4)

    u = Part('chiroq_yashil_uzoq')
    add_lathe(u, 0.0, 0.0, [
        (0.0, 0.22, GREEN_DK), (0.8, 0.13, GREEN), (6.4, 0.08, GREEN), (7.3, 0.05, GREEN),
    ], n=5, cap0=True, cap1=True)
    for i in range(4):
        a = (i / 4.0) * math.pi * 2.0
        sa, ca = math.sin(a), math.cos(a)
        add_rod(u, (0.0, 6.40, 0.0), (sa * 0.80, 7.12, ca * 0.80), 0.036, 0.030, GREEN, n=4)
        add_sphere(u, sa * 0.80, 7.29, ca * 0.80, 0.175, LAMP_WARM, nu=4, nv=2)
    add_sphere(u, 0.0, 7.50, 0.0, 0.220, LAMP_WHT, nu=4, nv=2)
    return p, u


# =====================================================================
# 4. CHIROQ_QOSH (Mashrab, 9.6 m, ikki shoxli: y = 8.88, z = ±2.50)
# =====================================================================
def build_chiroq_qosh():
    p = Part('chiroq_qosh')
    add_lathe(p, 0.0, 0.0, [
        (0.00, 0.30, POLE_GR_DK),
        (0.10, 0.30, POLE_GR_DK),
        (0.18, 0.22, POLE_ST),
        (0.95, 0.16, POLE_GR_DK),
        (1.15, 0.13, POLE_ST),
        (9.50, 0.078, POLE_ST),
        (9.60, 0.068, POLE_GR_DK),
    ], n=10, cap0=True, cap1=True, bot_col=POLE_GR_DK, top_col=POLE_GR_DK)

    for s in (1.0, -1.0):
        # Yuqori egri asosiy shox
        add_tube(p, [
            (0.0, 7.75, s * 0.06),
            (0.0, 8.38, s * 0.56),
            (0.0, 8.82, s * 1.38),
            (0.0, 8.91, s * 2.24),
        ], [0.052, 0.044, 0.038, 0.034], POLE_ST, n=6, cap0=False, cap1=True)
        # Bezakli ferma tirgaklar
        add_rod(p, (0.0, 8.42, s * 0.05), (0.0, 8.86, s * 1.48), 0.022, 0.020, POLE_GR_DK, n=5)
        add_rod(p, (0.0, 9.18, s * 0.05), (0.0, 8.88, s * 1.65), 0.020, 0.018, POLE_GR_DK, n=5)
        # Chiroq kallagi ANIQ (0, 8.88, ±2.50)
        add_luminaire(p, 0.0, 8.88, s * 2.50, sign_z=s)

    u = Part('chiroq_qosh_uzoq')
    add_lathe(u, 0.0, 0.0, [(0.0, 0.14, POLE_GR_DK), (9.6, 0.072, POLE_ST)], n=5, cap0=True, cap1=True)
    for s in (1.0, -1.0):
        add_rod(u, (0.0, 8.05, 0.0), (0.0, 8.88, s * 2.38), 0.045, 0.035, POLE_ST, n=4)
        add_box(u, 0.0, 8.88, s * 2.50, 0.32, 0.12, 0.72, LAMP_WHT, top_col=POLE_ST)
    return p, u


# =====================================================================
# 5-6. FAVVORA_KICHIK (r = 4.6) & FAVVORA_KATTA (r = 7.5)
#      FAQAT TOSH QISMI (suv yo'q!). Tashqi kosa h = 0.55, gulkosa h = 1.42
#      Suv yuzasi o'yinda y = 0.38 da (r - 0.15) ko'rinib tursin!
# =====================================================================
def _build_favvora(name, r, n_outer, n_pil):
    p = Part(name)
    # Tashqi tosh kosa (tashqi r + 0.25, ichki devor r - 0.18, tagi y = 0.10, qirra h = 0.55)
    outer_prof = [
        (0.00, r + 0.25, STONE_DK),
        (0.09, r + 0.25, STONE_DK),
        (0.14, r + 0.19, STONE),
        (0.42, r + 0.19, STONE),
        (0.47, r + 0.25, STONE_LT),
        (0.55, r + 0.25, STONE_LT),
        (0.55, r - 0.16, STONE_LT),
        (0.46, r - 0.18, STONE_DK),
        (0.10, r - 0.20, STONE_WET),
    ]
    add_lathe(p, 0.0, 0.0, outer_prof, n=n_outer, cap0=True, cap1=True,
              bot_col=STONE_DK, top_col=STONE_WET)

    # Tashqi klassik bezak ustunchalari (relyef pilasterlar)
    for i in range(n_pil):
        a = (i / n_pil) * math.pi * 2.0
        px = math.cos(a) * (r + 0.22)
        pz = math.sin(a) * (r + 0.22)
        add_box(p, px, 0.29, pz, 0.16, 0.36, 0.10, STONE_LT, ry=-a + math.pi * 0.5, cap0=False, cap1=False)

    # O'rtadagi tosh gulkosa (balandligi ANIQ 1.42, y = 0.38 dan yuqoriga ko'tariladi)
    bowl_prof = [
        (0.09, 0.68, STONE_WET),
        (0.22, 0.54, STONE_DK),
        (0.40, 0.42, STONE),
        (0.55, 0.52, STONE_LT),
        (0.68, 0.32, STONE_DK),
        (0.88, 0.35, STONE),
        (1.06, 0.62, STONE_DK),
        (1.24, 1.06, STONE),
        (1.36, 1.15, STONE_LT),
        (1.42, 1.14, STONE_LT),
        (1.42, 1.02, STONE_LT),
        (1.26, 0.82, STONE_WET),
        (1.24, 0.16, STONE_WET),
        (1.38, 0.12, BRONZE),
    ]
    add_lathe(p, 0.0, 0.0, bowl_prof, n=24, cap0=False, cap1=True, top_col=BRONZE)

    # Gulkosa tagidagi 12 ta gulbarg relyefi
    for i in range(12):
        a = (i / 12.0) * math.pi * 2.0
        ca, sa = math.cos(a), math.sin(a)
        add_rod(p, (ca * 0.44, 0.96, sa * 0.44), (ca * 1.12, 1.36, sa * 1.12), 0.055, 0.095, STONE_LT, n=4)
    return p


def build_favvora_kichik():
    return _build_favvora('favvora_kichik', 4.6, n_outer=40, n_pil=16)


def build_favvora_katta():
    return _build_favvora('favvora_katta', 7.5, n_outer=48, n_pil=24)


# =====================================================================
# Preview contact sheet (--preview <papka>)
# =====================================================================
def render_previews(lamps, fountains, out_dir):
    import numpy as np
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 10
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    W, H = 400, 320
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.69, 0.78, 1.0)

    mat = bpy.data.materials.new('vc')
    mat.use_nodes = True
    nt = mat.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.68
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Color'
    nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])

    for rot, energy in (((0.85, 0.25, 0.55), 1.85), ((1.05, -0.2, -2.3), 0.70)):
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = energy
        sun.rotation_euler = rot
        sc.collection.objects.link(sun)

    gm = bpy.data.meshes.new('g')
    gm.from_pydata([(-24, -24, 0), (24, -24, 0), (24, 24, 0), (-24, 24, 0)], [], [(0, 1, 2, 3)])
    gmat = bpy.data.materials.new('gm')
    gmat.use_nodes = True
    gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.74, 0.76, 0.78, 1.0)
    gmat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.96
    gm.materials.append(gmat)
    sc.collection.objects.link(bpy.data.objects.new('g', gm))

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 45
    sc.collection.objects.link(cam)
    sc.camera = cam

    def aim(pos_glb, tgt_glb):
        p, t = PT(*pos_glb), PT(*tgt_glb)
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()

    def bounds(part):
        xs = [v.x for v in part.V]
        ys = [v.z for v in part.V]
        zs = [-v.y for v in part.V]
        cx, cy, cz = 0.5 * (min(xs) + max(xs)), 0.5 * (min(ys) + max(ys)), 0.5 * (min(zs) + max(zs))
        sx, sy, sz = max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)
        return (cx, cy, cz), (sx, sy, sz)

    def render_part(part, cp, ct, fp):
        o = part.to_object(name='_tmp')
        o.data.materials.clear()
        o.data.materials.append(mat)
        aim(cp, ct)
        sc.render.filepath = fp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(fp)
        a = np.empty(W * H * 4, np.float32)
        im.pixels.foreach_get(a)
        bpy.data.images.remove(im)
        os.remove(fp)
        dm = o.data
        bpy.data.objects.remove(o)
        bpy.data.meshes.remove(dm)
        return a.reshape(H, W, 4)

    rows = len(lamps) + len(fountains)
    grid = np.ones((H * rows, W * 3, 4), np.float32)
    for ri, (name, main_p, uzoq_p) in enumerate(lamps):
        (cx, cy, cz), (sx, sy, sz) = bounds(main_p)
        d = max(12.0, sy * 1.65)
        views = [
            (main_p, (0.0, cy + 0.6, cz + d), (0.0, cy, cz * 0.5)),       # Front +Z
            (main_p, (d, cy + 0.6, cz * 0.35), (0.0, cy, cz * 0.35)),     # Side +X
            (main_p, (3.2, sy - 0.15, cz + 3.4), (0.0, sy - 0.85, cz * 0.5)),  # Head close-up
        ]
        for ci, (pt, cp, ct) in enumerate(views):
            y0, x0 = H * (rows - 1 - ri), W * ci
            grid[y0:y0 + H, x0:x0 + W] = render_part(pt, cp, ct, os.path.join(out_dir, f'_ch_{ri}_{ci}.png'))
    for fi, (name, f_p) in enumerate(fountains):
        ri = len(lamps) + fi
        (cx, cy, cz), (sx, sy, sz) = bounds(f_p)
        r = sx * 0.5
        views = [
            (f_p, (0.0, 2.2, r * 2.45), (0.0, 0.55, 0.0)),        # Front
            (f_p, (r * 2.45, 2.2, 0.0), (0.0, 0.55, 0.0)),        # Side
            (f_p, (r * 1.45, r * 1.05, r * 1.65), (0.0, 0.45, 0.0)),  # Elevated 3/4
        ]
        for ci, (pt, cp, ct) in enumerate(views):
            y0, x0 = H * (rows - 1 - ri), W * ci
            grid[y0:y0 + H, x0:x0 + W] = render_part(pt, cp, ct, os.path.join(out_dir, f'_fv_{fi}_{ci}.png'))
    out_im = bpy.data.images.new('chiroq_preview', W * 3, H * rows)
    out_im.pixels.foreach_set(grid.ravel())
    out_path = os.path.join(out_dir, 'chiroq_preview.png')
    out_im.filepath_raw = out_path
    out_im.file_format = 'PNG'
    out_im.save()
    bpy.data.images.remove(out_im)
    print('PREVIEW', out_path)


def main():
    lamp_builders = [
        ('chiroq_oddiy', build_chiroq_oddiy, 700, 120),
        ('chiroq_tilla', build_chiroq_tilla, 700, 120),
        ('chiroq_yashil', build_chiroq_yashil, 700, 120),
        ('chiroq_qosh', build_chiroq_qosh, 700, 120),
    ]
    fount_builders = [
        ('favvora_kichik', build_favvora_kichik, 2500),
        ('favvora_katta', build_favvora_katta, 2500),
    ]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    lamps, fountains = [], []
    over = []
    for name, fn, lim, lim_u in lamp_builders:
        mp, up = fn()
        mt, ut = mp.tri_count(), up.tri_count()
        print(f'BUILD {name:16s}: {mt:4d}/{lim:4d} tris | _uzoq: {ut:3d}/{lim_u:3d} tris')
        if mt > lim: over.append((name, mt, lim))
        if ut > lim_u: over.append((name + '_uzoq', ut, lim_u))
        mp.to_object()
        up.to_object()
        lamps.append((name, mp, up))
    for name, fn, lim in fount_builders:
        fp = fn()
        ft = fp.tri_count()
        print(f'BUILD {name:16s}: {ft:4d}/{lim:4d} tris')
        if ft > lim: over.append((name, ft, lim))
        fp.to_object()
        fountains.append((name, fp))
    assert not over, f'Exceeded tri limits: {over}'

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_texcoords=False,
        export_normals=True,
        export_vertex_color='ACTIVE',
        export_materials='NONE',
        export_animations=False,
        export_skins=False,
    )
    sz = os.path.getsize(OUT)
    print(f'SAVED {OUT} ({sz} bytes = {sz / 1024:.1f} KB)')
    assert sz < 500_000, f'chiroq.glb exceeds 500 KB: {sz}'

    if PREV:
        render_previews(lamps, fountains, os.path.join(ROOT, PREV) if not os.path.isabs(PREV) else PREV)


if __name__ == '__main__':
    main()
