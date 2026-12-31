# Andijon RP - 9 ta ko'cha buyumi (detailed + _uzoq):
#   skameyka, urna, bekat, svetofor, reklama, tarvuz, non, konteyner, dokoncha
#   blender -b --factory-startup -P blender/kocha.py -- [--preview export]
# Natija: public/models/kocha.glb (Y tepaga, oldi +Z, faqat COLOR_0 vertex color, material/skelet/animatsiya yo'q)
import bpy, bmesh, math, os, sys
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'kocha.glb')
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREV = ARG[ARG.index('--preview') + 1] if '--preview' in ARG else None

# sRGB hex -> linear RGB
C = lambda h: tuple((((h >> s) & 255) / 255.0) ** 2.2 for s in (16, 8, 0))
# GLB (x, y tepaga, z oldinga) -> Blender (x, -z, y)
PT = lambda x, y, z: Vector((x, -z, y))

# Umumiy ranglar palitrasi
WOOD = C(0x8e5d33)
WOOD_DK = C(0x643f20)
WOOD_LT = C(0xb4804a)
IRON = C(0x23262a)
STEEL = C(0x8a9298)
STEEL_DK = C(0x4b5156)
POLE_LT = C(0xd6d6cf)
HEAD_BLK = C(0x141619)
LAMP_BLK = C(0x060708)
BOARD_FACE = C(0x3a3f45)
BOARD_EDGE = C(0x262a2e)
CONC = C(0xbab6ad)
CONC_DK = C(0x8d8980)
BLUE = C(0x0d509e)
BLUE_LT = C(0x2574c4)
GLASS = C(0x8ab0c0)
GREEN = C(0x2c6b43)
GREEN_DK = C(0x1e4b2e)
GREEN_LT = C(0x428c59)
BIN_IN = C(0x0d100e)
CLOTH_WHT = C(0xefebe2)
CLOTH_SH = C(0xd6cfc2)
AWN_RED = C(0xb6352e)
AWN_GRN = C(0x1f6e44)
MELON_DK = C(0x1e4f28)
MELON_LT = C(0x4e8c45)
QOVUN = C(0xd8a842)
QOVUN_ST = C(0x8d8e3e)
NON_CRUST = C(0xc88438)
NON_RIM = C(0xd99b4a)
NON_CENTER = C(0x9a5920)
KIOSK_WALL = C(0xe5dfd2)
KIOSK_BASE = C(0x355c7d)
KIOSK_TRIM = C(0x263442)
PROD_COLS = (C(0xd44b3c), C(0xe4b23c), C(0x3c7cb4), C(0x4e9a54), C(0xd98038))


class Part:
    def __init__(self, name):
        self.name = name
        self.V, self.F, self.K = [], [], []

    def add_raw(self, verts, faces, cols):
        off = len(self.V)
        self.V.extend(verts)
        self.F.extend(tuple(i + off for i in f) for f in faces)
        self.K.extend([cols] * len(faces) if isinstance(cols, tuple) else cols)

    def tri_count(self):
        return sum(max(1, len(f) - 2) for f in self.F)

    def to_object(self, col=None, name=None):
        me = bpy.data.meshes.new(name or self.name)
        me.from_pydata([tuple(v) for v in self.V], [], self.F)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        idx = 0
        for f, c in zip(self.F, self.K):
            rgba = (c[0], c[1], c[2], 1.0)
            for _ in f:
                ca.data[idx].color = rgba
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


def add_box(part, cx, cy, cz, wx, wy, wz, col, rx=0.0, ry=0.0, rz=0.0):
    hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
    raw = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
    ]
    rot = Euler((rx, ry, rz), 'XYZ').to_matrix()
    verts = [PT(*(rot @ Vector(p) + Vector((cx, cy, cz)))) for p in raw]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (0, 4, 7, 3), (1, 2, 6, 5)]
    _finalize_bm(part, verts, faces, col)


def add_cyl(part, cx, cy, cz, r0, r1, h, col, n=8, axis='Y', cap0=True, cap1=True, color_fn=None):
    """axis='Y' (vertical), 'X' (left-right), 'Z' (front-back). Center at (cx,cy,cz)."""
    hy = h * 0.5
    def mp(x, y, z):
        if axis == 'Y': return PT(cx + x, cy + y, cz + z)
        if axis == 'X': return PT(cx + y, cy + x, cz + z)
        return PT(cx + x, cy + z, cz + y)
    r_bot = [mp(r0 * math.cos(2 * math.pi * i / n), -hy, r0 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r_top = [mp(r1 * math.cos(2 * math.pi * i / n),  hy, r1 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    verts = r_bot + r_top
    faces, cols = [], []
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(color_fn(i) if color_fn else col)
    if cap0:
        faces.append(tuple(range(n - 1, -1, -1)))
        cols.append(col)
    if cap1:
        faces.append(tuple(range(n, 2 * n)))
        cols.append(col)
    _finalize_bm(part, verts, faces, cols)


def add_rod(part, a, b, r, col, n=6):
    A, B = Vector(a), Vector(b)
    d = B - A
    L = d.length
    if L < 1e-5:
        return
    u = d.normalized()
    ref = Vector((0, 1, 0)) if abs(u.y) < 0.9 else Vector((1, 0, 0))
    t1 = u.cross(ref).normalized()
    t2 = u.cross(t1).normalized()
    r0 = [PT(*(A + (t1 * math.cos(2 * math.pi * i / n) + t2 * math.sin(2 * math.pi * i / n)) * r)) for i in range(n)]
    r1 = [PT(*(B + (t1 * math.cos(2 * math.pi * i / n) + t2 * math.sin(2 * math.pi * i / n)) * r)) for i in range(n)]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces += [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    _finalize_bm(part, r0 + r1, faces, col)


def add_ellipsoid(part, cx, cy, cz, rx, ry, rz, col, nu=8, nv=5, color_fn=None):
    verts = [PT(cx, cy + ry, cz)]
    rings = []
    for iv in range(1, nv):
        phi = math.pi * iv / nv
        sp, cp = math.sin(phi), math.cos(phi)
        r = []
        for iu in range(nu):
            th = 2 * math.pi * iu / nu
            verts.append(PT(cx + rx * sp * math.cos(th), cy + ry * cp, cz + rz * sp * math.sin(th)))
            r.append(len(verts) - 1)
        rings.append(r)
    bot = len(verts)
    verts.append(PT(cx, cy - ry, cz))
    faces, cols = [], []
    for iu in range(nu):
        j = (iu + 1) % nu
        faces.append((0, rings[0][j], rings[0][iu]))
        cols.append(color_fn(0, iu) if color_fn else col)
    for iv in range(len(rings) - 1):
        a, b = rings[iv], rings[iv + 1]
        for iu in range(nu):
            j = (iu + 1) % nu
            faces.append((a[iu], a[j], b[j], b[iu]))
            cols.append(color_fn(iv + 1, iu) if color_fn else col)
    last = rings[-1]
    for iu in range(nu):
        j = (iu + 1) % nu
        faces.append((last[iu], last[j], bot))
        cols.append(color_fn(nv - 1, iu) if color_fn else col)
    _finalize_bm(part, verts, faces, cols)


def add_disc_z(part, cx, cy, cz, r, col, n=10):
    """+Z ga qaragan yassi doira (svetofor chiroq o'rni uchun)."""
    verts = [PT(cx, cy, cz)]
    for i in range(n):
        a = 2 * math.pi * i / n
        verts.append(PT(cx + r * math.cos(a), cy + r * math.sin(a), cz))
    faces = [(0, i + 1, ((i + 1) % n) + 1) for i in range(n)]
    part.add_raw(verts, faces, col)


def add_visor_z(part, cx, cy, cz, r, depth, col, n=8):
    """Yarim doira soyabon (svetofor chiroq ustida)."""
    verts = []
    for d in (0.0, depth):
        for i in range(n + 1):
            a = math.pi * i / n  # 0..pi (yuqori yarim)
            verts.append(PT(cx + r * math.cos(a), cy + r * math.sin(a), cz + d))
        for i in range(n + 1):
            a = math.pi * i / n
            verts.append(PT(cx + (r - 0.016) * math.cos(a), cy + (r - 0.016) * math.sin(a), cz + d))
    k = n + 1
    faces = []
    for i in range(n):
        # outer
        faces.append((i, i + 1, 2 * k + i + 1, 2 * k + i))
        # inner
        faces.append((k + i + 1, k + i, 3 * k + i, 3 * k + i + 1))
        # front edge
        faces.append((2 * k + i, 2 * k + i + 1, 3 * k + i + 1, 3 * k + i))
    _finalize_bm(part, verts, faces, col)


# =====================================================================
# 1. SKAMEYKA (eni 1.7 m, suyanchig'i -Z da)
# =====================================================================
def build_skameyka():
    p = Part('skameyka')
    # O'rindiq yog'och taxtalari (biroz qiya va qulay)
    for i, (z, y, rx) in enumerate(((-0.18, 0.435, 0.04), (-0.06, 0.448, 0.02), (0.06, 0.456, 0.0), (0.18, 0.452, -0.05))):
        add_box(p, 0.0, y, z, 1.70, 0.042, 0.102, WOOD if i % 2 == 0 else WOOD_LT, rx=rx)
    # Suyanchiq taxtalari (-Z da)
    for i, (y, z) in enumerate(((0.60, -0.265), (0.735, -0.295), (0.865, -0.325))):
        add_box(p, 0.0, y, z, 1.70, 0.105, 0.040, WOOD if i != 1 else WOOD_LT, rx=-0.22)
    # Qora temir oyoqlar va qavslar
    for x in (-0.72, 0.0, 0.72):
        add_box(p, x, 0.415, 0.0, 0.055, 0.045, 0.44, IRON)
        add_rod(p, (x, 0.025, 0.21), (x, 0.42, 0.17), 0.028, IRON, 6)
        add_rod(p, (x, 0.025, -0.22), (x, 0.42, -0.19), 0.028, IRON, 6)
        add_box(p, x, 0.015, 0.21, 0.075, 0.030, 0.075, IRON)
        add_box(p, x, 0.015, -0.22, 0.075, 0.030, 0.075, IRON)
        add_rod(p, (x, 0.42, -0.20), (x, 0.89, -0.34), 0.025, IRON, 6)
        add_rod(p, (x, 0.18, -0.20), (x, 0.18, 0.19), 0.018, IRON, 5)
    # Yon qo'ltiq (armrest)
    for x in (-0.72, 0.72):
        add_rod(p, (x, 0.44, 0.20), (x, 0.63, 0.18), 0.020, IRON, 6)
        add_box(p, x, 0.64, -0.05, 0.055, 0.030, 0.50, IRON)
    # Orqa mustahkamlash chizig'i
    add_box(p, 0.0, 0.20, 0.0, 1.44, 0.030, 0.030, IRON)

    u = Part('skameyka_uzoq')
    add_box(u, 0.0, 0.445, 0.0, 1.70, 0.06, 0.44, WOOD)
    add_box(u, 0.0, 0.73, -0.28, 1.70, 0.34, 0.05, WOOD)
    for x in (-0.72, 0.72):
        add_box(u, x, 0.22, 0.0, 0.06, 0.44, 0.42, IRON)
        add_box(u, x, 0.66, -0.30, 0.06, 0.46, 0.06, IRON)
    return p, u


# =====================================================================
# 2. URNA (balandligi 0.8 m)
# =====================================================================
def build_urna():
    p = Part('urna')
    # Taglik va yon tayanch ustun
    add_box(p, 0.0, 0.02, 0.0, 0.38, 0.04, 0.38, IRON)
    add_cyl(p, 0.0, 0.10, 0.0, 0.17, 0.19, 0.12, GREEN_DK, n=10)
    # Asosiy yashil qovurg'ali quti
    add_cyl(p, 0.0, 0.42, 0.0, 0.19, 0.23, 0.54, GREEN, n=12,
            color_fn=lambda i: GREEN_LT if i % 3 == 0 else GREEN)
    # Ichki qorong'i og'iz
    add_cyl(p, 0.0, 0.688, 0.0, 0.205, 0.205, 0.012, BIN_IN, n=10)
    # Yuqori metall hoshiya halqasi
    add_cyl(p, 0.0, 0.695, 0.0, 0.236, 0.236, 0.036, IRON, n=12, cap0=False, cap1=False)
    # Yomg'ir soyaboni va yon ustunlar (balandligi aniq 0.80 m)
    for s in (1, -1):
        add_box(p, s * 0.245, 0.40, 0.0, 0.038, 0.78, 0.038, IRON)
    add_box(p, 0.0, 0.785, 0.0, 0.52, 0.030, 0.26, GREEN_DK)
    add_box(p, 0.0, 0.77, 0.0, 0.50, 0.022, 0.22, IRON)

    u = Part('urna_uzoq')
    add_cyl(u, 0.0, 0.36, 0.0, 0.19, 0.23, 0.72, GREEN, n=8)
    add_box(u, 0.0, 0.785, 0.0, 0.50, 0.03, 0.24, GREEN_DK)
    add_box(u, 0.245, 0.40, 0.0, 0.04, 0.78, 0.04, IRON)
    return p, u


# =====================================================================
# 3. BEKAT (tagligi 6 x 2.6 m, balandligi 2.6 m, ochiq +Z tomonda)
# =====================================================================
def build_bekat():
    p = Part('bekat')
    # Beton taglik (6.0 x 2.6 x 0.10 m)
    add_box(p, 0.0, 0.05, 0.0, 6.00, 0.10, 2.60, CONC)
    add_box(p, 0.0, 0.018, 1.27, 6.00, 0.036, 0.06, CONC_DK)
    # Asosiy metall ustunlar
    for x in (-2.65, -0.88, 0.88, 2.65):
        add_box(p, x, 1.28, -0.92, 0.095, 2.38, 0.095, STEEL_DK)
    for x in (-2.65, 2.65):
        add_box(p, x, 1.28, 0.86, 0.095, 2.38, 0.095, STEEL_DK)
    # Tom (max y = 2.60)
    add_box(p, 0.0, 2.50, -0.02, 5.70, 0.12, 2.28, BLUE)
    add_box(p, 0.0, 2.58, -0.02, 5.45, 0.04, 2.00, BLUE_LT)
    add_box(p, 0.0, 2.40, 1.11, 5.72, 0.26, 0.06, BLUE_LT)
    add_box(p, 0.0, 2.40, -1.14, 5.72, 0.22, 0.06, BLUE)
    # Orqa oyna devori (-Z) va chap yon panel (-X)
    add_box(p, 0.0, 1.30, -0.92, 5.20, 1.88, 0.04, GLASS)
    add_box(p, 0.0, 2.26, -0.92, 5.38, 0.06, 0.07, STEEL_DK)
    add_box(p, 0.0, 0.34, -0.92, 5.38, 0.06, 0.07, STEEL_DK)
    add_box(p, -2.65, 1.30, -0.05, 0.04, 1.88, 1.68, GLASS)
    add_box(p, -2.65, 2.26, -0.05, 0.07, 0.06, 1.76, STEEL_DK)
    add_box(p, -2.65, 0.34, -0.05, 0.07, 0.06, 1.76, STEEL_DK)
    # Yo'nalishlar taxtasi (o'ng taraf orqa)
    add_box(p, 1.85, 1.38, -0.87, 1.25, 1.05, 0.06, IRON)
    add_box(p, 1.85, 1.38, -0.835, 1.12, 0.92, 0.02, CLOTH_WHT)
    # Ichki yog'och o'rindiq (z ≈ -0.55)
    for i, z in enumerate((-0.70, -0.55, -0.40)):
        add_box(p, -0.35, 0.48, z, 3.60, 0.05, 0.12, WOOD if i % 2 == 0 else WOOD_LT)
    add_box(p, -0.35, 0.72, -0.78, 3.60, 0.14, 0.04, WOOD)
    for x in (-1.85, -0.35, 1.15):
        add_box(p, x, 0.27, -0.55, 0.07, 0.38, 0.38, IRON)

    u = Part('bekat_uzoq')
    add_box(u, 0.0, 0.05, 0.0, 6.00, 0.10, 2.60, CONC)
    add_box(u, 0.0, 2.48, -0.02, 5.70, 0.24, 2.28, BLUE)
    add_box(u, 0.0, 1.28, -0.92, 5.38, 2.28, 0.08, GLASS)
    add_box(u, -2.65, 1.28, -0.05, 0.08, 2.28, 1.76, GLASS)
    for x in (-2.65, 2.65):
        add_box(u, x, 1.28, 0.86, 0.10, 2.38, 0.10, STEEL_DK)
    add_box(u, -0.35, 0.46, -0.55, 3.60, 0.08, 0.40, WOOD)
    return p, u


# =====================================================================
# 4. SVETOFOR (ustun 3.3 m, bosh 0.36 x 1.05 x 0.26 m, markaz y = 3.35)
#    3 ta bo'sh QORA chiroq o'rni: y = 3.68 / 3.36 / 3.04, yuzasi z <= 0.13
# =====================================================================
def build_svetofor():
    p = Part('svetofor')
    # Beton asos
    add_box(p, 0.0, 0.20, 0.0, 0.48, 0.40, 0.48, CONC_DK)
    add_box(p, 0.0, 0.42, 0.0, 0.32, 0.04, 0.32, STEEL_DK)
    # Ustun (3.3 m)
    add_cyl(p, 0.0, 1.65, 0.0, 0.072, 0.068, 3.30, POLE_LT, n=10)
    add_cyl(p, 0.0, 0.56, 0.0, 0.095, 0.082, 0.24, STEEL_DK, n=10)
    # Svetofor qutisi (0.36 x 1.05 x 0.26 m, markaz y = 3.35 -> z in [-0.13, +0.13])
    add_box(p, 0.0, 3.35, 0.0, 0.36, 1.05, 0.26, HEAD_BLK)
    # Orqa va yon qotirgichlar
    add_box(p, 0.0, 3.66, -0.145, 0.14, 0.08, 0.03, STEEL_DK)
    add_box(p, 0.0, 3.04, -0.145, 0.14, 0.08, 0.03, STEEL_DK)
    # 3 ta bo'sh va qora chiroq o'rni: y = 3.68, 3.36, 3.04, YUZASI z = 0.128 (<= 0.13!)
    for ly in (3.68, 3.36, 3.04):
        add_disc_z(p, 0.0, ly, 0.128, 0.118, LAMP_BLK, n=12)
        # Qisqa soyabon faqat tepasida (chiroq o'rni oldiga chiqmaydi)
        add_visor_z(p, 0.0, ly + 0.005, 0.126, 0.126, 0.13, HEAD_BLK, n=8)
    # Yuqori qopqoq
    add_box(p, 0.0, 3.885, 0.0, 0.38, 0.025, 0.28, HEAD_BLK)

    u = Part('svetofor_uzoq')
    add_box(u, 0.0, 0.20, 0.0, 0.48, 0.40, 0.48, CONC_DK)
    add_cyl(u, 0.0, 1.65, 0.0, 0.072, 0.068, 3.30, POLE_LT, n=6)
    add_box(u, 0.0, 3.35, 0.0, 0.36, 1.05, 0.26, HEAD_BLK)
    return p, u


# =====================================================================
# 5. REKLAMA (6.2 x 3.2 x 0.24 m, markaz y = 5.1, yuzasi tekis va bo'sh)
# =====================================================================
def build_reklama():
    p = Part('reklama')
    # Beton taglik va flanets
    add_box(p, 0.0, 0.22, 0.0, 1.15, 0.44, 1.15, CONC_DK)
    add_cyl(p, 0.0, 0.48, 0.0, 0.34, 0.30, 0.08, STEEL_DK, n=10)
    # Asosiy ustun
    add_cyl(p, 0.0, 2.08, 0.0, 0.21, 0.18, 3.20, STEEL, n=12)
    # Xizmat ko'prigi (y = 3.4)
    add_box(p, 0.0, 3.40, 0.0, 6.40, 0.09, 0.72, STEEL_DK)
    for x in (-2.4, -0.8, 0.8, 2.4):
        add_box(p, x, 3.31, 0.0, 0.08, 0.12, 0.68, IRON)
    # Tekis bo'sh reklama taxtasi: 6.2 x 3.2 x 0.24 m, markaz y = 5.1 (z = ±0.12!)
    add_box(p, 0.0, 5.10, 0.0, 6.20, 3.20, 0.24, BOARD_FACE)
    # Yuqori va pastki yoritgich tirgaklari (yuzaga tegmaydi: y > 6.72 / y < 3.48)
    for x in (-2.1, 0.0, 2.1):
        add_rod(p, (x, 3.44, 0.30), (x, 3.44, 0.78), 0.025, IRON, 5)
        add_box(p, x, 3.46, 0.80, 0.34, 0.07, 0.14, IRON)
        add_rod(p, (x, 3.44, -0.30), (x, 3.44, -0.78), 0.025, IRON, 5)
        add_box(p, x, 3.46, -0.80, 0.34, 0.07, 0.14, IRON)

    u = Part('reklama_uzoq')
    add_cyl(u, 0.0, 1.85, 0.0, 0.21, 0.18, 3.70, STEEL, n=6)
    add_box(u, 0.0, 5.10, 0.0, 6.20, 3.20, 0.24, BOARD_FACE)
    add_box(u, 0.0, 3.40, 0.0, 6.40, 0.09, 0.70, STEEL_DK)
    return p, u


# =====================================================================
# 6. TARVUZ (tarvuz-qovun rastasi, soyaboni bilan, ~3 x 2 m)
# =====================================================================
def build_tarvuz():
    p = Part('tarvuz')
    # 4 ta burchak ustun va pastki ramka
    for sx in (-1.42, 1.42):
        for sz, h in ((-0.92, 2.12), (0.92, 2.38)):
            add_box(p, sx, h * 0.5, sz, 0.07, h, 0.07, WOOD_DK)
    # Rasta taxta yuzasi va pastki qutilar
    add_box(p, 0.0, 0.72, -0.05, 2.86, 0.06, 1.72, WOOD)
    add_box(p, 0.0, 0.36, -0.78, 2.80, 0.68, 0.05, WOOD_DK)
    add_box(p, 0.0, 0.36, 0.72, 2.80, 0.68, 0.05, WOOD_LT)
    for sx in (-1.38, 1.38):
        add_box(p, sx, 0.36, -0.03, 0.05, 0.68, 1.54, WOOD_DK)
    # Tarvuz solinadigan pastki yashiklar
    for bx in (-0.82, 0.82):
        add_box(p, bx, 0.76, -0.05, 1.15, 0.14, 1.25, WOOD_LT)
    # Chiziqli soyabon (tom: ~3.06 x 2.08 m, qiya)
    n_st = 6
    sw = 3.06 / n_st
    for i in range(n_st):
        x = -1.53 + sw * (i + 0.5)
        col = AWN_GRN if i % 2 == 0 else CLOTH_WHT
        add_box(p, x, 2.28, 0.0, sw + 0.004, 0.05, 2.08, col, rx=-0.13)
    # Oldingi va orqadagi bezak etakchasi
    for i in range(n_st):
        x = -1.53 + sw * (i + 0.5)
        col = AWN_GRN if i % 2 == 0 else CLOTH_WHT
        add_box(p, x, 2.33, 1.03, sw + 0.004, 0.18, 0.03, col)
    # Tarvuzlar (chap tomon, chiziqli yashil)
    melon_pos = [
        (-1.12, 0.90, -0.35), (-0.82, 0.90, -0.35), (-0.52, 0.90, -0.35),
        (-1.12, 0.90,  0.02), (-0.82, 0.90,  0.02), (-0.52, 0.90,  0.02),
        (-1.05, 0.90,  0.38), (-0.70, 0.90,  0.38),
        (-0.97, 1.14, -0.18), (-0.67, 1.14, -0.18), (-0.88, 1.14, 0.18),
        (-0.82, 1.36, -0.02),
    ]
    for mx, my, mz in melon_pos:
        add_ellipsoid(p, mx, my, mz, 0.155, 0.140, 0.165, MELON_DK, nu=8, nv=4,
                      color_fn=lambda iv, iu: MELON_LT if iu % 2 == 0 else MELON_DK)
    # Qovunlar (o'ng tomon, sariq-oltin cho'ziq)
    qovun_pos = [
        (0.50, 0.90, -0.32), (0.85, 0.90, -0.32), (1.16, 0.90, -0.32),
        (0.52, 0.90,  0.10), (0.88, 0.90,  0.10), (1.18, 0.90,  0.10),
        (0.68, 1.12, -0.12), (1.02, 1.12, -0.12),
        (0.84, 1.32, -0.12),
    ]
    for qx, qy, qz in qovun_pos:
        add_ellipsoid(p, qx, qy, qz, 0.125, 0.120, 0.215, QOVUN, nu=8, nv=4,
                      color_fn=lambda iv, iu: QOVUN_ST if iu % 3 == 0 else QOVUN)
    # Kichik tarozi (o'rtada)
    add_box(p, 0.0, 0.80, 0.36, 0.32, 0.10, 0.28, STEEL)
    add_box(p, 0.0, 0.87, 0.36, 0.28, 0.03, 0.24, POLE_LT)
    add_box(p, 0.0, 0.98, 0.22, 0.18, 0.22, 0.06, IRON)

    u = Part('tarvuz_uzoq')
    add_box(u, 0.0, 0.38, -0.04, 2.86, 0.72, 1.72, WOOD)
    add_box(u, 0.0, 2.28, 0.0, 3.06, 0.08, 2.08, AWN_GRN, rx=-0.13)
    for sx in (-1.42, 1.42):
        for sz in (-0.92, 0.92):
            add_box(u, sx, 1.12, sz, 0.08, 2.24, 0.08, WOOD_DK)
    add_ellipsoid(u, -0.78, 0.96, -0.02, 0.45, 0.30, 0.48, MELON_DK, nu=6, nv=3)
    add_ellipsoid(u, 0.82, 0.96, -0.02, 0.44, 0.28, 0.46, QOVUN, nu=6, nv=3)
    return p, u


# =====================================================================
# 7. NON (non sotiladigan aravacha, ustida patir va obi nonlar)
# =====================================================================
def build_non():
    p = Part('non')
    # 2 ta spitsa g'ildirak (r = 0.32 m, yerda y = 0)
    for sx in (-0.60, 0.60):
        add_cyl(p, sx, 0.32, 0.05, 0.32, 0.32, 0.055, IRON, n=12, axis='X')
        add_cyl(p, sx, 0.32, 0.05, 0.26, 0.26, 0.062, WOOD_DK, n=10, axis='X', cap0=False, cap1=False)
        add_cyl(p, sx, 0.32, 0.05, 0.06, 0.06, 0.09, STEEL, n=8, axis='X')
        for k in range(4):
            a = k * math.pi * 0.25
            add_rod(p, (sx, 0.32 - 0.28 * math.cos(a), 0.05 - 0.28 * math.sin(a)),
                    (sx, 0.32 + 0.28 * math.cos(a), 0.05 + 0.28 * math.sin(a)), 0.015, STEEL, 4)
    # Old oyoqlar (+Z) va orqa itarish dastalari (-Z)
    for sx in (-0.46, 0.46):
        add_rod(p, (sx, 0.0, 0.54), (sx, 0.72, 0.54), 0.028, IRON, 6)
        add_box(p, sx, 0.015, 0.54, 0.07, 0.03, 0.07, IRON)
        add_rod(p, (sx, 0.74, -0.58), (sx, 0.90, -0.96), 0.024, IRON, 6)
    add_rod(p, (-0.46, 0.90, -0.96), (0.46, 0.90, -0.96), 0.026, WOOD_DK, 6)
    # Asosiy yog'och arava korpusi
    add_box(p, 0.0, 0.62, 0.0, 1.08, 0.38, 1.24, WOOD)
    add_box(p, 0.0, 0.42, 0.0, 1.14, 0.05, 1.30, IRON)
    # Oq dasturxon (stolda osilib turadi)
    add_box(p, 0.0, 0.835, 0.0, 1.14, 0.05, 1.30, CLOTH_WHT)
    add_box(p, 0.0, 0.73, 0.655, 1.14, 0.20, 0.02, CLOTH_SH)
    add_box(p, 0.0, 0.73, -0.655, 1.14, 0.20, 0.02, CLOTH_SH)
    # Zinapoyali non peshtaxtasi
    add_box(p, 0.0, 0.93, -0.30, 1.04, 0.14, 0.54, CLOTH_WHT)
    # Patir va obi nonlar (qalin oltinrang chet + to'q chekich o'rta)
    def add_bread(cx, cy, cz, r, h, rx=0.0):
        add_cyl(p, cx, cy, cz, r, r * 0.94, h, NON_RIM, n=10)
        add_cyl(p, cx, cy + h * 0.44, cz, r * 0.54, r * 0.50, h * 0.24, NON_CENTER, n=8)

    # Pastki qator: obi nonlar (ustma-ust 2 qavat)
    for ox in (-0.34, 0.0, 0.34):
        for oz in (0.14, 0.44):
            add_bread(ox, 0.88, oz, 0.135, 0.042)
            add_bread(ox, 0.924, oz, 0.132, 0.040)
    # Yuqori qator: kattaroq Andijon patirlari
    for px in (-0.31, 0.0, 0.31):
        add_bread(px, 1.022, -0.30, 0.150, 0.052)
        add_bread(px, 1.074, -0.30, 0.146, 0.048)
    # Bitta tik ko'rsatma patir
    add_cyl(p, 0.0, 1.24, -0.50, 0.16, 0.155, 0.05, NON_RIM, n=10, axis='Z')
    add_cyl(p, 0.0, 1.24, -0.47, 0.085, 0.080, 0.02, NON_CENTER, n=8, axis='Z')

    u = Part('non_uzoq')
    for sx in (-0.60, 0.60):
        add_cyl(u, sx, 0.32, 0.05, 0.32, 0.32, 0.06, IRON, n=8, axis='X')
    add_box(u, 0.0, 0.62, 0.0, 1.08, 0.38, 1.24, WOOD)
    add_box(u, 0.0, 0.84, 0.0, 1.14, 0.06, 1.30, CLOTH_WHT)
    add_box(u, 0.0, 0.98, -0.15, 0.98, 0.18, 0.90, NON_CRUST)
    for sx in (-0.46, 0.46):
        add_box(u, sx, 0.25, 0.54, 0.06, 0.50, 0.06, IRON)
    return p, u


# =====================================================================
# 8. KONTEYNER (1.3 x 1.0 x 1.2 m)
# =====================================================================
def build_konteyner():
    p = Part('konteyner')
    # 4 ta g'ildirak (y = 0..0.14)
    for sx in (-0.48, 0.48):
        for sz in (-0.34, 0.34):
            add_cyl(p, sx, 0.07, sz, 0.07, 0.07, 0.05, HEAD_BLK, n=8, axis='X')
            add_box(p, sx, 0.14, sz, 0.08, 0.04, 0.08, STEEL_DK)
    # Quti korpusi (1.26 x 0.88 x 0.96, jami balandlik qopqoq bilan 1.20 m)
    add_box(p, 0.0, 0.60, 0.0, 1.24, 0.88, 0.94, GREEN)
    # Qovurg'alar (old-orqa)
    for y in (0.34, 0.60, 0.86):
        for sz in (-0.475, 0.475):
            add_box(p, 0.0, y, sz, 1.26, 0.045, 0.025, GREEN_LT)
    # Yuqori metall hoshiya
    add_box(p, 0.0, 1.045, 0.0, 1.30, 0.04, 1.00, GREEN_DK)
    # Yon ko'tarish tutqichlari
    for sx in (-0.65, 0.65):
        add_cyl(p, sx, 0.72, 0.0, 0.04, 0.04, 0.08, STEEL_DK, n=6, axis='X')
    # Qora egilgan qopqoq (max y = 1.20)
    add_box(p, 0.0, 1.125, -0.22, 1.28, 0.14, 0.48, IRON, rx=-0.10)
    add_box(p, 0.0, 1.125, 0.22, 1.28, 0.14, 0.48, IRON, rx=0.10)
    add_box(p, 0.0, 1.185, 0.0, 1.28, 0.03, 0.12, HEAD_BLK)
    # Old tutqich
    add_rod(p, (-0.25, 1.11, 0.47), (0.25, 1.11, 0.47), 0.018, STEEL, 5)

    u = Part('konteyner_uzoq')
    add_box(u, 0.0, 0.56, 0.0, 1.28, 0.96, 0.98, GREEN)
    add_box(u, 0.0, 1.12, 0.0, 1.30, 0.16, 1.00, IRON)
    for sx in (-0.48, 0.48):
        add_box(u, sx, 0.05, 0.0, 0.10, 0.10, 0.72, HEAD_BLK)
    return p, u


# =====================================================================
# 9. DOKONCHA (2.5 x 2.0 x 2.6 m, peshtaxtasi +Z tomonda)
# =====================================================================
def build_dokoncha():
    p = Part('dokoncha')
    # Taglik
    add_box(p, 0.0, 0.06, 0.0, 2.50, 0.12, 2.00, CONC_DK)
    # Asosiy korpus (balandligi y = 0.12..2.38, tom fascia 2.58 gacha)
    # Pastki qism (ko'k-kulrang)
    add_box(p, 0.0, 0.56, -0.04, 2.40, 0.88, 1.80, KIOSK_BASE)
    # Orqa va yon devorlar (tepa)
    add_box(p, 0.0, 1.66, -0.84, 2.40, 1.34, 0.20, KIOSK_WALL)
    add_box(p, -1.10, 1.66, -0.04, 0.20, 1.34, 1.80, KIOSK_WALL)
    add_box(p, 1.10, 1.66, -0.04, 0.20, 1.34, 1.80, KIOSK_WALL)
    # Ichki javon va mahsulot qutilari (+Z oynadan ko'rinadi)
    add_box(p, 0.0, 1.34, -0.66, 1.95, 0.05, 0.28, WOOD_LT)
    add_box(p, 0.0, 1.72, -0.66, 1.95, 0.05, 0.28, WOOD_LT)
    for i in range(6):
        px = -0.78 + i * 0.31
        add_box(p, px, 1.48, -0.64, 0.20, 0.22, 0.18, PROD_COLS[i % len(PROD_COLS)])
        add_box(p, px, 1.85, -0.64, 0.18, 0.20, 0.18, PROD_COLS[(i + 2) % len(PROD_COLS)])
    # Qorong'i ichki orqa soya devor
    add_box(p, 0.0, 1.62, -0.72, 1.98, 1.24, 0.04, KIOSK_TRIM)
    # Peshtaxta (+Z tomonda)
    add_box(p, 0.0, 1.02, 0.88, 2.46, 0.06, 0.34, WOOD_LT)
    # Oldingi oyna romi
    add_box(p, -1.04, 1.68, 0.80, 0.12, 1.28, 0.12, KIOSK_TRIM)
    add_box(p, 1.04, 1.68, 0.80, 0.12, 1.28, 0.12, KIOSK_TRIM)
    add_box(p, 0.0, 2.28, 0.80, 2.20, 0.12, 0.12, KIOSK_TRIM)
    # Savdo darchasi keng ochiq, sotuvchi ko'rinib turadi. Surilgan oynalar ikki chetda
    for sx in (-0.84, 0.84):
        add_box(p, sx, 1.65, 0.80, 0.28, 1.16, 0.03, GLASS)
    # Yon eshik (+X)
    add_box(p, 1.205, 1.14, -0.25, 0.04, 1.96, 0.78, KIOSK_TRIM)
    add_box(p, 1.23, 1.06, 0.04, 0.04, 0.05, 0.12, STEEL)
    # Chiziqli soyabon (+Z)
    n_st = 6
    sw = 2.48 / n_st
    for i in range(n_st):
        x = -1.24 + sw * (i + 0.5)
        add_box(p, x, 2.22, 1.02, sw + 0.004, 0.05, 0.42, AWN_RED if i % 2 == 0 else CLOTH_WHT, rx=0.36)
    # Tom fascia (max y = 2.60)
    add_box(p, 0.0, 2.48, 0.0, 2.50, 0.24, 2.00, KIOSK_TRIM)
    add_box(p, 0.0, 2.48, 1.005, 2.38, 0.14, 0.02, AWN_RED)

    u = Part('dokoncha_uzoq')
    add_box(u, 0.0, 0.53, 0.0, 2.44, 1.06, 1.88, KIOSK_BASE)
    add_box(u, 0.0, 1.68, 0.0, 2.44, 1.28, 1.88, KIOSK_WALL)
    add_box(u, 0.0, 1.66, 0.945, 2.00, 1.12, 0.02, GLASS)
    add_box(u, 0.0, 1.02, 0.98, 2.46, 0.08, 0.28, WOOD_LT)
    add_box(u, 0.0, 2.46, 0.0, 2.50, 0.28, 2.00, KIOSK_TRIM)
    return p, u


# =====================================================================
# Preview contact sheets (--preview <papka>)
# =====================================================================
def render_previews(items, out_dir):
    import numpy as np
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 16
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    W, H = 420, 340
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.70, 0.76, 0.84, 1.0)

    mat = bpy.data.materials.new('vc')
    mat.use_nodes = True
    nt = mat.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.72
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Color'
    nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])

    for rot, energy in (((0.85, 0.25, 0.55), 2.1), ((1.05, -0.2, -2.3), 0.8)):
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = energy
        sun.rotation_euler = rot
        sc.collection.objects.link(sun)

    gm = bpy.data.meshes.new('g')
    gm.from_pydata([(-12, -12, 0), (12, -12, 0), (12, 12, 0), (-12, 12, 0)], [], [(0, 1, 2, 3)])
    gmat = bpy.data.materials.new('gm')
    gmat.use_nodes = True
    gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.85, 0.87, 0.89, 1.0)
    gmat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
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
        rad = max(max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs))
        return (cx, cy, cz), rad

    groups = [('kocha_1', items[:5]), ('kocha_2', items[5:])]
    for gname, glist in groups:
        rows = len(glist)
        grid = np.ones((H * rows, W * 4, 4), np.float32)
        for ri, (name, main_p, uzoq_p) in enumerate(glist):
            (cx, cy, cz), rad = bounds(main_p)
            d = max(1.6, rad * 1.95)
            views = [
                (main_p, (cx, cy + rad * 0.12, cz + d)),           # Front +Z
                (main_p, (cx + d, cy + rad * 0.12, cz)),           # Side +X
                (main_p, (cx, cy + rad * 0.12, cz - d)),           # Back -Z
                (uzoq_p, (cx + d * 0.65, cy + rad * 0.25, cz + d * 0.78)),  # _uzoq 3/4
            ]
            for ci, (part, cp) in enumerate(views):
                o = part.to_object(name=f'_p_{name}_{ci}')
                o.data.materials.clear()
                o.data.materials.append(mat)
                aim(cp, (cx, cy, cz))
                fp = os.path.join(out_dir, f'_{gname}_{ri}_{ci}.png')
                sc.render.filepath = fp
                bpy.ops.render.render(write_still=True)
                im = bpy.data.images.load(fp)
                a = np.empty(W * H * 4, np.float32)
                im.pixels.foreach_get(a)
                y0, x0 = H * (rows - 1 - ri), W * ci
                grid[y0:y0 + H, x0:x0 + W] = a.reshape(H, W, 4)
                bpy.data.images.remove(im)
                os.remove(fp)
                dm = o.data
                bpy.data.objects.remove(o)
                bpy.data.meshes.remove(dm)
        out_im = bpy.data.images.new(gname, W * 4, H * rows)
        out_im.pixels.foreach_set(grid.ravel())
        out_path = os.path.join(out_dir, f'{gname}.png')
        out_im.filepath_raw = out_path
        out_im.file_format = 'PNG'
        out_im.save()
        bpy.data.images.remove(out_im)
        print('PREVIEW', out_path)


def main():
    builders = [
        ('skameyka', build_skameyka, 1500),
        ('urna', build_urna, 1500),
        ('bekat', build_bekat, 1500),
        ('svetofor', build_svetofor, 1500),
        ('reklama', build_reklama, 1500),
        ('tarvuz', build_tarvuz, 2500),
        ('non', build_non, 2500),
        ('konteyner', build_konteyner, 1500),
        ('dokoncha', build_dokoncha, 1500),
    ]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    items = []
    for name, fn, limit in builders:
        main_p, uzoq_p = fn()
        mt, ut = main_p.tri_count(), uzoq_p.tri_count()
        print(f"PROP {name:10s}: {mt:4d} tris (<= {limit}), uzoq={ut:3d} tris (<= 200)")
        if mt > limit:
            raise RuntimeError(f"{name} juda og'ir: {mt} > {limit}")
        if ut > 200:
            raise RuntimeError(f"{name}_uzoq juda og'ir: {ut} > 200")
        for p in (main_p, uzoq_p):
            o = p.to_object()
            o.location = (0.0, 0.0, 0.0)
            o.rotation_euler = (0.0, 0.0, 0.0)
            o.scale = (1.0, 1.0, 1.0)
        items.append((name, main_p, uzoq_p))

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT,
        export_format='GLB',
        export_texcoords=False,
        export_vertex_color='ACTIVE',
        export_animations=False,
        export_materials='NONE',
        export_yup=True,
    )
    kb = os.path.getsize(OUT) / 1024.0
    print(f"KOCHA {kb:.1f} KB -> {OUT}")
    if kb >= 600.0:
        raise RuntimeError(f"kocha.glb juda katta: {kb:.1f} KB >= 600 KB")

    if PREV:
        render_previews(items, PREV)


if __name__ == '__main__':
    main()
