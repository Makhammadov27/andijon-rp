# Andijon RP - Avariya xizmati modellari (xizmat.glb)
#   Mashinalar: tez_yordam [N][U], evakuator [N][U][B], evakuator_rampa
#   Yo'l jihozlari: konus, uchburchak, tosiq [N], zambil, sumka
#   Urilgan qismlar: siniq_bamper [B], siniq_kapot [B], siniq_eshik [B], siniq_gildirak, siniq_oyna
# Ishga tushirish:
#   blender -b --factory-startup -P blender/xizmat.py -- [--preview export]
import bpy, bmesh, math, os, sys
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'xizmat.glb')
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREV = ARG[ARG.index('--preview') + 1] if '--preview' in ARG else None

# sRGB hex -> linear RGB
C = lambda h: tuple((((h >> s) & 255) / 255.0) ** 2.2 for s in (16, 8, 0))
# GLB (x, y tepaga, z oldinga) -> Blender (x, -z, y)
PT = lambda x, y, z: Vector((x, -z, y))
BL2G = lambda v: (v.x, v.z, -v.y)

# [B] Bo'yaladigan ranglar (aniq R=G=B, chiziqli 0.60..1.0)
PAINT = (0.85, 0.85, 0.85)
PAINT_LT = (0.94, 0.94, 0.94)
PAINT_DK = (0.72, 0.72, 0.72)

# Bo'yalmaydigan to'q ranglar (max < 0.10)
DARK_BLK = (0.03, 0.03, 0.035)
DARK_TYRE = (0.025, 0.025, 0.028)
DARK_GLASS = (0.018, 0.032, 0.048)
DARK_FRAME = (0.048, 0.052, 0.058)
DARK_UNDER = (0.038, 0.040, 0.044)
DARK_PLATE = (0.055, 0.060, 0.068)
DARK_GRILLE = (0.020, 0.022, 0.026)

# Tez yordam palitrasi (bo'yalmaydi)
AMB_WHITE = C(0xf3f5f7)
AMB_OFFW = C(0xe4e8ec)
AMB_ROOF = C(0xe8ecef)
AMB_RED = C(0xd91c24)
AMB_RED_DK = C(0x9e1218)
AMB_BUMPER = C(0x23272e)
AMB_TRIM = C(0x1a1e24)
AMB_STEEL = C(0x88929c)
AMB_RIM = C(0xb4bcc4)
AMB_HEAD = (1.0, 0.95, 0.78)
AMB_TAIL = (0.82, 0.05, 0.04)
AMB_AMBER = (0.95, 0.42, 0.03)
AMB_REV = (0.92, 0.94, 0.96)
AMB_PLATE_BG = C(0xdfe4e8)

# Evakuator palitrasi ([B] ga mos: rangli yoki max < 0.10)
EV_DECK = (0.11, 0.14, 0.19)
EV_DECK_TOP = (0.13, 0.16, 0.22)
EV_DECK_LINE = (0.17, 0.21, 0.27)
EV_CHASSIS = (0.045, 0.050, 0.058)
EV_RIM = (0.36, 0.41, 0.48)
EV_HAZ_YEL = (0.90, 0.62, 0.03)
EV_WINCH_BODY = (0.14, 0.18, 0.24)
EV_WINCH_CABLE = (0.28, 0.34, 0.43)
EV_HEAD = (0.96, 0.90, 0.68)
EV_TAIL = (0.80, 0.05, 0.04)
EV_TURN = (0.92, 0.38, 0.03)

# Nur (emissive) ranglari
NUR_BLUE = (0.06, 0.42, 1.0)
NUR_YELLOW = (1.0, 0.70, 0.06)

# Yo'l jihozlari palitrasi
CONE_ORG = C(0xe85a0c)
CONE_WHT = C(0xf2f4f6)
CONE_BASE = C(0x1e2024)

TRI_RED = C(0xe0181f)
TRI_INNER = C(0xff6b2b)
TRI_BASE = C(0x1d2026)

BAR_RED = C(0xd91e26)
BAR_WHT = C(0xf2f3f5)
BAR_LEG = C(0x2d323a)
BAR_HOUSING = C(0x22262c)

STR_FRAME = C(0xc2c8d0)
STR_DARK = C(0x3a404a)
STR_MAT = C(0x215599)
STR_MAT_LT = C(0x2f68b5)
STR_STRAP = C(0xe06d18)
STR_WHEEL = C(0x181b20)
STR_PILLOW = C(0xdbe2ea)

BAG_RED = C(0xd11b24)
BAG_RED_DK = C(0x9a1118)
BAG_STR = C(0xf0f2f4)
BAG_BLK = C(0x1e2228)
BAG_METAL = C(0xaab2bc)

# Siniq qismlar palitrasi
SHARD_COLS = [
    (0.45, 0.78, 0.84),
    (0.56, 0.86, 0.88),
    (0.38, 0.70, 0.78),
]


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


def add_prism_x(part, pts_yz, x0, x1, col, cap_col=None, edge_cols=None):
    """X o'qi bo'ylab yopiq ko'pburchak prizma (pts_yz: [(y, z), ...])."""
    n = len(pts_yz)
    verts = [PT(x0, y, z) for y, z in pts_yz] + [PT(x1, y, z) for y, z in pts_yz]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    cols = [cap_col or col, cap_col or col]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        c = edge_cols[i] if (edge_cols and i < len(edge_cols)) else col
        cols.append(c)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_extruded_poly_y(part, pts_xz, y0, y1, col_top, col_side=None, col_bot=None):
    n = len(pts_xz)
    verts = [PT(x, y0, z) for x, z in pts_xz] + [PT(x, y1, z) for x, z in pts_xz]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    cols = [col_bot or col_top, col_top]
    sc = col_side or col_top
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(sc)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_extruded_poly_z(part, pts_xy, z0, z1, col_front, col_side=None, col_back=None):
    n = len(pts_xy)
    verts = [PT(x, y, z0) for x, y in pts_xy] + [PT(x, y, z1) for x, y in pts_xy]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    cols = [col_back or col_front, col_front]
    sc = col_side or col_front
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(sc)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_loft_sections(part, rings, col_side, col_cap0=None, col_cap1=None):
    """Bir xil uzunlikdagi yopiq halqalardan (GLB (x,y,z)) yopiq shakl quradi."""
    m = len(rings[0])
    verts = []
    for ring in rings:
        for p in ring:
            verts.append(PT(*p))
    faces = []
    cols = []
    for ri in range(len(rings) - 1):
        a, b = ri * m, (ri + 1) * m
        c_row = col_side[ri] if isinstance(col_side, list) else col_side
        for i in range(m):
            j = (i + 1) % m
            faces.append((a + i, a + j, b + j, b + i))
            cols.append(c_row[i] if isinstance(c_row, list) else c_row)
    faces.append(tuple(range(m - 1, -1, -1)))
    cols.append(col_cap0 if col_cap0 is not None else (col_side[0] if isinstance(col_side, list) else col_side))
    last = (len(rings) - 1) * m
    faces.append(tuple(range(last, last + m)))
    cols.append(col_cap1 if col_cap1 is not None else (col_side[-1] if isinstance(col_side, list) else col_side))
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_rod(part, a, b, r0, r1, col, n=8):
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
            verts.append(PT(*(P + (t1 * math.cos(ang) + t2 * math.sin(ang)) * r)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces.append(tuple(range(n - 1, -1, -1)))
    faces.append(tuple(range(n, 2 * n)))
    _finalize_bm(part, verts, faces, col, closed=True)


def add_cyl_x(part, cx, cy, cz, r, w, col, n=16):
    x0, x1 = cx - w * 0.5, cx + w * 0.5
    verts = []
    for x in (x0, x1):
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            verts.append(PT(x, cy - r * math.cos(ang), cz + r * math.sin(ang)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces.append(tuple(range(n - 1, -1, -1)))
    faces.append(tuple(range(n, 2 * n)))
    _finalize_bm(part, verts, faces, col, closed=True)


def add_cyl_y(part, cx, y0, y1, cz, r0, r1, col, n=12, cap_bot=None, cap_top=None):
    verts = []
    for y, r in ((y0, r0), (y1, r1)):
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            verts.append(PT(cx + r * math.cos(ang), y, cz + r * math.sin(ang)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    cols = [col] * n
    faces.append(tuple(range(n - 1, -1, -1)))
    cols.append(cap_bot or col)
    faces.append(tuple(range(n, 2 * n)))
    cols.append(cap_top or col)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_cyl_z(part, cx, cy, z0, z1, r, col, n=12):
    add_rod(part, (cx, cy, z0), (cx, cy, z1), r, r, col, n=n)


def add_wheel_x(part, cx, cy, cz, r, w, tyre_col, rim_col, hub_col, n=16):
    """Shina + disk + markaziy gubchak (pastki nuqta aniq cy - r)."""
    add_cyl_x(part, cx, cy, cz, r, w, tyre_col, n=n)
    sx = 1.0 if cx >= 0 else -1.0
    out_x = cx + sx * (w * 0.5)
    # Disk (shinadan 6 mm tashqarida, qora chiziqsiz toza)
    add_cyl_x(part, out_x - sx * 0.006, cy, cz, r * 0.60, 0.024, rim_col, n=max(10, n - 2))
    # 5 ta spitsa (disk yuzasidan 6 mm chiqib turadi)
    for k in range(5):
        ang = 2.0 * math.pi * k / 5.0
        dy = math.sin(ang) * (r * 0.28)
        dz = math.cos(ang) * (r * 0.28)
        add_box(part, out_x + sx * 0.006, cy + dy, cz + dz,
                0.012, r * 0.11, r * 0.44, hub_col, rx=-ang)
    add_cyl_x(part, out_x + sx * 0.010, cy, cz, r * 0.16, 0.016, hub_col, n=10)


def add_wheel_y(part, cx, y0, cz, r, h, tyre_col, rim_col, hub_col, n=18):
    """Yonboshlab yotgan g'ildirak (siniq_gildirak uchun). Pastki nuqta y0."""
    add_cyl_y(part, cx, y0, y0 + h, cz, r, r, tyre_col, n=n)
    y_top = y0 + h
    # Yuqori va pastki tomon disk
    add_cyl_y(part, cx, y_top - 0.035, y_top + 0.000, cz, r * 0.64, r * 0.64, rim_col, n=12)
    # Kichik chuqur o'rniga biroz yuqori (y_top dan 6 mm past emas, y_top ni chetga olamiz):
    # Shinani teshikli halqa qilmasdan, diskni 0.006 m pastroq qilsak z-fight bo'lmaydi.
    # Ammo bu yuqorida bitta tekis disk beradi; y_top + 0.006 qilmaslik uchun:
    pass


def add_lying_wheel(part, r, h, tyre_col, rim_col, hub_col, n=20):
    """Haqiqiy halqasimon shina + disk + 5 spitsa, y = 0 .. h."""
    rin = r * 0.62
    rmid = r * 0.90
    h0, h1 = 0.000, h
    # Shina kesimi (tashqi yumaloq, ichki tekis): 6 nuqtali profil
    prof = [
        (rin, h0 + 0.012),
        (rmid, h0),
        (r, h0 + 0.032),
        (r, h1 - 0.032),
        (rmid, h1),
        (rin, h1 - 0.012),
    ]
    m = len(prof)
    verts = []
    for i in range(n):
        ang = 2.0 * math.pi * i / n
        ca, sa = math.cos(ang), math.sin(ang)
        for rr, yy in prof:
            verts.append(PT(rr * ca, yy, rr * sa))
    faces = []
    for i in range(n):
        inext = (i + 1) % n
        a, b = i * m, inext * m
        for j in range(m):
            jnext = (j + 1) % m
            faces.append((a + j, b + j, b + jnext, a + jnext))
    _finalize_bm(part, verts, faces, tyre_col, closed=True)
    # Markaziy disk (shina ichida, y=0.045..h-0.045)
    add_cyl_y(part, 0.0, 0.050, h - 0.050, 0.0, rin + 0.006, rin + 0.006, rim_col, n=10)
    # 5 ta spitsa
    for k in range(5):
        ang = 2.0 * math.pi * k / 5.0
        px = math.cos(ang) * (rin * 0.50)
        pz = math.sin(ang) * (rin * 0.50)
        add_box(part, px, h - 0.034, pz, rin * 0.90, 0.032, 0.046, hub_col, ry=-ang)
    # Gubchak va gaykalar o'rni
    add_cyl_y(part, 0.0, 0.025, h - 0.012, 0.0, r * 0.19, r * 0.17, hub_col, n=8)


def add_bent_strip_grid(part, x_vals, z_fn, y_fn, thick, col_top, col_bot, col_side=None):
    """Qalinligi thick bo'lgan egilgan yopiq plastina (kapot/bamper uchun)."""
    nx = len(x_vals)
    nz = len(z_fn[0]) if isinstance(z_fn, list) else z_fn
    # Bu funksiya top va bottom grid qabul qilmaydi; quyidagi qulayroq versiyasini ishlatamiz
    raise NotImplementedError


def add_shell_grid(part, grid_top, grid_bot, col_top, col_bot, col_side):
    """(rows x cols) top va bot nuqtalaridan yopiq qobiq yasaydi."""
    nr = len(grid_top)
    nc = len(grid_top[0])
    verts = []
    for r in range(nr):
        for c in range(nc):
            verts.append(PT(*grid_top[r][c]))
    off = nr * nc
    for r in range(nr):
        for c in range(nc):
            verts.append(PT(*grid_bot[r][c]))
    idx = lambda r, c: r * nc + c
    faces = []
    cols = []
    for r in range(nr - 1):
        for c in range(nc - 1):
            a, b, d, e = idx(r, c), idx(r, c + 1), idx(r + 1, c + 1), idx(r + 1, c)
            faces.append((a, b, d, e))
            cols.append(col_top[r][c] if isinstance(col_top, list) else col_top)
            faces.append((off + a, off + e, off + d, off + b))
            cols.append(col_bot[r][c] if isinstance(col_bot, list) else col_bot)
    # 4 chekka
    for c in range(nc - 1):
        a, b = idx(0, c), idx(0, c + 1)
        faces.append((a, off + a, off + b, b))
        cols.append(col_side)
        a, b = idx(nr - 1, c), idx(nr - 1, c + 1)
        faces.append((a, b, off + b, off + a))
        cols.append(col_side)
    for r in range(nr - 1):
        a, b = idx(r, 0), idx(r + 1, 0)
        faces.append((a, b, off + b, off + a))
        cols.append(col_side)
        a, b = idx(r, nc - 1), idx(r + 1, nc - 1)
        faces.append((a, off + a, off + b, b))
        cols.append(col_side)
    _finalize_bm(part, verts, faces, cols, closed=True)


# =====================================================================
# 1. TEKSHIRUV YORDAMCHILARI (z-fight, [B], bbox)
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


def _shrink_poly(poly, eps=0.001):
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
                    bad.append(f'{na}#{fa}@{c1} vs {nb}#{fb}@{c2} n={tuple(round(x,2) for x in norm_a)} dd={abs(db-da):.4f}')
                    if len(bad) >= 12:
                        break
            if len(bad) >= 12:
                break
        if len(bad) >= 12:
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


def check_bbox(part, target_sz, tol=0.03, label=None):
    mn, mx = part.bounds_glb()
    sz = (mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2])
    for ax, s, t in zip('xyz', sz, target_sz):
        if t is None:
            continue
        limit = t * tol
        if abs(s - t) > limit:
            raise AssertionError(f'BBOX {label or part.name} {ax}: got {s:.3f}, expected {t:.3f} (tol {limit:.3f})')


# =====================================================================
# 2. A) MASHINALAR: TEZ YORDAM [N][U]
# =====================================================================
def build_tez_yordam():
    p = Part('tez_yordam')
    nur = Part('tez_yordam_nur')

    # Kuzov asosiy profili: g'ildirak arkalariga tegmasligi uchun tepa va past qismga ajratilgan
    # (haqiqiy 3D g'ildirak o'yiqlari -> shina va disk hech qayerga botmaydi!)
    upper_yz = [
        (0.76, -2.81),
        (2.40, -2.81),
        (2.46, -2.72),
        (2.46,  0.88),
        (2.38,  1.10),
        (1.42,  1.86),
        (1.30,  2.14),
        (1.10,  2.62),
        (0.96,  2.70),
        (0.76,  2.70),
    ]
    add_prism_x(p, upper_yz, -0.975, 0.975, AMB_WHITE, cap_col=AMB_WHITE)
    # Pastki tashqi kuzov bo'laklari (g'ildirak o'yiqlari z=-2.18..-1.32 va z=1.32..2.18 orasida bo'sh!)
    add_box_bounds(p, -0.975, 0.975, 0.38, 0.765, -2.81, -2.18, AMB_WHITE)
    add_box_bounds(p, -0.975, 0.975, 0.38, 0.765, -1.32,  1.32, AMB_WHITE)
    add_box_bounds(p, -0.975, 0.975, 0.42, 0.765,  2.18,  2.70, AMB_WHITE)
    # G'ildirak o'yiqlarining ichki qora devori (x=-0.73..0.73)
    for az in (1.75, -1.75):
        add_box_bounds(p, -0.73, 0.73, 0.36, 0.765, az - 0.43, az + 0.43, DARK_UNDER)

    # Tom tepasi (yumshoq qirra bilan)
    add_box_bounds(p, -0.84, 0.84, 2.45, 2.50, -2.68, 0.82, AMB_ROOF)
    # Yon tom qovurg'alari (silliq mikroavtobus ko'rinishi)
    for sx in (-1.0, 1.0):
        xa, xb = (0.88, 0.94) if sx > 0 else (-0.94, -0.88)
        add_box_bounds(p, xa, xb, 2.45, 2.49, -2.60, 0.72, AMB_OFFW)

    # Qizil yon chiziq (y = 0.85..1.10, asosiy devordan 6 mm chiqib turadi, ichki yuzasi 12 mm ichkarida -> z-fight yo'q)
    for sx in (-1.0, 1.0):
        if sx > 0:
            xa, xb = 0.960, 0.996
        else:
            xa, xb = -0.996, -0.960
        # Orqa va yon bo'ylab (z = -2.80 .. +1.85)
        add_box_bounds(p, xa, xb, 0.85, 1.10, -2.79, 1.86, AMB_RED)
        # Old eshikdan kapotga tushuvchi qizil chiziq
        add_box_bounds(p, xa, xb, 0.85, 1.04, 1.866, 2.58, AMB_RED)
        # Pastki yupqa aksent chiziq
        add_box_bounds(p, xa, xb, 0.80, 0.835, -2.78, 1.85, AMB_RED_DK)

    # Orqa eshikda davom etuvchi qizil chiziq (fonarlar orasida x=-0.82..0.82)
    add_box_bounds(p, -0.82, 0.82, 0.85, 1.10, -2.828, -2.795, AMB_RED)
    # Old kapot qizil chizig'i
    add_box_bounds(p, -0.92, 0.92, 0.98, 1.06, 2.66, 2.712, AMB_RED)

    # Pastki qora plastik yubka (yon va g'ildirak oralig'i)
    for sx in (-1.0, 1.0):
        xa, xb = (0.945, 0.990) if sx > 0 else (-0.990, -0.945)
        add_box_bounds(p, xa, xb, 0.34, 0.44, -1.30, 1.30, AMB_BUMPER)
        add_box_bounds(p, xa, xb, 0.36, 0.44, -2.75, -2.20, AMB_BUMPER)
        add_box_bounds(p, xa, xb, 0.36, 0.44, 2.20, 2.65, AMB_BUMPER)

    # Old va orqa g'ildirak arkasi ramkalari (silliq yarim halqa, prizma bilan)
    for az in (1.75, -1.75):
        for sx in (-1.0, 1.0):
            xa, xb = (0.955, 0.992) if sx > 0 else (-0.992, -0.955)
            r_in, r_out = 0.395, 0.440
            n_arc = 8
            for k in range(n_arc):
                a0 = math.pi * (k / n_arc)
                a1 = math.pi * ((k + 1) / n_arc)
                quad = [
                    (0.35 + math.sin(a0) * r_in,  az + math.cos(a0) * r_in),
                    (0.35 + math.sin(a0) * r_out, az + math.cos(a0) * r_out),
                    (0.35 + math.sin(a1) * r_out, az + math.cos(a1) * r_out),
                    (0.35 + math.sin(a1) * r_in,  az + math.cos(a1) * r_in),
                ]
                add_prism_x(p, quad, xa, xb, AMB_BUMPER, cap_col=AMB_BUMPER)

    # Tag panel (kuzov osti qora)
    add_box_bounds(p, -0.82, 0.82, 0.26, 0.40, -2.72, 2.60, DARK_UNDER)

    # Old bamper (z = 2.60..2.75) va raqam uchun tekis 0.52 x 0.11 m joy
    add_box_bounds(p, -0.975, 0.975, 0.32, 0.58, 2.62, 2.75, AMB_BUMPER)
    # Raqam joyi (0.52 x 0.11 m, bamperdan 6 mm chiqib turadi emas — o'zi tekis z=2.75 yuzada, ustida ramka yo'q, alohida yengil fond)
    add_box_bounds(p, -0.26, 0.26, 0.41, 0.52, 2.735, 2.750, AMB_BUMPER)
    # Old pastki havo olish panjarasi
    add_box_bounds(p, -0.62, 0.62, 0.34, 0.40, 2.71, 2.752, DARK_GRILLE)
    # Old asosiy radiator panjarasi (z = 2.695..2.718)
    add_box_bounds(p, -0.48, 0.48, 0.66, 0.94, 2.685, 2.718, DARK_GRILLE)
    for gy in (0.72, 0.80, 0.88):
        add_box_bounds(p, -0.45, 0.45, gy, gy + 0.022, 2.708, 2.726, AMB_STEEL)

    # Old faralar (_nur ga kirmaydi, asosiy modelda)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.53, 0.90) if sx > 0 else (-0.90, -0.53)
        add_box_bounds(p, x0, x1, 0.68, 0.92, 2.68, 2.720, AMB_TRIM)
        ix0, ix1 = (0.56, 0.81) if sx > 0 else (-0.81, -0.56)
        add_box_bounds(p, ix0, ix1, 0.71, 0.89, 2.710, 2.728, AMB_HEAD)
        tx0, tx1 = (0.82, 0.885) if sx > 0 else (-0.885, -0.82)
        add_box_bounds(p, tx0, tx1, 0.71, 0.89, 2.710, 2.728, AMB_AMBER)
        # Tuman faralari bamperda
        fx = sx * 0.72
        add_cyl_z(p, fx, 0.44, 2.735, 2.758, 0.045, AMB_HEAD, n=8)

    # Orqa bamper (z = -2.85..-2.74) va raqam uchun tekis 0.52 x 0.11 m joy
    add_box_bounds(p, -0.975, 0.975, 0.34, 0.56, -2.85, -2.74, AMB_BUMPER)
    add_box_bounds(p, -0.26, 0.26, 0.40, 0.51, -2.850, -2.835, AMB_BUMPER)
    # Orqa oyoq qo'yish pog'onasi (bamper tepasi bilan birga)
    add_box_bounds(p, -0.66, 0.66, 0.34, 0.40, -2.850, -2.78, DARK_FRAME)

    # Orqa ikki tabaqali eshik detallari (z = -2.81)
    # Markaziy vertikal chok
    add_box_bounds(p, -0.012, 0.012, 0.58, 2.34, -2.826, -2.800, DARK_FRAME)
    # Eshik tashqi ramkasi (chap va o'ng qirralari)
    for sx in (-1.0, 1.0):
        ex = sx * 0.80
        add_box_bounds(p, ex - 0.010, ex + 0.010, 0.58, 2.34, -2.824, -2.800, DARK_FRAME)
    add_box_bounds(p, -0.81, 0.81, 2.32, 2.345, -2.824, -2.800, DARK_FRAME)
    # Eshik oynalari (to'q, shaffof emas)
    for sx in (-1.0, 1.0):
        ox0, ox1 = (0.10, 0.66) if sx > 0 else (-0.66, -0.10)
        add_box_bounds(p, ox0, ox1, 1.38, 2.02, -2.822, -2.800, DARK_FRAME)
        add_box_bounds(p, ox0 + 0.025, ox1 - 0.025, 1.405, 1.995, -2.830, -2.816, DARK_GLASS)
        # Orqa oyna tozalagich / eshik oshiq-moshiqlari
        hx = sx * 0.79
        for hy in (0.95, 1.92):
            add_box_bounds(p, hx - 0.022, hx + 0.022, hy - 0.045, hy + 0.045, -2.832, -2.808, DARK_FRAME)
    # Orqa eshik tutqichi (o'ng eshikda)
    add_box_bounds(p, -0.18, -0.06, 1.15, 1.24, -2.836, -2.810, DARK_BLK)

    # Orqa fonarlar (_nur ga kirmaydi, asosiy modelda)
    for sx in (-1.0, 1.0):
        lx0, lx1 = (0.83, 0.96) if sx > 0 else (-0.96, -0.83)
        add_box_bounds(p, lx0, lx1, 0.68, 1.48, -2.826, -2.800, AMB_TRIM)
        ix0, ix1 = (0.848, 0.942) if sx > 0 else (-0.942, -0.848)
        add_box_bounds(p, ix0, ix1, 0.71, 1.04, -2.834, -2.816, AMB_TAIL)
        add_box_bounds(p, ix0, ix1, 1.06, 1.25, -2.834, -2.816, AMB_AMBER)
        add_box_bounds(p, ix0, ix1, 1.27, 1.44, -2.834, -2.816, AMB_REV)

    # Old oyna (windshield) - qiya profil ustida (6 mm tashqarida)
    ws_pts = [
        (1.45, 1.855),
        (2.34, 1.145),
        (2.34, 1.115),
        (1.45, 1.825),
    ]
    add_prism_x(p, ws_pts, -0.86, 0.86, DARK_GLASS, cap_col=DARK_FRAME)
    # Old oyna tozalagichlar
    for wx in (-0.36, 0.24):
        add_box(p, wx, 1.49, 1.86, 0.52, 0.025, 0.025, DARK_BLK, rz=-0.12)

    # Kabina yon oynalari va orqa qorong'ilashtirilgan tibbiy salon oynalari
    cab_win = [
        (1.42, 0.96),
        (2.14, 0.96),
        (2.14, 1.14),
        (1.42, 1.78),
    ]
    for sx in (-1.0, 1.0):
        xa, xb = (0.965, 0.985) if sx > 0 else (-0.985, -0.965)
        add_prism_x(p, cab_win, xa, xb, DARK_GLASS, cap_col=DARK_GLASS)
        # Eshik tutqichlari
        add_box_bounds(p, xa if sx > 0 else xa - 0.014, xb + 0.014 if sx > 0 else xb, 1.16, 1.21, 0.98, 1.14, DARK_BLK)
        # Orqa yon uzun oyna (qora oynali furgon)
        xa2, xb2 = (0.965, 0.985) if sx > 0 else (-0.985, -0.965)
        add_box_bounds(p, xa2, xb2, 1.42, 2.02, -2.52, -0.35, DARK_GLASS)
        # Kichik ustunlar oyna ichida
        add_box_bounds(p, xa2 - (0.0 if sx > 0 else 0.008), xb2 + (0.008 if sx > 0 else 0.0), 1.40, 2.04, -1.48, -1.40, AMB_TRIM)

    # O'ng tomonda (-X) surma eshik (sliding door) va relsi
    # Surma eshik ramka chiziqlari (-X tomonda)
    add_box_bounds(p, -0.990, -0.965, 0.45, 2.26, 0.62, 0.642, DARK_FRAME)
    add_box_bounds(p, -0.990, -0.965, 0.45, 2.26, -0.58, -0.558, DARK_FRAME)
    add_box_bounds(p, -0.990, -0.965, 2.24, 2.265, -0.58, 0.642, DARK_FRAME)
    # Surma eshik oynasi
    add_box_bounds(p, -0.986, -0.965, 1.42, 2.02, -0.44, 0.50, DARK_GLASS)
    # Surma eshik relsi (-X tomonda z = -1.68..-0.58, y = 1.26..1.31)
    add_box_bounds(p, -1.000, -0.968, 1.26, 1.31, -1.72, -0.58, DARK_BLK)
    # Surma eshik vertikal tutqichi
    add_box_bounds(p, -1.004, -0.972, 1.08, 1.28, 0.42, 0.48, DARK_BLK)

    # Ixcham yon oynachalar (umumiy kenglik 2.056 m <= 2.00 + 3%)
    for sx in (-1.0, 1.0):
        bx = sx * 0.990
        mx = sx * 1.012
        add_box(p, 0.5 * (bx + mx), 1.44, 1.62, abs(mx - bx) + 0.02, 0.04, 0.05, DARK_BLK)
        add_box_bounds(p, min(sx * 0.996, sx * 1.028), max(sx * 0.996, sx * 1.028), 1.40, 1.68, 1.56, 1.68, DARK_BLK)

    # Old tom ventilyatori va konditsioner qutisi (past, mayoqdan pastroq)
    add_box_bounds(p, -0.34, 0.34, 2.48, 2.58, -1.55, -0.75, AMB_OFFW)
    add_box_bounds(p, -0.26, 0.26, 2.50, 2.56, -1.58, -1.54, DARK_GRILLE)

    # Tomdagi ko'k mayoq korpusi (z = 1.04..1.36, x = -0.60..0.60, balandligi y = 2.65!)
    # Oyoqlari
    for sx in (-1.0, 1.0):
        add_box_bounds(p, sx * 0.42 - 0.05, sx * 0.42 + 0.05, 2.42, 2.52, 1.12, 1.28, DARK_BLK)
    # Asosiy alyuminiy taglik va o'rta oq qism (mayoq markazi)
    add_box_bounds(p, -0.60, 0.60, 2.51, 2.55, 1.06, 1.34, DARK_BLK)
    add_box_bounds(p, -0.14, 0.14, 2.54, 2.65, 1.08, 1.32, AMB_OFFW)
    # _nur: chap va o'ng ko'k mayoq bo'limlari (x = -0.60..-0.148 va 0.148..0.60)
    add_box_bounds(nur, -0.60, -0.15, 2.556, 2.646, 1.08, 1.32, NUR_BLUE)
    add_box_bounds(nur,  0.15,  0.60, 2.556, 2.646, 1.08, 1.32, NUR_BLUE)

    # Orqa tomda ikki kichik ko'k chiroq
    for sx in (-1.0, 1.0):
        lx = sx * 0.68
        add_box_bounds(p, lx - 0.12, lx + 0.12, 2.31, 2.43, -2.825, -2.76, DARK_BLK)
        add_box_bounds(nur, lx - 0.095, lx + 0.095, 2.33, 2.41, -2.842, -2.826, NUR_BLUE)

    # 4 ta g'ildirak (o'qlar z = +-1.75, radius 0.35, markaz x = +-0.86, tagi y = 0.00)
    for az in (1.75, -1.75):
        for sx in (-1.0, 1.0):
            add_wheel_x(p, sx * 0.86, 0.35, az, 0.35, 0.21, DARK_TYRE, AMB_RIM, DARK_FRAME, n=16)

    # --- tez_yordam_uzoq (<= 500 tris) ---
    profile_yz = [
        (0.38, -2.81),
        (2.40, -2.81),
        (2.46, -2.72),
        (2.46,  0.88),
        (2.38,  1.10),
        (1.42,  1.86),
        (1.30,  2.14),
        (1.10,  2.62),
        (0.96,  2.70),
        (0.42,  2.70),
    ]
    u = Part('tez_yordam_uzoq')
    add_prism_x(u, profile_yz, -0.99, 0.99, AMB_WHITE, cap_col=AMB_WHITE)
    add_box_bounds(u, -0.975, 0.975, 0.32, 0.56, 2.62, 2.75, AMB_BUMPER)
    add_box_bounds(u, -0.975, 0.975, 0.34, 0.56, -2.85, -2.74, AMB_BUMPER)
    for sx in (-1.0, 1.0):
        xa, xb = (0.975, 1.000) if sx > 0 else (-1.000, -0.975)
        add_box_bounds(u, xa, xb, 0.85, 1.10, -2.79, 2.52, AMB_RED)
        add_box_bounds(u, xa - (0.01 if sx > 0 else 0), xb + (0 if sx > 0 else 0.01), 1.42, 2.02, -2.45, -0.35, DARK_GLASS)
    add_prism_x(u, ws_pts, -0.86, 0.86, DARK_GLASS, cap_col=DARK_GLASS)
    add_box_bounds(u, -0.60, 0.60, 2.46, 2.65, 1.06, 1.34, NUR_BLUE)
    for az in (1.75, -1.75):
        for sx in (-1.0, 1.0):
            add_cyl_x(u, sx * 0.86, 0.35, az, 0.35, 0.21, DARK_TYRE, n=10)
    # Minimal bbox moslash (tepa qism 2.65, past y=0, z=-2.85..2.75, eni 2.00)
    add_box_bounds(u, -0.96, 0.96, 0.85, 1.10, -2.825, -2.795, AMB_RED)
    return p, nur, u


# =====================================================================
# 3. A) MASHINALAR: EVAKUATOR [N][U][B] + EVAKUATOR_RAMPA
# =====================================================================
def build_evakuator():
    p = Part('evakuator')
    nur = Part('evakuator_nur')

    # --- Shassi va ramka (rangli/juda to'q, bo'yalmaydi) ---
    for sx in (-1.0, 1.0):
        xa, xb = (0.36, 0.50) if sx > 0 else (-0.50, -0.36)
        add_box_bounds(p, xa, xb, 0.56, 0.88, -4.60, 3.16, EV_CHASSIS)
    # Ko'ndalang bog'lamlar va o'qlar
    for cz in (-3.6, -2.2, -0.8, 0.6, 2.2):
        add_box_bounds(p, -0.78, 0.78, 0.52 if abs(cz) == 2.2 else 0.62, 0.68, cz - 0.08, cz + 0.08, EV_CHASSIS)
    for az in (2.20, -2.20):
        add_cyl_x(p, 0.0, 0.40, az, 0.075, 1.72, EV_CHASSIS, n=8)
    # Yon asboblar qutisi (chap va o'ng, o'qlar orasida)
    for sx in (-1.0, 1.0):
        xa, xb = (0.58, 1.02) if sx > 0 else (-1.02, -0.58)
        add_box_bounds(p, xa, xb, 0.48, 0.87, -1.25, 0.85, EV_DECK)
        # Tutqich va qopqoq chizig'i
        ox = 1.026 if sx > 0 else -1.026
        add_box_bounds(p, min(ox, sx * 0.99), max(ox, sx * 0.99), 0.62, 0.70, -0.35, -0.05, EV_CHASSIS)
        # Orqa g'ildirak qanoti (loyto'sgich)
        add_box_bounds(p, xa, xb + (0.04 if sx > 0 else -0.04), 0.82, 0.88, -2.85, -1.55, EV_CHASSIS)
        add_box_bounds(p, xa, xb + (0.04 if sx > 0 else -0.04), 0.34, 0.84, -2.88, -2.82, EV_CHASSIS)

    # --- Platforma: usti AYNAN y = 1.000, z = -4.65..1.50, x = -1.05..1.05 ---
    # Ustida HECH NARSA bo'lmasin (faqat chetida x=+-1.05..+-1.10, y=1.05 gacha bort)
    add_box_bounds(p, -1.05, 1.05, 0.86, 1.000, -4.65, 1.50, EV_DECK, top_col=EV_DECK_TOP)
    # Platforma chetidagi bort (eni 5 sm, balandligi 5 sm <= 6 sm)
    for sx in (-1.0, 1.0):
        xa, xb = (1.05, 1.10) if sx > 0 else (-1.10, -1.05)
        add_box_bounds(p, xa, xb, 0.86, 1.05, -4.65, 1.50, EV_CHASSIS)
        # Tashqi yon qirraga sariq-qora yo'l-yo'l bloklar (z = -4.65..1.50)
        n_seg = 12
        dz = 6.15 / n_seg
        ox0, ox1 = (1.08, 1.108) if sx > 0 else (-1.108, -1.08)
        for k in range(n_seg):
            if k % 2 == 0:
                za = -4.65 + k * dz
                zb = za + dz - 0.02
                add_box_bounds(p, ox0, ox1, 0.885, 1.035, za, zb, EV_HAZ_YEL)

    # Platforma orqa bamperi / chiroqlar paneli (usti y=0.990 da, rampa z=-4.65, y=1.000 da tegmaydi)
    add_box_bounds(p, -1.09, 1.09, 0.56, 0.990, -4.70, -4.63, EV_CHASSIS)
    # Sariq-qora orqa chekka
    for sx in (-1.0, 1.0):
        xa, xb = (0.34, 1.06) if sx > 0 else (-1.06, -0.34)
        add_box_bounds(p, xa, xb, 0.58, 0.68, -4.706, -4.685, EV_HAZ_YEL)
    # Orqa raqam uchun tekis 0.52 x 0.11 m joy (z = -4.70)
    add_box_bounds(p, -0.26, 0.26, 0.68, 0.79, -4.700, -4.680, DARK_PLATE)
    # Orqa fonarlar (qizil + sarg'ish, _nur ga kirmaydi)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.48, 0.80) if sx > 0 else (-0.80, -0.48)
        add_box_bounds(p, x0, x1, 0.74, 0.88, -4.706, -4.680, EV_TAIL)
        x2, x3 = (0.81, 0.94) if sx > 0 else (-0.94, -0.81)
        add_box_bounds(p, x2, x3, 0.74, 0.88, -4.706, -4.680, EV_TURN)
        # _nur: platforma orqa chetida ikki sariq chiroq
        cx = sx * 0.96
        add_box_bounds(p, cx - 0.08, cx + 0.08, 0.895, 0.985, -4.700, -4.655, DARK_BLK)
        add_box_bounds(nur, cx - 0.065, cx + 0.065, 0.910, 0.970, -4.716, -4.706, NUR_YELLOW)

    # --- Lebyodka (chig'ir) kabina orqasida: z = 1.50..1.65, y <= 1.40 ---
    # Asos va yon quloqlari (z = 1.508..1.644)
    add_box_bounds(p, -0.46, 0.46, 0.990, 1.06, 1.508, 1.644, EV_WINCH_BODY)
    for sx in (-1.0, 1.0):
        add_box_bounds(p, sx * 0.34 - 0.04, sx * 0.34 + 0.04, 1.05, 1.38, 1.508, 1.644, EV_WINCH_BODY)
    # Baraban va po'lat tros (z = 1.576 markaz, r = 0.064 -> z = 1.512..1.640)
    add_cyl_x(p, 0.0, 1.22, 1.576, 0.062, 0.60, EV_WINCH_CABLE, n=12)
    # Motor va reduktor
    add_box_bounds(p, 0.38, 0.58, 1.12, 1.34, 1.512, 1.640, EV_WINCH_BODY)
    # Kichik himoya to'sig'i (y = 1.40 gacha, z = 1.52..1.63)
    add_box_bounds(p, -0.88, 0.88, 1.34, 1.40, 1.520, 1.635, EV_HAZ_YEL)

    # --- Kabina [B] (bo'yaladi): z = 1.65..3.30 ---
    cab_prof = [
        (0.64, 1.65),
        (2.50, 1.65),
        (2.50, 3.06),
        (2.40, 3.12),
        (1.52, 3.24),
        (0.64, 3.28),
    ]
    add_prism_x(p, cab_prof, -1.03, 1.03, PAINT, cap_col=PAINT)
    # Tom biroz qavariq [B]
    add_box_bounds(p, -0.94, 0.94, 2.49, 2.55, 1.72, 3.00, PAINT_LT)
    # Kabina orqa oyna
    add_box_bounds(p, -0.68, 0.68, 1.68, 2.18, 1.634, 1.658, DARK_GLASS)
    # Old oyna (windshield) - qiya yuzada
    ws_ev = [
        (1.62, 3.235),
        (2.36, 3.135),
        (2.36, 3.110),
        (1.62, 3.210),
    ]
    add_prism_x(p, ws_ev, -0.92, 0.92, DARK_GLASS, cap_col=DARK_BLK)
    # Oyna tozalagichlar
    for wx in (-0.38, 0.28):
        add_box(p, wx, 1.65, 3.255, 0.50, 0.025, 0.025, DARK_BLK, rz=-0.10)

    # Yon kabina oynalari, eshik chiziqlari, tutqich va zinapoya
    side_win_ev = [
        (1.56, 2.18),
        (2.28, 2.18),
        (2.28, 3.02),
        (1.56, 3.14),
    ]
    for sx in (-1.0, 1.0):
        xa, xb = (1.022, 1.044) if sx > 0 else (-1.044, -1.022)
        add_prism_x(p, side_win_ev, xa, xb, DARK_GLASS, cap_col=DARK_GLASS)
        # Eshik tutqichi
        ox0, ox1 = (1.024, 1.052) if sx > 0 else (-1.052, -1.024)
        add_box_bounds(p, ox0, ox1, 1.24, 1.32, 1.98, 2.16, DARK_BLK)
        # Kabinaga chiqish zinapoyasi
        sx0, sx1 = (0.94, 1.08) if sx > 0 else (-1.08, -0.94)
        add_box_bounds(p, sx0, sx1, 0.44, 0.50, 2.58, 3.02, EV_CHASSIS)
        # Old g'ildirak arkasi [B] (PAINT_DK)
        ax0, ax1 = (1.01, 1.075) if sx > 0 else (-1.075, -1.01)
        add_box_bounds(p, ax0, ax1, 0.80, 0.90, 1.72, 2.70, PAINT_DK)
        # Yon oynachalar (umumiy eni 2.19..2.20 m)
        add_box_bounds(p, min(sx * 1.02, sx * 1.095), max(sx * 1.02, sx * 1.095), 1.66, 2.04, 3.02, 3.12, DARK_BLK)
        add_box(p, sx * 1.06, 2.06, 3.06, 0.08, 0.03, 0.04, DARK_BLK)

    # Old radiator panjarasi va faralar
    add_box_bounds(p, -0.58, 0.58, 0.90, 1.28, 3.25, 3.296, DARK_GRILLE)
    for gy in (0.98, 1.08, 1.18):
        add_box_bounds(p, -0.54, 0.54, gy, gy + 0.025, 3.285, 3.302, EV_RIM)

    # Old bamper (z = 3.12..3.30) va raqam uchun tekis 0.52 x 0.11 m joy
    add_box_bounds(p, -1.06, 1.06, 0.42, 0.72, 3.12, 3.30, DARK_BLK)
    add_box_bounds(p, -0.26, 0.26, 0.50, 0.61, 3.285, 3.300, DARK_PLATE)
    for sx in (-1.0, 1.0):
        # Asosiy faralar
        x0, x1 = (0.62, 0.96) if sx > 0 else (-0.96, -0.62)
        add_box_bounds(p, x0, x1, 0.80, 1.04, 3.26, 3.300, EV_HEAD)
        tx0, tx1 = (0.62, 0.96) if sx > 0 else (-0.96, -0.62)
        add_box_bounds(p, tx0, tx1, 1.06, 1.15, 3.26, 3.300, EV_TURN)
        # Bamper tuman farasi
        add_cyl_z(p, sx * 0.80, 0.56, 3.285, 3.306, 0.055, EV_HEAD, n=8)

    # Kabina tomida sariq mayoq chizig'i (x = -0.50..0.50, balandligi y = 2.70!)
    for sx in (-1.0, 1.0):
        add_box_bounds(p, sx * 0.36 - 0.04, sx * 0.36 + 0.04, 2.52, 2.59, 2.34, 2.52, DARK_BLK)
    add_box_bounds(p, -0.50, 0.50, 2.58, 2.615, 2.30, 2.56, DARK_BLK)
    add_box_bounds(p, -0.10, 0.10, 2.605, 2.700, 2.32, 2.54, DARK_BLK)
    # _nur: chap va o'ng sariq mayoq bo'limlari
    add_box_bounds(nur, -0.50, -0.108, 2.621, 2.695, 2.32, 2.54, NUR_YELLOW)
    add_box_bounds(nur,  0.108, 0.50,  2.621, 2.695, 2.32, 2.54, NUR_YELLOW)

    # 4 ta g'ildirak (o'qlar z = +-2.20, radius 0.40, markaz x = +-0.90, tagi y = 0.00)
    for az in (2.20, -2.20):
        ww = 0.24 if az > 0 else 0.30
        for sx in (-1.0, 1.0):
            add_wheel_x(p, sx * 0.90, 0.40, az, 0.40, ww, DARK_TYRE, EV_RIM, EV_CHASSIS, n=16)

    # --- evakuator_uzoq [B] (<= 500 tris) ---
    u = Part('evakuator_uzoq')
    add_prism_x(u, cab_prof, -1.03, 1.03, PAINT, cap_col=PAINT)
    add_box_bounds(u, -0.92, 0.92, 2.49, 2.55, 1.72, 3.00, PAINT_LT)
    add_prism_x(u, ws_ev, -0.92, 0.92, DARK_GLASS, cap_col=DARK_GLASS)
    add_box_bounds(u, -1.06, 1.06, 0.42, 0.72, 3.12, 3.30, DARK_BLK)
    add_box_bounds(u, -0.50, 0.50, 2.55, 2.70, 2.30, 2.56, EV_HAZ_YEL)
    add_box_bounds(u, -1.05, 1.05, 0.86, 1.00, -4.65, 1.50, EV_DECK, top_col=EV_DECK_TOP)
    for sx in (-1.0, 1.0):
        xa, xb = (1.05, 1.10) if sx > 0 else (-1.10, -1.05)
        add_box_bounds(u, xa, xb, 0.86, 1.05, -4.65, 1.50, EV_HAZ_YEL)
    add_box_bounds(u, -1.09, 1.09, 0.56, 0.99, -4.70, -4.63, EV_CHASSIS)
    add_box_bounds(u, -0.44, 0.44, 1.00, 1.38, 1.51, 1.64, EV_WINCH_BODY)
    for az in (2.20, -2.20):
        for sx in (-1.0, 1.0):
            add_cyl_x(u, sx * 0.90, 0.40, az, 0.40, 0.28, DARK_TYRE, n=10)
    return p, nur, u


def build_evakuator_rampa():
    """Aylanish o'qi (0,0,0), -Z tomonga 1.60 m, eni 2.00 m, qalinligi 0.06 m (<=120 tris)."""
    p = Part('evakuator_rampa')
    # Asosiy taxta (z = -1.60..0.00, x = -1.00..1.00, y = -0.060..-0.006)
    prof = [
        (-0.060,  0.00),
        (-0.006,  0.00),
        (-0.006, -1.35),
        (-0.018, -1.60),
        (-0.046, -1.60),
        (-0.060, -1.35),
    ]
    add_prism_x(p, prof, -1.00, 1.00, EV_DECK, cap_col=EV_CHASSIS)
    # Yuqori sirpanmaydigan qoplama (y = -0.012..0.000, z = -1.35..-0.02)
    add_box_bounds(p, -0.86, 0.86, -0.012, 0.000, -1.35, -0.02, EV_DECK_TOP)
    # Yon sariq chekka belgilari (2 ta, jami 24 tris)
    for sx in (-1.0, 1.0):
        xa, xb = (0.88, 0.99) if sx > 0 else (-0.99, -0.88)
        add_box_bounds(p, xa, xb, -0.012, 0.000, -1.35, -0.02, EV_HAZ_YEL)
    # Aylanish sharnirlari (2 ta 6-burchakli, jami 40 tris)
    for sx in (-0.65, 0.65):
        add_cyl_x(p, sx, -0.03, 0.0, 0.026, 0.16, EV_CHASSIS, n=6)
    return p


# =====================================================================
# 4. B) YO'L JIHOZLARI
# =====================================================================
def build_konus():
    """0.36 x 0.70 x 0.36 m, to'q sariq, ikki oq halqa (<=150 tris)."""
    p = Part('konus')
    # Kvadrat taglik (0.36 x 0.04 x 0.36)
    add_box_bounds(p, -0.18, 0.18, 0.00, 0.040, -0.18, 0.18, CONE_BASE)
    # Ustma-ust konus segmentlari (orang-white-orange-white-orange)
    def r_at(y):
        t = (y - 0.040) / (0.700 - 0.040)
        return 0.138 * (1.0 - t) + 0.028 * t

    segs = [
        (0.040, 0.22, CONE_ORG),
        (0.22,  0.34, CONE_WHT),
        (0.34,  0.46, CONE_ORG),
        (0.46,  0.57, CONE_WHT),
        (0.57,  0.70, CONE_ORG),
    ]
    n = 10
    # Bitta yagona yopiq loft: zero z-fighting, kam uchburchak
    rings = []
    cols = []
    for i, (y0, y1, col) in enumerate(segs):
        r0, r1 = r_at(y0), r_at(y1)
        if i == 0:
            rings.append([(r0 * math.cos(2 * math.pi * k / n), y0, r0 * math.sin(2 * math.pi * k / n)) for k in range(n)])
        rings.append([(r1 * math.cos(2 * math.pi * k / n), y1, r1 * math.sin(2 * math.pi * k / n)) for k in range(n)])
        cols.append(col)
    add_loft_sections(p, rings, cols, col_cap0=CONE_BASE, col_cap1=CONE_ORG)
    return p


def build_uchburchak():
    """0.48 x 0.44 x 0.14 m, qizil ramkali avariya uchburchagi, o'rtasi ochiq, oyoqchali (<=120 tris)."""
    p = Part('uchburchak')
    # Oyoqchalar (2 ta ochilgan tayanch)
    add_box_bounds(p, -0.22, 0.22, 0.00, 0.024, -0.028, 0.028, TRI_BASE)
    add_box_bounds(p, -0.04, 0.04, 0.00, 0.022, -0.070, 0.070, TRI_BASE)
    add_box_bounds(p, -0.20, 0.20, 0.00, 0.020, -0.070, -0.048, TRI_BASE)
    add_box_bounds(p, -0.20, 0.20, 0.00, 0.020,  0.048,  0.070, TRI_BASE)
    # Uchburchak ramka: 3 ta alohida yopiq qizil qirra (o'rtasi ochiq!)
    verts_out = [(-0.24, 0.028), (0.24, 0.028), (0.0, 0.440)]
    verts_mid = [(-0.175, 0.068), (0.175, 0.068), (0.0, 0.368)]
    verts_in = [(-0.145, 0.088), (0.145, 0.088), (0.0, 0.326)]
    for i in range(3):
        j = (i + 1) % 3
        quad = [verts_out[i], verts_out[j], verts_mid[j], verts_mid[i]]
        add_extruded_poly_z(p, quad, -0.016, 0.016, TRI_RED, col_side=TRI_RED, col_back=TRI_RED)
        quad_in = [verts_mid[i], verts_mid[j], verts_in[j], verts_in[i]]
        add_extruded_poly_z(p, quad_in, -0.022, 0.022, TRI_INNER, col_side=TRI_INNER, col_back=TRI_INNER)
    return p


def build_tosiq():
    """1.80 x 1.05 x 0.50 m, oq-qizil yo'l to'sig'i, _nur tepasida ikki sariq chiroq (<=250 tris)."""
    p = Part('tosiq')
    nur = Part('tosiq_nur')
    # 2 ta tayanch oyoq (z=-0.25..0.25, jami eni z bo'yicha 0.50)
    for sx in (-1.0, 1.0):
        lx = sx * 0.72
        add_box_bounds(p, lx - 0.045, lx + 0.045, 0.00, 0.055, -0.25, 0.25, BAR_LEG)
        add_box_bounds(p, lx - 0.032, lx + 0.032, 0.055, 0.90, -0.035, 0.035, BAR_LEG)
    # Ikki gorizontal oq-qizil taxta (x=-0.90..0.90) — ichki devorlersiz bitta loft
    n_seg = 6
    dx = 1.80 / n_seg
    for yb0, yb1 in ((0.64, 0.86), (0.34, 0.52)):
        rings = []
        cols = []
        for k in range(n_seg + 1):
            x = -0.90 + k * dx
            rings.append([
                (x, yb0, -0.045),
                (x, yb1, -0.045),
                (x, yb1,  0.045),
                (x, yb0,  0.045),
            ])
            if k < n_seg:
                cols.append(BAR_RED if (k % 2 == 0) else BAR_WHT)
        add_loft_sections(p, rings, cols, col_cap0=BAR_RED, col_cap1=BAR_WHT)
    # Tepasida ikki sariq chiroq (korpus y = 0.90..1.05)
    for sx in (-1.0, 1.0):
        lx = sx * 0.72
        add_box_bounds(p, lx - 0.058, lx + 0.058, 0.90, 1.050, -0.034, 0.034, BAR_HOUSING)
        # _nur: sariq yorug' linza (old va orqaga qaragan, korpusdan 10 mm chiqib turadi)
        add_box_bounds(nur, lx - 0.042, lx + 0.042, 0.950, 1.032, -0.050, -0.040, NUR_YELLOW)
        add_box_bounds(nur, lx - 0.042, lx + 0.042, 0.950, 1.032,  0.040,  0.050, NUR_YELLOW)
    return p, nur


def build_zambil():
    """0.60 x 0.85 x 2.00 m, g'ildirakli tibbiy zambil, uzunligi z bo'yicha (<=500 tris)."""
    p = Part('zambil')
    # 4 ta kichik g'ildirak (tagi y = 0.00, r = 0.075)
    wr = 0.075
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            wx = sx * 0.24
            wz = sz * 0.68
            add_cyl_x(p, wx, wr, wz, wr, 0.042, STR_WHEEL, n=8)
            # Vilka
            add_box_bounds(p, wx - 0.032, wx + 0.032, wr, 0.175, wz - 0.025, wz + 0.025, STR_DARK)
    # Pastki rama
    for sx in (-1.0, 1.0):
        add_box_bounds(p, sx * 0.24 - 0.02, sx * 0.24 + 0.02, 0.165, 0.205, -0.74, 0.74, STR_FRAME)
    for sz in (-0.68, 0.68):
        add_box_bounds(p, -0.25, 0.25, 0.165, 0.205, sz - 0.02, sz + 0.02, STR_FRAME)
    # X-shaklidagi oyoq mexanizmi (y = 0.19..0.66)
    for sx in (-1.0, 1.0):
        lx = sx * 0.22
        add_rod(p, (lx, 0.19, -0.58), (lx, 0.65,  0.58), 0.020, 0.020, STR_FRAME, n=4)
        add_rod(p, (lx, 0.19,  0.58), (lx, 0.65, -0.58), 0.020, 0.020, STR_FRAME, n=4)
    add_cyl_x(p, 0.0, 0.42, 0.0, 0.022, 0.48, STR_DARK, n=4)
    # Yuqori rama (y = 0.64..0.685, z = -1.00..1.00)
    for sx in (-1.0, 1.0):
        add_box_bounds(p, sx * 0.275 - 0.022, sx * 0.275 + 0.022, 0.64, 0.685, -0.98, 0.98, STR_FRAME)
    for sz in (-0.98, 0.98):
        add_cyl_x(p, 0.0, 0.662, sz, 0.020, 0.59, STR_DARK, n=4)
    # Matras (y = 0.68..0.78, eni 0.54, z = -0.95..0.52)
    add_box_bounds(p, -0.265, 0.265, 0.68, 0.775, -0.95, 0.42, STR_MAT, top_col=STR_MAT_LT)
    # Ko'tarilgan bosh qismi (z = 0.42..0.92, eng tepasi y = 0.85)
    head_prof = [
        (0.68, 0.42),
        (0.775, 0.42),
        (0.850, 0.92),
        (0.770, 0.94),
    ]
    add_prism_x(p, head_prof, -0.26, 0.26, STR_MAT_LT, cap_col=STR_MAT)
    # Yostiq
    add_box_bounds(p, -0.18, 0.18, 0.79, 0.848, 0.66, 0.88, STR_PILLOW)
    # Xavfsizlik kamarlari (z = -0.35 va z = +0.18)
    for kz in (-0.36, 0.18):
        add_box_bounds(p, -0.275, 0.275, 0.72, 0.788, kz - 0.032, kz + 0.032, STR_STRAP)
    # Yon qo'ltiq / to'siq panjaralari
    for sx in (-1.0, 1.0):
        rx = sx * 0.285
        add_box_bounds(p, rx - 0.015, rx + 0.015, 0.81, 0.842, -0.52, 0.36, STR_FRAME)
        for pz in (-0.48, 0.32):
            add_box_bounds(p, rx - 0.014, rx + 0.014, 0.67, 0.815, pz - 0.016, pz + 0.016, STR_FRAME)
    return p


def build_sumka():
    """0.42 x 0.30 x 0.22 m, qizil shifokor sumkasi (xochsiz/yarim oysiz, <=150 tris)."""
    p = Part('sumka')
    # 2 ta taglik oyoqchasi (tagi y = 0.00)
    for sx in (-0.15, 0.15):
        add_box_bounds(p, sx - 0.025, sx + 0.025, 0.00, 0.018, -0.085, 0.085, BAG_BLK)
    # Asosiy korpus (0.396 x 0.214 x 0.19)
    add_box_bounds(p, -0.198, 0.198, 0.018, 0.232, -0.095, 0.095, BAG_RED)
    # Yaltiroq oq halqa chiziq (xoch va yarim oy yo'q!)
    add_box_bounds(p, -0.204, 0.204, 0.115, 0.145, -0.102, 0.102, BAG_STR)
    # Old va orqa cho'ntaklar (umumiy z = -0.104..+0.110 -> 0.214 m <= 0.22)
    for sz in (-1.0, 1.0):
        za, zb = (0.084, 0.104) if sz > 0 else (-0.104, -0.084)
        add_box_bounds(p, -0.145, 0.145, 0.04, 0.19, za, zb, BAG_RED_DK)
    # Qisqich (faqat oldinda, z = 0.090..0.110 -> jami 0.214 m)
    add_box_bounds(p, -0.045, 0.045, 0.165, 0.195, 0.090, 0.110, BAG_METAL)
    # Tepasidagi qora tutqich (y = 0.23..0.30)
    for sx in (-0.085, 0.085):
        add_box_bounds(p, sx - 0.016, sx + 0.016, 0.225, 0.285, -0.018, 0.018, BAG_BLK)
    add_box_bounds(p, -0.10, 0.10, 0.270, 0.300, -0.022, 0.022, BAG_BLK)
    # Yelka tasmasi halqalari (umumiy eni 0.420 m)
    for sx in (-0.202, 0.202):
        add_box_bounds(p, sx - 0.008, sx + 0.008, 0.18, 0.22, -0.025, 0.025, BAG_METAL)
    return p


# =====================================================================
# 5. D) URILGANDA TUSHADIGAN QISMLAR (yerda yotgan, min y = 0)
# =====================================================================
def build_siniq_bamper():
    """1.60 x 0.22 x 0.45 m, egilgan bamper [B] (<=250 tris)."""
    p = Part('siniq_bamper')
    # Yoy shaklida egilgan, qalin va aniq ko'rinadigan bamper (yotgan holatda)
    nx = 12
    xs = [-0.80 + 1.60 * i / (nx - 1) for i in range(nx)]
    g_top, g_bot = [], []
    # 3 qator (orqa -> old fascia -> pastki chet)
    for r in range(3):
        t = r / 2.0
        row_t, row_b = [], []
        for x in xs:
            u = x / 0.80
            curve = 0.24 * (1.0 - u * u) - 0.14
            dent = -0.085 * math.exp(-((x + 0.30) / 0.22) ** 2)
            # Tashqi qobiq eni (z) ~ 0.36..0.44, balandligi (y) ~ 0.16..0.22
            z_off = (t - 0.5) * 0.26
            y_arch = 0.135 * math.sin(t * math.pi) + 0.035 * math.sin(u * 2.4)
            y_bot = 0.005 + 0.045 * t + 0.015 * abs(u)
            row_b.append((x, y_bot, curve + dent + z_off))
            row_t.append((x, y_bot + 0.065 + y_arch * 0.65, curve + dent + z_off))
        g_top.append(row_t)
        g_bot.append(row_b)
    # Eng past nuqtani y=0 ga, Y ni 0..0.220 ga va Z ni 0.450 ga aniq moslaymiz
    mn_y = min(pt[1] for row in g_bot for pt in row)
    mx_y = max(pt[1] for row in g_top for pt in row)
    mn_z = min(min(pt[2] for row in g_bot for pt in row), min(pt[2] for row in g_top for pt in row))
    mx_z = max(max(pt[2] for row in g_bot for pt in row), max(pt[2] for row in g_top for pt in row))
    sy = 0.220 / max(1e-4, mx_y - mn_y)
    sz = 0.450 / max(1e-4, mx_z - mn_z)
    cz = 0.5 * (mn_z + mx_z)
    g_top = [[(x, (y - mn_y) * sy, (z - cz) * sz) for x, y, z in row] for row in g_top]
    g_bot = [[(x, (y - mn_y) * sy, (z - cz) * sz) for x, y, z in row] for row in g_bot]
    add_shell_grid(p, g_top, g_bot, PAINT, DARK_UNDER, PAINT_DK)
    # Qora radiator panjara bo'lagi va uchki qopqoqlar (umumiy y=0..0.22, z=-0.225..0.225)
    add_box_bounds(p, -0.34, 0.28, 0.04, 0.16, 0.02, 0.17, DARK_GRILLE, rz=0.04)
    add_box_bounds(p, -0.78, -0.58, 0.02, 0.12, -0.20, -0.04, DARK_BLK, ry=0.14)
    add_box_bounds(p,  0.58,  0.78, 0.02, 0.12, -0.20, -0.04, DARK_BLK, ry=-0.14)
    return p


def build_siniq_kapot():
    """1.30 x 0.25 x 0.95 m, bukilgan kapot [B] (<=200 tris)."""
    p = Part('siniq_kapot')
    nx, nz = 7, 6
    g_top, g_bot = [], []
    for rz in range(nz):
        tz = rz / (nz - 1)
        z = -0.475 + 0.95 * tz
        row_t, row_b = [], []
        for cx in range(nx):
            tx = cx / (nx - 1)
            # Oldi biroz torroq
            hw = 0.65 * (1.0 - 0.10 * tz)
            x = -hw + 2.0 * hw * tx
            # Markaziy katta qatlama (V-bukilish)
            buckle = 0.18 * math.sin(tz * math.pi) * (0.45 + 0.55 * math.exp(-((x - 0.08) / 0.32) ** 2))
            wrinkle = 0.04 * math.sin(tx * math.pi * 2.0) * math.sin(tz * math.pi)
            y = 0.03 + buckle + wrinkle
            row_b.append((x, y - 0.028, z))
            row_t.append((x, y + 0.008, z))
        g_top.append(row_t)
        g_bot.append(row_b)
    mn_y = min(pt[1] for row in g_bot for pt in row)
    mx_y = max(pt[1] for row in g_top for pt in row)
    sy = 0.25 / max(1e-4, mx_y - mn_y)
    g_top = [[(x, (y - mn_y) * sy, z) for x, y, z in row] for row in g_top]
    g_bot = [[(x, (y - mn_y) * sy, z) for x, y, z in row] for row in g_bot]
    add_shell_grid(p, g_top, g_bot, PAINT, DARK_UNDER, PAINT_DK)
    return p


def build_siniq_eshik():
    """1.05 x 0.18 x 1.00 m, oynasi singan eshik, yerda yotgan [B] (<=200 tris)."""
    p = Part('siniq_eshik')
    # Eshik pastki bo'yaladigan paneli (x = -0.525..0.525, z = -0.50..0.06)
    nx, nz = 5, 4
    g_top, g_bot = [], []
    for rz in range(nz):
        tz = rz / (nz - 1)
        z = -0.50 + 0.58 * tz
        row_t, row_b = [], []
        for cx in range(nx):
            tx = cx / (nx - 1)
            x = -0.525 + 1.05 * tx
            dent = 0.055 * math.exp(-((x - 0.10) / 0.26) ** 2) * math.sin(tz * math.pi)
            warp = 0.025 * (tx - 0.5) * (tz - 0.5)
            y = 0.045 + dent + warp
            row_b.append((x, y - 0.045, z))
            row_t.append((x, y + 0.032, z))
        g_top.append(row_t)
        g_bot.append(row_b)
    mn_y = min(pt[1] for row in g_bot for pt in row)
    g_top = [[(x, y - mn_y, z) for x, y, z in row] for row in g_top]
    g_bot = [[(x, y - mn_y, z) for x, y, z in row] for row in g_bot]
    add_shell_grid(p, g_top, g_bot, PAINT, DARK_UNDER, PAINT_DK)

    # Oyna ramkasi (ochiq, biroz egilgan tepaga 0.18 m gacha)
    add_box(p, -0.49, 0.075, 0.28, 0.065, 0.060, 0.44, PAINT_DK, rx=0.06)
    add_box(p,  0.46, 0.095, 0.26, 0.065, 0.060, 0.44, PAINT_DK, rx=0.14, ry=-0.16)
    add_box(p, -0.02, 0.125, 0.47, 0.96, 0.060, 0.060, PAINT_DK, ry=0.04, rz=0.05)

    # Singan shisha tishlari (oyna ichida to'q rangda)
    shards = [
        [(-0.45, 0.08), (-0.18, 0.08), (-0.30, 0.24), (-0.44, 0.28)],
        [( 0.22, 0.08), ( 0.42, 0.08), ( 0.41, 0.26), ( 0.30, 0.18)],
        [(-0.44, 0.32), (-0.28, 0.44), (-0.44, 0.44)],
    ]
    for sh in shards:
        add_extruded_poly_y(p, sh, 0.055, 0.075, DARK_GLASS, col_side=DARK_GLASS, col_bot=DARK_GLASS)

    # Eshik tutqichi (qora)
    add_box_bounds(p, 0.24, 0.42, 0.078, 0.118, -0.14, -0.06, DARK_BLK)
    return p


def build_siniq_gildirak():
    """Diametri 0.62, qalinligi 0.20 m, yonboshlab yotgan (<=300 tris)."""
    p = Part('siniq_gildirak')
    add_lying_wheel(p, r=0.31, h=0.20, tyre_col=DARK_TYRE, rim_col=AMB_RIM, hub_col=DARK_FRAME, n=12)
    return p


def build_siniq_oyna():
    """1.20 x 0.02 x 1.00 m, yerga sochilgan och ko'k-yashil shisha bo'laklari (<=200 tris)."""
    p = Part('siniq_oyna')
    # Deterministik joylashtirish (chegaralar x=-0.60..0.60, z=-0.50..0.50, y=0.00..0.02)
    specs = [
        (-0.56, -0.44, 0.16, 0.10, 0.018, 0.3),
        (-0.26, -0.34, 0.18, 0.12, 0.020, 1.1),
        ( 0.08, -0.40, 0.16, 0.11, 0.018, 2.0),
        ( 0.48, -0.38, 0.18, 0.12, 0.019, 0.6),
        (-0.48, -0.08, 0.18, 0.13, 0.019, 0.9),
        (-0.16, -0.08, 0.22, 0.16, 0.020, 1.7),
        ( 0.14, -0.04, 0.20, 0.14, 0.018, 0.2),
        ( 0.54, -0.06, 0.18, 0.12, 0.017, 2.2),
        (-0.52,  0.22, 0.15, 0.11, 0.016, 1.4),
        (-0.20,  0.20, 0.19, 0.14, 0.020, 2.8),
        ( 0.12,  0.24, 0.18, 0.12, 0.017, 0.5),
        ( 0.44,  0.22, 0.20, 0.14, 0.020, 1.9),
        (-0.34,  0.43, 0.17, 0.10, 0.016, 2.3),
        ( 0.02,  0.44, 0.16, 0.09, 0.016, 1.0),
        ( 0.38,  0.42, 0.17, 0.10, 0.018, 0.4),
    ]
    for i, (cx, cz, sx, sz, h, ang) in enumerate(specs):
        ca, sa = math.cos(ang), math.sin(ang)
        raw_pts = [
            (-sx * 0.50, -sz * 0.35),
            ( sx * 0.48, -sz * 0.42),
            ( sx * 0.32,  sz * 0.48),
            (-sx * 0.40,  sz * 0.36),
        ]
        # Tashqi chegaraga kesib olamiz (aniq 1.20 x 1.00)
        pts = []
        for px, pz in raw_pts:
            wx = max(-0.60, min(0.60, cx + px * ca - pz * sa))
            wz = max(-0.50, min(0.50, cz + px * sa + pz * ca))
            pts.append((wx, wz))
        col = SHARD_COLS[i % len(SHARD_COLS)]
        add_extruded_poly_y(p, pts, 0.000, h, col, col_side=col, col_bot=col)
    return p


# =====================================================================
# 6. PREVIEW RENDERING (Backface Culling YOQILGAN!)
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
        sh.inputs['Strength'].default_value = 2.2
        nt.links.new(vc.outputs['Color'], sh.inputs['Color'])
    else:
        sh = nt.nodes.new('ShaderNodeBsdfPrincipled')
        sh.inputs['Roughness'].default_value = 0.62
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


def render_previews(all_parts, out_dir):
    import numpy as np
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 10
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.68, 0.74, 0.82, 1.0)

    mat_vc = _make_cull_mat('vc', emission=False)
    mat_em = _make_cull_mat('vc_em', emission=True)

    for rot, energy in (((0.82, 0.22, 0.55), 1.9), ((1.05, -0.25, -2.35), 0.90)):
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = energy
        sun.rotation_euler = rot
        sc.collection.objects.link(sun)

    # Yer tekisligi (soya va kontakt ko'rinsin)
    ground_me = bpy.data.meshes.new('_ground')
    ground_me.from_pydata([(-20, -20, -0.002), (20, -20, -0.002), (20, 20, -0.002), (-20, 20, -0.002)], [], [(0, 1, 2, 3)])
    gm = bpy.data.materials.new('_gmat')
    gm.use_nodes = True
    gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.34, 0.36, 0.39, 1.0)
    gm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
    ground_me.materials.append(gm)
    ground_o = bpy.data.objects.new('_ground', ground_me)
    sc.collection.objects.link(ground_o)

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 42
    cam.data.clip_end = 200
    sc.collection.objects.link(cam)
    sc.camera = cam

    def aim(pos_glb, tgt_glb, up_glb=(0, 1, 0)):
        p, t = PT(*pos_glb), PT(*tgt_glb)
        cam.location = p
        d = (t - p).normalized()
        up = PT(*up_glb).normalized()
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        if abs(d.z) > 0.98:
            # Tepa ko'rinishda +Z yuqoriga qarashi uchun
            right = d.cross(up).normalized()
            from mathutils import Matrix
            cam.rotation_euler = Matrix((right, up, -d)).transposed().to_euler()

    def add_p(part, loc=(0, 0, 0), rx=0.0, ry=0.0, rz=0.0, em=False, tag='_p'):
        o = part.to_object(name=f'{tag}_{part.name}')
        o.location = PT(*loc)
        o.rotation_euler = (rx, -rz, ry)
        o.data.materials.clear()
        o.data.materials.append(mat_em if em else mat_vc)
        return o

    def rm_objs(objs):
        for o in objs:
            dm = o.data
            bpy.data.objects.remove(o)
            if dm and dm.users == 0:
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

    # 1) xizmat_1_tez_yordam.png (old, orqa, yon -X, tepa)
    VW, VH = 560, 380
    grid1 = np.ones((VH * 2, VW * 2, 4), np.float32)
    ty_objs = [add_p(all_parts['tez_yordam']), add_p(all_parts['tez_yordam_nur'], em=True)]
    ty_views = [
        (( 0.0, 1.45,  8.6), (0.0, 1.30,  0.0), (0, 1, 0)),  # old (+Z)
        (( 0.0, 1.45, -8.6), (0.0, 1.30,  0.0), (0, 1, 0)),  # orqa (-Z)
        ((-9.2, 1.45, -0.05), (0.0, 1.25, -0.05), (0, 1, 0)), # yon (-X, surma eshik)
        (( 0.0, 13.8, -0.05), (0.0, 1.25, -0.05), (0, 0, 1)), # tepa
    ]
    for idx, (cp, ct, upv) in enumerate(ty_views):
        aim(cp, ct, upv)
        r, c = idx // 2, idx % 2
        y0 = VH * (1 - r)
        grid1[y0:y0 + VH, c * VW:(c + 1) * VW] = snap(VW, VH, os.path.join(out_dir, f'_ty_{idx}.png'))
    rm_objs(ty_objs)
    _save_grid(grid1, VW * 2, VH * 2, os.path.join(out_dir, 'xizmat_1_tez_yordam.png'))

    # 2) xizmat_2_evakuator.png (old, orqa, yon, tepa)
    grid2 = np.ones((VH * 2, VW * 2, 4), np.float32)
    ev_objs = [add_p(all_parts['evakuator']), add_p(all_parts['evakuator_nur'], em=True)]
    ev_views = [
        (( 0.0, 1.50,  11.0), (0.0, 1.30, -0.7), (0, 1, 0)),   # old (+Z)
        (( 0.0, 1.65, -12.2), (0.0, 1.20, -0.7), (0, 1, 0)),   # orqa (-Z)
        ((-12.8, 1.55, -0.7), (0.0, 1.20, -0.7), (0, 1, 0)),   # yon (-X)
        (( 0.0, 19.2, -0.7),  (0.0, 1.00, -0.7), (0, 0, 1)),   # tepa
    ]
    for idx, (cp, ct, upv) in enumerate(ev_views):
        aim(cp, ct, upv)
        r, c = idx // 2, idx % 2
        y0 = VH * (1 - r)
        grid2[y0:y0 + VH, c * VW:(c + 1) * VW] = snap(VW, VH, os.path.join(out_dir, f'_ev_{idx}.png'))
    rm_objs(ev_objs)
    _save_grid(grid2, VW * 2, VH * 2, os.path.join(out_dir, 'xizmat_2_evakuator.png'))

    # 3) xizmat_3_evakuator_k5.png (evakuator platformasida k5.glb)
    k5_path = os.path.join(ROOT, 'public', 'models', 'cars', 'k5.glb')
    bpy.ops.import_scene.gltf(filepath=k5_path)
    k5_meshes = [o for o in sc.objects if o.type == 'MESH' and o.name in ('carbody', 'wheel')]
    carbody_o = next((o for o in sc.objects if o.type == 'MESH' and o.name.startswith('carbody')), None)
    wheel_o = next((o for o in sc.objects if o.type == 'MESH' and o.name.startswith('wheel')), None)
    k5_objs = []
    # k5 platformada z = -1.55 da (front: -1.55+2.36=0.81 < 1.50, rear: -1.55-2.55=-4.10 > -4.65)
    k5_cz = -1.55
    k5_y = 1.000
    if carbody_o:
        carbody_o.location = PT(0.0, k5_y, k5_cz)
        k5_objs.append(carbody_o)
    if wheel_o:
        # 4 ta g'ildirak: src/cars.json dan k5: R=0.322, zf=1.403, zr=-1.403, x=0.81
        spots = [
            ( 0.81, k5_y + 0.322, k5_cz + 1.403, math.pi),
            (-0.81, k5_y + 0.322, k5_cz + 1.403, 0.0),
            ( 0.81, k5_y + 0.322, k5_cz - 1.403, math.pi),
            (-0.81, k5_y + 0.322, k5_cz - 1.403, 0.0),
        ]
        for i, (wx, wy, wz, ry) in enumerate(spots):
            wo = wheel_o if i == 0 else wheel_o.copy()
            if i > 0:
                wo.data = wheel_o.data.copy()
                sc.collection.objects.link(wo)
            wo.location = PT(wx, wy, wz)
            wo.rotation_euler = (0.0, 0.0, ry)
            k5_objs.append(wo)

    ev_k5 = [
        add_p(all_parts['evakuator']),
        add_p(all_parts['evakuator_nur'], em=True),
        add_p(all_parts['evakuator_rampa'], loc=(0.0, 1.00, -4.65), rx=-math.radians(38.7)),
    ]
    KW, KH = 640, 420
    grid3 = np.ones((KH * 2, KW * 2, 4), np.float32)
    k5_views = [
        (( 12.2, 2.25, -1.0), (0.0, 1.30, -1.0), (0, 1, 0)),     # yon (+X)
        ((-8.2,  3.20, -8.8), (0.0, 1.25, -1.5), (0, 1, 0)),     # orqa 3/4
        (( 0.0,  2.05, -9.8), (0.0, 1.25, -1.5), (0, 1, 0)),     # orqa (bort clearance)
        (( 0.0,  19.2, -0.7), (0.0, 1.05, -0.7), (0, 0, 1)),     # tepa (kabina & bort clearance)
    ]
    for idx, (cp, ct, upv) in enumerate(k5_views):
        aim(cp, ct, upv)
        r, c = idx // 2, idx % 2
        y0 = KH * (1 - r)
        grid3[y0:y0 + KH, c * KW:(c + 1) * KW] = snap(KW, KH, os.path.join(out_dir, f'_k5_{idx}.png'))
    rm_objs(ev_k5)
    for o in k5_objs:
        dm = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if dm and dm.users == 0:
            bpy.data.meshes.remove(dm)
    _save_grid(grid3, KW * 2, KH * 2, os.path.join(out_dir, 'xizmat_3_evakuator_k5.png'))

    # 4) xizmat_4_jihozlar.png (barcha kichik narsalar bitta rasmda: 4 x 3 grid)
    small_list = [
        ('evakuator_rampa', None),
        ('konus', None),
        ('uchburchak', None),
        ('tosiq', 'tosiq_nur'),
        ('zambil', None),
        ('sumka', None),
        ('siniq_bamper', None),
        ('siniq_kapot', None),
        ('siniq_eshik', None),
        ('siniq_gildirak', None),
        ('siniq_oyna', None),
    ]
    SW, SH = 380, 290
    grid4 = np.ones((SH * 3, SW * 4, 4), np.float32)
    for idx, (nm, nur_nm) in enumerate(small_list):
        mp = all_parts[nm]
        objs = [add_p(mp)]
        if nur_nm:
            objs.append(add_p(all_parts[nur_nm], em=True))
        mn, mx = mp.bounds_glb()
        cx, cy, cz = 0.5 * (mn[0] + mx[0]), 0.5 * (mn[1] + mx[1]), 0.5 * (mn[2] + mx[2])
        sx, sy, sz = mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]
        rad = max(sx, sy, sz)
        d = max(0.75, rad * 1.95)
        aim((cx + d * 0.72, cy + d * 0.62, cz + d * 0.85), (cx, cy, cz))
        r, c = idx // 4, idx % 4
        y0 = SH * (2 - r)
        grid4[y0:y0 + SH, c * SW:(c + 1) * SW] = snap(SW, SH, os.path.join(out_dir, f'_sm_{idx}.png'))
        rm_objs(objs)
    _save_grid(grid4, SW * 4, SH * 3, os.path.join(out_dir, 'xizmat_4_jihozlar.png'))


# =====================================================================
# 7. MAIN
# =====================================================================
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    ty, ty_nur, ty_u = build_tez_yordam()
    ev, ev_nur, ev_u = build_evakuator()
    ev_r = build_evakuator_rampa()
    ko = build_konus()
    uc = build_uchburchak()
    to, to_nur = build_tosiq()
    za = build_zambil()
    su = build_sumka()
    sb = build_siniq_bamper()
    sk = build_siniq_kapot()
    se = build_siniq_eshik()
    sg = build_siniq_gildirak()
    so = build_siniq_oyna()

    ordered = [
        ty, ty_nur, ty_u,
        ev, ev_nur, ev_u, ev_r,
        ko, uc, to, to_nur, za, su,
        sb, sk, se, sg, so,
    ]
    all_parts = {p.name: p for p in ordered}

    # Uchburchak chegaralari
    checks = [
        ('tez_yordam+nur', ty.tri_count() + ty_nur.tri_count(), 6000),
        ('tez_yordam_uzoq', ty_u.tri_count(), 500),
        ('evakuator+nur', ev.tri_count() + ev_nur.tri_count(), 6000),
        ('evakuator_uzoq', ev_u.tri_count(), 500),
        ('evakuator_rampa', ev_r.tri_count(), 120),
        ('konus', ko.tri_count(), 150),
        ('uchburchak', uc.tri_count(), 120),
        ('tosiq+nur', to.tri_count() + to_nur.tri_count(), 250),
        ('zambil', za.tri_count(), 500),
        ('sumka', su.tri_count(), 150),
        ('siniq_bamper', sb.tri_count(), 250),
        ('siniq_kapot', sk.tri_count(), 200),
        ('siniq_eshik', se.tri_count(), 200),
        ('siniq_gildirak', sg.tri_count(), 300),
        ('siniq_oyna', so.tri_count(), 200),
    ]
    over = []
    for lbl, cnt, lim in checks:
        print(f'BUILD {lbl:18s}: {cnt:4d} / {lim:4d} tris' + ('  OVER!' if cnt > lim else ''))
        if cnt > lim:
            over.append(f'{lbl}: {cnt}/{lim}')
    assert not over, 'OVER BUDGET: ' + ', '.join(over)

    # O'lcham tekshiruvlari (3% xatolik chegarasi)
    bbox_targets = [
        (ty, (2.00, 2.65, 5.60)),
        (ty_u, (2.00, 2.65, 5.60)),
        (ev, (2.20, 2.70, 8.00)),
        (ev_u, (2.20, 2.70, 8.00)),
        (ev_r, (2.00, 0.06, 1.60)),
        (ko, (0.36, 0.70, 0.36)),
        (uc, (0.48, 0.44, 0.14)),
        (to, (1.80, 1.05, 0.50)),
        (za, (0.60, 0.85, 2.00)),
        (su, (0.42, 0.30, 0.22)),
        (sb, (1.60, 0.22, 0.45)),
        (sk, (1.30, 0.25, 0.95)),
        (se, (1.05, 0.18, 1.00)),
        (sg, (0.62, 0.20, 0.62)),
        (so, (1.20, 0.02, 1.00)),
    ]
    bbox_errs = []
    for part, tgt in bbox_targets:
        mn, mx = part.bounds_glb()
        sz = (mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2])
        for ax, s, t in zip('xyz', sz, tgt):
            if abs(s - t) > t * 0.03:
                bbox_errs.append(f'{part.name}.{ax}: got {s:.3f}, expected {t:.3f} (err {(s-t)/t*100:+.1f}%)')
    assert not bbox_errs, 'BBOX ERRORS:\n  ' + '\n  '.join(bbox_errs)

    # Eng past nuqta tekshiruvi
    miny_errs = []
    for nm in ('tez_yordam', 'tez_yordam_uzoq', 'evakuator', 'evakuator_uzoq',
               'konus', 'uchburchak', 'tosiq', 'zambil', 'sumka',
               'siniq_bamper', 'siniq_kapot', 'siniq_eshik', 'siniq_gildirak', 'siniq_oyna'):
        miny = all_parts[nm].bounds_glb()[0][1]
        if abs(miny) >= 0.002:
            miny_errs.append(f'{nm} min y = {miny:.4f}')
    assert not miny_errs, 'MIN_Y ERRORS: ' + ', '.join(miny_errs)

    # [B] rang tekshiruvi
    for nm in ('evakuator', 'evakuator_uzoq', 'siniq_bamper', 'siniq_kapot', 'siniq_eshik'):
        check_paintable(all_parts[nm])

    # Z-fight tekshiruvi (kamida 5 mm farq)
    zf_errs = []
    for grp in (
        [ty, ty_nur], [ty_u],
        [ev, ev_nur], [ev_u], [ev_r],
        [ko], [uc], [to, to_nur], [za], [su],
        [sb], [sk], [se], [sg], [so],
    ):
        try:
            check_zfight(grp, '+'.join(x.name for x in grp))
        except AssertionError as e:
            zf_errs.append(str(e))
    assert not zf_errs, '\n'.join(zf_errs)
    print('VALIDATED: tris, bbox, min_y, [B], z-fight OK')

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
    assert sz < 1_500_000, f'xizmat.glb exceeds 1.5 MB: {sz}'

    if PREV:
        render_previews(all_parts, os.path.join(ROOT, PREV) if not os.path.isabs(PREV) else PREV)


if __name__ == '__main__':
    main()
