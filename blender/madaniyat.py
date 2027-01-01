# Andijon RP - Teatr, kino, muzey, kutubxona va vokzal ichki jihozlari (madaniyat.glb)
# Ishga tushirish:
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P blender/madaniyat.py
# Natija: public/models/madaniyat.glb (Y tepaga, oldi +Z, faqat POSITION, NORMAL, COLOR_0)
import math, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shifoxona import *
from shifoxona import _make_cull_mat, _save_img

OUT = os.path.join(ROOT, 'public', 'models', 'madaniyat.glb')

# =====================================================================
# RANGLAR PALITRASI
# =====================================================================
VELVET = C(0x7c1824)
VELVET_LT = C(0x9a2432)
VELVET_DK = C(0x521018)

WALNUT = C(0x6e472b)
WALNUT_LT = C(0x885b3a)
WALNUT_DK = C(0x4c2f1b)

GOLD = C(0xd4a838)
GOLD_DK = C(0xa67e20)

NAVY = C(0x1b3b6f)
NAVY_LT = C(0x2c5698)
NAVY_DK = C(0x12274a)

METAL = C(0x68727c)
METAL_LT = C(0x96a0aa)
METAL_DK = C(0x3a4048)
CHROME = C(0xc2ccd4)

DARK_BLK = C(0x1d2026)
WHITE = C(0xf0f2f4)
SCREEN_WHT = C(0xf4f5f7)
PAPER = C(0xeadcc0)
POPCORN = C(0xf2d479)
POPCORN_LT = C(0xfaf0c4)
RISHTON_BLUE = C(0x1654a8)
RISHTON_TURQ = C(0x1f9cb0)
LAMP_GRN = C(0x1b7a42)
LAMP_GRN_LT = C(0x2c9e58)
SKIN = C(0xe0b48c)
CRIMSON = C(0xb42028)
CRIMSON_DK = C(0x7d141b)


# =====================================================================
# 1-QISM: TEATR VA KINO
# =====================================================================
def build_kreslo_qator():
    """Uchta yonma-yon qizil baxmal kino/teatr kreslosi (1.80 x 1.00 x 0.70)."""
    p = Part('kreslo_qator')

    # 4 ta metall yon tayanch va yong'oq tirsak qo'ygichlar
    arm_xs = (-0.87, -0.29, 0.29, 0.87)
    for ax in arm_xs:
        # Oyoq tagligi
        add_box_bounds(p, ax - 0.03, ax + 0.03, 0.00, 0.03, -0.29, 0.28, DARK_BLK)
        # Old va orqa metall ustunlar
        add_box_bounds(p, ax - 0.022, ax + 0.022, 0.03, 0.61, 0.14, 0.21, METAL_DK)
        add_box_bounds(p, ax - 0.022, ax + 0.022, 0.03, 0.61, -0.24, -0.17, METAL_DK)
        # Yon dekorativ panel (baxmal/metall)
        add_box_bounds(p, ax - 0.026, ax + 0.026, 0.26, 0.56, -0.17, 0.14, VELVET_DK, side_col=METAL_DK)
        # Tirsak qo'ygich (yog'och)
        add_box_bounds(p, ax - 0.03, ax + 0.03, 0.61, 0.65, -0.24, 0.26, WALNUT_LT, side_col=WALNUT_DK)

    # Pastki bog'lovchi metall to'sinlar (tirsaklar orasida z-fight bo'lmasin)
    for x0, x1 in ((-0.84, -0.32), (-0.26, 0.26), (0.32, 0.84)):
        add_box_bounds(p, x0, x1, 0.30, 0.35, -0.06, 0.04, METAL_DK)

    # 3 ta ochiq qizil baxmal o'rindiq (y=0.45) va qiya suyanchiq (y=0.45..1.00)
    seat_spans = ((-0.83, -0.33), (-0.25, 0.25), (0.33, 0.83))
    back_yz = [
        (0.41, -0.24),
        (0.41, -0.15),
        (0.95, -0.26),
        (1.00, -0.28),
        (1.00, -0.35),
        (0.94, -0.35),
    ]
    for sx0, sx1 in seat_spans:
        cx = 0.5 * (sx0 + sx1)
        sw = sx1 - sx0
        # O'rindiq osti yog'och qoplamasi
        add_box_bounds(p, sx0 + 0.01, sx1 - 0.01, 0.35, 0.38, -0.16, 0.31, WALNUT_DK)
        # Yumshoq qizil baxmal o'rindiq (ustki sathi aniq 0.45 m)
        add_chamfer_box(p, cx, 0.415, 0.095, sw, 0.07, 0.51, 0.02, 0.015,
                        VELVET_LT, VELVET, VELVET_DK)
        # Qiya suyanchiq (y=0.41..1.00, z=-0.35..-0.15)
        add_prism_x(p, back_yz, sx0, sx1, VELVET, cap_col=VELVET_DK)
        # Suyanchiq tepa yog'och hoshiyasi va orqa yog'och panel
        add_box_bounds(p, sx0 + 0.02, sx1 - 0.02, 0.96, 1.00, -0.34, -0.29, WALNUT_DK)

    return p


def build_kino_ekran():
    """Qora ramkali katta kino ekrani, yuzi tekis oq (6.00 x 3.00 x 0.20)."""
    p = Part('kino_ekran')

    # Tashqi qora ramka (4 alohida qism, z-fight yo'q)
    add_box_bounds(p, -3.00, -2.86, 0.00, 3.00, -0.10, 0.10, DARK_BLK)
    add_box_bounds(p, 2.86, 3.00, 0.00, 3.00, -0.10, 0.10, DARK_BLK)
    add_box_bounds(p, -2.86, 2.86, 0.00, 0.14, -0.10, 0.10, DARK_BLK)
    add_box_bounds(p, -2.86, 2.86, 2.86, 3.00, -0.10, 0.10, DARK_BLK)

    # Ichki tekis oq ekran yuzasi (+Z tomonda)
    add_box_bounds(p, -2.86, 2.86, 0.14, 2.86, -0.06, 0.06, DARK_BLK,
                   front_col=SCREEN_WHT)

    return p


def build_sahna_pardasi():
    """Buklangan qizil sahna pardasi, pastida tilla hoshiya (1.50 x 3.60 x 0.35)."""
    p = Part('sahna_pardasi')

    # Tepa metall karniz va 5 ta halqa
    add_box_bounds(p, -0.75, 0.75, 3.53, 3.60, -0.04, 0.04, METAL_DK, top_col=METAL)
    for rx in (-0.64, -0.32, 0.0, 0.32, 0.64):
        add_box_bounds(p, rx - 0.025, rx + 0.025, 3.49, 3.53, -0.045, 0.045, GOLD_DK)

    # Buklangan mato (add_shell_grid)
    y_rows = [0.00, 0.16, 1.25, 2.38, 3.52]
    nr = len(y_rows)
    nc = 13
    half_t = 0.018
    amp = 0.157  # 0.157 + 0.018 = 0.175 -> Z kengligi aniq 0.350 m
    grid_f, grid_b, col_grid = [], [], []
    for r, y in enumerate(y_rows):
        rf, rb = [], []
        taper = 1.0 if r < nr - 1 else 0.78
        for c in range(nc):
            u = c / float(nc - 1)
            x = -0.75 + u * 1.50
            z = amp * taper * math.sin(u * math.pi * 6.0)
            rf.append((x, y, z + half_t))
            rb.append((x, y, z - half_t))
        grid_f.append(rf)
        grid_b.append(rb)
        if r < nr - 1:
            row_cols = []
            for c in range(nc - 1):
                if r == 0:
                    row_cols.append(GOLD if c % 2 == 0 else GOLD_DK)
                else:
                    row_cols.append(VELVET_LT if c % 2 == 0 else VELVET_DK)
            col_grid.append(row_cols)

    add_shell_grid(p, grid_f, grid_b, col_grid, col_grid, VELVET_DK)

    return p


def build_sahna_chirogi():
    """Sahna projektori, tutqichi bilan, oldi va pastga qaraydi (0.40 x 0.50 x 0.45)."""
    p = Part('sahna_chirogi')

    # U-simon tutqich (tepasi y=0.50, eni x=-0.20..0.20)
    add_box_bounds(p, -0.20, -0.17, 0.22, 0.445, -0.04, 0.01, METAL_DK)
    add_box_bounds(p, 0.17, 0.20, 0.22, 0.445, -0.04, 0.01, METAL_DK)
    add_box_bounds(p, -0.17, 0.17, 0.415, 0.45, -0.04, 0.01, METAL)
    add_cyl_y(p, 0.0, 0.45, 0.50, -0.015, 0.032, 0.032, METAL_DK, n=6)
    # Yon mahkamlash o'qlari va tugmalari (korpusga aniq ulanadi)
    for sx in (-1.0, 1.0):
        px0, px1 = sorted((sx * 0.09, sx * 0.17))
        add_box_bounds(p, px0, px1, 0.235, 0.28, -0.035, 0.005, GOLD_DK)

    # Projektor korpusi (oldinga +Z va pastga -Y qaraydi)
    add_rod(p, (0.0, 0.34, -0.145), (0.0, 0.165, 0.095), 0.102, 0.114, DARK_BLK, n=8, cap_col=METAL_DK)
    # Orqa radiator qopqog'i (min z = -0.225)
    add_rod(p, (0.0, 0.365, -0.18), (0.0, 0.33, -0.135), 0.075, 0.096, METAL_DK, n=8)
    add_box_bounds(p, -0.06, 0.06, 0.32, 0.41, -0.225, -0.185, METAL)

    # Linza halqasi va linza (oldinga va pastga qaraydi)
    add_rod(p, (0.0, 0.165, 0.095), (0.0, 0.14, 0.13), 0.110, 0.110, METAL_LT, n=8, cap_col=WHITE)

    # 4 ta parda-qanotcha (barn doors, min y=0.00, max z=0.225)
    add_box_bounds(p, -0.095, 0.095, 0.00, 0.025, 0.085, 0.175, DARK_BLK)
    add_box(p, 0.0, 0.245, 0.185, 0.18, 0.028, 0.08, DARK_BLK, rx=-0.32)
    add_box(p, -0.12, 0.13, 0.155, 0.022, 0.16, 0.105, DARK_BLK, ry=-0.28)
    add_box(p, 0.12, 0.13, 0.155, 0.022, 0.16, 0.105, DARK_BLK, ry=0.28)

    return p


def build_popkorn_apparati():
    """G'ildirakli qizil popkorn apparati, shisha o'rni BO'SH (0.70 x 1.70 x 0.55)."""
    p = Part('popkorn_apparati')

    # Pastki qizil korpus (aravacha)
    add_box_bounds(p, -0.22, 0.29, 0.20, 0.90, -0.23, 0.23, CRIMSON,
                   side_col=CRIMSON_DK, back_col=CRIMSON_DK)
    # Old dekorativ tilla ramka va eshik paneli
    add_box_bounds(p, -0.16, 0.23, 0.28, 0.82, 0.23, 0.245, GOLD, side_col=GOLD_DK)
    add_box_bounds(p, -0.12, 0.19, 0.32, 0.78, 0.245, 0.258, CRIMSON_DK)

    # Chapda 2 ta katta g'ildirak (z bo'ylab o'q -> X bo'ylab yuradi, y=0..0.36)
    for sz in (-0.247, 0.247):
        add_cyl_z(p, -0.17, 0.18, sz - 0.025, sz + 0.025, 0.18, DARK_BLK, n=10, cap_col=GOLD)
        add_cyl_z(p, -0.17, 0.18, sz - 0.028, sz + 0.028, 0.035, GOLD_DK, n=6)

    # O'ngda 2 ta oyoq (y=0..0.20)
    for sz in (-0.19, 0.19):
        add_cyl_y(p, 0.22, 0.00, 0.04, sz, 0.032, 0.032, DARK_BLK, n=6)
        add_cyl_y(p, 0.22, 0.04, 0.20, sz, 0.022, 0.022, METAL_DK, n=6)

    # O'ng itarish tutqichi (max x = 0.35)
    for sz in (-0.17, 0.17):
        add_box_bounds(p, 0.29, 0.34, 0.83, 0.86, sz - 0.015, sz + 0.015, GOLD_DK)
    add_box_bounds(p, 0.33, 0.35, 0.825, 0.865, -0.19, 0.19, GOLD)

    # Peshtaxta / vitrina tagligi (min x = -0.35? Chap g'ildirak -0.35!)
    add_box_bounds(p, -0.25, 0.31, 0.90, 0.94, -0.25, 0.25, METAL_LT,
                   top_col=GOLD, side_col=GOLD_DK)

    # Tepada 4 ta burchak ustuncha (shisha o'rni BO'SH!)
    for sx in (-0.23, 0.27):
        for sz in (-0.225, 0.225):
            add_box_bounds(p, sx - 0.018, sx + 0.018, 0.94, 1.52, sz - 0.018, sz + 0.018, GOLD_DK)

    # Ichki popkorn uyumi
    add_box_bounds(p, -0.18, 0.22, 0.94, 1.03, -0.18, 0.18, POPCORN, top_col=POPCORN_LT)
    add_box_bounds(p, -0.14, 0.18, 1.03, 1.11, -0.14, 0.14, POPCORN_LT, side_col=POPCORN)
    add_box_bounds(p, -0.09, 0.11, 1.11, 1.16, -0.08, 0.09, POPCORN)
    # Osilgan qozoncha
    add_cyl_y(p, 0.02, 1.41, 1.52, 0.0, 0.022, 0.022, CHROME, n=6)
    add_cyl_y(p, 0.02, 1.26, 1.41, 0.0, 0.105, 0.115, CHROME, n=8, cap_bot=METAL_DK)
    add_cyl_y(p, 0.02, 1.38, 1.43, 0.0, 0.118, 0.118, GOLD, n=8)

    # Tepada qizil-tillarang soyabon tom (y=1.52..1.70)
    add_box_bounds(p, -0.26, 0.32, 1.52, 1.59, -0.26, 0.26, CRIMSON, side_col=GOLD)
    add_box_bounds(p, -0.23, 0.29, 1.59, 1.65, -0.23, 0.23, CRIMSON_DK)
    add_box_bounds(p, -0.19, 0.25, 1.65, 1.70, -0.19, 0.19, GOLD, top_col=CRIMSON)

    return p


def build_qogirchoq():
    """Iplarga osilgan do'ppi va to'nli qo'g'irchoq (0.40 x 0.80 x 0.20)."""
    p = Part('qogirchoq')

    # Tepa yog'och xoch-ushlagich (y=0.76..0.80, x=-0.20..0.20, z=-0.10..0.10)
    add_box_bounds(p, -0.20, 0.20, 0.77, 0.80, -0.015, 0.015, WALNUT_LT, side_col=WALNUT_DK)
    add_box_bounds(p, -0.015, 0.015, 0.76, 0.79, -0.10, 0.10, WALNUT, side_col=WALNUT_DK)

    # Iplar
    add_rod(p, (0.0, 0.54, 0.0), (0.0, 0.77, 0.0), 0.0035, 0.0035, METAL_LT, n=4)
    add_rod(p, (-0.16, 0.31, 0.02), (-0.18, 0.77, 0.0), 0.003, 0.003, METAL_LT, n=4)
    add_rod(p, (0.16, 0.31, 0.02), (0.18, 0.77, 0.0), 0.003, 0.003, METAL_LT, n=4)
    add_rod(p, (-0.055, 0.16, 0.03), (0.0, 0.76, 0.085), 0.003, 0.003, METAL_LT, n=4)
    add_rod(p, (0.055, 0.16, 0.03), (0.0, 0.76, -0.085), 0.003, 0.003, METAL_LT, n=4)

    # Etiklar (y=0.00..0.055)
    for sx in (-0.055, 0.055):
        add_box_bounds(p, sx - 0.026, sx + 0.026, 0.00, 0.055, -0.03, 0.055, DARK_BLK)
        add_cyl_y(p, sx, 0.055, 0.17, 0.0, 0.024, 0.026, WHITE, n=6)

    # Milliy to'n (ko'k/tilla hoshiyali) va qizil belbog'
    add_lathe_closed(p, 0.0, 0.0, [
        (0.16, 0.095, GOLD),
        (0.19, 0.092, NAVY),
        (0.28, 0.072, NAVY_LT),
        (0.32, 0.068, VELVET),
        (0.41, 0.075, NAVY),
    ], n=8, bot_col=DARK_BLK, top_col=NAVY_DK)
    # To'n oldindagi tilla yoqa chizig'i
    add_box_bounds(p, -0.015, 0.015, 0.19, 0.41, 0.068, 0.086, GOLD)

    # Yenglar va qo'llar
    for sx in (-1.0, 1.0):
        add_rod(p, (sx * 0.06, 0.37, 0.0), (sx * 0.16, 0.30, 0.02), 0.030, 0.024, NAVY_LT, n=6)
        add_box_bounds(p, sx * 0.16 - 0.018, sx * 0.16 + 0.018, 0.275, 0.31, 0.005, 0.04, SKIN)

    # Bosh va yuz
    add_cyl_y(p, 0.0, 0.41, 0.43, 0.0, 0.028, 0.028, SKIN, n=6)
    add_chamfer_box(p, 0.0, 0.47, 0.0, 0.095, 0.095, 0.095, 0.018, 0.018, SKIN, SKIN, SKIN)
    # Ko'zlar
    add_box_bounds(p, -0.028, -0.012, 0.472, 0.484, 0.048, 0.056, DARK_BLK)
    add_box_bounds(p, 0.012, 0.028, 0.472, 0.484, 0.048, 0.056, DARK_BLK)

    # Do'ppi (qora + oq naqsh chizig'i)
    add_box_bounds(p, -0.052, 0.052, 0.505, 0.532, -0.052, 0.052, DARK_BLK)
    add_box_bounds(p, -0.054, 0.054, 0.508, 0.520, 0.052, 0.058, WHITE)
    add_box_bounds(p, -0.042, 0.042, 0.532, 0.558, -0.042, 0.042, DARK_BLK)

    return p


# =====================================================================
# PREVIEW CHIQARISH (faqat export/ papkaga, commit qilinmaydi)
# =====================================================================
def render_madaniyat_previews(all_parts, specs, out_path):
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
    gm.from_pydata([(-10, -10, -0.002), (10, -10, -0.002), (10, 10, -0.002), (-10, 10, -0.002)], [], [(0, 1, 2, 3)])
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
    tmp_fp = os.path.join(os.path.dirname(out_path), '_tmp_madaniyat.png')

    for ri, (name, _, tgt, _, _) in enumerate(specs):
        o = all_parts[name].to_object(name=f'_p_{name}')
        o.data.materials.append(mat_vc)
        mx_d = max(tgt[0], tgt[1], tgt[2])
        dist = max(1.1, mx_d * 1.95)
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
        # 1-qism: teatr va kino
        ('kreslo_qator', build_kreslo_qator, (1.80, 1.00, 0.70), '', 700),
        ('kino_ekran', build_kino_ekran, (6.00, 3.00, 0.20), '', 100),
        ('sahna_pardasi', build_sahna_pardasi, (1.50, 3.60, 0.35), '', 500),
        ('sahna_chirogi', build_sahna_chirogi, (0.40, 0.50, 0.45), '', 250),
        ('popkorn_apparati', build_popkorn_apparati, (0.70, 1.70, 0.55), '', 500),
        ('qogirchoq', build_qogirchoq, (0.40, 0.80, 0.20), '', 500),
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
    with open(os.path.join(rep_dir, 'madaniyat_tekshiruv.txt'), 'w', encoding='utf-8') as f:
        f.write(report + f'\nSIZE: {size_bytes} bytes ({size_kb:.1f} KB)\n')

    render_madaniyat_previews(all_parts, specs, os.path.join(rep_dir, 'madaniyat_preview_1.png'))


if __name__ == '__main__':
    main()
