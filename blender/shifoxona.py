# Andijon RP - Shifoxona, poliklinika va stomatologiya ichki jihozlari (shifoxona.glb)
# Ishga tushirish:
#   blender -b --factory-startup -P blender/shifoxona.py -- [--preview export]
# Natija: public/models/shifoxona.glb (Y tepaga, oldi +Z, faqat POSITION, NORMAL, COLOR_0)
import bpy, bmesh, json, math, os, struct, sys
from mathutils import Vector, Euler, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'shifoxona.glb')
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


# =====================================================================
# RANGLAR PALITRASI
# =====================================================================
# [B] Bo'yaladigan ranglar (R=G=B, chiziqli qiymati 0.60..1.0)
PAINT_WHT = (0.95, 0.95, 0.95)
PAINT_LT = (0.86, 0.86, 0.86)
PAINT_MID = (0.76, 0.76, 0.76)
PAINT_DK = (0.65, 0.65, 0.65)

# [B] modellarda bo'yalmaydigan to'q ranglar (max <= 0.085 < 0.10)
DARK_BLK = (0.030, 0.032, 0.038)
DARK_RUBBER = (0.022, 0.022, 0.026)
DARK_TRIM = (0.055, 0.060, 0.070)
DARK_SCREEN = (0.018, 0.024, 0.036)

# [B] modellarda bo'yalmaydigan rangli materiallar (max - min >= 0.10)
B_STEEL = (0.34, 0.45, 0.58)
B_STEEL_LT = (0.46, 0.58, 0.72)
B_STEEL_DK = (0.20, 0.28, 0.38)
B_IVORY = (0.94, 0.86, 0.70)
B_IVORY_SH = (0.82, 0.73, 0.56)
MED_SHELL = (0.64, 0.82, 0.88)
MED_AQUA = (0.58, 0.82, 0.88)

# Umumiy zamonaviy shifoxona ranglari (bo'yalmaydigan modellarda)
WHT = C(0xf2f6f8)
OFFW = C(0xdce4ea)
OFFW_DK = C(0xbecbd4)
MED_TEAL = C(0x1f8fa3)
MED_TEAL_LT = C(0x52b6c7)
MED_TEAL_DK = C(0x146575)
MED_BLUE = C(0x2874b8)
MED_BLUE_LT = C(0x78b8ea)
MED_MINT = C(0xa6dede)
MED_MINT_DK = C(0x6eb8b8)
STEEL = C(0xbac6cf)
STEEL_HI = C(0xd4dee6)
STEEL_DK = C(0x6e7d8a)
OAK_TOP = C(0xc48c54)
OAK_MID = C(0xad753e)
OAK_DK = C(0x7c4e26)
MIRROR_COL = C(0xaed4e6)
WATER_BLUE = C(0x3a9ce0)
WATER_BLUE_LT = C(0x70bef0)
FOAM_CREAM = C(0xf5efe0)
GLASS_C = C(0x9bd0e4)

# [N] Nur (emissive) ranglar
NUR_SCR_CYAN = (0.52, 0.86, 1.00)
NUR_SCR_BLUE = (0.04, 0.16, 0.44)
NUR_SCR_DARK = (0.02, 0.04, 0.06)
NUR_LED_SOFT = (0.72, 0.96, 1.00)
NUR_WHITE = (0.96, 0.98, 1.00)
NUR_LAMP = (1.00, 0.98, 0.90)
NUR_ECG_G = (0.14, 0.98, 0.42)
NUR_ECG_B = (0.20, 0.72, 1.00)
NUR_ECG_Y = (1.00, 0.88, 0.18)
XRAY_FILM = (0.04, 0.10, 0.18)
XRAY_BONE = (0.72, 0.90, 0.96)


# =====================================================================
# MESH YIG'UVCHI VA GEOMETRIYA YORDAMCHILARI
# =====================================================================
class Part:
    """Bitta obyekt uchun mesh yig'uvchi (per-face yoki per-corner linear RGB)."""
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
            return (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
        xs = [v.x for v in self.V]
        ys = [v.z for v in self.V]
        zs = [-v.y for v in self.V]
        return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))

    def to_object(self, col=None, name=None, dye_rgb=None):
        me = bpy.data.meshes.new(name or self.name)
        me.from_pydata([tuple(v) for v in self.V], [], self.F)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        idx = 0
        for f, c in zip(self.F, self.K):
            for k in range(len(f)):
                q = c[k] if isinstance(c, list) else c
                r, g, b = q[0], q[1], q[2]
                if dye_rgb is not None:
                    lo = min(r, g, b)
                    if lo > 0.12 and max(r, g, b) - lo < 0.06:
                        r, g, b = r * dye_rgb[0], g * dye_rgb[1], b * dye_rgb[2]
                ca.data[idx].color = (r, g, b, 1.0)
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


def add_chamfer_box(part, cx, cy, cz, wx, wy, wz, ch_xz, ch_y, col_top, col_side, col_bot=None, rx=0.0, ry=0.0, rz=0.0):
    """Pahli yopiq quti. Tashqi o'lchami aniq wx x wy x wz (burilishsiz)."""
    hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
    ix, iz = max(0.002, hx - ch_xz), max(0.002, hz - ch_xz)
    iy = max(0.002, hy - ch_y)
    rings = [(-hy, ix, iz), (-iy, hx, hz), (iy, hx, hz), (hy, ix, iz)]
    rot = Euler((rx, ry, rz), 'XYZ').to_matrix()
    verts = []
    for dy, sx, sz in rings:
        for px, pz in ((-sx, -sz), (sx, -sz), (sx, sz), (-sx, sz)):
            verts.append(PT(*(rot @ Vector((px, dy, pz)) + Vector((cx, cy, cz)))))
    c_bot = col_bot or col_side
    faces, cols = [], []
    for ri in range(3):
        a, b = ri * 4, (ri + 1) * 4
        rc = col_side if ri == 1 else (c_bot if ri == 0 else lerp_c(col_top, col_side, 0.35))
        for i in range(4):
            j = (i + 1) % 4
            faces.append((a + i, a + j, b + j, b + i))
            cols.append(rc)
    faces.append((3, 2, 1, 0))
    cols.append(c_bot)
    faces.append((12, 13, 14, 15))
    cols.append(col_top)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_prism_x(part, pts_yz, x0, x1, col, cap_col=None):
    n = len(pts_yz)
    verts = [PT(x0, y, z) for y, z in pts_yz] + [PT(x1, y, z) for y, z in pts_yz]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    cols = [cap_col or col, cap_col or col]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(col)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_extruded_poly_y(part, pts_xz, y0, y1, col_top, col_side=None, col_bot=None):
    n = len(pts_xz)
    verts = [PT(x, y0, z) for x, z in pts_xz] + [PT(x, y1, z) for x, z in pts_xz]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    cols = [col_bot or col_side or col_top, col_top]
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
    cols = [col_back or col_side or col_front, col_front]
    sc = col_side or col_front
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(sc)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_cyl_x(part, cx, cy, cz, r, w, col, n=12, cap_col=None, ang_offset=0.0):
    x0, x1 = cx - w * 0.5, cx + w * 0.5
    verts = []
    for x in (x0, x1):
        for i in range(n):
            a = 2.0 * math.pi * i / n + ang_offset
            verts.append(PT(x, cy - r * math.cos(a), cz + r * math.sin(a)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    cols = [col] * n
    faces.append(tuple(range(n - 1, -1, -1)))
    cols.append(cap_col or col)
    faces.append(tuple(range(n, 2 * n)))
    cols.append(cap_col or col)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_cyl_y(part, cx, y0, y1, cz, r0, r1, col, n=12, cap_bot=None, cap_top=None, ang_offset=0.0):
    verts = []
    for y, r in ((y0, r0), (y1, r1)):
        for i in range(n):
            a = 2.0 * math.pi * i / n + ang_offset
            verts.append(PT(cx + r * math.cos(a), y, cz + r * math.sin(a)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    cols = [col] * n
    faces.append(tuple(range(n - 1, -1, -1)))
    cols.append(cap_bot or col)
    faces.append(tuple(range(n, 2 * n)))
    cols.append(cap_top or col)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_cyl_z(part, cx, cy, z0, z1, r, col, n=12, cap_col=None):
    add_rod(part, (cx, cy, z0), (cx, cy, z1), r, r, col, n=n, cap_col=cap_col)


def add_rod(part, a, b, r0, r1, col, n=8, cap_col=None):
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
    cols = [col] * n
    faces.append(tuple(range(n - 1, -1, -1)))
    cols.append(cap_col or col)
    faces.append(tuple(range(n, 2 * n)))
    cols.append(cap_col or col)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_tube_path(part, pts, r, col, n=6, cap_col=None):
    """Ko'p nuqtali silliq yopiq trubka."""
    if len(pts) < 2:
        return
    pv = [Vector(p) for p in pts]
    rings = []
    for i, P in enumerate(pv):
        if i == 0:
            u = (pv[1] - pv[0]).normalized()
        elif i == len(pv) - 1:
            u = (pv[-1] - pv[-2]).normalized()
        else:
            d1 = (pv[i] - pv[i - 1]).normalized()
            d2 = (pv[i + 1] - pv[i]).normalized()
            s = d1 + d2
            u = s.normalized() if s.length > 1e-4 else d1
        ref = Vector((0, 1, 0)) if abs(u.y) < 0.9 else Vector((1, 0, 0))
        t1 = u.cross(ref).normalized()
        t2 = u.cross(t1).normalized()
        if i > 0:
            prev_t1 = rings[-1][1]
            # Parallel transport style alignment to prevent twisting
            proj = prev_t1 - u * prev_t1.dot(u)
            if proj.length > 1e-4:
                t1 = proj.normalized()
                t2 = u.cross(t1).normalized()
        ring = [tuple(P + (t1 * math.cos(2.0 * math.pi * k / n) + t2 * math.sin(2.0 * math.pi * k / n)) * r) for k in range(n)]
        rings.append((ring, t1))
    add_loft_sections(part, [r_[0] for r_ in rings], col, col_cap0=cap_col or col, col_cap1=cap_col or col)


def add_lathe_closed(part, cx, cz, profile, n=12, bot_col=None, top_col=None, ang_offset=0.0):
    """profile: [(y, r, col), ...]. r > 0 bo'lsin."""
    verts = []
    for y, r, _ in profile:
        for i in range(n):
            a = 2.0 * math.pi * i / n + ang_offset
            verts.append(PT(cx + r * math.cos(a), y, cz + r * math.sin(a)))
    faces, cols = [], []
    for ri in range(len(profile) - 1):
        a, b = ri * n, (ri + 1) * n
        c = profile[ri][2]
        for i in range(n):
            j = (i + 1) % n
            faces.append((a + i, a + j, b + j, b + i))
            cols.append(c)
    faces.append(tuple(range(n - 1, -1, -1)))
    cols.append(bot_col or profile[0][2])
    ts = (len(profile) - 1) * n
    faces.append(tuple(range(ts, ts + n)))
    cols.append(top_col or profile[-1][2])
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_loft_sections(part, rings, col_side, col_cap0=None, col_cap1=None):
    m = len(rings[0])
    verts = [PT(*p) for ring in rings for p in ring]
    faces, cols = [], []
    for ri in range(len(rings) - 1):
        a, b = ri * m, (ri + 1) * m
        cr = col_side[ri] if isinstance(col_side, list) else col_side
        for i in range(m):
            j = (i + 1) % m
            faces.append((a + i, a + j, b + j, b + i))
            cols.append(cr[i] if isinstance(cr, list) else cr)
    faces.append(tuple(range(m - 1, -1, -1)))
    cols.append(col_cap0 if col_cap0 is not None else (col_side[0] if isinstance(col_side, list) else col_side))
    last = (len(rings) - 1) * m
    faces.append(tuple(range(last, last + m)))
    cols.append(col_cap1 if col_cap1 is not None else (col_side[-1] if isinstance(col_side, list) else col_side))
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_shell_grid(part, grid_top, grid_bot, col_top, col_bot, col_side):
    nr, nc = len(grid_top), len(grid_top[0])
    verts = [PT(*grid_top[r][c]) for r in range(nr) for c in range(nc)]
    off = nr * nc
    verts.extend(PT(*grid_bot[r][c]) for r in range(nr) for c in range(nc))
    idx = lambda r, c: r * nc + c
    faces, cols = [], []
    for r in range(nr - 1):
        for c in range(nc - 1):
            a, b, d, e = idx(r, c), idx(r, c + 1), idx(r + 1, c + 1), idx(r + 1, c)
            faces.append((a, b, d, e))
            cols.append(col_top[r][c] if isinstance(col_top, list) else col_top)
            faces.append((off + a, off + e, off + d, off + b))
            cols.append(col_bot[r][c] if isinstance(col_bot, list) else col_bot)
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


def add_torus_wheel_x(part, cx, cy, cz, R_outer, r_tube, col, n_maj=20, n_min=6):
    """X o'qiga perpendikulyar halqasimon g'ildirak (shina yoki tutqich halqasi)."""
    Rm = R_outer - r_tube
    verts = []
    for i in range(n_maj):
        a = 2.0 * math.pi * i / n_maj
        ca, sa = math.cos(a), math.sin(a)
        for j in range(n_min):
            b = 2.0 * math.pi * j / n_min
            cb, sb = math.cos(b), math.sin(b)
            rr = Rm + r_tube * cb
            verts.append(PT(cx + r_tube * sb, cy + rr * ca, cz + rr * sa))
    faces = []
    for i in range(n_maj):
        inext = (i + 1) % n_maj
        for j in range(n_min):
            jnext = (j + 1) % n_min
            faces.append((i * n_min + j, inext * n_min + j, inext * n_min + jnext, i * n_min + jnext))
    _finalize_bm(part, verts, faces, col, closed=True)


def add_caster(part, cx, cz, wheel_r=0.032, fork_h=0.068, wheel_col=DARK_RUBBER, fork_col=B_STEEL_DK, detailed=True):
    """Pastki nuqtasi y = 0.000 bo'lgan g'ildirakcha (taglik fork tepasi y = fork_h)."""
    add_cyl_x(part, cx, wheel_r, cz, wheel_r, 0.024, wheel_col, n=8 if detailed else 6, cap_col=fork_col)
    if detailed:
        add_box(part, cx, wheel_r + 0.020, cz, 0.036, 0.036, 0.036, fork_col)
        add_cyl_y(part, cx, wheel_r + 0.034, fork_h, cz, 0.012, 0.012, fork_col, n=6)
    else:
        add_box_bounds(part, cx - 0.016, cx + 0.016, wheel_r + 0.012, fork_h, cz - 0.016, cz + 0.016, fork_col)


def add_five_star_base(part, r_outer, hub_y0, hub_y1, leg_col=DARK_BLK, hub_col=DARK_TRIM, caster_r=0.028, arms=5):
    """4 yoki 5 qirrali g'ildirakli tibbiy/ofis taglik (pastki nuqta y = 0.000, kengligi ~2*r_outer)."""
    if arms == 4:
        arm_r = (r_outer - 0.016) / 0.7071
        ang0 = math.pi * 0.25
    else:
        arm_r = (r_outer - caster_r * 0.65) / 0.951
        ang0 = math.pi * 0.5
    add_cyl_y(part, 0.0, hub_y0, hub_y1, 0.0, 0.042, 0.036, hub_col, n=6 if arms == 5 else 4)
    for k in range(arms):
        a = 2.0 * math.pi * k / arms + ang0
        wx = math.cos(a) * arm_r
        wz = math.sin(a) * arm_r
        add_caster(part, wx, wz, wheel_r=caster_r, fork_h=caster_r * 2.0 + 0.018,
                   wheel_col=DARK_RUBBER, fork_col=hub_col, detailed=False)
        add_rod(part, (math.cos(a) * 0.028, hub_y0 + 0.024, math.sin(a) * 0.028),
                (wx, caster_r * 2.0 + 0.016, wz), 0.016, 0.013, leg_col, n=4)


def add_pill_bottle(part, cx, y0, cz, r, h, body_col, cap_col, label_col=None, n=6):
    add_cyl_y(part, cx, y0, y0 + h * 0.78, cz, r, r, body_col, n=n)
    if label_col is not None:
        add_cyl_y(part, cx, y0 + h * 0.22, y0 + h * 0.58, cz, r + 0.006, r + 0.006, label_col, n=n)
    add_cyl_y(part, cx, y0 + h * 0.78, y0 + h, cz, r * 0.80, r * 0.80, cap_col, n=n)


def add_pillow(part, cx, y0, cz, wx, h, wz, col_top, col_side, rx=0.0):
    """Yumshoq yostiq (pastki nuqta taxminan y0)."""
    rot = Euler((rx, 0.0, 0.0), 'XYZ').to_matrix()
    def make_ring(dy, rx_, rz_, n=10):
        pts = []
        for i in range(n):
            a = 2.0 * math.pi * i / n
            ca, sa = math.cos(a), math.sin(a)
            px = math.copysign(abs(ca) ** 0.72, ca) * rx_
            pz = math.copysign(abs(sa) ** 0.72, sa) * rz_
            pts.append(tuple(rot @ Vector((px, dy, pz)) + Vector((cx, y0 + h * 0.5, cz))))
        return pts
    rings = [
        make_ring(-h * 0.50, wx * 0.36, wz * 0.36),
        make_ring(-h * 0.22, wx * 0.50, wz * 0.50),
        make_ring( h * 0.22, wx * 0.49, wz * 0.49),
        make_ring( h * 0.50, wx * 0.30, wz * 0.30),
    ]
    add_loft_sections(part, rings, [col_side, col_side, lerp_c(col_side, col_top, 0.6)],
                      col_cap0=col_side, col_cap1=col_top)


# =====================================================================
# A) QABULXONA (5 model)
# =====================================================================
def build_qabul_stoli():
    """qabul_stoli [N][B] - 2.40 x 1.12 x 0.80 m, <= 900 tris."""
    p = Part('qabul_stoli')
    nur = Part('qabul_stoli_nur')

    # Pastki qora sokol (bo'yalmaydi)
    add_box_bounds(p, -1.16, 1.16, 0.000, 0.080, -0.36, 0.35, DARK_BLK)

    # [B] Oldingi asosiy fasad paneli (+Z ga qaragan, bo'yaladi!)
    add_box_bounds(p, -1.14, 1.14, 0.080, 1.070, 0.14, 0.37, PAINT_WHT,
                   front_col=PAINT_WHT, side_col=PAINT_LT, back_col=PAINT_MID,
                   top_col=PAINT_LT, bot_col=PAINT_DK)
    # [B] Fasad bo'rtma dekor qatlamlari (>= 6 mm farq -> miltillamaydi)
    add_box_bounds(p, -1.04, 1.04, 0.200, 0.900, 0.376, 0.386, PAINT_LT,
                   front_col=PAINT_LT, side_col=PAINT_MID, top_col=PAINT_WHT, bot_col=PAINT_DK)
    add_box_bounds(p, -0.88, 0.88, 0.320, 0.820, 0.392, 0.400, PAINT_WHT,
                   front_col=PAINT_WHT, side_col=PAINT_LT, top_col=PAINT_WHT, bot_col=PAINT_MID)

    # [N] Old paneldagi ingichka yorug' LED chiziq (+Z, 7 mm tashqarida -> 0.400 dan oshmasligi uchun yuqori qismda)
    add_box_bounds(p, -1.02, 1.02, 0.955, 0.995, 0.376, 0.386, DARK_TRIM)
    add_box_bounds(nur, -0.98, 0.98, 0.964, 0.986, 0.392, 0.398, NUR_LED_SOFT)

    # Yon eman yog'och devorlari (x = ±1.200 -> eni aniq 2.400)
    for sx in (-1.0, 1.0):
        x0, x1 = (1.14, 1.20) if sx > 0 else (-1.20, -1.14)
        add_box_bounds(p, x0, x1, 0.000, 1.080, -0.400, 0.390, OAK_MID, top_col=OAK_TOP, front_col=OAK_TOP)
    # Yuqori tashrif peshtaxtasi (eman yog'och, y = 1.07..1.12, z = 0.14..0.40)
    add_box_bounds(p, -1.20, 1.20, 1.070, 1.120, 0.14, 0.400, OAK_DK,
                   top_col=OAK_TOP, front_col=OAK_TOP, side_col=OAK_MID)

    # Xodim ish stoli (-Z tomonda, y = 0.72..0.75)
    add_box_bounds(p, -1.14, 1.14, 0.715, 0.750, -0.400, 0.14, OAK_MID, top_col=OAK_TOP, bot_col=OAK_DK)
    # Ichki tortma bloklari (chap va o'ng, -Z ga qaraydi)
    for sx in (-0.86, 0.86):
        add_box_bounds(p, sx - 0.24, sx + 0.24, 0.080, 0.715, -0.35, 0.14, OAK_DK, back_col=OAK_MID)
        for dy in (0.20, 0.40, 0.59):
            add_box_bounds(p, sx - 0.21, sx + 0.21, dy - 0.08, dy + 0.08, -0.365, -0.356, OAK_MID)
            add_box_bounds(p, sx - 0.07, sx + 0.07, dy - 0.01, dy + 0.01, -0.378, -0.371, B_STEEL_LT)

    # Stol ustidagi monitor (xodimga, -Z ga qaragan)
    mx, mz = -0.32, -0.04
    add_box_bounds(p, mx - 0.10, mx + 0.10, 0.750, 0.766, mz - 0.08, mz + 0.08, DARK_BLK)
    add_box_bounds(p, mx - 0.03, mx + 0.03, 0.766, 0.880, mz + 0.01, mz + 0.05, DARK_TRIM)
    add_box_bounds(p, mx - 0.25, mx + 0.25, 0.860, 1.100, mz - 0.01, mz + 0.025, DARK_BLK)
    # Monitor ekrani (_nur, -Z ga qaraydi)
    add_box_bounds(nur, mx - 0.225, mx + 0.225, 0.882, 1.078, mz - 0.022, mz - 0.016, NUR_SCR_CYAN)
    # Klaviatura (xodim -Z tomonida)
    add_box_bounds(p, mx - 0.20, mx + 0.20, 0.750, 0.768, -0.30, -0.16, DARK_TRIM)

    # Telefon (stol ustida, xodim uchun)
    px, pz = 0.28, -0.12
    add_box_bounds(p, px - 0.085, px + 0.085, 0.750, 0.805, pz - 0.095, pz + 0.085, DARK_BLK, top_col=DARK_TRIM)
    add_box_bounds(p, px - 0.035, px + 0.035, 0.805, 0.838, pz - 0.085, pz + 0.075, DARK_TRIM)

    # Qog'ozlar va tibbiy jildlar (bo'yalmaydigan krem/moviy ranglarda)
    add_box_bounds(p, 0.56, 0.80, 0.750, 0.766, -0.26, 0.04, MED_TEAL)
    add_box_bounds(p, 0.59, 0.79, 0.772, 0.784, -0.24, 0.02, B_IVORY)
    add_box_bounds(p, -0.92, -0.68, 0.750, 0.772, -0.22, 0.06, B_IVORY_SH)
    add_box_bounds(p, -0.89, -0.69, 0.778, 0.792, -0.20, 0.04, MED_AQUA)

    return p, nur


def build_kutish_qator():
    """kutish_qator - 1.80 x 0.82 x 0.60 m, <= 500 tris. 3 ta ulangan o'rindiq, o'rindiq y = 0.45."""
    p = Part('kutish_qator')
    # 2 ta metall T-oyoq (z = -0.30..0.30)
    for sx in (-0.64, 0.64):
        add_box_bounds(p, sx - 0.028, sx + 0.028, 0.000, 0.022, -0.300, -0.210, DARK_RUBBER)
        add_box_bounds(p, sx - 0.028, sx + 0.028, 0.000, 0.022, 0.210, 0.300, DARK_RUBBER)
        add_box_bounds(p, sx - 0.025, sx + 0.025, 0.022, 0.068, -0.280, 0.280, STEEL_DK)
        add_box_bounds(p, sx - 0.025, sx + 0.025, 0.068, 0.355, -0.040, 0.040, STEEL_DK)
    # Markaziy po'lat ko'ndalang to'sin
    add_box_bounds(p, -0.84, 0.84, 0.340, 0.398, -0.045, 0.045, STEEL_DK, top_col=STEEL)

    # 3 ta ulangan o'rindiq (o'rindiq tepasi aniq y = 0.450, suyanchiq tepasi y = 0.820)
    seat_xs = (-0.56, 0.0, 0.56)
    for cx in seat_xs:
        # Kronshteyn
        add_box_bounds(p, cx - 0.04, cx + 0.04, 0.398, 0.415, -0.18, 0.18, STEEL_DK)
        # O'rindiq yostig'i (moviy)
        add_chamfer_box(p, cx, 0.425, 0.055, 0.500, 0.050, 0.450, 0.024, 0.012,
                        col_top=MED_TEAL_LT, col_side=MED_TEAL, col_bot=MED_TEAL_DK)
        # Suyanchiq tayanchi
        add_rod(p, (cx - 0.12, 0.415, -0.14), (cx - 0.12, 0.580, -0.25), 0.014, 0.014, STEEL_DK, n=4)
        add_rod(p, (cx + 0.12, 0.415, -0.14), (cx + 0.12, 0.580, -0.25), 0.014, 0.014, STEEL_DK, n=4)
        # Suyanchiq (y = 0.50..0.82, orqasi -Z ga qaraydi)
        add_chamfer_box(p, cx, 0.655, -0.245, 0.500, 0.330, 0.056, 0.024, 0.016,
                        col_top=MED_TEAL_LT, col_side=MED_TEAL, col_bot=MED_TEAL_DK, rx=-0.12)

    # Chekka metall tirsak qo'ygichlar (x = ±0.900 -> eni aniq 1.800)
    for sx in (-1.0, 1.0):
        ax = sx * 0.876
        add_box_bounds(p, ax - 0.024, ax + 0.024, 0.398, 0.600, -0.14, -0.09, STEEL)
        add_box_bounds(p, ax - 0.024, ax + 0.024, 0.398, 0.600, 0.12, 0.17, STEEL)
        add_box_bounds(p, ax - 0.024, ax + 0.024, 0.600, 0.628, -0.17, 0.21, STEEL_HI, top_col=MED_TEAL_DK)
    return p


def build_navbat_apparati():
    """navbat_apparati [N] - 0.45 x 1.40 x 0.40 m, <= 350 tris."""
    p = Part('navbat_apparati')
    nur = Part('navbat_apparati_nur')

    # Og'ir po'lat taglik (0.45 x 0.40)
    add_box_bounds(p, -0.225, 0.225, 0.000, 0.042, -0.200, 0.200, STEEL_DK, top_col=STEEL)
    # Korpus ustuni (oq + moviy yon chiziq)
    add_box_bounds(p, -0.175, 0.175, 0.042, 1.000, -0.135, 0.135, WHT, side_col=OFFW, back_col=OFFW_DK)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.176, 0.194) if sx > 0 else (-0.194, -0.176)
        add_box_bounds(p, x0, x1, 0.080, 0.960, -0.085, 0.085, MED_TEAL)
    # Chipta chiqish uyasi (+Z) va oq qog'oz chipta
    add_box_bounds(p, -0.095, 0.095, 0.785, 0.855, 0.141, 0.168, DARK_BLK)
    add_box_bounds(p, -0.042, 0.042, 0.768, 0.822, 0.168, 0.190, WHT, rx=0.65)
    # Yuqori qiya ekran boshi (y = 1.00..1.40, oldi +Z)
    head_yz = [
        (1.000, -0.140),
        (1.400, -0.160),
        (1.400,  0.040),
        (1.000,  0.180),
    ]
    add_prism_x(p, head_yz, -0.205, 0.205, WHT, cap_col=MED_TEAL)
    # Qora ramka va ekran qisqichlari
    bezel_pts = [
        (1.035, 0.162),
        (1.365, 0.048),
        (1.365, 0.064),
        (1.035, 0.178),
    ]
    add_prism_x(p, bezel_pts, -0.178, 0.178, DARK_BLK, cap_col=DARK_BLK)
    # _nur: yorug' sensor ekran (qiya yuzada, ramkadan 6 mm tashqarida)
    scr_pts = [
        (1.058, 0.172),
        (1.342, 0.075),
        (1.342, 0.081),
        (1.058, 0.178),
    ]
    add_prism_x(nur, scr_pts, -0.156, 0.156, NUR_SCR_CYAN, cap_col=NUR_SCR_CYAN)
    # Ekrandagi yozuvsiz tugma-bloklar (rangli bloklar, >= 6 mm tashqarida)
    for bi, (t0, t1, bc) in enumerate(((0.16, 0.36, MED_TEAL), (0.44, 0.64, MED_BLUE), (0.72, 0.88, MED_MINT_DK))):
        ya = 1.058 + (1.342 - 1.058) * t0
        yb = 1.058 + (1.342 - 1.058) * t1
        za = 0.178 + (0.081 - 0.178) * t0 + 0.006
        zb = 0.178 + (0.081 - 0.178) * t1 + 0.006
        add_prism_x(nur, [(ya, za), (yb, zb), (yb, zb + 0.006), (ya, za + 0.006)], -0.125, 0.125, bc, cap_col=bc)
    return p, nur


def build_tablo():
    """tablo [N] - 1.20 x 0.50 x 0.08 m, <= 120 tris. Nol nuqta: pastki cheti o'rtasi, orqasi z = 0."""
    p = Part('tablo')
    nur = Part('tablo_nur')
    # Orqa korpus (z = 0.000..0.062)
    add_box_bounds(p, -0.600, 0.600, 0.000, 0.500, 0.000, 0.062, DARK_BLK, side_col=STEEL_DK)
    # 4 ta oldingi ramka (z = 0.062..0.080)
    add_box_bounds(p, -0.600, 0.600, 0.462, 0.500, 0.062, 0.080, STEEL_DK, front_col=DARK_TRIM)
    add_box_bounds(p, -0.600, 0.600, 0.000, 0.038, 0.062, 0.080, STEEL_DK, front_col=DARK_TRIM)
    add_box_bounds(p, -0.600, -0.562, 0.038, 0.462, 0.062, 0.080, STEEL_DK, front_col=DARK_TRIM)
    add_box_bounds(p, 0.562, 0.600, 0.038, 0.462, 0.062, 0.080, STEEL_DK, front_col=DARK_TRIM)
    # _nur: yozuvsiz to'q ko'k ekran (z = 0.068..0.074 -> orqa korpusdan 6 mm tashqarida)
    add_box_bounds(nur, -0.556, 0.556, 0.044, 0.456, 0.068, 0.074, NUR_SCR_BLUE)
    return p, nur


def build_suv_kuler():
    """suv_kuler - 0.34 x 1.30 x 0.34 m, <= 350 tris."""
    p = Part('suv_kuler')
    # Pastki taglik va korpus
    add_box_bounds(p, -0.170, 0.170, 0.000, 0.036, -0.170, 0.170, STEEL_DK)
    add_box_bounds(p, -0.165, 0.165, 0.036, 0.560, -0.165, 0.165, WHT, side_col=OFFW, back_col=OFFW_DK)
    # Tomchi tutuvchi tokcha o'yig'i (+Z)
    add_box_bounds(p, -0.165, 0.165, 0.560, 0.785, -0.165, 0.055, WHT, side_col=OFFW, front_col=MED_MINT)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.125, 0.165) if sx > 0 else (-0.165, -0.125)
        add_box_bounds(p, x0, x1, 0.560, 0.785, 0.055, 0.165, WHT)
    # Tomchi lagan panjarasi
    add_box_bounds(p, -0.120, 0.120, 0.560, 0.592, 0.056, 0.162, DARK_TRIM, top_col=STEEL_DK)
    # Yuqori qism (y = 0.785..0.920)
    add_box_bounds(p, -0.165, 0.165, 0.785, 0.920, -0.165, 0.165, WHT, top_col=OFFW, front_col=MED_TEAL)
    # Ikkita jo'mrak (ko'k sovuq, iliq to'q sariq)
    for sx, tc in ((-0.055, MED_BLUE), (0.055, C(0xe05838))):
        add_box_bounds(p, sx - 0.022, sx + 0.022, 0.735, 0.784, 0.075, 0.130, tc)
        add_cyl_y(p, sx, 0.708, 0.735, 0.115, 0.010, 0.010, WHT, n=6)
    # Ko'k 19L suv idishi (y = 0.920..1.300, qovurg'ali)
    add_lathe_closed(p, 0.0, 0.0, [
        (0.920, 0.068, MED_TEAL),
        (0.960, 0.068, WATER_BLUE),
        (1.010, 0.134, WATER_BLUE),
        (1.075, 0.136, WATER_BLUE_LT),
        (1.105, 0.124, WATER_BLUE),
        (1.165, 0.136, WATER_BLUE_LT),
        (1.265, 0.132, WATER_BLUE),
        (1.300, 0.098, WATER_BLUE_LT),
    ], n=10, bot_col=MED_TEAL_DK, top_col=WATER_BLUE_LT)
    return p


# =====================================================================
# B) SHIFOKOR XONASI (7 model)
# =====================================================================
def build_shifokor_stoli():
    """shifokor_stoli [N] - 1.40 x 1.15 x 0.70 m, <= 700 tris. Usti y = 0.75, shifokor -Z tomonda."""
    p = Part('shifokor_stoli')
    nur = Part('shifokor_stoli_nur')

    # Chap tomonda po'lat oyoq ramkasi
    add_box_bounds(p, -0.665, -0.615, 0.000, 0.024, -0.320, 0.320, DARK_RUBBER)
    add_box_bounds(p, -0.660, -0.620, 0.024, 0.710, -0.300, -0.250, STEEL_DK)
    add_box_bounds(p, -0.660, -0.620, 0.024, 0.710, 0.250, 0.300, STEEL_DK)
    add_box_bounds(p, -0.660, -0.620, 0.650, 0.710, -0.250, 0.250, STEEL_DK)
    # O'ng tomonda 3 tortmali tumba (tortmalar shifokorga, -Z ga qaraydi)
    add_box_bounds(p, 0.240, 0.660, 0.000, 0.045, -0.310, 0.310, DARK_BLK)
    add_box_bounds(p, 0.230, 0.670, 0.045, 0.710, -0.320, 0.320, WHT, side_col=OFFW, front_col=WHT)
    for dy in (0.16, 0.38, 0.59):
        add_box_bounds(p, 0.255, 0.645, dy - 0.09, dy + 0.09, -0.336, -0.326, OFFW)
        add_box_bounds(p, 0.390, 0.510, dy - 0.012, dy + 0.012, -0.348, -0.341, STEEL_DK)
    # Old ekran paneli (bemor +Z tomoni)
    add_box_bounds(p, -0.620, 0.230, 0.280, 0.710, 0.250, 0.285, OFFW, front_col=MED_TEAL_LT)
    # Stol usti (aniq 1.400 x 0.700, tepasi y = 0.750)
    add_box_bounds(p, -0.700, 0.700, 0.710, 0.750, -0.350, 0.350, OAK_DK, top_col=OAK_TOP, side_col=OAK_MID)

    # Monitor (ekrani shifokorga, -Z ga qaraydi; tepasi y = 1.150)
    mx, mz = -0.14, 0.14
    add_box_bounds(p, mx - 0.11, mx + 0.11, 0.750, 0.768, mz - 0.09, mz + 0.09, DARK_BLK)
    add_box_bounds(p, mx - 0.03, mx + 0.03, 0.768, 0.890, mz + 0.02, mz + 0.055, DARK_TRIM)
    add_box_bounds(p, mx - 0.27, mx + 0.27, 0.870, 1.150, mz - 0.01, mz + 0.028, DARK_BLK)
    add_box_bounds(nur, mx - 0.245, mx + 0.245, 0.895, 1.125, mz - 0.022, mz - 0.016, NUR_SCR_CYAN)
    # Klaviatura va sichqoncha (-Z tomonda)
    add_box_bounds(p, mx - 0.21, mx + 0.21, 0.750, 0.768, -0.22, -0.07, DARK_TRIM)
    add_box_bounds(p, mx + 0.26, mx + 0.32, 0.750, 0.778, -0.18, -0.09, DARK_BLK)

    # Tibbiy qog'oz jild va ruchka (o'ng tomonda)
    add_box_bounds(p, 0.28, 0.56, 0.750, 0.766, -0.24, 0.10, MED_TEAL)
    add_box_bounds(p, 0.31, 0.53, 0.772, 0.780, -0.21, 0.07, WHT)
    add_rod(p, (0.58, 0.758, -0.16), (0.61, 0.758, -0.01), 0.006, 0.006, MED_BLUE, n=6)

    # Stetoskop (chap tomonda, tanib olinadigan yumaloq quloqlik va qora shlang)
    add_cyl_y(p, -0.44, 0.750, 0.768, -0.10, 0.028, 0.024, STEEL_HI, n=10)
    add_cyl_y(p, -0.44, 0.770, 0.778, -0.10, 0.018, 0.018, DARK_BLK, n=8)
    tube_pts = [
        (-0.44, 0.758, -0.07), (-0.50, 0.758, 0.01), (-0.56, 0.758, 0.10),
        (-0.50, 0.758, 0.18), (-0.38, 0.758, 0.16), (-0.34, 0.758, 0.08),
    ]
    add_tube_path(p, tube_pts, 0.008, DARK_BLK, n=5)
    add_rod(p, (-0.34, 0.758, 0.08), (-0.30, 0.762, -0.04), 0.005, 0.005, STEEL_HI, n=5)
    add_rod(p, (-0.34, 0.758, 0.08), (-0.25, 0.762, 0.02), 0.005, 0.005, STEEL_HI, n=5)
    add_cyl_y(p, -0.30, 0.754, 0.770, -0.045, 0.010, 0.010, DARK_BLK, n=6)
    add_cyl_y(p, -0.245, 0.754, 0.770, 0.025, 0.010, 0.010, DARK_BLK, n=6)
    return p, nur


def build_shifokor_kursi():
    """shifokor_kursi [B] - 0.62 x 1.05 x 0.62 m, <= 500 tris. O'rindig'i y = 0.48."""
    p = Part('shifokor_kursi')
    # 5 qirrali g'ildirakli ofis tagligi (eni 0.62)
    add_five_star_base(p, 0.310, 0.095, 0.155, leg_col=DARK_BLK, hub_col=DARK_TRIM, caster_r=0.028)
    # Pnevmatik silindr va mexanizm
    add_cyl_y(p, 0.0, 0.155, 0.385, 0.0, 0.026, 0.026, DARK_BLK, n=6)
    add_box_bounds(p, -0.10, 0.10, 0.385, 0.415, -0.10, 0.10, DARK_TRIM)
    # [B] O'rindiq yostig'i (tepa y = 0.480)
    add_chamfer_box(p, 0.0, 0.448, 0.025, 0.480, 0.064, 0.460, 0.032, 0.016,
                    col_top=PAINT_WHT, col_side=PAINT_LT, col_bot=PAINT_DK)
    # Tirsak qo'ygichlar (bo'yalmaydi: DARK_BLK/DARK_TRIM)
    for sx in (-1.0, 1.0):
        ax = sx * 0.258
        add_rod(p, (sx * 0.18, 0.40, 0.02), (ax, 0.42, 0.02), 0.016, 0.016, DARK_TRIM, n=4)
        add_box_bounds(p, ax - 0.022, ax + 0.022, 0.42, 0.65, -0.02, 0.04, DARK_BLK)
        add_box_bounds(p, ax - 0.035, ax + 0.035, 0.65, 0.682, -0.13, 0.15, DARK_TRIM, top_col=DARK_BLK)
    # Suyanchiq metall umurtqasi (-Z tomonda)
    add_rod(p, (0.0, 0.398, -0.09), (0.0, 0.460, -0.245), 0.022, 0.020, DARK_BLK, n=4)
    add_rod(p, (0.0, 0.460, -0.245), (0.0, 0.800, -0.275), 0.020, 0.018, DARK_BLK, n=4)
    # [B] Suyanchiq yostig'i (tepa y = 1.050, orqa z >= -0.310)
    add_chamfer_box(p, 0.0, 0.820, -0.240, 0.450, 0.460, 0.068, 0.032, 0.024,
                    col_top=PAINT_LT, col_side=PAINT_MID, col_bot=PAINT_DK, rx=-0.06)
    return p


def build_kushetka():
    """kushetka [B] - 0.70 x 0.95 x 1.90 m, <= 400 tris. Yotish joyi y = 0.60, boshi (-Z) ko'tarilgan."""
    p = Part('kushetka')
    # Po'lat ramka va 4 oyoq (bo'yalmaydi: B_STEEL / DARK_RUBBER)
    for sx in (-0.31, 0.31):
        for sz in (-0.84, 0.84):
            add_cyl_y(p, sx, 0.000, 0.030, sz, 0.028, 0.026, DARK_RUBBER, n=8)
            add_cyl_y(p, sx, 0.030, 0.500, sz, 0.022, 0.022, B_STEEL, n=8)
        # Uzun yon balkalar
        add_box_bounds(p, sx - 0.022, sx + 0.022, 0.470, 0.515, -0.84, 0.84, B_STEEL)
        # Pastki mustahkamlovchi chiziq
        add_box_bounds(p, sx - 0.015, sx + 0.015, 0.160, 0.195, -0.84, 0.84, B_STEEL_DK)
    for sz in (-0.84, 0.84):
        add_box_bounds(p, -0.31, 0.31, 0.470, 0.515, sz - 0.022, sz + 0.022, B_STEEL)
        add_box_bounds(p, -0.31, 0.31, 0.160, 0.195, sz - 0.015, sz + 0.015, B_STEEL_DK)

    # [B] Gorizontal yotish matras qismi (z = -0.31..0.95, tepasi aniq y = 0.600)
    add_chamfer_box(p, 0.0, 0.556, 0.320, 0.700, 0.088, 1.260, 0.026, 0.016,
                    col_top=PAINT_WHT, col_side=PAINT_LT, col_bot=PAINT_DK)
    # [B] Bosh tomoni ko'tarilgan (-Z, z = -0.950..-0.310, tepasi y = 0.950)
    head_yz = [
        (0.512, -0.310),
        (0.598, -0.310),
        (0.950, -0.900),
        (0.892, -0.950),
    ]
    add_prism_x(p, head_yz, -0.350, 0.350, PAINT_WHT, cap_col=PAINT_LT)
    # Ko'tarilgan bosh tomoni tayanchi (po'lat kronshteyn)
    for sx in (-0.24, 0.24):
        add_rod(p, (sx, 0.505, -0.56), (sx, 0.780, -0.78), 0.016, 0.016, B_STEEL_DK, n=6)
    return p


def build_dori_shkafi():
    """dori_shkafi - 0.90 x 1.90 x 0.42 m, <= 800 tris. Eshik o'rni ochiq, ichida dori qutilari va idishlar."""
    p = Part('dori_shkafi')
    # 4 ta oyoq (y = 0..0.08)
    for sx in (-0.41, 0.41):
        for sz in (-0.17, 0.17):
            add_cyl_y(p, sx, 0.000, 0.080, sz, 0.024, 0.028, STEEL_DK, n=6)
    # Pastki yopiq metall bo'lim (y = 0.08..0.76)
    add_box_bounds(p, -0.450, 0.450, 0.080, 0.760, -0.210, 0.188, WHT, side_col=OFFW, back_col=OFFW_DK)
    # Ikki tabaqali pastki eshik va tutqichlar (z <= 0.210)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.008, 0.435) if sx > 0 else (-0.435, -0.008)
        add_box_bounds(p, x0, x1, 0.105, 0.735, 0.194, 0.202, OFFW, front_col=WHT)
        hx = sx * 0.045
        add_box_bounds(p, hx - 0.010, hx + 0.010, 0.480, 0.620, 0.202, 0.210, STEEL_DK)

    # Yuqori ochiq qism (orqa, chap, o'ng, tepa devorlar; OLD TOMON OCHIQ — oyna yo'q!)
    add_box_bounds(p, -0.450, 0.450, 0.760, 1.900, -0.210, -0.175, OFFW_DK, front_col=OFFW)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.415, 0.450) if sx > 0 else (-0.450, -0.415)
        add_box_bounds(p, x0, x1, 0.760, 1.900, -0.175, 0.210, WHT, side_col=OFFW)
    add_box_bounds(p, -0.415, 0.415, 1.855, 1.900, -0.175, 0.210, WHT, top_col=OFFW)
    # Ingichka tashqi eshik ramkasi (ichki bo'shliq to'liq ochiq!)
    add_box_bounds(p, -0.450, 0.450, 0.760, 0.790, 0.190, 0.210, MED_TEAL)
    add_box_bounds(p, -0.450, 0.450, 1.855, 1.885, 0.190, 0.210, MED_TEAL)
    add_box_bounds(p, -0.450, -0.422, 0.790, 1.855, 0.190, 0.210, MED_TEAL)
    add_box_bounds(p, 0.422, 0.450, 0.790, 1.855, 0.190, 0.210, MED_TEAL)

    # 3 ta tokcha (har birining oldida ingichka tutib turuvchi ramka/chiziq) + dorilar
    box_cols = [MED_TEAL, MED_BLUE, C(0xe26048), C(0x3ba86b), C(0xe6a832), MED_TEAL_LT]
    shelves = (1.03, 1.31, 1.59)
    for si, sy in enumerate(shelves):
        add_box_bounds(p, -0.414, 0.414, sy - 0.022, sy, -0.170, 0.180, OFFW, top_col=WHT)
        # Tokcha oldidagi ingichka himoya chizig'i
        add_box_bounds(p, -0.414, 0.414, sy + 0.012, sy + 0.026, 0.168, 0.182, STEEL)
        for bi in range(4):
            bx = -0.31 + bi * 0.205
            if (si + bi) % 2 == 0:
                bc = box_cols[(si * 3 + bi) % len(box_cols)]
                bh = 0.13 + ((si + bi) % 3) * 0.025
                add_box_bounds(p, bx - 0.072, bx + 0.072, sy, sy + bh, -0.05, 0.09, bc, top_col=WHT)
            else:
                bc = C(0x8a5228) if bi == 1 else MED_BLUE_LT
                cc = WHT if bi == 1 else MED_TEAL_DK
                add_pill_bottle(p, bx, sy, 0.01, 0.042, 0.155, bc, cc, label_col=None, n=6)
    # Pastki ichki tokcha (y = 0.76 da ham dorilar)
    for bi in range(4):
        bx = -0.30 + bi * 0.20
        bc = box_cols[(bi + 2) % len(box_cols)]
        add_box_bounds(p, bx - 0.068, bx + 0.068, 0.760, 0.900, -0.06, 0.06, bc, top_col=WHT)
    return p


def build_tarozi():
    """tarozi - 0.55 x 1.50 x 0.60 m, <= 350 tris. Bo'y o'lchagichli tibbiy tarozi."""
    p = Part('tarozi')
    # Platforma tagligi (old +Z ga chiqqan, eni 0.55, chuqurligi 0.60)
    add_box_bounds(p, -0.275, 0.275, 0.000, 0.088, -0.300, 0.300, WHT, side_col=OFFW)
    # Sirpanmaydigan to'q rezina gilamcha (platformadan 7 mm yuqorida)
    add_box_bounds(p, -0.230, 0.230, 0.094, 0.106, -0.140, 0.260, DARK_TRIM)
    # Orqa ustun (-Z tomonda)
    add_box_bounds(p, -0.052, 0.052, 0.088, 1.120, -0.285, -0.195, WHT, front_col=OFFW, side_col=STEEL)
    # Tarozi ko'rsatkich qutisi (y = 1.08..1.20)
    add_box_bounds(p, -0.165, 0.165, 1.080, 1.200, -0.295, -0.115, OFFW, top_col=WHT, front_col=MED_TEAL)
    # Dumaloq ko'rsatkich oynasi (+Z)
    add_cyl_z(p, 0.0, 1.140, -0.114, -0.100, 0.048, WHT, n=12)
    add_cyl_z(p, 0.0, 1.140, -0.099, -0.091, 0.036, MED_BLUE_LT, n=10)
    # Bo'y o'lchagich po'lat tayog'i (tepa y = 1.500)
    add_box_bounds(p, -0.018, 0.018, 1.200, 1.500, -0.268, -0.232, STEEL_HI)
    # Bo'y o'lchagich qisqichi va gorizontal tilchasi
    add_box_bounds(p, -0.032, 0.032, 1.445, 1.500, -0.278, -0.218, MED_TEAL)
    add_box_bounds(p, -0.022, 0.022, 1.460, 1.482, -0.218, 0.060, STEEL_HI, front_col=MED_TEAL)
    return p


def build_koz_jadvali():
    """koz_jadvali [N] - 0.60 x 0.85 x 0.10 m, <= 250 tris. Nol nuqta: pastki cheti o'rtasi, orqasi z = 0."""
    p = Part('koz_jadvali')
    nur = Part('koz_jadvali_nur')
    # Korpus (z = 0.000..0.078)
    add_box_bounds(p, -0.300, 0.300, 0.000, 0.850, 0.000, 0.078, OFFW, side_col=STEEL_DK, back_col=STEEL_DK)
    # Old ramka (z = 0.078..0.100)
    add_box_bounds(p, -0.300, 0.300, 0.816, 0.850, 0.078, 0.100, STEEL_DK, front_col=WHT)
    add_box_bounds(p, -0.300, 0.300, 0.000, 0.034, 0.078, 0.100, STEEL_DK, front_col=WHT)
    add_box_bounds(p, -0.300, -0.266, 0.034, 0.816, 0.078, 0.100, STEEL_DK, front_col=WHT)
    add_box_bounds(p, 0.266, 0.300, 0.034, 0.816, 0.078, 0.100, STEEL_DK, front_col=WHT)
    # _nur: yorug' oq fon (z = 0.084..0.090)
    add_box_bounds(nur, -0.262, 0.262, 0.038, 0.812, 0.084, 0.090, NUR_WHITE)

    # Harflar o'rniga kichrayib boruvchi qora geometrik shakllar (z = 0.096..0.100 -> fondan 6 mm tashqarida)
    # Xoch va yarim oy belgisi yo'q: faqat kvadrat, romb, uchburchak, chiziq!
    rows = [
        (0.69, 0.084, (-0.11, 0.11), 'sq'),
        (0.54, 0.064, (-0.15, 0.0, 0.15), 'dia'),
        (0.41, 0.048, (-0.14, 0.0, 0.14), 'tri'),
        (0.29, 0.036, (-0.14, 0.0, 0.14), 'sq'),
        (0.18, 0.026, (-0.12, 0.0, 0.12), 'bar'),
    ]
    for ry, sz, xs, kind in rows:
        for qx in xs:
            if kind == 'sq':
                add_box_bounds(p, qx - sz * 0.5, qx + sz * 0.5, ry - sz * 0.5, ry + sz * 0.5, 0.096, 0.100, DARK_BLK)
            elif kind == 'dia':
                r = sz * 0.58
                add_extruded_poly_z(p, [(qx, ry - r), (qx + r, ry), (qx, ry + r), (qx - r, ry)], 0.096, 0.100, DARK_BLK)
            elif kind == 'tri':
                r = sz * 0.55
                add_extruded_poly_z(p, [(qx - r, ry - r * 0.8), (qx + r, ry - r * 0.8), (qx, ry + r)], 0.096, 0.100, DARK_BLK)
            else:
                add_box_bounds(p, qx - sz * 0.65, qx + sz * 0.65, ry - sz * 0.25, ry + sz * 0.25, 0.096, 0.100, DARK_BLK)
    # Nozik yashil-moviy chiziqcha (optometrik ko'rsatkich chizig'i)
    add_box_bounds(p, -0.22, 0.22, 0.232, 0.242, 0.096, 0.100, MED_TEAL)
    return p, nur


def build_qol_yuvgich():
    """qol_yuvgich - 0.60 x 1.45 x 0.50 m, <= 450 tris. Jo'mrak, sovun idishi va tepasida oynacha."""
    p = Part('qol_yuvgich')
    # Pastki shkafcha (y = 0..0.74)
    add_box_bounds(p, -0.285, 0.285, 0.000, 0.055, -0.245, 0.215, STEEL_DK)
    add_box_bounds(p, -0.290, 0.290, 0.055, 0.740, -0.250, 0.230, WHT, side_col=OFFW, back_col=OFFW_DK)
    add_box_bounds(p, -0.265, -0.008, 0.080, 0.715, 0.236, 0.248, OFFW, front_col=MED_TEAL_LT)
    add_box_bounds(p, 0.008, 0.265, 0.080, 0.715, 0.236, 0.248, OFFW, front_col=MED_TEAL_LT)
    # Keramik chanoq chetlari (y = 0.74..0.85, o'rtasi chuqurlashtirilgan!)
    add_box_bounds(p, -0.300, 0.300, 0.740, 0.775, -0.250, 0.250, WHT)
    add_box_bounds(p, -0.300, 0.300, 0.775, 0.850, -0.250, -0.115, WHT)
    add_box_bounds(p, -0.300, 0.300, 0.775, 0.850, 0.175, 0.250, WHT)
    add_box_bounds(p, -0.300, -0.205, 0.775, 0.850, -0.115, 0.175, WHT)
    add_box_bounds(p, 0.205, 0.300, 0.775, 0.850, -0.115, 0.175, WHT)
    # Chanoq drenaj halqasi
    add_cyl_y(p, 0.0, 0.775, 0.784, 0.015, 0.032, 0.032, STEEL_DK, n=10)
    # Egilgan xrom jo'mrak
    add_cyl_y(p, 0.0, 0.850, 0.880, -0.175, 0.028, 0.022, STEEL_HI, n=8)
    add_tube_path(p, [(0.0, 0.875, -0.175), (0.0, 1.020, -0.175), (0.0, 1.055, -0.110),
                      (0.0, 1.040, -0.020), (0.0, 0.990, 0.005)], 0.013, STEEL_HI, n=6)
    # Sovun idishi (o'ng chetda)
    add_cyl_y(p, 0.185, 0.850, 0.955, -0.175, 0.034, 0.034, MED_TEAL_LT, n=8)
    add_cyl_y(p, 0.185, 0.955, 0.985, -0.175, 0.014, 0.014, WHT, n=6)
    add_box_bounds(p, 0.175, 0.195, 0.985, 1.002, -0.185, -0.130, WHT)
    # Devordagi oynacha (y = 1.04..1.45, -Z ga ulangan)
    add_box_bounds(p, -0.265, 0.265, 1.040, 1.450, -0.250, -0.215, STEEL_DK, front_col=STEEL)
    add_box_bounds(p, -0.235, 0.235, 1.070, 1.420, -0.209, -0.200, MIRROR_COL)
    # Orqa yupqa ustun/bog'lovchi (pastki qism va oyna bir butun ko'rinsin)
    add_box_bounds(p, -0.270, 0.270, 0.850, 1.040, -0.250, -0.228, OFFW)
    return p


# =====================================================================
# D) PALATA (6 model)
# =====================================================================
def build_palata_karavoti():
    """palata_karavoti [B] - 1.00 x 1.10 x 2.15 m, <= 1200 tris. Yotish joyi y = 0.62, boshi -Z, choyshabi [B]."""
    p = Part('palata_karavoti')
    # 4 ta tibbiy g'ildirak (y = 0.000..0.130, DARK_RUBBER / B_STEEL_DK)
    for sx in (-0.42, 0.42):
        for sz in (-0.94, 0.94):
            add_caster(p, sx, sz, wheel_r=0.056, fork_h=0.130, wheel_col=DARK_RUBBER, fork_col=B_STEEL_DK)

    # Po'lat ramka (bo'yalmaydi: B_STEEL)
    for sx in (-0.44, 0.44):
        add_box_bounds(p, sx - 0.028, sx + 0.028, 0.340, 0.410, -1.030, 1.030, B_STEEL)
        # Vertikal ko'taruvchi oyoq ustunlari
        for sz in (-0.94, 0.94):
            add_box_bounds(p, sx - 0.026, sx + 0.026, 0.130, 0.340, sz - 0.026, sz + 0.026, B_STEEL_DK)
    for sz in (-0.94, 0.94):
        add_box_bounds(p, -0.44, 0.44, 0.340, 0.400, sz - 0.026, sz + 0.026, B_STEEL)
    # Pastki o'rtadagi mexanizm qutisi
    add_box_bounds(p, -0.28, 0.28, 0.210, 0.340, -0.58, 0.58, DARK_TRIM)

    # Bosh taxta (-Z, tepasi aniq y = 1.100, z >= -1.075)
    add_box_bounds(p, -0.500, 0.500, 0.360, 1.060, -1.075, -1.015, B_STEEL, front_col=B_STEEL_LT)
    add_box_bounds(p, -0.420, 0.420, 0.500, 0.970, -1.009, -0.995, MED_TEAL, front_col=MED_TEAL_LT)
    add_box_bounds(p, -0.480, 0.480, 1.060, 1.100, -1.072, -1.018, B_STEEL_LT)
    # Oyoq taxta (+Z, tepasi y = 0.880, z <= +1.075)
    add_box_bounds(p, -0.500, 0.500, 0.360, 0.840, 1.015, 1.075, B_STEEL, back_col=B_STEEL_LT)
    add_box_bounds(p, -0.420, 0.420, 0.480, 0.780, 0.995, 1.009, MED_TEAL, back_col=MED_TEAL_LT)
    add_box_bounds(p, -0.480, 0.480, 0.840, 0.880, 1.018, 1.072, B_STEEL_LT)

    # Ikki yonidagi himoya panjaralari (side rails, x = ±0.495 -> eni 1.00 m)
    for sx in (-1.0, 1.0):
        rx = sx * 0.482
        add_rod(p, (rx, 0.815, -0.66), (rx, 0.815, 0.66), 0.017, 0.017, B_STEEL_LT, n=8)
        add_rod(p, (rx, 0.600, -0.66), (rx, 0.600, 0.66), 0.015, 0.015, B_STEEL, n=6)
        for pz in (-0.64, -0.22, 0.22, 0.64):
            add_rod(p, (rx, 0.380, pz), (rx, 0.815, pz), 0.014, 0.014, B_STEEL_DK, n=6)

    # Matras (bo'yalmaydigan issiq krem rang B_IVORY — faqat choyshab bo'yaladi!)
    add_chamfer_box(p, 0.0, 0.500, 0.000, 0.900, 0.196, 1.980, 0.032, 0.022,
                    col_top=B_IVORY, col_side=B_IVORY_SH, col_bot=B_IVORY_SH)

    # Yostiq (-Z tomonda, boshda, bo'yalmaydi: B_IVORY)
    add_pillow(p, 0.0, 0.598, -0.710, 0.680, 0.138, 0.380, B_IVORY, B_IVORY_SH, rx=0.06)

    # [B] Choyshab / adyol (bo'yaladi! Tepasi y = 0.620, yonlardan osilgan)
    add_chamfer_box(p, 0.0, 0.609, 0.260, 0.916, 0.022, 1.460, 0.024, 0.008,
                    col_top=PAINT_WHT, col_side=PAINT_LT, col_bot=PAINT_DK)
    # Buklangan choyshab qirra burmasi (boshga yaqin)
    add_chamfer_box(p, 0.0, 0.622, -0.390, 0.922, 0.046, 0.175, 0.024, 0.014,
                    col_top=PAINT_WHT, col_side=PAINT_MID, col_bot=PAINT_DK)
    # Ikki yonidan choyshab etagi
    for sx in (-1.0, 1.0):
        x0, x1 = (0.456, 0.472) if sx > 0 else (-0.472, -0.456)
        add_box_bounds(p, x0, x1, 0.475, 0.618, -0.470, 0.990, PAINT_LT, side_col=PAINT_MID)
    add_box_bounds(p, -0.472, 0.472, 0.475, 0.618, 0.994, 1.008, PAINT_LT, front_col=PAINT_MID)
    return p


def build_tumba():
    """tumba - 0.45 x 0.95 x 0.42 m, <= 350 tris. Usti y = 0.72, ustida stakan va meva idishi."""
    p = Part('tumba')
    # 4 ta oyoqcha
    for sx in (-0.18, 0.18):
        for sz in (-0.16, 0.16):
            add_box_bounds(p, sx - 0.020, sx + 0.020, 0.000, 0.045, sz - 0.020, sz + 0.020, STEEL_DK)
    # Korpus (pastki yopiq eshik + ochiq tokcha + yuqori tortma)
    add_box_bounds(p, -0.220, 0.220, 0.045, 0.395, -0.205, 0.185, WHT, side_col=OFFW)
    add_box_bounds(p, -0.200, 0.200, 0.070, 0.370, 0.191, 0.205, MED_TEAL_LT, front_col=MED_TEAL_LT)
    add_box_bounds(p, 0.125, 0.145, 0.210, 0.310, 0.205, 0.210, STEEL_DK)
    # Ochiq tokcha yon/orqa devorlari
    add_box_bounds(p, -0.220, 0.220, 0.395, 0.560, -0.205, -0.175, OFFW)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.190, 0.220) if sx > 0 else (-0.220, -0.190)
        add_box_bounds(p, x0, x1, 0.395, 0.560, -0.175, 0.185, WHT)
    # Yuqori tortma
    add_box_bounds(p, -0.220, 0.220, 0.560, 0.690, -0.205, 0.185, WHT, side_col=OFFW)
    add_box_bounds(p, -0.200, 0.200, 0.578, 0.672, 0.191, 0.205, OFFW)
    add_box_bounds(p, -0.055, 0.055, 0.618, 0.634, 0.205, 0.210, STEEL_DK)
    # Ustki taxta (aniq 0.450 x 0.420, tepasi y = 0.720)
    add_box_bounds(p, -0.225, 0.225, 0.690, 0.720, -0.210, 0.210, OAK_DK, top_col=OAK_TOP, side_col=OAK_MID)

    # Stakan (suv bilan)
    add_cyl_y(p, -0.125, 0.720, 0.815, 0.065, 0.032, 0.038, GLASS_C, n=7, cap_top=WATER_BLUE_LT)

    # Meva solingan idish (tepa meva uchi y = 0.950!)
    add_lathe_closed(p, 0.058, -0.030, [
        (0.720, 0.058, WHT),
        (0.798, 0.120, MED_TEAL_LT),
        (0.768, 0.088, OFFW),
    ], n=8, bot_col=OFFW, top_col=WHT)
    # Qizil olma, apelsin va yashil nok (tepa y = 0.950)
    add_lathe_closed(p, 0.015, -0.060, [
        (0.778, 0.024, C(0xc82c2c)), (0.822, 0.044, C(0xd93838)), (0.868, 0.016, C(0xa62020))
    ], n=6)
    add_lathe_closed(p, 0.102, -0.040, [
        (0.778, 0.024, C(0xe07a18)), (0.824, 0.045, C(0xf08c20)), (0.872, 0.016, C(0xc86414))
    ], n=6)
    add_lathe_closed(p, 0.055, 0.022, [
        (0.786, 0.026, C(0x5ea834)), (0.838, 0.046, C(0x74be3e)), (0.950, 0.008, C(0x4a2e16)),
    ], n=6)
    return p


def build_tomchilatgich():
    """tomchilatgich - 0.55 x 2.00 x 0.55 m, <= 350 tris. G'ildirakli ustun, xaltacha va naycha."""
    p = Part('tomchilatgich')
    add_five_star_base(p, 0.275, 0.088, 0.145, leg_col=STEEL_DK, hub_col=STEEL, caster_r=0.026, arms=4)
    # Teleskop ustun (y = 0.145..1.98)
    add_cyl_y(p, 0.0, 0.145, 1.150, 0.0, 0.022, 0.022, STEEL, n=4)
    add_cyl_y(p, 0.0, 1.150, 1.185, 0.0, 0.028, 0.028, DARK_TRIM, n=4)
    add_cyl_y(p, 0.0, 1.185, 1.985, 0.0, 0.014, 0.014, STEEL_HI, n=4)
    # Tepadagi ikki quloqli ilmoq (max y = 2.000)
    add_box_bounds(p, -0.130, 0.130, 1.970, 1.992, -0.010, 0.010, STEEL_HI)
    for sx in (-1.0, 1.0):
        add_box_bounds(p, sx * 0.120 - 0.010, sx * 0.120 + 0.010, 1.930, 2.000, -0.010, 0.010, STEEL_HI)
    # Tomchi dori xaltachasi (o'ng ilmoqda osilgan)
    add_box_bounds(p, 0.098, 0.112, 1.845, 1.935, -0.006, 0.006, MED_TEAL_DK)
    add_box_bounds(p, 0.048, 0.162, 1.605, 1.845, -0.028, 0.028, WATER_BLUE_LT, top_col=WHT, bot_col=MED_BLUE_LT)
    add_box_bounds(p, 0.068, 0.142, 1.660, 1.760, 0.030, 0.036, WHT)
    # Tomchilatish kamerasi va egilgan naycha
    add_cyl_y(p, 0.105, 1.540, 1.605, 0.0, 0.014, 0.014, GLASS_C, n=4)
    tube_pts = [
        (0.105, 1.540, 0.0), (0.115, 1.330, 0.035),
        (0.060, 1.120, 0.045), (0.055, 1.320, 0.012),
    ]
    add_tube_path(p, tube_pts, 0.006, MED_TEAL_LT, n=4)
    return p


def build_monitor_tibbiy():
    """monitor_tibbiy [N] - 0.50 x 1.45 x 0.50 m, <= 500 tris. _nur: to'q fonda yashil, ko'k, sariq to'lqinlar."""
    p = Part('monitor_tibbiy')
    nur = Part('monitor_tibbiy_nur')
    add_five_star_base(p, 0.250, 0.088, 0.142, leg_col=STEEL_DK, hub_col=DARK_TRIM, caster_r=0.026, arms=4)
    # Markaziy ustun va savatcha
    add_cyl_y(p, 0.0, 0.142, 1.135, 0.0, 0.024, 0.022, STEEL, n=4)
    add_box_bounds(p, -0.145, 0.145, 0.780, 0.900, 0.025, 0.195, STEEL_DK, top_col=STEEL)
    # Monitor korpusi (y = 1.12..1.45, ekran +Z ga qaraydi)
    add_box_bounds(p, -0.225, 0.225, 1.120, 1.450, -0.135, 0.115, WHT, side_col=OFFW, back_col=OFFW_DK)
    # Yuqori tashish dastagi
    add_box_bounds(p, -0.110, 0.110, 1.425, 1.450, -0.045, 0.015, MED_TEAL)
    # Old ramka (ekran qismi z = 0.115..0.142)
    add_box_bounds(p, -0.225, 0.225, 1.412, 1.450, 0.115, 0.142, DARK_BLK)
    add_box_bounds(p, -0.225, 0.225, 1.120, 1.168, 0.115, 0.142, DARK_BLK)
    add_box_bounds(p, -0.225, -0.195, 1.168, 1.412, 0.115, 0.142, DARK_BLK)
    add_box_bounds(p, 0.195, 0.225, 1.168, 1.412, 0.115, 0.142, DARK_BLK)
    # Pastdagi kichik tugmalar
    for bx, bc in ((-0.10, MED_TEAL), (0.0, STEEL), (0.10, C(0xe05838))):
        add_box_bounds(p, bx - 0.012, bx + 0.012, 1.132, 1.156, 0.142, 0.152, bc)

    # _nur: to'q ekran foni (z = 0.121..0.127)
    add_box_bounds(nur, -0.192, 0.192, 1.171, 1.409, 0.121, 0.127, NUR_SCR_DARK)
    # 3 ta yorug' to'lqin chiziq (z = 0.133..0.139 -> fondan 6 mm tashqarida!)
    def add_wave(pts_xy, col, half_h=0.0055):
        for i in range(len(pts_xy) - 1):
            x0, y0 = pts_xy[i]
            x1, y1 = pts_xy[i + 1]
            dx, dy = x1 - x0, y1 - y0
            ln = math.hypot(dx, dy)
            if ln < 1e-5:
                continue
            nx, ny = -dy / ln * half_h, dx / ln * half_h
            poly = [(x0 - nx, y0 - ny), (x1 - nx, y1 - ny), (x1 + nx, y1 + ny), (x0 + nx, y0 + ny)]
            add_extruded_poly_z(nur, poly, 0.133, 0.139, col)

    # Yashil EKG yurak urishi chizig'i
    ecg = [
        (-0.175, 1.355), (-0.095, 1.355), (-0.065, 1.394), (-0.038, 1.320),
        (-0.012, 1.355), (0.175, 1.355),
    ]
    add_wave(ecg, NUR_ECG_G, half_h=0.006)
    # Ko'k SpO2 to'lqini
    spo2 = [(-0.175 + i * 0.0875, 1.285 + (0.020 if i % 2 == 1 else -0.016)) for i in range(5)]
    add_wave(spo2, NUR_ECG_B, half_h=0.0055)
    # Sariq nafas to'lqini
    resp = [(-0.175 + i * 0.1167, 1.215 + (0.016 if i % 2 == 1 else -0.014)) for i in range(4)]
    add_wave(resp, NUR_ECG_Y, half_h=0.0055)
    return p, nur


def build_parda():
    """parda [B] - 2.00 x 2.10 x 0.12 m, <= 500 tris. Ikki tomondan ko'rinadigan burmali mato [B]."""
    p = Part('parda')
    # 2 ta po'lat ustuncha va taglik oyoqlari (z = -0.06..0.06, x = -1.00..1.00)
    for sx in (-1.0, 1.0):
        px = sx * 0.965
        add_box_bounds(p, px - 0.035, px + 0.035, 0.000, 0.028, -0.060, 0.060, B_STEEL_DK)
        add_cyl_y(p, px, 0.028, 2.085, 0.0, 0.018, 0.018, B_STEEL, n=6)
    # Yuqori ko'ndalang trubka (max y = 2.100)
    add_cyl_x(p, 0.0, 2.078, 0.0, 0.022, 2.000, B_STEEL_LT, n=6)
    # Ilgich halqalari
    for i in range(6):
        rx = -0.80 + i * 0.32
        add_box_bounds(p, rx - 0.012, rx + 0.012, 2.020, 2.092, -0.026, 0.026, B_STEEL_DK)

    # [B] Burmali mato: yopiq qobiq (add_shell_grid, qalinligi 12 mm -> ikki tomondan ko'rinadi!)
    nx, ny = 24, 1
    g_front, g_back = [], []
    col_f, col_b = [], []
    x0, x1 = -0.920, 0.920
    y0, y1 = 0.095, 2.025
    half_t = 0.006
    for iy in range(ny + 1):
        ty = iy / ny
        yy = y0 + (y1 - y0) * ty
        rf, rb = [], []
        cf, cb = [], []
        for ix in range(nx + 1):
            tx = ix / nx
            xx = x0 + (x1 - x0) * tx
            amp = 0.042 * (0.65 + 0.35 * (1.0 - ty))
            zz = amp * math.sin(tx * math.pi * 10.0)
            rf.append((xx, yy, zz + half_t))
            rb.append((xx, yy, zz - half_t))
            wave_k = 0.5 + 0.5 * math.sin(tx * math.pi * 10.0)
            cf.append(lerp_c(PAINT_DK, PAINT_WHT, wave_k))
            cb.append(lerp_c(PAINT_DK, PAINT_WHT, 1.0 - wave_k))
        g_front.append(rf)
        g_back.append(rb)
        col_f.append(cf[:-1])
        col_b.append(cb[:-1])
    add_shell_grid(p, g_front, g_back, col_f, col_b, PAINT_MID)
    return p


def build_aravacha():
    """aravacha - 0.68 x 0.95 x 1.10 m, <= 1100 tris. Oldi +Z, o'rindig'i y = 0.50."""
    p = Part('aravacha')
    # Orqa katta g'ildiraklar (r = 0.30, tagi y = 0.000, kengligi ±0.340 -> aniq 0.680)
    rz = -0.18
    for sx in (-1.0, 1.0):
        wx = sx * 0.296
        add_torus_wheel_x(p, wx, 0.300, rz, 0.300, 0.022, DARK_RUBBER, n_maj=14, n_min=4)
        add_cyl_x(p, wx, 0.300, rz, 0.038, 0.046, STEEL_DK, n=6)
        # 6 ta po'lat spitsa
        for k in range(6):
            a = 2.0 * math.pi * k / 6.0
            add_rod(p, (wx, 0.300, rz), (wx, 0.300 + math.cos(a) * 0.278, rz + math.sin(a) * 0.278),
                    0.006, 0.006, STEEL_HI, n=3)
        # Qo'l bilan aylantirish halqasi (tashqi chegarasi ±0.340!)
        hx = sx * 0.330
        add_torus_wheel_x(p, hx, 0.300, rz, 0.242, 0.010, STEEL_HI, n_maj=12, n_min=4)

    # Old kichik buriluvchi g'ildiraklar (r = 0.095, tagi y = 0.000)
    fz = 0.31
    for sx in (-1.0, 1.0):
        fx = sx * 0.235
        add_cyl_x(p, fx, 0.095, fz, 0.095, 0.034, DARK_RUBBER, n=10, cap_col=STEEL_DK)
        add_rod(p, (fx, 0.095, fz), (fx, 0.240, fz), 0.012, 0.014, STEEL, n=4)

    # Asosiy po'lat ramka va buklanuvchi X-tirgak
    for sx in (-1.0, 1.0):
        fx = sx * 0.235
        add_rod(p, (fx, 0.240, fz), (fx, 0.300, rz), 0.015, 0.015, STEEL, n=4)
        add_rod(p, (fx, 0.240, fz), (fx, 0.455, fz - 0.04), 0.015, 0.015, STEEL, n=4)
        add_rod(p, (fx, 0.455, fz - 0.04), (fx, 0.455, rz - 0.06), 0.015, 0.015, STEEL, n=4)
        add_rod(p, (fx, 0.300, rz), (fx, 0.455, rz - 0.06), 0.015, 0.015, STEEL, n=4)
        # Suyanchiq va itarish dastagi (eng orqa z = -0.550, eng baland y = 0.950)
        add_rod(p, (fx, 0.455, rz - 0.06), (fx, 0.932, -0.355), 0.016, 0.015, STEEL, n=4)
        add_rod(p, (fx, 0.932, -0.355), (fx, 0.932, -0.550), 0.018, 0.018, DARK_BLK, n=5)
        # Tirsak qo'ygichlar
        add_rod(p, (fx, 0.680, -0.28), (fx, 0.680, 0.20), 0.014, 0.014, STEEL, n=4)
        add_box_bounds(p, fx - 0.024, fx + 0.024, 0.682, 0.715, -0.20, 0.20, DARK_BLK)
        add_rod(p, (fx, 0.455, 0.20), (fx, 0.680, 0.20), 0.012, 0.012, STEEL, n=4)
        # Old oyoq qo'ygich kronshteyn va taglik (eng oldi z = +0.550)
        add_rod(p, (fx, 0.420, fz - 0.03), (fx, 0.145, 0.440), 0.014, 0.013, STEEL, n=4)
        px0, px1 = (0.035, 0.220) if sx > 0 else (-0.220, -0.035)
        add_box_bounds(p, px0, px1, 0.125, 0.145, 0.395, 0.550, DARK_BLK, top_col=DARK_TRIM)
    # Buklanuvchi X-tirgak
    add_rod(p, (-0.235, 0.240, 0.04), (0.235, 0.440, 0.04), 0.012, 0.012, STEEL_DK, n=4)
    add_rod(p, (0.235, 0.240, 0.04), (-0.235, 0.440, 0.04), 0.012, 0.012, STEEL_DK, n=4)

    # O'rindiq (tepa y = 0.500) va suyanchiq (moviy yumshoq qoplama)
    add_chamfer_box(p, 0.0, 0.478, 0.010, 0.440, 0.044, 0.440, 0.020, 0.012,
                    col_top=MED_TEAL_LT, col_side=MED_TEAL, col_bot=MED_TEAL_DK)
    add_chamfer_box(p, 0.0, 0.725, -0.295, 0.440, 0.380, 0.046, 0.020, 0.016,
                    col_top=MED_TEAL_LT, col_side=MED_TEAL, col_bot=MED_TEAL_DK, rx=-0.16)
    return p


# =====================================================================
# E) MUOLAJA VA STOMATOLOGIYA (6 model)
# =====================================================================
def build_muolaja_stoli():
    """muolaja_stoli - 0.75 x 1.00 x 0.50 m, <= 600 tris. Ikki qavatli g'ildirakli stolcha."""
    p = Part('muolaja_stoli')
    # 4 ta g'ildirak
    for sx in (-0.31, 0.31):
        for sz in (-0.20, 0.20):
            add_caster(p, sx, sz, wheel_r=0.036, fork_h=0.085, wheel_col=DARK_RUBBER, fork_col=STEEL_DK, detailed=False)
            add_cyl_y(p, sx, 0.085, 0.900, sz, 0.014, 0.014, STEEL_HI, n=4)
    # 2 ta itarish dastagi (eni ±0.375 -> 0.750 m, tepasi y = 1.000)
    for sx in (-1.0, 1.0):
        px = sx * 0.31
        hx = sx * 0.365
        add_rod(p, (px, 0.900, -0.20), (hx, 0.990, -0.20), 0.012, 0.012, STEEL_HI, n=4)
        add_rod(p, (px, 0.900, 0.20), (hx, 0.990, 0.20), 0.012, 0.012, STEEL_HI, n=4)
        add_rod(p, (hx, 0.990, -0.20), (hx, 0.990, 0.20), 0.010, 0.010, MED_TEAL, n=4)

    # Pastki va ustki zanglamaydigan po'lat lagan-tokchalar
    for ty in (0.31, 0.80):
        add_box_bounds(p, -0.325, 0.325, ty - 0.025, ty, -0.250, 0.250, STEEL, top_col=STEEL_HI)
        # Himoya panjaralari
        add_box_bounds(p, -0.31, 0.31, ty + 0.048, ty + 0.062, -0.242, -0.228, STEEL_HI)
        add_box_bounds(p, -0.31, 0.31, ty + 0.048, ty + 0.062, 0.228, 0.242, STEEL_HI)

    # Ustki tokchadagi jihozlar (y = 0.80)
    # Paxta idishi (qopqoqli metall idish)
    add_cyl_y(p, -0.19, 0.800, 0.915, -0.07, 0.056, 0.056, STEEL_HI, n=6)
    add_cyl_y(p, -0.19, 0.915, 0.945, -0.07, 0.060, 0.020, STEEL, n=6)
    # Shishachalar (dori va antiseptik)
    add_pill_bottle(p, -0.03, 0.800, -0.09, 0.028, 0.135, MED_BLUE_LT, MED_TEAL_DK, label_col=None, n=6)
    add_pill_bottle(p, 0.04, 0.800, -0.11, 0.024, 0.115, C(0x8a5228), WHT, label_col=None, n=6)
    add_pill_bottle(p, 0.10, 0.800, -0.07, 0.022, 0.095, MED_MINT, MED_TEAL_DK, label_col=None, n=6)
    # Shprits qutilari (moviy va oq)
    add_box_bounds(p, 0.145, 0.275, 0.800, 0.855, 0.01, 0.165, WHT, top_col=MED_TEAL_LT)
    add_box_bounds(p, -0.10, 0.08, 0.800, 0.842, 0.05, 0.175, MED_BLUE_LT, top_col=WHT)
    # Pastki tokchadagi qo'shimcha idish va quti (y = 0.31)
    add_box_bounds(p, -0.26, -0.04, 0.310, 0.435, -0.12, 0.10, WHT, top_col=MED_TEAL)
    add_box_bounds(p, 0.02, 0.26, 0.310, 0.415, -0.10, 0.12, MED_MINT, top_col=WHT)
    return p


def build_stomatolog_kursi():
    """stomatolog_kursi [N][B] - 1.40 x 2.10 x 2.00 m, <= 2200 tris. Yarim yotiq (bosh -Z), qoplama [B]."""
    p = Part('stomatolog_kursi')
    nur = Part('stomatolog_kursi_nur')

    cx = 0.06  # kursi o'qi biroz +X da, chunki -X da tupurgich ustuni turadi

    # Og'ir pol tagligi (bo'yalmaydi: MED_SHELL / DARK_BLK)
    add_chamfer_box(p, cx, 0.036, 0.020, 0.680, 0.072, 1.060, 0.080, 0.018,
                    col_top=MED_SHELL, col_side=B_STEEL_DK, col_bot=DARK_BLK)
    # Oyoq pedali (+X oldinda)
    add_cyl_y(p, cx + 0.30, 0.000, 0.032, 0.62, 0.095, 0.088, DARK_BLK, n=10)
    add_cyl_y(p, cx + 0.30, 0.032, 0.068, 0.62, 0.022, 0.022, B_STEEL_LT, n=6)

    # Pantograf ko'taruvchi mexanizm
    add_box_bounds(p, cx - 0.14, cx + 0.14, 0.072, 0.145, -0.18, 0.24, DARK_BLK)
    add_rod(p, (cx, 0.130, -0.12), (cx, 0.460, 0.16), 0.056, 0.052, B_STEEL, n=8)
    add_rod(p, (cx, 0.130, 0.16), (cx, 0.455, -0.12), 0.042, 0.040, DARK_TRIM, n=8)

    # O'rindiq ostki qobig'i (bo'yalmaydi: MED_SHELL)
    add_chamfer_box(p, cx, 0.485, 0.060, 0.560, 0.085, 0.600, 0.045, 0.018,
                    col_top=MED_SHELL, col_side=MED_AQUA, col_bot=DARK_TRIM)
    # [B] O'rindiq yostig'i (bo'yaladi!)
    add_chamfer_box(p, cx, 0.562, 0.060, 0.540, 0.074, 0.580, 0.040, 0.020,
                    col_top=PAINT_WHT, col_side=PAINT_LT, col_bot=PAINT_DK)

    # Oyoq qo'ygich (oldi +Z, yarim tushgan; eng oldi z = +1.000)
    add_chamfer_box(p, cx, 0.370, 0.620, 0.510, 0.065, 0.640, 0.036, 0.015,
                    col_top=MED_SHELL, col_side=B_STEEL, col_bot=DARK_BLK, rx=0.38)
    add_chamfer_box(p, cx, 0.428, 0.630, 0.490, 0.068, 0.620, 0.036, 0.018,
                    col_top=PAINT_WHT, col_side=PAINT_LT, col_bot=PAINT_DK, rx=0.38)
    # Oyoq uchi rezina qopqoq (z = +1.000)
    add_box_bounds(p, cx - 0.22, cx + 0.22, 0.240, 0.310, 0.900, 1.000, DARK_BLK)

    # Yarim yotiq suyanchiq (-Z tomonda, o'rindiq orqasidan TEPA va ORQAGA ko'tarilgan!)
    # O'rindiq orqa cheti: z = -0.23, y = 0.53 -> suyanchiq uchi: z = -0.74, y = 0.94
    ang_back = 0.68  # +rx: -Z uchi +Y (tepaga) ko'tariladi
    back_cy, back_cz = 0.725, -0.475
    add_chamfer_box(p, cx, back_cy, back_cz, 0.520, 0.064, 0.680, 0.045, 0.016,
                    col_top=MED_SHELL, col_side=MED_AQUA, col_bot=B_STEEL_DK, rx=ang_back)
    # Normal vector pointing up-forward from backrest top surface: (0, cos(ang), sin(ang))
    ny_b, nz_b = math.cos(ang_back), math.sin(ang_back)
    add_chamfer_box(p, cx, back_cy + ny_b * 0.064, back_cz + nz_b * 0.064, 0.495, 0.068, 0.650, 0.042, 0.018,
                    col_top=PAINT_WHT, col_side=PAINT_LT, col_bot=PAINT_DK, rx=ang_back)

    # Bosh yostig'i (-Z uchi, suyanchiq tepasiga mahkam ulangan, eng orqasi z = -1.000!)
    # Suyanchiq yuqori cheti taxminan (y = 0.945, z = -0.735)
    add_rod(p, (cx, 0.920, -0.695), (cx, 1.075, -0.840), 0.022, 0.020, B_STEEL_LT, n=6)
    add_chamfer_box(p, cx, 1.095, -0.880, 0.280, 0.076, 0.240, 0.036, 0.020,
                    col_top=PAINT_WHT, col_side=PAINT_LT, col_bot=PAINT_DK, rx=0.42)

    # Ikki tirsak qo'ygich
    for sx in (-1.0, 1.0):
        ax = cx + sx * 0.315
        add_rod(p, (cx + sx * 0.26, 0.49, 0.02), (ax, 0.66, 0.02), 0.020, 0.018, B_STEEL, n=6)
        add_chamfer_box(p, ax, 0.695, 0.080, 0.095, 0.055, 0.420, 0.024, 0.015,
                        col_top=PAINT_LT, col_side=PAINT_MID, col_bot=PAINT_DK)

    # -X tomonida stomatologiya ustuni va tupurgich (eng chap x = -0.700!)
    add_box_bounds(p, -0.66, -0.32, 0.000, 0.095, -0.38, 0.14, DARK_TRIM)
    add_chamfer_box(p, -0.49, 0.560, -0.14, 0.320, 0.930, 0.440, 0.045, 0.028,
                    col_top=MED_SHELL, col_side=MED_AQUA, col_bot=B_STEEL_DK)
    # Tupurgich kosasi (botiq keramik moviy idish, x = -0.700)
    add_lathe_closed(p, -0.52, 0.10, [
        (0.840, 0.072, B_STEEL_DK),
        (0.885, 0.135, MED_AQUA),
        (0.960, 0.180, B_IVORY),
        (0.966, 0.160, MED_AQUA),
        (0.905, 0.085, B_STEEL_DK),
    ], n=14, bot_col=B_STEEL_DK, top_col=MED_AQUA)
    # Suv quyuvchi va yuvish jo'mraklari
    add_tube_path(p, [(-0.46, 0.97, -0.04), (-0.46, 1.12, -0.04), (-0.50, 1.14, 0.05)], 0.012, B_STEEL_LT, n=6)
    add_cyl_y(p, -0.42, 1.020, 1.095, 0.02, 0.026, 0.032, B_IVORY, n=8)
    # Assistent shlanglari
    for i, hz in enumerate((-0.26, -0.19)):
        add_tube_path(p, [(-0.56, 0.98, hz), (-0.64, 0.78, hz + 0.05), (-0.58, 0.62, hz + 0.12)], 0.010, DARK_BLK, n=5)

    # Tepadagi egilgan chiroq ustuni va boshi (max y = 2.100)
    add_cyl_y(p, -0.49, 1.020, 1.920, -0.22, 0.028, 0.024, B_STEEL_LT, n=10)
    add_tube_path(p, [
        (-0.49, 1.920, -0.22),
        (-0.46, 2.040, -0.15),
        (-0.28, 2.075, -0.06),
        (-0.04, 1.980, -0.04),
        (cx, 1.880, -0.04),
    ], 0.022, B_STEEL, n=8)
    # Chiroq bosh qismi (yuqori y = 2.100 bo'lishi uchun tepa gumbaz)
    add_cyl_y(p, -0.30, 2.045, 2.100, -0.07, 0.036, 0.028, B_STEEL_LT, n=8)
    add_box(p, cx, 1.840, -0.04, 0.280, 0.088, 0.185, MED_SHELL, rx=0.35, top_col=B_STEEL_LT)
    # Ikki yon chiroq tutqichi
    for sx in (-1.0, 1.0):
        add_rod(p, (cx + sx * 0.14, 1.825, 0.03), (cx + sx * 0.18, 1.790, 0.09), 0.009, 0.009, DARK_BLK, n=5)
    # _nur: stomatolog chirog'i linzasi (pastga, bemorga qaraydi, >= 10 mm oraliqda!)
    add_box(nur, cx, 1.782, -0.014, 0.210, 0.016, 0.125, NUR_LAMP, rx=0.35)

    # +X tomonidagi asboblar patnisi qo'li (eng o'ng x = +0.700!)
    add_tube_path(p, [
        (-0.34, 0.880, -0.10),
        (-0.24, 1.020, 0.24),
        (0.18, 1.060, 0.36),
        (0.46, 0.990, 0.28),
    ], 0.022, B_STEEL, n=8)
    # Asboblar patnisi (x = 0.28..0.700, bo'yalmaydigan rangli materiallar)
    add_chamfer_box(p, 0.490, 1.015, 0.240, 0.420, 0.048, 0.300, 0.024, 0.012,
                    col_top=B_IVORY, col_side=B_IVORY_SH, col_bot=B_STEEL_DK)
    # 4 ta stomatologik uchlik va ularning osilgan shlanglari
    for i in range(4):
        tx = 0.355 + i * 0.088
        add_cyl_z(p, tx, 1.055, 0.18, 0.35, 0.012, B_STEEL_LT, n=6)
        add_tube_path(p, [(tx, 1.040, 0.35), (tx, 0.840, 0.39), (tx - 0.04, 0.720, 0.31), (0.38, 0.920, 0.25)],
                      0.007, DARK_BLK, n=5)
    return p, nur


def build_rentgen_ekran():
    """rentgen_ekran [N] - 0.80 x 0.55 x 0.08 m, <= 250 tris. Nol nuqta: pastki cheti o'rtasi, orqasi z = 0."""
    p = Part('rentgen_ekran')
    nur = Part('rentgen_ekran_nur')
    # Korpus (z = 0.000..0.056)
    add_box_bounds(p, -0.400, 0.400, 0.000, 0.550, 0.000, 0.056, STEEL_DK, side_col=OFFW)
    # Old ramka (z = 0.056..0.080)
    add_box_bounds(p, -0.400, 0.400, 0.514, 0.550, 0.056, 0.080, STEEL)
    add_box_bounds(p, -0.400, 0.400, 0.000, 0.036, 0.056, 0.080, STEEL)
    add_box_bounds(p, -0.400, -0.364, 0.036, 0.514, 0.056, 0.080, STEEL)
    add_box_bounds(p, 0.364, 0.400, 0.036, 0.514, 0.056, 0.080, STEEL)

    # _nur: yorug' oq fon (z = 0.058..0.062 -> 6 mm farq pastki/yuqori bilan)
    add_box_bounds(nur, -0.362, 0.362, 0.038, 0.512, 0.059, 0.063, NUR_WHITE)
    # 2 ta to'q ko'k rentgen surati plyonkasi (z = 0.069..0.072)
    add_box_bounds(nur, -0.335, -0.025, 0.080, 0.470, 0.069, 0.072, XRAY_FILM)
    add_box_bounds(nur, 0.025, 0.335, 0.080, 0.470, 0.069, 0.072, XRAY_FILM)

    # Chap surat: KO'KRAK QAFASI (umurtqa, o'mrov va 4 juft qovurg'a, z = 0.075..0.080)
    cx = -0.180
    add_box_bounds(nur, cx - 0.012, cx + 0.012, 0.125, 0.430, 0.075, 0.080, XRAY_BONE)
    for ry, rw in ((0.398, 0.210), (0.335, 0.220), (0.272, 0.238), (0.209, 0.200)):
        add_box_bounds(nur, cx - rw * 0.5, cx + rw * 0.5, ry - 0.011, ry + 0.011, 0.075, 0.080, XRAY_BONE)

    # O'ng surat: QO'L SUYAGI (bilak, kaft va 5 barmoq suyaklari, z = 0.075..0.080)
    hx = 0.180
    add_box_bounds(nur, hx - 0.022, hx + 0.022, 0.112, 0.212, 0.075, 0.080, XRAY_BONE)
    add_box_bounds(nur, hx - 0.044, hx + 0.044, 0.222, 0.285, 0.075, 0.080, XRAY_BONE)
    fingers = [
        (hx - 0.068, 0.265, 0.072, 0.42),
        (hx - 0.036, 0.295, 0.115, 0.08),
        (hx - 0.002, 0.298, 0.132, 0.0),
        (hx + 0.032, 0.295, 0.118, -0.07),
        (hx + 0.062, 0.285, 0.092, -0.18),
    ]
    for fx, fy0, flen, ang in fingers:
        add_box(nur, fx - math.sin(ang) * flen * 0.5, fy0 + math.cos(ang) * flen * 0.5, 0.0775,
                0.015, flen, 0.005, XRAY_BONE, rz=ang)
    return p, nur


def build_muolaja_chirogi():
    """muolaja_chirogi [N] - 0.75 x 1.85 x 0.60 m, <= 500 tris. G'ildirakli egilgan bo'yinli chiroq."""
    p = Part('muolaja_chirogi')
    nur = Part('muolaja_chirogi_nur')
    # 5 qirrali g'ildirakli taglik (r = 0.25 -> z = -0.25..0.24, chiroq boshi +0.30 gacha chiqadi)
    add_five_star_base(p, 0.250, 0.088, 0.145, leg_col=STEEL_DK, hub_col=DARK_TRIM, caster_r=0.026)
    # Vertikal ustun
    add_cyl_y(p, 0.0, 0.145, 1.320, 0.0, 0.022, 0.020, WHT, n=6)
    # Egilgan bo'yin (max y = 1.850, chuqurligi 0.60 m: z = -0.221..0.379)
    add_tube_path(p, [
        (0.0, 1.320, 0.0),
        (0.0, 1.660, -0.045),
        (0.0, 1.832, 0.010),
        (0.0, 1.810, 0.135),
        (0.0, 1.660, 0.164),
    ], 0.018, STEEL, n=5)
    # Markaziy gumbaz r = 0.215 -> max z = 0.379 -> jami chuqurlik 0.600 m
    add_lathe_closed(p, 0.0, 0.164, [
        (1.525, 0.205, WHT),
        (1.575, 0.215, OFFW),
        (1.660, 0.095, MED_TEAL),
    ], n=10, bot_col=OFFW, top_col=STEEL_DK)
    # Chap va o'ng steril tutqich / yoy (eni aniq 0.750 m: x = -0.375..0.375)
    for sx in (-1.0, 1.0):
        add_box_bounds(p, min(sx * 0.210, sx * 0.365), max(sx * 0.210, sx * 0.365),
                       1.555, 1.577, 0.153, 0.175, STEEL_HI)
        add_box_bounds(p, sx * 0.365 - 0.010, sx * 0.365 + 0.010,
                       1.555, 1.577, 0.099, 0.229, MED_TEAL)
    # _nur: pastga qarab nur sochuvchi linza
    add_cyl_y(nur, 0.0, 1.512, 1.522, 0.164, 0.168, 0.168, NUR_LAMP, n=10)
    return p, nur


def build_chaqaloq_karavoti():
    """chaqaloq_karavoti - 0.50 x 1.00 x 0.80 m, <= 500 tris. Bo'sh, ko'rpacha va yostiqcha bilan."""
    p = Part('chaqaloq_karavoti')
    # 4 ta g'ildirak (y = 0..0.09)
    for sx in (-0.21, 0.21):
        for sz in (-0.34, 0.34):
            add_caster(p, sx, sz, wheel_r=0.036, fork_h=0.090, wheel_col=DARK_RUBBER, fork_col=STEEL_DK, detailed=False)
            add_box_bounds(p, sx - 0.014, sx + 0.014, 0.090, 0.640, sz - 0.014, sz + 0.014, WHT)
    # Pastki choyshab tokchasi
    add_box_bounds(p, -0.220, 0.220, 0.210, 0.240, -0.355, 0.355, OFFW, top_col=MED_MINT)
    # Savatcha asos (y = 0.640..0.680)
    add_box_bounds(p, -0.250, 0.250, 0.640, 0.680, -0.400, 0.400, WHT, side_col=MED_TEAL_LT)
    # Savatchaning 4 tomon ramkasi va ochiq panjaralari (max y = 1.000, ichi bo'sh!)
    for sx in (-1.0, 1.0):
        px = sx * 0.236
        add_box_bounds(p, px - 0.014, px + 0.014, 0.968, 1.000, -0.400, 0.400, MED_TEAL_LT, top_col=WHT)
        for rz in (-0.37, -0.18, 0.0, 0.18, 0.37):
            add_box_bounds(p, px - 0.008, px + 0.008, 0.680, 0.968, rz - 0.008, rz + 0.008, STEEL_HI)
    for sz in (-1.0, 1.0):
        pz = sz * 0.386
        add_box_bounds(p, -0.250, 0.250, 0.968, 1.000, pz - 0.014, pz + 0.014, MED_TEAL_LT, top_col=WHT)
        for rx in (-0.09, 0.09):
            add_box_bounds(p, rx - 0.008, rx + 0.008, 0.680, 0.968, pz - 0.008, pz + 0.008, STEEL_HI)

    # Ichki matras, yostiqcha va ko'rpacha (bo'sh!)
    add_chamfer_box(p, 0.0, 0.720, 0.000, 0.430, 0.080, 0.720, 0.020, 0.012,
                    col_top=FOAM_CREAM, col_side=OFFW, col_bot=OFFW)
    add_box_bounds(p, -0.150, 0.150, 0.760, 0.822, -0.320, -0.145, WHT, side_col=OFFW)
    add_box_bounds(p, -0.205, 0.205, 0.760, 0.802, -0.090, 0.335, MED_MINT, side_col=MED_MINT_DK)
    return p


def build_chiqindi_idishi():
    """chiqindi_idishi - 0.34 x 0.62 x 0.34 m, <= 200 tris. Pedalli tibbiy chiqindi idishi."""
    p = Part('chiqindi_idishi')
    # Taglik halqasi va asosiy silindr korpus
    add_lathe_closed(p, 0.0, -0.005, [
        (0.000, 0.150, DARK_RUBBER),
        (0.035, 0.148, WHT),
        (0.470, 0.148, WHT),
        (0.515, 0.156, MED_TEAL),
        (0.545, 0.158, WHT),
        (0.620, 0.048, STEEL_HI),
    ], n=10, bot_col=DARK_RUBBER, top_col=STEEL_HI)
    # Yon tutqich quloqlar (eni aniq 0.340 m: x = -0.170..0.170)
    for sx in (-1.0, 1.0):
        x0, x1 = (0.148, 0.170) if sx > 0 else (-0.170, -0.148)
        add_box_bounds(p, x0, x1, 0.415, 0.455, -0.050, 0.040, STEEL_DK)
    # Old oyoq pedali (+Z, z = +0.170)
    add_box_bounds(p, -0.055, 0.055, 0.025, 0.052, 0.125, 0.170, DARK_BLK)
    # Orqa ochish tayog'i (-Z, z >= -0.170)
    add_box_bounds(p, -0.018, 0.018, 0.030, 0.530, -0.170, -0.154, STEEL_DK)
    return p


# =====================================================================
# TEKSHIRUVLAR (z-fight, [B], bbox, GLB qayta o'qish)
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
    for flist in buckets.values():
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
                    if len(bad) >= 10:
                        break
            if len(bad) >= 10:
                break
        if len(bad) >= 10:
            break
    if bad:
        raise AssertionError(f'Z-FIGHT in {label}:\n  ' + '\n  '.join(bad))


def check_paintable_part(part):
    for fi, c in enumerate(part.K):
        cs = c if isinstance(c, list) else [c]
        for r, g, b in cs:
            mx, mn = max(r, g, b), min(r, g, b)
            is_paint = (abs(r - g) < 1e-4 and abs(g - b) < 1e-4 and 0.60 <= mn and mx <= 1.0)
            is_non = (mx < 0.10 or (mx - mn) >= 0.09)
            if not (is_paint or is_non):
                raise AssertionError(f'[B] violation in {part.name} face#{fi}: ({r:.3f},{g:.3f},{b:.3f})')


def _read_accessor(glb_json, bin_data, acc_idx):
    acc = glb_json['accessors'][acc_idx]
    bv = glb_json['bufferViews'][acc['bufferView']]
    offset = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    count = acc['count']
    ctype = acc['componentType']
    atype = acc['type']
    ncomp = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[atype]
    fmt_char, csize = {5126: ('f', 4), 5125: ('I', 4), 5123: ('H', 2), 5121: ('B', 1)}[ctype]
    stride = bv.get('byteStride', csize * ncomp)
    norm = acc.get('normalized', False)
    scale = (1.0 / 255.0 if ctype == 5121 else (1.0 / 65535.0 if ctype == 5123 else 1.0)) if norm else 1.0
    out = []
    st = struct.Struct(f'<{ncomp}{fmt_char}')
    for i in range(count):
        vals = st.unpack_from(bin_data, offset + i * stride)
        if scale != 1.0:
            vals = tuple(v * scale for v in vals)
        out.append(vals)
    return out


def verify_glb(path, specs):
    """GLB faylini qayta o'qib barcha talablarni tekshiradi va jadvalni qaytaradi."""
    size = os.path.getsize(path)
    assert size <= 1_200_000, f'shifoxona.glb 1.2 MB dan katta: {size} bytes'
    with open(path, 'rb') as f:
        data = f.read()
    magic, ver, total_len = struct.unpack_from('<III', data, 0)
    assert magic == 0x46546C67 and ver == 2, 'Not a valid GLB v2'
    pos = 12
    jlen, jtype = struct.unpack_from('<II', data, pos)
    pos += 8
    gjson = json.loads(data[pos:pos + jlen].decode('utf-8'))
    pos += jlen
    blen, btype = struct.unpack_from('<II', data, pos)
    pos += 8
    bin_data = data[pos:pos + blen]

    assert not gjson.get('materials'), 'GLB must not contain materials'
    assert not gjson.get('textures'), 'GLB must not contain textures'
    assert not gjson.get('skins'), 'GLB must not contain skins'
    assert not gjson.get('animations'), 'GLB must not contain animations'

    spec_map = {s[0]: s for s in specs}
    expected_nodes = []
    for name, _, _, flags, _ in specs:
        expected_nodes.append(name)
        if 'N' in flags:
            expected_nodes.append(name + '_nur')

    nodes = {}
    for nd in gjson['nodes']:
        assert 'translation' not in nd and 'rotation' not in nd and 'scale' not in nd and 'matrix' not in nd, \
            f"Node {nd.get('name')} has unapplied transform!"
        assert 'mesh' in nd, f"Node {nd.get('name')} has no mesh!"
        name = nd['name']
        assert name not in nodes, f'Duplicate node: {name}'
        mesh = gjson['meshes'][nd['mesh']]
        mn = [1e9, 1e9, 1e9]
        mx = [-1e9, -1e9, -1e9]
        tris = 0
        attrs = set()
        colors = []
        for prim in mesh['primitives']:
            assert 'material' not in prim, f'{name}: primitive has material'
            attrs |= set(prim['attributes'].keys())
            assert set(prim['attributes'].keys()) == {'POSITION', 'NORMAL', 'COLOR_0'}, \
                f'{name}: bad attrs {prim["attributes"].keys()}'
            pts = _read_accessor(gjson, bin_data, prim['attributes']['POSITION'])
            for v in pts:
                for k in range(3):
                    mn[k] = min(mn[k], v[k])
                    mx[k] = max(mx[k], v[k])
            if 'indices' in prim:
                tris += gjson['accessors'][prim['indices']]['count'] // 3
            else:
                tris += len(pts) // 3
            colors.extend(_read_accessor(gjson, bin_data, prim['attributes']['COLOR_0']))
        nodes[name] = {'min': mn, 'max': mx, 'tris': tris, 'attrs': sorted(attrs), 'colors': colors}

    assert sorted(nodes.keys()) == sorted(expected_nodes), \
        f'Node mismatch! missing={set(expected_nodes)-set(nodes)}, extra={set(nodes)-set(expected_nodes)}'

    lines = [
        f'FILE: {path} ({size} bytes = {size / 1024:.1f} KB)',
        f'NODES: {len(nodes)}, MESHES: {len(gjson["meshes"])}',
        '---',
        f'{"NAME":20s} {"TRIS":>5s} {"LIM":>5s} {"SIZE (x x y x z)":21s} {"MIN_Y":>7s} {"MIN_Z":>7s} {"FLAGS":6s} ATTRS',
    ]
    errs = []
    for name, _, target_sz, flags, limit in specs:
        nd = nodes[name]
        mn = list(nd['min'])
        mx = list(nd['max'])
        tot_tris = nd['tris']
        if 'N' in flags:
            nn = nodes[name + '_nur']
            tot_tris += nn['tris']
            for k in range(3):
                mn[k] = min(mn[k], nn['min'][k])
                mx[k] = max(mx[k], nn['max'][k])
        sz = (mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2])
        for ax, s, t in zip('xyz', sz, target_sz):
            err = abs(s - t) / t
            if err > 0.03:
                errs.append(f'BBOX {name}.{ax}: {s:.3f} vs {t:.3f} ({err*100:.1f}%)')
        if abs(nd['min'][1]) >= 0.002:
            errs.append(f'MIN_Y {name}: {nd["min"][1]:.4f}')
        if 'W' in flags and abs(nd['min'][2]) >= 0.002:
            errs.append(f'MIN_Z {name}: {nd["min"][2]:.4f}')
        if tot_tris > limit:
            errs.append(f'TRIS {name}: {tot_tris} > {limit}')
        if 'B' in flags:
            paint_n = 0
            for c in nd['colors']:
                r, g, b = c[0], c[1], c[2]
                mx_c, mn_c = max(r, g, b), min(r, g, b)
                is_paint = (mn_c >= 0.58 and mx_c - mn_c < 0.03)
                is_non = (mx_c < 0.10 or (mx_c - mn_c) >= 0.06)
                if is_paint:
                    paint_n += 1
                if not (is_paint or is_non):
                    errs.append(f'[B] GLB {name}: bad COLOR_0 ({r:.3f},{g:.3f},{b:.3f})')
                    break
            if paint_n == 0:
                errs.append(f'[B] GLB {name}: no paintable vertices found!')
        lines.append(
            f'{name:20s} {tot_tris:5d} {limit:5d} {sz[0]:.3f} x {sz[1]:.3f} x {sz[2]:.3f} '
            f'{nd["min"][1]:7.3f} {nd["min"][2]:7.3f} {flags:6s} {",".join(nd["attrs"])}'
        )
        if 'N' in flags:
            nn = nodes[name + '_nur']
            nsz = (nn['max'][0] - nn['min'][0], nn['max'][1] - nn['min'][1], nn['max'][2] - nn['min'][2])
            lines.append(
                f'  + {name+"_nur":16s} {nn["tris"]:5d}       {nsz[0]:.3f} x {nsz[1]:.3f} x {nsz[2]:.3f} '
                f'{nn["min"][1]:7.3f} {nn["min"][2]:7.3f}'
            )
    lines.append('---')
    if errs:
        lines.append('ERRORS:\n  ' + '\n  '.join(errs))
        report = '\n'.join(lines)
        print(report)
        raise AssertionError('GLB verification failed:\n  ' + '\n  '.join(errs))
    lines.append('ALL GLB CHECKS PASSED')
    report = '\n'.join(lines)
    print(report)
    return report


# =====================================================================
# PREVIEW RENDERING (Backface Culling YOQILGAN, 1.75 m odam ustunchasi)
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
        sh.inputs['Roughness'].default_value = 0.65
        nt.links.new(vc.outputs['Color'], sh.inputs['Base Color'])
    nt.links.new(geo.outputs['Backfacing'], mix.inputs['Fac'])
    nt.links.new(sh.outputs[0], mix.inputs[1])
    nt.links.new(trp.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return mat


def _build_scale_post():
    """1.75 m odam bo'yi uchun oddiy o'lchov ustunchasi (faqat preview'da)."""
    p = Part('_scale_175')
    add_cyl_y(p, 0.0, 0.000, 0.030, 0.0, 0.140, 0.120, C(0x3a424c), n=12)
    add_cyl_y(p, 0.0, 0.030, 1.730, 0.0, 0.045, 0.045, C(0xe86c28), n=12)
    for hy in (0.50, 1.00, 1.50):
        add_cyl_y(p, 0.0, hy - 0.015, hy + 0.015, 0.0, 0.056, 0.056, C(0xf5f5f5), n=12)
    add_cyl_y(p, 0.0, 1.730, 1.750, 0.0, 0.080, 0.060, C(0x22262c), n=12)
    return p


def _save_img(arr, w, h, path):
    im = bpy.data.images.new(os.path.basename(path), w, h)
    im.pixels.foreach_set(arr.ravel())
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
    sc.cycles.samples = 8
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.72, 0.78, 0.85, 1.0)

    mat_vc = _make_cull_mat('vc', emission=False)
    mat_em = _make_cull_mat('vc_em', emission=True)

    for rot, energy in (((0.85, 0.22, 0.55), 1.8), ((1.05, -0.25, -2.35), 0.9)):
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = energy
        sun.rotation_euler = rot
        sc.collection.objects.link(sun)

    # Pol tekisligi
    gm = bpy.data.meshes.new('_ground')
    gm.from_pydata([(-14, -14, -0.002), (14, -14, -0.002), (14, 14, -0.002), (-14, 14, -0.002)], [], [(0, 1, 2, 3)])
    gmat = bpy.data.materials.new('_gmat')
    gmat.use_nodes = True
    gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.64, 0.69, 0.72, 1.0)
    gmat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.92
    gm.materials.append(gmat)
    sc.collection.objects.link(bpy.data.objects.new('_ground', gm))

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 40
    cam.data.clip_end = 100
    sc.collection.objects.link(cam)
    sc.camera = cam

    post = _build_scale_post()

    def aim(pos_glb, tgt_glb):
        p, t = PT(*pos_glb), PT(*tgt_glb)
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()

    def place(name, loc=(0.0, 0.0, 0.0), ry=0.0, dye_rgb=None):
        objs = []
        o = all_parts[name].to_object(name=f'_p_{name}', dye_rgb=dye_rgb)
        o.location = PT(*loc)
        o.rotation_euler = (0.0, 0.0, ry)
        o.data.materials.append(mat_vc)
        objs.append(o)
        nn = name + '_nur'
        if nn in all_parts:
            no = all_parts[nn].to_object(name=f'_n_{name}')
            no.location = PT(*loc)
            no.rotation_euler = (0.0, 0.0, ry)
            no.data.materials.append(mat_em)
            objs.append(no)
        return objs

    def place_post(loc):
        o = post.to_object(name='_post')
        o.location = PT(*loc)
        o.data.materials.append(mat_vc)
        return [o]

    def add_wall(cx, cy, cz, wx, wy, col=(0.82, 0.87, 0.90)):
        wp = Part('_wall')
        add_box(wp, cx, cy, cz - 0.04, wx, wy, 0.08, col)
        o = wp.to_object(name='_wall')
        o.data.materials.append(mat_vc)
        return [o]

    def clear_objs(objs):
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

    GW, GH = 1280, 720

    # 1) Qabulxona
    objs = []
    objs += add_wall(0.0, 1.35, -1.25, 8.2, 2.7)
    objs += place('qabul_stoli', (-0.95, 0.0, 0.05))
    objs += place('kutish_qator', (1.25, 0.0, -0.55))
    objs += place('navbat_apparati', (0.50, 0.0, 0.45))
    objs += place('tablo', (-0.85, 1.85, -1.20))
    objs += place('suv_kuler', (2.55, 0.0, -0.75))
    objs += place_post((-2.45, 0.0, 0.05))
    aim((0.40, 2.00, 6.45), (0.05, 0.90, -0.35))
    _save_img(snap(GW, GH, os.path.join(out_dir, '_s1.png')), GW, GH, os.path.join(out_dir, 'shifoxona_1_qabulxona.png'))
    clear_objs(objs)

    # 2) Shifokor xonasi
    objs = []
    objs += add_wall(0.0, 1.35, -1.45, 8.6, 2.7)
    objs += place('shifokor_stoli', (-1.20, 0.0, 0.05))
    objs += place('shifokor_kursi', (-0.42, 0.0, -0.82), ry=0.55)
    objs += place('kushetka', (1.85, 0.0, -0.25))
    objs += place('dori_shkafi', (0.28, 0.0, -1.15))
    objs += place('tarozi', (1.12, 0.0, -0.95))
    objs += place('koz_jadvali', (-1.20, 1.18, -1.40))
    objs += place('qol_yuvgich', (2.75, 0.0, -1.08))
    objs += place_post((-2.30, 0.0, 0.15))
    aim((0.65, 2.10, 6.35), (0.22, 0.85, -0.45))
    _save_img(snap(GW, GH, os.path.join(out_dir, '_s2.png')), GW, GH, os.path.join(out_dir, 'shifoxona_2_shifokor.png'))
    clear_objs(objs)

    # 3) Palata: haqiqiy palatadek yonma-yon
    objs = []
    objs += add_wall(0.0, 1.35, -1.35, 8.0, 2.7)
    objs += place('palata_karavoti', (0.0, 0.0, -0.15))
    objs += place('tumba', (-0.88, 0.0, -0.92))
    objs += place('tomchilatgich', (-0.95, 0.0, 0.15))
    objs += place('monitor_tibbiy', (0.95, 0.0, -0.55))
    objs += place('parda', (1.65, 0.0, 0.05), ry=math.pi * 0.5)
    objs += place('aravacha', (-1.85, 0.0, 0.25), ry=0.35)
    objs += place_post((2.15, 0.0, 0.45))
    aim((-1.15, 2.20, 5.55), (0.15, 0.85, -0.15))
    _save_img(snap(GW, GH, os.path.join(out_dir, '_s3.png')), GW, GH, os.path.join(out_dir, 'shifoxona_3_palata.png'))
    clear_objs(objs)

    # 4) Muolaja va stomatologiya
    objs = []
    objs += add_wall(0.0, 1.35, -1.40, 8.6, 2.7)
    objs += place('stomatolog_kursi', (-0.65, 0.0, -0.10))
    objs += place('muolaja_stoli', (0.85, 0.0, -0.35))
    objs += place('muolaja_chirogi', (1.82, 0.0, 0.05))
    objs += place('rentgen_ekran', (0.75, 1.38, -1.35))
    objs += place('chaqaloq_karavoti', (-2.15, 0.0, 0.05))
    objs += place('chiqindi_idishi', (1.30, 0.0, 0.42))
    objs += place_post((2.48, 0.0, 0.05))
    aim((0.55, 2.15, 6.55), (0.10, 0.90, -0.20))
    _save_img(snap(GW, GH, os.path.join(out_dir, '_s4.png')), GW, GH, os.path.join(out_dir, 'shifoxona_4_muolaja_stomatologiya.png'))
    clear_objs(objs)

    # 5-7) Alohida old (+Z) va yon (+X) ko'rinishlar (1.75 m ustuncha hech narsani to'smaydi!)
    SW, SH = 640, 540
    singles = [
        ('stomatolog_kursi', 'shifoxona_5_stomatolog_kursi.png', (1.05, 0.0, -0.15), (-0.15, 0.0, -1.25), (0.0, 1.00, 0.0), 4.35),
        ('palata_karavoti', 'shifoxona_6_palata_karavoti.png', (0.88, 0.0, -0.15), (-0.15, 0.0, -1.32), (0.0, 0.72, 0.0), 3.85),
        ('aravacha', 'shifoxona_7_aravacha.png', (0.72, 0.0, 0.0), (-0.10, 0.0, -0.82), (0.0, 0.62, 0.0), 2.75),
    ]
    for mname, fname, post_front, post_side, tgt, dist in singles:
        grid = np.ones((SH, SW * 2, 4), np.float32)
        views = [(0.15, tgt[1] + 0.55, dist, post_front), (dist, tgt[1] + 0.55, 0.10, post_side)]
        for ci, (cx_, cy_, cz_, ploc) in enumerate(views):
            objs = place(mname) + place_post(ploc)
            aim((cx_, cy_, cz_), (0.20 if ci == 0 else -0.12, tgt[1], -0.18 if ci == 1 else 0.0))
            grid[:, ci * SW:(ci + 1) * SW] = snap(SW, SH, os.path.join(out_dir, f'_sg_{mname}_{ci}.png'))
            clear_objs(objs)
        _save_img(grid, SW * 2, SH, os.path.join(out_dir, fname))

    # 8) [B] modellar moviy rangga bo'yalgan holda (barchasi ochiq, bir-birini to'smaydi!)
    MOVIY_DYE = C(0x2898c8)
    b_list = [
        ('qabul_stoli', (-1.55, 0.0, -1.15)),
        ('parda', (1.45, 0.0, -1.25)),
        ('palata_karavoti', (-2.15, 0.0, 1.35)),
        ('shifokor_kursi', (-0.75, 0.0, 1.10)),
        ('kushetka', (0.35, 0.0, 1.35)),
        ('stomatolog_kursi', (1.95, 0.0, 1.45)),
    ]
    objs = []
    for bn, bloc in b_list:
        objs += place(bn, bloc, dye_rgb=MOVIY_DYE)
    objs += place_post((0.0, 0.0, -0.95))
    aim((0.15, 3.05, 8.95), (0.05, 0.85, 0.15))
    _save_img(snap(GW, GH, os.path.join(out_dir, '_s8.png')), GW, GH, os.path.join(out_dir, 'shifoxona_8_boyalgan.png'))
    clear_objs(objs)


# =====================================================================
# MAIN
# =====================================================================
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # (name, builder, target_xyz, flags, tri_limit)
    # flags: N=_nur, B=bo'yaladigan, W=devor orqasi z=0
    specs = [
        # A) Qabulxona
        ('qabul_stoli', build_qabul_stoli, (2.40, 1.12, 0.80), 'NB', 900),
        ('kutish_qator', build_kutish_qator, (1.80, 0.82, 0.60), '', 500),
        ('navbat_apparati', build_navbat_apparati, (0.45, 1.40, 0.40), 'N', 350),
        ('tablo', build_tablo, (1.20, 0.50, 0.08), 'NW', 120),
        ('suv_kuler', build_suv_kuler, (0.34, 1.30, 0.34), '', 350),
        # B) Shifokor xonasi
        ('shifokor_stoli', build_shifokor_stoli, (1.40, 1.15, 0.70), 'N', 700),
        ('shifokor_kursi', build_shifokor_kursi, (0.62, 1.05, 0.62), 'B', 500),
        ('kushetka', build_kushetka, (0.70, 0.95, 1.90), 'B', 400),
        ('dori_shkafi', build_dori_shkafi, (0.90, 1.90, 0.42), '', 800),
        ('tarozi', build_tarozi, (0.55, 1.50, 0.60), '', 350),
        ('koz_jadvali', build_koz_jadvali, (0.60, 0.85, 0.10), 'NW', 250),
        ('qol_yuvgich', build_qol_yuvgich, (0.60, 1.45, 0.50), '', 450),
        # D) Palata
        ('palata_karavoti', build_palata_karavoti, (1.00, 1.10, 2.15), 'B', 1200),
        ('tumba', build_tumba, (0.45, 0.95, 0.42), '', 350),
        ('tomchilatgich', build_tomchilatgich, (0.55, 2.00, 0.55), '', 350),
        ('monitor_tibbiy', build_monitor_tibbiy, (0.50, 1.45, 0.50), 'N', 500),
        ('parda', build_parda, (2.00, 2.10, 0.12), 'B', 500),
        ('aravacha', build_aravacha, (0.68, 0.95, 1.10), '', 1100),
        # E) Muolaja va stomatologiya
        ('muolaja_stoli', build_muolaja_stoli, (0.75, 1.00, 0.50), '', 600),
        ('stomatolog_kursi', build_stomatolog_kursi, (1.40, 2.10, 2.00), 'NB', 2200),
        ('rentgen_ekran', build_rentgen_ekran, (0.80, 0.55, 0.08), 'NW', 250),
        ('muolaja_chirogi', build_muolaja_chirogi, (0.75, 1.85, 0.60), 'N', 500),
        ('chaqaloq_karavoti', build_chaqaloq_karavoti, (0.50, 1.00, 0.80), '', 500),
        ('chiqindi_idishi', build_chiqindi_idishi, (0.34, 0.62, 0.34), '', 200),
    ]

    all_parts = {}
    ordered = []
    build_errs = []
    for name, fn, tgt, flags, limit in specs:
        res = fn()
        if isinstance(res, tuple):
            part, nur = res
            grp = [part, nur]
            ordered.extend(grp)
            all_parts[name] = part
            all_parts[name + '_nur'] = nur
        else:
            part = res
            grp = [part]
            ordered.append(part)
            all_parts[name] = part
        if 'B' in flags:
            try:
                check_paintable_part(part)
            except AssertionError as e:
                build_errs.append(str(e))
        try:
            check_zfight(grp, name)
        except AssertionError as e:
            build_errs.append(str(e))
        tot_tris = sum(x.tri_count() for x in grp)
        mn = [min(x.bounds_glb()[0][k] for x in grp) for k in range(3)]
        mx = [max(x.bounds_glb()[1][k] for x in grp) for k in range(3)]
        sz = (mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2])
        mark = ''
        if tot_tris > limit:
            mark += ' OVER!'
            build_errs.append(f'TRIS {name}: {tot_tris} > {limit}')
        for ax, s, t in zip('xyz', sz, tgt):
            if abs(s - t) / t > 0.03:
                mark += f' BAD_{ax.upper()}({s:.3f}/{t:.3f})'
                build_errs.append(f'BBOX {name}.{ax}: {s:.3f} vs {t:.3f}')
        print(f'BUILD {name:20s}: {tot_tris:4d}/{limit:4d} tris  {sz[0]:.3f}x{sz[1]:.3f}x{sz[2]:.3f}  min_y={part.bounds_glb()[0][1]:.3f} min_z={part.bounds_glb()[0][2]:.3f}{mark}')
    if build_errs:
        raise AssertionError('BUILD ERRORS:\n  ' + '\n  '.join(build_errs))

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

    report = verify_glb(OUT, specs)
    rep_dir = os.path.join(ROOT, PREV) if (PREV and not os.path.isabs(PREV)) else (PREV or os.path.join(ROOT, 'export'))
    os.makedirs(rep_dir, exist_ok=True)
    with open(os.path.join(rep_dir, 'shifoxona_tekshiruv.txt'), 'w', encoding='utf-8') as f:
        f.write(report + '\n')

    if PREV:
        render_previews(all_parts, rep_dir)


if __name__ == '__main__':
    main()
