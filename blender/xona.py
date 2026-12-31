# Andijon RP - Ichki jihozlar (xona.glb)
# 1-bosqich (tasdiqlash uchun): stul, stol_kafe, javon_baland, mol_ovqat, karavot, gilam
#   blender -b --factory-startup -P blender/xona.py -- [--preview export]
# Natija: public/models/xona.glb (Y tepaga, oldi +Z, faqat COLOR_0 vertex color, material/skelet/animatsiya yo'q)
import bpy, bmesh, math, os, sys
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'xona.glb')
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREV = ARG[ARG.index('--preview') + 1] if '--preview' in ARG else None

# sRGB hex -> linear RGB
C = lambda h: tuple((((h >> s) & 255) / 255.0) ** 2.2 for s in (16, 8, 0))
# GLB (x, y tepaga, z oldinga) -> Blender (x, -z, y)
PT = lambda x, y, z: Vector((x, -z, y))


def lerp_c(a, b, t):
    t = max(0.0, min(1.0, t))
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


# Umumiy ranglar palitrasi
# [B] bo'yaladigan jihoz qismlari: o'yin faqat lo > 0.12 && hi - lo < 0.06 bo'lgan oq/kulrangni bo'yaydi
B_WHITE = (1.0, 1.0, 1.0)
B_SHADE1 = (0.80, 0.80, 0.80)
B_SHADE2 = (0.60, 0.60, 0.60)
# [B] bo'yalmaydigan yog'och va qora qismlar (lo < 0.12)
B_WOOD = C(0x4a2e1b)
B_WOOD_DK = C(0x311d11)
B_DARK = C(0x1e1714)

# Stol va mebel yog'ochlari
OAK_TOP = C(0xb8814a)
OAK_MID = C(0xa56e39)
OAK_EDGE = C(0x7c4e28)
CAST_IRON = C(0x23262a)
CAST_HI = C(0x393e44)

WALNUT = C(0x5b3720)
WALNUT_DK = C(0x3d2414)
WALNUT_PANEL = C(0x7c4e2d)
BRASS_TRIM = C(0xb58a48)

# Javon ranglari
SHELF_SIDE = C(0x353b42)
SHELF_KICK = C(0x24282c)
SHELF_BACK = C(0xe5e0d5)
SHELF_BACK_SH = C(0xd0cabd)
SHELF_TOP = C(0xf3f0e8)
SHELF_UND = C(0xd6d0c4)
SHELF_RAIL = C(0x475664)
SHELF_TRIM = C(0xd8d1c2)

# Karavot matolari
MATT_TOP = C(0xf4f0e7)
MATT_SIDE = C(0xdfd9cc)
SHEET_WHT = C(0xf7f4ec)
SHEET_SH = C(0xe0dad0)
QUILT_HI = C(0xa83242)
QUILT_DK = C(0x761d29)
QUILT_GOLD = C(0xcfa04c)
PILLOW_HI = C(0xfaf7f0)
PILLOW_SH = C(0xded8cc)

# Gilam milliy ranglari (shaxmat kataksiz)
RUG_CRIMSON = C(0x94202c)
RUG_DEEP = C(0x6e141e)
RUG_NAVY = C(0x1c2e48)
RUG_GOLD = C(0xd6a44a)
RUG_IVORY = C(0xefe4c8)
RUG_FRINGE = C(0xe4dac0)
RUG_SIDE = C(0x5a121a)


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


def _finalize_bm(part, verts, faces, cols, glb_verts=None, vert_fn=None):
    bm = bmesh.new()
    bv = [bm.verts.new(v) for v in verts]
    bm.verts.ensure_lookup_table()
    for f in faces:
        bm.faces.new([bv[k] for k in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    if vert_fn is not None and glb_verts is not None:
        vc = [vert_fn(*glb_verts[i]) for i in range(len(glb_verts))]
        out_cols = [[vc[v.index] for v in f.verts] for f in bm.faces]
    else:
        out_cols = cols
    part.add_raw([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], out_cols)
    bm.free()


def add_quad(part, pts_glb, col, vert_fn=None):
    """Bitta to'rtburchak yuz (masalan yorliq yoki dekor panel)."""
    verts = [PT(*p) for p in pts_glb]
    if vert_fn is not None:
        cols = [[vert_fn(*p) for p in pts_glb]]
    else:
        cols = col
    part.add_raw(verts, [(0, 1, 2, 3)], cols)


def add_box(part, cx, cy, cz, wx, wy, wz, col, rx=0.0, ry=0.0, rz=0.0,
            top_col=None, bot_col=None, front_col=None, back_col=None, side_col=None,
            cap0=True, cap1=True, vert_fn=None):
    hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
    raw = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
    ]
    rot = Euler((rx, ry, rz), 'XYZ').to_matrix()
    gverts = [rot @ Vector(p) + Vector((cx, cy, cz)) for p in raw]
    verts = [PT(*g) for g in gverts]
    face_defs = [
        ((0, 3, 2, 1), back_col or col),
        ((4, 5, 6, 7), front_col or col),
        ((0, 4, 7, 3), side_col or col),
        ((1, 2, 6, 5), side_col or col),
    ]
    if cap0:
        face_defs.append(((0, 1, 5, 4), bot_col or col))
    if cap1:
        face_defs.append(((2, 3, 7, 6), top_col or col))
    faces = [f for f, _ in face_defs]
    cols = [c for _, c in face_defs]
    _finalize_bm(part, verts, faces, cols, glb_verts=[(g.x, g.y, g.z) for g in gverts], vert_fn=vert_fn)


def add_chamfer_box(part, cx, cy, cz, wx, wy, wz, ch_xz, ch_y, col_top, col_side, col_bot=None):
    """Pahli yostiq/stol/matras qutisi. Tashqi o'lchami aniq wx x wy x wz."""
    hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
    ix, iz = max(0.004, hx - ch_xz), max(0.004, hz - ch_xz)
    iy = max(0.002, hy - ch_y)
    rings_spec = [
        (-hy, ix, iz),
        (-iy, hx, hz),
        (iy, hx, hz),
        (hy, ix, iz),
    ]
    verts = []
    for dy, rx, rz in rings_spec:
        for sx, sz in ((-rx, -rz), (rx, -rz), (rx, rz), (-rx, rz)):
            verts.append(PT(cx + sx, cy + dy, cz + sz))
    c_bot = col_bot or col_side
    faces, cols = [], []
    for ri in range(3):
        a = ri * 4
        b = (ri + 1) * 4
        rc = col_side if ri == 1 else (c_bot if ri == 0 else lerp_c(col_top, col_side, 0.45))
        for i in range(4):
            j = (i + 1) % 4
            faces.append((a + i, a + j, b + j, b + i))
            cols.append(rc)
    faces.append((3, 2, 1, 0))
    cols.append(c_bot)
    faces.append((12, 13, 14, 15))
    cols.append(col_top)
    _finalize_bm(part, verts, faces, cols)


def add_cyl(part, cx, cy, cz, r0, r1, h, col, n=12, axis='Y', cap0=True, cap1=True,
            color_fn=None, top_col=None, bot_col=None):
    hy = h * 0.5
    def mp(x, y, z):
        if axis == 'Y': return PT(cx + x, cy + y, cz + z)
        if axis == 'X': return PT(cx + y, cy + x, cz + z)
        return PT(cx + x, cy + z, cz + y)
    r_bot = [mp(r0 * math.cos(2 * math.pi * i / n), -hy, r0 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r_top = [mp(r1 * math.cos(2 * math.pi * i / n),  hy, r1 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    faces, cols = [], []
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(color_fn(i) if color_fn else col)
    if cap0:
        faces.append(tuple(range(n - 1, -1, -1)))
        cols.append(bot_col or col)
    if cap1:
        faces.append(tuple(range(n, 2 * n)))
        cols.append(top_col or col)
    _finalize_bm(part, r_bot + r_top, faces, cols)


def add_lathe(part, cx, cz, profile, n=20, cap0=True, cap1=True, bot_col=None, top_col=None, ang_offset=0.0):
    """profile: [(y, r, col), ...]. n 4 ga karrali bo'lsa X/Z o'lchami aniq ±r."""
    verts = []
    for y, r, _ in profile:
        for i in range(n):
            a = 2.0 * math.pi * i / n + ang_offset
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
        top_start = (len(profile) - 1) * n
        faces.append(tuple(range(top_start, top_start + n)))
        cols.append(top_col or profile[-1][2])
    _finalize_bm(part, verts, faces, cols)


def add_rod(part, a, b, r0, r1, col, n=6, cap0=True, cap1=True):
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


def _ring(y, rx, rz, cx=0.0, cz=0.0, n=10, p=0.92, ripple=None):
    pts = []
    gpts = []
    for i in range(n):
        a = 2.0 * math.pi * (i + 0.5) / n
        ca, sa = math.cos(a), math.sin(a)
        k = ripple(a, i) if ripple else 1.0
        x = cx + math.copysign(abs(ca) ** p, ca) * rx * k
        z = cz + math.copysign(abs(sa) ** p, sa) * rz * k
        gpts.append((x, y, z))
        pts.append(PT(x, y, z))
    return pts, gpts


def add_loft(part, secs, col, n=10, p=0.9, cap0=True, cap1=True, color_fn=None, ripple=None, vert_fn=None):
    rings, verts, gverts = [], [], []
    for ri, s in enumerate(secs):
        y, rx, rz, cx, cz = s
        rp = (lambda a, i, r_=ri, y_=y: ripple(r_, a, i, y_)) if ripple else None
        pts, gpts = _ring(y, rx, rz, cx, cz, n=n, p=p, ripple=rp)
        base = len(verts)
        verts.extend(pts)
        gverts.extend(gpts)
        rings.append(list(range(base, base + n)))
    faces, cols = [], []
    for ri in range(len(rings) - 1):
        a, b = rings[ri], rings[ri + 1]
        ym = 0.5 * (secs[ri][0] + secs[ri + 1][0])
        for i in range(n):
            j = (i + 1) % n
            faces.append((a[i], a[j], b[j], b[i]))
            cols.append(color_fn(ri, i, ym) if color_fn else col)
    if cap0:
        faces.append(tuple(rings[0][::-1]))
        cols.append(color_fn(0, -1, secs[0][0]) if color_fn else col)
    if cap1:
        faces.append(tuple(rings[-1]))
        cols.append(color_fn(len(rings) - 1, -1, secs[-1][0]) if color_fn else col)
    _finalize_bm(part, verts, faces, cols, glb_verts=gverts, vert_fn=vert_fn)


def add_grid_patch(part, x0, x1, z0, z1, y_fn, nx, nz, vert_fn):
    """Silliq vert_fn rangli bo'lingan yuz (shaxmat kataksiz)."""
    gverts = []
    verts = []
    for iz in range(nz + 1):
        tz = iz / nz
        z = z0 + (z1 - z0) * tz
        for ix in range(nx + 1):
            tx = ix / nx
            x = x0 + (x1 - x0) * tx
            y = y_fn(x, z, tx, tz)
            gverts.append((x, y, z))
            verts.append(PT(x, y, z))
    vc = [vert_fn(*g) for g in gverts]
    faces, cols = [], []
    row = nx + 1
    for iz in range(nz):
        for ix in range(nx):
            a = iz * row + ix
            b = a + 1
            c = a + row + 1
            d = a + row
            # yuzi tepaga qarasin: teskari aylansa, o'yinda ko'rinmaydi
            faces.append((a, d, c, b))
            cols.append([vc[a], vc[d], vc[c], vc[b]])
    part.add_raw(verts, faces, cols)


def add_extruded_poly_y(part, pts_xz, y0, y1, col_top, col_side=None, cap0=False):
    """XZ tekisligidagi ko'pburchakni [y0, y1] oralig'ida chiqaradi."""
    n = len(pts_xz)
    verts = [PT(x, y0, z) for x, z in pts_xz] + [PT(x, y1, z) for x, z in pts_xz]
    sc = col_side or lerp_c(col_top, CAST_IRON, 0.25)
    faces, cols = [], []
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(sc)
    faces.append(tuple(range(n, 2 * n)))
    cols.append(col_top)
    if cap0:
        faces.append(tuple(range(n - 1, -1, -1)))
        cols.append(sc)
    _finalize_bm(part, verts, faces, cols)


def add_frame_band_y(part, wx_out, wz_out, wx_in, wz_in, y0, y1, col_top, col_side=None):
    """Gilam hoshiyasi (4 ta yupqa qism, z-fighting yo'q)."""
    ox, oz = wx_out * 0.5, wz_out * 0.5
    ix, iz = wx_in * 0.5, wz_in * 0.5
    sc = col_side or lerp_c(col_top, CAST_IRON, 0.22)
    h = y1 - y0
    ym = 0.5 * (y0 + y1)
    # Shimol/Janub (X bo'ylab to'liq)
    bw_z = oz - iz
    add_box(part, 0.0, ym, -(iz + bw_z * 0.5), wx_out, h, bw_z, sc, top_col=col_top, cap0=False)
    add_box(part, 0.0, ym,  (iz + bw_z * 0.5), wx_out, h, bw_z, sc, top_col=col_top, cap0=False)
    # G'arb/Sharq (ichki Z bo'ylab)
    bw_x = ox - ix
    add_box(part, -(ix + bw_x * 0.5), ym, 0.0, bw_x, h, wz_in, sc, top_col=col_top, cap0=False)
    add_box(part,  (ix + bw_x * 0.5), ym, 0.0, bw_x, h, wz_in, sc, top_col=col_top, cap0=False)


def oct_pts(cx, cz, rx, rz, k=0.414):
    """Buxoro/Andijon gilamidagi qadamli sakkizburchak gul shakli."""
    ax, bx = rx, rx * k
    az, bz = rz, rz * k
    return [
        (cx + ax, cz + bz), (cx + bx, cz + az),
        (cx - bx, cz + az), (cx - ax, cz + bz),
        (cx - ax, cz - bz), (cx - bx, cz - az),
        (cx + bx, cz - az), (cx + ax, cz - bz),
    ]


def diamond_pts(cx, cz, rx, rz):
    return [(cx + rx, cz), (cx, cz + rz), (cx - rx, cz), (cx, cz - rz)]


# =====================================================================
# 1. STUL [B] (0.42 x 0.99 x 0.44, o'tirg'ichi y = 0.46, suyanchiq -Z)
# =====================================================================
def build_stul():
    p = Part('stul')
    # 4 ta to'q yong'oq yog'och oyoqlar (B_WOOD / B_DARK -> o'yin bo'yamaydi)
    for sx in (-1, 1):
        # Old oyoqlar
        add_rod(p, (sx * 0.180, 0.001, 0.188), (sx * 0.174, 0.415, 0.172), 0.017, 0.021, B_WOOD, n=6)
        add_cyl(p, sx * 0.180, 0.014, 0.188, 0.017, 0.017, 0.028, B_DARK, n=6)
        # Orqa oyoq + suyanchiq ustuni (bir oz orqaga qiya, z = -0.220 gacha)
        add_rod(p, (sx * 0.180, 0.001, -0.176), (sx * 0.176, 0.420, -0.156), 0.017, 0.021, B_WOOD, n=6)
        add_cyl(p, sx * 0.180, 0.014, -0.176, 0.017, 0.017, 0.028, B_DARK, n=6)
        add_rod(p, (sx * 0.176, 0.415, -0.156), (sx * 0.178, 0.975, -0.204), 0.020, 0.017, B_WOOD, n=6)
        # Yon pastki bog'lagich
        add_rod(p, (sx * 0.178, 0.165, -0.168), (sx * 0.178, 0.165, 0.182), 0.011, 0.011, B_WOOD_DK, n=6)
        # O'tirg'ich osti ramka
        add_box(p, sx * 0.174, 0.394, 0.008, 0.026, 0.042, 0.330, B_WOOD_DK)

    # Old, orqa va ko'ndalang yog'och bog'lagichlar
    add_box(p, 0.0, 0.394, 0.170, 0.340, 0.042, 0.026, B_WOOD_DK)
    add_box(p, 0.0, 0.394, -0.156, 0.340, 0.042, 0.026, B_WOOD_DK)
    add_rod(p, (-0.178, 0.165, 0.020), (0.178, 0.165, 0.020), 0.011, 0.011, B_WOOD_DK, n=6)
    add_rod(p, (-0.178, 0.165, -0.168), (0.178, 0.165, -0.168), 0.011, 0.011, B_WOOD_DK, n=6)

    # Yuqori suyanchiq yog'och qoshi (aniq y = 0.990, orqa z = -0.220)
    add_box(p, 0.0, 0.971, -0.204, 0.392, 0.038, 0.032, B_WOOD, rx=-0.09)
    # Pastki suyanchiq yog'och chizig'i
    add_box(p, 0.0, 0.540, -0.166, 0.348, 0.028, 0.024, B_WOOD_DK, rx=-0.09)

    # [B] O'tirg'ich yostig'i: sof oq tepa, och kulrang soyali yonlari (tepa y = 0.460)
    add_chamfer_box(p, 0.0, 0.434, 0.020, 0.420, 0.052, 0.400, 0.020, 0.012,
                    col_top=B_WHITE, col_side=B_SHADE1, col_bot=B_SHADE2)

    # [B] Suyanchiq yostig'i: sof oq old (+Z), och kulrang chetlari/orqasi
    add_box(p, 0.0, 0.752, -0.184, 0.344, 0.392, 0.036, B_SHADE1, rx=-0.09,
            front_col=B_WHITE, back_col=B_SHADE2, top_col=B_SHADE1, bot_col=B_SHADE2)
    return p


# =====================================================================
# 2. STOL_KAFE (dumaloq diametri 0.88, balandligi 0.76, bitta oyoqli)
# =====================================================================
def build_stol_kafe():
    p = Part('stol_kafe')
    # Yagona quyma temir taglik, burma ustun va stol ustki plitasi (n=12/24 -> <= 700 tris)
    profile = [
        (0.000, 0.245, CAST_IRON),
        (0.022, 0.242, CAST_IRON),
        (0.044, 0.165, CAST_HI),
        (0.068, 0.064, CAST_IRON),
        (0.098, 0.044, CAST_IRON),
        (0.118, 0.056, CAST_HI),
        (0.136, 0.040, CAST_IRON),
        (0.628, 0.038, CAST_IRON),
        (0.652, 0.058, CAST_HI),
        (0.680, 0.048, CAST_IRON),
        (0.706, 0.165, CAST_IRON),
        (0.722, 0.165, CAST_IRON),
    ]
    add_lathe(p, 0.0, 0.0, profile, n=12, cap0=True, cap1=False, bot_col=CAST_IRON)

    # Kichik rezina oyoqchalar (tagida y = 0.000)
    for i in range(4):
        a = math.pi * 0.25 + i * math.pi * 0.5
        add_cyl(p, math.cos(a) * 0.215, 0.005, math.sin(a) * 0.215, 0.022, 0.022, 0.010, B_DARK, n=6, cap0=False)

    # Iliq eman yog'och dumaloq ust (y = 0.722..0.760, n=24 -> aniq r = 0.440, d = 0.880 m)
    top_profile = [
        (0.722, 0.422, OAK_EDGE),
        (0.732, 0.440, OAK_EDGE),
        (0.750, 0.440, OAK_EDGE),
        (0.759, 0.428, OAK_TOP),
    ]
    add_lathe(p, 0.0, 0.0, top_profile, n=24, cap0=True, cap1=True,
              bot_col=OAK_EDGE, top_col=OAK_TOP)
    # Ichki yengil yog'och halqa aksenti (aniq y = 0.7600)
    add_cyl(p, 0.0, 0.7595, 0.0, 0.295, 0.295, 0.001, OAK_MID, n=16, cap0=False, cap1=True)
    return p


# =====================================================================
# 3. JAVON_BALAND (0.90 x 2.30 x 0.46, 5 tokcha: 0.155/0.575/0.995/1.415/1.835)
# =====================================================================
def build_javon_baland():
    p = Part('javon_baland')
    # Yon devorlar (x = ±0.450 tekis -> yonma-yon qo'yilganda tirqish qolmaydi)
    for sx in (-1, 1):
        add_box(p, sx * 0.439, 1.150, -0.005, 0.022, 2.300, 0.450, SHELF_SIDE,
                top_col=SHELF_SIDE, front_col=SHELF_TRIM)
    # Orqa yopiq devor (-Z)
    add_box(p, 0.0, 1.110, -0.218, 0.856, 2.220, 0.024, SHELF_BACK,
            back_col=SHELF_SIDE, front_col=SHELF_BACK)
    # Pastki taglik (sokol)
    add_box(p, 0.0, 0.0625, 0.002, 0.856, 0.125, 0.420, SHELF_KICK)
    # Yuqori soyabon/peshtoq (max y = 2.300, old z = +0.230)
    add_box(p, 0.0, 2.260, -0.003, 0.900, 0.080, 0.454, SHELF_SIDE,
            front_col=SHELF_SIDE, top_col=SHELF_SIDE)
    add_box(p, 0.0, 2.248, 0.227, 0.860, 0.026, 0.006, SHELF_TRIM, cap0=False, cap1=False)

    # 5 ta tokcha: ustining balandligi ANIQ 0.155 / 0.575 / 0.995 / 1.415 / 1.835
    for yt in (0.155, 0.575, 0.995, 1.415, 1.835):
        thick = 0.030
        add_box(p, 0.0, yt - thick * 0.5, 0.009, 0.856, thick, 0.430, SHELF_TOP,
                top_col=SHELF_TOP, bot_col=SHELF_UND, front_col=SHELF_RAIL)
        # Narx lentasi / oldingi hoshiya (z = +0.230)
        add_box(p, 0.0, yt - 0.017, 0.227, 0.856, 0.030, 0.006, SHELF_RAIL,
                top_col=SHELF_TRIM, front_col=SHELF_RAIL)
        # Orqa kichik soya chizig'i
        add_box(p, 0.0, yt + 0.010, -0.203, 0.856, 0.020, 0.006, SHELF_BACK_SH, cap0=False, cap1=False)
    return p


# =====================================================================
# 4. MOL_OVQAT (0.84 x <=0.34 x 0.32, <= 250 uchburchak)
#    quti, banka, qop
# =====================================================================
def build_mol_ovqat():
    p = Part('mol_ovqat')
    # Chap tomon: 3 ta rangli oziq-ovqat qutisi (y = 0 dan)
    # Qizil makaron/yorma qutisi
    add_box(p, -0.355, 0.145, -0.025, 0.128, 0.290, 0.110, C(0xc6352b), top_col=C(0xd8463b), cap0=False)
    add_quad(p, [(-0.415, 0.165, 0.031), (-0.295, 0.165, 0.031), (-0.295, 0.235, 0.031), (-0.415, 0.235, 0.031)], C(0xf2cb5c))
    # Yashil choy qutisi
    add_box(p, -0.222, 0.115, 0.045, 0.112, 0.230, 0.095, C(0x287846), top_col=C(0x3a8f58), cap0=False)
    add_quad(p, [(-0.274, 0.110, 0.0935), (-0.170, 0.110, 0.0935), (-0.170, 0.175, 0.0935), (-0.274, 0.175, 0.0935)], C(0xf4eee0))
    # Sariq pechenye/un qutisi
    add_box(p, -0.245, 0.095, -0.088, 0.130, 0.190, 0.125, C(0xdba026), top_col=C(0xeab53f), cap0=False)

    # O'rta: 2 ta banka (murabbo va asal) + 2 ta konserva idishi
    # Murabbo bankasi
    add_lathe(p, -0.075, -0.055, [
        (0.000, 0.056, C(0x9d2228)),
        (0.155, 0.058, C(0xb42a32)),
        (0.185, 0.046, C(0xe5dfd0)),
        (0.215, 0.048, C(0xcfa042)),
    ], n=6, cap0=False, cap1=True, top_col=C(0xe2b858))
    # Asal bankasi
    add_lathe(p, 0.058, -0.068, [
        (0.000, 0.054, C(0xcf841c)),
        (0.135, 0.056, C(0xe29a2c)),
        (0.162, 0.044, C(0xe8e2d6)),
        (0.190, 0.046, C(0xf4efe4)),
    ], n=6, cap0=False, cap1=True, top_col=C(0xf7f3ea))
    # 2 ta konserva (old qator)
    add_cyl(p, -0.068, 0.056, 0.078, 0.048, 0.048, 0.112, C(0x2b62a2), n=6, cap0=False, cap1=True, top_col=C(0xc9ced4))
    add_cyl(p, 0.048, 0.048, 0.088, 0.046, 0.046, 0.096, C(0xc4432a), n=6, cap0=False, cap1=True, top_col=C(0xc9ced4))

    # O'ng tomon: bog'langan guruch/un qopchasi (aniq x <= 0.420, y <= 0.305)
    add_loft(p, [
        (0.000, 0.105, 0.095, 0.285, 0.005),
        (0.095, 0.134, 0.118, 0.285, 0.005),
        (0.205, 0.092, 0.084, 0.285, 0.005),
        (0.245, 0.046, 0.042, 0.285, 0.005),
        (0.295, 0.082, 0.068, 0.285, 0.005),
    ], C(0xd4bc94), n=8, p=0.9, cap0=False, cap1=True, vert_fn=lambda x, y, z: (
        C(0xdfcca6) if y > 0.27 else
        (C(0x6e4a28) if 0.22 <= y <= 0.26 else
        (C(0xb6392e) if 0.08 <= y <= 0.13 and z > 0.0 else C(0xd4bc94)))
    ))
    return p


# =====================================================================
# 5. KARAVOT (1.70 x 0.95 x 2.10, bosh tomoni -Z, ko'rpa va 2 yostiq)
# =====================================================================
def build_karavot():
    p = Part('karavot')
    # 4 ta asosiy ustun/oyoq (yong'oq yog'och)
    for sx in (-1, 1):
        # Bosh tomon (-Z) ustunlari (balandligi 0.935)
        add_box(p, sx * 0.812, 0.4675, -1.012, 0.076, 0.935, 0.076, WALNUT_DK, top_col=BRASS_TRIM)
        # Oyoq tomon (+Z) ustunlari (balandligi 0.465)
        add_box(p, sx * 0.812, 0.2325, 1.012, 0.076, 0.465, 0.076, WALNUT_DK, top_col=BRASS_TRIM)
        # Yon qirralar
        add_box(p, sx * 0.812, 0.235, 0.000, 0.048, 0.170, 1.960, WALNUT, top_col=WALNUT_PANEL)

    # Bosh tomon taxtasi (-Z, aniq z = -1.050, tepasi y = 0.950)
    add_box(p, 0.0, 0.560, -1.014, 1.560, 0.720, 0.056, WALNUT)
    # Bezakli chuqurlashtirilgan panellar (bosh taxta +Z yuzida)
    for sx in (-0.42, 0.42):
        add_box(p, sx, 0.625, -0.980, 0.660, 0.460, 0.018, WALNUT_PANEL, top_col=BRASS_TRIM)
    # Yuqori toj (max y = 0.950, kengligi aniq 1.700)
    add_box(p, 0.0, 0.928, -1.015, 1.700, 0.044, 0.070, WALNUT_DK, top_col=BRASS_TRIM)

    # Oyoq tomon taxtasi (+Z, aniq z = +1.050)
    add_box(p, 0.0, 0.295, 1.014, 1.560, 0.290, 0.054, WALNUT)
    add_box(p, 0.0, 0.452, 1.016, 1.700, 0.036, 0.068, WALNUT_DK, top_col=BRASS_TRIM)
    # Tag karkas
    add_box(p, 0.0, 0.240, 0.000, 1.580, 0.120, 1.980, WALNUT_DK, cap0=False)

    # Oq matras (y = 0.310..0.515)
    add_chamfer_box(p, 0.0, 0.412, 0.000, 1.570, 0.206, 1.940, 0.045, 0.028,
                    col_top=MATT_TOP, col_side=MATT_SIDE, col_bot=MATT_SIDE)

    # Buklangan oq choyshab cheti (ko'rpa usti)
    add_chamfer_box(p, 0.0, 0.530, -0.455, 1.630, 0.062, 0.175, 0.030, 0.018,
                    col_top=SHEET_WHT, col_side=SHEET_SH, col_bot=SHEET_SH)

    # Qaviq to'q qizil ko'rpa (silliq vert_fn qaviq to'lqinli sirt)
    def quilt_y(x, z, tx, tz):
        wave = 0.012 * math.sin(tx * math.pi * 5.0) * math.sin(tz * math.pi * 5.0)
        edge = math.sin(tx * math.pi)
        return 0.525 + 0.034 * (edge ** 0.35) + wave

    def quilt_col(x, y, z):
        s = 0.5 + 0.5 * math.sin(x * 7.5) * math.cos(z * 6.5)
        if abs(z + 0.365) < 0.06 or z > 0.89:
            return lerp_c(QUILT_GOLD, QUILT_HI, 0.35)
        return lerp_c(QUILT_DK, QUILT_HI, 0.25 + 0.75 * s)

    add_grid_patch(p, -0.822, 0.822, -0.390, 0.960, quilt_y, 12, 12, quilt_col)
    # Ko'rpaning ikki yon va oldingi osilgan qismi
    for sx in (-1, 1):
        add_box(p, sx * 0.824, 0.408, 0.285, 0.030, 0.245, 1.350, QUILT_DK,
                top_col=QUILT_HI, side_col=QUILT_DK, front_col=QUILT_DK)
    add_box(p, 0.0, 0.415, 0.955, 1.676, 0.230, 0.030, QUILT_DK,
            top_col=QUILT_GOLD, front_col=QUILT_DK)

    # 2 ta yumshoq yostiq (-Z tomonda, bosh taxtaga suyangan)
    for sx in (-0.395, 0.395):
        add_loft(p, [
            (0.506, 0.285, 0.160, sx, -0.745),
            (0.558, 0.345, 0.205, sx, -0.745),
            (0.625, 0.320, 0.180, sx, -0.758),
            (0.672, 0.195, 0.095, sx, -0.770),
        ], PILLOW_HI, n=10, p=0.62, cap0=False, cap1=True,
                 vert_fn=lambda x, y, z: PILLOW_HI if y > 0.56 else PILLOW_SH)
    return p


# =====================================================================
# 6. GILAM (3.20 x 0.03 x 2.40, milliy naqshli qizil, shaxmat kataksiz!)
# =====================================================================
def build_gilam():
    p = Part('gilam')
    # Asosiy qizil gilam tagligi (3.08 x 0.017 x 2.40, ikki chetida 0.06 m popuk -> 3.20 m)
    add_box(p, 0.0, 0.0085, 0.0, 3.080, 0.017, 2.400, RUG_SIDE, cap1=False)

    # Asosiy qizil sirt: silliq vert_fn jun jilosi (shaxmat kataksiz!)
    def rug_col(x, y, z):
        r = math.hypot(x / 1.54, z / 1.20)
        return lerp_c(RUG_CRIMSON, RUG_DEEP, min(1.0, r * 0.72))

    add_grid_patch(p, -1.540, 1.540, -1.200, 1.200, lambda x, z, tx, tz: 0.0172, 6, 5, rug_col)

    # Tashqi to'q ko'k hoshiya
    add_frame_band_y(p, 3.040, 2.360, 2.860, 2.180, 0.017, 0.0195, RUG_NAVY, RUG_SIDE)
    # Keng oltin-zar asosiy hoshiya
    add_frame_band_y(p, 2.820, 2.140, 2.460, 1.780, 0.017, 0.0210, RUG_GOLD, RUG_SIDE)
    # Ichki qaymoqrang yupqa hoshiya
    add_frame_band_y(p, 2.420, 1.740, 2.320, 1.640, 0.017, 0.0225, RUG_IVORY, RUG_SIDE)

    # Oltin hoshiya ichida geometrik gul-romb naqshlari (shaxmat kataksiz, alohida shakllar)
    for x in (-1.05, -0.525, 0.0, 0.525, 1.05):
        for sz in (-0.98, 0.98):
            add_extruded_poly_y(p, diamond_pts(x, sz, 0.115, 0.068), 0.021, 0.0235, RUG_CRIMSON, RUG_DEEP)
            add_extruded_poly_y(p, diamond_pts(x, sz, 0.048, 0.028), 0.0235, 0.0252, RUG_IVORY, RUG_GOLD)
    for z in (-0.52, 0.0, 0.52):
        for sx in (-1.32, 1.32):
            add_extruded_poly_y(p, diamond_pts(sx, z, 0.070, 0.120), 0.021, 0.0235, RUG_NAVY, RUG_SIDE)
            add_extruded_poly_y(p, diamond_pts(sx, z, 0.030, 0.052), 0.0235, 0.0252, RUG_IVORY, RUG_GOLD)

    # Markaziy 3 ta milliy qadamli sakkizburchak gul (medalyon), max y = 0.030
    for cx, sc in ((-0.74, 0.92), (0.0, 1.05), (0.74, 0.92)):
        add_extruded_poly_y(p, oct_pts(cx, 0.0, 0.34 * sc, 0.42 * sc), 0.017, 0.0215, RUG_IVORY, RUG_DEEP)
        add_extruded_poly_y(p, oct_pts(cx, 0.0, 0.27 * sc, 0.33 * sc), 0.0215, 0.0245, RUG_NAVY, RUG_DEEP)
        add_extruded_poly_y(p, oct_pts(cx, 0.0, 0.18 * sc, 0.22 * sc), 0.0245, 0.0275, RUG_GOLD, RUG_NAVY)
        add_extruded_poly_y(p, diamond_pts(cx, 0.0, 0.11 * sc, 0.13 * sc), 0.0275, 0.0300, RUG_CRIMSON, RUG_DEEP)

    # 4 ta burchak uchburchak/romb bezagi
    for sx in (-0.98, 0.98):
        for sz in (-0.64, 0.64):
            add_extruded_poly_y(p, diamond_pts(sx, sz, 0.125, 0.105), 0.017, 0.022, RUG_GOLD, RUG_DEEP)
            add_extruded_poly_y(p, diamond_pts(sx, sz, 0.062, 0.052), 0.022, 0.0245, RUG_NAVY, RUG_DEEP)

    # Qisqa chetlarda (x = ±1.540..±1.600) qaymoqrang popuklar
    n_fr = 13
    for sx in (-1, 1):
        for i in range(n_fr):
            z = -1.10 + i * (2.20 / (n_fr - 1))
            add_box(p, sx * 1.570, 0.0045, z, 0.060, 0.009, 0.058, RUG_FRINGE, cap0=False)
    return p


# =====================================================================
# 7. JAVON_PAST (0.90 x 1.40 x 0.46, 3 tokcha: 0.155 / 0.575 / 0.995)
# =====================================================================
def build_javon_past():
    p = Part('javon_past')
    for sx in (-1, 1):
        add_box(p, sx * 0.439, 0.700, -0.005, 0.022, 1.400, 0.450, SHELF_SIDE,
                top_col=SHELF_SIDE, front_col=SHELF_TRIM)
    add_box(p, 0.0, 0.670, -0.218, 0.856, 1.340, 0.024, SHELF_BACK,
            back_col=SHELF_SIDE, front_col=SHELF_BACK)
    add_box(p, 0.0, 0.0625, 0.002, 0.856, 0.125, 0.420, SHELF_KICK)
    add_box(p, 0.0, 1.370, -0.003, 0.900, 0.060, 0.454, SHELF_SIDE,
            front_col=SHELF_SIDE, top_col=SHELF_SIDE)
    add_box(p, 0.0, 1.360, 0.227, 0.860, 0.022, 0.006, SHELF_TRIM, cap0=False, cap1=False)
    for yt in (0.155, 0.575, 0.995):
        thick = 0.030
        add_box(p, 0.0, yt - thick * 0.5, 0.009, 0.856, thick, 0.430, SHELF_TOP,
                top_col=SHELF_TOP, bot_col=SHELF_UND, front_col=SHELF_RAIL)
        add_box(p, 0.0, yt - 0.017, 0.227, 0.856, 0.030, 0.006, SHELF_RAIL,
                top_col=SHELF_TRIM, front_col=SHELF_RAIL)
        add_box(p, 0.0, yt + 0.010, -0.203, 0.856, 0.020, 0.006, SHELF_BACK_SH, cap0=False, cap1=False)
    return p


# =====================================================================
# 8. PESHTAXTA [B] (1.00 x 1.04 x 0.74, xaridor +Z, sotuvchi -Z)
# =====================================================================
def build_peshtaxta():
    p = Part('peshtaxta')
    # Pastki qora sokol (bo'yalmaydi)
    add_box(p, 0.0, 0.058, -0.010, 1.000, 0.116, 0.620, B_DARK, bot_col=B_DARK)
    # [B] Oldingi asosiy korpus (sof oq va och kulrang -> o'yin bo'yaydi)
    add_box(p, 0.0, 0.548, 0.125, 1.000, 0.864, 0.430, B_WHITE,
            front_col=B_WHITE, side_col=B_SHADE1, back_col=B_WOOD, top_col=B_SHADE1, bot_col=B_SHADE2)
    # Oldingi dekor bezak chiziqlari (+Z, bo'yaladi)
    add_box(p, 0.0, 0.545, 0.344, 0.940, 0.660, 0.008, B_SHADE1,
            front_col=B_SHADE1, top_col=B_SHADE2, bot_col=B_SHADE2)
    add_box(p, 0.0, 0.545, 0.349, 0.880, 0.560, 0.006, B_WHITE,
            front_col=B_WHITE, top_col=B_SHADE1, bot_col=B_SHADE2)
    # Sotuvchi tomoni (-Z) ochiq tokcha (yong'oq yog'och -> bo'yalmaydi)
    for sx in (-0.486, 0.486):
        add_box(p, sx, 0.548, -0.205, 0.028, 0.864, 0.230, B_WOOD_DK)
    add_box(p, 0.0, 0.130, -0.205, 0.944, 0.028, 0.230, B_WOOD_DK)
    add_box(p, 0.0, 0.540, -0.205, 0.944, 0.026, 0.220, B_WOOD)
    # Yog'och ustki taxta (aniq 1.000 x 0.060 x 0.740, tepasi y = 1.040, bo'yalmaydi)
    add_box(p, 0.0, 1.010, 0.000, 1.000, 0.060, 0.740, OAK_EDGE,
            top_col=OAK_TOP, bot_col=B_WOOD_DK, front_col=OAK_EDGE, back_col=OAK_EDGE, side_col=OAK_EDGE)
    return p


# =====================================================================
# 9. KASSA [N] + kassa_nur (0.40 x 0.40 x 0.35, ekran -Z, terminal +Z)
# =====================================================================
def build_kassa():
    p = Part('kassa')
    nur = Part('kassa_nur')
    dark = C(0x22262b)
    mid = C(0x363c44)
    # Pul qutisi (0.40 x 0.10 x 0.32)
    add_box(p, 0.0, 0.050, -0.015, 0.400, 0.100, 0.320, dark, top_col=mid)
    add_box(p, 0.0, 0.052, -0.174, 0.360, 0.070, 0.006, mid)
    add_box(p, 0.0, 0.052, -0.176, 0.075, 0.014, 0.004, C(0x9ca4ac))
    # Chek printeri va qog'oz chek
    add_box(p, -0.115, 0.140, -0.055, 0.125, 0.080, 0.135, mid, top_col=dark)
    add_box(p, -0.115, 0.195, -0.085, 0.068, 0.042, 0.005, C(0xf4f1e8), rx=-0.35)
    # Monitor oyog'i va korpusi (ekrani sotuvchiga: -Z)
    add_box(p, 0.065, 0.185, -0.025, 0.075, 0.170, 0.065, dark)
    add_box(p, 0.065, 0.300, -0.032, 0.270, 0.195, 0.028, dark, rx=-0.20, top_col=mid)
    add_box(p, 0.065, 0.300, -0.014, 0.110, 0.080, 0.016, mid, rx=-0.20)
    # Sotuvchi ekrani (kassa_nur, -Z ga qaraydi)
    add_box(nur, 0.065, 0.300, -0.048, 0.242, 0.165, 0.005, C(0x88d2ff), rx=-0.20)
    # Karta terminali (xaridorga: +Z tomonda)
    add_box(p, -0.085, 0.132, 0.105, 0.038, 0.065, 0.038, dark)
    add_box(p, -0.085, 0.178, 0.122, 0.095, 0.036, 0.106, C(0x28323d), rx=0.62)
    add_box(p, -0.085, 0.160, 0.146, 0.066, 0.014, 0.048, C(0x52606e), rx=0.62)
    # Karta terminali kichik ekrani (kassa_nur, +Z ga qaraydi)
    add_box(nur, -0.085, 0.198, 0.126, 0.068, 0.012, 0.044, C(0x7af0c4), rx=0.62)
    # Eng yuqori nuqta y = 0.400, old z = +0.175 (depth 0.350)
    return p, nur


# =====================================================================
# 10. MUZLATGICH [N] + muzlatgich_nur (0.75 x 2.00 x 0.65, oynasiz ochiq ramka)
# =====================================================================
def build_muzlatgich():
    p = Part('muzlatgich')
    nur = Part('muzlatgich_nur')
    cab = C(0x242a32)
    cab_lt = C(0x3a434e)
    inner = C(0xe4ecf2)
    inner_sh = C(0xcbd6df)
    frame = C(0x4b5560)
    # Orqa, yon va yuqori/pastki korpus devorlari (ichki bo'shliq ochiq!)
    add_box(p, 0.0, 1.000, -0.295, 0.750, 2.000, 0.060, cab, front_col=inner)
    for sx in (-1, 1):
        add_box(p, sx * 0.345, 1.000, -0.005, 0.060, 2.000, 0.580, cab, side_col=cab)
    # Pastki kompressor bo'limi va panjara (y = 0..0.28)
    add_box(p, 0.0, 0.140, 0.010, 0.630, 0.280, 0.630, cab, top_col=inner, front_col=cab)
    for ly in (0.06, 0.11, 0.16, 0.21):
        add_box(p, 0.0, ly, 0.318, 0.560, 0.018, 0.012, cab_lt)
    # Yuqori yoritilgan peshtoq korpusi (y = 1.82..2.00)
    add_box(p, 0.0, 1.910, 0.010, 0.630, 0.180, 0.630, cab, bot_col=inner_sh)
    add_box(nur, 0.0, 1.910, 0.318, 0.620, 0.130, 0.014, C(0xd6f0ff))
    # Oldingi OCHIQ eshik ramkasi (+Z, OYNA YO'Q!)
    add_box(p, 0.0, 1.798, 0.305, 0.730, 0.044, 0.040, frame)
    add_box(p, 0.0, 0.302, 0.305, 0.730, 0.044, 0.040, frame)
    for sx in (-1, 1):
        add_box(p, sx * 0.345, 1.050, 0.305, 0.042, 1.460, 0.040, frame)
        # Ichki LED chiroq chiziqlari (muzlatgich_nur)
        add_box(nur, sx * 0.304, 1.050, 0.265, 0.014, 1.440, 0.018, C(0xe8f8ff))
    # Eshik tutqichi
    add_box(p, -0.320, 1.080, 0.320, 0.022, 0.360, 0.012, C(0xc2cad2))

    # 4 ta ichki tokcha va rangli ichimlik idishlari
    shelf_ys = (0.35, 0.71, 1.07, 1.43)
    bottle_cols = [
        (C(0xb82428), C(0xe8e4dc)),
        (C(0x1f7e44), C(0xf0cb3a)),
        (C(0x286cb8), C(0xd8eaf8)),
        (C(0xe07822), C(0xf6f0dc)),
        (C(0x2a1c18), C(0xd62c2c)),
    ]
    for si, sy in enumerate(shelf_ys):
        add_box(p, 0.0, sy - 0.010, 0.010, 0.626, 0.020, 0.540, inner_sh, top_col=inner)
        for bi in range(5):
            bx = -0.220 + bi * 0.110
            bc, cap = bottle_cols[(si + bi) % len(bottle_cols)]
            add_cyl(p, bx, sy + 0.105, 0.115, 0.036, 0.036, 0.210, bc, n=6, cap0=False, top_col=cap)
            if bi % 2 == 0:
                add_cyl(p, bx, sy + 0.105, -0.045, 0.036, 0.036, 0.210, bc, n=6, cap0=False, top_col=cap)
    return p, nur


# =====================================================================
# 11. KIYIM_ILGICH (1.60 x 1.50 x 0.50, 12 ta rangli kiyim)
# =====================================================================
def build_kiyim_ilgich():
    p = Part('kiyim_ilgich')
    chrome = C(0xb4bcc4)
    dark = C(0x262a30)
    # G'ildirakli T-tagliklar (z = ±0.250 gacha)
    for sx in (-0.760, 0.760):
        add_box(p, sx, 0.068, 0.000, 0.040, 0.036, 0.480, dark)
        for sz in (-0.215, 0.215):
            add_cyl(p, sx, 0.035, sz, 0.035, 0.035, 0.026, dark, n=8, axis='X')
        # Tik ustunlar
        add_cyl(p, sx, 0.780, 0.000, 0.019, 0.019, 1.390, chrome, n=8)
    # Pastki va yuqori ko'ndalang trubalar (X = ±0.800, max Y = 1.500)
    add_cyl(p, 0.0, 0.145, 0.000, 0.015, 0.015, 1.520, dark, n=6, axis='X')
    add_cyl(p, 0.0, 1.478, 0.000, 0.020, 0.020, 1.580, chrome, n=8, axis='X')
    for sx in (-0.790, 0.790):
        add_box(p, sx, 1.482, 0.000, 0.020, 0.036, 0.046, dark)

    # 12 ta har xil rangli kiyim (ilgak + yelkadan tushgan shakllar)
    garment_cols = [
        C(0x2b4d78), C(0xb83838), C(0x3a6e4a), C(0xe2b84a),
        C(0x262930), C(0xe8e2d6), C(0x7c446e), C(0x4c8ca0),
        C(0xc96b38), C(0x526242), C(0xd992a0), C(0x3f4e68),
    ]
    for i, gc in enumerate(garment_cols):
        gx = -0.660 + i * 0.120
        glen = 0.66 + (i % 3) * 0.11 + (0.08 if i in (2, 7, 10) else 0.0)
        gtop = 1.375
        gbot = gtop - glen
        gw = 0.40 + (i % 2) * 0.04
        # Ilgak (kamar va ilmoq)
        add_rod(p, (gx, 1.475, 0.0), (gx, 1.420, 0.0), 0.005, 0.005, dark, n=4)
        add_rod(p, (gx, 1.422, 0.0), (gx, 1.365, -gw * 0.40), 0.006, 0.006, B_WOOD, n=4)
        add_rod(p, (gx, 1.422, 0.0), (gx, 1.365,  gw * 0.40), 0.006, 0.006, B_WOOD, n=4)
        # Kiyim korpusi (yelkada yumaloq, pastga kengaygan)
        add_chamfer_box(p, gx, 0.5 * (gtop + gbot), 0.000, 0.058, glen, gw, 0.016, 0.025,
                        col_top=lerp_c(gc, WHITE := (1.0, 1.0, 1.0), 0.14),
                        col_side=gc, col_bot=lerp_c(gc, B_DARK, 0.25))
    return p


# =====================================================================
# 12-19. QOLGAN 8 TA MOL_* (har biri <= 0.84 x <= 0.34 x <= 0.32, <= 250 tris)
# =====================================================================
def build_mol_ichimlik():
    p = Part('mol_ichimlik')
    bottles = [
        (-0.34, -0.05, C(0x281814), C(0xc92c28), 0.29),
        (-0.20, -0.06, C(0x2478b8), C(0xdceef8), 0.30),
        (-0.06, -0.05, C(0x268646), C(0xebe458), 0.28),
        ( 0.08, -0.06, C(0xe0781e), C(0xf4eee0), 0.29),
    ]
    for bx, bz, bc, cap, h in bottles:
        add_lathe(p, bx, bz, [
            (0.00, 0.046, bc),
            (h * 0.64, 0.048, bc),
            (h * 0.86, 0.018, bc),
            (h, 0.020, cap),
        ], n=6, cap0=False, cap1=True, top_col=cap)
    # 2 ta sharbat qutisi (o'ngda)
    add_box(p, 0.23, 0.115, -0.04, 0.095, 0.230, 0.085, C(0xe89a28), top_col=C(0xf6f0e2), cap0=False)
    add_box(p, 0.35, 0.105, -0.05, 0.092, 0.210, 0.082, C(0x3a8d4a), top_col=C(0xf6f0e2), cap0=False)
    # Old qatorda 3 ta kichik ichimlik bankasi
    for cx, col in ((-0.26, C(0xc9302c)), (-0.12, C(0x2c6eb2)), (0.28, C(0xd8b42c))):
        add_cyl(p, cx, 0.060, 0.085, 0.036, 0.036, 0.120, col, n=6, cap0=False, top_col=C(0xc8ced4))
    return p


def build_mol_dori():
    p = Part('mol_dori')
    # 4 ta dori qutisi (oq/yashil/ko'k, yozuvsiz xoch belgisi)
    boxes = [
        (-0.33, 0.080, -0.03, 0.145, 0.160, 0.095, C(0xf2f5f2), C(0x249658)),
        (-0.16, 0.068,  0.04, 0.130, 0.136, 0.085, C(0xeef4f8), C(0x2c78b8)),
        ( 0.01, 0.095, -0.04, 0.155, 0.190, 0.098, C(0xf6f3ee), C(0xd63b32)),
        ( 0.31, 0.072,  0.03, 0.165, 0.144, 0.095, C(0xdfeee6), C(0x249658)),
    ]
    for bx, cy, bz, wx, wy, wz, body, accent in boxes:
        add_box(p, bx, cy, bz, wx, wy, wz, body, cap0=False)
        fz = bz + wz * 0.5 + 0.002
        add_quad(p, [(bx - 0.028, cy - 0.010, fz), (bx + 0.028, cy - 0.010, fz),
                     (bx + 0.028, cy + 0.010, fz), (bx - 0.028, cy + 0.010, fz)], accent)
        add_quad(p, [(bx - 0.010, cy - 0.028, fz), (bx + 0.010, cy - 0.028, fz),
                     (bx + 0.010, cy + 0.028, fz), (bx - 0.010, cy + 0.028, fz)], accent)
    # 2 ta sirop/tabletka flakonchasi
    add_lathe(p, 0.155, -0.055, [
        (0.00, 0.042, C(0x8a461c)),
        (0.14, 0.042, C(0xa25420)),
        (0.175, 0.022, C(0xf2efe8)),
        (0.205, 0.024, C(0xf5f5f2)),
    ], n=6, cap0=False, top_col=C(0xf5f5f2))
    add_cyl(p, 0.165, 0.068, 0.072, 0.034, 0.034, 0.136, C(0xf4f6f4), n=6, cap0=False, top_col=C(0x289658))
    return p


def build_mol_elektronika():
    p = Part('mol_elektronika')
    blk = C(0x1e2228)
    slv = C(0xaeb6be)
    blu = C(0x2b6cb0)
    # Chapda: 2 ta gadjet qutisi
    add_box(p, -0.325, 0.125, -0.030, 0.175, 0.250, 0.088, blk, front_col=C(0x2f3640), cap0=False)
    add_quad(p, [(-0.390, 0.075, 0.016), (-0.260, 0.075, 0.016), (-0.260, 0.185, 0.016), (-0.390, 0.185, 0.016)], blu)
    add_box(p, -0.155, 0.085, 0.025, 0.135, 0.170, 0.080, C(0xe4e8ec), front_col=slv, cap0=False)
    # O'rtada: ko'chma karnay (dinamik)
    add_box(p, 0.045, 0.120, -0.020, 0.145, 0.240, 0.120, C(0x252a32), cap0=False)
    add_cyl(p, 0.045, 0.095, 0.043, 0.050, 0.050, 0.010, slv, n=8, axis='Z', cap0=False, top_col=blk)
    add_cyl(p, 0.045, 0.185, 0.043, 0.026, 0.026, 0.010, slv, n=6, axis='Z', cap0=False, top_col=blk)
    # O'ngda: quloqchin stendda
    add_cyl(p, 0.265, 0.010, 0.000, 0.072, 0.068, 0.020, slv, n=8, cap0=False)
    add_box(p, 0.265, 0.145, 0.000, 0.018, 0.260, 0.018, slv, cap0=False)
    add_box(p, 0.265, 0.275, 0.000, 0.170, 0.026, 0.032, blk)
    for sx in (-0.082, 0.082):
        add_box(p, 0.265 + sx, 0.185, 0.000, 0.022, 0.170, 0.024, blk)
        add_cyl(p, 0.265 + sx * 0.90, 0.115, 0.000, 0.046, 0.046, 0.038, C(0x2d333c), n=8, axis='X', top_col=blu)
    return p


def build_mol_gozallik():
    p = Part('mol_gozallik')
    items = [
        (-0.34, -0.02, 0.044, 0.23, C(0xf0b8c8), C(0xd6a84c)),
        (-0.21, -0.04, 0.038, 0.27, C(0xc8b2e0), C(0xe8e2d8)),
        (-0.08,  0.03, 0.046, 0.19, C(0xf4eee6), C(0xd6a84c)),
        ( 0.20, -0.04, 0.038, 0.26, C(0xe88ca4), C(0xf4f0e8)),
        ( 0.33, -0.02, 0.042, 0.22, C(0xb8d8ce), C(0xd6a84c)),
    ]
    for bx, bz, r, h, bc, cap in items:
        add_lathe(p, bx, bz, [
            (0.00, r, bc),
            (h * 0.72, r, bc),
            (h * 0.80, r * 0.48, cap),
            (h, r * 0.52, cap),
        ], n=6, cap0=False, top_col=cap)
    # 2 ta krem idishi
    add_cyl(p, 0.06, 0.042, 0.06, 0.056, 0.056, 0.084, C(0xf6f0ea), n=8, cap0=False, top_col=C(0xd6a84c))
    add_cyl(p, 0.22, 0.038, 0.08, 0.048, 0.048, 0.076, C(0xf0d6dc), n=8, cap0=False, top_col=C(0xe2b8c4))
    return p


def build_mol_ehtiyot():
    p = Part('mol_ehtiyot')
    # Chap: 4L motor moy kanistri (moy)
    add_box(p, -0.305, 0.125, -0.015, 0.195, 0.250, 0.125, C(0x1f4f8e), top_col=C(0x2d68b2), cap0=False)
    add_box(p, -0.305, 0.270, -0.015, 0.120, 0.040, 0.115, C(0x1f4f8e))
    add_cyl(p, -0.345, 0.300, -0.015, 0.024, 0.024, 0.032, C(0xd6302a), n=6, cap0=False)
    add_box(p, -0.230, 0.205, -0.015, 0.030, 0.110, 0.042, C(0x193e6e))
    add_quad(p, [(-0.375, 0.055, 0.049), (-0.235, 0.055, 0.049), (-0.235, 0.195, 0.049), (-0.375, 0.195, 0.049)], C(0xe6b42c))
    # O'rta: 2 ta silindrsimon filtr (moy/havo)
    add_cyl(p, -0.075, 0.095, -0.045, 0.068, 0.068, 0.190, C(0x262a30), n=8, cap0=False, top_col=C(0xdc9a28))
    add_cyl(p,  0.070, 0.068,  0.045, 0.052, 0.052, 0.136, C(0xd96828), n=8, cap0=False, top_col=C(0xb4bcc2))
    # O'ng: avtomobil akkumulyatori
    add_box(p, 0.285, 0.105, -0.010, 0.245, 0.210, 0.175, C(0x1e2228), top_col=C(0x30363e), cap0=False)
    add_quad(p, [(0.185, 0.055, 0.079), (0.385, 0.055, 0.079), (0.385, 0.165, 0.079), (0.185, 0.165, 0.079)], C(0x2462a6))
    add_cyl(p, 0.215, 0.228, 0.030, 0.018, 0.018, 0.036, C(0xc9302a), n=6, cap0=False)
    add_cyl(p, 0.355, 0.228, 0.030, 0.018, 0.018, 0.036, C(0xb8c0c8), n=6, cap0=False)
    add_box(p, 0.285, 0.225, -0.035, 0.165, 0.022, 0.024, C(0x2b3036))
    return p


def build_mol_gul():
    p = Part('mol_gul')
    # Chap: kraft o'ramdagi guldasta
    add_cyl(p, -0.245, 0.105, 0.000, 0.038, 0.125, 0.210, C(0xc99f6e), n=6, cap0=False, top_col=C(0x2f6b34))
    for ox, oy, oz, col in (
        (-0.245, 0.255, 0.000, C(0xd62e4a)),
        (-0.315, 0.232, 0.038, C(0xf0b82c)),
        (-0.180, 0.235, 0.035, C(0xf4eee6)),
        (-0.245, 0.230, -0.055, C(0xe26a9c)),
        (-0.295, 0.230, -0.032, C(0xc82a3a)),
    ):
        add_cyl(p, ox, oy, oz, 0.038, 0.044, 0.050, col, n=5, cap0=False)
    # 2 ta tuvakdagi gullar (o'rtada va o'ngda)
    for px, pz, pr, ph, fcol in (
        (0.055, 0.025, 0.088, 0.135, C(0xe84c68)),
        (0.305, -0.020, 0.092, 0.145, C(0xf0c22e)),
    ):
        add_cyl(p, px, ph * 0.5, pz, pr * 0.72, pr, ph, C(0xb85e38), n=6, cap0=False, top_col=C(0x3b2a1c))
        add_cyl(p, px, ph + 0.045, pz, 0.020, 0.095, 0.095, C(0x2f7a3c), n=6, cap0=False)
        for dx, dz in ((-0.035, 0.025), (0.038, 0.018), (0.0, -0.036)):
            add_cyl(p, px + dx, ph + 0.110, pz + dz, 0.030, 0.036, 0.042, fcol, n=5, cap0=False)
    return p


def build_mol_zargarlik():
    p = Part('mol_zargarlik')
    velvet = C(0x6e1a2c)
    velvet_lt = C(0x88243a)
    gold = C(0xe0b446)
    # O'rtada: marjon qo'yilgan baxmal byust
    add_cyl(p, 0.0, 0.018, -0.015, 0.095, 0.080, 0.036, velvet, n=6, cap0=False)
    add_loft(p, [
        (0.032, 0.048, 0.044, 0.0, -0.015),
        (0.115, 0.105, 0.072, 0.0, -0.008),
        (0.220, 0.118, 0.064, 0.0, -0.018),
        (0.295, 0.044, 0.040, 0.0, -0.022),
    ], velvet, n=6, p=0.85, cap0=False, cap1=True)
    # Tilla marjon yoyi
    for i in range(5):
        t = (i - 2) / 2.0
        add_box(p, t * 0.078, 0.145 + abs(t) * 0.074, 0.056 - abs(t) * 0.014, 0.028, 0.022, 0.016, gold, rz=t * 0.55)
    # 3 ta uzuk qutisi (2 ta ochiq, 1 ta yopiq)
    for bx, bz, col, opened in (
        (-0.275, 0.035, C(0x1f3658), True),
        ( 0.245, 0.040, velvet_lt, True),
        ( 0.345, -0.045, C(0x284e3c), False),
    ):
        add_box(p, bx, 0.028, bz, 0.095, 0.056, 0.095, col, top_col=C(0xf2ece2) if opened else col, cap0=False)
        if opened:
            add_box(p, bx, 0.088, bz - 0.045, 0.095, 0.078, 0.018, col, rx=-0.35)
            add_cyl(p, bx, 0.068, bz, 0.018, 0.018, 0.012, gold, n=6, axis='Z')
        else:
            add_box(p, bx, 0.062, bz, 0.098, 0.016, 0.098, gold)
    return p


def build_mol_kiyim():
    p = Part('mol_kiyim')
    stacks = [
        (-0.275, [C(0x2b4d78), C(0xe8e2d6), C(0xb83838), C(0x3a6e4a)]),
        ( 0.000, [C(0x262930), C(0xd992a0), C(0x4c8ca0)]),
        ( 0.275, [C(0xc99f6e), C(0x7c446e), C(0xf0cb5c), C(0x2e4664)]),
    ]
    for sx, cols in stacks:
        y = 0.0
        for i, col in enumerate(cols):
            h = 0.058
            add_box(p, sx, y + h * 0.5, (i % 2) * 0.008 - 0.004,
                    0.245, h, 0.255, col,
                    top_col=lerp_c(col, (1.0, 1.0, 1.0), 0.14),
                    bot_col=lerp_c(col, B_DARK, 0.20), cap0=(i > 0))
            y += h
        # Ustki kiyimda yoqa qismi
        add_box(p, sx, y + 0.009, 0.020, 0.105, 0.018, 0.085, (0.94, 0.92, 0.88), cap0=False)
    return p


# =====================================================================
# 20. QAHVA_MASHINA (0.60 x 0.46 x 0.42, oldi +Z)
# =====================================================================
def build_qahva_mashina():
    p = Part('qahva_mashina')
    steel = C(0xbac2c8)
    steel_dk = C(0x7a828a)
    dark = C(0x20242a)
    # Pastki tomchi yig'gich lagani (+Z)
    add_box(p, 0.0, 0.038, 0.000, 0.600, 0.076, 0.420, dark, top_col=steel_dk)
    add_box(p, 0.0, 0.077, 0.145, 0.540, 0.008, 0.125, steel)
    # Asosiy zanglamaydigan korpus
    add_box(p, 0.0, 0.245, -0.055, 0.600, 0.340, 0.310, steel,
            front_col=steel_dk, top_col=steel, side_col=steel)
    # Yon dekor panellari
    for sx in (-0.296, 0.296):
        add_box(p, sx, 0.245, -0.055, 0.012, 0.315, 0.285, dark)
    # Ustki isitish panjarasi va 3 ta espresso finjon (y = 0.460 gacha)
    add_box(p, 0.0, 0.420, -0.055, 0.560, 0.010, 0.280, steel_dk)
    for cx in (-0.17, 0.0, 0.17):
        add_cyl(p, cx, 0.442, -0.06, 0.030, 0.026, 0.036, C(0xf4f1e8), n=8, cap0=False, top_col=C(0xd8d2c6))
    # Old tugmalar paneli va bosim o'lchagich
    add_box(p, 0.0, 0.355, 0.105, 0.540, 0.068, 0.024, dark)
    add_cyl(p, 0.0, 0.355, 0.120, 0.028, 0.028, 0.012, C(0xf2efe8), n=10, axis='Z', cap0=False)
    for tx in (-0.22, -0.16, -0.10, 0.10, 0.16, 0.22):
        add_box(p, tx, 0.355, 0.120, 0.022, 0.018, 0.010, C(0xc93b32) if abs(tx) > 0.18 else C(0x88b4cc))
    # 2 ta kofe guruhi va portafiltr tutqichlari
    for gx in (-0.145, 0.145):
        add_cyl(p, gx, 0.275, 0.128, 0.046, 0.042, 0.052, steel, n=10)
        add_cyl(p, gx, 0.232, 0.128, 0.038, 0.040, 0.038, dark, n=8)
        add_rod(p, (gx, 0.232, 0.145), (gx, 0.222, 0.208), 0.013, 0.016, dark, n=6)
        # Bug' trubkasi
        sx = -0.255 if gx < 0 else 0.255
        add_rod(p, (sx, 0.285, 0.100), (sx * 0.96, 0.145, 0.165), 0.006, 0.006, steel, n=5)
    return p


# =====================================================================
# 21. VITRINA [N] + vitrina_nur (1.10 x 0.42 x 0.40, OYNA YO'Q, ochiq ramka!)
# =====================================================================
def build_vitrina():
    p = Part('vitrina')
    nur = Part('vitrina_nur')
    base = C(0x4a311e)
    frame = C(0x282d34)
    tray = C(0xe8e2d8)
    somsa = C(0xcf8a36)
    somsa_dk = C(0x9a5c1c)
    pastry = [C(0xd8a858), C(0x6e3a20), C(0xe89ca8), C(0xf4eee0)]
    # Pastki taglik (y = 0..0.075)
    add_box(p, 0.0, 0.0375, 0.000, 1.100, 0.075, 0.400, base, top_col=tray)
    # Yupqa metall ramka (OYNA YO'Q — ichidagi somsa va pishiriqlar ochiq ko'rinadi)
    for sx in (-0.538, 0.538):
        add_box(p, sx, 0.240, -0.188, 0.024, 0.340, 0.024, frame)
        add_rod(p, (sx, 0.075, 0.188), (sx, 0.408, 0.118), 0.012, 0.012, frame, n=5)
        add_box(p, sx, 0.408, -0.035, 0.024, 0.024, 0.330, frame)
    add_box(p, 0.0, 0.408, -0.188, 1.100, 0.024, 0.024, frame)
    add_box(p, 0.0, 0.408,  0.118, 1.100, 0.024, 0.024, frame)
    # O'rta tokcha
    add_box(p, 0.0, 0.236, -0.020, 1.050, 0.018, 0.310, tray)
    # Ichki iliq LED chiroq (vitrina_nur)
    add_box(nur, 0.0, 0.390, 0.105, 1.020, 0.014, 0.022, C(0xffe6b0))
    add_box(nur, 0.0, 0.220, 0.120, 1.020, 0.012, 0.018, C(0xffe6b0))
    # Pastki lagan: 6 ta Andijon somsasi (uchburchak-yumoq qizarib pishgan)
    for i in range(6):
        sx = -0.400 + i * 0.160
        add_loft(p, [
            (0.076, 0.062, 0.068, sx, 0.020),
            (0.115, 0.056, 0.062, sx, 0.020),
            (0.148, 0.024, 0.028, sx, 0.020),
        ], somsa, n=3, p=1.0, cap0=False, cap1=True,
                 vert_fn=lambda x, y, z: lerp_c(somsa_dk, somsa, (y - 0.076) / 0.072))
    # Ustki lagan: 6 ta shirinlik / kruassan
    for i in range(6):
        sx = -0.400 + i * 0.160
        col = pastry[i % len(pastry)]
        add_cyl(p, sx, 0.278, -0.020, 0.052, 0.044, 0.064, col, n=8, cap0=False,
                top_col=lerp_c(col, (1.0, 0.96, 0.90), 0.30))
    return p, nur


# =====================================================================
# 22. CHOY (lagancha diametri 0.40, choynak va 2 piyola)
# =====================================================================
def build_choy():
    p = Part('choy')
    # Mis / chinni lagancha (diametri aniq 0.400 -> r = 0.200)
    add_lathe(p, 0.0, 0.0, [
        (0.000, 0.165, C(0xa67c3a)),
        (0.012, 0.195, C(0xd6a84a)),
        (0.024, 0.200, C(0xe2be66)),
        (0.018, 0.184, C(0xf0e8d4)),
        (0.014, 0.155, C(0xf4eee0)),
    ], n=20, cap0=True, cap1=True, bot_col=C(0x8a642c), top_col=C(0xf4eee0))
    # Milliy ko'k-oq paxta gulli choynak
    cobalt = C(0x1f4e8e)
    porc = C(0xf4f2ec)
    add_lathe(p, -0.045, -0.020, [
        (0.014, 0.044, porc),
        (0.032, 0.068, cobalt),
        (0.072, 0.082, porc),
        (0.118, 0.064, cobalt),
        (0.138, 0.042, porc),
        (0.155, 0.048, cobalt),
        (0.175, 0.016, porc),
        (0.190, 0.012, cobalt),
    ], n=12, cap0=False, cap1=True, top_col=cobalt)
    add_rod(p, (-0.115, 0.072, -0.020), (-0.158, 0.132, -0.020), 0.014, 0.008, porc, n=6)
    add_rod(p, ( 0.028, 0.115, -0.020), ( 0.056, 0.082, -0.020), 0.009, 0.009, porc, n=5)
    add_rod(p, ( 0.056, 0.082, -0.020), ( 0.025, 0.045, -0.020), 0.009, 0.009, porc, n=5)
    # 2 ta piyola (ichida iliq ko'k choy)
    for px, pz in ((0.095, 0.062), (0.045, -0.095)):
        add_lathe(p, px, pz, [
            (0.014, 0.025, porc),
            (0.030, 0.042, cobalt),
            (0.058, 0.048, porc),
            (0.052, 0.042, C(0xba882c)),
        ], n=10, cap0=False, cap1=True, top_col=C(0xc89a3a))
    return p


# =====================================================================
# 23. TAOM_OSH (diametri 0.34, naqshli lagan + palov)
# =====================================================================
def build_taom_osh():
    p = Part('taom_osh')
    cobalt = C(0x1f4e8e)
    porc = C(0xf4f0e6)
    add_lathe(p, 0.0, 0.0, [
        (0.000, 0.105, porc),
        (0.018, 0.155, cobalt),
        (0.038, 0.170, porc),
        (0.028, 0.150, cobalt),
        (0.020, 0.115, porc),
    ], n=20, cap0=True, cap1=False, bot_col=porc)
    # Oltin-guruch palov tepaligi (vert_fn bilan tabiiy guruch va sabzi tus)
    add_loft(p, [
        (0.018, 0.140, 0.140, 0.0, 0.0),
        (0.042, 0.125, 0.125, 0.0, 0.0),
        (0.072, 0.095, 0.095, 0.0, 0.0),
        (0.096, 0.048, 0.048, 0.0, 0.0),
    ], C(0xdba248), n=12, p=0.95, cap0=False, cap1=True,
             vert_fn=lambda x, y, z: lerp_c(C(0xd48e32), C(0xe8bc62), 0.5 + 0.5 * math.sin(x * 38.0 + z * 27.0)))
    # Sabzi chiziqlari, go'sht bo'laklari, sarimsoq va tuxum
    for x, z, y, col in (
        (-0.042, 0.028, 0.080, C(0x5b301c)),
        ( 0.038, -0.022, 0.082, C(0x633620)),
        ( 0.010, 0.048, 0.074, C(0x5b301c)),
        (-0.035, -0.042, 0.075, C(0xe07a1c)),
        ( 0.048, 0.032, 0.072, C(0xe8a024)),
    ):
        add_box(p, x, y, z, 0.034, 0.022, 0.028, col, ry=x * 8.0)
    # Markazda sarimsoq
    add_cyl(p, 0.0, 0.100, 0.0, 0.022, 0.016, 0.028, C(0xf2ece0), n=7, cap0=False)
    # 2 ta bedana/tuxum yarmi
    for ex, ez in ((-0.085, 0.015), (0.082, -0.018)):
        add_cyl(p, ex, 0.062, ez, 0.022, 0.020, 0.018, C(0xf7f5ee), n=7, cap0=False, top_col=C(0xe6b42c))
    return p


# =====================================================================
# 24. TAOM_LAVASH (diametri 0.34, tarelka + 2 lavash + fri + sous)
# =====================================================================
def build_taom_lavash():
    p = Part('taom_lavash')
    add_lathe(p, 0.0, 0.0, [
        (0.000, 0.115, C(0xdfd9ce)),
        (0.018, 0.170, C(0xf4f2ec)),
        (0.024, 0.168, C(0xf4f2ec)),
        (0.014, 0.130, C(0xebe7df)),
    ], n=16, cap0=True, cap1=True, bot_col=C(0xdfd9ce), top_col=C(0xf2eee6))
    # 2 ta qovurilgan lavash bo'lagi
    for ox, oz, ry in ((-0.035, -0.020, 0.32), (0.025, 0.042, 0.22)):
        add_cyl(p, ox, 0.046, oz, 0.032, 0.030, 0.185, C(0xdba868), n=8, axis='X',
                color_fn=lambda i: C(0x8e5628) if i in (1, 5) else C(0xe2b678),
                top_col=C(0x6e3a20), bot_col=C(0x3a8a3e))
    # Fri kartoshka
    for i in range(6):
        add_box(p, -0.075 + i * 0.018, 0.032 + (i % 2) * 0.006, 0.095, 0.012, 0.012, 0.085, C(0xe8b434), ry=0.18 * (i - 2))
    # Kichik sous idishi
    add_cyl(p, 0.085, 0.028, -0.068, 0.028, 0.032, 0.028, C(0xf4f2ec), n=8, cap0=False, top_col=C(0xc82a24))
    return p


# =====================================================================
# 25. TAOM_BURGER (diametri 0.33, tarelka + burger + fri)
# =====================================================================
def build_taom_burger():
    p = Part('taom_burger')
    add_lathe(p, 0.0, 0.0, [
        (0.000, 0.112, C(0xdfd9ce)),
        (0.018, 0.165, C(0xf4f2ec)),
        (0.024, 0.163, C(0xf4f2ec)),
        (0.014, 0.126, C(0xebe7df)),
    ], n=16, cap0=True, cap1=True, bot_col=C(0xdfd9ce), top_col=C(0xf2eee6))
    bx, bz = -0.028, -0.010
    # Pastki bulochka, kotlet, pishloq, pomidor, salat, ustki bulochka
    add_cyl(p, bx, 0.028, bz, 0.064, 0.068, 0.028, C(0xdba052), n=10, cap0=False)
    add_cyl(p, bx, 0.052, bz, 0.070, 0.070, 0.022, C(0x4a2a1c), n=10, cap0=False)
    add_box(p, bx, 0.066, bz, 0.120, 0.008, 0.120, C(0xf2bd2c), ry=0.42)
    add_cyl(p, bx, 0.074, bz, 0.060, 0.060, 0.010, C(0xd6362c), n=8, cap0=False)
    add_cyl(p, bx, 0.083, bz, 0.074, 0.070, 0.010, C(0x46983e), n=9, cap0=False)
    add_lathe(p, bx, bz, [
        (0.086, 0.068, C(0xd89844)),
        (0.110, 0.060, C(0xe2a854)),
        (0.128, 0.032, C(0xe6b66a)),
    ], n=10, cap0=False, cap1=True, top_col=C(0xeac074))
    # Fri kartoshka
    for i in range(6):
        add_box(p, 0.072 + (i % 3) * 0.018, 0.032 + (i // 3) * 0.012, 0.030, 0.012, 0.012, 0.095, C(0xe8b434), ry=-0.3 + i * 0.12)
    return p


# =====================================================================
# 26. LAMPA [N] + lampa_nur (diametri 0.40, nol nuqta SHIFTDA y = 0, pastga -0.80)
# =====================================================================
def build_lampa():
    p = Part('lampa')
    nur = Part('lampa_nur')
    dark = C(0x28211d)
    brass = C(0xc29848)
    cream = C(0xf2eadc)
    # Shift rozetkasi (y = 0.000 ga tekkan)
    add_lathe(p, 0.0, 0.0, [
        (-0.035, 0.048, dark),
        (-0.008, 0.062, dark),
        ( 0.000, 0.060, dark),
    ], n=12, cap0=True, cap1=True, bot_col=dark, top_col=dark)
    # Sim va patron bo'yni
    add_cyl(p, 0.0, -0.310, 0.0, 0.009, 0.009, 0.560, dark, n=6, cap0=False, cap1=False)
    add_lathe(p, 0.0, 0.0, [
        (-0.640, 0.045, brass),
        (-0.600, 0.032, brass),
        (-0.578, 0.022, brass),
    ], n=10, cap0=False, cap1=True, top_col=brass)
    # Qalpoq (diametri aniq 0.400 -> r = 0.200, pastki cheti ANIQ y = -0.800)
    add_lathe(p, 0.0, 0.0, [
        (-0.635, 0.048, dark),
        (-0.675, 0.115, dark),
        (-0.740, 0.175, dark),
        (-0.800, 0.200, dark),
        (-0.795, 0.188, cream),
        (-0.650, 0.052, cream),
    ], n=20, cap0=False, cap1=False)
    # Nur beruvchi lampochka (lampa_nur, nol nuqtasi xuddi shu shiftda (0, 0, 0))
    add_lathe(nur, 0.0, 0.0, [
        (-0.775, 0.015, C(0xffeab8)),
        (-0.752, 0.052, C(0xffe6a6)),
        (-0.710, 0.050, C(0xffdfa0)),
        (-0.675, 0.026, C(0xffeab8)),
    ], n=10, cap0=True, cap1=True, bot_col=C(0xfff0c8), top_col=C(0xffdfa0))
    return p, nur


# =====================================================================
# 27. OSIMLIK (balandligi 1.20, eni 0.60 gacha, tuvakda)
# =====================================================================
def build_osimlik():
    p = Part('osimlik')
    pot = C(0xd9d2c4)
    pot_rim = C(0xc4bcae)
    soil = C(0x3a281a)
    stem = C(0x4b5c34)
    greens = [C(0x286634), C(0x388442), C(0x489a4c)]
    # Tuvak (y = 0..0.36)
    add_lathe(p, 0.0, 0.0, [
        (0.000, 0.125, pot_rim),
        (0.305, 0.178, pot),
        (0.320, 0.195, pot_rim),
        (0.360, 0.195, pot_rim),
        (0.345, 0.175, soil),
    ], n=12, cap0=True, cap1=True, bot_col=pot_rim, top_col=soil)
    # 3 ta asosiy poya
    stems = [
        ((0.0, 0.34, 0.0), (0.01, 0.88, 0.01)),
        ((0.02, 0.34, -0.02), (0.08, 0.72, -0.06)),
        ((-0.02, 0.34, 0.02), (-0.07, 0.66, 0.06)),
    ]
    for a, b in stems:
        add_rod(p, a, b, 0.018, 0.011, stem, n=5, cap0=False)
    # 13 ta keng yoyilgan yashil barg (balandligi aniq 1.200, radius <= 0.285 -> eni <= 0.57)
    for i in range(13):
        a = i * 2.39996  # oltin burchak
        tier = i / 12.0
        r_mid = 0.11 + (1.0 - tier) * 0.10
        r_tip = min(0.285, 0.16 + (1.0 - tier) * 0.125)
        y_base = 0.44 + tier * 0.44
        y_mid = y_base + 0.19 + tier * 0.04
        y_tip = 1.200 if i == 12 else (y_base + 0.27 + tier * 0.04)
        ca, sa = math.cos(a), math.sin(a)
        tx, tz = -sa, ca
        col = greens[i % 3]
        col_tip = lerp_c(col, C(0x6ab856), 0.35)
        bw = 0.056 if i < 12 else 0.045
        p0 = (ca * 0.02, y_base, sa * 0.02)
        p1 = (ca * r_mid + tx * bw, y_mid, sa * r_mid + tz * bw)
        p2 = (ca * r_tip, y_tip, sa * r_tip)
        p3 = (ca * r_mid - tx * bw, y_mid, sa * r_mid - tz * bw)
        add_quad(p, [p0, p1, p2, p3], col,
                 vert_fn=lambda x, y, z, c0=col, c1=col_tip: c1 if y > y_mid else c0)
    return p


# =====================================================================
# 28. BANKOMAT [N] + bankomat_nur (0.75 x 1.75 x 0.60, ekran +Z)
# =====================================================================
def build_bankomat():
    p = Part('bankomat')
    nur = Part('bankomat_nur')
    blue = C(0x164a8a)
    blue_dk = C(0x0f3260)
    steel = C(0x3a414a)
    slv = C(0xb4bcc4)
    # Asosiy shkaf korpusi (0.75 x 1.75 x 0.60)
    add_box(p, 0.0, 0.875, -0.040, 0.750, 1.750, 0.520, blue, front_col=blue_dk)
    # Pastki oldingi panel (y = 0..0.82)
    add_box(p, 0.0, 0.410, 0.255, 0.750, 0.820, 0.070, blue_dk, front_col=blue)
    add_box(p, 0.0, 0.045, 0.265, 0.750, 0.090, 0.060, steel)
    # Yon quloqchalar va soyabon
    for sx in (-0.345, 0.345):
        add_box(p, sx, 1.240, 0.250, 0.060, 0.840, 0.080, blue)
    add_box(p, 0.0, 1.665, 0.260, 0.750, 0.170, 0.080, blue_dk, front_col=blue)
    # Ekran atrofi ramka va ekran (+Z, bankomat_nur)
    add_box(p, -0.060, 1.260, 0.228, 0.440, 0.360, 0.032, steel)
    add_box(nur, -0.060, 1.260, 0.246, 0.380, 0.300, 0.008, C(0x96dcff))
    # Yuqori yorug'lik taxtasi (bankomat_nur)
    add_box(nur, 0.0, 1.665, 0.301, 0.620, 0.085, 0.008, C(0xc8eeff))
    # Karta kirish uyasi va yashil indikator
    add_box(p, 0.225, 1.210, 0.240, 0.095, 0.110, 0.034, steel)
    add_box(nur, 0.225, 1.230, 0.259, 0.058, 0.014, 0.006, C(0x3cf088))
    # Klaviatura tokchasi (old z = +0.300)
    add_box(p, -0.030, 0.945, 0.255, 0.480, 0.045, 0.090, steel, rx=0.22)
    add_box(p, -0.055, 0.968, 0.258, 0.220, 0.014, 0.065, slv, rx=0.22)
    # Naqd pul chiqish uyasi
    add_box(p, -0.040, 0.855, 0.240, 0.300, 0.060, 0.030, C(0x16191e))
    return p, nur


# =====================================================================
# 29. KUTISH [B] (0.55 x 0.85 x 0.55, yonma-yon qo'yiladi)
# =====================================================================
def build_kutish():
    p = Part('kutish')
    # Qora metall ramka va oyoqlar (bo'yalmaydi: B_DARK)
    add_box(p, 0.0, 0.335, -0.020, 0.550, 0.048, 0.058, B_DARK)
    for sx in (-0.235, 0.235):
        add_rod(p, (sx, 0.002, 0.220), (sx, 0.390, 0.185), 0.016, 0.018, B_DARK, n=6)
        add_rod(p, (sx, 0.002, -0.220), (sx, 0.390, -0.185), 0.016, 0.018, B_DARK, n=6)
        # Qo'l qo'ygichlar (B_DARK -> bo'yalmaydi)
        add_box(p, sx, 0.610, -0.010, 0.038, 0.026, 0.360, B_DARK)
        add_rod(p, (sx, 0.390, 0.145), (sx, 0.605, 0.145), 0.014, 0.014, B_DARK, n=6)
        add_rod(p, (sx, 0.390, -0.155), (sx, 0.605, -0.155), 0.014, 0.014, B_DARK, n=6)
    # Orqa tayanch ustunlar
    for sx in (-0.175, 0.175):
        add_rod(p, (sx, 0.380, -0.185), (sx, 0.780, -0.238), 0.015, 0.014, B_DARK, n=6)
    # [B] O'tirg'ich yostig'i (sof oq tepa, och kulrang soyali yonlar -> o'yin bo'yaydi)
    add_chamfer_box(p, 0.0, 0.422, 0.025, 0.470, 0.078, 0.455, 0.024, 0.018,
                    col_top=B_WHITE, col_side=B_SHADE1, col_bot=B_SHADE2)
    # [B] Suyanchiq yostig'i (max y = 0.850, orqa z = -0.275)
    add_box(p, 0.0, 0.665, -0.228, 0.460, 0.368, 0.068, B_SHADE1, rx=-0.10,
            front_col=B_WHITE, back_col=B_SHADE2, top_col=B_SHADE1, bot_col=B_SHADE2)
    return p


# =====================================================================
# 30. NAVBAT (1.60 x 0.95 x 0.28, ikki ustun va qizil arqon)
# =====================================================================
def build_navbat():
    p = Part('navbat')
    brass = C(0xcda046)
    brass_dk = C(0x9a7228)
    rope = C(0x8e1824)
    # Ikki mis ustun: x = ±0.660, tag diametri 0.280 (umumiy X = 1.600, Z = 0.280)
    for sx in (-0.660, 0.660):
        add_lathe(p, sx, 0.0, [
            (0.000, 0.140, brass_dk),
            (0.022, 0.138, brass),
            (0.052, 0.070, brass_dk),
            (0.075, 0.032, brass),
            (0.840, 0.028, brass),
            (0.865, 0.042, brass_dk),
            (0.885, 0.024, brass),
            (0.915, 0.046, brass),
            (0.942, 0.032, brass),
            (0.950, 0.008, brass),
        ], n=12, cap0=True, cap1=True, bot_col=brass_dk, top_col=brass)
        # Arqon iladigan halqa
        add_box(p, sx + (-0.042 if sx > 0 else 0.042), 0.825, 0.0, 0.026, 0.032, 0.026, brass_dk)
    # Osilgan qizil baxmal arqon (8 bo'lakli katenar egri chiziq)
    n_seg = 8
    pts = []
    for i in range(n_seg + 1):
        t = i / n_seg
        x = -0.625 + t * 1.250
        u = (t - 0.5) * 2.0  # -1..1
        y = 0.540 + 0.285 * (u * u)
        pts.append((x, y, 0.0))
    for i in range(n_seg):
        add_rod(p, pts[i], pts[i + 1], 0.022, 0.022, rope, n=6, cap0=False, cap1=False)
    return p


# =====================================================================
# 31. TELEVIZOR [N] + televizor_nur (1.80 x 1.40 x 0.42)
# =====================================================================
def build_televizor():
    p = Part('televizor')
    nur = Part('televizor_nur')
    wal = C(0x6b4327)
    wal_dk = C(0x452a16)
    cream = C(0xebe4d6)
    brass = C(0xc8a048)
    bezel = C(0x16191e)
    # Tumba (1.80 x 0.48 x 0.42)
    for sx in (-0.82, 0.82):
        for sz in (-0.15, 0.15):
            add_cyl(p, sx, 0.050, sz, 0.024, 0.030, 0.100, wal_dk, n=6, cap0=False)
    add_box(p, 0.0, 0.290, 0.000, 1.800, 0.380, 0.420, wal, top_col=C(0x885834), bot_col=wal_dk)
    # Old eshiklar va o'rta ochiq tokcha
    for sx in (-0.59, 0.59):
        add_box(p, sx, 0.290, 0.214, 0.560, 0.320, 0.012, cream)
        add_box(p, sx + (-0.21 if sx > 0 else 0.21), 0.290, 0.226, 0.020, 0.085, 0.014, brass)
    add_box(p, 0.0, 0.290, 0.195, 0.560, 0.180, 0.035, C(0x23272c))
    add_box(p, 0.0, 0.245, 0.205, 0.440, 0.060, 0.030, C(0x181b20))
    # Televizor tagligi va ekrani (max y = 1.400)
    add_box(p, 0.0, 0.495, -0.020, 0.520, 0.030, 0.240, bezel)
    add_box(p, 0.0, 0.545, -0.045, 0.180, 0.090, 0.050, bezel)
    add_box(p, 0.0, 0.990, -0.045, 1.460, 0.820, 0.042, bezel)
    # Nur beruvchi ekran (televizor_nur, +Z)
    add_quad(nur, [
        (-0.702, 0.608, -0.022),
        ( 0.702, 0.608, -0.022),
        ( 0.702, 1.372, -0.022),
        (-0.702, 1.372, -0.022),
    ], C(0x3a6fa0), vert_fn=lambda x, y, z: lerp_c(C(0x1e3f6e), C(0x6ab4e8), (y - 0.608) / 0.764))
    add_box(nur, 0.0, 0.594, -0.022, 0.032, 0.010, 0.006, C(0x52e896))
    return p, nur


# =====================================================================
# 32. SHKAF (1.50 x 2.20 x 0.60, oldi +Z)
# =====================================================================
def build_shkaf():
    p = Part('shkaf')
    wal = C(0x7c4e2a)
    wal_dk = C(0x503018)
    panel = C(0x94623a)
    brass = C(0xcfa44c)
    # Taglik sokol
    add_box(p, 0.0, 0.045, -0.008, 1.460, 0.090, 0.565, wal_dk)
    # Asosiy korpus
    add_box(p, 0.0, 1.105, -0.010, 1.460, 2.030, 0.570, wal)
    # Yuqori karniz (aniq 1.500 x 0.080 x 0.600, max y = 2.200)
    add_box(p, 0.0, 2.160, 0.000, 1.500, 0.080, 0.600, wal_dk, top_col=wal)
    # 3 ta eshik va bezakli bo'rtma panellar (+Z)
    for i, dx in enumerate((-0.470, 0.0, 0.470)):
        add_box(p, dx, 1.110, 0.282, 0.452, 1.970, 0.018, wal, front_col=panel)
        add_box(p, dx, 1.450, 0.294, 0.355, 1.050, 0.012, panel, front_col=wal)
        add_box(p, dx, 0.480, 0.294, 0.355, 0.520, 0.012, panel, front_col=wal)
        hx = dx + (0.175 if i == 0 else (-0.175 if i == 1 else -0.175))
        add_box(p, hx, 1.060, 0.300, 0.018, 0.195, 0.016, brass)
    return p


# =====================================================================
# 33. XONTAXTA (1.10 x 0.37 x 0.75, choynak tepaga chiqishi mumkin)
# =====================================================================
def build_xontaxta():
    p = Part('xontaxta')
    wal = C(0x7a4a26)
    wal_dk = C(0x4d2e16)
    # 4 ta o'ymakor oyoq
    for sx in (-0.485, 0.485):
        for sz in (-0.310, 0.310):
            add_box(p, sx, 0.165, sz, 0.056, 0.330, 0.056, wal_dk)
    # Appron ramka
    add_box(p, 0.0, 0.302, 0.000, 0.990, 0.056, 0.640, wal_dk)
    # Xontaxta yuzasi (aniq 1.100 x 0.370 x 0.750)
    add_box(p, 0.0, 0.350, 0.000, 1.100, 0.040, 0.750, wal, top_col=C(0x9a6638))
    # Dasturxon (silliq rangli mato, shaxmat kataksiz)
    add_grid_patch(p, -0.440, 0.440, -0.290, 0.290, lambda x, z, tx, tz: 0.372, 6, 4,
                   lambda x, y, z: lerp_c(C(0xf4efe4), C(0xb42a32),
                                          1.0 if abs(x) > 0.36 or abs(z) > 0.22 else 0.0))
    # Issiq Andijon noni
    add_lathe(p, 0.120, 0.040, [
        (0.372, 0.115, C(0xb8742c)),
        (0.398, 0.128, C(0xd9963e)),
        (0.415, 0.095, C(0xe2aa52)),
        (0.402, 0.042, C(0x9a5920)),
    ], n=14, cap0=False, cap1=True, top_col=C(0x9e5d24))
    # Choynak (balandligi 0.37 dan oshishi ruxsat etilgan) va 2 ta piyola
    add_lathe(p, -0.180, -0.040, [
        (0.372, 0.044, C(0xf4f2ec)),
        (0.405, 0.072, C(0x1f4e8e)),
        (0.455, 0.078, C(0xf4f2ec)),
        (0.495, 0.048, C(0x1f4e8e)),
        (0.518, 0.016, C(0xf4f2ec)),
    ], n=12, cap0=False, cap1=True, top_col=C(0x1f4e8e))
    add_rod(p, (-0.250, 0.435, -0.040), (-0.290, 0.485, -0.040), 0.013, 0.008, C(0xf4f2ec), n=6)
    for px, pz in ((-0.020, -0.145), (0.285, -0.110)):
        add_lathe(p, px, pz, [
            (0.372, 0.025, C(0xf4f2ec)),
            (0.415, 0.046, C(0x1f4e8e)),
            (0.408, 0.040, C(0xc89a3a)),
        ], n=10, cap0=False, cap1=True, top_col=C(0xc89a3a))
    return p


# =====================================================================
# 34. KORPACHA (2.60 x 0.55 x 0.75, orqada -Z lo'la bolishlar, shaxmat kataksiz)
# =====================================================================
def build_korpacha():
    p = Part('korpacha')

    def atlas_stripes(x, y, z):
        # Silliq xan-atlas / bekasam oqimli yo'llar (shaxmat katak yo'q!)
        s = math.sin(x * 11.5 + math.sin(z * 6.0) * 1.4)
        c = math.cos(x * 5.2)
        if s > 0.45:
            return lerp_c(C(0xa6203a), C(0xe2a83c), (s - 0.45) / 0.55)
        if c > 0.35:
            return lerp_c(C(0x1e6e7a), C(0xefe6d0), (c - 0.35) / 0.65)
        return lerp_c(C(0x881a2c), C(0x28567c), 0.5 + 0.5 * s)

    # Pastki qaviq ko'rpacha matras (2.60 x 0.13 x 0.75)
    add_box(p, 0.0, 0.060, 0.000, 2.600, 0.120, 0.750, C(0x7c1c2a), cap1=False)
    add_grid_patch(p, -1.300, 1.300, -0.375, 0.375,
                   lambda x, z, tx, tz: 0.122 + 0.014 * math.sin(tx * math.pi) ** 0.3 + 0.008 * math.sin(tx * math.pi * 6.0),
                   18, 6, atlas_stripes)

    # 3 ta suyanchiq yostiq (-Z tomonda, max y = 0.550)
    for sx, col in ((-0.84, C(0x9a2236)), (0.0, C(0x1d6878)), (0.84, C(0x9a2236))):
        add_loft(p, [
            (0.120, 0.375, 0.115, sx, -0.258),
            (0.280, 0.385, 0.122, sx, -0.268),
            (0.455, 0.365, 0.105, sx, -0.282),
            (0.550, 0.310, 0.065, sx, -0.292),
        ], col, n=10, p=0.65, cap0=False, cap1=True,
                 vert_fn=lambda x, y, z, bc=col: lerp_c(bc, C(0xe6b85c), max(0.0, (y - 0.42) * 2.2)))

    # 2 ta lo'la bolish (silindrsimon yostiq, -Z da)
    for sx in (-0.62, 0.62):
        add_cyl(p, sx, 0.215, -0.095, 0.092, 0.092, 0.720, C(0xc2383e), n=12, axis='X',
                color_fn=lambda i: C(0xdba23c) if i % 4 == 0 else C(0xa62030),
                top_col=C(0xe2b85c), bot_col=C(0xe2b85c))
    return p


# =====================================================================
# 35. SANDIQ (1.10 x 1.30 x 0.60, naqshli sandiq + taxlangan ko'rpalar)
# =====================================================================
def build_sandiq():
    p = Part('sandiq')
    wood = C(0x562620)
    wood_dk = C(0x361614)
    brass = C(0xd8a846)
    # 4 ta pastki oyoq
    for sx in (-0.49, 0.49):
        for sz in (-0.24, 0.24):
            add_box(p, sx, 0.032, sz, 0.090, 0.064, 0.090, wood_dk)
    # Sandiq korpusi (y = 0.06..0.64)
    add_box(p, 0.0, 0.350, 0.000, 1.100, 0.580, 0.600, wood, top_col=wood_dk)
    # Tilla metall tasma/burchak bezaklar (shaxmat katak yo'q)
    for bx in (-0.525, 0.0, 0.525):
        add_box(p, bx, 0.350, 0.303, 0.038, 0.560, 0.008, brass)
    for by in (0.095, 0.605):
        add_box(p, 0.0, by, 0.303, 1.090, 0.030, 0.008, brass)
    # Markaziy qulf va 2 ta sakkizburchak milliy naqsh medalyon (+Z)
    add_box(p, 0.0, 0.515, 0.308, 0.095, 0.110, 0.010, brass)
    for cx in (-0.265, 0.265):
        pts = [(cx + px, 0.350 + pz) for px, pz in oct_pts(0.0, 0.0, 0.125, 0.125)]
        verts = [PT(x, y, 0.307) for x, y in pts]
        p.add_raw(verts, [tuple(range(len(pts)))], C(0xc84638))
        pts2 = [(cx + px, 0.350 + pz) for px, pz in diamond_pts(0.0, 0.0, 0.065, 0.065)]
        p.add_raw([PT(x, y, 0.310) for x, y in pts2], [(0, 1, 2, 3)], brass)

    # Taxlangan ko'rpalar (y = 0.64..1.300, shaxmat kataksiz silliq vert_fn)
    quilts = [
        (0.640, 0.145, 0.96, 0.52, C(0x1f6e4a)),
        (0.785, 0.140, 0.92, 0.49, C(0xa62436)),
        (0.925, 0.135, 0.88, 0.46, C(0xd6a036)),
        (1.060, 0.128, 0.84, 0.44, C(0x204e8a)),
    ]
    for y0, h, wx, wz, qc in quilts:
        add_chamfer_box(p, 0.0, y0 + h * 0.5, 0.000, wx, h, wz, 0.032, 0.028,
                        col_top=lerp_c(qc, (0.98, 0.95, 0.88), 0.18),
                        col_side=qc, col_bot=lerp_c(qc, wood_dk, 0.28))
        # Ko'rpa bukilgan astar chizig'i (+Z)
        add_box(p, 0.0, y0 + h * 0.5, wz * 0.5 + 0.002, wx * 0.88, 0.028, 0.006, C(0xf0e8d6))
    # Eng ustki yostiq (max y = 1.300)
    add_loft(p, [
        (1.185, 0.330, 0.165, 0.0, 0.0),
        (1.245, 0.365, 0.190, 0.0, 0.0),
        (1.300, 0.220, 0.100, 0.0, 0.0),
    ], C(0xf4efe4), n=10, p=0.65, cap0=False, cap1=True,
             vert_fn=lambda x, y, z: lerp_c(C(0xd8d0c0), C(0xfaf6ee), (y - 1.185) / 0.115))
    return p


# =====================================================================
# 36. DIVAN [B] (1.90 x 0.85 x 0.85, suyanchiq -Z)
# =====================================================================
def build_divan():
    p = Part('divan')
    # Pastki yog'och oyoqlar va asos (bo'yalmaydi: B_WOOD / B_DARK)
    for sx in (-0.86, 0.86):
        for sz in (-0.34, 0.34):
            add_cyl(p, sx, 0.060, sz, 0.026, 0.036, 0.120, B_DARK, n=6, cap0=False)
    add_box(p, 0.0, 0.165, 0.000, 1.860, 0.090, 0.810, B_WOOD_DK)
    # [B] Asosiy korpus va suyanchiq (sof oq/och kulrang -> o'yin bo'yaydi)
    add_box(p, 0.0, 0.270, 0.015, 1.860, 0.120, 0.810, B_SHADE1,
            top_col=B_SHADE2, front_col=B_WHITE, back_col=B_SHADE2)
    add_box(p, 0.0, 0.560, -0.325, 1.860, 0.540, 0.200, B_SHADE1,
            front_col=B_WHITE, back_col=B_SHADE2, top_col=B_SHADE1)
    # Ikki tirsak qo'ygich (eni jami 1.900)
    for sx in (-0.850, 0.850):
        add_chamfer_box(p, sx, 0.425, 0.010, 0.200, 0.430, 0.830, 0.028, 0.028,
                        col_top=B_WHITE, col_side=B_SHADE1, col_bot=B_SHADE2)
    # 3 ta o'tirg'ich yostig'i
    for sx in (-0.498, 0.0, 0.498):
        add_chamfer_box(p, sx, 0.398, 0.088, 0.492, 0.145, 0.674, 0.028, 0.022,
                        col_top=B_WHITE, col_side=B_SHADE1, col_bot=B_SHADE2)
    # 3 ta suyanchiq yostig'i (max y = 0.850)
    for sx in (-0.498, 0.0, 0.498):
        add_chamfer_box(p, sx, 0.655, -0.175, 0.490, 0.390, 0.180, 0.032, 0.028,
                        col_top=B_SHADE1, col_side=B_WHITE, col_bot=B_SHADE2)
    return p


# =====================================================================
# Preview contact sheets (--preview <papka>)
# =====================================================================
def render_previews(items, nur_map, out_dir):
    import numpy as np
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 6
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    W, H = 320, 240
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.64, 0.70, 0.78, 1.0)

    mat = bpy.data.materials.new('vc')
    mat.use_nodes = True
    nt = mat.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.74
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Color'
    nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])

    em_mat = bpy.data.materials.new('vc_em')
    em_mat.use_nodes = True
    ent = em_mat.node_tree
    ent.nodes.remove(ent.nodes['Principled BSDF'])
    em = ent.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = 1.6
    evc = ent.nodes.new('ShaderNodeVertexColor')
    evc.layer_name = 'Color'
    ent.links.new(evc.outputs['Color'], em.inputs['Color'])
    ent.links.new(em.outputs['Emission'], ent.nodes['Material Output'].inputs['Surface'])

    for rot, energy in (((0.85, 0.25, 0.55), 1.65), ((1.05, -0.2, -2.3), 0.65)):
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = energy
        sun.rotation_euler = rot
        sc.collection.objects.link(sun)

    gm = bpy.data.meshes.new('g')
    gm.from_pydata([(-14, -14, 0), (14, -14, 0), (14, 14, 0), (-14, 14, 0)], [], [(0, 1, 2, 3)])
    gmat = bpy.data.materials.new('gm')
    gmat.use_nodes = True
    gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.76, 0.78, 0.80, 1.0)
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

    def place_item(name, part, loc_glb=(0.0, 0.0, 0.0), ry=0.0):
        objs = []
        o = part.to_object(name=f'_o_{name}')
        o.location = PT(*loc_glb)
        o.rotation_euler = (0.0, 0.0, ry)
        o.data.materials.clear()
        o.data.materials.append(mat)
        objs.append(o)
        if name in nur_map:
            no = nur_map[name].to_object(name=f'_n_{name}')
            no.location = PT(*loc_glb)
            no.rotation_euler = (0.0, 0.0, ry)
            no.data.materials.clear()
            no.data.materials.append(em_mat)
            objs.append(no)
        return objs

    def clear_objs(objs):
        for o in objs:
            dm = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(dm)

    # 3 ta kontakt varaq: Old (+Z) va Yon (+X) har bir jihoz uchun (4 ustun = 2 jihoz / qator)
    sheets = [
        ('xona_1_dokon', items[:15]),
        ('xona_2_kafe_bank', items[15:28]),
        ('xona_3_uy', items[28:]),
    ]
    for sname, slist in sheets:
        rows = (len(slist) + 1) // 2
        grid = np.ones((H * rows, W * 4, 4), np.float32)
        for idx, (name, part) in enumerate(slist):
            ri = idx // 2
            cb = (idx % 2) * 2
            (cx, cy, cz), (sx, sy, sz) = bounds(part)
            rad = max(sx, sy, sz)
            d = max(0.75, rad * 1.90)
            y_lift = 1.65 if name == 'lampa' else 0.0
            if name == 'gilam':
                views = [(cx, cy + 4.2, cz + 0.05), (cx + 3.2, cy + 1.8, cz + 2.2)]
            elif name == 'lampa':
                views = [(cx, cy + y_lift - 0.15, cz + 1.55), (cx + 1.55, cy + y_lift - 0.15, cz)]
            else:
                views = [(cx, cy + rad * 0.18, cz + d), (cx + d, cy + rad * 0.18, cz)]
            objs = place_item(name, part, (0.0, y_lift, 0.0))
            for ci, cp in enumerate(views):
                aim(cp, (cx, cy + y_lift, cz))
                fp = os.path.join(out_dir, f'_{sname}_{idx}_{ci}.png')
                sc.render.filepath = fp
                bpy.ops.render.render(write_still=True)
                im = bpy.data.images.load(fp)
                a = np.empty(W * H * 4, np.float32)
                im.pixels.foreach_get(a)
                y0, x0 = H * (rows - 1 - ri), W * (cb + ci)
                grid[y0:y0 + H, x0:x0 + W] = a.reshape(H, W, 4)
                bpy.data.images.remove(im)
                os.remove(fp)
            clear_objs(objs)
        out_im = bpy.data.images.new(sname, W * 4, H * rows)
        out_im.pixels.foreach_set(grid.ravel())
        out_path = os.path.join(out_dir, f'{sname}.png')
        out_im.filepath_raw = out_path
        out_im.file_format = 'PNG'
        out_im.save()
        bpy.data.images.remove(out_im)
        print('PREVIEW', out_path)

    # 3 ta majburiy yig'ma sahna
    by_name = dict(items)
    SW, SH = 640, 480
    sc.cycles.samples = 12
    sc.render.resolution_x, sc.render.resolution_y = SW, SH
    yigma = np.ones((SH, SW * 3, 4), np.float32)
    mols = ['mol_ovqat', 'mol_ichimlik', 'mol_dori', 'mol_elektronika', 'mol_gozallik',
            'mol_ehtiyot', 'mol_gul', 'mol_zargarlik', 'mol_kiyim']
    shelf_specs = [('javon_baland', (-0.90, 0, 0), 0.0), ('javon_baland', (0.0, 0, 0), 0.0), ('javon_baland', (0.90, 0, 0), 0.0)]
    for j, sx in enumerate((-0.90, 0.0, 0.90)):
        for k, sy in enumerate((0.155, 0.575, 0.995, 1.415, 1.835)):
            shelf_specs.append((mols[(j * 3 + k) % len(mols)], (sx, sy, 0.04), 0.0))
    cafe_specs = [
        ('stol_kafe', (0, 0, 0), 0.0),
        ('stul', (-0.68, 0, 0), math.pi * 0.5),
        ('stul', (0.68, 0, 0), -math.pi * 0.5),
        ('stul', (0, 0, -0.68), 0.0),
        ('choy', (-0.16, 0.760, -0.10), 0.0),
        ('taom_osh', (0.18, 0.760, 0.14), 0.0),
        ('taom_lavash', (-0.16, 0.760, 0.20), 0.4),
        ('taom_burger', (0.18, 0.760, -0.18), -0.3),
        ('lampa', (0, 2.05, 0), 0.0),
        ('osimlik', (1.15, 0, -0.75), 0.0),
    ]
    uy_specs = [
        ('gilam', (0.0, 0.0, 0.15), 0.0),
        ('korpacha', (0.0, 0.030, -0.95), 0.0),
        ('xontaxta', (0.0, 0.030, 0.05), 0.0),
        ('sandiq', (-1.55, 0.030, -0.20), math.pi * 0.5),
    ]
    scenes = [
        (shelf_specs, (1.65, 1.75, 4.75), (0.0, 1.15, 0.0)),
        (cafe_specs, (2.25, 1.65, 2.75), (0.05, 0.72, -0.05)),
        (uy_specs, (2.85, 2.15, 3.35), (-0.15, 0.35, -0.20)),
    ]
    for ci, (specs, cp, ct) in enumerate(scenes):
        objs = []
        for i, (n, pos, ry) in enumerate(specs):
            objs.extend(place_item(n, by_name[n], pos, ry))
        aim(cp, ct)
        fp = os.path.join(out_dir, f'_yigma_{ci}.png')
        sc.render.filepath = fp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(fp)
        a = np.empty(SW * SH * 4, np.float32)
        im.pixels.foreach_get(a)
        yigma[:, ci * SW:(ci + 1) * SW] = a.reshape(SH, SW, 4)
        bpy.data.images.remove(im)
        os.remove(fp)
        clear_objs(objs)
    yim = bpy.data.images.new('xona_yigma', SW * 3, SH)
    yim.pixels.foreach_set(yigma.ravel())
    ypath = os.path.join(out_dir, 'xona_yigma.png')
    yim.filepath_raw = ypath
    yim.file_format = 'PNG'
    yim.save()
    bpy.data.images.remove(yim)
    print('PREVIEW', ypath)


def main():
    builders = [
        # Do'kon (15)
        ('javon_baland', build_javon_baland, 400),
        ('javon_past', build_javon_past, 400),
        ('peshtaxta', build_peshtaxta, 400),
        ('kassa', build_kassa, 700),
        ('muzlatgich', build_muzlatgich, 1200),
        ('kiyim_ilgich', build_kiyim_ilgich, 1200),
        ('mol_ovqat', build_mol_ovqat, 250),
        ('mol_ichimlik', build_mol_ichimlik, 250),
        ('mol_dori', build_mol_dori, 250),
        ('mol_elektronika', build_mol_elektronika, 250),
        ('mol_gozallik', build_mol_gozallik, 250),
        ('mol_ehtiyot', build_mol_ehtiyot, 250),
        ('mol_gul', build_mol_gul, 250),
        ('mol_zargarlik', build_mol_zargarlik, 250),
        ('mol_kiyim', build_mol_kiyim, 250),
        # Kafe (10)
        ('stol_kafe', build_stol_kafe, 700),
        ('stul', build_stul, 400),
        ('qahva_mashina', build_qahva_mashina, 700),
        ('vitrina', build_vitrina, 700),
        ('choy', build_choy, 700),
        ('taom_osh', build_taom_osh, 700),
        ('taom_lavash', build_taom_lavash, 700),
        ('taom_burger', build_taom_burger, 700),
        ('lampa', build_lampa, 700),
        ('osimlik', build_osimlik, 700),
        # Bank (3)
        ('bankomat', build_bankomat, 700),
        ('kutish', build_kutish, 400),
        ('navbat', build_navbat, 700),
        # Uy (8)
        ('karavot', build_karavot, 1200),
        ('televizor', build_televizor, 700),
        ('shkaf', build_shkaf, 700),
        ('gilam', build_gilam, 1200),
        ('xontaxta', build_xontaxta, 700),
        ('korpacha', build_korpacha, 1200),
        ('sandiq', build_sandiq, 1200),
        ('divan', build_divan, 700),
    ]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    items = []
    nur_map = {}
    total_tris = 0
    over = []
    for name, fn, limit in builders:
        res = fn()
        if isinstance(res, tuple):
            part, nur = res
            tris = part.tri_count() + nur.tri_count()
            mark = '  OVER!' if tris > limit else ''
            print(f'BUILD {name:16s}: {part.tri_count():4d} + {nur.tri_count():3d} nur = {tris:4d} / {limit:4d} tris{mark}')
            if tris > limit:
                over.append((name, tris, limit))
            part.to_object()
            nur.to_object()
            nur_map[name] = nur
        else:
            part = res
            tris = part.tri_count()
            mark = '  OVER!' if tris > limit else ''
            print(f'BUILD {name:16s}: {tris:4d} / {limit:4d} tris{mark}')
            if tris > limit:
                over.append((name, tris, limit))
            part.to_object()
        total_tris += tris
        items.append((name, part))
    assert not over, f'Exceeded tri limits: {over}'
    print(f'TOTAL OBJECTS: {len(items) + len(nur_map)}, TOTAL TRIS: {total_tris}')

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
    assert sz < 1_200_000, f'xona.glb exceeds 1.2 MB: {sz}'

    if PREV:
        render_previews(items, nur_map, os.path.join(ROOT, PREV) if not os.path.isabs(PREV) else PREV)


if __name__ == '__main__':
    main()
