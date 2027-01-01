# Andijon RP - Avtoservis va avtomoyka 3D modellari (servis.glb)
# Ishga tushirish:
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P blender/servis.py
# Natija: public/models/servis.glb (Y tepaga, oldi +Z, faqat POSITION, NORMAL, COLOR_0)
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shifoxona import *

OUT = os.path.join(ROOT, 'public', 'models', 'servis.glb')

# =====================================================================
# RANGLAR PALITRASI
# =====================================================================
LIFT_BLUE = C(0x1e5ca8)
LIFT_BLUE_DK = C(0x154078)
LIFT_BLUE_LT = C(0x3a78c4)

WARN_YEL = C(0xe6b41c)
WARN_YEL_DK = C(0xb88b10)
WARN_YEL_LT = C(0xf5cc42)

CAB_RED = C(0xc42424)
CAB_RED_DK = C(0x8c1616)
CAB_RED_LT = C(0xdc3c3c)

RUBBER = C(0x1c1e22)
DARK_METAL = C(0x2e343c)
RACK_GRAY = C(0x525c68)
RACK_DK = C(0x38404a)
CHROME = C(0xbcc6d0)
CHROME_DK = C(0x7e8a96)

BRUSH_BLUE = C(0x1c6fd6)
BRUSH_BLUE_LT = C(0x4a96eb)
BRUSH_BLUE_DK = C(0x124c98)

WOOD_HDL = C(0xa66a38)
GRIP_BLUE = C(0x2266b8)
GRIP_YEL = C(0xe0a818)


# =====================================================================
# MODELLAR
# =====================================================================
def build_kotargich():
    """Ikki ustunli avtomobil ko'targichning qo'zg'almas qismi (3.50 x 2.90 x 0.60)."""
    p = Part('kotargich')

    for sx in (-1.0, 1.0):
        # Polda taglik plitasi (ustunlar orasida 2.72 m bo'sh joy)
        bx0, bx1 = sorted((sx * 1.36, sx * 1.75))
        add_box_bounds(p, bx0, bx1, 0.00, 0.03, -0.30, 0.30, DARK_METAL)

        # Ko'k ustun
        cx0, cx1 = sorted((sx * 1.40, sx * 1.68))
        add_box_bounds(p, cx0, cx1, 0.03, 2.74, -0.16, 0.16, LIFT_BLUE,
                       side_col=LIFT_BLUE_DK, top_col=LIFT_BLUE_LT)

        # Tashqi mustahkamlash qovurg'alari (gusset)
        gx0, gx1 = sorted((sx * 1.68, sx * 1.74))
        for sz in (-1.0, 1.0):
            gz = sz * 0.16
            add_box_bounds(p, gx0, gx1, 0.03, 0.22, gz - 0.015, gz + 0.015, LIFT_BLUE_DK)

        # Ichki karetka yo'naltiruvchi relslari (ichki masofa 2.74 m)
        rx0, rx1 = sorted((sx * 1.37, sx * 1.40))
        for sz in (-1.0, 1.0):
            rz = sz * 0.075
            add_box_bounds(p, rx0, rx1, 0.08, 2.66, rz - 0.025, rz + 0.025, DARK_METAL)

    # Tepa ko'ndalang to'sin
    add_box_bounds(p, -1.68, 1.68, 2.74, 2.90, -0.14, 0.14, LIFT_BLUE_DK,
                   top_col=LIFT_BLUE, front_col=LIFT_BLUE, back_col=LIFT_BLUE)

    # Tepa xavfsizlik o'chirish plankasi
    add_box_bounds(p, -1.34, 1.34, 2.68, 2.72, -0.02, 0.02, WARN_YEL,
                   side_col=WARN_YEL_DK)

    # Gidravlik blok (o'ng ustun +Z tomoni)
    add_box_bounds(p, 1.48, 1.62, 1.10, 1.50, 0.17, 0.27, OFFW,
                   side_col=OFFW_DK)
    add_cyl_y(p, 1.55, 1.50, 1.78, 0.22, 0.055, 0.055, DARK_METAL, n=8)

    # Boshqaruv qutisi (o'ng ustun -Z tomoni)
    add_box_bounds(p, 1.48, 1.62, 1.20, 1.45, -0.24, -0.17, DARK_METAL)
    add_box_bounds(p, 1.51, 1.55, 1.34, 1.39, -0.255, -0.24, CAB_RED)
    add_box_bounds(p, 1.56, 1.60, 1.28, 1.33, -0.255, -0.24, WARN_YEL)

    return p


def build_kotargich_qol():
    """Ko'targichning ko'tariladigan qismi: karetkalar, sariq qo'llar va rezina tayanchlar (2.90 x 0.50 x 2.20)."""
    p = Part('kotargich_qol')

    for sx in (-1.0, 1.0):
        # Karetka korpusi (balandligi 0.50 m)
        kx0, kx1 = sorted((sx * 1.25, sx * 1.45))
        add_box_bounds(p, kx0, kx1, 0.00, 0.50, -0.18, 0.18, LIFT_BLUE_DK,
                       front_col=LIFT_BLUE, back_col=LIFT_BLUE, top_col=LIFT_BLUE_LT)

        for sz in (-1.0, 1.0):
            # Sharnir kronshteyni
            hx0, hx1 = sorted((sx * 1.18, sx * 1.25))
            pz0 = sz * 0.10
            add_box_bounds(p, hx0, hx1, 0.01, 0.13, pz0 - 0.05, pz0 + 0.05, DARK_METAL)

            # Aylanish o'qi (pin)
            px0 = sx * 1.21
            add_cyl_y(p, px0, 0.00, 0.14, pz0, 0.018, 0.018, CHROME_DK, n=6)

            # Sariq teleskopik qo'l: (px0, pz0) -> (px1, pz1)
            px1, pz1 = sx * 0.62, sz * 1.00
            dx, dz = px1 - px0, pz1 - pz0
            L = math.hypot(dx, dz)
            ux, uz = dx / L, dz / L
            nx, nz = -uz, ux

            def _arm_quad(t0, t1, hw):
                ax, az = px0 + dx * t0, pz0 + dz * t0
                bx, bz = px0 + dx * t1, pz0 + dz * t1
                return [
                    (ax - nx * hw, az - nz * hw),
                    (bx - nx * hw, bz - nz * hw),
                    (bx + nx * hw, bz + nz * hw),
                    (ax + nx * hw, az + nz * hw),
                ]

            # Tashqi qism
            add_extruded_poly_y(p, _arm_quad(0.0, 0.55, 0.045), 0.02, 0.10,
                                WARN_YEL, col_side=WARN_YEL_DK, col_bot=WARN_YEL_DK)
            # Ichki suriladigan qism
            add_extruded_poly_y(p, _arm_quad(0.55, 1.00, 0.032), 0.03, 0.09,
                                WARN_YEL_DK, col_side=WARN_YEL, col_bot=WARN_YEL_DK)

            # Qora rezina tayanch (max y = 0.14)
            add_cyl_y(p, px1, 0.09, 0.11, pz1, 0.025, 0.025, CHROME_DK, n=6)
            add_cyl_y(p, px1, 0.11, 0.14, pz1, 0.10, 0.10, RUBBER, n=8, ang_offset=0.0)

    return p


def build_asbob_javoni():
    """Qizil tortmali asbob shkafi va osilgan asboblar paneli (1.20 x 1.70 x 0.50). Oldi +Z."""
    p = Part('asbob_javoni')

    # 4 ta oyoq
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            cx, cz = sx * 0.54, sz * 0.19
            add_box_bounds(p, cx - 0.04, cx + 0.04, 0.00, 0.06, cz - 0.04, cz + 0.04, DARK_METAL)

    # Shkaf korpusi
    add_box_bounds(p, -0.60, 0.60, 0.06, 0.86, -0.25, 0.21, CAB_RED,
                   side_col=CAB_RED_DK, back_col=CAB_RED_DK)

    # Ish stoli ustki qoplamasi
    add_box_bounds(p, -0.60, 0.60, 0.86, 0.90, -0.25, 0.25, DARK_METAL,
                   side_col=RACK_DK)

    # 5 ta tortma va xrom tutqichlar
    drawers = [
        (0.72, 0.83),
        (0.59, 0.70),
        (0.46, 0.57),
        (0.28, 0.44),
        (0.09, 0.26),
    ]
    for y0, y1 in drawers:
        add_box_bounds(p, -0.56, 0.56, y0, y1, 0.21, 0.23, CAB_RED_LT,
                       side_col=CAB_RED_DK)
        cy = 0.5 * (y0 + y1)
        add_box_bounds(p, -0.46, 0.46, cy - 0.009, cy + 0.009, 0.23, 0.25, CHROME,
                       side_col=CHROME_DK)

    # Orqa panel ramkasi
    add_box_bounds(p, -0.60, -0.55, 0.90, 1.70, -0.25, -0.18, CAB_RED_DK)
    add_box_bounds(p, 0.55, 0.60, 0.90, 1.70, -0.25, -0.18, CAB_RED_DK)
    add_box_bounds(p, -0.55, 0.55, 1.65, 1.70, -0.25, -0.18, CAB_RED_DK)
    # Panel yuzasi
    add_box_bounds(p, -0.55, 0.55, 0.90, 1.65, -0.24, -0.20, DARK_METAL)
    # Asboblar osiladigan reyka
    add_box_bounds(p, -0.52, 0.52, 1.54, 1.57, -0.20, -0.185, RACK_GRAY)

    # 4 ta gayka kalit (chap tomonda)
    wrenches = [
        (-0.46, 0.36),
        (-0.35, 0.31),
        (-0.24, 0.26),
        (-0.13, 0.22),
    ]
    for wx, wl in wrenches:
        top_y = 1.52
        bot_y = top_y - wl
        add_box_bounds(p, wx - 0.012, wx + 0.012, bot_y + 0.03, top_y - 0.03, -0.18, -0.16, CHROME)
        add_box_bounds(p, wx - 0.026, wx + 0.026, top_y - 0.03, top_y, -0.18, -0.16, CHROME_DK)
        add_box_bounds(p, wx - 0.022, wx + 0.022, bot_y, bot_y + 0.03, -0.18, -0.16, CHROME_DK)

    # Bolg'a (o'rtada)
    add_box_bounds(p, 0.028, 0.052, 1.12, 1.46, -0.18, -0.16, WOOD_HDL)
    add_box_bounds(p, -0.04, 0.12, 1.45, 1.52, -0.185, -0.155, DARK_METAL)
    add_box_bounds(p, 0.12, 0.15, 1.46, 1.51, -0.18, -0.16, CHROME_DK)

    # 4 ta otvyortka (o'ng tomonda)
    drivers = [
        (0.24, CAB_RED),
        (0.32, GRIP_YEL),
        (0.40, GRIP_BLUE),
        (0.48, CAB_RED),
    ]
    for dx, dcol in drivers:
        add_box_bounds(p, dx - 0.015, dx + 0.015, 1.36, 1.50, -0.182, -0.158, dcol)
        add_box_bounds(p, dx - 0.005, dx + 0.005, 1.14, 1.36, -0.175, -0.165, CHROME)

    return p


def build_shina_uyumi():
    """Metall javonda ikki qavat tik turgan shinalar (1.50 x 1.40 x 0.70). Oldi +Z."""
    p = Part('shina_uyumi')

    # 4 ta burchak ustun
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            cx, cz = sx * 0.725, sz * 0.325
            add_box_bounds(p, cx - 0.025, cx + 0.025, 0.00, 1.40, cz - 0.025, cz + 0.025, RACK_GRAY)

    # Shina ko'taruvchi gorizontal relslar (2 qavat)
    for y0, y1 in ((0.14, 0.18), (0.80, 0.84)):
        for sz in (-1.0, 1.0):
            cz = sz * 0.18
            add_box_bounds(p, -0.70, 0.70, y0, y1, cz - 0.02, cz + 0.02, RACK_DK)

    # Yon ko'ndalang to'sinlar (ustundan 5 mm ichkarida z-fight bo'lmasligi uchun)
    for sx in (-1.0, 1.0):
        cx = sx * 0.725
        for y0, y1 in ((0.14, 0.18), (0.80, 0.84), (1.35, 1.40)):
            add_box_bounds(p, cx - 0.02, cx + 0.02, y0, y1, -0.30, 0.30, RACK_GRAY)

    # 8 ta tik turgan shina (har qavatda 4 tadan)
    for cy in (0.42, 1.08):
        for cx in (-0.495, -0.165, 0.165, 0.495):
            add_torus_wheel_x(p, cx, cy, 0.0, 0.30, 0.105, RUBBER, n_maj=10, n_min=4)

    return p


def build_yuvish_apparati():
    """G'ildirakli yuqori bosimli yuvish apparati (0.60 x 1.00 x 0.75)."""
    p = Part('yuvish_apparati')

    # 2 ta orqa g'ildirak va o'q
    for sx in (-1.0, 1.0):
        add_cyl_x(p, sx * 0.27, 0.14, -0.20, 0.14, 0.06, RUBBER, n=10, cap_col=WARN_YEL)
    add_cyl_x(p, 0.0, 0.14, -0.20, 0.018, 0.48, CHROME_DK, n=6)

    # Oldingi rezina tayanch oyoq
    add_box_bounds(p, -0.18, 0.18, 0.00, 0.08, 0.26, 0.34, RUBBER)

    # Taglik platforma
    add_box_bounds(p, -0.22, 0.22, 0.08, 0.16, -0.34, 0.34, DARK_METAL)

    # Sariq asosiy korpus va ustki qopqoq
    add_box_bounds(p, -0.21, 0.21, 0.16, 0.52, -0.28, 0.28, WARN_YEL,
                   side_col=WARN_YEL_DK, back_col=WARN_YEL_DK)
    add_box_bounds(p, -0.20, 0.20, 0.52, 0.68, -0.24, 0.20, WARN_YEL_LT,
                   side_col=WARN_YEL, back_col=WARN_YEL_DK)

    # Old boshqaruv paneli va buragich
    add_box_bounds(p, -0.15, 0.15, 0.34, 0.50, 0.28, 0.31, DARK_METAL)
    add_cyl_z(p, 0.0, 0.42, 0.31, 0.34, 0.035, CAB_RED, n=6)

    # Oldingi suv chiqarish shtutseri (z = +0.375)
    add_cyl_z(p, 0.0, 0.22, 0.28, 0.375, 0.022, CHROME, n=6)

    # Qora surish tutqichi (y = 1.000)
    for sx in (-1.0, 1.0):
        add_rod(p, (sx * 0.18, 0.50, -0.24), (sx * 0.18, 0.98, -0.355), 0.020, 0.020, RUBBER, n=6)
    add_cyl_x(p, 0.0, 0.98, -0.355, 0.020, 0.40, RUBBER, n=6)

    # Chap tomonga o'ralgan shlang
    add_torus_wheel_x(p, -0.25, 0.46, 0.02, 0.14, 0.028, RUBBER, n_maj=10, n_min=5)
    add_box_bounds(p, -0.26, -0.21, 0.56, 0.60, -0.02, 0.06, DARK_METAL)

    # O'ng tomonga ilingan yuvish to'pponchasi
    add_box_bounds(p, 0.21, 0.26, 0.44, 0.48, -0.04, 0.04, DARK_METAL)
    add_box_bounds(p, 0.23, 0.27, 0.42, 0.56, -0.08, 0.06, RUBBER)
    add_box_bounds(p, 0.235, 0.265, 0.46, 0.52, 0.06, 0.12, WARN_YEL)
    add_cyl_y(p, 0.25, 0.56, 0.94, 0.02, 0.014, 0.012, CHROME, n=6)
    add_cyl_y(p, 0.25, 0.94, 0.98, 0.02, 0.020, 0.016, DARK_METAL, n=6)

    return p


def build_moyka_chotka():
    """Avtomat moykaning tik aylanadigan cho'tkasi (0.90 x 2.40 x 0.90). O'qi x=0, z=0."""
    p = Part('moyka_chotka')

    # Pastki flanes, markaziy metall o'q va ustki flanes
    add_cyl_y(p, 0.0, 0.00, 0.06, 0.0, 0.08, 0.08, DARK_METAL, n=8)
    add_cyl_y(p, 0.0, 0.06, 2.34, 0.0, 0.048, 0.048, CHROME, n=8)
    add_cyl_y(p, 0.0, 2.34, 2.40, 0.0, 0.09, 0.09, DARK_METAL, n=8)

    # 4 qavat yulduzsimon kesimli ko'k tuklar (qavatlar orasida 20 mm farq)
    n_pts = 12
    r_out, r_in = 0.45, 0.30
    tiers = [
        (0.08, 0.62, 0.0, BRUSH_BLUE, BRUSH_BLUE_DK),
        (0.64, 1.18, math.pi / n_pts, BRUSH_BLUE_LT, BRUSH_BLUE),
        (1.20, 1.74, 0.0, BRUSH_BLUE, BRUSH_BLUE_DK),
        (1.76, 2.30, math.pi / n_pts, BRUSH_BLUE_LT, BRUSH_BLUE),
    ]
    for y0, y1, ang0, c_side, c_cap in tiers:
        pts_xz = []
        for i in range(n_pts * 2):
            a = ang0 + 2.0 * math.pi * i / (n_pts * 2)
            r = r_out if (i % 2 == 0) else r_in
            pts_xz.append((r * math.cos(a), r * math.sin(a)))
        add_extruded_poly_y(p, pts_xz, y0, y1, c_cap, col_side=c_side, col_bot=c_cap)

    return p


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # (name, builder, target_xyz, flags, tri_limit)
    specs = [
        ('kotargich', build_kotargich, (3.50, 2.90, 0.60), '', 500),
        ('kotargich_qol', build_kotargich_qol, (2.90, 0.50, 2.20), '', 500),
        ('asbob_javoni', build_asbob_javoni, (1.20, 1.70, 0.50), '', 700),
        ('shina_uyumi', build_shina_uyumi, (1.50, 1.40, 0.70), '', 900),
        ('yuvish_apparati', build_yuvish_apparati, (0.60, 1.00, 0.75), '', 600),
        ('moyka_chotka', build_moyka_chotka, (0.90, 2.40, 0.90), '', 500),
    ]

    ordered = []
    build_errs = []
    for name, fn, tgt, flags, limit in specs:
        part = fn()
        grp = [part]
        ordered.append(part)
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
    assert size_bytes <= 400 * 1024, f'GLB too large: {size_kb:.1f} KB > 400 KB'

    rep_dir = os.path.join(ROOT, 'export')
    os.makedirs(rep_dir, exist_ok=True)
    with open(os.path.join(rep_dir, 'servis_tekshiruv.txt'), 'w', encoding='utf-8') as f:
        f.write(report + f'\nSIZE: {size_bytes} bytes ({size_kb:.1f} KB)\n')


if __name__ == '__main__':
    main()
