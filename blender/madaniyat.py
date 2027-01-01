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
# 2-QISM: MUZEY VA KUTUBXONA
# =====================================================================
def build_vitrina_muzey():
    """Yog'och oyoqli eksponat vitrinasi, shisha o'rni BO'SH (1.20 x 1.10 x 0.60)."""
    p = Part('vitrina_muzey')

    # 4 ta yog'och oyoq va pastki bog'lamlar
    for sx in (-0.54, 0.54):
        for sz in (-0.24, 0.24):
            add_box_bounds(p, sx - 0.03, sx + 0.03, 0.00, 0.72, sz - 0.03, sz + 0.03, WALNUT_DK)
    add_box_bounds(p, -0.51, 0.51, 0.18, 0.22, -0.255, -0.225, WALNUT_DK)
    add_box_bounds(p, -0.51, 0.51, 0.18, 0.22, 0.225, 0.255, WALNUT_DK)
    add_box_bounds(p, -0.555, -0.525, 0.18, 0.22, -0.21, 0.21, WALNUT_DK)
    add_box_bounds(p, 0.525, 0.555, 0.18, 0.22, -0.21, 0.21, WALNUT_DK)

    # Supa korpusi va ichki baxmal yuzasi (ustki sath aniq y=0.80 m)
    add_box_bounds(p, -0.60, 0.60, 0.72, 0.79, -0.30, 0.30, WALNUT,
                   top_col=WALNUT_LT, side_col=WALNUT_DK)
    add_box_bounds(p, -0.56, 0.56, 0.79, 0.80, -0.26, 0.26, VELVET, side_col=GOLD_DK)

    # Yuqori ingichka metall/yog'och ramka (shisha o'rni BO'SH!)
    for sx in (-0.585, 0.585):
        for sz in (-0.285, 0.285):
            add_box_bounds(p, sx - 0.015, sx + 0.015, 0.79, 1.075, sz - 0.015, sz + 0.015, GOLD_DK)
    add_box_bounds(p, -0.60, 0.60, 1.075, 1.10, -0.30, -0.27, GOLD_DK)
    add_box_bounds(p, -0.60, 0.60, 1.075, 1.10, 0.27, 0.30, GOLD_DK)
    add_box_bounds(p, -0.60, -0.57, 1.075, 1.10, -0.27, 0.27, GOLD_DK)
    add_box_bounds(p, 0.57, 0.60, 1.075, 1.10, -0.27, 0.27, GOLD_DK)

    return p


def build_eksponat_koza():
    """Rishton uslubidagi ko'k-oq sopol ko'za (0.34 x 0.50 x 0.34)."""
    p = Part('eksponat_koza')

    profile = [
        (0.00, 0.095, NAVY_DK),
        (0.03, 0.088, RISHTON_BLUE),
        (0.08, 0.125, WHITE),
        (0.15, 0.165, RISHTON_BLUE),
        (0.22, 0.170, RISHTON_TURQ),
        (0.27, 0.155, WHITE),
        (0.32, 0.120, RISHTON_BLUE),
        (0.37, 0.068, WHITE),
        (0.42, 0.056, RISHTON_TURQ),
        (0.46, 0.066, RISHTON_BLUE),
        (0.49, 0.082, WHITE),
        (0.50, 0.076, NAVY_DK),
    ]
    add_lathe_closed(p, 0.0, 0.0, profile, n=14, bot_col=NAVY_DK, top_col=NAVY_DK)

    return p


def build_eksponat_qilich():
    """Yog'och taglikdagi egri qilich, qini yonida (0.90 x 0.25 x 0.20)."""
    p = Part('eksponat_qilich')

    # Yog'och taglik va ustki qatlam
    add_box_bounds(p, -0.45, 0.45, 0.00, 0.04, -0.10, 0.10, WALNUT_DK)
    add_box_bounds(p, -0.42, 0.42, 0.04, 0.06, -0.08, 0.08, VELVET_DK)

    # Ikki tirgak (orqa tarafda qilichni ushlab turadi)
    for tx, th in ((-0.26, 0.13), (0.20, 0.125)):
        add_box_bounds(p, tx - 0.015, tx + 0.015, 0.06, th, -0.045, -0.015, WALNUT_LT)

    # Egri po'lat tig' (extruded along Z, tabiiy egilgan uch y=0.25)
    blade_xy = [
        (-0.24, 0.125),
        (-0.08, 0.108),
        (0.10, 0.108),
        (0.27, 0.136),
        (0.40, 0.195),
        (0.44, 0.250),
        (0.39, 0.232),
        (0.26, 0.172),
        (0.10, 0.145),
        (-0.08, 0.145),
        (-0.24, 0.158),
    ]
    add_extruded_poly_z(p, blade_xy, -0.036, -0.024, CHROME, col_side=METAL_LT, col_back=CHROME)

    # Tillarang xoch-soqchi va dasta (min x = -0.44)
    add_box_bounds(p, -0.255, -0.23, 0.105, 0.185, -0.052, -0.008, GOLD)
    add_rod(p, (-0.25, 0.142, -0.03), (-0.41, 0.198, -0.03), 0.016, 0.015, WALNUT_DK, n=6)
    add_cyl_x(p, -0.415, 0.206, -0.03, 0.024, 0.028, GOLD, n=8)

    # Qini (oldinda taglik ustida yotadi)
    scab_xy = [
        (-0.34, 0.06),
        (0.32, 0.06),
        (0.38, 0.085),
        (0.36, 0.10),
        (0.16, 0.088),
        (-0.34, 0.092),
    ]
    add_extruded_poly_z(p, scab_xy, 0.028, 0.058, VELVET_DK, col_side=DARK_BLK, col_back=VELVET_DK)
    for bx in (-0.30, 0.02, 0.30):
        add_box_bounds(p, bx - 0.016, bx + 0.016, 0.06, 0.095, 0.024, 0.062, GOLD)

    return p


def build_eksponat_kitob():
    """Taglikda ochiq turgan qadimiy qo'lyozma (0.45 x 0.22 x 0.35)."""
    p = Part('eksponat_kitob')

    # Yog'och taglik va qiya lavh
    add_box_bounds(p, -0.20, 0.20, 0.00, 0.03, -0.175, 0.175, WALNUT_DK)
    wedge_yz = [
        (0.03, -0.16),
        (0.03, 0.16),
        (0.06, 0.16),
        (0.20, -0.15),
        (0.20, -0.16),
    ]
    add_prism_x(p, wedge_yz, -0.17, 0.17, WALNUT, cap_col=WALNUT_DK)

    # Qiya muqova (aniq x=-0.225..0.225, balandligi ~0.22)
    rx = 0.42
    add_box(p, 0.0, 0.136, 0.00, 0.45, 0.018, 0.29, VELVET_DK, rx=rx, side_col=GOLD_DK)
    # Chap va o'ng ochiq sarg'ish sahifalar
    add_box(p, -0.105, 0.152, 0.004, 0.20, 0.020, 0.265, PAPER, rx=rx, rz=-0.05)
    add_box(p, 0.105, 0.152, 0.004, 0.20, 0.020, 0.265, PAPER, rx=rx, rz=0.05)
    # O'rta bukilish va qizil xatcho'p
    add_box(p, 0.0, 0.148, 0.003, 0.022, 0.022, 0.268, GOLD_DK, rx=rx)
    add_box(p, 0.0, 0.088, 0.138, 0.016, 0.008, 0.072, CRIMSON, rx=rx + 0.25)

    return p


def build_eksponat_parovoz():
    """Taglikdagi eski parovoz maketi, uzunligi X bo'ylab (1.60 x 0.62 x 0.40)."""
    p = Part('eksponat_parovoz')

    # Yog'och taglik va jez lavha
    add_box_bounds(p, -0.80, 0.80, 0.00, 0.05, -0.20, 0.20, WALNUT_DK, top_col=WALNUT)
    add_box_bounds(p, -0.16, 0.16, 0.012, 0.038, 0.195, 0.20, GOLD)

    # Shpallari va ikkita rels
    for sx in (-0.65, -0.39, -0.13, 0.13, 0.39, 0.65):
        add_box_bounds(p, sx - 0.025, sx + 0.025, 0.05, 0.062, -0.15, 0.15, WALNUT_DK)
    for sz in (-0.11, 0.11):
        add_box_bounds(p, -0.76, 0.76, 0.062, 0.08, sz - 0.012, sz + 0.012, METAL_LT)

    # Shassi / rama
    add_box_bounds(p, -0.68, 0.68, 0.16, 0.22, -0.13, 0.13, DARK_BLK)
    # Old bufer balkasi va 2 bufer
    add_box_bounds(p, 0.68, 0.72, 0.14, 0.23, -0.145, 0.145, CRIMSON)
    for sz in (-0.09, 0.09):
        add_cyl_x(p, 0.735, 0.185, sz, 0.018, 0.03, METAL_LT, n=6)

    # 3 juft katta qizil g'ildirak (z o'qi -> X bo'ylab yuradi)
    for wx in (-0.10, 0.15, 0.40):
        for sz in (-0.135, 0.135):
            add_cyl_z(p, wx, 0.155, sz - 0.016, sz + 0.016, 0.075, CRIMSON, n=8, cap_col=CRIMSON_DK)
            add_cyl_z(p, wx, 0.155, sz - 0.019, sz + 0.019, 0.020, GOLD, n=6)
    # Old kichik g'ildirak va orqa kabina osti g'ildiragi
    for wx, r, wy in ((0.60, 0.045, 0.125), (-0.54, 0.055, 0.135)):
        for sz in (-0.135, 0.135):
            add_cyl_z(p, wx, wy, sz - 0.016, sz + 0.016, r, CRIMSON, n=8, cap_col=CRIMSON_DK)

    # Shatunlar (g'ildiraklarni bog'lovchi po'lat tayoqlar)
    for sz in (-0.162, 0.162):
        add_box_bounds(p, -0.12, 0.42, 0.142, 0.162, sz - 0.008, sz + 0.008, CHROME)

    # Qora qozon (X bo'ylab) va 2 ta tilla halqa
    add_cyl_x(p, 0.19, 0.34, 0.0, 0.122, 0.78, DARK_BLK, n=12, cap_col=METAL_DK)
    for bx in (0.04, 0.32):
        add_cyl_x(p, bx, 0.34, 0.0, 0.127, 0.020, GOLD, n=10)
    # Old proyektor chirog'i
    add_cyl_x(p, 0.59, 0.36, 0.0, 0.036, 0.04, GOLD_DK, n=6, cap_col=WHITE)

    # Mo'ri (max y = 0.62)
    add_cyl_y(p, 0.46, 0.44, 0.585, 0.0, 0.038, 0.048, DARK_BLK, n=8)
    add_cyl_y(p, 0.46, 0.585, 0.62, 0.0, 0.058, 0.064, GOLD_DK, n=8)
    # Bug' gumbazi
    add_cyl_y(p, 0.16, 0.44, 0.535, 0.0, 0.062, 0.050, GOLD, n=8)

    # Kabina va tomi
    add_box_bounds(p, -0.62, -0.20, 0.22, 0.545, -0.145, 0.145, DARK_BLK, side_col=VELVET_DK)
    add_box_bounds(p, -0.56, -0.28, 0.37, 0.49, -0.152, 0.152, METAL_LT)
    add_box_bounds(p, -0.66, -0.16, 0.545, 0.578, -0.17, 0.17, DARK_BLK, top_col=METAL_DK)

    return p


def build_arqon_tosiq():
    """Ikkita tilla ustuncha va orasida osilgan qizil arqon (1.50 x 0.95 x 0.32)."""
    p = Part('arqon_tosiq')

    for sx in (-0.59, 0.59):
        # Taglik (n=8 -> X=-0.75..0.75 = 1.50, Z=-0.16..0.16 = 0.32)
        add_cyl_y(p, sx, 0.00, 0.04, 0.0, 0.16, 0.145, GOLD_DK, n=8)
        add_cyl_y(p, sx, 0.04, 0.08, 0.0, 0.095, 0.042, GOLD, n=6)
        # Ustuncha
        add_cyl_y(p, sx, 0.08, 0.86, 0.0, 0.025, 0.025, GOLD, n=6)
        # Arqon ilgak halqasi
        add_box_bounds(p, sx - 0.036, sx + 0.036, 0.79, 0.835, -0.036, 0.036, GOLD_DK)
        # Sharcha uchi (max y = 0.95)
        add_lathe_closed(p, sx, 0.0, [
            (0.86, 0.025, GOLD_DK),
            (0.905, 0.046, GOLD),
            (0.95, 0.018, GOLD_DK),
        ], n=6)

    # Osilgan qizil baxmal arqon
    pts = []
    steps = 6
    for i in range(steps + 1):
        u = i / float(steps)
        x = -0.56 + u * 1.12
        sag = 0.24 * (1.0 - (2.0 * u - 1.0) ** 2)
        pts.append((x, 0.81 - sag, 0.0))
    add_tube_path(p, pts, 0.022, VELVET, n=5, cap_col=GOLD_DK)

    return p


def build_kitob_javoni():
    """Kutubxona javoni, 5 qator rangli kitob (1.20 x 2.20 x 0.40)."""
    p = Part('kitob_javoni')

    # Taglik, yonlar, orqa panel va tepa karniz
    add_box_bounds(p, -0.58, 0.58, 0.00, 0.08, -0.19, 0.18, WALNUT_DK)
    add_box_bounds(p, -0.60, -0.56, 0.08, 2.14, -0.20, 0.19, WALNUT_DK)
    add_box_bounds(p, 0.56, 0.60, 0.08, 2.14, -0.20, 0.19, WALNUT_DK)
    add_box_bounds(p, -0.56, 0.56, 0.08, 2.14, -0.20, -0.175, WALNUT)
    add_box_bounds(p, -0.60, 0.60, 2.14, 2.20, -0.20, 0.20, WALNUT_LT, side_col=WALNUT_DK)

    # 5 ta tokcha (5 qator kitob uchun)
    shelf_ys = (0.08, 0.49, 0.90, 1.31, 1.72)
    for sy in shelf_ys:
        add_box_bounds(p, -0.56, 0.56, sy, sy + 0.03, -0.175, 0.18, WALNUT)

    # 5 qator rangli kitob bloklari (har tokchada 9 ta -> 540 tris)
    palette = [VELVET, NAVY, LAMP_GRN, GOLD_DK, CRIMSON, NAVY_LT, WALNUT_LT, VELVET_DK, RISHTON_BLUE]
    for si, sy in enumerate(shelf_ys):
        base_y = sy + 0.03
        x_cur = -0.54
        for bi in range(9):
            bw = 0.105 if (si + bi) % 3 != 0 else 0.125
            if x_cur + bw > 0.54:
                bw = 0.54 - x_cur
            bh = 0.27 + ((si * 3 + bi * 2) % 4) * 0.025
            bz1 = 0.11 + ((si + bi) % 3) * 0.02
            col = palette[(si * 2 + bi) % len(palette)]
            add_box_bounds(p, x_cur, x_cur + bw - 0.008, base_y, base_y + bh, -0.12, bz1, col)
            x_cur += bw

    return p


def build_oqish_stoli():
    """O'qish stoli: yashil qalpoqli chiroq va ochiq kitob (1.60 x 1.15 x 0.80)."""
    p = Part('oqish_stoli')

    # 4 ta yog'och oyoq va tsarga (bog'lam)
    for sx in (-0.72, 0.72):
        for sz in (-0.32, 0.32):
            add_box_bounds(p, sx - 0.03, sx + 0.03, 0.00, 0.72, sz - 0.03, sz + 0.03, WALNUT_DK)
    add_box_bounds(p, -0.69, 0.69, 0.63, 0.72, -0.34, -0.30, WALNUT_DK)
    add_box_bounds(p, -0.69, 0.69, 0.63, 0.72, 0.30, 0.34, WALNUT_DK)
    add_box_bounds(p, -0.74, -0.70, 0.63, 0.72, -0.29, 0.29, WALNUT_DK)
    add_box_bounds(p, 0.70, 0.74, 0.63, 0.72, -0.29, 0.29, WALNUT_DK)

    # Stol usti
    add_box_bounds(p, -0.80, 0.80, 0.72, 0.76, -0.40, 0.40, WALNUT,
                   top_col=WALNUT_LT, side_col=WALNUT_DK)

    # Yashil qalpoqli stol chirog'i (max y = 1.15)
    lx, lz = -0.45, -0.10
    add_cyl_y(p, lx, 0.76, 0.79, lz, 0.095, 0.080, GOLD_DK, n=8)
    add_cyl_y(p, lx, 0.79, 0.815, lz, 0.055, 0.042, GOLD, n=8)
    add_cyl_y(p, lx, 0.815, 1.07, lz, 0.015, 0.013, GOLD, n=6)
    add_box_bounds(p, lx - 0.14, lx + 0.14, 1.07, 1.10, lz - 0.075, lz + 0.075, LAMP_GRN, side_col=GOLD_DK)
    add_box_bounds(p, lx - 0.125, lx + 0.125, 1.10, 1.15, lz - 0.055, lz + 0.055, LAMP_GRN_LT, side_col=LAMP_GRN)
    # Lampochka nuri (oq bo'lak)
    add_box_bounds(p, lx - 0.05, lx + 0.05, 1.045, 1.07, lz - 0.03, lz + 0.03, WHITE)

    # Ochiq kitob (markaz-o'ngda)
    add_box_bounds(p, -0.06, 0.38, 0.76, 0.774, -0.04, 0.24, NAVY)
    add_box(p, 0.05, 0.785, 0.10, 0.205, 0.016, 0.25, PAPER, rz=-0.05)
    add_box(p, 0.27, 0.785, 0.10, 0.205, 0.016, 0.25, PAPER, rz=0.05)
    add_box_bounds(p, 0.15, 0.17, 0.774, 0.79, -0.02, 0.23, CRIMSON)

    # Yopiq kitoblar dastasi (o'ng orqada)
    add_box_bounds(p, 0.44, 0.68, 0.76, 0.795, -0.30, -0.08, VELVET)
    add_box_bounds(p, 0.46, 0.66, 0.795, 0.825, -0.28, -0.10, LAMP_GRN)

    return p


# =====================================================================
# 3-QISM: VOKZAL
# =====================================================================
def build_jadval_tablo():
    """Qatnov jadvali taxtasi: ingichka ramka, yuzi to'q ko'k (2.40 x 1.10 x 0.12)."""
    p = Part('jadval_tablo')

    # Ingichka metall ramka (4 alohida qism, z-fight yo'q)
    add_box_bounds(p, -1.20, -1.14, 0.00, 1.10, -0.06, 0.06, METAL_DK)
    add_box_bounds(p, 1.14, 1.20, 0.00, 1.10, -0.06, 0.06, METAL_DK)
    add_box_bounds(p, -1.14, 1.14, 0.00, 0.06, -0.06, 0.06, METAL_DK)
    add_box_bounds(p, -1.14, 1.14, 1.04, 1.10, -0.06, 0.06, METAL_DK)

    # Ichki tekis to'q ko'k yuz (+Z tomonda)
    add_box_bounds(p, -1.14, 1.14, 0.06, 1.04, -0.035, 0.035, METAL_DK,
                   front_col=NAVY_DK)

    return p


def build_bagaj_skaneri():
    """Yuk tekshiruv apparati: o'rtada tunnel, ikki yonida lenta (2.20 x 1.50 x 0.90)."""
    p = Part('bagaj_skaneri')

    # Markaziy tunnel korpusi pastki qismi (x=-0.52..0.52, y=0..0.64)
    add_box_bounds(p, -0.52, 0.52, 0.00, 0.06, -0.44, 0.44, METAL_DK)
    add_box_bounds(p, -0.52, 0.52, 0.06, 0.64, -0.44, 0.44, METAL_LT,
                   side_col=METAL, back_col=METAL)

    # Tunnel yon devorlari (z=-0.44..-0.31 va 0.31..0.44; ichki o'tish z=-0.31..0.31 ochiq!)
    add_box_bounds(p, -0.52, 0.52, 0.64, 1.30, -0.44, -0.31, METAL_LT, side_col=METAL)
    add_box_bounds(p, -0.52, 0.52, 0.64, 1.30, 0.31, 0.44, METAL_LT, side_col=METAL)
    # Old ko'k chiziq bezagi (z=0.44..0.45)
    add_box_bounds(p, -0.44, 0.44, 0.24, 0.52, 0.44, 0.45, NAVY)

    # Tunnel tepa qopqog'i (max y = 1.50)
    add_box_bounds(p, -0.52, 0.52, 1.30, 1.50, -0.44, 0.44, NAVY,
                   top_col=METAL_LT, side_col=NAVY_DK)
    # Indikator paneli (+Z)
    add_box_bounds(p, -0.22, 0.22, 1.36, 1.44, 0.44, 0.45, DARK_BLK)

    # Ikki kirish/chiqishdagi qora rezina parda chiziqlari
    for ex in (-0.49, 0.49):
        for si in range(5):
            zc = -0.24 + si * 0.12
            add_box_bounds(p, ex - 0.012, ex + 0.012, 0.78, 1.29, zc - 0.048, zc + 0.048, DARK_BLK)

    # Ikki yondagi konveyer lentalari (x=-1.10..-0.52 va 0.52..1.10)
    for sx0, sx1, lx in ((-1.10, -0.52, -1.02), (0.52, 1.10, 1.02)):
        # Lenta yuzasi (y=0.64..0.72)
        add_box_bounds(p, sx0, sx1, 0.64, 0.72, -0.30, 0.30, DARK_BLK, side_col=METAL_DK)
        # Yon metall hoshiyalar
        add_box_bounds(p, sx0, sx1, 0.63, 0.74, -0.35, -0.30, METAL)
        add_box_bounds(p, sx0, sx1, 0.63, 0.74, 0.30, 0.35, METAL)
        # Tashqi tayanch oyoqlari
        for sz in (-0.28, 0.28):
            add_box_bounds(p, lx - 0.03, lx + 0.03, 0.00, 0.04, sz - 0.035, sz + 0.035, DARK_BLK)
            add_box_bounds(p, lx - 0.025, lx + 0.025, 0.04, 0.63, sz - 0.025, sz + 0.025, METAL_DK)
        add_box_bounds(p, lx - 0.02, lx + 0.02, 0.20, 0.25, -0.255, 0.255, METAL_DK)

    return p


def build_chamadon():
    """G'ildirakli chamadon, dastasi chiqarilgan (0.45 x 0.75 x 0.28)."""
    p = Part('chamadon')

    # 4 ta g'ildirak (y=0.00..0.056)
    for wx in (-0.16, 0.16):
        for wz in (-0.09, 0.09):
            add_cyl_x(p, wx, 0.028, wz, 0.028, 0.028, DARK_BLK, n=6, cap_col=METAL_DK)

    # Asosiy korpus (x=-0.215..0.215, max x=+0.225 yon tutqich bilan)
    add_box_bounds(p, -0.215, 0.215, 0.056, 0.56, -0.132, 0.132, NAVY,
                   side_col=NAVY_DK, top_col=NAVY_LT)
    # Old va orqa relyef chiziqlari va markaziy tilla fermuar hoshiyasi
    add_box_bounds(p, -0.195, 0.195, 0.09, 0.53, -0.012, 0.012, GOLD_DK)
    for rx in (-0.12, 0.0, 0.12):
        add_box_bounds(p, rx - 0.016, rx + 0.016, 0.10, 0.52, 0.132, 0.140, NAVY_LT)
        add_box_bounds(p, rx - 0.016, rx + 0.016, -0.00 + 0.10, 0.52, -0.140, -0.132, NAVY_LT)

    # Yon ko'tarish tutqichi (o'ng taraf, max x = 0.225)
    add_box_bounds(p, 0.215, 0.225, 0.24, 0.40, -0.04, 0.04, DARK_BLK)

    # Chiqarilgan teleskopik xrom dasta (max y = 0.75)
    for dx in (-0.09, 0.09):
        add_cyl_y(p, dx, 0.56, 0.725, -0.055, 0.010, 0.010, CHROME, n=6)
    add_box_bounds(p, -0.125, 0.125, 0.715, 0.75, -0.075, -0.035, DARK_BLK)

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
        # 2-qism: muzey va kutubxona
        ('vitrina_muzey', build_vitrina_muzey, (1.20, 1.10, 0.60), '', 300),
        ('eksponat_koza', build_eksponat_koza, (0.34, 0.50, 0.34), '', 400),
        ('eksponat_qilich', build_eksponat_qilich, (0.90, 0.25, 0.20), '', 300),
        ('eksponat_kitob', build_eksponat_kitob, (0.45, 0.22, 0.35), '', 250),
        ('eksponat_parovoz', build_eksponat_parovoz, (1.60, 0.62, 0.40), '', 900),
        ('arqon_tosiq', build_arqon_tosiq, (1.50, 0.95, 0.32), '', 350),
        ('kitob_javoni', build_kitob_javoni, (1.20, 2.20, 0.40), '', 800),
        ('oqish_stoli', build_oqish_stoli, (1.60, 1.15, 0.80), '', 450),
        # 3-qism: vokzal
        ('jadval_tablo', build_jadval_tablo, (2.40, 1.10, 0.12), '', 120),
        ('bagaj_skaneri', build_bagaj_skaneri, (2.20, 1.50, 0.90), '', 500),
        ('chamadon', build_chamadon, (0.45, 0.75, 0.28), '', 250),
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

    render_madaniyat_previews(all_parts, specs[14:], os.path.join(rep_dir, 'madaniyat_preview_3.png'))


if __name__ == '__main__':
    main()
