# Ko'kalamzor o'simliklari: kesilgan buta, shar, konus, bezak o't va besh xil gul.
# Barg va gullar 3D yasalib bog.png ga chiziladi, o'simlik shu bo'laklardan yig'iladi: blender -b -P blender/bog.py
import bpy, bmesh, math, os, random, tempfile
import numpy as np
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = tempfile.mkdtemp()
random.seed(31)
R, U = random.random, random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.render.engine = 'CYCLES'
scn.cycles.device = 'CPU'
scn.render.film_transparent = True
scn.view_settings.view_transform = 'Standard'
scn.cycles.use_denoising = False
w = scn.world = bpy.data.worlds.new('w')
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
key = bpy.data.objects.new('k', bpy.data.lights.new('k', 'SUN'))
key.data.energy = 1.5
key.data.angle = .3
key.rotation_euler = (.6, .35, 0)
scn.collection.objects.link(key)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scn.collection.objects.link(cam)
scn.camera = cam
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 1.0
cam.location = (0, -4, .5)
cam.rotation_euler = (math.pi / 2, 0, 0)
Z = Vector((0, 0, 1))


def mat(c):
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = .6
    b.inputs['Specular IOR Level'].default_value = .15
    return m


def shades(lo, hi, n=4):
    return [mat([lo[j] + (hi[j] - lo[j]) * i / (n - 1) for j in range(3)]) for i in range(n)]


# ---------- shakllar ----------
def leaf(bm, p, d, n, l, wd, mi):
    d = d.normalized()
    x = d.cross(n).normalized()
    up = x.cross(d)
    P = [(0, 0), (.5, .3), (.42, .7), (0, 1), (-.42, .7), (-.5, .3)]
    c = bm.verts.new(p + d * l * .5 - up * l * .05)
    vs = [bm.verts.new(p + x * a * wd + d * b * l + up * abs(a) * wd * .3) for a, b in P]
    for i in range(6):
        f = bm.faces.new((c, vs[i], vs[(i + 1) % 6]))
        f.material_index = mi
        f.smooth = True


def stem(bm, a, b, r, mi):
    x = (b - a).cross(Vector((0, 1, 0))).normalized() * r
    f = bm.faces.new([bm.verts.new(v) for v in (a - x, a + x, b + x * .6, b - x * .6)])
    f.material_index = mi


def bloom(bm, c, face, r, rows, mats, mid):
    # gul: qavat-qavat gulbarg
    face = face.normalized()
    x = face.cross(Vector((.3, .2, 1))).normalized()
    y = face.cross(x)
    for k in range(rows):
        n = 6 if rows < 3 else 8
        q = r * (1 - k * .24)
        for i in range(n):
            a = (i + k * .5) / n * 2 * math.pi + U(-.1, .1)
            d = (x * math.cos(a) + y * math.sin(a)) + face * (.12 + k * .5)
            leaf(bm, c + face * k * r * .06, d, face, q, q * .9, mats[random.randrange(len(mats))])
    if mid is not None:
        for i in range(6):
            a = i / 6 * 2 * math.pi
            leaf(bm, c + face * r * .12, x * math.cos(a) + y * math.sin(a), face, r * .22, r * .24, mid)


def render(bm, mats, samples=40):
    me = bpy.data.meshes.new('o')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('o', me)
    for m in mats:
        me.materials.append(m)
    scn.collection.objects.link(o)
    path = f'{TMP}/c.png'
    scn.render.resolution_x = scn.render.resolution_y = 512
    scn.cycles.samples = samples
    scn.render.image_settings.file_format = 'PNG'
    scn.render.image_settings.color_mode = 'RGBA'
    scn.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path, check_existing=False)
    a = np.array(im.pixels[:], dtype=np.float32).reshape(512, 512, 4)
    bpy.data.images.remove(im)
    bpy.data.objects.remove(o)
    # shaffof joyga o'rtacha rang: uzoqdan chetlari qoraymaydi
    m = a[..., 3] > .3
    col = a[..., :3][m].mean(0) * .85
    a[..., :3] = np.where(a[..., 3:4] > .35, a[..., :3], col)
    return a


GR = shades((.055, .15, .03), (.15, .31, .055))


def box_full():  # kesilgan butaning yuzi: bo'sh joysiz mayda barg
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(v) for v in ((-.6, .2, -.1), (.6, .2, -.1), (.6, .2, 1.1), (-.6, .2, 1.1))])
    f.material_index = 4
    for i in range(3400):
        p = Vector((U(-.56, .56), U(-.05, .18), U(-.06, 1.06)))
        n = Vector((U(-.6, .6), -1, U(-.2, .9)))
        leaf(bm, p, Vector((U(-1, 1), U(-.5, .1), U(-.5, 1))), n, U(.045, .07), U(.03, .045), random.randrange(4))
    return bm, GR + [mat((.012, .035, .01))]


def box_sprig():
    bm = bmesh.new()
    for i in range(26):
        a = U(-.75, .75)
        p = Vector((U(-.3, .3), U(-.08, .08), -.02))
        L = U(.5, .95) * (1 - abs(a) * .35)
        for k in range(20):
            t = (k + 1) / 20
            q = p + Vector((math.sin(a) * t * L, 0, math.cos(a) * t * L))
            for s in (1, -1):
                leaf(bm, q, Vector((s * U(.6, 1), U(-.5, .3), U(.2, .9))), Vector((U(-.4, .4), -1, U(0, .8))), U(.06, .09), U(.04, .055), random.randrange(4))
        stem(bm, p, p + Vector((math.sin(a) * L, 0, math.cos(a) * L)), .004, 4)
    return bm, GR + [mat((.10, .08, .04))]


def flowers(lo, hi, rows, mid, size=.085, n=30):
    bm = bmesh.new()
    for i in range(520):
        p = Vector((U(-.44, .44), U(-.1, .14), U(-.02, .52)))
        leaf(bm, p, Vector((U(-1, 1), U(-.6, .2), U(.1, 1))), Vector((U(-.4, .4), -1, U(0, .9))), U(.07, .12), U(.035, .06), random.randrange(4))
    done = []
    for i in range(900):
        x, z = U(-.42, .42), U(.3, .9)
        if z > .93 - abs(x) * .7 or any(math.hypot(x - a, z - b) < size * 1.15 for a, b in done) or len(done) >= n:
            continue
        done.append((x, z))
        c = Vector((x, -.2 - R() * .1, z))
        stem(bm, Vector((x * .6, 0, .05)), c + Vector((0, .06, 0)), .005, 2)
        bloom(bm, c, Vector((U(-.5, .5), -1, U(.1, .9))), size * U(.85, 1.15), rows, [4, 5, 6, 7], 8)
    return bm, GR + shades(lo, hi) + [mat(mid)]


def lavender():
    bm = bmesh.new()
    gr = shades((.13, .2, .09), (.25, .33, .16))
    for i in range(260):
        p = Vector((U(-.3, .3), U(-.1, .1), U(-.02, .15)))
        leaf(bm, p, Vector((p.x * 2 + U(-.3, .3), U(-.3, .1), 1)), Vector((0, -1, .2)), U(.14, .3), .014, random.randrange(4))
    for i in range(46):
        a = U(-.5, .5)
        L = U(.6, .97) * (1 - abs(a) * .25)
        p = Vector((a * .35, U(-.1, .1), 0))
        d = Vector((math.sin(a * .8), 0, math.cos(a * .8)))
        stem(bm, p, p + d * L, .004, 1)
        for k in range(34):
            q = p + d * L * (.62 + .38 * k / 34)
            leaf(bm, q, d * .7 + Vector((U(-1, 1), U(-1, .2), 0)), Vector((0, -1, .3)), U(.022, .036), .018, 4 + random.randrange(4))
    return bm, gr + shades((.16, .07, .42), (.36, .2, .72))


def grass():
    bm = bmesh.new()
    for i in range(420):
        a = U(-1, 1)
        L = U(.45, .88)
        p = Vector((a * .07, U(-.05, .05), 0))
        prev = None
        for k in range(8):
            t = k / 7
            c = p + Vector((a * L * (.25 * t + .45 * t * t), -.02 * k, L * (t - .42 * abs(a) * t * t)))
            r = .0055 * (1 - t) + .0006
            V = [bm.verts.new(c + Vector((s * r, 0, 0))) for s in (-1, 1)]
            if prev:
                f = bm.faces.new((prev[0], prev[1], V[1], V[0]))
                f.material_index = i % 4
            prev = V
    for i in range(20):  # popuk
        a = U(-.55, .55)
        L = U(.72, .97)
        b = Vector((a * .05, -.1, 0))
        t = Vector((a * .5, -.1, L))
        stem(bm, b, t, .004, 4)
        d = (t - b).normalized()
        for k in range(110):
            q = t - d * .24 * (k / 110)
            leaf(bm, q, d + Vector((U(-.9, .9), U(-.4, .4), .2)), Vector((0, -1, 0)), .05 * (.4 + math.sin(math.pi * min(1, k / 110 + .12))), .006, 4 + k % 2)
    return bm, shades((.13, .22, .05), (.34, .44, .13)) + [mat((.62, .47, .33)), mat((.75, .62, .47))]


CELL = ['box', 'sprig', 'qizil', 'pushti', 'sariq', 'lavanda', 'oq', 'ot']
A = np.zeros((1024, 2048, 4), np.float32)
for i, q in enumerate([
    box_full(), box_sprig(),
    flowers((.42, .008, .012), (.78, .03, .03), 2, (.75, .45, .04)),
    flowers((.68, .09, .24), (.9, .32, .48), 2, (.9, .75, .2)),
    flowers((.85, .33, .01), (.95, .62, .03), 4, None or (.7, .25, .01), .078),
    lavender(),
    flowers((.8, .8, .74), (.95, .95, .92), 2, (.9, .6, .05)),
    grass(),
]):
    A[(i // 4) * 512:(i // 4) * 512 + 512, (i % 4) * 512:(i % 4) * 512 + 512] = render(*q)
out = bpy.data.images.new('bog', 2048, 1024, alpha=True)
out.pixels.foreach_set(A.ravel())
out.filepath_raw = ROOT + '/public/models/bog.png'
out.file_format = 'PNG'
out.save()


# ---------- o'simliklar ----------
class Plant:
    def __init__(s):
        s.v, s.f, s.uv, s.n, s.c = [], [], [], [], []

    def quad(s, P, cell, N, C, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        i = CELL.index(cell)
        k = len(s.v)
        s.v += [tuple(p) for p in P]
        s.f.append(tuple(range(k, k + len(P))))
        e = .012
        for (a, b), n, c in zip(uv, N, C):
            s.uv.append(((i % 4 + e + a * (1 - 2 * e)) / 4, (i // 4 + e + b * (1 - 2 * e)) / 2))
            s.n.append(Vector(n).normalized())
            s.c.append(min(1, c))

    # tik turgan barg bo'lagi
    def card(s, p, a, wd, h, cell, tilt=0, lo=.5, hi=1, out=None):
        x = Vector((math.cos(a), math.sin(a), 0))
        y = Vector((-math.sin(a) * tilt, math.cos(a) * tilt, 1)).normalized()
        o = Vector(out) if out else Vector((0, 0, 1))
        P = [p - x * wd / 2, p + x * wd / 2, p + x * wd / 2 + y * h, p - x * wd / 2 + y * h]
        n = [o + Vector((0, 0, .5))] * 2 + [o + Vector((0, 0, 1))] * 2
        s.quad(P, cell, n, (lo, lo, hi, hi))

    def done(s, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata(s.v, [], s.f)
        uv = me.uv_layers.new(name='UVMap')
        for l, q in zip(uv.data, s.uv):
            l.uv = q
        me.shade_smooth()
        me.normals_split_custom_set(s.n)
        ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        for l, c in zip(ca.data, s.c):
            l.color_srgb = (c, c, c, 1)
        me.color_attributes.active_color = ca
        me.materials.append(bpy.data.materials.new(name))
        o = bpy.data.objects.new(name, me)
        scn.collection.objects.link(o)
        print('OSIMLIK', name, sum(len(f) - 2 for f in s.f))
        return o


def hedge(far):  # 2 m uzunlik (x bo'ylab), eni 0.66, bo'yi 0.8
    p = Plant()
    L, W, H, r = 1.01, .33, .8, .07
    nx = 1 if far else 5
    prof = [(-W, 0), (-W, H - r), (-W + r, H), (W - r, H), (W, H - r), (W, 0)]
    nor = [(-1, .1), (-1, .35), (-.5, 1), (.5, 1), (1, .35), (1, .1)]
    random.seed(5)
    J = [[(0 if far or j in (0, 5) or i in (0, nx) else U(-.022, .022)) for j in range(6)] for i in range(nx + 1)]
    hx = lambda i, j: Vector((-L + 2 * L * i / nx, prof[j][0] + J[i][j], prof[j][1] + J[i][j]))
    vv = [0, .8, .9, 1.45, 1.55, 2.35]
    shade = [.42, .95, 1, 1, .95, .42]
    for i in range(nx):
        for j in range(5):
            P = [hx(i + 1, j), hx(i, j), hx(i, j + 1), hx(i + 1, j + 1)]
            n = [(0, *nor[j])] * 2 + [(0, *nor[j + 1])] * 2
            v0 = vv[j] % 1 if j not in (2,) else .1
            dv = vv[j + 1] - vv[j]
            u0, u1 = (i % 2) * .5, (i % 2) * .5 + .5
            if far:
                u0, u1 = 0, 1
            p.quad(P, 'box', n, (shade[j],) * 2 + (shade[j + 1],) * 2, ((u1, min(1, v0)), (u0, min(1, v0)), (u0, min(1, v0 + dv)), (u1, min(1, v0 + dv))))
    for s in (1, -1):
        q = [Vector((s * L, y, z)) for y, z in prof]
        for a, b, c, d in ((0, 1, 4, 5), (1, 2, 3, 4)):
            I = (a, b, c, d) if s < 0 else (d, c, b, a)
            p.quad([q[k] for k in I], 'box', [(s, 0, .3)] * 4, [shade[k] for k in I], [(prof[k][0] + .5, prof[k][1]) for k in I])
    if not far:
        for i in range(34):  # tepa va chetlardan chiqib turgan shoxchalar
            x = U(-L + .05, L - .05)
            side = i % 3 - 1
            if side:
                p.card(Vector((x, side * (W - .06), U(.3, .66))), U(-.25, .25), .3, .24, 'sprig', -side * .5, .8, 1, (0, side, .3))
            else:
                p.card(Vector((x, U(-.2, .2), H - .13)), U(0, 3.1), .3, .22, 'sprig', U(-.3, .3), .8, 1)
    return p.done('buta' + ('_uzoq' if far else ''))


def body(name, prof, far, seg, twigs, size):  # aylanma shakl: shar yoki konus
    p = Plant()
    k = len(prof)
    random.seed(9)
    jit = [[1 if far else U(.965, 1.035) for _ in range(seg)] for _ in prof]
    hmax = prof[-1][1]

    def at(i, j):
        a = j / seg * 2 * math.pi
        r = prof[i][0] * jit[i][j % seg]
        return Vector((math.cos(a) * r, math.sin(a) * r, prof[i][1]))

    def nr(i, j):
        a = j / seg * 2 * math.pi
        b = prof[max(0, i - 1)]
        c = prof[min(k - 1, i + 1)]
        dr, dz = c[0] - b[0], c[1] - b[1]
        return Vector((math.cos(a) * dz, math.sin(a) * dz, -dr + .15))
    for i in range(k - 1):
        for j in range(seg):
            P = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
            c0, c1 = [.42 + .58 * min(1, prof[q][1] / hmax * 1.5) for q in (i, i + 1)]
            u = (j % 2) * .5
            v = (i % 2) * .5
            p.quad(P, 'box', [nr(i, j), nr(i, j + 1), nr(i + 1, j + 1), nr(i + 1, j)], (c0, c0, c1, c1), ((u, v), (u + .5, v), (u + .5, v + .5), (u, v + .5)))
    for i in range(twigs):
        t = (i + .5) / twigs * (k - 1)
        a = i * 2.4
        q = prof[int(t)]
        e = prof[min(k - 1, int(t) + 1)]
        f = t % 1
        r, z = q[0] + (e[0] - q[0]) * f, q[1] + (e[1] - q[1]) * f
        o = Vector((math.cos(a), math.sin(a), .5))
        p.card(Vector((math.cos(a) * (r - .05), math.sin(a) * (r - .05), z - .07)), a + math.pi / 2, size, size * .8, 'sprig', -.45, .8, 1, o)
    return p.done(name + ('_uzoq' if far else ''))


def sphere(n):
    return [(max(.001, .5 * math.sin(math.pi * (.13 + .87 * i / n))), .46 - .5 * math.cos(math.pi * (.13 + .87 * i / n)) - .005) for i in range(n + 1)]


def cone(n):
    return [(.36, 0), (.47, .14)] + [(max(.001, .47 * (1 - i / n) ** .85), .14 + 1.75 * i / n) for i in range(1, n + 1)]


def patch(name, cell, far, h, n, wd):  # 1 x 1 m gul bo'lagi
    p = Plant()
    random.seed(CELL.index(cell))
    if far:
        for a in (0.5, 2.07):
            for o in (-.26, .26):
                p.card(Vector((-math.sin(a) * o, math.cos(a) * o, -.02)), a, 1.05, h, cell, 0, .62, 1)
    else:
        m = int(math.sqrt(n))
        for i in range(n):
            q = Vector(((i % m + .5) / m - .5 + U(-.09, .09), (i // m + .5) / m - .5 + U(-.09, .09), -.02))
            a = U(0, math.pi)
            for b in (0, math.pi / 2):
                p.card(q, a + b, wd, h * U(.85, 1.15), cell, U(-.2, .2), .5, 1)
    return p.done(name + ('_uzoq' if far else ''))


def tuft(far):
    p = Plant()
    for i in range(2 if far else 5):
        p.card(Vector((0, 0, -.02)), i * math.pi / (2 if far else 5), 1.25, 1.15, 'ot', 0 if far else (i % 2 - .5) * .3, .6, 1)
    return p.done('ot' + ('_uzoq' if far else ''))


objs = []
for far in (False, True):
    objs += [
        hedge(far),
        body('shar', sphere(4 if far else 7), far, 7 if far else 12, 0 if far else 34, .26),
        body('konus', cone(3 if far else 8), far, 7 if far else 12, 0 if far else 44, .28),
        tuft(far),
        patch('lavanda', 'lavanda', far, .55, 9, .5),
        *[patch(c, c, far, .42, 9, .46) for c in ('qizil', 'pushti', 'sariq', 'oq')],
    ]
bpy.ops.object.select_all(action='DESELECT')
for o in objs:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=ROOT + '/public/models/bog.glb', export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_animations=False)
print('KB', *[os.path.getsize(ROOT + '/public/models/bog.' + e) // 1024 for e in ('glb', 'png')])
