# Bino fasadlari: deraza, ayvon, do'kon vitrinasi va darvozalar haqiqiy 3D modellanadi,
# to'g'ridan render qilinib rang, normal va oyna niqobi teksturalariga aylanadi (4x4 katak).
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TMP = sys.argv[-1]; N = 1024; C = 1.0
bpy.ops.wm.read_factory_settings(use_empty=True); scn = bpy.context.scene; scn.render.engine = 'CYCLES'; scn.cycles.device = 'CPU'; scn.cycles.samples = 28; scn.cycles.use_denoising = True; scn.view_settings.view_transform = 'Standard'; scn.cycles.max_bounces = 3
scn.render.resolution_x = scn.render.resolution_y = N; w = scn.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.05
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scn.collection.objects.link(cam); scn.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4; cam.location = (2, -10, 2); cam.rotation_euler = (math.pi/2, 0, 0)
sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = .55; sun.data.angle = .5; sun.rotation_euler = (.75, 0, .25); scn.collection.objects.link(sun)
mats = {}
def mat(c, rough=.7, noise=.0, idx=0):
    k = (c, noise, idx)
    if k in mats: return mats[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = 0; m['col'] = c; m['glass'] = idx
    if noise:
        tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 3.1; tx.inputs['Detail'].default_value = 7; g = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], tx.inputs['Vector']); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1-noise; r.inputs[4].default_value = 1+noise*.4; nt.links.new(tx.outputs[0], r.inputs[0]); x = nt.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = c; nt.links.new(r.outputs[0], x.inputs['Scale']); nt.links.new(x.outputs[0], b.inputs['Base Color'])
    mats[k] = m; return m
def box(x, z, y, sx, sz, sy, m, r=.006): # x,z markaz; y: devordan tashqariga (musbat = kameraga)
    for ox in ((0, 4, -4) if sx < 2.2 and r and (x+sx/2 > 3.98 or x-sx/2 < .02) else (0,)):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((v.co.x*sx+x+ox, v.co.y*sy-y, v.co.z*sz+z))
        if r and min(sx, sz, sy) > r*2.2: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=2, affect='EDGES')
        me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m); o = bpy.data.objects.new('b', me); scn.collection.objects.link(o)
def wall(m, holes, y=0, z0=-.5, z1=4.5): # teshikli devor: holes = (x0,x1,z0,z1)
    xs = sorted({-.5, 4.5, *[h[0] for h in holes], *[h[1] for h in holes]}); zs = sorted({z0, z1, *[h[2] for h in holes], *[h[3] for h in holes]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            cx, cz = (a+b)/2, (c+d)/2
            if not any(h[0] < cx < h[1] and h[2] < cz < h[3] for h in holes): box(cx, cz, y-.1, b-a+.0004, d-c+.0004, .2, m, 0)
GL = lambda i=0: mat([(.030, .042, .050), (.040, .055, .066), (.022, .030, .036)][i % 3], .1, 0, 1)
CUR = [mat((.62, .58, .50), .9, .1), mat((.50, .42, .36), .9, .1), mat((.66, .66, .64), .9, .1)]
def window(x, z, W, H, fr, panes, y=0, seed=0, sill=True, vent=True):
    random.seed(seed); t = .024; box(x, z, y-.085, W, H, .01, GL(seed), 0)
    if random.random() < .55: s = random.choice((-1, 1)); box(x+s*W*.33, z, y-.078, W*.30, H, .004, mat((.20, .20, .19), .9, .15, 1), 0)
    for s in (1, -1): box(x+s*(W/2-t/2), z, y-.055, t, H, .05, fr, .004); box(x, z+s*(H/2-t/2), y-.055, W, t, .05, fr, .004)
    for i in range(1, panes): box(x-W/2+W*i/panes, z, y-.055, t*1.3, H, .046, fr, .004)
    if vent and panes > 1: box(x-W/2+W/panes/2, z+H*.18, y-.055, W/panes, t*.9, .044, fr, .003)
    if sill: box(x, z-H/2-.012, y+.018, W+.06, .022, .09, mat((.62, .61, .58), .6, .1), .004)
WH, BR, GR = mat((.78, .78, .75), .4), mat((.24, .13, .065), .5), mat((.10, .11, .12), .4)
def ac(x, z): box(x, z, .06, .23, .16, .10, mat((.74, .74, .71), .5, .05), .01); box(x-.025, z, .112, .125, .125, .004, mat((.16, .16, .16), .6), 0); [box(x-.025, z-.05+i*.02, .116, .12, .005, .004, mat((.6, .6, .58), .5), 0) for i in range(6)]
def pipe(x, m, r=.022): box(x, 2, .035, r*2, 5, r*2, m, .012)
# ---------- qatlamlar ----------
def L_house():
    P = mat((.70, .66, .58), .9, .16); H = []
    for j in range(4):
        for i in range(4):
            if (i+j) % 4 != 2: H.append((i+.27, i+.73, j+.30, j+.76))
    wall(P, H)
    for k, h in enumerate(H): x, z = (h[0]+h[1])/2, (h[2]+h[3])/2; window(x, z, .46, .46, [WH, BR, WH][k % 3], 2+(k % 2), 0, k); [box(x+s*.262, z, .012, .036, .53, .03, mat((.80, .78, .72), .7, .06)) for s in (1, -1)]; box(x, z+.262, .016, .57, .045, .045, mat((.80, .78, .72), .7, .06))
    for j in range(4): box(2, j+.065, .012, 5, .13, .03, mat((.36, .33, .30), .95, .2)); box(2, j+.965, .02, 5, .05, .05, mat((.66, .62, .55), .9, .1))
def L_flat():
    P = mat((.60, .585, .55), .92, .20); H = []
    bal = lambda i: i in (1, 3)
    for j in range(4):
        for i in range(4): H.append((i+.10, i+.90, j+.10, j+.80) if bal(i) else (i+.26, i+.74, j+.32, j+.78))
    wall(P, H); D = mat((.10, .098, .092), .95)
    for j in range(4):
        for i in range(4):
            box(i, j+.5, .0, .012, 1.02, .008, D, 0); box(i+.5, j, .0, 1.02, .012, .008, D, 0); k = i+j*4
            if bal(i):
                box(i+.5, j+.45, -.30, .86, .80, .02, mat((.34, .32, .29), .95, .15), 0); box(i+.5, j+.09, .06, .86, .035, .42, mat((.52, .51, .49), .9, .15)); F = mat([(.56, .52, .43), (.40, .48, .50), (.58, .47, .34), (.47, .52, .44)][(i*3+j) % 4], .8, .14); box(i+.5, j+.25, .245, .84, .30, .025, F)
                [box(i+.5-.36+n*.09, j+.25, .262, .012, .29, .012, F, .003) for n in range(9)]; box(i+.5, j+.405, .25, .87, .022, .05, mat((.42, .41, .39), .8))
                if (i+j*3) % 4 != 0: window(i+.5, j+.60, .82, .37, [WH, BR, mat((.42, .50, .55), .5)][k % 3], 4, .30, k, False)
                else: window(i+.38, j+.42, .26, .56, WH, 1, -.20, k, False); window(i+.68, j+.52, .26, .34, WH, 1, -.20, k+1, False); box(i+.5, j+.66, .20, .8, .006, .006, D, 0); [box(i+.22+n*.13, j+.58, .20, .09, .15, .008, mat([(.55, .16, .13), (.70, .70, .68), (.16, .28, .48), (.65, .52, .20)][n % 4], .9), 0) for n in range(4)]
            else:
                window(i+.5, j+.55, .48, .46, [WH, BR, WH, WH][k % 4], 3 if k % 2 else 2, 0, k)
                if k % 3 == 0: ac(i+.42, j+.17)
    pipe(2.03, mat((.50, .42, .20), .6, .1), .012)
def L_office():
    P = mat((.72, .69, .62), .85, .10); H = [(i+.24, i+.86, j+.20, j+.84) for i in range(4) for j in range(4)]; wall(P, H)
    for j in range(4):
        box(2, j+.985, .035, 5, .05, .08, mat((.78, .75, .68), .8, .08)); box(2, j+.09, .008, 5, .03, .02, mat((.62, .59, .53), .8, .08))
        for i in range(4): window(i+.55, j+.52, .62, .64, [GR, WH][j % 2 if i % 4 == 0 else 0], 2, 0, i+j*4); 
    for i in range(4): box(i+.055, 2, .045, .11, 5, .09, mat((.79, .76, .69), .8, .08), .01); box(i+.055, 2, .095, .05, 5, .012, mat((.74, .71, .64), .8, .08))
    ac(1.5, 2.10); ac(3.55, 1.10)
def L_shop():
    P = mat((.56, .54, .50), .85, .12); H = [(i+.05, i+.95, j+.10, j+.70) for i in range(4) for j in range(4)]; wall(P, H); S = [(.42, .035, .03), (.02, .12, .36), (.03, .26, .13), (.62, .30, .03), (.20, .06, .30), (.02, .25, .33), (.50, .14, .05), (.05, .07, .10)]; random.seed(3)
    for j in range(4):
        for i in range(4):
            k = i+j*4; door = i % 2 == 1; box(i+.5, j+.40, -.34, .94, .64, .02, mat((.22, .20, .17), .9, .3), 0)
            if door: window(i+.27, j+.40, .42, .60, GR, 1, 0, k, False); window(i+.73, j+.385, .40, .57, [GR, WH][k % 3 == 0], 2, -.03, k+9, False); [box(i+.73+s*.03, j+.38, -.0, .012, .10, .03, mat((.7, .7, .7), .3), .004) for s in (1, -1)]
            else: window(i+.5, j+.40, .90, .60, GR, 3, 0, k, False, False)
            box(i+.5, j+.045, .06, 1.0, .09, .16, mat((.42, .41, .39), .9, .2), .008)
        for i in (0, 2):
            q = (i//2+j*2) % 8; box(i+1, j+.83, .055, 1.94, .22, .09, mat(S[q], .5), .012); box(i+1, j+.945, .075, 1.98, .018, .13, mat((.5, .5, .5), .5)); x = i+.22
            for n in range(random.randint(6, 10)): W = random.choice((.05, .07, .09)); box(x+W/2, j+.83, .106, W*.8, .105, .02, mat((.88, .87, .82), .5), .006); x += W+.016+(.05 if random.random() < .2 else 0)
        box(3.5 if j % 2 else 1.5, j+.715, .22, .9, .02, .36, mat([(.42, .05, .04), (.05, .20, .38)][j % 2], .8), .004)
def L_fence():
    K = (j for j in range(4))
    for j in K:
        if j % 2 == 0: # suvoqli devor
            box(2, j+.5, -.1, 5, 1.0, .2, mat((.66, .60, .50), .95, .20), 0); [box(i+.5, j+.52, .008, .80, .56, .02, mat((.62, .56, .46), .95, .18), .008) for i in range(4)]
        else: # g'isht
            box(2, j+.5, -.108, 5, 1.0, .2, mat((.42, .39, .35), .95, .1), 0); random.seed(j)
            for r in range(17):
                for n in range(0, 20): c = random.choice(((.40, .20, .125), (.44, .235, .15), (.36, .175, .11), (.47, .27, .18))); box(n*.2+(r % 2)*.1+.05, j+.1+r*.049, -.055, .188, .041, .11, mat(c, .95, .12), .004)
        box(2, j+.965, .02, 5, .06, .26, mat((.52, .50, .46), .9, .16), .01); box(2, j+.055, .02, 5, .11, .05, mat((.36, .34, .32), .95, .2), .006)
        for i in range(4): box(i, j+.5, .025, .12, .92, .08, mat((.60, .55, .46) if j % 2 == 0 else (.40, .21, .14), .95, .14), .008)
def L_gate():
    B = mat((.70, .70, .70), .5, .06); B2 = mat((.60, .60, .60), .5, .06); GO = mat((.62, .44, .12), .4)
    for j in range(4):
        for i in range(4):
            box(i+.5, j+.5, -.12, 1, 1, .1, mat((.05, .05, .05), .9), 0)
            for s in (0, 1):
                x = i+.265+s*.47; box(x, j+.49, -.03, .455, .94, .05, B, .006); box(x, j+.68, .005, .36, .40, .03, B2, .015); box(x, j+.26, .005, .36, .30, .03, B2, .015); box(x, j+.68, .022, .25, .29, .025, B, .015); box(x, j+.26, .022, .25, .19, .025, B, .015)
                for a in range(4): q = a*math.pi/2+.785; box(x+math.cos(q)*.05, j+.68+math.sin(q)*.06, .038, .05, .05, .02, GO, .012)
                box(x, j+.68, .042, .035, .035, .03, GO, .01); [box(x+(n-3)*.055, j+.945, .0, .012, .07, .015, GO, .003) for n in range(7)]
            box(i+.5+.04, j+.47, .03, .018, .11, .04, GO, .006)

# ---------- shahar xilma-xilligi uchun qo'shimcha qatlamlar ----------
def brickmat(a, b, mortar, k):
    m = bpy.data.materials.new('br'+k); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = .95; p.inputs['Specular IOR Level'].default_value = 0; m['glass'] = 0
    g = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); c = nt.nodes.new('ShaderNodeCombineXYZ'); t = nt.nodes.new('ShaderNodeTexBrick'); nt.links.new(g.outputs['Position'], s.inputs[0]); nt.links.new(s.outputs[0], c.inputs[0]); nt.links.new(s.outputs[2], c.inputs[1]); nt.links.new(c.outputs[0], t.inputs['Vector'])
    t.inputs['Color1'].default_value = (*a, 1); t.inputs['Color2'].default_value = (*b, 1); t.inputs['Mortar'].default_value = (*mortar, 1); t.inputs['Scale'].default_value = 1; t.inputs['Brick Width'].default_value = .08; t.inputs['Row Height'].default_value = .025; t.inputs['Mortar Size'].default_value = .0022; nt.links.new(t.outputs['Color'], p.inputs['Base Color']); return m
def L_brick(): # 1970-80-yillar g'ishtli uylari
    P = brickmat((.50, .27, .17), (.58, .34, .22), (.50, .46, .40), 'q'); bal = lambda i: i in (0, 2); H = [(i+.12, i+.88, j+.10, j+.80) if bal(i) else (i+.24, i+.76, j+.30, j+.78) for j in range(4) for i in range(4)]; wall(P, H); S = mat((.62, .60, .56), .9, .12)
    for j in range(4):
        box(2, j+.985, .012, 5, .035, .03, S)
        for i in range(4):
            k = i+j*4
            if bal(i):
                box(i+.5, j+.45, -.28, .8, .74, .02, mat((.30, .20, .15), .95, .15), 0); box(i+.5, j+.09, .07, .84, .04, .44, S); F = mat([(.22, .36, .50), (.60, .56, .46), (.24, .40, .30), (.55, .30, .22)][(k*5) % 4], .6, .10); box(i+.5, j+.25, .27, .82, .29, .02, F); [box(i+.12+n*.0633, j+.25, .284, .02, .29, .012, F, .003) for n in range(13)]
                if k % 3: window(i+.5, j+.60, .80, .38, [WH, BR, WH][k % 3], 4, .29, k, False)
                else: window(i+.36, j+.44, .28, .58, WH, 1, -.18, k, False); window(i+.67, j+.54, .28, .36, BR, 1, -.18, k+1, False)
            else:
                window(i+.5, j+.54, .52, .48, [WH, BR][k % 2], 3, 0, k); box(i+.5, j+.80, .012, .60, .05, .03, S)
                if k % 5 == 1: ac(i+.5, j+.15)
def L_modern(): # yangi turar joy majmualari
    P = mat((.78, .76, .71), .8, .07); D = mat((.16, .15, .15), .6, .06); T = mat((.42, .25, .14), .7, .12); H = [(i+.14, i+.86, j+.12, j+.86) for j in range(4) for i in range(4)]; wall(P, H)
    for i in (1, 3): box(i+.02, 2, .02, .20, 5, .06, D, .004)
    for i in (0, 2): box(i+.0, 2, .015, .10, 5, .05, T, .004)
    for j in range(4):
        box(2, j+.985, .03, 5, .05, .08, mat((.86, .85, .82), .7, .05))
        for i in range(4):
            k = i+j*4
            if i % 2: window(i+.5, j+.49, .72, .74, GR, 3, 0, k, False)
            else:
                window(i+.5, j+.49, .72, .74, GR, 2, -.22, k, False, False); box(i+.5, j+.10, .10, .80, .035, .40, mat((.80, .79, .76), .7, .05)); box(i+.5, j+.27, .28, .76, .28, .010, GL(k), 0); box(i+.5, j+.415, .285, .78, .016, .03, GR, .004); [box(i+.5+q*.39, j+.27, .285, .014, .30, .03, GR, .003) for q in (-1, 0, 1)]
                if k % 3 == 0: ac(i+.20, j+.22)
def L_classic(): # och tosh, sandrik va balkonchalar (Bobur shoh ko'chasi uslubi)
    P = mat((.70, .61, .46), .8, .10); S = mat((.80, .73, .59), .75, .08); J = mat((.50, .43, .32), .9, .1); H = [(i+.29, i+.71, j+.20, j+.76) for j in range(4) for i in range(4)]; wall(P, H)
    for j in range(4):
        for r in range(8):
            for i in range(4): box(i+.13, j+.06+r*.12, .001, .27, .008, .004, J, 0); box(i+.87, j+.06+r*.12, .001, .27, .008, .004, J, 0)
        box(2, j+.975, .045, 5, .035, .11, S); box(2, j+.945, .025, 5, .03, .07, S)
        for i in range(4):
            k = i+j*4; window(i+.5, j+.48, .42, .56, mat((.13, .085, .06), .5), 2, -.03, k, False)
            for s in (1, -1): box(i+.5+s*.245, j+.48, .022, .06, .62, .055, S)
            box(i+.5, j+.80, .03, .60, .05, .075, S); box(i+.5, j+.835, .05, .66, .022, .12, S); box(i+.5, j+.81, .055, .075, .085, .08, S)
            if j % 2 == 0:
                box(i+.5, j+.165, .09, .60, .035, .18, S); [box(i+.5-.25+n*.0625, j+.24, .15, .028, .12, .028, S, .008) for n in range(9)]; box(i+.5, j+.31, .15, .58, .022, .05, S)
            else: box(i+.5, j+.18, .04, .56, .03, .09, S)
            box(i, j+.47, .03, .09, .95, .06, S)
def L_glass(): # oynavand ofis
    P = mat((.30, .32, .34), .4, .03); wall(P, [(i+.015, i+.985, j+.02, j+.98) for j in range(4) for i in range(4)]); A = mat((.52, .54, .56), .35)
    for j in range(4):
        for i in range(4):
            for q in range(2):
                box(i+.25+q*.5, j+.60, -.05, .48, .74, .01, GL(i*3+j+q), 0); box(i+.25+q*.5, j+.12, -.045, .48, .20, .01, mat((.05, .11, .19), .3, 0, 1), 0)
            box(i+.5, j+.235, .0, 1.02, .022, .05, A, .004)
        box(2, j, .005, 5, .035, .06, A, .004)
    for n in range(9): box(n*.5, 2, .012, .026, 5, .075, A, .004)
def L_frame(): # qurilayotgan bino: beton karkas
    K = mat((.50, .49, .46), .95, .20); B = brickmat((.50, .25, .15), (.60, .33, .20), (.56, .53, .48), 'k'); box(2, 2, -.75, 5, 5, .02, mat((.10, .095, .088), .95, .3), 0)
    for j in range(4):
        box(2, j+.035, -.2, 5, .08, .6, K, .004)
        for i in range(4):
            k = i*3+j*5; box(i, j+.5, -.02, .14, 1, .14, K, .004)
            if k % 4 == 1: box(i+.5, j+.5, -.10, .86, .92, .08, B, 0)
            elif k % 4 == 2: [box(i+a, j+b, -.10, c, d, .08, B, 0) for a, b, c, d in ((.16, .5, .20, .92), (.84, .5, .20, .92), (.5, .20, .50, .32), (.5, .90, .50, .12))]
            elif k % 4 == 3: [box(i+.25+q*.25, j+.52, -.35, .016, .92, .016, mat((.42, .30, .18), .9), 0) for q in range(3)]
            else: box(i+.5, j+.16, -.05, .86, .018, .018, mat((.55, .42, .20), .9), 0); box(i+.5, j+.32, -.05, .86, .018, .018, mat((.55, .42, .20), .9), 0)
def L_garage(): # avtoservis va ombor darvozalari
    P = mat((.60, .57, .51), .92, .16); wall(P, [(i+.12, i+.88, j+.0, j+.76) for j in range(4) for i in range(4)]); C = [(.16, .27, .42), (.42, .43, .43), (.20, .36, .27), (.46, .16, .12), (.55, .52, .44)]
    for j in range(4):
        box(2, j+.985, .02, 5, .04, .07, mat((.45, .43, .40), .9, .1))
        for i in range(4):
            k = (i*3+j*7) % 5; m = mat(C[k], .5, .10)
            if (i+j) % 3 == 0: # ko'tariladigan
                box(i+.5, j+.38, -.10, .76, .76, .02, m, 0); [box(i+.5, j+.03+n*.052, -.085, .76, .030, .022, m, .006) for n in range(15)]
            elif (i+j) % 3 == 1: # tavaqali
                for s in (-1, 1): box(i+.5+s*.19, j+.38, -.08, .375, .75, .03, m, .005); [box(i+.5+s*.19, j+z, -.06, .34, .03, .02, m, .004) for z in (.06, .38, .70)]; box(i+.5+s*.05, j+.36, -.05, .014, .10, .03, mat((.7, .7, .7), .3), .003)
            else: # ochiq usta xona
                box(i+.5, j+.38, -.70, .9, .8, .02, mat((.055, .05, .045), .95, .3), 0); box(i+.5, j+.71, -.12, .76, .10, .08, m, .01); box(i+.28, j+.20, -.5, .22, .38, .2, mat((.40, .07, .05), .6, .1)); box(i+.66, j+.12, -.5, .26, .22, .2, mat((.05, .05, .05), .9)); box(i+.62, j+.50, -.62, .3, .02, .1, mat((.4, .3, .2), .9))
            box(i+.5, j+.80, .03, .82, .05, .06, mat((.50, .48, .44), .9, .1))
def L_school(): # maktab, poliklinika: oq suvoq, ko'k belbog', keng derazalar
    P = mat((.80, .79, .75), .9, .10); Bl = mat((.34, .50, .62), .8, .08); wall(P, [(i+.10, i+.90, j+.26, j+.82) for j in range(4) for i in range(4)])
    for j in range(4):
        box(2, j+.13, .006, 5, .16, .02, Bl, .003); box(2, j+.985, .02, 5, .035, .05, mat((.70, .69, .65), .9, .1))
        for i in range(4): window(i+.5, j+.54, .80, .56, WH, 4 if (i+j) % 3 else 3, 0, i+j*4); box(i, j+.54, .02, .12, .60, .05, mat((.74, .73, .69), .9, .08))
        if j % 2: ac(1.0, j+.13)
def gather(fn, idx):
    for o in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
    fn(); obs = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    def shot(p, s, dn, cs='sRGB'):
        scn.cycles.samples = s; scn.cycles.use_denoising = dn; scn.render.filepath = p; scn.render.image_settings.file_format = 'PNG'; scn.render.image_settings.color_depth = '8'; scn.view_settings.view_transform = 'Standard' if cs == 'sRGB' else 'Raw'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(p, check_existing=False); a = np.array(im.pixels[:], dtype=np.float32).reshape(N, N, 4); bpy.data.images.remove(im); return a
    scn.cycles.filter_width = 1.2; col = shot(f'{TMP}/fc.png', 28, True); ms = list(o.data.materials); w.node_tree.nodes['Background'].inputs[1].default_value = 0; sun.hide_render = True
    # normal + oyna niqobi: rang o'rniga normal nur sifatida chiqariladi
    em = []
    for m in ms:
        e = bpy.data.materials.new('n'); e.use_nodes = True; nt = e.node_tree; nt.nodes.clear(); g = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); c = nt.nodes.new('ShaderNodeCombineXYZ'); x = nt.nodes.new('ShaderNodeMath'); x.operation = 'MULTIPLY_ADD'; x.inputs[1].default_value = .5; x.inputs[2].default_value = .5; z = nt.nodes.new('ShaderNodeMath'); z.operation = 'MULTIPLY_ADD'; z.inputs[1].default_value = .5; z.inputs[2].default_value = .5; E = nt.nodes.new('ShaderNodeEmission'); O = nt.nodes.new('ShaderNodeOutputMaterial'); L = nt.links
        L.new(g.outputs['Normal'], s.inputs[0]); L.new(s.outputs[0], x.inputs[0]); L.new(s.outputs[2], z.inputs[0]); L.new(x.outputs[0], c.inputs[0]); L.new(z.outputs[0], c.inputs[1]); c.inputs[2].default_value = 1.0 if m['glass'] else 0.0; L.new(c.outputs[0], E.inputs[0]); L.new(E.outputs[0], O.inputs[0]); em.append(e)
    for i, e in enumerate(em): o.data.materials[i] = e
    nm = shot(f'{TMP}/fn.png', 8, False, 'raw'); w.node_tree.nodes['Background'].inputs[1].default_value = 1.05; sun.hide_render = False; bpy.data.objects.remove(o); [bpy.data.materials.remove(e) for e in em]
    out = np.ones((N, N*2, 4), np.float32); out[:, :N, :3] = col[..., :3]; out[:, N:, :3] = nm[..., :3]; im = bpy.data.images.new('o', N*2, N); im.pixels.foreach_set(out.ravel()); im.update(); sc = scn.render.image_settings; sc.file_format = 'WEBP'; sc.quality = 90; sc.color_mode = 'RGB'; scn.view_settings.view_transform = 'Standard'; im.save_render(f'{ROOT}/public/tex/f_{fn.__name__[2:]}.webp', scene=scn); bpy.data.images.remove(im); print('QATLAM', fn.__name__, os.path.getsize(f'{ROOT}/public/tex/f_{fn.__name__[2:]}.webp')//1024, 'KB', flush=True)
os.makedirs(ROOT+'/public/tex', exist_ok=True)
ALL = (L_house, L_flat, L_office, L_shop, L_fence, L_gate, L_brick, L_modern, L_classic, L_glass, L_frame, L_garage, L_school); ONLY = os.environ.get('QATLAM', '').split() # masalan: QATLAM="brick glass"
for i, f in enumerate(ALL):
    if not ONLY or f.__name__[2:] in ONLY: gather(f, i)
