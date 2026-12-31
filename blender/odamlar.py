# Andijon RP - 6 ta past poligonli odam modeli: ayol, qiz, yigit, otaxon, onaxon, bola.
#   blender -b --factory-startup -P blender/odamlar.py -- [--preview export]
# Natija: public/models/odamlar.glb (Y tepaga, oldi +Z, faqat COLOR_0 vertex color, material/skelet/animatsiya yo'q)
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'odamlar.glb')
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREV = ARG[ARG.index('--preview') + 1] if '--preview' in ARG else None

# sRGB hex -> linear RGB (odam.py bilan bir xil)
C = lambda h: tuple((((h >> s) & 255) / 255.0) ** 2.2 for s in (16, 8, 0))
GR = lambda v: (v, v, v)  # sof oq/kulrang (o'yin tana/yelka/etak ni ranglaydi)

# GLB koordinatasi (x, y tepaga, z oldinga) -> Blender (x, -z, y)
PT = lambda x, y, z: Vector((x, -z, y))

# Umumiy bo'g'in joylari (odam.py va people-view.js bilan bir xil, o'zgartirmang)
J_TANA = (0.0, 0.97, 0.0)
J_ETAK = (0.0, 0.97, 0.0)
J_BOSH = (0.0, 0.59, 0.01)      # tana ga nisbatan
J_YELKA = (0.205, 0.45, 0.0)    # tana ga nisbatan (X: ±0.205)
J_BILAK = (0.0, -0.28, 0.0)     # yelka ga nisbatan
J_SON = (0.095, 0.93, 0.0)      # X: ±0.095
J_BOLDIR = (0.0, -0.43, 0.0)    # son ga nisbatan

# Ranglar palitrasi
WHITE = (1.0, 1.0, 1.0)
SKIN_AYOL = C(0xd19f78)
SKIN_QIZ = C(0xd8a882)
SKIN_YIGIT = C(0xc8926a)
SKIN_OTAXON = C(0xc48e66)
SKIN_ONAXON = C(0xcc9a74)
SKIN_BOLA = C(0xd6a57e)
LIP_AYOL = C(0xb85852)
LIP_QIZ = C(0xc45e5a)
LIP_YIGIT = C(0xa36456)
LIP_OTAXON = C(0x9a6456)
LIP_ONAXON = C(0xa8645a)
LIP_BOLA = C(0xb8665c)
HAIR_DARK = C(0x1f1712)
HAIR_BROWN = C(0x362418)
WHITE_BEARD = C(0xebe8e0)
WHITE_BEARD_SH = C(0xc9c4ba)
GREY_BROW = C(0x8e8982)
EYE_WHITE = C(0xf4f2ec)
EYE_DARK = C(0x1c1512)
DOPPI_BLK = C(0x141518)
DOPPI_WHT = C(0xf3f1ea)
ROMOL = C(0xeadbc0)
ROMOL_EDGE = C(0x8d3d3c)
ROMOL_GOLD = C(0xc9a86a)
ROMOL_WHT = C(0xf2efe8)
ROMOL_WHT_SH = C(0xd8d2c6)
LOZIM_AYOL = C(0x3a2b34)
LOZIM_ONAXON = C(0x342c30)
JEANS_QIZ = C(0x2f4d78)
SHIM_YIGIT = C(0x2a2f3a)
SHIM_OTAXON = C(0x282b32)
SHORTS_BOLA = C(0x223656)
SOCK_WHT = C(0xedeae2)
SHOE_AYOL = C(0x2b1e1c)
SHOE_OTAXON = C(0x181615)
SHOE_ONAXON = C(0x201a18)
SNKR_WHT = C(0xeceae4)
SNKR_DARK = C(0x262a32)
SNKR_BLUE = C(0x2f537e)
YAKTAK_IN = C(0xe8e2d5)
CUFF_DARK = C(0x2e2a27)


class Part:
    """Bitta obyekt uchun yengil mesh yig'uvchi (vertex + face + per-face linear RGB)."""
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
        me.set_sharp_from_angle(angle=math.radians(52))
        o = bpy.data.objects.new(name or self.name, me)
        (col or bpy.context.scene.collection).objects.link(o)
        return o


def _ring(y, rx, rz, cx=0.0, cz=0.0, n=10, p=0.92, ripple=None):
    pts = []
    for i in range(n):
        a = 2.0 * math.pi * (i + 0.5) / n
        ca, sa = math.cos(a), math.sin(a)
        k = ripple(a, i) if ripple else 1.0
        x = cx + math.copysign(abs(ca) ** p, ca) * rx * k
        z = cz + math.copysign(abs(sa) ** p, sa) * rz * k
        pts.append(PT(x, y, z))
    return pts


def add_loft(part, secs, col, n=10, p=0.9, cap0=True, cap1=True, color_fn=None, ripple=None, vert_fn=None):
    rings, verts = [], []
    for ri, s in enumerate(secs):
        y, rx, rz, cx, cz = s
        rp = (lambda a, i, r_=ri, y_=y: ripple(r_, a, i, y_)) if ripple else None
        pts = _ring(y, rx, rz, cx, cz, n=n, p=p, ripple=rp)
        base = len(verts)
        verts.extend(pts)
        rings.append(list(range(base, base + n)))
    faces, cols = [], []
    for ri in range(len(rings) - 1):
        a, b = rings[ri], rings[ri + 1]
        ym = 0.5 * (secs[ri][0] + secs[ri + 1][0])
        for i in range(n):
            j = (i + 1) % n
            ang = 2.0 * math.pi * (i + 1.0) / n
            faces.append((a[i], a[j], b[j], b[i]))
            cols.append(color_fn(ri, i, ym, ang) if color_fn else col)
    if cap0:
        faces.append(tuple(rings[0][::-1]))
        cols.append(color_fn(0, -1, secs[0][0], 0.0) if color_fn else col)
    if cap1:
        faces.append(tuple(rings[-1]))
        cols.append(color_fn(len(rings) - 1, -1, secs[-1][0], 0.0) if color_fn else col)
    bm = bmesh.new()
    bv = [bm.verts.new(v) for v in verts]
    bm.verts.ensure_lookup_table()
    for f in faces:
        bm.faces.new([bv[k] for k in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    if vert_fn:  # rang yuzaga emas, nuqtaga
        vc = [vert_fn(ri, i, secs[ri][0]) for ri in range(len(rings)) for i in range(n)]
        cols = [[vc[v.index] for v in f.verts] for f in bm.faces]
    part.add_raw([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], cols)
    bm.free()


def add_ellipsoid(part, cx, cy, cz, rx, ry, rz, col, nu=6, nv=3):
    verts = [PT(cx, cy + ry, cz)]
    rings = []
    for iv in range(1, nv):
        phi = math.pi * iv / nv
        sp, cp = math.sin(phi), math.cos(phi)
        r = []
        for iu in range(nu):
            th = 2.0 * math.pi * iu / nu
            verts.append(PT(cx + rx * sp * math.cos(th), cy + ry * cp, cz + rz * sp * math.sin(th)))
            r.append(len(verts) - 1)
        rings.append(r)
    bot = len(verts)
    verts.append(PT(cx, cy - ry, cz))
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
    bm = bmesh.new()
    bv = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([bv[k] for k in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    part.add_raw([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], col)
    bm.free()


def add_box(part, cx, cy, cz, wx, wy, wz, col, rx=0.0, ry=0.0, rz=0.0):
    hx, hy, hz = wx * 0.5, wy * 0.5, wz * 0.5
    raw = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
    ]
    rot = Euler((rx, ry, rz), 'XYZ').to_matrix()
    verts = [PT(*(rot @ Vector(p) + Vector((cx, cy, cz)))) for p in raw]
    faces = [
        (0, 3, 2, 1), (4, 5, 6, 7),
        (0, 1, 5, 4), (2, 3, 7, 6),
        (0, 4, 7, 3), (1, 2, 6, 5),
    ]
    bm = bmesh.new()
    bv = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([bv[k] for k in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    part.add_raw([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], col)
    bm.free()


def add_symmetric_hand(part, y_wrist, skin_col, scale=1.0):
    """Chap-o'ng simmetrik, silliq kaft (barmoqlar shart emas)."""
    add_loft(part, [
        (y_wrist - 0.115 * scale, 0.015 * scale, 0.025 * scale, 0.0, 0.008 * scale),
        (y_wrist - 0.095 * scale, 0.022 * scale, 0.036 * scale, 0.0, 0.008 * scale),
        (y_wrist - 0.050 * scale, 0.026 * scale, 0.042 * scale, 0.0, 0.005 * scale),
        (y_wrist - 0.012 * scale, 0.025 * scale, 0.034 * scale, 0.0, 0.001 * scale),
        (y_wrist + 0.012 * scale, 0.026 * scale, 0.030 * scale, 0.0, 0.0),
    ], skin_col, n=6, p=0.92)
    add_ellipsoid(part, 0.0, y_wrist - 0.050 * scale, 0.042 * scale, 0.013 * scale, 0.021 * scale, 0.013 * scale, skin_col, nu=5, nv=3)


def add_face_features(part, skin_col, brow_col, lip_col, y_eye=0.145, eye_x=0.030, eye_z=0.097,
                      nose_z=0.106, nose_h=0.038, nose_w=0.013, brow_h=0.010, mouth_y=0.080,
                      mouth_w=0.036, ear_x=0.081, ear_y=0.130, eye_scale=1.0, ears=True):
    """Aniq ko'rinadigan ko'z, qosh, burun, og'iz va quloqlar (GLB +Z oldinga)."""
    es = eye_scale
    for s in (1, -1):
        ex = s * eye_x
        add_ellipsoid(part, ex, y_eye, eye_z, 0.015 * es, 0.010 * es, 0.011 * es, EYE_WHITE, nu=6, nv=3)
        add_ellipsoid(part, ex, y_eye, eye_z + 0.009 * es, 0.007 * es, 0.007 * es, 0.005 * es, EYE_DARK, nu=5, nv=3)
        add_box(part, ex, y_eye + 0.023 * es, eye_z + 0.006 * es, 0.031 * es, brow_h, 0.010 * es, brow_col, rz=-s * 0.10)
    add_loft(part, [
        (y_eye - nose_h, nose_w, 0.019, 0.0, nose_z + 0.009),
        (y_eye - nose_h * 0.45, nose_w * 0.78, 0.016, 0.0, nose_z + 0.005),
        (y_eye + 0.008, nose_w * 0.52, 0.011, 0.0, nose_z - 0.002),
    ], skin_col, n=5, p=1.0)
    add_box(part, 0.0, mouth_y, eye_z + 0.009, mouth_w, 0.012, 0.012, lip_col)
    if ears:
        for s in (1, -1):
            add_ellipsoid(part, s * ear_x, ear_y, -0.004, 0.013, 0.024, 0.016, skin_col, nu=5, nv=3)


# ---------- Naqshlar (sof oq ustida 2-3 xil kulrang) ----------
def atlas_color(ri, i, y):
    """Atlas: tik yo'llar, chetlari yumshoq va to'lqinli. Rang nuqtaga beriladi, oradagisi silliq o'tadi."""
    k = i % 4
    if k == 0:
        return GR(0.30)
    if k == 2:
        return WHITE
    return GR(0.46) if ri % 2 else GR(0.94)


def chopon_color(ri, si, y, ang):
    if si % 2 == 0:
        return GR(0.80) if ri % 2 == 0 else GR(0.88)
    return WHITE


# ---------- Umumiy etak ichki astar yordamchisi ----------
def add_lined_skirt(part, skirt_secs, n_sk, p, color_fn, ripple=None, hem_col=None, vert_fn=None):
    add_loft(part, skirt_secs, WHITE, n=n_sk, p=p, cap0=True, cap1=False, color_fn=color_fn, ripple=ripple, vert_fn=vert_fn)
    inner_secs = [(y, max(0.05, rx - 0.016), max(0.05, rz - 0.016), cx, cz) for (y, rx, rz, cx, cz) in skirt_secs]
    iv, ifa, irings = [], [], []
    for s in inner_secs:
        y, rx, rz, cx, cz = s
        pts = _ring(y, rx, rz, cx, cz, n=n_sk, p=p)
        b = len(iv)
        iv.extend(pts)
        irings.append(list(range(b, b + n_sk)))
    for ri in range(len(irings) - 1):
        a, b = irings[ri], irings[ri + 1]
        for i in range(n_sk):
            j = (i + 1) % n_sk
            ifa.append((a[i], b[i], b[j], a[j]))
    part.add_raw(iv, ifa, GR(0.18))
    yb, rxb, rzb, cxb, czb = skirt_secs[-1]
    add_loft(part, [(yb, rxb, rzb, cxb, czb), (yb, rxb - 0.02, rzb - 0.02, cxb, czb)],
             hem_col or GR(0.24), n=n_sk, p=p, cap0=False, cap1=False)


# ---------- Krossovka yordamchisi (tovon osti aniq -0.485) ----------
def add_sneaker(part, upper_col, sole_col=SNKR_WHT, w=0.048, l=0.124, cz=0.043):
    add_loft(part, [
        (-0.485, w, l, 0.0, cz),
        (-0.462, w + 0.002, l + 0.003, 0.0, cz),
    ], sole_col, n=8, p=0.88)
    add_loft(part, [
        (-0.462, w + 0.001, l + 0.001, 0.0, cz),
        (-0.432, w - 0.003, l - 0.026, 0.0, cz - 0.015),
        (-0.400, w - 0.006, 0.050, 0.0, -0.004),
    ], upper_col, n=8, p=0.88)


# =====================================================================
# 1. AYOL (tasdiqlangan: atlas ko'ylak, etak, ro'mol)
# =====================================================================
def build_ayol():
    parts = {}
    tana = Part('ayol_tana')
    add_loft(tana, [
        (-0.05, 0.148, 0.106, 0.0, 0.0),
        ( 0.03, 0.140, 0.100, 0.0, 0.0),
        ( 0.15, 0.154, 0.108, 0.0, 0.004),
        ( 0.28, 0.174, 0.128, 0.0, 0.012),
        ( 0.40, 0.178, 0.114, 0.0, 0.002),
        ( 0.47, 0.176, 0.104, 0.0, 0.0),
        ( 0.53, 0.125, 0.086, 0.0, 0.0),
        ( 0.56, 0.072, 0.068, 0.0, 0.004),
    ], WHITE, n=16, p=0.92, vert_fn=atlas_color)
    add_loft(tana, [(-0.015, 0.152, 0.112, 0.0, 0.0), (0.042, 0.148, 0.108, 0.0, 0.0)], GR(0.28), n=10, p=0.92)
    add_loft(tana, [(0.515, 0.095, 0.082, 0.0, 0.006), (0.558, 0.075, 0.070, 0.0, 0.005)], GR(0.32), n=8, p=0.95)
    add_loft(tana, [(0.53, 0.056, 0.056, 0.0, 0.008), (0.59, 0.052, 0.054, 0.0, 0.010), (0.628, 0.049, 0.050, 0.0, 0.010)], SKIN_AYOL, n=8, p=1.0)
    parts['tana'] = tana

    etak = Part('ayol_etak')
    pleat = lambda ri, a, i, y: 1.0 + (0.012 + 0.028 * max(0.0, (-y) / 0.60)) * math.cos(8.0 * a)
    skirt_secs = [
        ( 0.025, 0.160, 0.125, 0.0, 0.0),
        (-0.080, 0.220, 0.195, 0.0, 0.0),
        (-0.220, 0.268, 0.265, 0.0, 0.0),
        (-0.370, 0.298, 0.330, 0.0, 0.0),
        (-0.500, 0.320, 0.382, 0.0, 0.0),
        (-0.560, 0.330, 0.402, 0.0, 0.0),
    ]
    add_lined_skirt(etak, skirt_secs, 24, 0.76, None, ripple=pleat, vert_fn=atlas_color)
    parts['etak'] = etak

    bosh = Part('ayol_bosh')
    add_ellipsoid(bosh, 0.0, -0.005, 0.004, 0.053, 0.044, 0.054, SKIN_AYOL, nu=6, nv=3)
    add_loft(bosh, [
        (0.015, 0.048, 0.056, 0.0, 0.008),
        (0.048, 0.068, 0.084, 0.0, 0.018),
        (0.108, 0.077, 0.098, 0.0, 0.010),
        (0.168, 0.080, 0.100, 0.0, 0.004),
        (0.218, 0.072, 0.090, 0.0, 0.000),
        (0.252, 0.044, 0.058, 0.0, -0.004),
    ], SKIN_AYOL, n=10, p=1.0)
    add_loft(bosh, [(0.190, 0.079, 0.094, 0.0, 0.004), (0.212, 0.077, 0.095, 0.0, 0.005)], HAIR_DARK, n=8, p=1.0)
    add_loft(bosh, [
        (0.000, 0.076, 0.082, 0.0, -0.028),
        (0.062, 0.095, 0.092, 0.0, -0.036),
        (0.130, 0.098, 0.096, 0.0, -0.028),
        (0.210, 0.096, 0.104, 0.0, -0.010),
        (0.254, 0.084, 0.092, 0.0, -0.006),
        (0.284, 0.040, 0.048, 0.0, -0.006),
    ], ROMOL, n=10, p=0.95, color_fn=lambda ri, si, y, a: ROMOL_EDGE if (ri == 0 and y < 0.08) else (ROMOL_GOLD if ri == 1 and si % 2 == 0 else ROMOL))
    add_loft(bosh, [(-0.020, 0.068, 0.072, 0.0, -0.004), (0.022, 0.074, 0.076, 0.0, -0.006)], ROMOL_EDGE, n=8, p=0.95)
    add_ellipsoid(bosh, 0.0, 0.055, -0.108, 0.046, 0.042, 0.040, ROMOL, nu=6, nv=3)
    add_ellipsoid(bosh, 0.0, 0.032, -0.120, 0.028, 0.024, 0.024, ROMOL_EDGE, nu=5, nv=3)
    add_face_features(bosh, SKIN_AYOL, HAIR_DARK, LIP_AYOL, y_eye=0.145, eye_x=0.029, nose_z=0.106, nose_h=0.036, nose_w=0.012, brow_h=0.008, mouth_y=0.080, mouth_w=0.038, ears=False)
    parts['bosh'] = bosh

    yelka = Part('ayol_yelka')
    add_ellipsoid(yelka, 0.0, 0.004, 0.0, 0.054, 0.052, 0.056, WHITE, nu=6, nv=3)
    add_loft(yelka, [(-0.275, 0.043, 0.045, 0.0, 0.0), (-0.180, 0.047, 0.049, 0.0, 0.0), (-0.060, 0.054, 0.056, 0.0, 0.0), (0.025, 0.048, 0.052, 0.0, 0.0)], WHITE, n=8, p=0.92, vert_fn=atlas_color)
    add_loft(yelka, [(-0.280, 0.046, 0.048, 0.0, 0.0), (-0.245, 0.047, 0.049, 0.0, 0.0)], GR(0.32), n=7, p=0.92)
    add_ellipsoid(yelka, 0.0, -0.280, 0.0, 0.041, 0.043, 0.042, SKIN_AYOL, nu=6, nv=3)
    parts['yelka'] = yelka

    bilak = Part('ayol_bilak')
    add_ellipsoid(bilak, 0.0, 0.002, 0.0, 0.040, 0.041, 0.041, SKIN_AYOL, nu=6, nv=3)
    add_loft(bilak, [(-0.240, 0.027, 0.030, 0.0, 0.0), (-0.120, 0.035, 0.037, 0.0, 0.0), (0.015, 0.039, 0.040, 0.0, 0.0)], SKIN_AYOL, n=7, p=0.92)
    add_symmetric_hand(bilak, -0.245, SKIN_AYOL, scale=0.94)
    parts['bilak'] = bilak

    son = Part('ayol_son')
    add_ellipsoid(son, 0.0, 0.006, 0.0, 0.072, 0.052, 0.078, LOZIM_AYOL, nu=6, nv=3)
    add_loft(son, [(-0.430, 0.052, 0.058, 0.0, 0.0), (-0.250, 0.064, 0.070, 0.0, 0.0), (-0.070, 0.076, 0.084, 0.0, 0.0), (0.020, 0.072, 0.078, 0.0, 0.0)], LOZIM_AYOL, n=7, p=0.92)
    add_ellipsoid(son, 0.0, -0.430, 0.0, 0.052, 0.046, 0.056, LOZIM_AYOL, nu=6, nv=3)
    parts['son'] = son

    boldir = Part('ayol_boldir')
    add_ellipsoid(boldir, 0.0, 0.002, 0.0, 0.052, 0.046, 0.056, LOZIM_AYOL, nu=6, nv=3)
    add_loft(boldir, [(-0.415, 0.040, 0.046, 0.0, -0.004), (-0.200, 0.048, 0.056, 0.0, -0.006), (0.005, 0.052, 0.056, 0.0, 0.0)], LOZIM_AYOL, n=7, p=0.92)
    add_loft(boldir, [(-0.485, 0.043, 0.114, 0.0, 0.040), (-0.456, 0.045, 0.116, 0.0, 0.040), (-0.422, 0.041, 0.070, 0.0, 0.002), (-0.402, 0.038, 0.046, 0.0, -0.004)], SHOE_AYOL, n=7, p=0.88)
    parts['boldir'] = boldir

    u = Part('ayol_uzoq')
    for s in (1, -1):
        add_box(u, s * 0.095, 0.038, 0.038, 0.088, 0.076, 0.21, SHOE_AYOL)
        add_loft(u, [(0.07, 0.042, 0.046, s * 0.095, 0.0), (0.42, 0.052, 0.056, s * 0.095, 0.0)], LOZIM_AYOL, n=5, p=0.95)
    add_loft(u, [(0.39, 0.295, 0.340, 0.0, 0.0), (0.68, 0.255, 0.250, 0.0, 0.0), (0.99, 0.158, 0.120, 0.0, 0.0)],
             WHITE, n=8, p=0.95, vert_fn=lambda ri, i, y: WHITE if i % 2 else GR(0.36))
    add_loft(u, [(0.96, 0.150, 0.106, 0.0, 0.0), (1.24, 0.178, 0.122, 0.0, 0.008), (1.46, 0.180, 0.106, 0.0, 0.0), (1.53, 0.075, 0.070, 0.0, 0.004)],
             WHITE, n=8, p=0.92, vert_fn=lambda ri, i, y: WHITE if i % 2 else GR(0.36))
    for s in (1, -1):
        add_loft(u, [(1.13, 0.042, 0.044, s * 0.212, 0.0), (1.42, 0.050, 0.052, s * 0.205, 0.0)], WHITE, n=5, p=0.92)
        add_loft(u, [(0.79, 0.025, 0.032, s * 0.218, 0.005), (1.13, 0.037, 0.039, s * 0.212, 0.0)], SKIN_AYOL, n=5, p=0.95)
    add_loft(u, [(1.53, 0.058, 0.064, 0.0, 0.012), (1.66, 0.094, 0.108, 0.0, 0.012), (1.78, 0.084, 0.096, 0.0, 0.004)], SKIN_AYOL, n=8, p=1.0)
    add_loft(u, [(1.55, 0.102, 0.098, 0.0, -0.026), (1.70, 0.110, 0.110, 0.0, -0.016), (1.83, 0.068, 0.074, 0.0, -0.008)], ROMOL, n=8, p=0.95,
             color_fn=lambda ri, si, y, a: ROMOL_EDGE if ri == 0 else ROMOL)
    parts['uzoq'] = u
    return parts


# =====================================================================
# 2. QIZ (kofta, shim, krossovka, uzun soch)
# =====================================================================
def build_qiz():
    parts = {}
    tana = Part('qiz_tana')
    def kofta_col(ri, si, y, a):
        if y > 0.495 and math.sin(a) > 0.45:
            return GR(0.32)
        if y < -0.005:
            return GR(0.24)
        return WHITE
    add_loft(tana, [
        (-0.06, 0.146, 0.104, 0.0, 0.0),
        ( 0.02, 0.132, 0.096, 0.0, 0.0),
        ( 0.16, 0.148, 0.104, 0.0, 0.004),
        ( 0.30, 0.172, 0.128, 0.0, 0.012),
        ( 0.41, 0.176, 0.110, 0.0, 0.002),
        ( 0.48, 0.174, 0.102, 0.0, 0.0),
        ( 0.53, 0.118, 0.082, 0.0, 0.0),
        ( 0.56, 0.068, 0.064, 0.0, 0.004),
    ], WHITE, n=10, p=0.92, color_fn=kofta_col)
    # Yupqa kamar
    add_loft(tana, [(-0.032, 0.150, 0.108, 0.0, 0.0), (-0.002, 0.146, 0.105, 0.0, 0.0)], GR(0.20), n=10, p=0.92)
    add_loft(tana, [(0.53, 0.053, 0.053, 0.0, 0.008), (0.59, 0.050, 0.052, 0.0, 0.010), (0.628, 0.048, 0.049, 0.0, 0.010)], SKIN_QIZ, n=8, p=1.0)
    parts['tana'] = tana

    bosh = Part('qiz_bosh')
    add_ellipsoid(bosh, 0.0, -0.005, 0.004, 0.051, 0.044, 0.052, SKIN_QIZ, nu=6, nv=3)
    add_loft(bosh, [
        (0.015, 0.046, 0.054, 0.0, 0.008),
        (0.048, 0.066, 0.082, 0.0, 0.018),
        (0.108, 0.075, 0.096, 0.0, 0.010),
        (0.168, 0.078, 0.098, 0.0, 0.004),
        (0.218, 0.070, 0.088, 0.0, 0.000),
        (0.252, 0.042, 0.056, 0.0, -0.004),
    ], SKIN_QIZ, n=10, p=1.0)
    # Tepadagi soch va uzun orqa soch (60° egilganda bo'yinga tegmasligi uchun z < -0.095)
    add_loft(bosh, [
        (0.100, 0.082, 0.064, 0.0, -0.044),
        (0.175, 0.086, 0.086, 0.0, -0.024),
        (0.232, 0.083, 0.102, 0.0, -0.006),
        (0.268, 0.058, 0.070, 0.0, -0.006),
    ], HAIR_BROWN, n=10, p=0.95)
    # Uzun soch tolasi (orqadan elkagacha tushadi)
    add_loft(bosh, [
        (-0.220, 0.068, 0.028, 0.0, -0.118),
        (-0.100, 0.090, 0.036, 0.0, -0.116),
        ( 0.020, 0.092, 0.044, 0.0, -0.102),
        ( 0.120, 0.086, 0.046, 0.0, -0.082),
    ], HAIR_BROWN, n=8, p=0.88)
    # Ikki yon silliq soch tolalari
    for s in (1, -1):
        add_loft(bosh, [
            (0.015, 0.018, 0.024, s * 0.078, -0.036),
            (0.120, 0.022, 0.034, s * 0.082, -0.020),
            (0.215, 0.020, 0.030, s * 0.072, 0.004),
        ], HAIR_BROWN, n=6, p=0.9)
    add_face_features(bosh, SKIN_QIZ, HAIR_BROWN, LIP_QIZ, y_eye=0.144, eye_x=0.028, nose_z=0.104,
                      nose_h=0.034, nose_w=0.011, brow_h=0.008, mouth_y=0.080, mouth_w=0.035, ears=False)
    parts['bosh'] = bosh

    yelka = Part('qiz_yelka')
    add_ellipsoid(yelka, 0.0, 0.004, 0.0, 0.050, 0.048, 0.052, WHITE, nu=6, nv=3)
    add_loft(yelka, [(-0.275, 0.039, 0.041, 0.0, 0.0), (-0.150, 0.044, 0.046, 0.0, 0.0), (-0.040, 0.050, 0.052, 0.0, 0.0), (0.025, 0.045, 0.048, 0.0, 0.0)],
             WHITE, n=7, p=0.92, color_fn=lambda ri, si, y, a: GR(0.32) if ri == 0 else WHITE)
    add_ellipsoid(yelka, 0.0, -0.280, 0.0, 0.038, 0.040, 0.039, SKIN_QIZ, nu=6, nv=3)
    parts['yelka'] = yelka

    bilak = Part('qiz_bilak')
    add_ellipsoid(bilak, 0.0, 0.002, 0.0, 0.038, 0.039, 0.038, SKIN_QIZ, nu=6, nv=3)
    add_loft(bilak, [(-0.240, 0.025, 0.028, 0.0, 0.0), (-0.120, 0.033, 0.035, 0.0, 0.0), (0.015, 0.037, 0.038, 0.0, 0.0)], SKIN_QIZ, n=7, p=0.92)
    add_symmetric_hand(bilak, -0.244, SKIN_QIZ, scale=0.90)
    parts['bilak'] = bilak

    son = Part('qiz_son')
    add_ellipsoid(son, 0.0, 0.006, 0.0, 0.072, 0.052, 0.076, JEANS_QIZ, nu=6, nv=3)
    add_loft(son, [(-0.430, 0.052, 0.057, 0.0, 0.0), (-0.250, 0.064, 0.069, 0.0, 0.0), (-0.070, 0.076, 0.082, 0.0, 0.0), (0.020, 0.072, 0.076, 0.0, 0.0)], JEANS_QIZ, n=7, p=0.92)
    add_ellipsoid(son, 0.0, -0.430, 0.0, 0.051, 0.045, 0.055, JEANS_QIZ, nu=6, nv=3)
    parts['son'] = son

    boldir = Part('qiz_boldir')
    add_ellipsoid(boldir, 0.0, 0.002, 0.0, 0.051, 0.045, 0.055, JEANS_QIZ, nu=6, nv=3)
    add_loft(boldir, [(-0.405, 0.041, 0.046, 0.0, -0.004), (-0.200, 0.049, 0.055, 0.0, -0.006), (0.005, 0.051, 0.055, 0.0, 0.0)], JEANS_QIZ, n=7, p=0.92)
    add_sneaker(boldir, SNKR_WHT, GR(0.84), w=0.044, l=0.114, cz=0.039)
    parts['boldir'] = boldir

    u = Part('qiz_uzoq')
    for s in (1, -1):
        add_box(u, s * 0.095, 0.038, 0.038, 0.088, 0.076, 0.21, SNKR_WHT)
        add_loft(u, [(0.07, 0.043, 0.048, s * 0.095, 0.0), (0.88, 0.072, 0.078, s * 0.095, 0.0)], JEANS_QIZ, n=5, p=0.95)
    add_loft(u, [(0.87, 0.146, 0.104, 0.0, 0.0), (1.02, 0.136, 0.098, 0.0, 0.0), (1.42, 0.176, 0.110, 0.0, 0.006), (1.53, 0.072, 0.068, 0.0, 0.004)],
             WHITE, n=8, p=0.92, color_fn=lambda ri, si, y, a: GR(0.24) if ri == 0 else WHITE)
    for s in (1, -1):
        add_loft(u, [(1.13, 0.039, 0.041, s * 0.210, 0.0), (1.42, 0.048, 0.050, s * 0.205, 0.0)], WHITE, n=5, p=0.92)
        add_loft(u, [(0.79, 0.024, 0.030, s * 0.215, 0.005), (1.13, 0.035, 0.037, s * 0.210, 0.0)], SKIN_QIZ, n=5, p=0.95)
    add_loft(u, [(1.53, 0.056, 0.062, 0.0, 0.012), (1.66, 0.088, 0.104, 0.0, 0.012), (1.79, 0.076, 0.090, 0.0, 0.004)], SKIN_QIZ, n=7, p=1.0)
    add_loft(u, [(1.35, 0.070, 0.032, 0.0, -0.105), (1.66, 0.092, 0.068, 0.0, -0.044), (1.82, 0.082, 0.098, 0.0, -0.006)], HAIR_BROWN, n=7, p=0.92)
    parts['uzoq'] = u
    return parts


# =====================================================================
# 3. YIGIT (futbolka, shim, krossovka, qisqa soch)
# =====================================================================
def build_yigit():
    parts = {}
    tana = Part('yigit_tana')
    def tee_col(ri, si, y, a):
        if 0.28 < y < 0.35:
            return GR(0.32)  # ko'krak chizig'i
        if y > 0.51:
            return GR(0.28)  # yoqa hoshiyasi
        return WHITE
    add_loft(tana, [
        (-0.08, 0.160, 0.116, 0.0, 0.0),
        ( 0.02, 0.164, 0.118, 0.0, 0.0),
        ( 0.17, 0.170, 0.118, 0.0, 0.0),
        ( 0.33, 0.200, 0.130, 0.0, 0.006),
        ( 0.45, 0.214, 0.126, 0.0, 0.0),
        ( 0.525, 0.168, 0.102, 0.0, 0.0),
        ( 0.56, 0.078, 0.074, 0.0, 0.004),
    ], WHITE, n=10, p=0.88, color_fn=tee_col)
    add_loft(tana, [(-0.055, 0.164, 0.120, 0.0, 0.0), (-0.015, 0.166, 0.122, 0.0, 0.0)], GR(0.18), n=10, p=0.88)
    add_loft(tana, [(0.535, 0.060, 0.060, 0.0, 0.008), (0.595, 0.056, 0.058, 0.0, 0.010), (0.630, 0.053, 0.054, 0.0, 0.010)], SKIN_YIGIT, n=8, p=1.0)
    parts['tana'] = tana

    bosh = Part('yigit_bosh')
    add_ellipsoid(bosh, 0.0, -0.005, 0.004, 0.055, 0.044, 0.055, SKIN_YIGIT, nu=6, nv=3)
    add_loft(bosh, [
        (0.015, 0.052, 0.058, 0.0, 0.008),
        (0.050, 0.074, 0.088, 0.0, 0.018),
        (0.110, 0.082, 0.100, 0.0, 0.010),
        (0.170, 0.084, 0.102, 0.0, 0.004),
        (0.218, 0.076, 0.092, 0.0, 0.000),
        (0.254, 0.048, 0.062, 0.0, -0.004),
    ], SKIN_YIGIT, n=10, p=1.0)
    # Qisqa zamonaviy soch
    add_loft(bosh, [
        (0.085, 0.042, 0.028, 0.0, -0.086),
        (0.145, 0.085, 0.062, 0.0, -0.044),
        (0.202, 0.088, 0.086, 0.0, -0.024),
        (0.242, 0.086, 0.104, 0.0, 0.002),
        (0.278, 0.060, 0.074, 0.0, 0.006),
    ], HAIR_DARK, n=10, p=0.92)
    add_face_features(bosh, SKIN_YIGIT, HAIR_DARK, LIP_YIGIT, y_eye=0.146, eye_x=0.031, nose_z=0.107,
                      nose_h=0.038, nose_w=0.014, brow_h=0.011, mouth_y=0.082, mouth_w=0.038, ears=True)
    parts['bosh'] = bosh

    yelka = Part('yigit_yelka')
    # Qisqa futbolka yengi + ochiq tirsakgacha qo'l
    add_ellipsoid(yelka, 0.0, 0.004, 0.0, 0.060, 0.055, 0.062, WHITE, nu=6, nv=3)
    add_loft(yelka, [(-0.145, 0.056, 0.058, 0.0, 0.0), (-0.040, 0.062, 0.064, 0.0, 0.0), (0.030, 0.054, 0.056, 0.0, 0.0)],
             WHITE, n=7, p=0.92, color_fn=lambda ri, si, y, a: GR(0.32) if ri == 0 else WHITE)
    add_loft(yelka, [(-0.280, 0.045, 0.046, 0.0, 0.0), (-0.135, 0.050, 0.052, 0.0, 0.0)], SKIN_YIGIT, n=7, p=0.92)
    add_ellipsoid(yelka, 0.0, -0.280, 0.0, 0.044, 0.045, 0.045, SKIN_YIGIT, nu=6, nv=3)
    parts['yelka'] = yelka

    bilak = Part('yigit_bilak')
    add_ellipsoid(bilak, 0.0, 0.002, 0.0, 0.043, 0.043, 0.043, SKIN_YIGIT, nu=6, nv=3)
    add_loft(bilak, [(-0.240, 0.032, 0.035, 0.0, 0.0), (-0.120, 0.040, 0.042, 0.0, 0.0), (0.015, 0.043, 0.044, 0.0, 0.0)], SKIN_YIGIT, n=7, p=0.92)
    add_symmetric_hand(bilak, -0.242, SKIN_YIGIT, scale=1.0)
    parts['bilak'] = bilak

    son = Part('yigit_son')
    add_ellipsoid(son, 0.0, 0.006, 0.0, 0.080, 0.054, 0.084, SHIM_YIGIT, nu=6, nv=3)
    add_loft(son, [(-0.430, 0.060, 0.066, 0.0, 0.0), (-0.250, 0.072, 0.078, 0.0, 0.0), (-0.070, 0.086, 0.092, 0.0, 0.0), (0.025, 0.080, 0.086, 0.0, 0.0)], SHIM_YIGIT, n=7, p=0.92)
    add_ellipsoid(son, 0.0, -0.430, 0.0, 0.058, 0.048, 0.062, SHIM_YIGIT, nu=6, nv=3)
    parts['son'] = son

    boldir = Part('yigit_boldir')
    add_ellipsoid(boldir, 0.0, 0.002, 0.0, 0.058, 0.048, 0.062, SHIM_YIGIT, nu=6, nv=3)
    add_loft(boldir, [(-0.405, 0.046, 0.052, 0.0, -0.005), (-0.200, 0.055, 0.063, 0.0, -0.007), (0.005, 0.058, 0.062, 0.0, 0.0)], SHIM_YIGIT, n=7, p=0.92)
    add_sneaker(boldir, SNKR_DARK, SNKR_WHT, w=0.050, l=0.128, cz=0.044)
    parts['boldir'] = boldir

    u = Part('yigit_uzoq')
    for s in (1, -1):
        add_box(u, s * 0.095, 0.040, 0.042, 0.096, 0.080, 0.23, SNKR_WHT)
        add_loft(u, [(0.075, 0.048, 0.054, s * 0.095, 0.0), (0.91, 0.076, 0.082, s * 0.095, 0.0)], SHIM_YIGIT, n=5, p=0.95)
    add_loft(u, [(0.89, 0.164, 0.118, 0.0, 0.0), (1.28, 0.200, 0.130, 0.0, 0.004), (1.46, 0.214, 0.124, 0.0, 0.0), (1.53, 0.080, 0.074, 0.0, 0.004)],
             WHITE, n=8, p=0.9, color_fn=lambda ri, si, y, a: GR(0.32) if ri == 1 else WHITE)
    for s in (1, -1):
        add_loft(u, [(1.28, 0.054, 0.056, s * 0.212, 0.0), (1.42, 0.060, 0.062, s * 0.205, 0.0)], WHITE, n=5, p=0.92)
        add_loft(u, [(0.79, 0.028, 0.036, s * 0.220, 0.005), (1.28, 0.045, 0.047, s * 0.212, 0.0)], SKIN_YIGIT, n=5, p=0.95)
    add_loft(u, [(1.53, 0.058, 0.064, 0.0, 0.010), (1.66, 0.088, 0.106, 0.0, 0.010), (1.79, 0.080, 0.094, 0.0, 0.002)], SKIN_YIGIT, n=7, p=1.0)
    add_loft(u, [(1.74, 0.088, 0.102, 0.0, -0.012), (1.84, 0.072, 0.088, 0.0, 0.002)], HAIR_DARK, n=7, p=0.92)
    parts['uzoq'] = u
    return parts


# =====================================================================
# 4. OTAXON (tasdiqlangan: qavima chopon, belbog', do'ppi, oq soqol)
# =====================================================================
def build_otaxon():
    parts = {}
    tana = Part('otaxon_tana')
    def coat_col(ri, si, y, ang):
        if y > 0.04 and math.sin(ang) > 0.68:
            return YAKTAK_IN if math.sin(ang) > 0.87 else GR(0.24)
        return chopon_color(ri, si, y, ang)
    add_loft(tana, [
        (-0.18, 0.215, 0.165, 0.0, 0.0),
        (-0.08, 0.192, 0.142, 0.0, 0.0),
        ( 0.02, 0.182, 0.132, 0.0, 0.0),
        ( 0.17, 0.188, 0.142, 0.0, 0.010),
        ( 0.34, 0.205, 0.136, 0.0, 0.006),
        ( 0.46, 0.214, 0.128, 0.0, 0.0),
        ( 0.53, 0.165, 0.104, 0.0, 0.0),
        ( 0.565, 0.080, 0.076, 0.0, 0.004),
    ], WHITE, n=10, p=0.88, color_fn=coat_col)
    add_loft(tana, [(-0.025, 0.190, 0.140, 0.0, 0.002), (0.068, 0.190, 0.140, 0.0, 0.002)], GR(0.24), n=10, p=0.88)
    add_ellipsoid(tana, 0.045, 0.018, 0.145, 0.036, 0.030, 0.024, GR(0.18), nu=5, nv=3)
    add_loft(tana, [(0.518, 0.100, 0.090, 0.0, 0.006), (0.566, 0.080, 0.076, 0.0, 0.006)], GR(0.26), n=8, p=0.92)
    add_loft(tana, [(0.535, 0.060, 0.060, 0.0, 0.008), (0.595, 0.056, 0.058, 0.0, 0.010), (0.630, 0.053, 0.054, 0.0, 0.010)], SKIN_OTAXON, n=8, p=1.0)
    parts['tana'] = tana

    bosh = Part('otaxon_bosh')
    add_ellipsoid(bosh, 0.0, -0.005, 0.004, 0.056, 0.044, 0.056, SKIN_OTAXON, nu=6, nv=3)
    add_loft(bosh, [
        (0.015, 0.052, 0.058, 0.0, 0.008),
        (0.050, 0.074, 0.088, 0.0, 0.018),
        (0.110, 0.082, 0.100, 0.0, 0.010),
        (0.170, 0.084, 0.102, 0.0, 0.004),
        (0.218, 0.076, 0.092, 0.0, 0.000),
        (0.252, 0.048, 0.062, 0.0, -0.004),
    ], SKIN_OTAXON, n=10, p=1.0)
    add_loft(bosh, [(0.090, 0.042, 0.032, 0.0, -0.082), (0.150, 0.084, 0.062, 0.0, -0.042), (0.205, 0.086, 0.082, 0.0, -0.024)], WHITE_BEARD_SH, n=8, p=1.0)
    add_face_features(bosh, SKIN_OTAXON, WHITE_BEARD, LIP_OTAXON, y_eye=0.148, eye_x=0.031, nose_z=0.109, nose_h=0.040, nose_w=0.015, brow_h=0.013, mouth_y=0.084, mouth_w=0.036, ears=True)
    for s in (1, -1):
        add_box(bosh, s * 0.023, 0.096, 0.109, 0.036, 0.014, 0.014, WHITE_BEARD, rz=-s * 0.18)
    add_loft(bosh, [(-0.025, 0.026, 0.022, 0.0, 0.082), (0.010, 0.052, 0.036, 0.0, 0.072), (0.055, 0.072, 0.046, 0.0, 0.058), (0.092, 0.078, 0.042, 0.0, 0.048)],
             WHITE_BEARD, n=8, p=0.92, color_fn=lambda ri, si, y, a: WHITE_BEARD_SH if ri == 0 else WHITE_BEARD)
    add_loft(bosh, [(0.198, 0.089, 0.105, 0.0, -0.002), (0.258, 0.085, 0.099, 0.0, -0.002), (0.278, 0.076, 0.089, 0.0, -0.002), (0.302, 0.032, 0.038, 0.0, -0.002)], DOPPI_BLK, n=10, p=0.72)
    add_loft(bosh, [(0.196, 0.091, 0.107, 0.0, -0.002), (0.210, 0.091, 0.107, 0.0, -0.002)], DOPPI_WHT, n=10, p=0.72, cap0=False, cap1=False)
    for k in range(4):
        ang = k * math.pi * 0.5
        nx, nz = math.sin(ang), math.cos(ang)
        add_ellipsoid(bosh, nx * 0.082, 0.238, nz * 0.096 - 0.002,
                      0.018 if abs(nx) < 0.5 else 0.008, 0.022, 0.008 if abs(nx) < 0.5 else 0.018, DOPPI_WHT, nu=5, nv=3)
    parts['bosh'] = bosh

    yelka = Part('otaxon_yelka')
    add_ellipsoid(yelka, 0.0, 0.004, 0.0, 0.062, 0.056, 0.064, WHITE, nu=6, nv=3)
    add_loft(yelka, [(-0.285, 0.052, 0.054, 0.0, 0.0), (-0.150, 0.058, 0.060, 0.0, 0.0), (-0.030, 0.064, 0.066, 0.0, 0.0), (0.030, 0.056, 0.058, 0.0, 0.0)], WHITE, n=7, p=0.9, color_fn=chopon_color)
    add_ellipsoid(yelka, 0.0, -0.280, 0.0, 0.047, 0.046, 0.048, CUFF_DARK, nu=6, nv=3)
    parts['yelka'] = yelka

    bilak = Part('otaxon_bilak')
    add_ellipsoid(bilak, 0.0, 0.002, 0.0, 0.046, 0.044, 0.046, CUFF_DARK, nu=6, nv=3)
    add_loft(bilak, [(-0.225, 0.043, 0.045, 0.0, 0.0), (-0.120, 0.047, 0.049, 0.0, 0.0), (0.018, 0.049, 0.051, 0.0, 0.0)], YAKTAK_IN, n=7, p=0.92)
    add_loft(bilak, [(-0.242, 0.040, 0.042, 0.0, 0.0), (-0.205, 0.046, 0.048, 0.0, 0.0)], CUFF_DARK, n=7, p=0.92)
    add_symmetric_hand(bilak, -0.242, SKIN_OTAXON, scale=1.0)
    parts['bilak'] = bilak

    son = Part('otaxon_son')
    add_ellipsoid(son, 0.0, 0.006, 0.0, 0.080, 0.054, 0.084, SHIM_OTAXON, nu=6, nv=3)
    add_loft(son, [(-0.430, 0.060, 0.066, 0.0, 0.0), (-0.250, 0.072, 0.078, 0.0, 0.0), (-0.070, 0.086, 0.092, 0.0, 0.0), (0.025, 0.080, 0.086, 0.0, 0.0)], SHIM_OTAXON, n=7, p=0.92)
    add_ellipsoid(son, 0.0, -0.430, 0.0, 0.058, 0.048, 0.062, SHIM_OTAXON, nu=6, nv=3)
    parts['son'] = son

    boldir = Part('otaxon_boldir')
    add_ellipsoid(boldir, 0.0, 0.002, 0.0, 0.058, 0.048, 0.062, SHIM_OTAXON, nu=6, nv=3)
    add_loft(boldir, [(-0.410, 0.048, 0.054, 0.0, -0.005), (-0.200, 0.056, 0.064, 0.0, -0.007), (0.005, 0.058, 0.062, 0.0, 0.0)], SHIM_OTAXON, n=7, p=0.92)
    add_loft(boldir, [(-0.485, 0.048, 0.126, 0.0, 0.044), (-0.454, 0.051, 0.129, 0.0, 0.044), (-0.414, 0.047, 0.075, 0.0, 0.0), (-0.388, 0.044, 0.052, 0.0, -0.005)], SHOE_OTAXON, n=7, p=0.88)
    parts['boldir'] = boldir

    u = Part('otaxon_uzoq')
    for s in (1, -1):
        add_box(u, s * 0.095, 0.040, 0.042, 0.096, 0.080, 0.23, SHOE_OTAXON)
        add_loft(u, [(0.075, 0.048, 0.054, s * 0.095, 0.0), (0.82, 0.074, 0.080, s * 0.095, 0.0)], SHIM_OTAXON, n=5, p=0.95)
    add_loft(u, [(0.79, 0.214, 0.164, 0.0, 0.0), (0.99, 0.184, 0.134, 0.0, 0.0), (1.42, 0.214, 0.132, 0.0, 0.004), (1.53, 0.080, 0.074, 0.0, 0.004)],
             WHITE, n=8, p=0.9, color_fn=lambda ri, si, y, a: GR(0.24) if ri == 1 else WHITE)
    for s in (1, -1):
        add_loft(u, [(1.13, 0.050, 0.052, s * 0.220, 0.0), (1.42, 0.060, 0.062, s * 0.210, 0.0)], WHITE, n=5, p=0.92)
        add_loft(u, [(0.79, 0.028, 0.036, s * 0.226, 0.006), (1.13, 0.044, 0.046, s * 0.220, 0.0)], YAKTAK_IN, n=5, p=0.95)
    add_loft(u, [(1.53, 0.058, 0.064, 0.0, 0.010), (1.66, 0.088, 0.106, 0.0, 0.010), (1.77, 0.082, 0.096, 0.0, 0.002)], SKIN_OTAXON, n=8, p=1.0)
    add_loft(u, [(1.53, 0.030, 0.026, 0.0, 0.086), (1.64, 0.076, 0.050, 0.0, 0.058)], WHITE_BEARD, n=5, p=0.92)
    add_loft(u, [(1.76, 0.092, 0.106, 0.0, -0.002), (1.85, 0.070, 0.082, 0.0, -0.002)], DOPPI_BLK, n=8, p=0.75,
             color_fn=lambda ri, si, y, a: DOPPI_WHT if ri == 0 and si % 2 == 0 else DOPPI_BLK)
    parts['uzoq'] = u
    return parts


# =====================================================================
# 5. ONAXON (uzun keng ko'ylak, nimcha, oq ro'mol, etak)
# =====================================================================
def build_onaxon():
    parts = {}
    tana = Part('onaxon_tana')
    def vest_col(ri, si, y, ang):
        # Old markazda oq ko'ylak ko'rinadi, yon-orqada to'q nimcha
        if y > 0.02 and math.sin(ang) > 0.72:
            return WHITE if math.sin(ang) > 0.88 else GR(0.18)
        if y > 0.02 and y < 0.50:
            return GR(0.28) if si % 2 == 0 else GR(0.24)
        return WHITE
    add_loft(tana, [
        (-0.05, 0.172, 0.130, 0.0, 0.0),
        ( 0.05, 0.182, 0.136, 0.0, 0.0),
        ( 0.20, 0.194, 0.148, 0.0, 0.010),
        ( 0.34, 0.196, 0.140, 0.0, 0.006),
        ( 0.46, 0.194, 0.120, 0.0, 0.0),
        ( 0.53, 0.135, 0.094, 0.0, 0.0),
        ( 0.56, 0.076, 0.072, 0.0, 0.004),
    ], WHITE, n=10, p=0.9, color_fn=vest_col)
    add_loft(tana, [(0.525, 0.058, 0.058, 0.0, 0.008), (0.59, 0.054, 0.056, 0.0, 0.010), (0.628, 0.051, 0.052, 0.0, 0.010)], SKIN_ONAXON, n=8, p=1.0)
    parts['tana'] = tana

    # Uzun keng etak (to'piqdan biroz yuqori, world y ≈ 0.34 m, local y = -0.63)
    etak = Part('onaxon_etak')
    pleat = lambda ri, a, i, y: 1.0 + (0.012 + 0.025 * max(0.0, (-y) / 0.63)) * math.cos(8.0 * a)
    skirt_secs = [
        ( 0.025, 0.180, 0.138, 0.0, 0.0),
        (-0.100, 0.238, 0.215, 0.0, 0.0),
        (-0.250, 0.282, 0.290, 0.0, 0.0),
        (-0.400, 0.314, 0.358, 0.0, 0.0),
        (-0.530, 0.334, 0.415, 0.0, 0.0),
        (-0.630, 0.346, 0.445, 0.0, 0.0),
    ]
    add_lined_skirt(etak, skirt_secs, 12, 0.74,
                    lambda ri, si, y, a: GR(0.30) if y < -0.56 else (GR(0.84) if (si % 3 == 0 and ri % 2 == 0) else WHITE),
                    ripple=pleat)
    parts['etak'] = etak

    bosh = Part('onaxon_bosh')
    add_ellipsoid(bosh, 0.0, -0.005, 0.004, 0.054, 0.044, 0.054, SKIN_ONAXON, nu=6, nv=3)
    add_loft(bosh, [
        (0.015, 0.050, 0.058, 0.0, 0.008),
        (0.048, 0.070, 0.086, 0.0, 0.018),
        (0.108, 0.078, 0.098, 0.0, 0.010),
        (0.168, 0.081, 0.100, 0.0, 0.004),
        (0.218, 0.074, 0.091, 0.0, 0.000),
        (0.252, 0.046, 0.060, 0.0, -0.004),
    ], SKIN_ONAXON, n=10, p=1.0)
    # Katta oq ro'mol (bosh va bo'yin-yelkani yopib turadi)
    add_loft(bosh, [
        (-0.025, 0.086, 0.090, 0.0, -0.016),
        ( 0.045, 0.099, 0.098, 0.0, -0.026),
        ( 0.125, 0.102, 0.102, 0.0, -0.022),
        ( 0.210, 0.100, 0.108, 0.0, -0.008),
        ( 0.258, 0.088, 0.096, 0.0, -0.004),
        ( 0.290, 0.044, 0.052, 0.0, -0.004),
    ], ROMOL_WHT, n=10, p=0.95, color_fn=lambda ri, si, y, a: ROMOL_WHT_SH if ri == 0 else ROMOL_WHT)
    add_ellipsoid(bosh, 0.0, 0.050, -0.108, 0.052, 0.048, 0.042, ROMOL_WHT_SH, nu=6, nv=3)
    add_face_features(bosh, SKIN_ONAXON, GREY_BROW, LIP_ONAXON, y_eye=0.146, eye_x=0.029, nose_z=0.106,
                      nose_h=0.036, nose_w=0.013, brow_h=0.009, mouth_y=0.080, mouth_w=0.034, ears=False)
    parts['bosh'] = bosh

    yelka = Part('onaxon_yelka')
    add_ellipsoid(yelka, 0.0, 0.004, 0.0, 0.056, 0.054, 0.058, WHITE, nu=6, nv=3)
    add_loft(yelka, [(-0.285, 0.046, 0.048, 0.0, 0.0), (-0.150, 0.052, 0.054, 0.0, 0.0), (-0.040, 0.058, 0.060, 0.0, 0.0), (0.025, 0.050, 0.054, 0.0, 0.0)],
             WHITE, n=7, p=0.92, color_fn=lambda ri, si, y, a: GR(0.30) if ri == 0 else WHITE)
    add_ellipsoid(yelka, 0.0, -0.280, 0.0, 0.044, 0.044, 0.045, YAKTAK_IN, nu=6, nv=3)
    parts['yelka'] = yelka

    bilak = Part('onaxon_bilak')
    add_ellipsoid(bilak, 0.0, 0.002, 0.0, 0.043, 0.042, 0.044, YAKTAK_IN, nu=6, nv=3)
    add_loft(bilak, [(-0.230, 0.038, 0.040, 0.0, 0.0), (-0.120, 0.043, 0.045, 0.0, 0.0), (0.015, 0.045, 0.047, 0.0, 0.0)], YAKTAK_IN, n=7, p=0.92)
    add_loft(bilak, [(-0.246, 0.036, 0.038, 0.0, 0.0), (-0.214, 0.040, 0.042, 0.0, 0.0)], CUFF_DARK, n=7, p=0.92)
    add_symmetric_hand(bilak, -0.245, SKIN_ONAXON, scale=0.95)
    parts['bilak'] = bilak

    son = Part('onaxon_son')
    add_ellipsoid(son, 0.0, 0.006, 0.0, 0.072, 0.052, 0.076, LOZIM_ONAXON, nu=6, nv=3)
    add_loft(son, [(-0.430, 0.052, 0.058, 0.0, 0.0), (-0.250, 0.064, 0.070, 0.0, 0.0), (-0.070, 0.076, 0.082, 0.0, 0.0), (0.020, 0.072, 0.076, 0.0, 0.0)], LOZIM_ONAXON, n=7, p=0.92)
    add_ellipsoid(son, 0.0, -0.430, 0.0, 0.051, 0.045, 0.055, LOZIM_ONAXON, nu=6, nv=3)
    parts['son'] = son

    boldir = Part('onaxon_boldir')
    add_ellipsoid(boldir, 0.0, 0.002, 0.0, 0.051, 0.045, 0.055, LOZIM_ONAXON, nu=6, nv=3)
    add_loft(boldir, [(-0.412, 0.042, 0.048, 0.0, -0.004), (-0.200, 0.050, 0.056, 0.0, -0.006), (0.005, 0.051, 0.055, 0.0, 0.0)], LOZIM_ONAXON, n=7, p=0.92)
    add_loft(boldir, [(-0.485, 0.045, 0.118, 0.0, 0.041), (-0.454, 0.047, 0.120, 0.0, 0.041), (-0.418, 0.043, 0.072, 0.0, 0.001), (-0.398, 0.040, 0.048, 0.0, -0.004)], SHOE_ONAXON, n=7, p=0.88)
    parts['boldir'] = boldir

    u = Part('onaxon_uzoq')
    for s in (1, -1):
        add_box(u, s * 0.095, 0.038, 0.040, 0.090, 0.076, 0.22, SHOE_ONAXON)
        add_loft(u, [(0.07, 0.044, 0.048, s * 0.095, 0.0), (0.28, 0.048, 0.052, s * 0.095, 0.0)], LOZIM_ONAXON, n=5, p=0.95)
    add_loft(u, [(0.34, 0.335, 0.400, 0.0, 0.0), (0.68, 0.280, 0.290, 0.0, 0.0), (1.00, 0.180, 0.138, 0.0, 0.0)],
             WHITE, n=8, p=0.85, color_fn=lambda ri, si, y, a: GR(0.30) if ri == 0 else WHITE)
    add_loft(u, [(0.97, 0.175, 0.132, 0.0, 0.0), (1.26, 0.196, 0.144, 0.0, 0.006), (1.46, 0.194, 0.120, 0.0, 0.0), (1.53, 0.078, 0.072, 0.0, 0.004)],
             GR(0.28), n=8, p=0.9, color_fn=lambda ri, si, y, a: WHITE if math.sin(a) > 0.85 else GR(0.28))
    for s in (1, -1):
        add_loft(u, [(1.13, 0.045, 0.047, s * 0.214, 0.0), (1.42, 0.054, 0.056, s * 0.205, 0.0)], WHITE, n=5, p=0.92)
        add_loft(u, [(0.79, 0.026, 0.034, s * 0.220, 0.005), (1.13, 0.040, 0.042, s * 0.214, 0.0)], YAKTAK_IN, n=5, p=0.95)
    add_loft(u, [(1.53, 0.060, 0.066, 0.0, 0.012), (1.66, 0.094, 0.108, 0.0, 0.012), (1.78, 0.086, 0.098, 0.0, 0.004)], SKIN_ONAXON, n=8, p=1.0)
    add_loft(u, [(1.53, 0.106, 0.104, 0.0, -0.020), (1.70, 0.114, 0.114, 0.0, -0.014), (1.84, 0.072, 0.078, 0.0, -0.006)], ROMOL_WHT, n=8, p=0.95,
             color_fn=lambda ri, si, y, a: ROMOL_WHT_SH if ri == 0 else ROMOL_WHT)
    parts['uzoq'] = u
    return parts


# =====================================================================
# 6. BOLA (maktab yoshidagi bola: bosh tanaga nisbatan kattaroq)
#    O'yin bola bo'yini o'zi kichraytiradi, shuning uchun bo'g'inlar o'zgarmaydi.
# =====================================================================
def build_bola():
    parts = {}
    tana = Part('bola_tana')
    def polo_col(ri, si, y, a):
        if y > 0.495:
            return GR(0.32)
        if y < -0.01:
            return GR(0.24)
        return WHITE
    add_loft(tana, [
        (-0.07, 0.148, 0.106, 0.0, 0.0),
        ( 0.02, 0.150, 0.108, 0.0, 0.0),
        ( 0.18, 0.156, 0.112, 0.0, 0.0),
        ( 0.34, 0.174, 0.116, 0.0, 0.004),
        ( 0.46, 0.186, 0.112, 0.0, 0.0),
        ( 0.53, 0.140, 0.090, 0.0, 0.0),
        ( 0.56, 0.074, 0.070, 0.0, 0.004),
    ], WHITE, n=10, p=0.9, color_fn=polo_col)
    # Maktab sumkasi (ryukzak) va yelka tasmalari (to'q kulrang)
    add_box(tana, 0.0, 0.255, -0.172, 0.265, 0.340, 0.135, GR(0.28))
    add_box(tana, 0.0, 0.180, -0.248, 0.195, 0.135, 0.032, GR(0.20))
    for s in (1, -1):
        add_box(tana, s * 0.115, 0.310, 0.108, 0.036, 0.310, 0.022, GR(0.22), rx=0.05)
        add_box(tana, s * 0.115, 0.468, 0.005, 0.036, 0.024, 0.220, GR(0.22))
    add_loft(tana, [(0.535, 0.060, 0.060, 0.0, 0.008), (0.595, 0.056, 0.058, 0.0, 0.010), (0.630, 0.054, 0.055, 0.0, 0.010)], SKIN_BOLA, n=8, p=1.0)
    parts['tana'] = tana

    # Kattaroq yumaloq bolalar boshi (~1.26x kattalar)
    bosh = Part('bola_bosh')
    add_ellipsoid(bosh, 0.0, -0.005, 0.004, 0.058, 0.046, 0.058, SKIN_BOLA, nu=6, nv=3)
    add_loft(bosh, [
        (0.015, 0.066, 0.072, 0.0, 0.010),
        (0.060, 0.096, 0.112, 0.0, 0.020),
        (0.135, 0.108, 0.126, 0.0, 0.012),
        (0.215, 0.110, 0.128, 0.0, 0.005),
        (0.278, 0.098, 0.114, 0.0, 0.000),
        (0.320, 0.060, 0.074, 0.0, -0.004),
    ], SKIN_BOLA, n=10, p=1.0)
    add_loft(bosh, [
        (0.120, 0.056, 0.036, 0.0, -0.108),
        (0.190, 0.112, 0.080, 0.0, -0.054),
        (0.262, 0.114, 0.108, 0.0, -0.026),
        (0.305, 0.108, 0.126, 0.0, 0.004),
        (0.344, 0.072, 0.088, 0.0, 0.008),
    ], HAIR_DARK, n=10, p=0.92)
    add_face_features(bosh, SKIN_BOLA, HAIR_DARK, LIP_BOLA, y_eye=0.175, eye_x=0.040, eye_z=0.123,
                      nose_z=0.132, nose_h=0.034, nose_w=0.014, brow_h=0.010, mouth_y=0.095,
                      mouth_w=0.044, ear_x=0.108, ear_y=0.160, eye_scale=1.22, ears=True)
    parts['bosh'] = bosh

    yelka = Part('bola_yelka')
    add_ellipsoid(yelka, 0.0, 0.004, 0.0, 0.054, 0.052, 0.056, WHITE, nu=6, nv=3)
    add_loft(yelka, [(-0.145, 0.050, 0.052, 0.0, 0.0), (-0.040, 0.056, 0.058, 0.0, 0.0), (0.028, 0.050, 0.052, 0.0, 0.0)],
             WHITE, n=7, p=0.92, color_fn=lambda ri, si, y, a: GR(0.32) if ri == 0 else WHITE)
    add_loft(yelka, [(-0.280, 0.040, 0.042, 0.0, 0.0), (-0.135, 0.044, 0.046, 0.0, 0.0)], SKIN_BOLA, n=7, p=0.92)
    add_ellipsoid(yelka, 0.0, -0.280, 0.0, 0.039, 0.041, 0.040, SKIN_BOLA, nu=6, nv=3)
    parts['yelka'] = yelka

    bilak = Part('bola_bilak')
    add_ellipsoid(bilak, 0.0, 0.002, 0.0, 0.038, 0.039, 0.038, SKIN_BOLA, nu=6, nv=3)
    add_loft(bilak, [(-0.240, 0.028, 0.031, 0.0, 0.0), (-0.120, 0.035, 0.037, 0.0, 0.0), (0.015, 0.038, 0.039, 0.0, 0.0)], SKIN_BOLA, n=7, p=0.92)
    add_symmetric_hand(bilak, -0.244, SKIN_BOLA, scale=0.92)
    parts['bilak'] = bilak

    # Shortik + teri tizza
    son = Part('bola_son')
    add_ellipsoid(son, 0.0, 0.006, 0.0, 0.076, 0.052, 0.080, SHORTS_BOLA, nu=6, nv=3)
    add_loft(son, [(-0.290, 0.068, 0.072, 0.0, 0.0), (-0.120, 0.076, 0.082, 0.0, 0.0), (0.022, 0.074, 0.080, 0.0, 0.0)], SHORTS_BOLA, n=7, p=0.92)
    add_loft(son, [(-0.430, 0.050, 0.055, 0.0, 0.0), (-0.280, 0.058, 0.062, 0.0, 0.0)], SKIN_BOLA, n=7, p=0.92)
    add_ellipsoid(son, 0.0, -0.430, 0.0, 0.050, 0.045, 0.054, SKIN_BOLA, nu=6, nv=3)
    parts['son'] = son

    # Oyoq + oq paypoq + krossovka
    boldir = Part('bola_boldir')
    add_ellipsoid(boldir, 0.0, 0.002, 0.0, 0.050, 0.045, 0.054, SKIN_BOLA, nu=6, nv=3)
    add_loft(boldir, [(-0.260, 0.044, 0.048, 0.0, -0.005), (-0.120, 0.048, 0.054, 0.0, -0.006), (0.005, 0.050, 0.054, 0.0, 0.0)], SKIN_BOLA, n=7, p=0.92)
    add_loft(boldir, [(-0.405, 0.044, 0.050, 0.0, -0.005), (-0.255, 0.046, 0.051, 0.0, -0.005)], SOCK_WHT, n=7, p=0.92)
    add_sneaker(boldir, SNKR_BLUE, SNKR_WHT, w=0.049, l=0.124, cz=0.042)
    parts['boldir'] = boldir

    u = Part('bola_uzoq')
    for s in (1, -1):
        add_box(u, s * 0.095, 0.040, 0.042, 0.094, 0.080, 0.22, SNKR_BLUE)
        add_loft(u, [(0.08, 0.045, 0.050, s * 0.095, 0.0), (0.26, 0.048, 0.052, s * 0.095, 0.0)], SOCK_WHT, n=5, p=0.95)
        add_loft(u, [(0.26, 0.046, 0.050, s * 0.095, 0.0), (0.64, 0.058, 0.062, s * 0.095, 0.0)], SKIN_BOLA, n=5, p=0.95)
        add_loft(u, [(0.64, 0.068, 0.072, s * 0.095, 0.0), (0.91, 0.076, 0.080, s * 0.095, 0.0)], SHORTS_BOLA, n=5, p=0.95)
    add_loft(u, [(0.89, 0.150, 0.108, 0.0, 0.0), (1.28, 0.174, 0.116, 0.0, 0.004), (1.46, 0.186, 0.112, 0.0, 0.0), (1.53, 0.076, 0.072, 0.0, 0.004)], WHITE, n=8, p=0.9)
    add_box(u, 0.0, 1.22, -0.170, 0.26, 0.34, 0.13, GR(0.28))
    for s in (1, -1):
        add_loft(u, [(1.28, 0.048, 0.050, s * 0.205, 0.0), (1.42, 0.054, 0.056, s * 0.198, 0.0)], WHITE, n=5, p=0.92)
        add_loft(u, [(0.79, 0.026, 0.032, s * 0.212, 0.005), (1.28, 0.040, 0.042, s * 0.205, 0.0)], SKIN_BOLA, n=5, p=0.95)
    add_loft(u, [(1.53, 0.068, 0.076, 0.0, 0.012), (1.72, 0.112, 0.128, 0.0, 0.012), (1.88, 0.092, 0.108, 0.0, 0.002)], SKIN_BOLA, n=8, p=1.0)
    add_loft(u, [(1.81, 0.114, 0.126, 0.0, -0.012), (1.92, 0.088, 0.102, 0.0, 0.004)], HAIR_DARK, n=8, p=0.92)
    parts['uzoq'] = u
    return parts


# =====================================================================
# Avtomatik tekshiruv: yurish (30°) da oyoq etakdan chiqmasin
# =====================================================================
def check_skirt_clearance(cname, parts, y_min):
    etak = parts['etak']
    ev = [(v.x, v.z, -v.y) for v in etak.V]
    def skirt_rz_at(y, x):
        cand = [abs(p[2]) for p in ev if abs(p[1] - y) < 0.07 and abs(p[0] - x) < 0.075]
        return max(cand) if cand else None

    def rot_x(px, py, pz, ang):
        ca, sa = math.cos(ang), math.sin(ang)
        return px, py * ca - pz * sa, py * sa + pz * ca

    cases = [(30.0, 0.0), (-30.0, 0.0)]
    for i in range(16):
        ph = i * 2.0 * math.pi / 16.0
        cases.append((math.degrees(math.sin(ph) * 0.5), math.degrees(max(0.0, math.cos(ph)) * 0.7)))

    worst_over = -999.0
    worst_info = None
    for side in (1, -1):
        for hip_deg, knee_deg in cases:
            rh, rk = math.radians(hip_deg), math.radians(knee_deg)
            hx, hy, hz = side * J_SON[0], J_SON[1] - J_ETAK[1], J_SON[2]
            for pname, off_y in (('son', 0.0), ('boldir', J_BOLDIR[1])):
                for bv in parts[pname].V:
                    gx, gy, gz = bv.x, bv.z, -bv.y
                    if pname == 'boldir':
                        gx, gy, gz = rot_x(gx, gy, gz, rk)
                        gy += off_y
                    gx, gy, gz = rot_x(gx, gy, gz, -rh)
                    gx += hx; gy += hy; gz += hz
                    if y_min <= gy <= -0.06:
                        lim = skirt_rz_at(gy, gx)
                        if lim is not None:
                            over = abs(gz) - lim
                            if over > worst_over:
                                worst_over = over
                                worst_info = (pname, round(hip_deg, 1), round(knee_deg, 1), round(gx, 3), round(gy, 3), round(gz, 3), round(lim, 3))
    print(f"ETAK CHECK ({cname} 30° & walk cycle): worst_over = {worst_over:+.4f} m {worst_info}")
    if worst_over > 0.005:
        raise RuntimeError(f"{cname}: oyoq etakdan chiqdi {worst_over:.4f} m {worst_info}")


# =====================================================================
# Yig'ilgan ko'rinish / preview render (--preview <papka>)
# =====================================================================
def _pose_mat_glb(pos, rx=0.0, ry=0.0, rz=0.0):
    B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    G = Matrix.Translation(pos) @ Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()
    return B @ G @ B.inverted()


def assemble_char(parts, col, offset_x=0.0, mode='stand'):
    root_m = _pose_mat_glb((offset_x, 0.0, 0.0))
    objs = []
    def put(part_key, mat):
        o = parts[part_key].to_object(col=col, name=f"prev_{part_key}_{mode}")
        o.matrix_world = mat
        objs.append(o)
        return mat

    if mode == 'stand':
        t_m = root_m @ _pose_mat_glb(J_TANA)
        put('tana', t_m)
        if 'etak' in parts:
            put('etak', root_m @ _pose_mat_glb(J_ETAK))
        put('bosh', t_m @ _pose_mat_glb(J_BOSH))
        for s in (1, -1):
            y_m = t_m @ _pose_mat_glb((s * J_YELKA[0], J_YELKA[1], J_YELKA[2]), rz=s * 0.06)
            put('yelka', y_m)
            put('bilak', y_m @ _pose_mat_glb(J_BILAK, rx=-0.10))
            s_m = root_m @ _pose_mat_glb((s * J_SON[0], J_SON[1], J_SON[2]))
            put('son', s_m)
            put('boldir', s_m @ _pose_mat_glb(J_BOLDIR))
    elif mode == 'walk':
        ang = math.radians(30.0)
        t_m = root_m @ _pose_mat_glb((0.0, J_TANA[1], 0.0), rx=0.04, ry=0.08)
        put('tana', t_m)
        if 'etak' in parts:
            put('etak', root_m @ _pose_mat_glb(J_ETAK))
        put('bosh', t_m @ _pose_mat_glb(J_BOSH, ry=-0.06))
        for i, s in enumerate((1, -1)):
            sign = 1.0 if i == 0 else -1.0
            y_m = t_m @ _pose_mat_glb((s * J_YELKA[0], J_YELKA[1], J_YELKA[2]), rx=sign * ang, rz=s * 0.07)
            put('yelka', y_m)
            put('bilak', y_m @ _pose_mat_glb(J_BILAK, rx=-math.radians(22.0)))
            s_m = root_m @ _pose_mat_glb((s * J_SON[0], J_SON[1], J_SON[2]), rx=-sign * ang)
            put('son', s_m)
            put('boldir', s_m @ _pose_mat_glb(J_BOLDIR, rx=(math.radians(26.0) if sign < 0 else math.radians(6.0))))
    elif mode == 'bend60':
        b60 = math.radians(60.0)
        t_m = root_m @ _pose_mat_glb(J_TANA)
        put('tana', t_m)
        if 'etak' in parts:
            put('etak', root_m @ _pose_mat_glb(J_ETAK))
        put('bosh', t_m @ _pose_mat_glb(J_BOSH, rx=b60))
        for i, s in enumerate((1, -1)):
            y_m = t_m @ _pose_mat_glb((s * J_YELKA[0], J_YELKA[1], J_YELKA[2]), rx=(-0.2 if i == 0 else 0.05), rz=s * 0.08)
            put('yelka', y_m)
            put('bilak', y_m @ _pose_mat_glb(J_BILAK, rx=(-b60 if i == 0 else -0.15)))
            s_m = root_m @ _pose_mat_glb((s * J_SON[0], J_SON[1], J_SON[2]), rx=(-0.45 if i == 0 else 0.0))
            put('son', s_m)
            put('boldir', s_m @ _pose_mat_glb(J_BOLDIR, rx=(b60 if i == 0 else 0.0)))
    return objs


def render_previews(all_chars, out_dir):
    import numpy as np
    os.makedirs(out_dir, exist_ok=True)
    for cname, parts in all_chars.items():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = bpy.context.scene
        sc.render.engine = 'CYCLES'
        sc.cycles.device = 'CPU'
        sc.cycles.samples = 16
        sc.cycles.use_denoising = True
        sc.view_settings.view_transform = 'Standard'
        W, H = 440, 520
        sc.render.resolution_x = W
        sc.render.resolution_y = H
        sc.world = bpy.data.worlds.new('w')
        sc.world.use_nodes = True
        sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.64, 0.70, 0.78, 1.0)

        mat = bpy.data.materials.new('vc')
        mat.use_nodes = True
        nt = mat.node_tree
        b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = 0.72
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Color'
        nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])

        for rot, energy in (((0.9, 0.2, 0.5), 1.65), ((1.1, -0.2, -2.4), 0.65)):
            sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
            sun.data.energy = energy
            sun.rotation_euler = rot
            sc.collection.objects.link(sun)

        gm = bpy.data.meshes.new('g')
        gm.from_pydata([(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [], [(0, 1, 2, 3)])
        gmat = bpy.data.materials.new('gm')
        gmat.use_nodes = True
        gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.86, 0.88, 0.90, 1.0)
        gmat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
        gm.materials.append(gmat)
        sc.collection.objects.link(bpy.data.objects.new('g', gm))

        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
        cam.data.lens = 50
        sc.collection.objects.link(cam)
        sc.camera = cam

        def aim(pos_glb, tgt_glb):
            p, t = PT(*pos_glb), PT(*tgt_glb)
            cam.location = p
            cam.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()

        def clear_col(col):
            for o in list(col.objects):
                d = o.data
                bpy.data.objects.remove(o)
                bpy.data.meshes.remove(d)

        def assign_vc(objs):
            for o in objs:
                o.data.materials.clear()
                o.data.materials.append(mat)

        col = bpy.data.collections.new('prev')
        sc.collection.children.link(col)
        shots = []
        def snap(tag, pos_glb, tgt_glb):
            aim(pos_glb, tgt_glb)
            fp = os.path.join(out_dir, f'_{cname}_{tag}.png')
            sc.render.filepath = fp
            bpy.ops.render.render(write_still=True)
            shots.append(fp)

        assign_vc(assemble_char(parts, col, 0.0, 'stand'))
        snap('1', (0.0, 1.0, 3.7), (0.0, 0.96, 0.0))
        snap('2', (3.7, 1.0, 0.0), (0.0, 0.96, 0.0))
        snap('3', (0.0, 1.0, -3.7), (0.0, 0.96, 0.0))
        face_y = 1.74 if cname == 'bola' else 1.72
        snap('4', (0.35, face_y, 1.15), (0.0, face_y - 0.04, 0.02))
        clear_col(col)

        assign_vc(assemble_char(parts, col, 0.0, 'walk'))
        snap('5', (1.8, 1.05, 3.3), (0.0, 0.96, 0.0))
        snap('6', (3.7, 1.0, 0.0), (0.0, 0.96, 0.0))
        snap('7', (-1.8, 1.05, -3.3), (0.0, 0.96, 0.0))
        clear_col(col)

        objs8 = assemble_char(parts, col, -0.45, 'bend60')
        uo = parts['uzoq'].to_object(col=col, name='prev_uzoq')
        uo.matrix_world = _pose_mat_glb((0.48, 0.0, 0.0))
        objs8.append(uo)
        assign_vc(objs8)
        snap('8', (1.2, 1.05, 3.7), (0.0, 0.96, 0.0))
        clear_col(col)

        grid = np.ones((H * 2, W * 4, 4), np.float32)
        for i, fp in enumerate(shots):
            im = bpy.data.images.load(fp)
            a = np.empty(W * H * 4, np.float32)
            im.pixels.foreach_get(a)
            r, c_ = divmod(i, 4)
            y0, x0 = H * (1 - r), W * c_
            grid[y0:y0 + H, x0:x0 + W] = a.reshape(H, W, 4)
            bpy.data.images.remove(im)
            os.remove(fp)
        out_im = bpy.data.images.new(cname, W * 4, H * 2)
        out_im.pixels.foreach_set(grid.ravel())
        out_path = os.path.join(out_dir, f'{cname}.png')
        out_im.filepath_raw = out_path
        out_im.file_format = 'PNG'
        out_im.save()
        bpy.data.images.remove(out_im)
        print('PREVIEW', out_path)


def main():
    chars = {
        'ayol': build_ayol(),
        'qiz': build_qiz(),
        'yigit': build_yigit(),
        'otaxon': build_otaxon(),
        'onaxon': build_onaxon(),
        'bola': build_bola(),
    }
    check_skirt_clearance('ayol', chars['ayol'], -0.55)
    check_skirt_clearance('onaxon', chars['onaxon'], -0.62)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    for cname, parts in chars.items():
        paired = ('yelka', 'bilak', 'son', 'boldir')
        total = sum(p.tri_count() * (2 if k in paired else 1) for k, p in parts.items() if k != 'uzoq')
        uzoq_t = parts['uzoq'].tri_count()
        print(f"CHAR {cname:6s}: assembled={total:4d} tris (<=2500), uzoq={uzoq_t:3d} tris (<=350)")
        if total > 2500:
            raise RuntimeError(f"{cname} juda og'ir: {total} > 2500")
        if uzoq_t > 350:
            raise RuntimeError(f"{cname}_uzoq juda og'ir: {uzoq_t} > 350")
        for k, p in parts.items():
            o = p.to_object()
            o.location = (0.0, 0.0, 0.0)
            o.rotation_euler = (0.0, 0.0, 0.0)
            o.scale = (1.0, 1.0, 1.0)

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
    print(f"ODAMLAR {kb:.1f} KB -> {OUT}")
    if kb >= 500.0:
        raise RuntimeError(f"odamlar.glb juda katta: {kb:.1f} KB >= 500 KB")

    if PREV:
        render_previews(chars, PREV)


if __name__ == '__main__':
    main()
