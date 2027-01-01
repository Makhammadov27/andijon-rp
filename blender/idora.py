# Andijon RP - Davlat idoralari ichki jihozlari (idora.glb)
# Ishga tushirish:
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P blender/idora.py
# Natija: public/models/idora.glb (Y tepaga, oldi +Z, faqat POSITION, NORMAL, COLOR_0)
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shifoxona import *
from shifoxona import _make_cull_mat, _save_img

OUT = os.path.join(ROOT, 'public', 'models', 'idora.glb')

# =====================================================================
# RANGLAR PALITRASI
# =====================================================================
WALNUT = C(0x6e472b)
WALNUT_LT = C(0x885b3a)
WALNUT_DK = C(0x4c2f1b)

METAL = C(0x68727c)
METAL_LT = C(0x96a0aa)
METAL_DK = C(0x3a4048)
CHROME = C(0xc2ccd4)

NAVY = C(0x1b3b6f)
NAVY_LT = C(0x2c5698)
NAVY_DK = C(0x12274a)

WHITE = C(0xf0f2f4)
PAPER = C(0xe6e8ea)
DARK_BLK = C(0x1d2026)
SCREEN_UI = C(0x2c68a8)

FOLD_RED = C(0xb83030)
FOLD_BLUE = C(0x245aa8)
FOLD_GRN = C(0x2a7a48)
FOLD_YEL = C(0xd4a020)

UZ_BLUE = C(0x0099b5)
UZ_RED = C(0xce1126)
UZ_WHT = C(0xf5f5f5)
UZ_GRN = C(0x1eb53a)

BRASS = C(0xd4a838)
MATTRESS = C(0x7c8a96)
PILLOW_COL = C(0xd8dde2)


# =====================================================================
# 1-7 MODELLAR
# =====================================================================
def build_oyna_stoli():
    """Xizmat oynasi: peshtaxta, bo'sh shisha o'rni va hujjat uzatish tirqishi (1.60 x 2.10 x 0.80)."""
    p = Part('oyna_stoli')

    # Taglik va peshtaxta korpusi
    add_box_bounds(p, -0.76, 0.76, 0.00, 0.08, -0.34, 0.34, METAL_DK)
    add_box_bounds(p, -0.78, 0.78, 0.08, 0.90, -0.36, 0.34, WALNUT,
                   side_col=WALNUT_DK, back_col=WALNUT_DK)
    # Old dekorativ to'q ko'k panel
    add_box_bounds(p, -0.70, 0.70, 0.18, 0.82, 0.34, 0.365, NAVY,
                   side_col=NAVY_DK)
    # Peshtaxta ustki oq qoplama
    add_box_bounds(p, -0.80, 0.80, 0.90, 0.95, -0.40, 0.40, WHITE,
                   side_col=METAL_LT)
    # Hujjat uzatish metall patnisi
    add_box_bounds(p, -0.24, 0.24, 0.95, 0.97, 0.02, 0.26, METAL_LT,
                   side_col=METAL)

    # Yuqori ramka (shisha o'rni x=-0.70..0.70, y=1.14..2.00 BO'SH!)
    add_box_bounds(p, -0.78, -0.70, 0.95, 2.10, 0.06, 0.14, METAL_DK)
    add_box_bounds(p, 0.70, 0.78, 0.95, 2.10, 0.06, 0.14, METAL_DK)
    add_box_bounds(p, -0.70, 0.70, 2.00, 2.10, 0.06, 0.14, METAL_DK)
    # Tirqish yonidagi to'siqlar (markazda x=-0.22..0.22, y=0.97..1.10 BO'SH!)
    add_box_bounds(p, -0.70, -0.22, 0.95, 1.10, 0.06, 0.14, METAL)
    add_box_bounds(p, 0.22, 0.70, 0.95, 1.10, 0.06, 0.14, METAL)
    # Tirqish tepasidagi ko'ndalang qism (z ichkarida z-fight bo'lmasligi uchun)
    add_box_bounds(p, -0.70, 0.70, 1.10, 1.14, 0.07, 0.13, METAL_LT)

    # Yon himoya qanotlari
    add_box_bounds(p, -0.78, -0.73, 0.95, 1.35, -0.34, 0.06, WALNUT_DK)
    add_box_bounds(p, 0.73, 0.78, 0.95, 1.35, -0.34, 0.06, WALNUT_DK)

    return p


def build_idora_stoli():
    """Xodim stoli: monitor ekrani -Z (xodim) tomoniga qaraydi (1.60 x 1.20 x 0.80)."""
    p = Part('idora_stoli')

    # Chap oyoq paneli
    add_box_bounds(p, -0.76, -0.71, 0.00, 0.73, -0.36, 0.36, WALNUT_DK)

    # O'ng tortmali tumba va 4 oyoq
    for sx in (0.39, 0.71):
        for sz in (-0.30, 0.30):
            add_box_bounds(p, sx - 0.025, sx + 0.025, 0.00, 0.04, sz - 0.025, sz + 0.025, METAL_DK)
    add_box_bounds(p, 0.34, 0.76, 0.04, 0.73, -0.35, 0.35, WALNUT,
                   side_col=WALNUT_DK)
    # 3 ta tortma (-Z xodim tomonida)
    for y0, y1 in ((0.50, 0.68), (0.29, 0.47), (0.08, 0.26)):
        add_box_bounds(p, 0.37, 0.73, y0, y1, -0.37, -0.35, WALNUT_LT,
                       side_col=WALNUT_DK)
        cy = 0.5 * (y0 + y1)
        add_box_bounds(p, 0.48, 0.62, cy - 0.01, cy + 0.01, -0.39, -0.37, CHROME)

    # Oldingi yopuvchi panel (+Z)
    add_box_bounds(p, -0.71, 0.34, 0.22, 0.73, 0.28, 0.32, NAVY,
                   side_col=NAVY_DK)

    # Stol usti
    add_box_bounds(p, -0.80, 0.80, 0.73, 0.77, -0.40, 0.40, WALNUT,
                   top_col=WALNUT_LT, side_col=WALNUT_DK)

    # Monitor (ekrani -Z tomonda)
    add_box_bounds(p, -0.16, 0.06, 0.77, 0.79, 0.10, 0.28, METAL_DK)
    add_box_bounds(p, -0.08, -0.02, 0.79, 0.94, 0.20, 0.25, METAL_DK)
    add_box_bounds(p, -0.35, 0.25, 0.86, 1.20, 0.14, 0.19, DARK_BLK)
    add_box_bounds(p, -0.32, 0.22, 0.89, 1.17, 0.13, 0.14, SCREEN_UI)

    # Klaviatura va sichqoncha
    add_box_bounds(p, -0.26, 0.16, 0.77, 0.79, -0.24, -0.08, DARK_BLK)
    add_box_bounds(p, -0.24, 0.14, 0.79, 0.798, -0.22, -0.10, METAL_LT)
    add_box_bounds(p, 0.22, 0.28, 0.77, 0.795, -0.20, -0.12, DARK_BLK)

    # Hujjatlar va papka (chap tomonda)
    add_box_bounds(p, -0.68, -0.44, 0.77, 0.785, -0.18, 0.12, NAVY)
    add_box_bounds(p, -0.66, -0.46, 0.785, 0.81, -0.15, 0.08, PAPER)

    # Qalamdon (o'ng orqada)
    add_cyl_y(p, 0.54, 0.77, 0.86, 0.16, 0.04, 0.04, METAL_DK, n=8)
    add_cyl_y(p, 0.525, 0.86, 0.93, 0.15, 0.006, 0.006, FOLD_BLUE, n=5)
    add_cyl_y(p, 0.555, 0.86, 0.91, 0.17, 0.006, 0.006, FOLD_RED, n=5)

    return p


def build_idora_kursi():
    """G'ildirakli ofis kursisi (0.64 x 1.15 x 0.64)."""
    p = Part('idora_kursi')

    # G'ildirakli taglik
    add_five_star_base(p, r_outer=0.312, hub_y0=0.09, hub_y1=0.16,
                       leg_col=DARK_BLK, hub_col=METAL_DK, caster_r=0.028, arms=4)
    # Gazlift ustuni va mexanizm qutisi
    add_cyl_y(p, 0.0, 0.16, 0.44, 0.0, 0.026, 0.022, CHROME, n=8)
    add_box_bounds(p, -0.09, 0.09, 0.43, 0.47, -0.09, 0.09, METAL_DK)

    # O'rindiq
    add_chamfer_box(p, 0.0, 0.50, 0.01, 0.50, 0.08, 0.48, 0.025, 0.018, NAVY, NAVY_DK, METAL_DK)

    # Suyanchiq tayanchi
    add_rod(p, (0.0, 0.45, -0.05), (0.0, 0.45, -0.22), 0.020, 0.020, METAL_DK, n=6)
    add_rod(p, (0.0, 0.45, -0.22), (0.0, 0.80, -0.26), 0.020, 0.018, METAL_DK, n=6)

    # Suyanchiq va bosh suyanchig'i
    add_chamfer_box(p, 0.0, 0.82, -0.24, 0.46, 0.52, 0.07, 0.025, 0.025, NAVY_LT, NAVY, NAVY_DK)
    add_box_bounds(p, -0.03, 0.03, 1.05, 1.10, -0.25, -0.23, METAL_DK)
    add_chamfer_box(p, 0.0, 1.11, -0.24, 0.28, 0.08, 0.07, 0.015, 0.015, NAVY_LT, NAVY, NAVY_DK)

    # Tirsak qo'ygichlar (x = +-0.320)
    for sx in (-1.0, 1.0):
        px0, px1 = sorted((sx * 0.26, sx * 0.30))
        add_box_bounds(p, px0, px1, 0.46, 0.67, -0.02, 0.02, METAL_DK)
        ax0, ax1 = sorted((sx * 0.25, sx * 0.32))
        add_box_bounds(p, ax0, ax1, 0.67, 0.70, -0.16, 0.14, DARK_BLK)

    return p


def build_hujjat_shkafi():
    """Pasti eshikli, tepasi ochiq va papkali hujjat shkafi (1.00 x 2.00 x 0.45)."""
    p = Part('hujjat_shkafi')

    # Taglik va korpus
    add_box_bounds(p, -0.48, 0.48, 0.00, 0.06, -0.21, 0.20, METAL_DK)
    add_box_bounds(p, -0.50, -0.47, 0.06, 1.97, -0.225, 0.205, WALNUT_DK)
    add_box_bounds(p, 0.47, 0.50, 0.06, 1.97, -0.225, 0.205, WALNUT_DK)
    add_box_bounds(p, -0.47, 0.47, 0.06, 1.97, -0.225, -0.20, WALNUT)
    add_box_bounds(p, -0.50, 0.50, 1.97, 2.00, -0.225, 0.225, WALNUT_LT,
                   side_col=WALNUT_DK)

    # 4 ta tokcha
    for y0, y1 in ((0.06, 0.09), (0.80, 0.83), (1.18, 1.21), (1.57, 1.60)):
        add_box_bounds(p, -0.47, 0.47, y0, y1, -0.20, 0.185, WALNUT)

    # Pastki 2 ta eshik va tutqichlar
    add_box_bounds(p, -0.465, -0.005, 0.095, 0.795, 0.185, 0.205, WALNUT_LT,
                   side_col=WALNUT_DK)
    add_box_bounds(p, 0.005, 0.465, 0.095, 0.795, 0.185, 0.205, WALNUT_LT,
                   side_col=WALNUT_DK)
    add_box_bounds(p, -0.05, -0.03, 0.42, 0.56, 0.205, 0.225, CHROME)
    add_box_bounds(p, 0.03, 0.05, 0.42, 0.56, 0.205, 0.225, CHROME)

    # Yuqori 3 tokchada rangli papkalar (18 ta)
    palette = [FOLD_BLUE, FOLD_RED, NAVY, FOLD_GRN, FOLD_YEL, WHITE]
    shelf_ys = (0.83, 1.21, 1.60)
    for si, sy in enumerate(shelf_ys):
        for fi in range(6):
            fx = -0.375 + fi * 0.145
            fh = 0.29 + ((si + fi) % 3) * 0.015
            col = palette[(si * 2 + fi) % len(palette)]
            fz0 = -0.14 + (fi % 2) * 0.01
            add_box_bounds(p, fx - 0.048, fx + 0.048, sy, sy + fh, fz0, fz0 + 0.24, col)

    return p


def build_tolov_terminali():
    """To'lov terminali: qiya ekran, karta va pul joyi (0.60 x 1.60 x 0.50)."""
    p = Part('tolov_terminali')

    # Taglik plitasi
    add_box_bounds(p, -0.30, 0.30, 0.00, 0.05, -0.25, 0.25, METAL_DK)

    # Pastki korpus va oq old panel
    add_box_bounds(p, -0.26, 0.26, 0.05, 0.95, -0.22, 0.18, NAVY,
                   side_col=NAVY_DK, back_col=NAVY_DK)
    add_box_bounds(p, -0.22, 0.22, 0.15, 0.88, 0.18, 0.20, WHITE,
                   side_col=METAL_LT)

    # Yuqori qiya bosh qism
    pts_yz = [(0.95, -0.22), (0.95, 0.18), (1.41, 0.00), (1.60, 0.00), (1.60, -0.22)]
    add_prism_x(p, pts_yz, -0.26, 0.26, NAVY, cap_col=NAVY_DK)
    add_box_bounds(p, -0.27, 0.27, 1.52, 1.60, -0.23, 0.02, WHITE,
                   side_col=METAL_LT)

    # Qiya ekran (ramka + ko'k displey)
    dy, dz = 1.41 - 0.95, 0.00 - 0.18
    L = math.hypot(dy, dz)
    ny, nz = -dz / L, dy / L
    rx = -math.atan2(abs(dz), dy)
    my, mz = 1.18, 0.09
    add_box(p, 0.0, my + 0.015 * ny, mz + 0.015 * nz, 0.46, 0.38, 0.03, DARK_BLK, rx=rx)
    add_box(p, 0.0, my + 0.036 * ny, mz + 0.036 * nz, 0.40, 0.32, 0.012, SCREEN_UI, rx=rx)

    # Karta o'qigich (chap), pul qabul qilgich (o'ng), chek tirqishi (markaz)
    add_box_bounds(p, -0.19, -0.08, 0.80, 0.90, 0.20, 0.24, DARK_BLK)
    add_box_bounds(p, 0.06, 0.20, 0.78, 0.90, 0.20, 0.24, DARK_BLK)
    add_box_bounds(p, 0.08, 0.18, 0.83, 0.855, 0.24, 0.248, UZ_GRN)
    add_box_bounds(p, -0.05, 0.05, 0.68, 0.72, 0.20, 0.225, DARK_BLK)

    return p


def build_metall_detektor():
    """O'tish darvozasi, ichki ochiq joyi 0.80 m (1.00 x 2.20 x 0.60)."""
    p = Part('metall_detektor')

    for sx in (-1.0, 1.0):
        # Oyoq tagliklari (ichki oralig'i 0.80 m >= 0.78 m)
        bx0, bx1 = sorted((sx * 0.40, sx * 0.50))
        add_box_bounds(p, bx0, bx1, 0.00, 0.06, -0.30, 0.30, METAL_DK)
        # Yon panellar
        px0, px1 = sorted((sx * 0.41, sx * 0.49))
        add_box_bounds(p, px0, px1, 0.06, 2.02, -0.28, 0.28, METAL_LT,
                       side_col=METAL)
        # Oldindagi yashil indikator chiziqlari
        lx0, lx1 = sorted((sx * 0.435, sx * 0.465))
        add_box_bounds(p, lx0, lx1, 0.20, 1.90, 0.28, 0.295, UZ_GRN)
        add_box_bounds(p, lx0, lx1, 0.20, 1.90, -0.295, -0.28, METAL_DK)

    # Tepa bosh qism
    add_box_bounds(p, -0.50, 0.50, 2.02, 2.20, -0.28, 0.28, NAVY,
                   side_col=NAVY_DK, top_col=NAVY_LT)
    # Oldindagi ekran va chiroqlar
    add_box_bounds(p, -0.28, 0.28, 2.06, 2.16, 0.28, 0.29, DARK_BLK)
    add_box_bounds(p, -0.20, -0.10, 2.09, 2.13, 0.29, 0.30, UZ_GRN)
    add_box_bounds(p, -0.05, 0.05, 2.09, 2.13, 0.29, 0.30, FOLD_YEL)
    add_box_bounds(p, 0.10, 0.20, 2.09, 2.13, 0.29, 0.30, UZ_RED)

    return p


def build_bayroq():
    """Yog'och dastada buklanib osilgan O'zbekiston bayrog'i (0.90 x 2.40 x 0.45)."""
    p = Part('bayroq')

    px, pz = -0.225, 0.0
    # Pog'onali yog'och taglik
    add_cyl_y(p, px, 0.00, 0.06, pz, 0.225, 0.215, WALNUT_DK, n=12)
    add_cyl_y(p, px, 0.06, 0.11, pz, 0.14, 0.11, WALNUT, n=12)
    add_cyl_y(p, px, 0.11, 0.16, pz, 0.042, 0.036, BRASS, n=10)
    # Dasta va jez uch
    add_cyl_y(p, px, 0.16, 2.26, pz, 0.022, 0.020, WALNUT_LT, n=8)
    add_cyl_y(p, px, 2.26, 2.31, pz, 0.032, 0.026, BRASS, n=8)
    add_cyl_y(p, px, 2.31, 2.40, pz, 0.022, 0.004, BRASS, n=8)

    # Buklanib osilgan bayroq matosi (ko'k, qizil, oq, qizil, yashil)
    y_rows = [2.24, 1.88, 1.84, 1.52, 1.48, 1.14]
    band_cols = [UZ_BLUE, UZ_RED, UZ_WHT, UZ_RED, UZ_GRN]
    nr = len(y_rows)
    nc = 7
    half_t = 0.006
    grid_front, grid_back = [], []
    col_grid = []
    for r in range(nr):
        row_f, row_b = [], []
        for c in range(nc):
            u = c / float(nc - 1)
            x = -0.205 + u * 0.655
            drop = 0.52 * (u ** 1.25)
            y = y_rows[r] - drop
            z = 0.042 * math.sin(u * math.pi * 2.5 + r * 0.14) * (0.25 + 0.75 * u)
            row_f.append((x, y, z + half_t))
            row_b.append((x, y, z - half_t))
        grid_front.append(row_f)
        grid_back.append(row_b)
        if r < nr - 1:
            col_grid.append([band_cols[r]] * (nc - 1))

    add_shell_grid(p, grid_front, grid_back, col_grid, col_grid, UZ_WHT)

    return p


# =====================================================================
# 8-14 MODELLAR
# =====================================================================
def build_seyf():
    """Po'lat seyf, aylanma dastasi bilan (0.60 x 1.00 x 0.55)."""
    p = Part('seyf')

    # 4 ta past oyoq
    for sx in (-0.24, 0.24):
        for sz in (-0.215, 0.215):
            add_box_bounds(p, sx - 0.03, sx + 0.03, 0.00, 0.03, sz - 0.03, sz + 0.03, DARK_BLK)

    # Po'lat korpus va qalin eshik
    add_box_bounds(p, -0.30, 0.30, 0.03, 1.00, -0.275, 0.225, METAL_DK,
                   top_col=METAL, side_col=METAL_DK)
    add_box_bounds(p, -0.26, 0.26, 0.07, 0.96, 0.225, 0.250, METAL,
                   side_col=METAL_DK)

    # O'ng tomondagi 2 ta sharnir
    for y0, y1 in ((0.16, 0.30), (0.72, 0.86)):
        add_cyl_y(p, 0.275, y0, y1, 0.238, 0.022, 0.022, DARK_BLK, n=6)

    # Kod paneli (tepada) va jez siferblat (pastrog'ida)
    add_box_bounds(p, -0.09, 0.09, 0.78, 0.89, 0.250, 0.264, DARK_BLK)
    add_box_bounds(p, -0.06, -0.02, 0.82, 0.85, 0.264, 0.272, UZ_GRN)
    add_box_bounds(p, 0.02, 0.06, 0.82, 0.85, 0.264, 0.272, UZ_RED)
    add_cyl_z(p, 0.0, 0.69, 0.250, 0.275, 0.034, BRASS, n=8)

    # Aylanma xrom dasta (3 nurli)
    add_cyl_z(p, 0.0, 0.48, 0.250, 0.275, 0.036, CHROME, n=8)
    for deg in (90, 210, 330):
        a = math.radians(deg)
        add_rod(p, (0.0, 0.48, 0.266), (0.115 * math.cos(a), 0.48 + 0.115 * math.sin(a), 0.266),
                0.011, 0.011, CHROME, n=6)

    return p


def build_panjara():
    """Hibsxona panjarasi, o'rtasida yopiq eshigi va qulfi (2.00 x 2.40 x 0.12)."""
    p = Part('panjara')

    # Tashqi ramka
    add_box_bounds(p, -1.00, -0.92, 0.00, 2.40, -0.06, 0.06, METAL_DK)
    add_box_bounds(p, 0.92, 1.00, 0.00, 2.40, -0.06, 0.06, METAL_DK)
    add_box_bounds(p, -0.92, 0.92, 2.32, 2.40, -0.06, 0.06, METAL_DK)
    add_box_bounds(p, -0.92, 0.92, 0.00, 0.06, -0.06, 0.06, METAL_DK)

    # Eshik kesakisi va tepa ko'ndalang to'sin
    add_box_bounds(p, -0.52, -0.46, 0.06, 2.32, -0.05, 0.05, METAL_DK)
    add_box_bounds(p, 0.46, 0.52, 0.06, 2.32, -0.05, 0.05, METAL_DK)
    add_box_bounds(p, -0.46, 0.46, 2.12, 2.18, -0.05, 0.05, METAL_DK)

    # Yopiq eshik ramkasi
    add_box_bounds(p, -0.45, -0.40, 0.07, 2.11, -0.035, 0.035, METAL)
    add_box_bounds(p, 0.40, 0.45, 0.07, 2.11, -0.035, 0.035, METAL)
    add_box_bounds(p, -0.40, 0.40, 0.07, 0.12, -0.035, 0.035, METAL)
    add_box_bounds(p, -0.40, 0.40, 2.06, 2.11, -0.035, 0.035, METAL)
    add_box_bounds(p, -0.40, 0.40, 1.06, 1.11, -0.030, 0.030, METAL)

    # Yon o'rta ko'ndalang to'sinlar
    add_box_bounds(p, -0.92, -0.52, 1.06, 1.11, -0.030, 0.030, METAL_DK)
    add_box_bounds(p, 0.52, 0.92, 1.06, 1.11, -0.030, 0.030, METAL_DK)

    # Tik temir panjara chiviqlari
    for x in (-0.81, -0.72, -0.63, 0.63, 0.72, 0.81):
        add_cyl_y(p, x, 0.06, 2.32, 0.0, 0.014, 0.014, METAL, n=6)
    for x in (-0.30, -0.15, 0.00, 0.15, 0.30):
        add_cyl_y(p, x, 0.12, 2.06, 0.0, 0.013, 0.013, METAL_LT, n=6)
        add_cyl_y(p, x, 2.18, 2.32, 0.0, 0.013, 0.013, METAL, n=6)

    # Qulf qutisi, jez plastinka va 2 sharnir
    add_box_bounds(p, 0.30, 0.45, 0.98, 1.20, -0.045, 0.045, DARK_BLK)
    add_box_bounds(p, 0.35, 0.41, 1.05, 1.13, 0.045, 0.055, BRASS)
    add_box_bounds(p, 0.35, 0.41, 1.05, 1.13, -0.055, -0.045, BRASS)
    for y0, y1 in ((0.42, 0.56), (1.68, 1.82)):
        add_box_bounds(p, -0.465, -0.445, y0, y1, -0.055, 0.055, DARK_BLK)

    return p


def build_naryad():
    """Hibsxonadagi oddiy temir karavot, yupqa to'shak bilan (1.90 x 0.50 x 0.80)."""
    p = Part('naryad')

    # 4 ta temir oyoq
    for sx in (-0.925, 0.925):
        for sz in (-0.375, 0.375):
            add_box_bounds(p, sx - 0.025, sx + 0.025, 0.00, 0.50, sz - 0.025, sz + 0.025, METAL_DK)

    # Bosh va oyoq ko'ndalang to'sinlari
    for sx in (-0.925, 0.925):
        add_box_bounds(p, sx - 0.02, sx + 0.02, 0.36, 0.40, -0.35, 0.35, METAL)
        add_box_bounds(p, sx - 0.02, sx + 0.02, 0.45, 0.49, -0.35, 0.35, METAL)

    # Yon ramkalar va asos taxtasi
    for sz in (-0.375, 0.375):
        add_box_bounds(p, -0.90, 0.90, 0.26, 0.31, sz - 0.02, sz + 0.02, METAL_DK)
    add_box_bounds(p, -0.90, 0.90, 0.30, 0.33, -0.355, 0.355, METAL)

    # Yupqa to'shak va yostiq
    add_chamfer_box(p, 0.0, 0.385, 0.0, 1.78, 0.11, 0.70, 0.025, 0.018, MATTRESS, METAL_DK, METAL_DK)
    add_chamfer_box(p, -0.66, 0.465, 0.0, 0.34, 0.05, 0.52, 0.025, 0.015, PILLOW_COL, METAL_LT, MATTRESS)

    return p


def build_sudya_stoli():
    """Sudya uchun baland yog'och stol, oldi naqshli panel va bolg'acha (3.00 x 1.40 x 1.10)."""
    p = Part('sudya_stoli')

    # Taglik va U-simon korpus devorlari
    add_box_bounds(p, -1.46, 1.46, 0.00, 0.18, -0.50, 0.50, WALNUT_DK)
    add_box_bounds(p, -1.44, 1.44, 0.18, 1.30, 0.32, 0.48, WALNUT)
    add_box_bounds(p, -1.44, -1.28, 0.18, 1.30, -0.50, 0.32, WALNUT, side_col=WALNUT_DK)
    add_box_bounds(p, 1.28, 1.44, 0.18, 1.30, -0.50, 0.32, WALNUT, side_col=WALNUT_DK)

    # Ichki ish stoli
    add_box_bounds(p, -1.28, 1.28, 0.92, 0.97, -0.48, 0.32, WALNUT_LT, side_col=WALNUT_DK)

    # Yuqori keng qirg'oq (3.00 x 1.10)
    add_box_bounds(p, -1.50, 1.50, 1.30, 1.36, 0.25, 0.55, WALNUT_LT, side_col=WALNUT_DK)
    add_box_bounds(p, -1.50, -1.24, 1.30, 1.36, -0.55, 0.25, WALNUT_LT, side_col=WALNUT_DK)
    add_box_bounds(p, 1.24, 1.50, 1.30, 1.36, -0.55, 0.25, WALNUT_LT, side_col=WALNUT_DK)

    # Oldindagi 3 ta naqshli panel va 4 ta ustuncha
    for px in (-0.90, 0.0, 0.90):
        add_box_bounds(p, px - 0.33, px + 0.33, 0.28, 1.18, 0.48, 0.505, WALNUT_DK)
        add_box_bounds(p, px - 0.26, px + 0.26, 0.36, 1.10, 0.505, 0.525, WALNUT_LT, side_col=WALNUT)
    for px in (-1.36, -0.45, 0.45, 1.36):
        add_box_bounds(p, px - 0.06, px + 0.06, 0.18, 1.30, 0.48, 0.515, WALNUT_DK)

    # Markaziy jez nishon (medalyon)
    add_cyl_z(p, 0.0, 0.73, 0.525, 0.54, 0.14, BRASS, n=10)

    # Sudya bolg'achasi va tagligi (max y = 1.400)
    add_cyl_y(p, 0.55, 1.36, 1.385, 0.38, 0.065, 0.060, WALNUT_DK, n=8)
    add_cyl_x(p, 0.45, 1.375, 0.38, 0.010, 0.22, WALNUT_LT, n=6)
    add_cyl_z(p, 0.34, 1.375, 0.33, 0.43, 0.025, WALNUT_DK, n=8)

    return p


def build_minbar():
    """So'zlovchi minbari, mikrofoni bilan (0.70 x 1.20 x 0.55)."""
    p = Part('minbar')

    # Taglik va korpus
    add_box_bounds(p, -0.35, 0.35, 0.00, 0.06, -0.275, 0.275, WALNUT_DK)
    add_box_bounds(p, -0.27, 0.27, 0.06, 0.98, -0.20, 0.20, WALNUT, side_col=WALNUT_DK)
    add_box_bounds(p, -0.20, 0.20, 0.22, 0.88, 0.20, 0.22, NAVY, side_col=NAVY_DK)
    add_box_bounds(p, -0.16, 0.16, 0.76, 0.79, 0.22, 0.23, BRASS)

    # Qiya o'qish yuzasi (so'zlovchi -Z tomonda)
    pts_yz = [(0.98, -0.25), (0.98, 0.25), (1.12, 0.25), (1.03, -0.25)]
    add_prism_x(p, pts_yz, -0.34, 0.34, WALNUT_LT, cap_col=WALNUT_DK)
    # Qog'oz ushlab turuvchi chekka
    add_box_bounds(p, -0.32, 0.32, 1.03, 1.055, -0.25, -0.22, WALNUT_DK)

    # Egiluvchan mikrofon (max y = 1.200)
    add_cyl_y(p, 0.0, 1.095, 1.125, 0.14, 0.024, 0.020, DARK_BLK, n=6)
    add_rod(p, (0.0, 1.12, 0.14), (0.0, 1.186, 0.045), 0.006, 0.005, DARK_BLK, n=6)
    add_cyl_z(p, 0.0, 1.186, 0.00, 0.05, 0.014, METAL_LT, n=6)

    return p


def build_sud_skameykasi():
    """Sud zalidagi suyanchiqli yog'och skameyka (2.00 x 0.90 x 0.60)."""
    p = Part('sud_skameykasi')

    # Oyoqlar, yon to'sinlar va tirsak qo'ygichlar
    for sx in (-0.97, 0.97):
        add_box_bounds(p, sx - 0.03, sx + 0.03, 0.00, 0.62, 0.24, 0.30, WALNUT_DK)
        add_box_bounds(p, sx - 0.03, sx + 0.03, 0.00, 0.90, -0.30, -0.24, WALNUT_DK)
        add_box_bounds(p, sx - 0.025, sx + 0.025, 0.36, 0.42, -0.24, 0.24, WALNUT_DK)
        add_box_bounds(p, sx - 0.035, sx + 0.035, 0.62, 0.66, -0.24, 0.30, WALNUT_LT, side_col=WALNUT_DK)

    # Markaziy tayanch oyoq
    add_box_bounds(p, -0.03, 0.03, 0.00, 0.42, -0.22, 0.22, WALNUT_DK)

    # O'rindiq taxtasi va yumshoq to'q ko'k yostiq
    add_box_bounds(p, -0.94, 0.94, 0.40, 0.44, -0.24, 0.28, WALNUT, side_col=WALNUT_DK)
    add_chamfer_box(p, 0.0, 0.46, 0.02, 1.86, 0.04, 0.48, 0.015, 0.010, NAVY, NAVY_DK, WALNUT_DK)

    # Suyanchiq ramkasi va paneli
    add_box_bounds(p, -0.94, 0.94, 0.52, 0.56, -0.295, -0.245, WALNUT_DK)
    add_box_bounds(p, -0.94, 0.94, 0.84, 0.90, -0.295, -0.245, WALNUT_DK)
    add_box_bounds(p, -0.94, 0.94, 0.56, 0.84, -0.285, -0.255, WALNUT)

    return p


def build_majlis_stoli():
    """Uzun majlis stoli, papkalar va suv idishlari bilan (2.80 x 0.78 x 1.20)."""
    p = Part('majlis_stoli')

    # Ikki tayanch ustun va ulovchi panel
    for sx in (-0.92, 0.92):
        add_box_bounds(p, sx - 0.12, sx + 0.12, 0.00, 0.04, -0.42, 0.42, METAL_DK)
        add_box_bounds(p, sx - 0.06, sx + 0.06, 0.04, 0.66, -0.34, 0.34, WALNUT_DK)
    add_box_bounds(p, -0.86, 0.86, 0.22, 0.48, -0.03, 0.03, NAVY)

    # Stol ustki yuzasi va markaziy kabel qopqog'i
    add_box_bounds(p, -1.40, 1.40, 0.66, 0.70, -0.60, 0.60, WALNUT,
                   top_col=WALNUT_LT, side_col=WALNUT_DK)
    add_box_bounds(p, -0.70, 0.70, 0.70, 0.71, -0.08, 0.08, METAL_DK)

    # 4 ta papka va oq qog'oz varaqlari
    folders = [
        (-0.85, 0.34, FOLD_BLUE),
        (-0.20, -0.34, FOLD_RED),
        (0.45, 0.34, NAVY),
        (0.95, -0.34, FOLD_GRN),
    ]
    for fx, fz, fcol in folders:
        add_box_bounds(p, fx - 0.12, fx + 0.12, 0.70, 0.712, fz - 0.16, fz + 0.16, fcol)
        add_box_bounds(p, fx - 0.10, fx + 0.10, 0.712, 0.722, fz - 0.13, fz + 0.13, PAPER)

    # 2 ta suv idishi (max y = 0.785)
    for bx, bz in ((-0.52, -0.14), (0.58, 0.14)):
        add_cyl_y(p, bx, 0.70, 0.76, bz, 0.032, 0.032, UZ_BLUE, n=8)
        add_cyl_y(p, bx, 0.76, 0.775, bz, 0.015, 0.015, UZ_BLUE, n=8)
        add_cyl_y(p, bx, 0.775, 0.785, bz, 0.016, 0.016, WHITE, n=8)

    return p


# =====================================================================
# PREVIEW CHIQARISH (faqat export/ papkaga, commit qilinmaydi)
# =====================================================================
def render_idora_previews(all_parts, specs, out_path):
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
    n_models = len(specs)
    rows = n_models
    sheet = np.ones((rows * CH, CW * 2, 4), np.float32)
    tmp_fp = os.path.join(os.path.dirname(out_path), '_tmp_idora.png')

    for ri, (name, _, tgt, _, _) in enumerate(specs):
        o = all_parts[name].to_object(name=f'_p_{name}')
        o.data.materials.append(mat_vc)
        mx_d = max(tgt[0], tgt[1], tgt[2])
        dist = max(1.8, mx_d * 1.95)
        cy = tgt[1] * 0.50

        # Oldi (+Z) va yoni (+X)
        views = [
            (0.0, cy + dist * 0.14, dist),
            (dist, cy + dist * 0.14, 0.0),
        ]
        # Blender images are bottom-up in numpy array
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
        ('oyna_stoli', build_oyna_stoli, (1.60, 2.10, 0.80), '', 500),
        ('idora_stoli', build_idora_stoli, (1.60, 1.20, 0.80), '', 700),
        ('idora_kursi', build_idora_kursi, (0.64, 1.15, 0.64), '', 600),
        ('hujjat_shkafi', build_hujjat_shkafi, (1.00, 2.00, 0.45), '', 600),
        ('tolov_terminali', build_tolov_terminali, (0.60, 1.60, 0.50), '', 400),
        ('metall_detektor', build_metall_detektor, (1.00, 2.20, 0.60), '', 300),
        ('bayroq', build_bayroq, (0.90, 2.40, 0.45), '', 500),
        ('seyf', build_seyf, (0.60, 1.00, 0.55), '', 400),
        ('panjara', build_panjara, (2.00, 2.40, 0.12), '', 600),
        ('naryad', build_naryad, (1.90, 0.50, 0.80), '', 300),
        ('sudya_stoli', build_sudya_stoli, (3.00, 1.40, 1.10), '', 600),
        ('minbar', build_minbar, (0.70, 1.20, 0.55), '', 300),
        ('sud_skameykasi', build_sud_skameykasi, (2.00, 0.90, 0.60), '', 400),
        ('majlis_stoli', build_majlis_stoli, (2.80, 0.78, 1.20), '', 400),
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
    with open(os.path.join(rep_dir, 'idora_tekshiruv.txt'), 'w', encoding='utf-8') as f:
        f.write(report + f'\nSIZE: {size_bytes} bytes ({size_kb:.1f} KB)\n')

    render_idora_previews(all_parts, specs[7:], os.path.join(rep_dir, 'idora_preview_2.png'))


if __name__ == '__main__':
    main()
