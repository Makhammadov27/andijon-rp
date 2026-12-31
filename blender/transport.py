# Andijon RP - Transport modellari (transport.glb)
#   salon [N], salon_eshik
#   lokomotiv [N][U], vagon [N][U], vagon_yuk [B][U]
#   shlagbaum [N], shlagbaum_tayoq
# Ishga tushirish:
#   blender -b --factory-startup -P blender/transport.py -- [--preview export]
import bpy, bmesh, math, os, sys
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models', 'transport.glb')
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREV = ARG[ARG.index('--preview') + 1] if '--preview' in ARG else None

# sRGB hex -> linear RGB
C = lambda h: tuple((((h >> s) & 255) / 255.0) ** 2.2 for s in (16, 8, 0))
# GLB (x, y tepaga, z oldinga) -> Blender (x, -z, y)
PT = lambda x, y, z: Vector((x, -z, y))
BL2G = lambda v: (v.x, v.z, -v.y)

# [B] Bo'yaladigan ranglar (aniq R=G=B, 0.60..1.0)
PAINT = (0.85, 0.85, 0.85)
PAINT_LT = (0.95, 0.95, 0.95)
PAINT_DK = (0.72, 0.72, 0.72)

# Palitra
BUS_WHITE = C(0xf2f2ef)
BUS_BLACK = C(0x15171a)
BUS_INNER = C(0xd9d6cf)
BUS_PILLAR = C(0x30343a)
BUS_CEIL = C(0xe8e6e0)
BUS_FLOOR = C(0x3a3d42)
BUS_SEAT = C(0x1f2f5c)
BUS_SEAT_BACK = C(0x4b5873)
BUS_YELLOW = C(0xf2c230)
BUS_DASH = C(0x23262c)
BUS_LIGHT = (1.0, 0.96, 0.86)
BUS_SIGN = (1.0, 0.78, 0.14)
BUS_SCREEN = (0.18, 0.78, 0.42)
BUS_GAUGE_R = (0.90, 0.22, 0.20)
BUS_GAUGE_G = (0.20, 0.78, 0.35)
BUS_GAUGE_B = (0.25, 0.55, 0.92)

TR_WHITE = C(0xf0f2f4)
TR_BLUE = C(0x1957a8)
TR_GREEN = C(0x1e8f52)
TR_DARK = C(0x22262b)
TR_STEEL = C(0x525860)
TR_GLASS = C(0x0b1118)
TR_ROOF = C(0xcbd1d6)
TR_HEAD_NUR = (1.0, 0.95, 0.78)
TR_WIN_NUR = (1.0, 0.75, 0.35)
TR_DARK_B = (0.05, 0.05, 0.05)
TR_DARK_B2 = (0.08, 0.08, 0.08)

SH_CONC = C(0xa8a59e)
SH_POST = C(0xc8ccd0)
SH_BOX = C(0xd8dce0)
SH_BLK = C(0x181b20)
SH_RED = C(0xd0202a)
SH_WHT = C(0xf2f2ef)
SH_RED_NUR = (1.0, 0.10, 0.08)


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
    """Ochiq/bir tomonlama yuza. Normal Newell bilan tekshirilib n_hint tomonga qaratiladi."""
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
            raise AssertionError(f'{part.name}: non-manifold closed primitive ({len(bad)} open/bad edges)')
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


def add_extruded_poly_y(part, pts_xz, y0, y1, col_top, col_side=None, col_bot=None):
    """Y bo'yicha yopiq ko'pburchak prizma (pts_xz convex yoki oddiy tartibda)."""
    n = len(pts_xz)
    # Triangulate top/bottom by ear-clipping? Use simple Blender bmesh ngon -> always valid closed manifold
    verts = [PT(x, y0, z) for x, z in pts_xz] + [PT(x, y1, z) for x, z in pts_xz]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    cols = [col_bot or col_top, col_top]
    sc = col_side or col_top
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        cols.append(sc)
    _finalize_bm(part, verts, faces, cols, closed=True)


def add_rod(part, a, b, r0, r1, col, n=8):
    """Ikki nuqta orasida yopiq silindr/konus."""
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


def add_cyl_x(part, cx, cy, cz, r, w, col, n=12):
    """X o'qi bo'yicha yopiq silindr (pastki uchi aniq cy - r da, relsga tekis tegadi)."""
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


def add_cyl_y(part, cx, y0, y1, cz, r0, r1, col, n=10):
    add_rod(part, (cx, y0, cz), (cx, y1, cz), r0, r1, col, n=n)


def add_cyl_z(part, cx, cy, z0, z1, r, col, n=10):
    add_rod(part, (cx, cy, z0), (cx, cy, z1), r, r, col, n=n)


def add_torus(part, center, normal, R, r, col, nu=10, nv=4):
    """Yopiq halqa (rul va osma halqa uchun)."""
    C0 = Vector(center)
    u = Vector(normal).normalized()
    ref = Vector((0, 1, 0)) if abs(u.y) < 0.9 else Vector((1, 0, 0))
    t1 = u.cross(ref).normalized()
    t2 = u.cross(t1).normalized()
    verts = []
    for i in range(nu):
        a = 2.0 * math.pi * i / nu
        rad = t1 * math.cos(a) + t2 * math.sin(a)
        ring_c = C0 + rad * R
        for j in range(nv):
            b = 2.0 * math.pi * j / nv
            verts.append(PT(*(ring_c + rad * (math.cos(b) * r) + u * (math.sin(b) * r))))
    faces = []
    for i in range(nu):
        inext = (i + 1) % nu
        for j in range(nv):
            jnext = (j + 1) % nv
            faces.append((i * nv + j, inext * nv + j, inext * nv + jnext, i * nv + jnext))
    _finalize_bm(part, verts, faces, col, closed=True)


# =====================================================================
# 1. VALIDATION HELPERS (z-fighting, [B], normals, bbox)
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
    # Check neighboring rounded normal keys too via simple sorting by d inside each bucket
    bad = []
    for key, flist in buckets.items():
        flist.sort(key=lambda x: x[4])
        for i in range(len(flist)):
            na, fa, pa, norm_a, da = flist[i]
            # Fast bounding sphere/box in GLB
            for j in range(i + 1, len(flist)):
                nb, fb, pb, norm_b, db = flist[j]
                if db - da >= 0.0049:
                    break
                if norm_a.dot(norm_b) < 0.9995:
                    continue
                if na == nb and fa == fb:
                    continue
                # Quick 3D AABB reject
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


def check_bbox(part, target_sz, tol=0.02, label=None):
    mn, mx = part.bounds_glb()
    sz = (mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2])
    for ax, s, t in zip('xyz', sz, target_sz):
        if t is None:
            continue
        limit = max(tol, t * 0.02)
        if abs(s - t) > limit:
            raise AssertionError(f'BBOX {label or part.name} {ax}: got {s:.3f}, expected {t:.3f} (tol {limit:.3f})')


def check_salon_normals(salon):
    errs = []
    for name, fi, pts, n, d in _face_info_glb(salon):
        cy = sum(v[1] for v in pts) / len(pts)
        cx = sum(v[0] for v in pts) / len(pts)
        cz = sum(v[2] for v in pts) / len(pts)
        if abs(n.y) > 0.99:
            if abs(cy - 0.36) < 0.002 and cz > -1.45 and abs(cx) < 1.16 and n.y < 0:
                errs.append(f'floor at y={cy:.3f} ({cx:.2f},{cz:.2f}) n.y={n.y:.2f} (want +1)')
            if abs(cy - 0.54) < 0.002 and -1.76 <= cz <= -1.45 and abs(cx) < 0.25 and n.y < 0:
                errs.append(f'step at y={cy:.3f} ({cx:.2f},{cz:.2f}) n.y={n.y:.2f} (want +1)')
            if abs(cy - 0.72) < 0.002 and cz < -1.45 and abs(cx) < 1.16 and n.y < 0:
                errs.append(f'podium at y={cy:.3f} ({cx:.2f},{cz:.2f}) n.y={n.y:.2f} (want +1)')
            if abs(cy - 1.00) < 0.002 and abs(cx) > 0.70 and 2.37 <= abs(cz) <= 3.47 and n.y < 0:
                errs.append(f'wheelbox at y={cy:.3f} ({cx:.2f},{cz:.2f}) n.y={n.y:.2f} (want +1)')
            if abs(cy - 2.80) < 0.002 and abs(cx) < 1.24 and n.y < 0:
                errs.append(f'roof at y={cy:.3f} ({cx:.2f},{cz:.2f}) n.y={n.y:.2f} (want +1)')
            if abs(cy - 2.60) < 0.002 and abs(cx) < 1.16 and n.y > 0:
                errs.append(f'ceiling at y={cy:.3f} n.y={n.y:.2f} (want -1)')
        if abs(n.x) > 0.99:
            if abs(cx - 1.17) < 0.002 and n.x > 0:
                errs.append(f'inner left wall x={cx:.3f} n.x={n.x:.2f} (want -1)')
            if abs(cx + 1.17) < 0.002 and n.x < 0:
                errs.append(f'inner right wall x={cx:.3f} n.x={n.x:.2f} (want +1)')
            if abs(cx - 1.25) < 0.002 and n.x < 0:
                errs.append(f'outer left wall x={cx:.3f} n.x={n.x:.2f} (want +1)')
            if abs(cx + 1.25) < 0.002 and n.x > 0:
                errs.append(f'outer right wall x={cx:.3f} n.x={n.x:.2f} (want -1)')
        if abs(n.z) > 0.99:
            if abs(cz - 5.65) < 0.002 and n.z > 0:
                errs.append(f'inner front wall z={cz:.3f} n.z={n.z:.2f} (want -1)')
            if abs(cz - 5.75) < 0.002 and n.z < 0:
                errs.append(f'outer front wall z={cz:.3f} n.z={n.z:.2f} (want +1)')
            if abs(cz + 5.75) < 0.002 and n.z < 0:
                errs.append(f'inner back wall z={cz:.3f} n.z={n.z:.2f} (want +1)')
            if abs(cz + 5.85) < 0.002 and n.z > 0:
                errs.append(f'outer back wall z={cz:.3f} n.z={n.z:.2f} (want -1)')
    if errs:
        raise AssertionError('SALON NORMALS FAIL:\n  ' + '\n  '.join(errs[:15]))


# =====================================================================
# 2. AVTOBUS SALONI (salon [N] + salon_eshik)
# =====================================================================
def _grid_wall(part, u_range, y_range, holes, make_pt, n_hint, color_fn, merge_v=True):
    """To'r bo'ylab devor kataklarini chizish (teshiklarni ochiq qoldiradi)."""
    u0, u1 = u_range
    y0, y1 = y_range
    us = sorted({round(v, 4) for v in ([u0, u1] + [h[0] for h in holes] + [h[1] for h in holes]) if u0 - 1e-5 <= v <= u1 + 1e-5})
    ys = sorted({round(v, 4) for v in ([y0, y1] + [h[2] for h in holes] + [h[3] for h in holes]) if y0 - 1e-5 <= v <= y1 + 1e-5})
    if 1.20 > y0 and 1.20 < y1:
        ys = sorted(set(ys) | {1.20})
    if 2.50 > y0 and 2.50 < y1:
        ys = sorted(set(ys) | {2.50})

    def in_hole(uc, yc):
        for hu0, hu1, hy0, hy1 in holes:
            if hu0 < uc < hu1 and hy0 < yc < hy1:
                return True
        return False

    for i in range(len(us) - 1):
        ua, ub = us[i], us[i + 1]
        if ub - ua < 1e-4:
            continue
        uc = 0.5 * (ua + ub)
        j = 0
        while j < len(ys) - 1:
            ya, yb = ys[j], ys[j + 1]
            if yb - ya < 1e-4:
                j += 1
                continue
            yc = 0.5 * (ya + yb)
            if in_hole(uc, yc):
                j += 1
                continue
            c = color_fn(uc, yc)
            if merge_v:
                k = j + 1
                while k < len(ys) - 1:
                    yk0, yk1 = ys[k], ys[k + 1]
                    ykc = 0.5 * (yk0 + yk1)
                    if in_hole(uc, ykc) or color_fn(uc, ykc) != c:
                        break
                    yb = yk1
                    k += 1
                j = k
            else:
                j += 1
            pts = [make_pt(ua, ya), make_pt(ub, ya), make_pt(ub, yb), make_pt(ua, yb)]
            add_face(part, pts, c, n_hint)


def _hole_jambs_side(part, x_in, x_out, holes, col):
    """Yon devordagi teshik romlari (normal teshik ichiga qaraydi)."""
    xa, xb = min(x_in, x_out), max(x_in, x_out)
    for z0, z1, y0, y1 in holes:
        add_face(part, [(xa, y0, z0), (xb, y0, z0), (xb, y0, z1), (xa, y0, z1)], col, (0, 1, 0))
        add_face(part, [(xa, y1, z0), (xb, y1, z0), (xb, y1, z1), (xa, y1, z1)], col, (0, -1, 0))
        add_face(part, [(xa, y0, z0), (xb, y0, z0), (xb, y1, z0), (xa, y1, z0)], col, (0, 0, 1))
        add_face(part, [(xa, y0, z1), (xb, y0, z1), (xb, y1, z1), (xa, y1, z1)], col, (0, 0, -1))


def _hole_jambs_end(part, z_in, z_out, holes, col):
    """Old/orqa devordagi teshik romlari (normal teshik ichiga qaraydi)."""
    za, zb = min(z_in, z_out), max(z_in, z_out)
    for x0, x1, y0, y1 in holes:
        add_face(part, [(x0, y0, za), (x1, y0, za), (x1, y0, zb), (x0, y0, zb)], col, (0, 1, 0))
        add_face(part, [(x0, y1, za), (x1, y1, za), (x1, y1, zb), (x0, y1, zb)], col, (0, -1, 0))
        add_face(part, [(x0, y0, za), (x0, y0, zb), (x0, y1, zb), (x0, y1, za)], col, (1, 0, 0))
        add_face(part, [(x1, y0, za), (x1, y0, zb), (x1, y1, zb), (x1, y1, za)], col, (-1, 0, 0))


def _add_seat(part, cx, floor_y, cz, back_h=1.05, seat_h=0.45):
    """Oldinga (+Z) qaragan avtobus o'rindig'i. cz = o'tirg'ich markazi."""
    c_top = floor_y + seat_h
    c_bot = c_top - 0.09
    add_box(part, cx, 0.5 * (c_top + c_bot), cz, 0.42, 0.09, 0.42, BUS_SEAT)
    # Suyanchiq (-Z chetida, poldan back_h gacha)
    b_bot = c_top + 0.005
    b_top = floor_y + back_h
    add_box(part, cx, 0.5 * (b_bot + b_top), cz - 0.18, 0.41, b_top - b_bot, 0.06,
            BUS_SEAT, back_col=BUS_SEAT_BACK)
    # Boshcha yuqori qismida kichik sariq tutqich (ixtiyoriy, faqat yo'lak tomondagi)


def build_salon():
    p = Part('salon')
    nur = Part('salon_nur')

    # Teshiklar (z0, z1, y0, y1) — o'ng (-X, eshiklar), chap (+X, haydovchi)
    right_holes = [
        (1.77, 3.69, 1.27, 2.44),
        (0.24, 1.65, 1.27, 2.44),
        (-2.04, -1.44, 1.27, 2.44),
        (-3.61, -2.21, 1.27, 2.44),
        (-5.06, -3.80, 1.27, 2.44),
        (3.76, 5.20, 0.36, 2.36),    # old eshik
        (-1.30, 0.08, 0.36, 2.36),   # o'rta eshik
    ]
    left_holes = [
        (3.83, 5.16, 1.27, 2.44),
        (1.77, 3.67, 1.27, 2.44),
        (0.23, 1.63, 1.27, 2.44),
        (-1.24, 0.06, 1.27, 2.44),
        (-2.05, -1.45, 1.27, 2.44),
        (-3.62, -2.21, 1.27, 2.44),
        (-4.49, -3.80, 1.27, 2.44),
    ]
    front_holes = [(-1.05, 1.05, 1.15, 2.45)]
    back_holes = [(-0.85, 0.85, 1.45, 2.35)]

    outer_col = lambda u, y: BUS_BLACK if (1.20 <= y <= 2.50) else BUS_WHITE
    inner_side_col = lambda u, y: BUS_PILLAR if (1.27 <= y <= 2.44) else BUS_INNER
    inner_front_col = lambda u, y: BUS_PILLAR if (1.15 <= y <= 2.45) else BUS_INNER
    inner_back_col = lambda u, y: BUS_PILLAR if (1.45 <= y <= 2.35) else BUS_INNER

    # Tashqi qobiq (x=±1.25, z=-5.85..5.75, y=0.25..2.80)
    _grid_wall(p, (-5.85, 5.75), (0.25, 2.80), right_holes, lambda z, y: (-1.25, y, z), (-1, 0, 0), outer_col)
    _grid_wall(p, (-5.85, 5.75), (0.25, 2.80), left_holes,  lambda z, y: ( 1.25, y, z), ( 1, 0, 0), outer_col)
    _grid_wall(p, (-1.25, 1.25), (0.25, 2.80), front_holes, lambda x, y: (x, y,  5.75), (0, 0,  1), outer_col)
    _grid_wall(p, (-1.25, 1.25), (0.25, 2.80), back_holes,  lambda x, y: (x, y, -5.85), (0, 0, -1), outer_col)
    # Tom va tag
    add_face(p, [(-1.25, 2.80, -5.85), (1.25, 2.80, -5.85), (1.25, 2.80, 5.75), (-1.25, 2.80, 5.75)], BUS_WHITE, (0, 1, 0))
    add_face(p, [(-1.25, 0.25, -5.85), (1.25, 0.25, -5.85), (1.25, 0.25, 5.75), (-1.25, 0.25, 5.75)], BUS_BLACK, (0, -1, 0))

    # Ichki qobiq (x=±1.17, z=-5.75..5.65, y=0.25..2.60)
    _grid_wall(p, (-5.75, 5.65), (0.25, 2.60), right_holes, lambda z, y: (-1.17, y, z), ( 1, 0, 0), inner_side_col)
    _grid_wall(p, (-5.75, 5.65), (0.25, 2.60), left_holes,  lambda z, y: ( 1.17, y, z), (-1, 0, 0), inner_side_col)
    _grid_wall(p, (-1.17, 1.17), (0.25, 2.60), front_holes, lambda x, y: (x, y,  5.65), (0, 0, -1), inner_front_col)
    _grid_wall(p, (-1.17, 1.17), (0.25, 2.60), back_holes,  lambda x, y: (x, y, -5.75), (0, 0,  1), inner_back_col)
    # Shift
    add_face(p, [(-1.17, 2.60, -5.75), (1.17, 2.60, -5.75), (1.17, 2.60, 5.65), (-1.17, 2.60, 5.65)], BUS_CEIL, (0, -1, 0))

    # Teshik romlari (qora jambs)
    _hole_jambs_side(p, -1.17, -1.25, right_holes, BUS_BLACK)
    _hole_jambs_side(p,  1.17,  1.25, left_holes,  BUS_BLACK)
    _hole_jambs_end(p,  5.65,  5.75, front_holes, BUS_BLACK)
    _hole_jambs_end(p, -5.75, -5.85, back_holes,  BUS_BLACK)

    # Pol (oldingi y=0.36)
    add_face(p, [(-1.17, 0.36, -1.45), (1.17, 0.36, -1.45), (1.17, 0.36, 5.65), (-1.17, 0.36, 5.65)], BUS_FLOOR, (0, 1, 0))

    # Orqa ko'tarilgan podium (U-shakl bitta yopiq prizma, y=0.30..0.72, devordan 5mm ichkarida)
    podium_xz = [
        (-1.165, -5.745),
        ( 1.165, -5.745),
        ( 1.165, -1.450),
        ( 0.250, -1.450),
        ( 0.250, -1.750),
        (-0.250, -1.750),
        (-0.250, -1.450),
        (-1.165, -1.450),
    ]
    add_extruded_poly_y(p, podium_xz, 0.30, 0.72, BUS_FLOOR, col_side=BUS_INNER, col_bot=BUS_BLACK)
    # O'rtadagi zina (2 x 0.18: 0.36 -> 0.54 -> 0.72)
    add_box_bounds(p, -0.245, 0.245, 0.30, 0.54, -1.76, -1.45, BUS_FLOOR, side_col=BUS_INNER)

    # Sariq zina va eshik chetlari (kamida 5 mm ko'tarilgan)
    add_box_bounds(p, -0.24, 0.24, 0.535, 0.548, -1.50, -1.455, BUS_YELLOW)
    add_box_bounds(p, -0.24, 0.24, 0.715, 0.728, -1.80, -1.755, BUS_YELLOW)
    add_box_bounds(p, -1.160, -1.100, 0.355, 0.368, 3.77, 5.19, BUS_YELLOW)
    add_box_bounds(p, -1.160, -1.100, 0.355, 0.368, -1.29, 0.07, BUS_YELLOW)

    # G'ildirak qutilari (z=±2.92, x=±(0.70..1.165), usti y=1.00)
    for sx in (-1.0, 1.0):
        x0, x1 = (sx * 0.70, sx * 1.165) if sx > 0 else (sx * 1.165, sx * 0.70)
        add_box_bounds(p, x0, x1, 0.30, 1.00, 2.37, 3.47, BUS_INNER, top_col=BUS_FLOOR)
        add_box_bounds(p, x0, x1, 0.65, 1.00, -3.47, -2.37, BUS_INNER, top_col=BUS_FLOOR)

    # Yo'lovchi o'rindiqlari (29 ta)
    def add_pair(side, cz, floor_y, on_wheel=False):
        xs = (side * 0.50, side * 0.94)
        for cx in xs:
            _add_seat(p, cx, floor_y, cz)
        # Bitta taglik tirgak juftlik uchun
        c_bot = floor_y + 0.36
        add_box_bounds(p, min(xs) - 0.05, max(xs) + 0.05, c_bot - 0.04, c_bot + 0.01, cz - 0.04, cz + 0.04, BUS_PILLAR)
        if on_wheel:
            add_box(p, side * 0.50, 0.5 * (floor_y - 0.03 + c_bot), cz, 0.06, (c_bot - (floor_y - 0.03)), 0.06, BUS_PILLAR)
            add_box(p, side * 0.94, 0.5 * (0.95 + c_bot), cz, 0.06, c_bot - 0.95, 0.06, BUS_PILLAR)
        else:
            add_box(p, side * 0.72, 0.5 * (floor_y - 0.03 + c_bot), cz, 0.07, (c_bot - (floor_y - 0.03)), 0.07, BUS_PILLAR)
        # Yo'lak tomon suyanchiq tepasida kichik sariq tutqich
        gx = side * 0.42
        gy = floor_y + 1.065
        add_box(p, gx, gy, cz - 0.18, 0.22, 0.03, 0.03, BUS_YELLOW)

    for z in (1.35, 0.60):
        add_pair(-1.0, z, 0.36)
        add_pair( 1.0, z, 0.36)
    for z in (-2.00, -2.80, -3.60, -4.40):
        ow = abs(z + 2.92) < 0.55
        add_pair(-1.0, z, 0.72, on_wheel=ow)
        add_pair( 1.0, z, 0.72, on_wheel=ow)
    # Eng orqada 5 ta o'rindiq
    for cx in (-0.92, -0.46, 0.0, 0.46, 0.92):
        _add_seat(p, cx, 0.72, -5.30)
    add_box_bounds(p, -0.96, 0.96, 0.72 - 0.02, 0.72 + 0.37, -5.34, -5.26, BUS_PILLAR)

    # Chap tomondagi tik turish joyi devor tutqichi (z=-1.24..0.10)
    add_rod(p, (1.10, 1.00, -1.15), (1.10, 1.00, 0.00), 0.018, 0.018, BUS_YELLOW, n=6)
    add_rod(p, (1.10, 1.00, -1.00), (1.18, 1.00, -1.00), 0.015, 0.015, BUS_YELLOW, n=6)
    add_rod(p, (1.10, 1.00, -0.15), (1.18, 1.00, -0.15), 0.015, 0.015, BUS_YELLOW, n=6)

    # Haydovchi joyi (x=0.62, z=4.45, o'rindiq usti y=0.90)
    add_box(p, 0.62, 0.85, 4.45, 0.48, 0.10, 0.46, BUS_SEAT)
    add_box(p, 0.62, 1.18, 4.24, 0.46, 0.56, 0.07, BUS_SEAT, back_col=BUS_SEAT_BACK)
    add_box_bounds(p, 0.55, 0.69, 0.34, 0.82, 4.38, 4.52, BUS_PILLAR)
    # Rul va ustun
    add_rod(p, (0.62, 0.95, 5.26), (0.62, 1.20, 4.95), 0.032, 0.028, BUS_DASH, n=6)
    add_torus(p, (0.62, 1.20, 4.95), (0.0, 0.62, -0.78), 0.21, 0.022, BUS_BLACK, nu=10, nv=3)
    add_rod(p, (0.43, 1.20, 4.95), (0.81, 1.20, 4.95), 0.016, 0.016, BUS_DASH, n=5)
    # Asboblar paneli (z=5.25..5.645, top=1.10 < old oyna 1.15)
    add_box_bounds(p, -1.165, 1.165, 0.34, 1.10, 5.25, 5.645, BUS_DASH)
    # Asbob ko'rsatkichlari (5 mm chiqib turadi)
    add_box_bounds(p, 0.38, 0.52, 0.96, 1.07, 5.235, 5.255, BUS_GAUGE_G)
    add_box_bounds(p, 0.55, 0.69, 0.96, 1.07, 5.235, 5.255, BUS_GAUGE_B)
    add_box_bounds(p, 0.72, 0.86, 0.96, 1.07, 5.235, 5.255, BUS_GAUGE_R)
    # Haydovchi orqasidagi past to'siq (z=3.75, y=1.30 gacha)
    add_box_bounds(p, 0.30, 1.165, 0.34, 1.30, 3.73, 3.77, BUS_PILLAR)

    # Sariq tutqich ustunlar (yo'lak x=-0.25..0.25 bo'sh qoladi!)
    for sx in (-1.0, 1.0):
        px = sx * 0.27
        for z in (1.00, -0.95):
            add_rod(p, (px, 0.34, z), (px, 2.62, z), 0.020, 0.020, BUS_YELLOW, n=6)
        for z in (-1.60, -2.40, -3.20, -4.00, -4.80):
            add_rod(p, (px, 0.70, z), (px, 2.62, z), 0.020, 0.020, BUS_YELLOW, n=6)
    # Eshik yonidagi sariq ustunlar (o'ng tomon)
    for z in (3.72, 5.22, -1.34, 0.12):
        add_rod(p, (-1.05, 0.34, z), (-1.05, 2.62, z), 0.020, 0.020, BUS_YELLOW, n=6)

    # Shift bo'ylab trubalar (y=2.10, x=±0.40) va osma halqalar
    for sx in (-1.0, 1.0):
        tx = sx * 0.40
        add_rod(p, (tx, 2.10, -5.20), (tx, 2.10, 3.60), 0.018, 0.018, BUS_YELLOW, n=6)
        for z in (-4.80, -3.20, -1.60, 0.00, 1.60, 3.20):
            add_rod(p, (tx, 2.10, z), (tx, 2.62, z), 0.014, 0.014, BUS_YELLOW, n=5)
        for z in (-4.40, -3.60, -2.80, -2.00, -1.20, -0.40, 0.40, 1.20, 2.00, 2.80):
            add_box(p, tx, 2.02, z, 0.022, 0.14, 0.008, BUS_BLACK)
            add_torus(p, (tx, 1.91, z), (1, 0, 0), 0.055, 0.010, BUS_YELLOW, nu=6, nv=3)

    # Chipta apparati (oldingi eshik yonida, x=-0.55, z=3.62, ekran +Z ga qaraydi)
    add_rod(p, (-0.55, 0.34, 3.62), (-0.55, 1.18, 3.62), 0.022, 0.022, BUS_YELLOW, n=6)
    add_box_bounds(p, -0.66, -0.44, 1.15, 1.50, 3.55, 3.69, BUS_BLACK)
    # Ekran (_nur, old yuzadan 5 mm oldinda: z = 3.695..3.705, +Z ga qaraydi)
    add_box_bounds(nur, -0.63, -0.47, 1.28, 1.44, 3.695, 3.705, BUS_SCREEN)

    # Shiftdagi ikki uzun chiroq (_nur)
    for sx in (-1.0, 1.0):
        add_box_bounds(nur, sx * 0.55 - 0.06, sx * 0.55 + 0.06, 2.54, 2.595, -5.20, 3.40, BUS_LIGHT)

    # Old oyna tepasidagi yo'nalish tablosi (yozuvsiz, sariq, ichkariga -Z ga qaraydi)
    add_box_bounds(nur, -0.70, 0.70, 2.46, 2.58, 5.585, 5.635, BUS_SIGN)

    return p, nur


def build_salon_eshik():
    p = Part('salon_eshik')
    # 4 ta yopiq qora quti: jami 48 uchburchak, o'rtasi ochiq teshik
    add_box_bounds(p, -0.02, 0.02, 0.00, 0.25, -0.34, 0.34, BUS_BLACK)
    add_box_bounds(p, -0.02, 0.02, 1.90, 2.00, -0.34, 0.34, BUS_BLACK)
    add_box_bounds(p, -0.02, 0.02, 0.25, 1.90, -0.34, -0.27, BUS_BLACK)
    add_box_bounds(p, -0.02, 0.02, 0.25, 1.90,  0.27,  0.34, BUS_BLACK)
    return p


# =====================================================================
# 3. POYEZD (lokomotiv [N][U], vagon [N][U], vagon_yuk [B][U])
# =====================================================================
def _add_bogie(part, cz, col_frame=TR_DARK, col_wheel=TR_STEEL, ax_off=1.25):
    """Ikki o'qli poyezd aravachasi (g'ildirak x=±0.76, tagi y=0)."""
    r = 0.525
    add_box(part, 0.0, 0.62, cz, 2.10, 0.28, ax_off * 2.0 + 0.90, col_frame)
    for az in (cz - ax_off, cz + ax_off):
        add_cyl_x(part, 0.0, r, az, 0.10, 1.56, col_frame, n=8)
        for sx in (-1.0, 1.0):
            add_cyl_x(part, sx * 0.76, r, az, r, 0.14, col_wheel, n=12)
            # Tashqi disk qopqog'i (5 mm chiqib turadi)
            add_cyl_x(part, sx * 0.84, r, az, r * 0.52, 0.03, col_frame, n=8)


def _add_coupler(part, z_body, z_end, col=TR_DARK):
    """Avtotirkagich — aniq z_end da tugaydi."""
    za, zb = min(z_body, z_end), max(z_body, z_end)
    add_box_bounds(part, -0.22, 0.22, 0.92, 1.20, za, zb, col)
    # Tirkagich boshi (sal kengroq)
    sgn = 1.0 if z_end > z_body else -1.0
    if sgn > 0:
        add_box_bounds(part, -0.30, 0.30, 0.96, 1.16, z_end - 0.16, z_end, col)
    else:
        add_box_bounds(part, -0.30, 0.30, 0.96, 1.16, z_end, z_end + 0.16, col)


def build_lokomotiv():
    p = Part('lokomotiv')
    nur = Part('lokomotiv_nur')
    # Uzunlik 17.0 (z=±8.50), eni 3.0 (x=±1.50), bo'yi 4.3 (y=0..4.30)
    # Ostki rama
    add_box_bounds(p, -1.46, 1.46, 0.96, 1.26, -8.18, 8.18, TR_DARK)
    # Aravachalar va tirgaklar
    _add_bogie(p, -4.60, TR_DARK, TR_STEEL)
    _add_bogie(p,  4.60, TR_DARK, TR_STEEL)
    _add_coupler(p,  8.18,  8.50, TR_DARK)
    _add_coupler(p, -8.18, -8.50, TR_DARK)
    # Yonilg'i baki (o'rtada)
    add_box_bounds(p, -1.25, 1.25, 0.48, 0.96, -2.40, 2.40, TR_DARK)

    # Asosiy oq kuzov (x=±1.49, z=±8.20, y=1.26..4.05)
    add_box_bounds(p, -1.49, 1.49, 1.26, 3.85, -8.20, 8.20, TR_WHITE)
    # Yuqori egri tom
    add_box_bounds(p, -1.42, 1.42, 3.85, 4.00, -8.05, 8.05, TR_ROOF)
    add_box_bounds(p, -1.24, 1.24, 4.00, 4.10, -7.85, 7.85, TR_ROOF)
    # Tom jihozlari (y=4.30 gacha)
    add_box_bounds(p, -0.78, 0.78, 4.10, 4.30, -3.20, -1.20, TR_STEEL)
    add_box_bounds(p, -0.78, 0.78, 4.10, 4.30,  1.20,  3.20, TR_STEEL)
    add_box_bounds(p, -0.50, 0.50, 4.10, 4.22, -0.80,  0.80, TR_DARK)
    # Ko'k va yashil yo'l-yo'l chiziqlar (x=±1.50 gacha, kuzovdan 1 cm tashqarida)
    for sx in (-1.0, 1.0):
        xa, xb = (1.491, 1.500) if sx > 0 else (-1.500, -1.491)
        add_box_bounds(p, xa, xb, 1.60, 1.90, -8.19, 8.19, TR_BLUE)
        add_box_bounds(p, xa, xb, 1.95, 2.15, -8.19, 8.19, TR_GREEN)
        # Mashina xonasi kichik yon oynalari va panjaralar
        for z in (-3.6, -2.0, -0.4, 1.2, 2.8, 4.4):
            add_box_bounds(p, xa, xb, 2.55, 3.25, z - 0.55, z + 0.55, TR_GLASS)
        # Kabina yon oynalari (ikki uchda)
        for sz in (-1.0, 1.0):
            zc = sz * 6.85
            add_box_bounds(p, xa, xb, 2.40, 3.40, zc - 0.75, zc + 0.75, TR_GLASS)
            # Kabina eshigi chizig'i (rangli chiziqlardan 5 mm ichkarida, bo'lmasa miltillaydi)
            add_box_bounds(p, max(xa, -1.495), min(xb, 1.495), 1.32, 3.40, sz * 5.75 - 0.38, sz * 5.75 + 0.38, TR_STEEL)
    # Old/orqa uchidagi ko'k/yashil belbog' va bufer qalqonlari
    for sz in (-1.0, 1.0):
        za, zb = (8.201, 8.215) if sz > 0 else (-8.215, -8.201)
        add_box_bounds(p, -1.48, 1.48, 1.60, 1.90, za, zb, TR_BLUE)
        add_box_bounds(p, -1.48, 1.48, 1.95, 2.15, za, zb, TR_GREEN)
        # Old oyna (qora shisha)
        add_box_bounds(p, -1.16, 1.16, 2.48, 3.48, za, zb, TR_GLASS)
        # Qalqon/buferlar (pastda)
        zb0, zb1 = (8.216, 8.42) if sz > 0 else (-8.42, -8.216)
        add_box_bounds(p, -1.35, 1.35, 0.45, 0.92, zb0, zb1, TR_DARK)
        # Chiroq korpuslari (x=±0.95, y=1.60 va x=0, y=3.85)
        zl0, zl1 = (8.216, 8.260) if sz > 0 else (-8.260, -8.216)
        for lx, ly, r in ((-0.95, 1.60, 0.14), (0.95, 1.60, 0.14), (0.0, 3.85, 0.16)):
            add_cyl_z(p, lx, ly, zl0, zl1, r, TR_STEEL, n=8)

    # _nur: old (+Z) uchida 3 ta chiroq (korpus old yuzasidan 5 mm oldinda)
    for lx, ly, r in ((-0.95, 1.60, 0.11), (0.95, 1.60, 0.11), (0.0, 3.85, 0.13)):
        add_cyl_z(nur, lx, ly, 8.265, 8.285, r, TR_HEAD_NUR, n=8)

    # _uzoq (≤150 tris, xuddi shu bbox: 3.0 x 4.3 x 17.0)
    u = Part('lokomotiv_uzoq')
    add_box_bounds(u, -1.50, 1.50, 1.25, 4.05, -8.20, 8.20, TR_WHITE, top_col=TR_ROOF)
    add_box_bounds(u, -1.24, 1.24, 4.05, 4.30, -3.20, 3.20, TR_STEEL)
    add_box_bounds(u, -1.10, 1.10, 0.00, 1.25, -6.50, -2.50, TR_DARK)
    add_box_bounds(u, -1.10, 1.10, 0.00, 1.25,  2.50,  6.50, TR_DARK)
    add_box_bounds(u, -0.30, 0.30, 0.92, 1.20,  8.20,  8.50, TR_DARK)
    add_box_bounds(u, -0.30, 0.30, 0.92, 1.20, -8.50, -8.20, TR_DARK)
    for sx in (-1.0, 1.0):
        xa, xb = (1.501, 1.508) if sx > 0 else (-1.508, -1.501)
        # Bitta ko'k-yashil yo'l
        add_box_bounds(u, xa, xb, 1.60, 2.05, -8.10, 8.10, TR_BLUE)
        add_box_bounds(u, xa, xb, 2.45, 3.35, -7.50, 7.50, TR_GLASS)
    # Wait: _uzoq x bbox must match main (±1.50) within 0.03 — ±1.508 is fine (0.016 diff)
    return p, nur, u


def build_vagon():
    p = Part('vagon')
    nur = Part('vagon_nur')
    # 3.0 x 4.2 x 20.0 (x=±1.50, y=0..4.20, z=±10.00)
    add_box_bounds(p, -1.46, 1.46, 0.98, 1.26, -9.74, 9.74, TR_DARK)
    _add_bogie(p, -6.80, TR_DARK, TR_STEEL)
    _add_bogie(p,  6.80, TR_DARK, TR_STEEL)
    _add_coupler(p,  9.75,  10.00, TR_DARK)
    _add_coupler(p, -9.75, -10.00, TR_DARK)

    # Kuzov (x=±1.49, z=±9.75)
    add_box_bounds(p, -1.49, 1.49, 1.26, 3.85, -9.75, 9.75, TR_WHITE)
    add_box_bounds(p, -1.40, 1.40, 3.85, 4.05, -9.65, 9.65, TR_ROOF)
    add_box_bounds(p, -1.16, 1.16, 4.05, 4.20, -9.50, 9.50, TR_ROOF)
    # Uchki o'tish eshiklari
    for sz in (-1.0, 1.0):
        za, zb = (9.751, 9.80) if sz > 0 else (-9.80, -9.751)
        add_box_bounds(p, -0.58, 0.58, 1.35, 3.55, za, zb, TR_DARK)

    # Rang chiziqlari, oynalar (har tomonda 10 ta) va ikki uchida eshiklar
    win_zs = [-6.75 + 1.5 * k for k in range(10)]
    for sx in (-1.0, 1.0):
        xa_s, xb_s = (1.491, 1.500) if sx > 0 else (-1.500, -1.491)
        # Yo'l-yo'l chiziqlar (pastda, oynalarga tegmaydi)
        add_box_bounds(p, xa_s, xb_s, 1.62, 1.92, -9.74, 9.74, TR_BLUE)
        add_box_bounds(p, xa_s, xb_s, 1.97, 2.17, -9.74, 9.74, TR_GREEN)
        # 10 ta to'q oyna (tashqi yuzasi x=±1.495)
        xa_w, xb_w = (1.491, 1.495) if sx > 0 else (-1.495, -1.491)
        for zc in win_zs:
            add_box_bounds(p, xa_w, xb_w, 2.25, 3.10, zc - 0.55, zc + 0.55, TR_GLASS)
            # _nur: kuzovdan 1 cm tashqarida (x=±1.500), 5 mm oynadan tashqarida
            xn = sx * 1.500
            add_face(
                nur,
                [(xn, 2.27, zc - 0.53), (xn, 2.27, zc + 0.53), (xn, 3.08, zc + 0.53), (xn, 3.08, zc - 0.53)],
                TR_WIN_NUR,
                (sx, 0, 0),
            )
        # Ikki uchidagi kirish eshiklari (z=±8.60, kengligi 1.0, y=1.30..3.40)
        for sz in (-1.0, 1.0):
            zd = sz * 8.60
            add_box_bounds(p, xa_w, xb_w, 1.30, 3.40, zd - 0.50, zd + 0.50, TR_STEEL)
            add_box_bounds(p, xa_s, xb_s, 2.45, 3.05, zd - 0.24, zd + 0.24, TR_GLASS)

    # _uzoq (≤150 tris, 3.0 x 4.2 x 20.0)
    u = Part('vagon_uzoq')
    add_box_bounds(u, -1.50, 1.50, 1.26, 3.95, -9.75, 9.75, TR_WHITE, top_col=TR_ROOF)
    add_box_bounds(u, -1.20, 1.20, 3.95, 4.20, -9.50, 9.50, TR_ROOF)
    add_box_bounds(u, -1.10, 1.10, 0.00, 1.26, -8.30, -5.30, TR_DARK)
    add_box_bounds(u, -1.10, 1.10, 0.00, 1.26,  5.30,  8.30, TR_DARK)
    add_box_bounds(u, -0.30, 0.30, 0.92, 1.20,  9.75,  10.00, TR_DARK)
    add_box_bounds(u, -0.30, 0.30, 0.92, 1.20, -10.00, -9.75, TR_DARK)
    for sx in (-1.0, 1.0):
        xa, xb = (1.501, 1.508) if sx > 0 else (-1.508, -1.501)
        add_box_bounds(u, xa, xb, 1.62, 2.12, -9.65, 9.65, TR_BLUE)
        add_box_bounds(u, xa, xb, 2.25, 3.10, -7.30, 7.30, TR_GLASS)
    return p, nur, u


def build_vagon_yuk():
    # [B]: 3.0 x 4.1 x 14.0 (x=±1.50, y=0..4.10, z=±7.00)
    # Faqat PAINT/PAINT_LT/PAINT_DK yoki to'q (<0.10) ranglar!
    p = Part('vagon_yuk')
    add_box_bounds(p, -1.46, 1.46, 0.98, 1.26, -6.74, 6.74, TR_DARK_B)
    _add_bogie(p, -4.40, TR_DARK_B, TR_DARK_B2, ax_off=1.05)
    _add_bogie(p,  4.40, TR_DARK_B, TR_DARK_B2, ax_off=1.05)
    _add_coupler(p,  6.75,  7.00, TR_DARK_B)
    _add_coupler(p, -6.75, -7.00, TR_DARK_B)

    # Bo'yaladigan kuzov (x=±1.485, z=±6.75)
    add_box_bounds(p, -1.485, 1.485, 1.26, 3.85, -6.75, 6.75, PAINT)
    add_box_bounds(p, -1.40, 1.40, 3.85, 4.00, -6.70, 6.70, PAINT_LT)
    add_box_bounds(p, -1.10, 1.10, 4.00, 4.10, -6.60, 6.60, PAINT_LT)

    # Vertikal qovurg'alar (PAINT_DK, 1 cm chiqib turadi) va surma eshiklar (to'q, bo'yalmaydi)
    for sx in (-1.0, 1.0):
        xr0, xr1 = (1.486, 1.500) if sx > 0 else (-1.500, -1.486)
        for z in (-6.10, -5.00, -3.90, -2.80, -1.70, 1.70, 2.80, 3.90, 5.00, 6.10):
            add_box_bounds(p, xr0, xr1, 1.28, 3.83, z - 0.08, z + 0.08, PAINT_DK)
        # Surma eshik ramkasi va relslari (z=-1.35..1.35, bo'yalmaydigan to'q rang)
        add_box_bounds(p, xr0, xr1, 1.38, 3.68, -1.30, 1.30, TR_DARK_B)
        # Yuqori va pastki eshik relslari (eshik ustidan 1 cm tashqarida)
        xrl0, xrl1 = (1.501, 1.515) if sx > 0 else (-1.515, -1.501)
        add_box_bounds(p, xrl0, xrl1, 3.68, 3.78, -2.20, 2.20, TR_DARK_B2)
        add_box_bounds(p, xrl0, xrl1, 1.28, 1.38, -2.20, 2.20, TR_DARK_B2)
        # Eshik tutqichi
        add_box_bounds(p, xrl0, xrl1, 2.10, 2.55, 0.90, 0.98, TR_DARK_B2)

    # _uzoq [B] (≤150 tris)
    u = Part('vagon_yuk_uzoq')
    add_box_bounds(u, -1.50, 1.50, 1.26, 3.92, -6.75, 6.75, PAINT, top_col=PAINT_LT)
    add_box_bounds(u, -1.10, 1.10, 3.92, 4.10, -6.60, 6.60, PAINT_LT)
    add_box_bounds(u, -1.10, 1.10, 0.00, 1.26, -5.80, -3.00, TR_DARK_B)
    add_box_bounds(u, -1.10, 1.10, 0.00, 1.26,  3.00,  5.80, TR_DARK_B)
    add_box_bounds(u, -0.30, 0.30, 0.92, 1.20,  6.75,  7.00, TR_DARK_B)
    add_box_bounds(u, -0.30, 0.30, 0.92, 1.20, -7.00, -6.75, TR_DARK_B)
    for sx in (-1.0, 1.0):
        xa, xb = (1.501, 1.515) if sx > 0 else (-1.515, -1.501)
        add_box_bounds(u, xa, xb, 1.38, 3.68, -1.30, 1.30, TR_DARK_B)
    return p, u


# =====================================================================
# 4. TEMIRYO'L KESISHMASI (shlagbaum [N] + shlagbaum_tayoq)
# =====================================================================
def build_shlagbaum():
    p = Part('shlagbaum')
    nur = Part('shlagbaum_nur')
    # Beton asos (~0.5 x 0.1 x 0.5)
    add_box_bounds(p, -0.25, 0.25, 0.00, 0.10, -0.25, 0.25, SH_CONC)
    # Ustun (y=3.20 gacha)
    add_cyl_y(p, 0.0, 0.10, 3.20, 0.0, 0.075, 0.068, SH_POST, n=10)
    # Mexanizm qutisi (y=0.30..1.20, z=-0.20..0.20)
    add_box_bounds(p, -0.20, 0.20, 0.30, 1.20, -0.20, 0.20, SH_BOX)
    # Aylanish o'qi diski (0, 1.00, 0.25) ga chiqib turadi
    add_cyl_z(p, 0.0, 1.00, 0.201, 0.250, 0.095, SH_BLK, n=10)
    # Qora orqa taxta va ikki qizil chiroq korpusi (x=±0.22, y=2.30, +Z ga qaragan)
    add_box_bounds(p, -0.36, 0.36, 2.08, 2.52, 0.08, 0.14, SH_BLK)
    for sx in (-1.0, 1.0):
        lx = sx * 0.22
        add_cyl_z(p, lx, 2.30, 0.141, 0.220, 0.125, SH_BLK, n=10)
        # Soyabon (yuqoridan)
        add_box(p, lx, 2.415, 0.225, 0.19, 0.025, 0.09, SH_BLK)
        # _nur: qizil chiroq diski (5 mm korpusdan oldinda)
        add_cyl_z(nur, lx, 2.30, 0.225, 0.245, 0.095, SH_RED_NUR, n=10)
    # X shaklidagi belgi (tepada, y=3.20 gacha)
    for ang in (math.radians(45), math.radians(-45)):
        add_box(p, 0.0, 2.95, 0.11, 0.56, 0.095, 0.025, SH_WHT, rz=ang)
        add_box(p, 0.0, 2.95, 0.132, 0.52, 0.045, 0.012, SH_RED, rz=ang)
    return p, nur


def build_shlagbaum_tayoq():
    # Nol nuqta aylanish o'qida, +X bo'ylab 5.0 m, orqasida (-X) -0.6 m qarshi yuk (<=60 tris)
    p = Part('shlagbaum_tayoq')
    xs = [-0.15, 0.88, 1.91, 2.94, 3.97, 5.00]
    hys = [0.040, 0.038, 0.036, 0.034, 0.032, 0.030]
    hzs = [0.030, 0.029, 0.028, 0.027, 0.026, 0.025]
    verts = []
    for x, hy, hz in zip(xs, hys, hzs):
        verts.extend([
            PT(x, -hy, -hz),
            PT(x,  hy, -hz),
            PT(x,  hy,  hz),
            PT(x, -hy,  hz),
        ])
    faces = []
    cols = []
    # 5 ta segment, oq-qizil almashinadi (4*5 = 20 quad = 40 tris + 2 cap = 4 tris = 44 tris)
    for s in range(5):
        c = SH_RED if (s % 2 == 0) else SH_WHT
        a, b = s * 4, (s + 1) * 4
        for i in range(4):
            j = (i + 1) % 4
            faces.append((a + i, b + i, b + j, a + j))
            cols.append(c)
    faces.append((0, 3, 2, 1))
    cols.append(SH_RED)
    last = 5 * 4
    faces.append((last, last + 1, last + 2, last + 3))
    cols.append(SH_RED)
    _finalize_bm(p, verts, faces, cols, closed=True)
    # Qarshi yuk (x=-0.60..-0.10, 12 tris; jami = 56 tris <= 60)
    add_box_bounds(p, -0.60, -0.10, -0.09, 0.09, -0.04, 0.04, SH_BLK)
    return p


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
        sh.inputs['Roughness'].default_value = 0.68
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

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 40
    cam.data.clip_end = 200
    sc.collection.objects.link(cam)
    sc.camera = cam

    def aim(pos_glb, tgt_glb):
        p, t = PT(*pos_glb), PT(*tgt_glb)
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()

    def add_p(part, loc=(0, 0, 0), ry=0.0, rz=0.0, em=False, tag='_p'):
        o = part.to_object(name=f'{tag}_{part.name}')
        o.location = PT(*loc)
        # GLB Y-rot -> Blender Z-rot; GLB Z-rot -> Blender -Y-rot
        o.rotation_euler = (0.0, -rz, ry)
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

    # 1) transport_1_obyektlar.png (har asosiy obyekt old/yon/3-4 + yonida _uzoq)
    W, H = 360, 260
    rows = [
        ('salon', 'salon_nur', None),
        ('salon_eshik', None, None),
        ('lokomotiv', 'lokomotiv_nur', 'lokomotiv_uzoq'),
        ('vagon', 'vagon_nur', 'vagon_uzoq'),
        ('vagon_yuk', None, 'vagon_yuk_uzoq'),
        ('shlagbaum', 'shlagbaum_nur', None),
        ('shlagbaum_tayoq', None, None),
    ]
    grid1 = np.ones((H * len(rows), W * 3, 4), np.float32)
    for ri, (nm, nur_nm, uzoq_nm) in enumerate(rows):
        mp = all_parts[nm]
        mn, mx = mp.bounds_glb()
        cx, cy, cz = 0.5 * (mn[0] + mx[0]), 0.5 * (mn[1] + mx[1]), 0.5 * (mn[2] + mx[2])
        sx, sy, sz = mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]
        rad = max(sx, sy, sz)
        d = max(1.6, rad * 1.45)
        objs = [add_p(mp)]
        if nur_nm:
            objs.append(add_p(all_parts[nur_nm], em=True))
        if uzoq_nm:
            objs.append(add_p(all_parts[uzoq_nm], loc=(sx + 1.8, 0.0, 0.0)))
            cx_v = cx + 0.5 * (sx + 1.8)
            d = max(d, (sz + sx) * 1.35)
        else:
            cx_v = cx
        views = [
            ((cx_v, cy + rad * 0.10, cz + d), (cx_v, cy, cz)),
            ((cx_v + d, cy + rad * 0.12, cz), (cx_v, cy, cz)),
            ((cx_v + d * 0.72, cy + rad * 0.35, cz + d * 0.72), (cx_v, cy, cz)),
        ]
        for ci, (cp, ct) in enumerate(views):
            aim(cp, ct)
            y0 = H * (len(rows) - 1 - ri)
            grid1[y0:y0 + H, ci * W:(ci + 1) * W] = snap(W, H, os.path.join(out_dir, f'_t1_{ri}_{ci}.png'))
        rm_objs(objs)
    _save_grid(grid1, W * 3, H * len(rows), os.path.join(out_dir, 'transport_1_obyektlar.png'))

    # 2) transport_2_salon_avtobus.png (avtobus.glb bilan ortho ustma-ust: -X, +X, +Z, -Z)
    bus_path = os.path.join(ROOT, 'public', 'models', 'cars', 'avtobus.glb')
    bpy.ops.import_scene.gltf(filepath=bus_path)
    bus_objs = [o for o in sc.objects if o.type == 'MESH']
    for o in bus_objs:
        o.hide_render = True
    salon_o = add_p(all_parts['salon'], tag='_sal')
    salon_o.hide_render = True
    cam.data.type = 'ORTHO'
    OW, OH = 520, 240
    oviews = [
        ((-18, 1.60, -0.15), (0, 1.60, -0.15), 13.5),  # -X (eshiklar)
        (( 18, 1.60, -0.15), (0, 1.60, -0.15), 13.5),  # +X (haydovchi)
        ((0, 1.60,  18),     (0, 1.60, 0),      5.6),   # +Z (old)
        ((0, 1.60, -18),     (0, 1.60, 0),      5.6),   # -Z (orqa)
    ]
    grid2 = np.ones((OH * 4, OW * 3, 4), np.float32)
    for ri, (cp, ct, osc) in enumerate(oviews):
        cam.data.ortho_scale = osc
        aim(cp, ct)
        for o in bus_objs:
            o.hide_render = False
        salon_o.hide_render = True
        a_bus = snap(OW, OH, os.path.join(out_dir, f'_t2_b_{ri}.png'))
        for o in bus_objs:
            o.hide_render = True
        salon_o.hide_render = False
        a_sal = snap(OW, OH, os.path.join(out_dir, f'_t2_s_{ri}.png'))
        y0 = OH * (3 - ri)
        grid2[y0:y0 + OH, 0:OW] = a_bus
        grid2[y0:y0 + OH, OW:OW * 2] = a_sal
        grid2[y0:y0 + OH, OW * 2:OW * 3] = 0.5 * a_bus + 0.5 * a_sal
    for o in bus_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    rm_objs([salon_o])
    cam.data.type = 'PERSP'
    _save_grid(grid2, OW * 3, OH * 4, os.path.join(out_dir, 'transport_2_salon_avtobus.png'))

    # 3) transport_3_salon_ichi.png (4 ta ichki ko'rinish, ko'z y=1.65)
    IW, IH = 640, 420
    sc.cycles.samples = 12
    cam.data.lens = 22
    cam.data.clip_start = 0.05
    s_objs = [add_p(all_parts['salon']), add_p(all_parts['salon_nur'], em=True)]
    iv = [
        ((0.0, 1.65, 4.90),  (0.0, 1.35, -3.50)),   # olddan orqaga
        ((0.0, 1.95, -4.60), (0.0, 1.45,  4.80)),   # orqadan oldinga
        ((0.62, 1.65, 4.45), (0.0, 1.45,  6.50)),   # haydovchi joyidan
        ((-0.95, 1.65, -0.60), (0.80, 1.35, -0.60)), # o'rta eshikdan ichkariga
    ]
    grid3 = np.ones((IH * 2, IW * 2, 4), np.float32)
    for idx, (cp, ct) in enumerate(iv):
        aim(cp, ct)
        r, c = idx // 2, idx % 2
        y0 = IH * (1 - r)
        grid3[y0:y0 + IH, c * IW:(c + 1) * IW] = snap(IW, IH, os.path.join(out_dir, f'_t3_{idx}.png'))
    rm_objs(s_objs)
    _save_grid(grid3, IW * 2, IH * 2, os.path.join(out_dir, 'transport_3_salon_ichi.png'))

    # 4) transport_4_poyezd.png (tirkalgan poyezd + shlagbaum tushirilgan/ko'tarilgan)
    cam.data.lens = 40
    PW, PH = 960, 400
    grid4 = np.ones((PH * 2, PW, 4), np.float32)
    # Poyezd tirkalgan: loco center z=18.5, vagon z=0.0, vagon_yuk z=-17.0
    p_objs = [
        add_p(all_parts['lokomotiv'], loc=(0, 0, 18.5)),
        add_p(all_parts['lokomotiv_nur'], loc=(0, 0, 18.5), em=True),
        add_p(all_parts['vagon'], loc=(0, 0, 0.0)),
        add_p(all_parts['vagon_nur'], loc=(0, 0, 0.0), em=True),
        add_p(all_parts['vagon_yuk'], loc=(0, 0, -17.0)),
    ]
    aim((28.0, 9.5, 32.0), (0.0, 2.0, 2.0))
    grid4[PH:PH * 2, :] = snap(PW, PH, os.path.join(out_dir, '_t4_0.png'))
    rm_objs(p_objs)
    # Shlagbaum tushirilgan va ko'tarilgan
    sh_objs = [
        add_p(all_parts['shlagbaum'], loc=(-3.5, 0, 0)),
        add_p(all_parts['shlagbaum_nur'], loc=(-3.5, 0, 0), em=True),
        add_p(all_parts['shlagbaum_tayoq'], loc=(-3.5, 1.00, 0.25), rz=0.0),
        add_p(all_parts['shlagbaum'], loc=(3.5, 0, 0)),
        add_p(all_parts['shlagbaum_nur'], loc=(3.5, 0, 0), em=True),
        add_p(all_parts['shlagbaum_tayoq'], loc=(3.5, 1.00, 0.25), rz=math.radians(78)),
    ]
    aim((2.5, 3.8, 12.5), (1.0, 2.0, 0.0))
    grid4[0:PH, :] = snap(PW, PH, os.path.join(out_dir, '_t4_1.png'))
    rm_objs(sh_objs)
    _save_grid(grid4, PW, PH * 2, os.path.join(out_dir, 'transport_4_poyezd.png'))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    salon, salon_nur = build_salon()
    salon_eshik = build_salon_eshik()
    loko, loko_nur, loko_u = build_lokomotiv()
    vagon, vagon_nur, vagon_u = build_vagon()
    yuk, yuk_u = build_vagon_yuk()
    shl, shl_nur = build_shlagbaum()
    shl_t = build_shlagbaum_tayoq()

    ordered = [
        salon, salon_nur, salon_eshik,
        loko, loko_nur, loko_u,
        vagon, vagon_nur, vagon_u,
        yuk, yuk_u,
        shl, shl_nur, shl_t,
    ]
    all_parts = {p.name: p for p in ordered}

    # Uchburchak chegaralari
    checks = [
        ('salon+nur', salon.tri_count() + salon_nur.tri_count(), 6000),
        ('salon_eshik', salon_eshik.tri_count(), 60),
        ('lokomotiv+nur', loko.tri_count() + loko_nur.tri_count(), 3500),
        ('lokomotiv_uzoq', loko_u.tri_count(), 150),
        ('vagon+nur', vagon.tri_count() + vagon_nur.tri_count(), 3000),
        ('vagon_uzoq', vagon_u.tri_count(), 150),
        ('vagon_yuk', yuk.tri_count(), 1500),
        ('vagon_yuk_uzoq', yuk_u.tri_count(), 150),
        ('shlagbaum+nur', shl.tri_count() + shl_nur.tri_count(), 500),
        ('shlagbaum_tayoq', shl_t.tri_count(), 60),
    ]
    for lbl, cnt, lim in checks:
        print(f'BUILD {lbl:18s}: {cnt:4d} / {lim:4d} tris' + ('  OVER!' if cnt > lim else ''))
        assert cnt <= lim, f'{lbl} exceeded {lim}: {cnt}'

    # Bbox tekshiruvlari
    check_bbox(salon, (2.50, 2.55, 11.60), tol=0.02)
    check_bbox(salon_eshik, (0.04, 2.00, 0.68), tol=0.01)
    check_bbox(loko, (3.00, 4.30, 17.00), tol=0.03)
    check_bbox(loko_u, (3.00, 4.30, 17.00), tol=0.03)
    check_bbox(vagon, (3.00, 4.20, 20.00), tol=0.03)
    check_bbox(vagon_u, (3.00, 4.20, 20.00), tol=0.03)
    check_bbox(yuk, (3.00, 4.10, 14.00), tol=0.03)
    check_bbox(yuk_u, (3.00, 4.10, 14.00), tol=0.03)
    check_bbox(shl_t, (5.60, 0.18, 0.08), tol=0.02)

    # Normal, [B], Z-fight tekshiruvlari
    check_salon_normals(salon)
    check_paintable(yuk)
    check_paintable(yuk_u)
    for pair in ([salon, salon_nur], [salon_eshik], [loko, loko_nur], [loko_u],
                 [vagon, vagon_nur], [vagon_u], [yuk], [yuk_u], [shl, shl_nur], [shl_t]):
        check_zfight(pair, '+'.join(x.name for x in pair))
    print('VALIDATED: normals, [B], bbox, z-fight OK')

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
    assert sz < 1_500_000, f'transport.glb exceeds 1.5 MB: {sz}'

    if PREV:
        render_previews(all_parts, os.path.join(ROOT, PREV) if not os.path.isabs(PREV) else PREV)


if __name__ == '__main__':
    main()
