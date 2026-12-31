# Andijon RP - Hayot modellari (hayot.glb)
#   Bog' attraksionlari: charx_gildirak [N], charx_ustun, charx_kabina [B], karusel_asos, karusel [N]
#   Yuklar: yuk_non, yuk_tarvuz, yuk_qovun, yuk_yashik, yuk_qop, yuk_quti, yuk_gul, yuk_osh, yuk_nishon [N]
#   Jonivorlar: kaptar_tana, kaptar_qanot, kaptar_uzoq, mushuk_* [B], kuchuk_* [B]
# Ishga tushirish:
#   blender -b --factory-startup -P blender/hayot.py -- [--preview export]
import bpy, bmesh, math, os, sys
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'hayot.glb')
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREV = ARG[ARG.index('--preview') + 1] if '--preview' in ARG else None

# sRGB hex -> linear RGB
C = lambda h: tuple((((h >> s) & 255) / 255.0) ** 2.2 for s in (16, 8, 0))
# GLB (x, y tepaga, z oldinga) -> Blender (x, -z, y)
PT = lambda x, y, z: Vector((x, -z, y))
BL2G = lambda v: (v.x, v.z, -v.y)

def lerp_c(a, b, t):
    t = max(0.0, min(1.0, t))
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)

# [B] Bo'yaladigan ranglar (aniq R=G=B, 0.60..1.0)
PAINT = (0.85, 0.85, 0.85)
PAINT_LT = (0.95, 0.95, 0.95)
PAINT_DK = (0.72, 0.72, 0.72)

# Bo'yalmaydigan to'q ranglar (max < 0.10)
DARK_IRON = (0.04, 0.04, 0.05)
DARK_FLOOR = (0.05, 0.05, 0.06)
DARK_EYE = (0.02, 0.02, 0.02)
DARK_NOSE = (0.03, 0.03, 0.03)
DARK_PAW = (0.05, 0.04, 0.04)

# Rangli (bo'yalmaydigan)
PINK_NOSE = (0.55, 0.20, 0.22)
PINK_EAR = (0.62, 0.28, 0.30)
BROWN_SEAT = C(0x6e4427)

# Bog' attraksion palitrasi
FW_STEEL = C(0xeef2f6)
FW_BLUE = C(0x1f62b5)
FW_HUB = C(0xd64538)
FW_LEG = C(0x28568f)
FW_CONC = C(0xbab5aa)
FW_PLAT = C(0x7c7468)
FW_FENCE = C(0xd0d4d8)
FW_BULBS = [
    (1.0, 0.18, 0.16),
    (1.0, 0.82, 0.14),
    (0.18, 0.90, 0.36),
    (0.20, 0.56, 1.0),
    (0.95, 0.25, 0.85),
]

KR_CONC = C(0xc2b9a8)
KR_DECK = C(0x8e5630)
KR_DECK_TRIM = C(0xd9a734)
KR_GOLD = C(0xd9a938)
KR_RED = C(0xc8262e)
KR_WHITE = C(0xf4f2ec)
KR_UNDER = C(0x752028)
KR_FENCE = C(0x2b3e58)
KR_HORSE_COLS = [
    C(0xf2e8d5), C(0xc27b48), C(0x4a382c), C(0xd6c8b2), C(0x9a4c32),
]
KR_SADDLE = [C(0xc8262e), C(0x1f62b5), C(0x1e8f52), C(0xd9a938), C(0x8a3494)]

# Yuk palitrasi
BASKET = C(0xb5864c)
BASKET_DK = C(0x825a2c)
BREAD_CRUST = C(0xd68c32)
BREAD_RIM = C(0xc07222)
BREAD_MID = C(0xeab55e)
BREAD_DOT = C(0x8c4c18)
WM_DARK = C(0x1a5428)
WM_LIGHT = C(0x4ea346)
WM_STEM = C(0x48381c)
ML_YEL = C(0xe8bc38)
ML_NET = C(0xc89a38)
ML_STEM = C(0x644c22)
CRATE = C(0xa67c4c)
CRATE_DK = C(0x7c5830)
TOMATO = C(0xd82a20)
TOMATO_LT = C(0xe84830)
SACK = C(0xd9ccb2)
SACK_DK = C(0xb8a88c)
ROPE = C(0x6d5030)
CARTON = C(0xbd935c)
CARTON_DK = C(0x9a7242)
TAPE = C(0xdcb978)
PAPER = C(0xe6dfd0)
PAPER_PK = C(0xe8a8b2)
LEAF = C(0x2e8034)
FLOWERS = [C(0xd82438), C(0xf0b828), C(0xe05898), C(0xf2efe6), C(0x8838a8)]
LAGAN_BG = C(0xeef2f6)
LAGAN_BL = C(0x1e5aa8)
LAGAN_TEAL = C(0x228f94)
OSH_KNOB = C(0xc89830)
NISHON_BASE = C(0x22262b)
NISHON_NUR = (0.72, 1.0, 0.16)

# Kaptar palitrasi
PG_BODY = C(0x8392a2)
PG_LT = C(0xa2b0be)
PG_BAR = C(0x242830)
PG_NECK_G = C(0x2a7a5c)
PG_NECK_P = C(0x5c3670)
PG_BEAK = C(0x3a3634)
PG_LEG = C(0xc8463e)
PG_EYE = C(0xe87a1c)


class Part:
    """Bitta obyekt uchun mesh yig'uvchi (per-face linear RGB)."""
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

    def bounds_glb(self):
        if not self.V:
            return (0, 0, 0), (0, 0, 0)
        xs = [v.x for v in self.V]
        ys = [v.z for v in self.V]
        zs = [-v.y for v in self.V]
        return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))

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


def _newell_glb(pts):
    nx = ny = nz = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1, z1 = pts[i]
        x2, y2, z2 = pts[(i + 1) % n]
        nx += (y1 - y2) * (z1 + z2)
        ny += (z1 - z2) * (x1 + x2)
        nz += (x1 - x2) * (y1 + y2)
    return Vector((nx, ny, nz))


def add_face(part, pts_glb, col, n_hint):
    n = _newell_glb(pts_glb)
    if n.length < 1e-10:
        return
    if n.dot(Vector(n_hint)) < 0:
        pts_glb = list(reversed(pts_glb))
    part.add_raw([PT(*p) for p in pts_glb], [tuple(range(len(pts_glb)))], col)


def _finalize_bm(part, verts, faces, cols, closed=True):
    bm = bmesh.new()
    bv = [bm.verts.new(v) for v in verts]
    bm.verts.ensure_lookup_table()
    for f in faces:
        bm.faces.new([bv[k] for k in f])
    if closed:
        bm.edges.ensure_lookup_table()
        bad = [e for e in bm.edges if len(e.link_faces) != 2]
        if bad:
            bm.free()
            raise AssertionError(f'{part.name}: non-manifold closed primitive ({len(bad)} bad edges)')
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    part.add_raw([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], cols)
    bm.free()


def add_box(part, cx, cy, cz, wx, wy, wz, col, rx=0.0, ry=0.0, rz=0.0,
            top_col=None, bot_col=None, front_col=None, back_col=None, side_col=None):
    hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
    raw = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
    ]
    rot = Euler((rx, ry, rz), 'XYZ').to_matrix()
    verts = [PT(*(rot @ Vector(p) + Vector((cx, cy, cz)))) for p in raw]
    fdefs = [
        ((0, 3, 2, 1), back_col or col),
        ((4, 5, 6, 7), front_col or col),
        ((0, 4, 7, 3), side_col or col),
        ((1, 2, 6, 5), side_col or col),
        ((0, 1, 5, 4), bot_col or col),
        ((2, 3, 7, 6), top_col or col),
    ]
    _finalize_bm(part, verts, [f for f, _ in fdefs], [c for _, c in fdefs], closed=True)


def add_box_bounds(part, x0, x1, y0, y1, z0, z1, col, **kw):
    add_box(part, 0.5 * (x0 + x1), 0.5 * (y0 + y1), 0.5 * (z0 + z1),
            x1 - x0, y1 - y0, z1 - z0, col, **kw)


def add_rod(part, a, b, r0, r1, col, n=6, rx_scale=1.0):
    A, B = Vector(a), Vector(b)
    d = B - A
    if d.length < 1e-6:
        return
    u = d.normalized()
    ref = Vector((0, 1, 0)) if abs(u.y) < 0.9 else Vector((1, 0, 0))
    t1 = u.cross(ref).normalized()
    t2 = u.cross(t1).normalized()
    verts = []
    for P, r in ((A, r0), (B, r1)):
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            verts.append(PT(*(P + (t1 * (math.cos(ang) * rx_scale) + t2 * math.sin(ang)) * r)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces.append(tuple(range(n - 1, -1, -1)))
    faces.append(tuple(range(n, 2 * n)))
    _finalize_bm(part, verts, faces, col, closed=True)


def add_octa_bulb(part, cx, cy, cz, r, col):
    """8 uchburchakli yopiq oktaedr lampochka."""
    verts = [
        PT(cx + r, cy, cz), PT(cx - r, cy, cz),
        PT(cx, cy + r, cz), PT(cx, cy - r, cz),
        PT(cx, cy, cz + r), PT(cx, cy, cz - r),
    ]
    faces = [
        (0, 2, 4), (4, 2, 1), (1, 2, 5), (5, 2, 0),
        (4, 3, 0), (1, 3, 4), (5, 3, 1), (0, 3, 5),
    ]
    _finalize_bm(part, verts, faces, col, closed=True)


def add_ellipsoid(part, cx, cy, cz, rx, ry, rz, col, nu=8, nv=5, color_fn=None):
    top_p = (cx, cy + ry, cz)
    bot_p = (cx, cy - ry, cz)
    verts_glb = [top_p]
    rings = []
    for iv in range(1, nv):
        phi = math.pi * iv / nv
        sp, cp = math.sin(phi), math.cos(phi)
        ring = []
        for iu in range(nu):
            th = 2.0 * math.pi * iu / nu
            verts_glb.append((cx + rx * sp * math.cos(th), cy + ry * cp, cz + rz * sp * math.sin(th)))
            ring.append(len(verts_glb) - 1)
        rings.append(ring)
    bot_i = len(verts_glb)
    verts_glb.append(bot_p)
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
        faces.append((last[iu], last[j], bot_i))
    if color_fn:
        cols = []
        for f in faces:
            fx = sum(verts_glb[i][0] for i in f) / len(f)
            fy = sum(verts_glb[i][1] for i in f) / len(f)
            fz = sum(verts_glb[i][2] for i in f) / len(f)
            cols.append(color_fn(fx, fy, fz))
    else:
        cols = col
    _finalize_bm(part, [PT(*p) for p in verts_glb], faces, cols, closed=True)


def add_lathe_closed(part, cx, cz, profile, n=12, col_fn=None):
    """Yopiq lathe: profile [(y, r, col), ...]. r=0 nuqtalar qutbga yig'iladi, bosh==oxir bo'lsa halqa yopiladi."""
    wrap = len(profile) > 2 and abs(profile[0][0] - profile[-1][0]) < 1e-6 and abs(profile[0][1] - profile[-1][1]) < 1e-6 and profile[0][1] > 1e-6
    pts_prof = profile[:-1] if wrap else profile
    rings = []
    verts_glb = []
    for y, r, _ in pts_prof:
        if r <= 1e-6:
            idx = len(verts_glb)
            verts_glb.append((cx, y, cz))
            rings.append([idx])
        else:
            ring = []
            for i in range(n):
                a = 2.0 * math.pi * i / n
                verts_glb.append((cx + r * math.cos(a), y, cz + r * math.sin(a)))
                ring.append(len(verts_glb) - 1)
            rings.append(ring)
    faces, cols = [], []
    segs = len(rings) if wrap else len(rings) - 1
    for ri in range(segs):
        ra = rings[ri]
        rb = rings[(ri + 1) % len(rings)]
        c_def = pts_prof[ri][2]
        if len(ra) == 1 and len(rb) > 1:
            for i in range(n):
                j = (i + 1) % n
                f = (ra[0], rb[j], rb[i])
                faces.append(f)
                cols.append(col_fn(ri, i) if col_fn else c_def)
        elif len(ra) > 1 and len(rb) == 1:
            for i in range(n):
                j = (i + 1) % n
                f = (ra[i], ra[j], rb[0])
                faces.append(f)
                cols.append(col_fn(ri, i) if col_fn else c_def)
        elif len(ra) > 1 and len(rb) > 1:
            for i in range(n):
                j = (i + 1) % n
                f = (ra[i], ra[j], rb[j], rb[i])
                faces.append(f)
                cols.append(col_fn(ri, i) if col_fn else c_def)
    _finalize_bm(part, [PT(*p) for p in verts_glb], faces, cols, closed=True)


def add_loft(part, secs, col, n=8, cap0=True, cap1=True, color_fn=None):
    """secs: [(cx, cy, cz, rx, ry, col_opt), ...] z-axis bo'lmaydi, Y yoki Z ga mos."""
    verts_glb = []
    rings = []
    for sec in secs:
        cx, cy, cz, rx, rz = sec[:5]
        ring = []
        for i in range(n):
            a = 2.0 * math.pi * i / n
            verts_glb.append((cx + rx * math.cos(a), cy, cz + rz * math.sin(a)))
            ring.append(len(verts_glb) - 1)
        rings.append(ring)
    faces, cols = [], []
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        sc = secs[k][5] if len(secs[k]) > 5 else col
        for i in range(n):
            j = (i + 1) % n
            f = (a[i], a[j], b[j], b[i])
            faces.append(f)
            if color_fn:
                fx = sum(verts_glb[q][0] for q in f) / 4
                fy = sum(verts_glb[q][1] for q in f) / 4
                fz = sum(verts_glb[q][2] for q in f) / 4
                cols.append(color_fn(fx, fy, fz))
            else:
                cols.append(sc)
    if cap0:
        faces.append(tuple(rings[0][::-1]))
        cols.append(secs[0][5] if len(secs[0]) > 5 else col)
    if cap1:
        faces.append(tuple(rings[-1]))
        cols.append(secs[-1][5] if len(secs[-1]) > 5 else col)
    _finalize_bm(part, [PT(*p) for p in verts_glb], faces, cols, closed=(cap0 and cap1))


def add_tube_path(part, pts, radii, col, n=6, color_fn=None):
    """Yopiq egri truba (qop, dum, bo'yin uchun)."""
    verts_glb = []
    rings = []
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
        ring = []
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            q = P + (u * math.cos(ang) + v * math.sin(ang)) * r
            verts_glb.append((q.x, q.y, q.z))
            ring.append(len(verts_glb) - 1)
        rings.append(ring)
    faces, cols = [], []
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            f = (a[i], a[j], b[j], b[i])
            faces.append(f)
            cols.append(color_fn(k, i) if color_fn else col)
    faces.append(tuple(rings[0][::-1]))
    cols.append(color_fn(0, 0) if color_fn else col)
    faces.append(tuple(rings[-1]))
    cols.append(color_fn(len(rings) - 1, 0) if color_fn else col)
    _finalize_bm(part, [PT(*p) for p in verts_glb], faces, cols, closed=True)


def add_torus_z(part, zc, R, r, col, nu=48, nv=4):
    """Z o'qi atrofida yopiq halqa (charxpalak obodi)."""
    verts = []
    for i in range(nu):
        a = 2.0 * math.pi * i / nu
        ca, sa = math.cos(a), math.sin(a)
        for j in range(nv):
            b = 2.0 * math.pi * j / nv + math.pi * 0.25
            rr = R + r * math.cos(b)
            zz = zc + r * math.sin(b)
            verts.append(PT(rr * ca, rr * sa, zz))
    faces = []
    for i in range(nu):
        inext = (i + 1) % nu
        for j in range(nv):
            jnext = (j + 1) % nv
            faces.append((i * nv + j, inext * nv + j, inext * nv + jnext, i * nv + jnext))
    _finalize_bm(part, verts, faces, col, closed=True)


def add_mirror_x(part, src_part):
    """X bo'yicha nuqtalarni aks ettirib qo'shish (preview uchun)."""
    off = len(part.V)
    part.V.extend([Vector((-v.x, v.y, v.z)) for v in src_part.V])
    # Winding reverse so normals stay outward
    part.F.extend([tuple(i + off for i in reversed(f)) for f in src_part.F])
    part.K.extend([c if isinstance(c, tuple) else list(reversed(c)) for c in src_part.K])


def add_copy(part, src_part, loc_glb=(0, 0, 0), mirror_x=False):
    off = len(part.V)
    lx, ly, lz = loc_glb
    if mirror_x:
        part.V.extend([Vector((-v.x + lx, v.y - lz, v.z + ly)) for v in src_part.V])
        part.F.extend([tuple(i + off for i in reversed(f)) for f in src_part.F])
        part.K.extend([c if isinstance(c, tuple) else list(reversed(c)) for c in src_part.K])
    else:
        part.V.extend([Vector((v.x + lx, v.y - lz, v.z + ly)) for v in src_part.V])
        part.F.extend([tuple(i + off for i in f) for f in src_part.F])
        part.K.extend(src_part.K)


# =====================================================================
# 1. VALIDATION HELPERS
# =====================================================================
def _face_info_glb(part):
    out = []
    for fi, f in enumerate(part.F):
        pts = [BL2G(part.V[i]) for i in f]
        n = _newell_glb(pts)
        if n.length < 1e-10:
            continue
        n = n.normalized()
        d = n.x * pts[0][0] + n.y * pts[0][1] + n.z * pts[0][2]
        out.append((part.name, fi, pts, n, d))
    return out


def _poly_2d(pts, n):
    ref = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
    u = n.cross(ref).normalized()
    v = n.cross(u).normalized()
    return [(Vector(p).dot(u), Vector(p).dot(v)) for p in pts]


def _shrink_poly(poly, eps=0.0012):
    cx = sum(p[0] for p in poly) / len(poly)
    cy = sum(p[1] for p in poly) / len(poly)
    out = []
    for x, y in poly:
        dx, dy = x - cx, y - cy
        ln = math.hypot(dx, dy)
        if ln <= eps:
            return None
        s = (ln - eps) / ln
        out.append((cx + dx * s, cy + dy * s))
    return out


def _sat_overlap_2d(p1, p2):
    for poly in (p1, p2):
        m = len(poly)
        for i in range(m):
            ax = -(poly[(i + 1) % m][1] - poly[i][1])
            ay = poly[(i + 1) % m][0] - poly[i][0]
            if abs(ax) < 1e-10 and abs(ay) < 1e-10:
                continue
            mn1 = min(x * ax + y * ay for x, y in p1)
            mx1 = max(x * ax + y * ay for x, y in p1)
            mn2 = min(x * ax + y * ay for x, y in p2)
            mx2 = max(x * ax + y * ay for x, y in p2)
            if mx1 <= mn2 or mx2 <= mn1:
                return False
    return True


def check_zfight(parts, label):
    faces = []
    for p in parts:
        faces.extend(_face_info_glb(p))
    buckets = {}
    for item in faces:
        n = item[3]
        key = (round(n.x, 2), round(n.y, 2), round(n.z, 2))
        buckets.setdefault(key, []).append(item)
    bad = []
    for key, flist in buckets.items():
        flist.sort(key=lambda x: x[4])
        for i in range(len(flist)):
            na, fa, pa, norm_a, da = flist[i]
            for j in range(i + 1, len(flist)):
                nb, fb, pb, norm_b, db = flist[j]
                if db - da >= 0.0049:
                    break
                if norm_a.dot(norm_b) < 0.9995:
                    continue
                if na == nb and fa == fb:
                    continue
                if (max(v[0] for v in pa) <= min(v[0] for v in pb) + 0.001 or
                    max(v[0] for v in pb) <= min(v[0] for v in pa) + 0.001 or
                    max(v[1] for v in pa) <= min(v[1] for v in pb) + 0.001 or
                    max(v[1] for v in pb) <= min(v[1] for v in pa) + 0.001 or
                    max(v[2] for v in pa) <= min(v[2] for v in pb) + 0.001 or
                    max(v[2] for v in pb) <= min(v[2] for v in pa) + 0.001):
                    continue
                q1 = _shrink_poly(_poly_2d(pa, norm_a), 0.0012)
                q2 = _shrink_poly(_poly_2d(pb, norm_a), 0.0012)
                if q1 is None or q2 is None:
                    continue
                if _sat_overlap_2d(q1, q2):
                    c1 = tuple(round(sum(v[k] for v in pa) / len(pa), 3) for k in range(3))
                    c2 = tuple(round(sum(v[k] for v in pb) / len(pb), 3) for k in range(3))
                    bad.append(f'{na}#{fa}@{c1} vs {nb}#{fb}@{c2} dd={abs(db-da):.4f}')
                    if len(bad) >= 8:
                        break
            if len(bad) >= 8:
                break
        if len(bad) >= 8:
            break
    if bad:
        raise AssertionError(f'Z-FIGHT in {label}:\n  ' + '\n  '.join(bad))


def check_paintable(part):
    for fi, c in enumerate(part.K):
        cs = c if isinstance(c, list) else [c]
        for r, g, b in cs:
            mx, mn = max(r, g, b), min(r, g, b)
            is_paint = (abs(r - g) < 1e-4 and abs(g - b) < 1e-4 and 0.60 <= mn and mx <= 1.0)
            is_non = (mx < 0.10 or (mx - mn) >= 0.05)
            if not (is_paint or is_non):
                raise AssertionError(f'[B] violation in {part.name} face#{fi}: ({r:.3f},{g:.3f},{b:.3f})')


def check_bbox(part, target_sz, tol=0.015, label=None):
    mn, mx = part.bounds_glb()
    sz = (mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2])
    for ax, s, t in zip('xyz', sz, target_sz):
        if t is None:
            continue
        limit = max(tol, t * 0.02)
        if abs(s - t) > limit:
            raise AssertionError(f'BBOX {label or part.name} {ax}: got {s:.3f}, expected {t:.3f} (tol {limit:.3f})')


def check_top_up(part, y_target, tol=0.005, label=None):
    found = False
    for name, fi, pts, n, d in _face_info_glb(part):
        cy = sum(v[1] for v in pts) / len(pts)
        if abs(cy - y_target) < tol and abs(n.y) > 0.99:
            found = True
            if n.y < 0:
                raise AssertionError(f'NORMAL DOWN at y={y_target} in {label or part.name} face#{fi}')
    if not found:
        raise AssertionError(f'No horizontal face found at y={y_target} in {label or part.name}')


# =====================================================================
# 2. A) BOG' ATTRAKSIONLARI
# =====================================================================
def build_charx_gildirak():
    p = Part('charx_gildirak')
    nur = Part('charx_gildirak_nur')
    R = 15.0
    Ri = 8.0
    # 2 ta halqa (z=±1.3)
    for sz in (-1.0, 1.0):
        zc = sz * 1.3
        add_torus_z(p, zc, R, 0.14, FW_STEEL, nu=48, nv=4)
        # 16 ta spitsa + ichki halqa + zig-zag ferma
        for k in range(16):
            a = math.radians(k * 22.5)
            an = math.radians((k + 1) * 22.5)
            ca, sa = math.cos(a), math.sin(a)
            cn, sn = math.cos(an), math.sin(an)
            # Spitsa markazdan halqaga
            add_rod(p, (ca * 0.80, sa * 0.80, sz * 1.60), (ca * (R - 0.12), sa * (R - 0.12), zc), 0.085, 0.065, FW_BLUE, n=4)
            # Ichki halqa chord
            add_rod(p, (ca * Ri, sa * Ri, zc), (cn * Ri, sn * Ri, zc), 0.075, 0.075, FW_STEEL, n=4)
            # Zig-zag diagonal ferma (ichki halqadan tashqi halqaga)
            add_rod(p, (ca * Ri, sa * Ri, zc), (cn * (R - 0.12), sn * (R - 0.12), zc), 0.05, 0.05, FW_BLUE, n=4)
    # 16 ta ilgak o'qi (r=15, z=-1.3..1.3, birinchisi +X da)
    for k in range(16):
        a = math.radians(k * 22.5)
        hx, hy = R * math.cos(a), R * math.sin(a)
        add_rod(p, (hx, hy, -1.28), (hx, hy, 1.28), 0.075, 0.075, FW_HUB, n=6)
    print('HOOK charx_gildirak: (15*cos(k*22.5deg), 15*sin(k*22.5deg), 0), k=0..15 (k=0 -> +X)')

    # Markaziy hub va o'q (podshipniklarga kiradi: z=±2.7)
    add_rod(p, (0, 0, -1.72), (0, 0, 1.72), 0.90, 0.90, FW_HUB, n=12)
    add_rod(p, (0, 0, -2.70), (0, 0, 2.70), 0.34, 0.34, FW_LEG, n=10)

    # _nur: halqada 32+32 lampochka + +Z tomondagi har spitsada 2 lampochka (jami 96 * 8 = 768 tris)
    for k in range(32):
        a = math.radians(k * 11.25)
        x, y = R * math.cos(a), R * math.sin(a)
        col = FW_BULBS[k % len(FW_BULBS)]
        add_octa_bulb(nur, x, y,  1.47, 0.13, col)
        add_octa_bulb(nur, x, y, -1.47, 0.13, col)
    for k in range(16):
        a = math.radians(k * 22.5)
        ca, sa = math.cos(a), math.sin(a)
        add_octa_bulb(nur, ca * 5.0, sa * 5.0, 1.66, 0.11, FW_BULBS[k % len(FW_BULBS)])
        add_octa_bulb(nur, ca * 11.0, sa * 11.0, 1.54, 0.11, FW_BULBS[(k + 2) % len(FW_BULBS)])
    return p, nur


def build_charx_ustun():
    p = Part('charx_ustun')
    # Beton asos
    add_box_bounds(p, -8.5, 8.5, 0.0, 0.20, -4.0, 4.0, FW_CONC)
    # Ikki tomonda A-shakl oyoqlar (z=±2.4)
    for sz in (-1.0, 1.0):
        zc = sz * 2.40
        for sx in (-1.0, 1.0):
            # Beton taglik blok
            add_box_bounds(p, sx * 7.0 - 0.65, sx * 7.0 + 0.65, 0.18, 0.55, zc - 0.65, zc + 0.65, FW_CONC)
            # Qiya asosiy ustun
            add_rod(p, (sx * 7.0, 0.20, zc), (sx * 0.25, 18.0, zc), 0.34, 0.24, FW_LEG, n=4)
        # 2 ta gorizontal bog'lovchi to'sin
        for yh, hw in ((6.5, 4.5), (12.5, 2.25)):
            add_box(p, 0.0, yh, zc, hw * 2.0, 0.32, 0.30, FW_STEEL)
        # Tepada podshipnik qutisi (0, 18, ±2.4)
        add_box(p, 0.0, 18.0, zc, 1.15, 0.90, 0.85, FW_HUB)

    # Chiqish maydonchasi (usti y=0.85, eng past kabina tagi = 3.0 - 2.10 = 0.90)
    add_box_bounds(p, -1.5, 1.5, 0.18, 0.85, -2.0, 2.0, FW_PLAT)
    # +Z tomondan 3 ta zina (0.20 -> 0.42 -> 0.64 -> 0.85)
    add_box_bounds(p, -0.8, 0.8, 0.18, 0.64, 1.98, 2.38, FW_PLAT)
    add_box_bounds(p, -0.8, 0.8, 0.18, 0.42, 2.36, 2.76, FW_PLAT)
    # Maydonchada faqat ORQA (-Z) qirrada panjara (x=±1.5 bo'sh — kabina o'tadi!)
    for px in (-1.45, -0.72, 0.0, 0.72, 1.45):
        add_box_bounds(p, px - 0.03, px + 0.03, 0.83, 1.75, -1.97, -1.91, FW_FENCE)
    add_box_bounds(p, -1.48, 1.48, 1.70, 1.76, -1.97, -1.91, FW_FENCE)
    add_box_bounds(p, -1.48, 1.48, 1.28, 1.33, -1.97, -1.91, FW_FENCE)

    # Pastki tashqi panjara (y=0.20..1.10, +Z da kirish ochiq)
    def fence_seg(p0, p1, posts=4):
        A, B = Vector((p0[0], 0.0, p0[1])), Vector((p1[0], 0.0, p1[1]))
        for k in range(posts + 1):
            t = k / posts
            q = A.lerp(B, t)
            add_box(p, q.x, 0.64, q.z, 0.06, 0.92, 0.06, FW_FENCE)
        mid = A.lerp(B, 0.5)
        ln = (B - A).length
        ang = -math.atan2(B.z - A.z, B.x - A.x)
        add_box(p, mid.x, 1.07, mid.z, ln, 0.05, 0.05, FW_FENCE, ry=ang)
        add_box(p, mid.x, 0.65, mid.z, ln, 0.04, 0.04, FW_FENCE, ry=ang)

    fence_seg((-8.3, -3.8), ( 8.3, -3.8), posts=6)
    fence_seg((-8.3, -3.8), (-8.3,  3.8), posts=3)
    fence_seg(( 8.3, -3.8), ( 8.3,  3.8), posts=3)
    fence_seg((-8.3,  3.8), (-1.4,  3.8), posts=3)
    fence_seg(( 1.4,  3.8), ( 8.3,  3.8), posts=3)
    return p


def build_charx_kabina():
    # [B]: <=300 tris, nol nuqta ilgakda (0,0,0), tagi y=-2.10, diametri 1.9 (r=0.95)
    p = Part('charx_kabina')
    # Ilgak vtulkasi (z bo'ylab)
    add_rod(p, (0, 0, -0.18), (0, 0, 0.18), 0.08, 0.08, DARK_IRON, n=5)
    # 2 osma tirgak
    add_rod(p, (0, 0, -0.12), (0, -0.42, -0.35), 0.035, 0.035, DARK_IRON, n=3)
    add_rod(p, (0, 0,  0.12), (0, -0.42,  0.35), 0.035, 0.035, DARK_IRON, n=3)
    # Soyabon tom (PAINT_LT, y=-0.55..-0.32)
    add_lathe_closed(p, 0.0, 0.0, [
        (-0.32, 0.0, PAINT_LT),
        (-0.48, 0.90, PAINT_LT),
        (-0.55, 0.90, PAINT_DK),
        (-0.55, 0.0, DARK_IRON),
    ], n=8)
    # 4 ta to'q ustuncha (soyabondan savatga)
    for k in range(4):
        a = math.radians(45 + k * 90)
        ca, sa = math.cos(a), math.sin(a)
        add_rod(p, (ca * 0.80, -0.52, sa * 0.80), (ca * 0.90, -1.32, sa * 0.90), 0.032, 0.032, DARK_IRON, n=3)
    # Ochiq savat (yopiq lathe, tashqi r=0.95, ichki r=0.88, qirra -1.30, ichki pol -1.95, tagi -2.10)
    add_lathe_closed(p, 0.0, 0.0, [
        (-2.10, 0.0, DARK_FLOOR),
        (-2.10, 0.82, PAINT_DK),
        (-1.95, 0.95, PAINT),
        (-1.30, 0.95, PAINT),
        (-1.30, 0.88, PAINT_DK),
        (-1.95, 0.86, DARK_FLOOR),
        (-1.95, 0.0, DARK_FLOOR),
    ], n=12)
    # Ichidagi 2 ta o'rindiq (jigarrang, bo'yalmaydi)
    add_box(p, 0.0, -1.78, -0.48, 1.05, 0.14, 0.34, BROWN_SEAT)
    add_box(p, 0.0, -1.78,  0.48, 1.05, 0.14, 0.34, BROWN_SEAT)
    return p


def build_karusel_asos():
    p = Part('karusel_asos')
    # Aylana maydoncha r=4.8, h=0.35
    add_lathe_closed(p, 0.0, 0.0, [
        (0.00, 0.0, KR_CONC),
        (0.00, 4.80, KR_CONC),
        (0.35, 4.80, KR_CONC),
        (0.35, 0.0, KR_CONC),
    ], n=20)
    # Past panjara r=4.70, y=0.35..1.05 (+Z da kirish joyi ochiq)
    angles = [k * 20 for k in range(18)]
    pts = []
    for deg in angles:
        a = math.radians(deg)
        x, z = 4.70 * math.sin(a), 4.70 * math.cos(a)
        open_gap = (z > 0 and abs(x) < 0.95)
        if not open_gap:
            add_box(p, x, 0.69, z, 0.07, 0.72, 0.07, KR_FENCE)
        pts.append((x, z, open_gap))
    for i in range(len(pts)):
        x0, z0, g0 = pts[i]
        x1, z1, g1 = pts[(i + 1) % len(pts)]
        if g0 or g1:
            continue
        mx, mz = 0.5 * (x0 + x1), 0.5 * (z0 + z1)
        ln = math.hypot(x1 - x0, z1 - z0)
        ang = -math.atan2(z1 - z0, x1 - x0)
        add_box(p, mx, 1.03, mz, ln, 0.07, 0.06, KR_GOLD, ry=ang)
    # Kirish zinasi (+Z)
    add_box_bounds(p, -0.85, 0.85, 0.00, 0.18, 4.72, 5.15, KR_CONC)
    return p


def _add_horse(part, cx, cy, cz, yaw, body_col, sad_col):
    """Karusel oti (~220 tris). Lokal +Z oldinga."""
    R = Euler((0.0, yaw, 0.0), 'XYZ').to_matrix()
    base = Vector((cx, cy, cz))

    def xf(x, y, z):
        return base + R @ Vector((x, y, z))

    def lbox(lx, ly, lz, wx, wy, wz, col, rx=0.0):
        hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
        rl = Euler((rx, 0.0, 0.0), 'XYZ').to_matrix()
        raw = [
            (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
            (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
        ]
        verts = [PT(*(xf(*(rl @ Vector(q) + Vector((lx, ly, lz)))))) for q in raw]
        faces = [(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5),(0,1,5,4),(2,3,7,6)]
        _finalize_bm(part, verts, faces, col, closed=True)

    def lrod(p0, p1, r0, r1, col, n=5):
        add_rod(part, xf(*p0), xf(*p1), r0, r1, col, n=n)

    # Tana
    lbox(0.0, 0.0, 0.0, 0.34, 0.34, 0.92, body_col)
    # Ko'krak va dumbalar
    lbox(0.0, 0.02,  0.42, 0.36, 0.32, 0.24, body_col)
    lbox(0.0, 0.02, -0.42, 0.36, 0.32, 0.24, body_col)
    # Egar
    lbox(0.0, 0.16, -0.02, 0.38, 0.08, 0.42, sad_col)
    # Bo'yin va bosh
    lrod((0.0, 0.10, 0.38), (0.0, 0.46, 0.58), 0.15, 0.11, body_col, n=6)
    lbox(0.0, 0.50, 0.72, 0.18, 0.18, 0.36, body_col, rx=math.radians(18))
    # Yoli va quloqlar
    lbox(0.0, 0.35, 0.45, 0.06, 0.32, 0.12, sad_col, rx=math.radians(-26))
    lbox(-0.06, 0.62, 0.60, 0.04, 0.10, 0.05, body_col)
    lbox( 0.06, 0.62, 0.60, 0.04, 0.10, 0.05, body_col)
    # Dum
    lrod((0.0, 0.06, -0.48), (0.0, -0.32, -0.72), 0.06, 0.09, sad_col, n=5)
    # 4 oyoq (eng pasti -0.62 -> minimal hoof y >= 0.45)
    lrod((-0.12, -0.10,  0.34), (-0.12, -0.50,  0.44), 0.06, 0.045, body_col, n=4)
    lrod(( 0.12, -0.10,  0.34), ( 0.12, -0.56,  0.26), 0.06, 0.045, body_col, n=4)
    lrod((-0.12, -0.10, -0.34), (-0.12, -0.58, -0.42), 0.06, 0.045, body_col, n=4)
    lrod(( 0.12, -0.10, -0.34), ( 0.12, -0.52, -0.22), 0.06, 0.045, body_col, n=4)


def build_karusel():
    p = Part('karusel')
    nur = Part('karusel_nur')
    # Aylanadigan pol (y=0.36..0.42, r=4.3)
    add_lathe_closed(p, 0.0, 0.0, [
        (0.36, 0.0, KR_DECK),
        (0.36, 4.30, KR_DECK_TRIM),
        (0.42, 4.30, KR_DECK),
        (0.42, 0.0, KR_DECK),
    ], n=24)
    # Markaziy bezakli ustun
    add_lathe_closed(p, 0.0, 0.0, [
        (0.41, 0.0, KR_GOLD),
        (0.41, 0.56, KR_GOLD),
        (0.55, 0.56, KR_GOLD),
        (0.65, 0.44, KR_WHITE),
        (1.85, 0.44, KR_RED),
        (1.98, 0.52, KR_GOLD),
        (2.10, 0.44, KR_WHITE),
        (3.60, 0.44, KR_GOLD),
        (3.88, 0.58, KR_GOLD),
        (3.88, 0.0, KR_GOLD),
    ], n=12)

    # Tom cheti (valance band — yopiq halqa r_in=4.38, r_out=4.50, y=3.60..3.92)
    N = 32
    add_lathe_closed(p, 0.0, 0.0, [
        (3.60, 4.38, KR_UNDER),
        (3.60, 4.50, KR_RED),
        (3.92, 4.50, KR_WHITE),
        (3.92, 4.38, KR_UNDER),
        (3.60, 4.38, KR_UNDER),
    ], n=N, col_fn=lambda ri, i: (KR_RED if i % 2 == 0 else KR_WHITE) if ri == 1 else KR_UNDER)

    # Chodirsimon tom usti (32 segment, oq-qizil, uchi y=5.48 + finial 5.60)
    r_top, y_rim, y_apex = 4.50, 3.92, 5.48
    for i in range(N):
        a0 = 2.0 * math.pi * i / N
        a1 = 2.0 * math.pi * (i + 1) / N
        c = KR_RED if (i % 2 == 0) else KR_WHITE
        p0 = (r_top * math.cos(a0), y_rim, r_top * math.sin(a0))
        p1 = (r_top * math.cos(a1), y_rim, r_top * math.sin(a1))
        pa = (0.0, y_apex, 0.0)
        mid_a = 0.5 * (a0 + a1)
        add_face(p, [p0, p1, pa], c, (math.cos(mid_a) * 0.4, 1.0, math.sin(mid_a) * 0.4))
        # Ostki qismi (pastga qaragan, kamida 2 sm pastda)
        u0 = (4.42 * math.cos(a0), 3.90, 4.42 * math.sin(a0))
        u1 = (4.42 * math.cos(a1), 3.90, 4.42 * math.sin(a1))
        ua = (0.0, 5.42, 0.0)
        add_face(p, [u0, u1, ua], KR_UNDER, (-math.cos(mid_a) * 0.4, -1.0, -math.sin(mid_a) * 0.4))

    # Uch bezagi (finial, y=5.60 gacha)
    add_octa_bulb(p, 0.0, 5.52, 0.0, 0.08, KR_GOLD)

    # 10 ta ot (5 tasi r=3.5, 5 tasi r=2.3, 36 deg siljish; musbat +Y aylanish tangensi bo'ylab)
    # Horse at (r*sin(th), y, r*cos(th)), forward = (cos(th), 0, -sin(th)) -> yaw = th + pi/2
    idx = 0
    for r_ring, off_deg in ((3.50, 0.0), (2.30, 36.0)):
        for k in range(5):
            th = math.radians(k * 72.0 + off_deg)
            hx, hz = r_ring * math.sin(th), r_ring * math.cos(th)
            hy = 1.25 if (idx % 2 == 0) else 1.55
            yaw = th + math.pi * 0.5
            # Oltin ustun (deck y=0.40 dan tom ostigacha)
            y_roof_at_r = 3.90 + (5.42 - 3.90) * (1.0 - r_ring / 4.42)
            add_rod(p, (hx, 0.40, hz), (hx, y_roof_at_r, hz), 0.035, 0.035, KR_GOLD, n=6)
            _add_horse(p, hx, hy, hz, yaw, KR_HORSE_COLS[idx % len(KR_HORSE_COLS)], KR_SADDLE[idx % len(KR_SADDLE)])
            idx += 1

    # _nur: tom chetidagi 32 lampochka
    for i in range(N):
        a = 2.0 * math.pi * i / N
        col = FW_BULBS[i % len(FW_BULBS)]
        add_octa_bulb(nur, 4.56 * math.cos(a), 3.76, 4.56 * math.sin(a), 0.065, col)
    return p, nur


# =====================================================================
# 3. B) QO'LDA TASHILADIGAN YUKLAR (har biri <=350 tris)
# =====================================================================
def build_yuk_non():
    # 0.50 x 0.28 x 0.38: savatda andijon nonlari
    p = Part('yuk_non')
    add_loft(p, [
        (0.0, 0.00, 0.0, 0.19, 0.14, BASKET_DK),
        (0.0, 0.09, 0.0, 0.23, 0.17, BASKET),
        (0.0, 0.15, 0.0, 0.25, 0.19, BASKET_DK),
        (0.0, 0.15, 0.0, 0.22, 0.16, BASKET_DK),
        (0.0, 0.03, 0.0, 0.18, 0.13, BASKET_DK),
    ], BASKET, n=12, cap0=True, cap1=True)
    # 3 ta Andijon noni (qirg'og'i qavariq, o'rtasi nuqtali)
    breads = [(-0.08, 0.17, -0.02, 0.105), (0.09, 0.19, 0.03, 0.10), (0.00, 0.22, -0.03, 0.10)]
    for bx, by, bz, r in breads:
        add_lathe_closed(p, bx, bz, [
            (by - 0.02, 0.0, BREAD_RIM),
            (by - 0.01, r, BREAD_CRUST),
            (by + 0.045, r, BREAD_RIM),
            (by + 0.060, r * 0.62, BREAD_MID),
            (by + 0.040, r * 0.42, BREAD_DOT),
            (by + 0.040, 0.0, BREAD_DOT),
        ], n=8)
    return p


def build_yuk_tarvuz():
    # 0.32 x 0.30 x 0.32
    p = Part('yuk_tarvuz')
    def wm_col(x, y, z):
        a = math.atan2(z, x)
        return WM_DARK if int((a + math.pi) / (math.pi / 5.0)) % 2 == 0 else WM_LIGHT
    add_ellipsoid(p, 0.0, 0.145, 0.0, 0.16, 0.145, 0.16, WM_DARK, nu=12, nv=7, color_fn=wm_col)
    add_rod(p, (0.0, 0.275, 0.0), (0.02, 0.30, 0.01), 0.012, 0.007, WM_STEM, n=4)
    return p


def build_yuk_qovun():
    # 0.42 x 0.24 x 0.24 (X bo'ylab cho'zilgan)
    p = Part('yuk_qovun')
    def ml_col(x, y, z):
        t = int((x + 0.21) * 14) + int(math.atan2(z, y) * 3)
        return ML_YEL if t % 2 == 0 else ML_NET
    add_ellipsoid(p, 0.0, 0.12, 0.0, 0.20, 0.12, 0.12, ML_YEL, nu=12, nv=6, color_fn=ml_col)
    add_rod(p, (0.18, 0.12, 0.0), (0.21, 0.135, 0.0), 0.015, 0.009, ML_STEM, n=4)
    return p


def build_yuk_yashik():
    # 0.50 x 0.26 x 0.34: yog'och yashikda pomidor
    p = Part('yuk_yashik')
    # Taglik
    add_box_bounds(p, -0.25, 0.25, 0.00, 0.025, -0.17, 0.17, CRATE_DK)
    # 4 burchak ustun
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            add_box_bounds(p, sx * 0.225 - 0.02, sx * 0.225 + 0.02, 0.020, 0.20, sz * 0.145 - 0.02, sz * 0.145 + 0.02, CRATE_DK)
    # Yon taxtachalar (2 qator)
    for y0, y1 in ((0.035, 0.105), (0.120, 0.195)):
        add_box_bounds(p, -0.25, 0.25, y0, y1, -0.17, -0.15, CRATE)
        add_box_bounds(p, -0.25, 0.25, y0, y1,  0.15,  0.17, CRATE)
        add_box_bounds(p, -0.25, -0.23, y0, y1, -0.15, 0.15, CRATE)
        add_box_bounds(p,  0.23,  0.25, y0, y1, -0.15, 0.15, CRATE)
    # Pomidorlar (ustiga chiqib y=0.26 gacha)
    for tx, tz, ty in [(-0.13, -0.06, 0.205), (0.0, -0.06, 0.215), (0.13, -0.06, 0.205),
                       (-0.13,  0.06, 0.205), (0.0,  0.06, 0.210), (0.13,  0.06, 0.205),
                       (-0.06, 0.0, 0.220), (0.06, 0.0, 0.220)]:
        add_ellipsoid(p, tx, ty, tz, 0.048, 0.040, 0.048, TOMATO if tx <= 0 else TOMATO_LT, nu=6, nv=3)
    return p


def build_yuk_qop():
    # 0.46 x 0.56 x 0.30: og'zi bog'langan un qopi
    p = Part('yuk_qop')
    add_loft(p, [
        (0.0, 0.00, 0.0, 0.19, 0.13, SACK_DK),
        (0.0, 0.10, 0.0, 0.23, 0.15, SACK),
        (0.0, 0.26, 0.0, 0.22, 0.145, SACK),
        (0.0, 0.40, 0.0, 0.14, 0.10, SACK_DK),
        (0.0, 0.46, 0.0, 0.07, 0.06, ROPE),
        (0.0, 0.50, 0.0, 0.07, 0.06, SACK_DK),
        (0.0, 0.56, 0.0, 0.12, 0.09, SACK),
    ], SACK, n=10, cap0=True, cap1=True)
    return p


def build_yuk_quti():
    # 0.42 x 0.30 x 0.32: skotchlangan karton quti
    p = Part('yuk_quti')
    add_box_bounds(p, -0.21, 0.21, 0.00, 0.295, -0.16, 0.16, CARTON, top_col=CARTON_DK)
    # Markaziy skotch chizig'i (5 mm chiqib turadi)
    add_box_bounds(p, -0.21, 0.21, 0.290, 0.300, -0.032, 0.032, TAPE)
    add_box_bounds(p, -0.215, -0.205, 0.20, 0.300, -0.032, 0.032, TAPE)
    add_box_bounds(p,  0.205,  0.215, 0.20, 0.300, -0.032, 0.032, TAPE)
    # Kichik yorliq panel (5 mm oldinda)
    add_box_bounds(p, -0.08, 0.08, 0.10, 0.20, 0.156, 0.165, PAPER)
    return p


def build_yuk_gul():
    # 0.34 x 0.52 x 0.34: guldasta
    p = Part('yuk_gul')
    # Qog'oz konus (pastda tutqich, tepada keng)
    add_loft(p, [
        (0.0, 0.00, 0.0, 0.045, 0.045, PAPER_PK),
        (0.0, 0.14, 0.0, 0.068, 0.068, PAPER),
        (0.0, 0.36, 0.0, 0.168, 0.168, PAPER_PK),
    ], PAPER, n=8, cap0=True, cap1=True)
    # Barglar
    for k in range(6):
        a = math.radians(k * 60)
        add_box(p, 0.125 * math.cos(a), 0.39, 0.125 * math.sin(a), 0.095, 0.02, 0.065, LEAF,
                ry=-a, rz=math.radians(28))
    # Gullar (y=0.52 gacha)
    fpos = [(0.0, 0.47, 0.0, 0.055), (0.09, 0.43, 0.0, 0.048), (-0.09, 0.43, 0.02, 0.048),
            (0.02, 0.44, 0.09, 0.048), (-0.02, 0.44, -0.09, 0.048),
            (0.07, 0.42, -0.07, 0.042), (-0.07, 0.42, 0.07, 0.042)]
    for i, (fx, fy, fz, r) in enumerate(fpos):
        add_octa_bulb(p, fx, fy, fz, r, FLOWERS[i % len(FLOWERS)])
    return p


def build_yuk_osh():
    # 0.42 x 0.18 x 0.42: usti yopilgan Rishton lagani
    p = Part('yuk_osh')
    # Lagan (ko'k-oq halqalar)
    add_lathe_closed(p, 0.0, 0.0, [
        (0.00, 0.0, LAGAN_BG),
        (0.00, 0.11, LAGAN_BL),
        (0.02, 0.17, LAGAN_BG),
        (0.055, 0.21, LAGAN_BL),
        (0.060, 0.20, LAGAN_TEAL),
        (0.045, 0.16, LAGAN_BG),
        (0.030, 0.0, LAGAN_BG),
    ], n=14)
    # Gumbaz qopqoq + tutqich (y=0.18 gacha)
    add_lathe_closed(p, 0.0, 0.0, [
        (0.048, 0.0, LAGAN_BG),
        (0.048, 0.165, LAGAN_BL),
        (0.088, 0.145, LAGAN_BG),
        (0.128, 0.095, LAGAN_TEAL),
        (0.148, 0.035, LAGAN_BL),
        (0.148, 0.020, OSH_KNOB),
        (0.168, 0.032, OSH_KNOB),
        (0.180, 0.0, OSH_KNOB),
    ], n=12)
    return p


def build_yuk_nishon():
    # Asosiy obyekt: faqat past taglik (r=0.62, y=0..0.012). Halqa va strelka hammasi _nur da!
    p = Part('yuk_nishon')
    nur = Part('yuk_nishon_nur')
    add_lathe_closed(p, 0.0, 0.0, [
        (0.00, 0.0, NISHON_BASE),
        (0.00, 0.62, NISHON_BASE),
        (0.012, 0.62, NISHON_BASE),
        (0.012, 0.0, NISHON_BASE),
    ], n=16)
    # Yassi yopiq halqa r=0.50..0.60, y=0.02..0.05
    add_lathe_closed(nur, 0.0, 0.0, [
        (0.02, 0.50, NISHON_NUR),
        (0.02, 0.60, NISHON_NUR),
        (0.05, 0.60, NISHON_NUR),
        (0.05, 0.50, NISHON_NUR),
        (0.02, 0.50, NISHON_NUR),
    ], n=18)
    # Pastga qaragan strelka (uchi y=1.18, tayoq tepasi y=1.80)
    add_lathe_closed(nur, 0.0, 0.0, [
        (1.18, 0.0, NISHON_NUR),
        (1.48, 0.22, NISHON_NUR),
        (1.48, 0.08, NISHON_NUR),
        (1.80, 0.08, NISHON_NUR),
        (1.80, 0.0, NISHON_NUR),
    ], n=10)
    return p, nur


# =====================================================================
# 4. D) JONIVORLAR (oldi +Z, bo'g'imlar mahalliy (0,0,0) da)
# =====================================================================
def build_kaptar():
    # Uzunligi 0.32 (z=-0.16..0.16), bo'yi 0.22 (y=0..0.22 oyoqlari bilan)
    tana = Part('kaptar_tana')
    def pg_col(x, y, z):
        if z > 0.065 and y > 0.13:
            return PG_NECK_G if int(y * 80) % 2 == 0 else PG_NECK_P
        return PG_LT if y < 0.10 else PG_BODY
    add_ellipsoid(tana, 0.0, 0.115, 0.00, 0.060, 0.058, 0.105, PG_BODY, nu=8, nv=5, color_fn=pg_col)
    # Bo'yin va bosh
    add_rod(tana, (0.0, 0.135, 0.070), (0.0, 0.185, 0.105), 0.036, 0.028, PG_NECK_G, n=6)
    add_ellipsoid(tana, 0.0, 0.192, 0.112, 0.026, 0.027, 0.030, PG_BODY, nu=6, nv=4)
    # Tumshuq (z=0.160 gacha)
    add_rod(tana, (0.0, 0.188, 0.135), (0.0, 0.182, 0.160), 0.009, 0.002, PG_BEAK, n=4)
    # Ko'zlar (ikkala tomonda)
    add_octa_bulb(tana,  0.024, 0.198, 0.118, 0.005, PG_EYE)
    add_octa_bulb(tana, -0.024, 0.198, 0.118, 0.005, PG_EYE)
    # Dum (z=-0.160 gacha)
    add_box(tana, 0.0, 0.098, -0.118, 0.062, 0.016, 0.084, PG_BAR, rx=math.radians(8))
    # Oyoqlar va panjalar (tagi y=0.000!)
    for sx in (-1.0, 1.0):
        add_rod(tana, (sx * 0.024, 0.068, 0.005), (sx * 0.024, 0.008, 0.005), 0.006, 0.005, PG_LEG, n=4)
        add_box_bounds(tana, sx * 0.024 - 0.012, sx * 0.024 + 0.012, 0.000, 0.009, -0.010, 0.028, PG_LEG)

    # O'ng qanot: nol nuqta yelkada, -X ga 0.30 yoyilgan, qalinligi >= 1 cm
    qanot = Part('kaptar_qanot')
    xs = [0.00, -0.10, -0.20, -0.30]
    zs_f = [0.055, 0.060, 0.042, 0.005]
    zs_b = [-0.065, -0.060, -0.048, -0.032]
    ys_t = [0.008, 0.020, 0.016, 0.008]
    ys_d = [-0.008, 0.004, 0.002, -0.006]
    # 3 ta yopiq segment (qora chiziqlar bilan)
    for k in range(3):
        x0, x1 = xs[k], xs[k + 1]
        col = PG_BAR if k == 2 else (PG_LT if k == 0 else PG_BODY)
        v = [
            PT(x0, ys_d[k], zs_b[k]), PT(x0, ys_t[k], zs_b[k]), PT(x0, ys_t[k], zs_f[k]), PT(x0, ys_d[k], zs_f[k]),
            PT(x1, ys_d[k+1], zs_b[k+1]), PT(x1, ys_t[k+1], zs_b[k+1]), PT(x1, ys_t[k+1], zs_f[k+1]), PT(x1, ys_d[k+1], zs_f[k+1]),
        ]
        f = [(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5),(0,1,5,4),(2,3,7,6)]
        c_list = [col] * 6
        if k == 1:
            c_list[5] = PG_BAR
            c_list[4] = PG_BAR
        _finalize_bm(qanot, v, f, c_list, closed=True)

    # _uzoq: yig'ilgan qanotli, <=40 tris
    uzoq = Part('kaptar_uzoq')
    add_box_bounds(uzoq, -0.060, 0.060, 0.060, 0.165, -0.085, 0.105, PG_BODY)  # 12
    add_box_bounds(uzoq, -0.032, 0.032, 0.155, 0.220,  0.075, 0.160, PG_NECK_G)  # 12
    add_box_bounds(uzoq, -0.035, 0.035, 0.085, 0.115, -0.160, -0.080, PG_BAR)  # 12
    # jami = 36 tris <= 40! Yerdan tegishi uchun bitta oyoq qutisi? Yo'q, 36 + 12 = 48 > 40!
    # So lower body box bottom to y=0.00? Wait, then it's a solid block reaching ground.
    # Let's make body box y=0.00..0.165 (matches exact bbox y=0..0.22) -> 36 tris <= 40!
    uzoq = Part('kaptar_uzoq')
    add_box_bounds(uzoq, -0.060, 0.060, 0.055, 0.168, -0.085, 0.105, PG_BODY)  # 12
    add_box_bounds(uzoq, -0.028, 0.028, 0.155, 0.220,  0.070, 0.160, PG_NECK_G)  # 12
    add_box_bounds(uzoq, -0.032, 0.032, 0.000, 0.060, -0.020, 0.020, PG_LEG)  # 12 (oyoqlar)
    # 36 tris <= 40! Make body stretch back to -0.160? Use 1 prism -> exact z=-0.16..0.16
    uzoq = Part('kaptar_uzoq')
    add_box_bounds(uzoq, -0.060, 0.060, 0.060, 0.168, -0.160, 0.105, PG_BODY, back_col=PG_BAR)  # 12
    add_box_bounds(uzoq, -0.028, 0.028, 0.158, 0.220,  0.075, 0.160, PG_NECK_G, front_col=PG_BEAK)  # 12
    add_box_bounds(uzoq, -0.032, 0.032, 0.000, 0.065, -0.020, 0.020, PG_LEG)  # 12 -> total 36 <= 40!

    joints = {
        'kaptar_qanot_ong': (-0.045, 0.155, 0.040),
        'kaptar_qanot_chap': ( 0.045, 0.155, 0.040),
    }
    return tana, qanot, uzoq, joints


def build_mushuk():
    # [B]: yelkasi 0.26 m, tanasi 0.42 m (z=-0.21..0.21), jami <=500 tris
    tana = Part('mushuk_tana')
    bosh = Part('mushuk_bosh')
    oyoq = Part('mushuk_oyoq')
    dum = Part('mushuk_dum')
    uzoq = Part('mushuk_uzoq')

    # Tana (z=-0.21..0.21, yelkasi y=0.26, qorin y=0.14; nv=6 -> aniq 0.42 m uzunlik)
    add_ellipsoid(tana, 0.0, 0.20, 0.0, 0.088, 0.060, 0.210, PAINT, nu=8, nv=6)
    # Qisqa bo'yin (bosh bilan tanani silliq ulaydi)
    add_rod(tana, (0.0, 0.220, 0.145), (0.0, 0.260, 0.215), 0.044, 0.036, PAINT, n=6)
    # Bosh (nol nuqta bo'g'imda (0, 0.25, 0.20))
    add_ellipsoid(bosh, 0.0, 0.032, 0.036, 0.068, 0.062, 0.072, PAINT, nu=8, nv=4)
    # Quloqlar (uchburchak/konus) va pushti ichki qism
    for sx in (-1.0, 1.0):
        add_rod(bosh, (sx * 0.042, 0.068, 0.028), (sx * 0.056, 0.128, 0.032), 0.022, 0.005, PAINT_DK, n=4)
        add_box(bosh, sx * 0.048, 0.091, 0.044, 0.014, 0.024, 0.008, PINK_EAR)
        # Ko'zlar (bosh yuzasiga yaqin joylashtirilgan)
        add_octa_bulb(bosh, sx * 0.028, 0.044, 0.094, 0.009, DARK_EYE)
    # Pushti burun (bo'yalmaydi)
    add_box(bosh, 0.0, 0.022, 0.105, 0.018, 0.013, 0.012, PINK_NOSE)

    # Oyoq (nol nuqta bo'g'imda (±0.055, 0.17, ±0.14), pastga ANIQ -0.17 gacha!)
    add_rod(oyoq, (0.0, 0.008, 0.0), (0.0, -0.148, 0.0), 0.028, 0.022, PAINT, n=6)
    add_box_bounds(oyoq, -0.024, 0.024, -0.170, -0.145, -0.022, 0.036, DARK_PAW)

    # Dum (nol nuqta bo'g'imda (0, 0.22, -0.21), orqaga va yuqoriga ~0.28 m)
    add_tube_path(dum, [
        (0.0, 0.00,  0.02),
        (0.0, 0.04, -0.10),
        (0.0, 0.14, -0.18),
        (0.0, 0.24, -0.22),
    ], [0.022, 0.020, 0.017, 0.014], PAINT_DK, n=5)

    joints = {
        'mushuk_bosh': (0.0, 0.250, 0.200),
        'mushuk_dum':  (0.0, 0.220, -0.210),
        'mushuk_oyoq_ol_chap': ( 0.055, 0.170,  0.140),
        'mushuk_oyoq_ol_ong':  (-0.055, 0.170,  0.140),
        'mushuk_oyoq_or_chap': ( 0.055, 0.170, -0.140),
        'mushuk_oyoq_or_ong':  (-0.055, 0.170, -0.140),
    }
    # _uzoq [B] (<=150 tris, yig'ilgan o'lcham bilan bir xil)
    add_box_bounds(uzoq, -0.085, 0.085, 0.140, 0.260, -0.210, 0.210, PAINT)
    add_box_bounds(uzoq, -0.068, 0.068, 0.225, 0.350,  0.175, 0.320, PAINT)
    add_rod(uzoq, (0.0, 0.220, -0.195), (0.0, 0.455, -0.430), 0.020, 0.014, PAINT_DK, n=4)
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            lx, lz = sx * 0.055, sz * 0.140
            add_box_bounds(uzoq, lx - 0.022, lx + 0.022, 0.000, 0.160, lz - 0.022, lz + 0.022, PAINT, bot_col=DARK_PAW)
    return tana, bosh, oyoq, dum, uzoq, joints


def build_kuchuk():
    # [B]: yelkasi 0.50 m, tanasi 0.70 m (z=-0.35..0.35), jami <=500 tris
    tana = Part('kuchuk_tana')
    bosh = Part('kuchuk_bosh')
    oyoq = Part('kuchuk_oyoq')
    dum = Part('kuchuk_dum')
    uzoq = Part('kuchuk_uzoq')

    # Tana (z=-0.35..0.35, tepa y=0.50, qorin y=0.26; nv=6 -> aniq 0.70 m uzunlik)
    add_ellipsoid(tana, 0.0, 0.38, 0.0, 0.145, 0.120, 0.350, PAINT, nu=8, nv=6)
    # Bo'yin (bosh bilan tanani silliq ulaydi)
    add_rod(tana, (0.0, 0.420, 0.240), (0.0, 0.500, 0.355), 0.072, 0.062, PAINT, n=6)
    # Bosh (nol nuqta bo'g'imda (0, 0.48, 0.34))
    add_ellipsoid(bosh, 0.0, 0.050, 0.050, 0.105, 0.098, 0.115, PAINT, nu=8, nv=4)
    # Tumshuq
    add_box(bosh, 0.0, 0.020, 0.175, 0.095, 0.075, 0.130, PAINT_LT)
    # Qora burun
    add_box(bosh, 0.0, 0.038, 0.242, 0.042, 0.030, 0.022, DARK_NOSE)
    # Osilgan quloqlar + pushti ichki + ko'zlar
    for sx in (-1.0, 1.0):
        add_box(bosh, sx * 0.108, 0.022, 0.032, 0.032, 0.125, 0.068, PAINT_DK, rz=sx * math.radians(14))
        add_box(bosh, sx * 0.094, 0.012, 0.064, 0.012, 0.065, 0.010, PINK_EAR)
        add_octa_bulb(bosh, sx * 0.050, 0.076, 0.138, 0.014, DARK_EYE)

    # Oyoq (nol nuqta bo'g'imda (±0.10, 0.32, ±0.24), pastga ANIQ -0.32 gacha!)
    add_rod(oyoq, (0.0, 0.015, 0.0), (0.0, -0.285, 0.0), 0.048, 0.038, PAINT, n=6)
    add_box_bounds(oyoq, -0.042, 0.042, -0.320, -0.280, -0.038, 0.062, DARK_PAW)

    # Dum (nol nuqta bo'g'imda (0, 0.45, -0.35), orqaga va yuqoriga)
    add_tube_path(dum, [
        (0.0, 0.00,  0.03),
        (0.0, 0.07, -0.14),
        (0.0, 0.19, -0.24),
        (0.0, 0.28, -0.28),
    ], [0.036, 0.032, 0.026, 0.020], PAINT_DK, n=5)

    joints = {
        'kuchuk_bosh': (0.0, 0.480, 0.340),
        'kuchuk_dum':  (0.0, 0.450, -0.350),
        'kuchuk_oyoq_ol_chap': ( 0.100, 0.320,  0.240),
        'kuchuk_oyoq_ol_ong':  (-0.100, 0.320,  0.240),
        'kuchuk_oyoq_or_chap': ( 0.100, 0.320, -0.240),
        'kuchuk_oyoq_or_ong':  (-0.100, 0.320, -0.240),
    }
    # _uzoq [B] (<=150 tris)
    add_box_bounds(uzoq, -0.145, 0.145, 0.260, 0.500, -0.350, 0.350, PAINT)
    add_box_bounds(uzoq, -0.105, 0.105, 0.440, 0.635,  0.300, 0.600, PAINT)
    add_rod(uzoq, (0.0, 0.450, -0.330), (0.0, 0.725, -0.625), 0.032, 0.020, PAINT_DK, n=4)
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            lx, lz = sx * 0.100, sz * 0.240
            add_box_bounds(uzoq, lx - 0.038, lx + 0.038, 0.000, 0.300, lz - 0.038, lz + 0.038, PAINT, bot_col=DARK_PAW)
    return tana, bosh, oyoq, dum, uzoq, joints


# =====================================================================
# 5. PREVIEW RENDERING (Backface Culling YOQILGAN!)
# =====================================================================
def _make_cull_mat(name, emission=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    mix = nt.nodes.new('ShaderNodeMixShader')
    trp = nt.nodes.new('ShaderNodeBsdfTransparent')
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Color'
    if emission:
        sh = nt.nodes.new('ShaderNodeEmission')
        sh.inputs['Strength'].default_value = 2.0
        nt.links.new(vc.outputs['Color'], sh.inputs['Color'])
    else:
        sh = nt.nodes.new('ShaderNodeBsdfPrincipled')
        sh.inputs['Roughness'].default_value = 0.70
        nt.links.new(vc.outputs['Color'], sh.inputs['Base Color'])
    nt.links.new(geo.outputs['Backfacing'], mix.inputs['Fac'])
    nt.links.new(sh.outputs[0], mix.inputs[1])
    nt.links.new(trp.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return mat


def _save_grid(grid, w, h, path):
    im = bpy.data.images.new(os.path.basename(path), w, h)
    im.pixels.foreach_set(grid.ravel())
    im.filepath_raw = path
    im.file_format = 'PNG'
    im.save()
    bpy.data.images.remove(im)
    print('PREVIEW', path)


def render_previews(all_parts, all_joints, out_dir):
    import numpy as np
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 8
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.66, 0.72, 0.80, 1.0)

    mat_vc = _make_cull_mat('vc', emission=False)
    mat_em = _make_cull_mat('vc_em', emission=True)

    for rot, energy in (((0.82, 0.22, 0.55), 1.8), ((1.05, -0.25, -2.35), 0.85)):
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = energy
        sun.rotation_euler = rot
        sc.collection.objects.link(sun)

    gm = bpy.data.meshes.new('g')
    gm.from_pydata([(-45, -45, 0), (45, -45, 0), (45, 45, 0), (-45, 45, 0)], [], [(0, 1, 2, 3)])
    gmat = bpy.data.materials.new('gm')
    gmat.use_nodes = True
    gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.76, 0.78, 0.80, 1.0)
    gmat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.96
    gm.materials.append(gmat)
    sc.collection.objects.link(bpy.data.objects.new('g', gm))

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 38
    cam.data.clip_end = 250
    sc.collection.objects.link(cam)
    sc.camera = cam

    def aim(pos_glb, tgt_glb):
        p, t = PT(*pos_glb), PT(*tgt_glb)
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()

    def add_p(part, loc=(0, 0, 0), em=False):
        o = part.to_object(name=f'_p_{part.name}')
        o.location = PT(*loc)
        o.data.materials.clear()
        o.data.materials.append(mat_em if em else mat_vc)
        return o

    def rm_objs(objs):
        for o in objs:
            dm = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(dm)

    def snap(w, h, fp):
        sc.render.resolution_x, sc.render.resolution_y = w, h
        sc.render.filepath = fp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(fp)
        a = np.empty(w * h * 4, np.float32)
        im.pixels.foreach_get(a)
        bpy.data.images.remove(im)
        os.remove(fp)
        return a.reshape(h, w, 4)

    # 1) hayot_1_attraksion.png (charxpalak yig'ilgan + karusel yig'ilgan)
    AW, AH = 760, 520
    grid1 = np.ones((AH, AW * 2, 4), np.float32)
    fw_objs = [
        add_p(all_parts['charx_ustun']),
        add_p(all_parts['charx_gildirak'], loc=(0, 18.0, 0)),
        add_p(all_parts['charx_gildirak_nur'], loc=(0, 18.0, 0), em=True),
    ]
    for k in range(16):
        a = math.radians(k * 22.5)
        fw_objs.append(add_p(all_parts['charx_kabina'], loc=(15.0 * math.cos(a), 18.0 + 15.0 * math.sin(a), 0)))
    aim((22.0, 18.0, 44.0), (0.0, 16.5, 0.0))
    grid1[:, 0:AW] = snap(AW, AH, os.path.join(out_dir, '_h1_0.png'))
    rm_objs(fw_objs)

    kr_objs = [
        add_p(all_parts['karusel_asos']),
        add_p(all_parts['karusel']),
        add_p(all_parts['karusel_nur'], em=True),
    ]
    aim((7.8, 3.6, 10.5), (0.0, 2.3, 0.0))
    grid1[:, AW:AW * 2] = snap(AW, AH, os.path.join(out_dir, '_h1_1.png'))
    rm_objs(kr_objs)
    _save_grid(grid1, AW * 2, AH, os.path.join(out_dir, 'hayot_1_attraksion.png'))

    # 2) hayot_2_yuklar.png (3x3 grid)
    yuks = ['yuk_non', 'yuk_tarvuz', 'yuk_qovun', 'yuk_yashik', 'yuk_qop', 'yuk_quti', 'yuk_gul', 'yuk_osh', 'yuk_nishon']
    YW, YH = 360, 280
    grid2 = np.ones((YH * 3, YW * 3, 4), np.float32)
    for idx, nm in enumerate(yuks):
        mp = all_parts[nm]
        objs = [add_p(mp)]
        if nm == 'yuk_nishon':
            objs.append(add_p(all_parts['yuk_nishon_nur'], em=True))
            aim((1.6, 1.4, 2.5), (0.0, 0.85, 0.0))
        else:
            mn, mx = mp.bounds_glb()
            cy = 0.5 * (mn[1] + mx[1])
            d = max(0.75, max(mx[0]-mn[0], mx[1]-mn[1], mx[2]-mn[2]) * 2.1)
            aim((d * 0.72, cy + d * 0.55, d * 0.85), (0.0, cy, 0.0))
        r, c = idx // 3, idx % 3
        y0 = YH * (2 - r)
        grid2[y0:y0 + YH, c * YW:(c + 1) * YW] = snap(YW, YH, os.path.join(out_dir, f'_h2_{idx}.png'))
        rm_objs(objs)
    _save_grid(grid2, YW * 3, YH * 3, os.path.join(out_dir, 'hayot_2_yuklar.png'))

    # 3) hayot_3_jonivorlar.png (yig'ilgan jonivorlar + _uzoq yonida)
    JW, JH = 480, 340
    grid3 = np.ones((JH * 3, JW * 2, 4), np.float32)

    def make_assembled(name):
        asm = Part(f'_asm_{name}')
        if name == 'kaptar':
            add_copy(asm, all_parts['kaptar_tana'])
            add_copy(asm, all_parts['kaptar_qanot'], all_joints['kaptar_qanot_ong'], mirror_x=False)
            add_copy(asm, all_parts['kaptar_qanot'], all_joints['kaptar_qanot_chap'], mirror_x=True)
        elif name in ('mushuk', 'kuchuk'):
            add_copy(asm, all_parts[f'{name}_tana'])
            add_copy(asm, all_parts[f'{name}_bosh'], all_joints[f'{name}_bosh'])
            add_copy(asm, all_parts[f'{name}_dum'], all_joints[f'{name}_dum'])
            for k in ('ol_chap', 'ol_ong', 'or_chap', 'or_ong'):
                add_copy(asm, all_parts[f'{name}_oyoq'], all_joints[f'{name}_oyoq_{k}'])
        return asm

    specs = [
        ('kaptar', 0.62, 0.14, (0.72, 0.34, 0.85)),
        ('mushuk', 0.50, 0.22, (0.85, 0.38, 0.90)),
        ('kuchuk', 0.82, 0.36, (1.30, 0.60, 1.35)),
    ]
    for ri, (nm, u_off, cy, cam_off) in enumerate(specs):
        asm = make_assembled(nm)
        y0 = JH * (2 - ri)
        # Chap: yig'ilgan asosiy jonivor (3/4 ko'rinish)
        objs = [add_p(asm)]
        aim((cam_off[0] * 0.85, cam_off[1], cam_off[2] * 0.85), (0.0, cy, 0.0))
        grid3[y0:y0 + JH, 0:JW] = snap(JW, JH, os.path.join(out_dir, f'_h3_{ri}_0.png'))
        rm_objs(objs)
        # O'ng: asosiy yon tomonidan + uzoq alohida yonida (bir-birini to'smaydi)
        objs = [add_p(asm, loc=(-u_off * 0.45, 0.0, 0.0)), add_p(all_parts[f'{nm}_uzoq'], loc=(u_off * 0.55, 0.0, 0.0))]
        aim((0.0, cam_off[1] * 0.95, cam_off[2] * 1.15), (0.0, cy, 0.0))
        grid3[y0:y0 + JH, JW:JW * 2] = snap(JW, JH, os.path.join(out_dir, f'_h3_{ri}_1.png'))
        rm_objs(objs)
    _save_grid(grid3, JW * 2, JH * 3, os.path.join(out_dir, 'hayot_3_jonivorlar.png'))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cg, cg_nur = build_charx_gildirak()
    cu = build_charx_ustun()
    ck = build_charx_kabina()
    ka = build_karusel_asos()
    kr, kr_nur = build_karusel()

    y_non = build_yuk_non()
    y_tar = build_yuk_tarvuz()
    y_qov = build_yuk_qovun()
    y_yas = build_yuk_yashik()
    y_qop = build_yuk_qop()
    y_qut = build_yuk_quti()
    y_gul = build_yuk_gul()
    y_osh = build_yuk_osh()
    y_nis, y_nis_nur = build_yuk_nishon()

    kp_t, kp_q, kp_u, kp_j = build_kaptar()
    mu_t, mu_b, mu_o, mu_d, mu_u, mu_j = build_mushuk()
    ku_t, ku_b, ku_o, ku_d, ku_u, ku_j = build_kuchuk()

    all_joints = {}
    all_joints.update(kp_j)
    all_joints.update(mu_j)
    all_joints.update(ku_j)
    for k, v in all_joints.items():
        print(f'JOINT {k}: ({v[0]:.3f}, {v[1]:.3f}, {v[2]:.3f})')

    ordered = [
        cg, cg_nur, cu, ck,
        ka, kr, kr_nur,
        y_non, y_tar, y_qov, y_yas, y_qop, y_qut, y_gul, y_osh, y_nis, y_nis_nur,
        kp_t, kp_q, kp_u,
        mu_t, mu_b, mu_o, mu_d, mu_u,
        ku_t, ku_b, ku_o, ku_d, ku_u,
    ]
    all_parts = {p.name: p for p in ordered}

    # Uchburchak chegaralari
    checks = [
        ('charx_gildirak', cg.tri_count(), 2500),
        ('charx_gildirak_nur', cg_nur.tri_count(), 800),
        ('charx_ustun', cu.tri_count(), 900),
        ('charx_kabina', ck.tri_count(), 300),
        ('karusel_asos', ka.tri_count(), 500),
        ('karusel+nur', kr.tri_count() + kr_nur.tri_count(), 5000),
        ('yuk_non', y_non.tri_count(), 350),
        ('yuk_tarvuz', y_tar.tri_count(), 350),
        ('yuk_qovun', y_qov.tri_count(), 350),
        ('yuk_yashik', y_yas.tri_count(), 350),
        ('yuk_qop', y_qop.tri_count(), 350),
        ('yuk_quti', y_qut.tri_count(), 350),
        ('yuk_gul', y_gul.tri_count(), 350),
        ('yuk_osh', y_osh.tri_count(), 350),
        ('yuk_nishon+nur', y_nis.tri_count() + y_nis_nur.tri_count(), 350),
        ('kaptar(t+2q)', kp_t.tri_count() + 2 * kp_q.tri_count(), 500),
        ('kaptar_uzoq', kp_u.tri_count(), 40),
        ('mushuk(t+b+4o+d)', mu_t.tri_count() + mu_b.tri_count() + 4 * mu_o.tri_count() + mu_d.tri_count(), 500),
        ('mushuk_uzoq', mu_u.tri_count(), 150),
        ('kuchuk(t+b+4o+d)', ku_t.tri_count() + ku_b.tri_count() + 4 * ku_o.tri_count() + ku_d.tri_count(), 500),
        ('kuchuk_uzoq', ku_u.tri_count(), 150),
    ]
    for lbl, cnt, lim in checks:
        print(f'BUILD {lbl:18s}: {cnt:4d} / {lim:4d} tris' + ('  OVER!' if cnt > lim else ''))
        assert cnt <= lim, f'{lbl} exceeded {lim}: {cnt}'

    # Bbox tekshiruvlari
    check_bbox(y_non, (0.50, 0.28, 0.38), tol=0.015)
    check_bbox(y_tar, (0.32, 0.30, 0.32), tol=0.015)
    check_bbox(y_qov, (0.42, 0.24, 0.24), tol=0.015)
    check_bbox(y_yas, (0.50, 0.26, 0.34), tol=0.015)
    check_bbox(y_qop, (0.46, 0.56, 0.30), tol=0.015)
    check_bbox(y_qut, (0.42, 0.30, 0.32), tol=0.015)
    check_bbox(y_gul, (0.34, 0.52, 0.34), tol=0.015)
    check_bbox(y_osh, (0.42, 0.18, 0.42), tol=0.015)
    check_bbox(ck, (1.90, 2.18, 1.90), tol=0.02)
    assert abs(ck.bounds_glb()[0][1] + 2.10) < 0.002, f'charx_kabina min y={ck.bounds_glb()[0][1]}'
    check_bbox(kp_t, (None, 0.22, 0.32), tol=0.01)
    assert abs(kp_q.bounds_glb()[0][0] + 0.30) < 0.01, f'kaptar_qanot min x={kp_q.bounds_glb()[0][0]}'
    assert abs(mu_o.bounds_glb()[0][1] + 0.17) < 0.002, f'mushuk_oyoq min y={mu_o.bounds_glb()[0][1]}'
    assert abs(ku_o.bounds_glb()[0][1] + 0.32) < 0.002, f'kuchuk_oyoq min y={ku_o.bounds_glb()[0][1]}'
    assert abs(kp_t.bounds_glb()[0][1]) < 0.002, f'kaptar_tana min y={kp_t.bounds_glb()[0][1]}'

    # Normal tekshiruvlari
    check_top_up(ka, 0.35)
    check_top_up(kr, 0.42)
    check_top_up(cu, 0.85)
    check_top_up(y_yas, 0.025)
    check_top_up(y_qut, 0.30)
    check_top_up(y_nis, 0.012)

    # [B] rang tekshiruvlari
    for nm in ('charx_kabina', 'mushuk_tana', 'mushuk_bosh', 'mushuk_oyoq', 'mushuk_dum', 'mushuk_uzoq',
               'kuchuk_tana', 'kuchuk_bosh', 'kuchuk_oyoq', 'kuchuk_dum', 'kuchuk_uzoq'):
        check_paintable(all_parts[nm])

    # Z-fight tekshiruvlari
    for grp in ([cg, cg_nur], [cu], [ck], [ka], [kr, kr_nur],
                [y_non], [y_tar], [y_qov], [y_yas], [y_qop], [y_qut], [y_gul], [y_osh], [y_nis, y_nis_nur],
                [kp_t], [kp_q], [kp_u], [mu_t], [mu_b], [mu_o], [mu_d], [mu_u], [ku_t], [ku_b], [ku_o], [ku_d], [ku_u]):
        check_zfight(grp, '+'.join(x.name for x in grp))
    print('VALIDATED: normals, [B], bbox, joints, z-fight OK')

    for p in ordered:
        p.to_object()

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
    assert sz < 1_500_000, f'hayot.glb exceeds 1.5 MB: {sz}'

    if PREV:
        render_previews(all_parts, all_joints, os.path.join(ROOT, PREV) if not os.path.isabs(PREV) else PREV)


if __name__ == '__main__':
    main()
