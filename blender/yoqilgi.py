# Andijon RP - Yoqilg'i va zaryadlash shoxobchasi jihozlari (yoqilgi.glb)
# Ishga tushirish:
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P blender/yoqilgi.py
# Natija: public/models/yoqilgi.glb (Y tepaga, oldi +Z, faqat POSITION, NORMAL, COLOR_0)
import math, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shifoxona import *
from shifoxona import _make_cull_mat, _save_img

OUT = os.path.join(ROOT, 'public', 'models', 'yoqilgi.glb')

# =====================================================================
# RANGLAR PALITRASI
# =====================================================================
WHITE = C(0xf0f2f4)
PAPER = C(0xeee8d8)

METAL = C(0x68727c)
METAL_LT = C(0x96a0aa)
METAL_DK = C(0x3a4048)
CHROME = C(0xc2ccd4)
DARK_BLK = C(0x1d2026)

EV_GRN = C(0x1ea84c)
EV_GRN_DK = C(0x147534)

AIR_BLUE = C(0x1e66b8)
AIR_BLUE_DK = C(0x144580)

CRIMSON = C(0xc42028)
CRIMSON_DK = C(0x88141a)

GOLD = C(0xd8a828)
ORANGE = C(0xd96b18)
NAVY = C(0x1b3b6f)

WALNUT = C(0x6e472b)
WALNUT_LT = C(0x885b3a)
WALNUT_DK = C(0x4c2f1b)

SAUSAGE = C(0xa84424)


# =====================================================================
# 1-QISM: KO'CHA JIHOZLARI
# =====================================================================
def build_kolonka():
    """Zamonaviy benzin kolonkasi, oldi va orqasi bir xil (1.00 x 1.85 x 0.80)."""
    p = Part('kolonka')

    # Taglik (1.00 x 0.80)
    add_box_bounds(p, -0.50, 0.50, 0.00, 0.08, -0.40, 0.40, METAL_DK)

    # Pastki oq korpus (0.96 x 0.78 >= 0.94 x 0.76 — eski kolonkani yopadi)
    add_box_bounds(p, -0.48, 0.48, 0.08, 0.98, -0.39, 0.39, WHITE,
                   side_col=METAL_LT)

    # Ikki tomonda y=0.72 balandlikda x=-0.28, 0, 0.28 da 3 tadan bo'sh ilgak uyasi
    for sz in (-1.0, 1.0):
        z_in = sz * 0.39
        z_out = sz * 0.399
        z0, z1 = sorted((z_in, z_out))
        for hx in (-0.28, 0.0, 0.28):
            # Bo'sh chuqur ilgak uyasi (pistoletni o'yin qo'yadi)
            add_box_bounds(p, hx - 0.052, hx + 0.052, 0.62, 0.82, z0, z1, DARK_BLK)
            # Pastki va tepa yupqa metall chekka (z-fight bo'lmasligi uchun ajratilgan)
            add_box_bounds(p, hx - 0.062, hx + 0.062, 0.60, 0.62, z0, z1, METAL_DK)
            add_box_bounds(p, hx - 0.062, hx + 0.062, 0.82, 0.84, z0, z1, METAL_DK)

    # O'rta bo'g'in: 2 ta yon ustun va markaziy oq qism
    add_box_bounds(p, -0.49, -0.36, 0.98, 1.28, -0.35, 0.35, METAL_DK)
    add_box_bounds(p, 0.36, 0.49, 0.98, 1.28, -0.35, 0.35, METAL_DK)
    add_box_bounds(p, -0.36, 0.36, 0.98, 1.28, -0.26, 0.26, WHITE, side_col=METAL_LT)

    # Yuqori bosh qism (oq) va tepa to'q kulrang qopqoq
    add_box_bounds(p, -0.49, 0.49, 1.28, 1.74, -0.39, 0.39, WHITE, side_col=METAL_LT)
    add_box_bounds(p, -0.50, 0.50, 1.74, 1.85, -0.40, 0.40, METAL_DK, top_col=METAL)

    # Ekran joyi ikki tomonda: markazi y=1.55, o'lchami 0.56 x 0.30, tekis va qora
    for sz in (-1.0, 1.0):
        z0, z1 = sorted((sz * 0.39, sz * 0.399))
        # Qora tekis ekran (oldiga hech narsa chiqmasin!)
        add_box_bounds(p, -0.28, 0.28, 1.40, 1.70, z0, z1, DARK_BLK)
        # Pastki yashil dekorativ chiziq (ekrandan uzoqda)
        add_box_bounds(p, -0.44, 0.44, 1.30, 1.35, z0, z1, EV_GRN)

    return p


def build_tok_ustuni():
    """Elektromobil zaryad ustuni (0.60 x 1.70 x 0.40)."""
    p = Part('tok_ustuni')

    # Pastki metall asos (0.60 x 0.40)
    add_box_bounds(p, -0.30, 0.30, 0.00, 0.12, -0.20, 0.20, METAL_DK)

    # Oq korpus va tepa qopqoq
    add_box_bounds(p, -0.26, 0.26, 0.12, 1.62, -0.17, 0.17, WHITE, side_col=METAL_LT)
    add_box_bounds(p, -0.29, 0.29, 1.62, 1.70, -0.19, 0.19, METAL_DK, top_col=METAL)

    # Yon va yuqori yashil chiziqlar
    add_box_bounds(p, -0.28, -0.26, 0.16, 1.56, -0.11, 0.11, EV_GRN, side_col=EV_GRN_DK)
    add_box_bounds(p, 0.26, 0.28, 0.16, 1.56, -0.11, 0.11, EV_GRN, side_col=EV_GRN_DK)
    add_box_bounds(p, -0.27, 0.27, 1.54, 1.60, -0.18, 0.18, EV_GRN)

    # Ekran faqat old tomonda (+Z): markazi y=1.30, o'lchami 0.34 x 0.22, tekis va qora
    add_box_bounds(p, -0.17, 0.17, 1.19, 1.41, 0.17, 0.185, DARK_BLK)

    # Vilka uyasi old tomonda (+Z): x=0.16, y=0.80
    add_cyl_z(p, 0.16, 0.80, 0.17, 0.188, 0.055, EV_GRN, n=8)
    add_cyl_z(p, 0.16, 0.80, 0.188, 0.198, 0.036, DARK_BLK, n=8)

    # Orqa shamollatish panjarasi (-Z)
    add_box_bounds(p, -0.14, 0.14, 0.40, 0.66, -0.182, -0.17, METAL_DK)

    return p


def build_pistolet():
    """Benzin pistoleti: uchi +Z, dastasi pastga yashil (0.08 x 0.24 x 0.30)."""
    p = Part('pistolet')

    # Pastki shlang ulagich uchi (min z = -0.15, min y = 0.00)
    add_box_bounds(p, -0.025, 0.025, 0.00, 0.028, -0.13, -0.075, DARK_BLK)
    add_cyl_z(p, 0.0, 0.026, -0.15, -0.13, 0.016, METAL_DK, n=6)

    # Yashil dasta (pastga qaragan)
    add_rod(p, (0.0, 0.025, -0.10), (0.0, 0.165, -0.045), 0.024, 0.026, EV_GRN, n=6)

    # Yuqori yashil korpus (eni 0.08, tepasi y=0.24)
    add_box_bounds(p, -0.04, 0.04, 0.155, 0.24, -0.095, 0.025, EV_GRN,
                   side_col=EV_GRN_DK, top_col=EV_GRN)

    # Tepki himoya halqasi va tepki
    add_box_bounds(p, -0.012, 0.012, 0.045, 0.06, -0.08, 0.015, DARK_BLK)
    add_box_bounds(p, -0.010, 0.010, 0.055, 0.155, 0.00, 0.016, DARK_BLK)
    add_box_bounds(p, -0.008, 0.008, 0.075, 0.145, -0.032, -0.018, CHROME)

    # Metall naycha uchi (+Z, max z = 0.15)
    add_cyl_z(p, 0.0, 0.195, 0.025, 0.05, 0.022, METAL_DK, n=8)
    add_rod(p, (0.0, 0.195, 0.045), (0.0, 0.168, 0.15), 0.016, 0.012, CHROME, n=8)

    return p


def build_tok_vilkasi():
    """Zaryad vilkasi: uchi +Z, qora, yashil halqali (0.10 x 0.16 x 0.26)."""
    p = Part('tok_vilkasi')

    # Pastki tutqich va kabel chiqish joyi (min y=0.00, min z=-0.13)
    add_box_bounds(p, -0.026, 0.026, 0.00, 0.085, -0.105, -0.03, DARK_BLK)
    add_cyl_z(p, 0.0, 0.028, -0.13, -0.105, 0.018, DARK_BLK, n=6)

    # Asosiy qora korpus (max y=0.16)
    add_box_bounds(p, -0.044, 0.044, 0.07, 0.16, -0.075, 0.035, DARK_BLK,
                   side_col=METAL_DK)

    # Yashil halqa (eni aniq 0.10, max y=0.16)
    add_cyl_z(p, 0.0, 0.110, 0.025, 0.06, 0.050, EV_GRN, n=8, cap_col=EV_GRN_DK)

    # Oldingi konnektor uchi (+Z, max z=0.13)
    add_cyl_z(p, 0.0, 0.110, 0.06, 0.13, 0.036, METAL_DK, n=8, cap_col=CHROME)

    return p


def build_shina_pompasi():
    """Shinaga dam beradigan ko'k ustun, ko'rsatkich va o'ralgan shlang (0.50 x 1.40 x 0.40)."""
    p = Part('shina_pompasi')

    # Metall taglik (0.50 x 0.40)
    add_box_bounds(p, -0.25, 0.25, 0.00, 0.06, -0.20, 0.20, METAL_DK)

    # Ko'k ustun korpusi
    add_box_bounds(p, -0.16, 0.16, 0.06, 1.35, -0.13, 0.13, AIR_BLUE,
                   side_col=AIR_BLUE_DK, back_col=AIR_BLUE_DK)
    # Yuqori qopqoq (max y=1.40)
    add_box_bounds(p, -0.175, 0.175, 1.35, 1.40, -0.145, 0.145, METAL_DK, top_col=CHROME)

    # Dumaloq bosim ko'rsatkichi (+Z)
    add_cyl_z(p, 0.0, 1.12, 0.13, 0.162, 0.11, CHROME, n=12)
    add_cyl_z(p, 0.0, 1.12, 0.162, 0.176, 0.092, WHITE, n=12)
    add_box(p, 0.022, 1.135, 0.184, 0.065, 0.010, 0.008, CRIMSON, rz=0.55)

    # Boshqaruv tugmalari paneli
    add_box_bounds(p, -0.10, 0.10, 0.78, 0.90, 0.13, 0.15, METAL_DK)
    add_box_bounds(p, -0.07, -0.02, 0.815, 0.865, 0.15, 0.162, EV_GRN)
    add_box_bounds(p, 0.02, 0.07, 0.815, 0.865, 0.15, 0.162, CRIMSON)

    # Yon ilgak va o'ralgan qora shlang (x<=0.25)
    add_box_bounds(p, 0.16, 0.22, 0.92, 0.96, -0.03, 0.03, METAL_LT)
    hose_pts = []
    for i in range(9):
        a = i * math.pi * 0.5
        hx = 0.20 + 0.025 * math.sin(a)
        hy = 0.78 + 0.16 * math.cos(a)
        hz = -0.05 + 0.10 * (i / 8.0)
        hose_pts.append((hx, hy, hz))
    add_tube_path(p, hose_pts, 0.014, DARK_BLK, n=5)
    # Shlang uchi
    add_rod(p, (0.20, 0.78, 0.05), (0.215, 0.55, 0.06), 0.014, 0.012, DARK_BLK, n=5)

    return p


def build_ot_ochirgich():
    """Qizil stendda ikkita o't o'chirgich (0.50 x 1.10 x 0.30)."""
    p = Part('ot_ochirgich')

    # Qizil metall stend (0.50 x 1.10 x 0.30)
    add_box_bounds(p, -0.25, 0.25, 0.00, 0.04, -0.15, 0.15, CRIMSON_DK)
    add_box_bounds(p, -0.24, 0.24, 0.04, 1.05, -0.14, -0.09, CRIMSON, side_col=CRIMSON_DK)
    add_box_bounds(p, -0.25, 0.25, 1.05, 1.10, -0.15, -0.04, CRIMSON_DK)
    # Oq belgi paneli (yozuvsiz)
    add_box_bounds(p, -0.16, 0.16, 0.86, 1.00, -0.09, -0.075, WHITE)

    # Ikkita qizil o't o'chirgich ballon (z-fight va ortiqcha tris yo'q)
    for sx in (-0.125, 0.125):
        # Ballon tanasi, oq halqa va yelkasi bitta lathe shaklida
        add_lathe_closed(p, sx, 0.03, [
            (0.04, 0.088, CRIMSON),
            (0.34, 0.088, WHITE),
            (0.44, 0.088, CRIMSON),
            (0.60, 0.088, CRIMSON_DK),
            (0.68, 0.032, CRIMSON_DK),
        ], n=10, bot_col=CRIMSON_DK, top_col=CRIMSON_DK)
        # Jez ventil va qora bosish dastasi
        add_cyl_y(p, sx, 0.68, 0.73, 0.03, 0.022, 0.020, GOLD, n=6)
        add_box_bounds(p, sx - 0.055, sx + 0.015, 0.73, 0.755, 0.015, 0.045, DARK_BLK)
        # Shlang va karnaycha (yonginasida)
        add_rod(p, (sx + 0.02, 0.70, 0.03), (sx + 0.095, 0.56, 0.07), 0.010, 0.010, DARK_BLK, n=5)
        add_rod(p, (sx + 0.095, 0.56, 0.07), (sx + 0.095, 0.36, 0.08), 0.012, 0.020, DARK_BLK, n=6)

    return p


# =====================================================================
# PREVIEW CHIQARISH (faqat export/ papkaga, commit qilinmaydi)
# =====================================================================
def render_yoqilgi_previews(all_parts, specs, out_path):
    import numpy as np
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.76, 0.81, 0.87, 1.0)

    mat_vc = _make_cull_mat('vc', emission=False)

    for rot, energy in (((0.85, 0.22, 0.55), 2.0), ((1.05, -0.25, -2.35), 1.0)):
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        sun.data.energy = energy
        sun.rotation_euler = rot
        sc.collection.objects.link(sun)

    gm = bpy.data.meshes.new('_ground')
    gm.from_pydata([(-8, -8, -0.002), (8, -8, -0.002), (8, 8, -0.002), (-8, 8, -0.002)], [], [(0, 1, 2, 3)])
    gmat = bpy.data.materials.new('_gmat')
    gmat.use_nodes = True
    gmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.68, 0.72, 0.75, 1.0)
    gmat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    gm.materials.append(gmat)
    sc.collection.objects.link(bpy.data.objects.new('_ground', gm))

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 38
    cam.data.clip_end = 50
    sc.collection.objects.link(cam)
    sc.camera = cam

    def aim(pos_glb, tgt_glb):
        p, t = PT(*pos_glb), PT(*tgt_glb)
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()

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

    CW, CH = 320, 260
    rows = len(specs)
    sheet = np.ones((rows * CH, CW * 2, 4), np.float32)
    tmp_fp = os.path.join(os.path.dirname(out_path), '_tmp_yoqilgi.png')

    for ri, (name, _, tgt, _, _) in enumerate(specs):
        o = all_parts[name].to_object(name=f'_p_{name}')
        o.data.materials.append(mat_vc)
        mx_d = max(tgt[0], tgt[1], tgt[2])
        dist = max(0.55, mx_d * 2.05)
        cy = tgt[1] * 0.50

        views = [
            (0.0, cy + dist * 0.14, dist),
            (dist, cy + dist * 0.14, 0.0),
        ]
        yr = (rows - 1 - ri) * CH
        for ci, pos in enumerate(views):
            aim(pos, (0.0, cy, 0.0))
            sheet[yr:yr + CH, ci * CW:(ci + 1) * CW] = snap(CW, CH, tmp_fp)

        dm = o.data
        bpy.data.objects.remove(o)
        if dm and dm.users == 0:
            bpy.data.meshes.remove(dm)

    _save_img(sheet, CW * 2, rows * CH, out_path)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # (name, builder, target_xyz, flags, tri_limit)
    specs = [
        # 1-qism: ko'cha jihozlari
        ('kolonka', build_kolonka, (1.00, 1.85, 0.80), '', 900),
        ('tok_ustuni', build_tok_ustuni, (0.60, 1.70, 0.40), '', 600),
        ('pistolet', build_pistolet, (0.08, 0.24, 0.30), '', 300),
        ('tok_vilkasi', build_tok_vilkasi, (0.10, 0.16, 0.26), '', 250),
        ('shina_pompasi', build_shina_pompasi, (0.50, 1.40, 0.40), '', 400),
        ('ot_ochirgich', build_ot_ochirgich, (0.50, 1.10, 0.30), '', 400),
    ]

    all_parts = {}
    ordered = []
    build_errs = []
    for name, fn, tgt, flags, limit in specs:
        part = fn()
        grp = [part]
        ordered.append(part)
        all_parts[name] = part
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
    size_bytes = os.path.getsize(OUT)
    size_kb = size_bytes / 1024.0
    print(f'SIZE {OUT}: {size_bytes} bytes ({size_kb:.1f} KB)')

    rep_dir = os.path.join(ROOT, 'export')
    os.makedirs(rep_dir, exist_ok=True)
    with open(os.path.join(rep_dir, 'yoqilgi_tekshiruv.txt'), 'w', encoding='utf-8') as f:
        f.write(report + f'\nSIZE: {size_bytes} bytes ({size_kb:.1f} KB)\n')

    render_yoqilgi_previews(all_parts, specs, os.path.join(rep_dir, 'yoqilgi_preview_1.png'))


if __name__ == '__main__':
    main()
