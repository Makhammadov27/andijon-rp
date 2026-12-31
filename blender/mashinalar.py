# Tayyor (yuklab olingan) mashina modellarini o'yin uchun yengil GLB qiladi.
#   blender -b --factory-startup -P blender/mashinalar.py -- [malibu onix ...] [--preview papka]
# Manba: cars/ (GitHub'ga chiqmaydi). Natija: public/models/cars/<id>.glb va kocha.glb (turgan mashinalar)
import bpy, bmesh, sys, os, math, zipfile, tempfile, json, subprocess, shutil, re
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = ROOT+'/cars/', ROOT+'/public/models/cars/'
arg = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
PREV = arg[arg.index('--preview')+1] if '--preview' in arg else None
C = 'paint glass lens black rubber trim chrome alloy disc reflector head tail reverse amber plate mat gloss headtex tailtex tex'.split()
I = {n: i for i, n in enumerate(C)}; DEL = -1
lum = lambda c: float(c[0]*.3+c[1]*.59+c[2]*.11)
red = lambda c: c[0] > .12 and c[0] > 2.2*max(c[1], c[2])

# Har model: material nomi, obyekt nomi, o'rtacha rang -> sinf (yoki uchburchaklar bo'yicha massiv)
def malibu(m, o, c, uv):
    if m.startswith('Car_Paint'): return 'paint'
    if 'Glass' in m: return np.where(c.mean(1) > .2, I['lens'], I['glass'])
    if m.startswith('Car_Ext_ChromePlastic02'): return 'black'
    if m.startswith('Car_Ext_ChromePlastic'): return np.where(c.mean(1) > .25, I['alloy' if 'Wheel' in o else 'chrome'], I['black'])
    if m.startswith('Car_Ext_Image'): return np.where((uv[:, 0] > .5) & (uv[:, 1] > .84), DEL, I['tex'])
    if m.startswith('Car_Ext_Wheel'): return np.where(c.mean(1) > .12, I['disc'], I['rubber'])
    return 'mat'
ON = dict(ID85='paint', ID498='black', ID1810='alloy', ID74='chrome', ID61='glass', ID142='black', ID1830='rubber', ID118='tail', ID768='tail', ID1428='tail', ID1672='tail', ID518='tail', ID1394='chrome', ID204='reflector', ID219='reflector', ID570='amber', ID1714='disc', ID1746='disc', ID5063=DEL)
N2 = {'Car Paint PL': 'paint', 'Black Opaque  Glass': 'glass', 'chrome': 'chrome', 'redglass': 'tail', 'orangeglass': 'amber', 'TireProcedural': 'rubber', 'rim': 'alloy', 'brakedisk': 'disc', 'black': 'black', 'mattemetal': 'disc', 'Black leather': 'mat', 'AR3DMat Procedural Realistic Mirror': 'chrome'}
def nexia3(m, o, c, uv):
    if m.startswith('CarPlate'): return DEL
    if m.startswith('Automotive'): return 'head'
    if m.startswith('Low-Disp'): return 'glass'
    if m.startswith('Brushed'): return 'black'
    return 'paint'
SP = {'Carpaint': 'paint', 'glass': 'glass', 'glass_D': 'glass', 'glass_iner': 'lens', 'Glass_Surr': 'black', 'phong3': 'tail', 'am5eunew1_rearlights_light': 'tail', 'orange_Color': 'amber', 'mirror': 'chrome', 'Chrome': 'chrome', 'Chrome_Mat_Rough': 'chrome', 'Light_Chrome': 'reflector', 'SIRR_LIGHTS_F': 'head', 'Sparkrines': 'alloy', 'Sparkrines35': 'disc', 'Sparkllantas': 'rubber', 'Plastic_Black': 'black', 'chassis': 'black', 'escudo': 'chrome', 'am5eunew1_raceparts': 'black'}
def damas(m, o, c, uv):
    if m == 'default': return 'paint'
    if m == 'default_1': return np.where((c[:, 0] > .1) & (c[:, 0] > 2*c[:, 1]), I['tail'], I['reflector'])
    if m == 'material_33': return 'headtex'
    if m == 'Mat.2_1': return 'glass'
    if m == 'Mat.3': return 'amber'
    if m == 'RandomColor_17': return 'rubber'
    return 'mat'
def tracker(m, o, c, uv):
    if m in ('CarPaint', 'Car_P_Normal'): return 'paint'
    if m == 'Plate1': return DEL
    if m in ('Windows', 'D_windows', 'Roof_glass', 'Glass_N', 'Glass_N_2'): return 'glass'
    if m in ('Light_Glass1', 'Light_glaass', 'EXT_L_Glass'): return 'lens'
    if m in ('Light_Red_glass', 'EXT_Red_glass'): return 'tail'
    if m == 'Light_Chorme': return 'reflector'
    if m == 'RimChrome': return 'alloy'
    if m == 'Disk': return 'disc'
    if m in ('Tire', 'rubber', 'EXT_rubber'): return 'rubber'
    if m in ('EXT_Chrome1', 'Chrome_N1', 'Chrome_Normal_2', 'mirrors', 'Roof_Chrome1', 'Dash_Chrome', 'Seat_Chrome', 'Door_Chrome1'): return 'chrome'
    if m in ('EXT_Plastic1', 'EXT_Black_Metal', 'Light_BlasckP', 'Glass_surr', 'Chassis', 'Black_Normal', 'Ext_Metal', 'METN_Normal', 'Rim_C2', 'Rim_Black', 'black_Screen'): return 'black'
    return 'mat'
def captiva(m, o, c, uv):
    ol = o.lower()
    if m in ('CarPaint_Mat', 'CarPaint_sencor'): return 'paint'
    if m == 'plates': return DEL
    if m in ('material', 'windows', 'glass_stinted'): return 'glass'
    if m in ('red_glass', 'chromered', 'Chromered__beehive'): return 'tail'
    if m == 'd_chromered': return 'tail' if 'rear' in ol or 'trunk' in ol else 'black'
    if m == 'chromeorange': return 'amber'
    if m in ('Lights', 'lightcold'): return 'head'
    if m == 'tyres': return 'rubber'
    if m == 'discbrake': return 'disc'
    if m in ('Alum_Br', 'metalgraphite_Airbag'): return 'alloy'
    if m in ('chrome1', 'Chrome_Br', 'template_chrome', 'Chrome_Lines1', 'sqare_chrome', 'gold1', 'Gold_SQ', 'chevrolet', 'CAPTIVA', 'aluminiumshiny_D'): return 'chrome'
    if m in ('blackp', 'plasticrough', 'SQ_Blackp', 'Sensor_Plas'): return 'black'
    if m == 'plasticdiffuse': return 'mat' if ol.startswith('int') else 'black'
    return 'mat'
def chazor(m, o, c, uv):
    if m == 'CarPaint': return 'paint'
    if m in ('Glass', 'D_Glass'): return 'glass'
    if m == 'Light_glass': return 'lens'
    if m in ('Red_emiss', 'mk_reflector_red'): return 'tail'
    if m == 'mk_reflector_white': return 'head'
    if m in ('tire', 'rubber'): return 'rubber'
    if m == 'CHROME': return 'chrome'
    if m in ('Bkack_SH', 'Plastic', 'Plastic_R', 'Plastic_B', 'Chassis'): return 'black'
    return 'mat'
def seal6(m, o, c, uv):
    ol = o.lower()
    if m == 'phong1AO_CarPaint': return 'paint'
    if m in ('windows', 'D_glass', 'map_C_plast_c', 'dfrost'): return 'glass'
    if m in ('light_glass1', 'glass_L_HL', 'tl_gl', 'map_C_glass'): return 'lens'
    if m in ('red_mapr_glass', 'red_Light', 'material_31', 'phong31'): return 'tail'
    if m == 'material': return 'head'
    if m == 'reflector': return 'reflector'
    if m in ('tire_1_R', 'tire_2_R', 'rubber'): return 'rubber'
    if m in ('rimAO', 'rim_Metal'): return 'alloy'
    if m == 'disk_AO': return 'disc'
    if m == 'MAPC': return 'tail' if 'red' in ol else 'chrome'
    if m in ('chrome', 'chrome_AO', 'metal_HL', 'logo_AO', 'TL_MET'): return 'chrome'
    if m in ('plstic_R', 'plastic_SH', 'llight_Black_SH', 'TL_PLASt_SH', 'under', 'HL_PR', 'tl_R'): return 'black'
    return 'mat'
def cobalt(m, o, c, uv):
    if m == 'Realistic_Car_Paint': return 'paint'
    if m == 'Car_windshield_glass': return 'glass'
    if o.startswith('lanterna_glass'): return 'tail'
    if m in ('left_front_light', 'right_front_light'): return 'head'
    if m in ('left_rear_light', 'right_rear_light'): return 'tail'
    if m == 'roda': return 'alloy'
    if m == 'escape': return 'disc' if 'roda' in o else 'chrome'
    if m == 'bump_front_ok': return 'rubber' if 'roda' in o else 'black'
    if m == 'bancos.4': return 'chrome' if 'bump' in o else 'mat'
    return 'mat'
def matiz(m, o, c, uv):
    if m == 'Car_Paint': return 'paint'
    if m == 'Car_windshield_glass': return 'glass'
    if o.startswith('lanterna_glass'): return 'tail'
    if m in ('Car_windshield_glass_rearlights', 'rear_light_glass'): return 'lens'
    if m in ('rear_lamp', 'rear_brake_light', 'material'): return 'tail'
    if m == 'Material': return 'tail' if 'lights' in o.lower() else 'black'
    if m in ('turn_signals', 'front_turn_signals', 'rear_turn_signals'): return 'amber'
    if m == 'wheelrim': return 'alloy'
    if m == 'tire': return 'rubber'
    if m in ('Brake_disck_coroded', 'brake_disc1'): return 'disc'
    if m in ('Chrome', 'mirrors'): return 'chrome'
    if m in ('black', 'Car_plastic_dark', 'Car_antichrome', 'chassis', 'fail', 'material_30', 'material_32', 'material_36'): return 'black'
    return 'mat'
def k3(m, o, c, uv):
    if m.startswith('carpaint'): return 'paint'
    if m.startswith('name_plate'): return DEL
    if m.startswith('glass'): return 'glass'
    if m.startswith(('head_lamp_turn', 'side_mirror_lamp', 'rear_signal_turn')): return 'amber'
    if m.startswith('head_lamp'): return 'head'
    if m.startswith(('rear_signal', 'rear_straight_light', 'tailgate_light', 'reflector')): return 'tail'
    if m.startswith('backup_light'): return 'reverse'
    if m.startswith('Tire_RL'): return 'rubber'
    if m.startswith(('wheel_chrome', 'bolt', 'wheellogo')): return 'alloy'
    if m.startswith(('Disk', 'caliper')): return 'disc'
    if m.startswith(('silver', 'kia_logo', 'k3_logo', 'mirror', 'dark_chrome', 'metal_paint')): return 'chrome'
    if m.startswith(('black', 'nonglossy_paint_black', 'highglossy_paint_black', 'wheel_black_metal', 'gray_plastic')): return 'black'
    return 'mat'
def k5(m, o, c, uv):
    if m.startswith('primary'): return 'paint'
    if m.startswith('window_lf'): return 'glass'
    if m == 'bumper_r.1': return DEL
    if o.startswith('headlight'): return 'head'
    if o.startswith(('taillight', 'brakelight')): return 'tail'
    if o.startswith('reversinglight'): return 'reverse'
    if o.startswith('indicator'): return 'amber'
    if o.startswith('fara'): return 'tail' if o == 'fara.002' else 'lens'
    if o.startswith('wheel_lf'): return 'alloy'
    if o.startswith('hub_'): return 'disc'
    if m.startswith('secondary'): return 'black'
    if o.startswith(('interior', 'seats', 'steeringwheel', 'dials', 'dlf', 'dlr', 'drf', 'drr', 'extra_')): return 'mat'
    if o.startswith(('grill', 'bumper_', 'motor', 'suspension', 'chassis', 'bodyshell', 'bonnet', 'boot', 'boorstuff', 'door_', 'misc_c')): return np.where(c.mean(1) > .45, I['chrome'], I['black'])
    return 'mat'
def songplus(m, o, c, uv):
    ol = o.lower()
    if m == 'CarPaint': return 'paint'
    if m == 'glass': return 'glass'
    if m in ('red_glass', 'Light_ON', 'Red_Diam_N'): return 'tail'
    if m in ('mk_Led', 'Whilte_Emiss'): return 'head'
    if m == 'NCF_Light': return 'reflector'
    if m == 'tire': return 'rubber'
    if m == 'Metal': return 'disc'
    if m in ('material', 'alum'): return 'alloy'
    if m == 'chrome_1': return 'black' if ('black' in ol or 'piano' in ol) else 'chrome'
    if m in ('Black_Ext', 'Black_R', 'Black_S', 'B_Plas', 'mk_Plastic_Skin_Black'): return 'black'
    return 'mat'
def lacetti(m, o, c, uv):
    ol = o.lower()
    if m == 'primary': return 'paint'
    if m == 'chassis.0': return 'glass'
    if m == 'glass':
        if 'st.002' in ol: return 'lens'
        if 'st.001' in ol: return 'head'
        if 'fara' in ol or 'st_' in ol: return 'tail'
        return 'glass'
    if m == 'Faralar_on.0': return 'head'
    if m == 'right_front_light':
        if 'rear_light' in ol: return 'reverse'
        if 'salon' in ol: return 'mat'
        return 'head'
    if m in ('right_rear_light', 'arxa_stop.0'): return 'tail'
    if m in ('povorotnikler.0', 'povorotnikler.1'): return 'amber'
    if m == 'povo.2': return 'reverse'
    if m in ('unnamed.002', 'unnamed.004', 'unnamed.006'): return 'rubber'
    if m in ('unnamed.003', 'unnamed.005', 'unnamed.007'): return 'alloy'
    if m == 'unnamed.0': return 'black' if 'bumper' in ol else ('mat' if 'chassis' in ol else 'rubber')
    if m == 'unnamed.1': return 'alloy'
    if m in ('chassis.4', 'chassis.10', 'door_lf_ok.6'): return 'chrome'
    if m in ('chassis.5', 'chassis.8', 'chassis.9', 'chassis.11', 'door_lf_ok.7', 'bumper_r.3', 'bumper_r.4'): return 'black'
    return 'mat'
def labo(m, o, c, uv):
    if m == 'Car_paint': return 'paint'
    if m == 'Glass_clean': return 'glass'
    if m in ('License_plate', 'Licence_plate_metal'): return DEL
    if m == 'headlights_chrome': return 'head'
    if m == 'taillights': return 'tail'
    if m == 'blink_lights': return 'amber'
    if m == 'Tyre': return 'rubber'
    if m == 'Steel': return 'alloy'
    if m == 'mirrors': return 'chrome'
    if m in ('ext_plastic', 'Black_plastic_PL', 'insta_black', 'Carbon_Fiber_Procedural', 'Metal_Mesh_Grill', 'Iron_Clean_Distorted'): return 'black'
    return 'mat'
def avtobus(m, o, c, uv):
    ol = o.lower()
    if 'material.056' in ol or 'material.080' in ol: return DEL
    if m == 'Material' and 'material.0' not in ol: return 'glass'
    if 'material.020' in ol or 'material.005' in ol: return 'head'
    if 'material.036' in ol: return 'rubber'
    if 'material.033' in ol or 'material.057' in ol: return 'alloy'
    if 'material.037' in ol or 'material.034' in ol: return 'disc'
    if 'material.046' in ol: return 'tail'
    if m == 'Base_Color' or 'material.016' in ol: return 'paint'
    if m == 'Badge_Color': return 'chrome'
    if m in ('Black_Paint_Inside', 'Door_Border', 'Spilter', 'Steering_Wheel') or 'material.004' in ol or 'material.015' in ol or 'material.026' in ol or 'material.045' in ol or 'material.042' in ol: return 'black'
    return np.where((c[:, 0] > .25) & (c[:, 0] > 2.2*np.maximum(c[:, 1], c[:, 2])), I['tail'], I['mat'])
def isuzu(m, o, c, uv):
    if m in ('Paint5Mtl', 'Paint6Mtl', 'Paint1Mtl'): return 'paint'
    if m == 'Plate1Mtl': return DEL
    if m in ('LMirrorGlass1Mtl', 'Meshpart70Mtl'): return 'glass'
    if m in ('Meshpart79Mtl', 'Meshpart83Mtl'): return 'amber'
    if m == 'Meshpart19Mtl': return 'head'
    if m in ('Meshpart31Mtl', 'Meshpart32Mtl'): return 'tail'
    if m in ('Meshpart37Mtl', 'Meshpart30Mtl'): return 'alloy'
    if m in ('Meshpart2Mtl', 'Meshpart3Mtl', 'Meshpart1Mtl', 'Meshpart13Mtl', 'Meshpart49Mtl', 'Meshpart61Mtl', 'Meshpart17Mtl', 'LMirrorStalk1Mtl', 'Part1Mtl', 'Part7Mtl'): return 'black'
    return 'mat'
def gentra(m, o, c, uv):
    if m == 'carpaint': return 'paint'
    if m in ('LicPlate_black', 'LicPlate_white', 'LicPlate_yellow', 'LicPlate_blue'): return DEL
    if m in ('windowglass', 'darkglass'): return 'glass'
    if m == 'clearglass': return 'lens'
    if m == 'redglass': return 'tail'
    if m == 'orangeglass': return 'amber'
    if m == 'material': return 'alloy'
    if m == 'tire': return 'rubber'
    if m == 'brakedisk': return 'disc'
    if m == 'chrome': return 'chrome'
    if m == 'black': return 'black'
    return 'mat'
def k5_shift(o, v):
    if o.name == 'wheel_lf.2':
        v = v.copy()
        v[:, 2] += 0.07
    return v
tab = lambda t: lambda m, o, c, uv: t.get(m, 'mat')
CARS = { # uzunligi (m), turgan mashinadagi raqam balandligi (old, orqa)
 'malibu': dict(src='chevrolet-malibu-xl-2023.zip', f=malibu, L=4.93, body=42000, flip=True, tyre=.69),
 'onix': dict(src='chevrolet-onix-2024.zip', f=tab(ON), L=4.16, body=40000),
 'nexia2': dict(src='daewoo-nexia-2.zip', f=tab(N2), L=4.51, body=42000, plate=(.475, .835)),
 'nexia3': dict(src='nexia3.zip', f=nexia3, L=4.33, body=40000),
 'spark': dict(src='2012_chevrolet_spark_gt_1.2_lt.glb', f=tab(SP), L=3.64, body=42000, plate=(.44, .80)),
 'damas': dict(src='damas_v2.glb', f=damas, L=3.485, body=40000, group=True, rest=(3000, 1700), plate=(.50, .94)),
 'tracker': dict(src='2022_chevrolet_tracker_rs_335t.glb', f=tracker, L=4.27, body=42000),
 'captiva': dict(src='2024_chevrolet_captiva_premier_xl.glb', f=captiva, L=4.71, body=42000),
 'chazor': dict(src='2025_byd_seal_5_dm-i_chazor_king_destroyer_05.glb', f=chazor, L=4.78, body=42000, plate=(.44, .495)),
 'seal6': dict(src='2025_byd_seal_6_dm-i_touring.glb', f=seal6, L=4.83, body=42000, plate=(.545, .463)),
 'cobalt': dict(src='chevrolet_cobalt_ltz_2014.glb', f=cobalt, L=4.48, body=42000, plate=(.44, .485), skip=lambda o, v: o.name.startswith('roda') and not o.name.startswith(('roda.002_', 'roda.004_', 'roda.008_', 'roda.012_'))),
 'matiz': dict(src='daewoo_matiz.glb', f=matiz, L=3.50, body=40000, plate=(.42, .64), skip=lambda o, v: v[:, 2].min() < -0.75),
 'k3': dict(src='kia-k3-hatchback-2024.zip', f=k3, L=4.30, body=42000, skip=lambda o, v: 'Lights_On' in o.name or 'Turn_Signal' in o.name or o.name == '00_mi005 f_signal_ramp'),
 'k5': dict(src='kia-k5-2025.zip', f=k5, L=4.91, body=42000, plate=(.44, .425), shift=k5_shift),
 'lacetti': dict(src='lacetti_uzb.glb', skip=lambda o, v: o.name.startswith(('boot_unnamed', 'boot_boot')), f=lacetti, L=4.515, body=42000, plate=(.44, .78), wdmin=.1),
 'labo': dict(src='suzuki_carry_kei_truck_1993.glb', f=labo, L=3.30, body=42000, dmin=.42, plate=(.42, None)),
 'songplus': dict(src='2022_byd_song_plus_ev.glb', f=songplus, L=4.71, body=42000, plate=(.6, .615)),
 'avtobus': dict(src='man_lions_city_12g_efficiencyhybrid.glb', f=avtobus, L=12.0, body=42000, lod=(5200, 2000), wmin=.18, wrat=.75, dmin=.75, dmax=1.25, wdmax=.7, wh_in=.45, wh_out=.25, wout=True, plate=(None, .65), skip=lambda o, v: v[:, 2].min() < 0.9 or v[:, 2].max() > 2.0),
 'isuzu': dict(src='isuzu_elf_series.glb', f=isuzu, L=7.2, body=42000, lod=(5200, 2000), wmin=.18, wrat=.75, dmin=.52, dmax=.95, wdmax=.65),
 'gentra': dict(src='ravon_gentra_2015_3ds.glb', f=gentra, L=4.52, body=42000),
}

def image(im, cache={}):
    if im.name not in cache:
        w, h = im.size; a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]
        if im.colorspace_settings.name == 'sRGB': a = np.where(a <= .04045, a/12.92, ((a+.055)/1.055)**2.4)
        cache[im.name] = a
    return cache[im.name]
def base(m): # material rangi va teksturasi
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.use_nodes else None
    if not b: return np.array((.5, .5, .5)), None
    s = b.inputs['Base Color']; f = np.array(s.default_value[:3])
    if not s.links: return f, None
    todo, seen, img = [s.links[0].from_node], set(), None; f = np.ones(3)
    while todo: # aralashtirish tugunlari ichidan rasm va doimiy rangni topish
        n = todo.pop()
        if n.name in seen: continue
        seen.add(n.name)
        if n.type == 'TEX_IMAGE' and n.image and n.image.size[0]: img = n.image
        for q in n.inputs:
            if q.links: todo.append(q.links[0].from_node)
            elif n.type == 'MIX' and q.type == 'RGBA' and q.enabled: f = f*np.array(q.default_value[:3])
    return f, img
def islands(F, n):
    L = np.arange(n)
    while True:
        m = L[F].min(1); N = L.copy()
        for k in range(3): np.minimum.at(N, F[:, k], m)
        N = N[N]; N = N[N]
        if (N == L).all(): return L
        L = N

def load(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True); image.__defaults__[0].clear()
    p = SRC+spec['src']
    if p.endswith('.zip'):
        t = tempfile.mkdtemp(); z = zipfile.ZipFile(p); nl = z.namelist()
        n = next((n for n in nl if n.startswith('source/') and n.lower().endswith(('.glb', '.fbx'))), None)
        if not n: n = next((n for n in nl if n.lower().endswith(('.glb', '.fbx'))), None)
        if n: p = z.extract(n, t)
        else:
            n7 = next(n for n in nl if n.lower().endswith('.7z'))
            p7 = z.extract(n7, t)
            wr = r'C:\Program Files\WinRAR\WinRAR.exe'
            if os.path.exists(wr): subprocess.run([wr, 'x', '-ibck', '-y', p7, t+os.sep], check=True)
            else:
                z7 = shutil.which('7z')
                assert z7, '7z yoki WinRAR topilmadi'
                subprocess.run([z7, 'x', '-y', f'-o{t}', p7], check=True)
            found = [os.path.join(r, fn) for r, _, fns in os.walk(t) for fn in fns if fn.lower().endswith(('.glb', '.fbx'))]
            assert found, ('arxiv ichida model topilmadi', nl)
            p = found[0]
    (bpy.ops.import_scene.gltf if p.endswith('.glb') else bpy.ops.import_scene.fbx)(filepath=p); bpy.context.view_layer.update()
    V, F, U, K, Q, N, G, tex, off = [], [], [], [], [], [], [], {}, 0
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        me = o.data; me.calc_loop_triangles(); n, t = len(me.vertices), len(me.loop_triangles)
        if not t: continue
        M = np.array(o.matrix_world); v = np.empty(n*3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)@M[:3, :3].T+M[:3, 3]
        if spec.get('skip') and spec['skip'](o, v): continue
        if spec.get('shift'): v = spec['shift'](o, v)
        f = np.empty(t*3, np.int32); me.loop_triangles.foreach_get('vertices', f); l = np.empty(t*3, np.int32); me.loop_triangles.foreach_get('loops', l)
        mi = np.empty(t, np.int32); me.loop_triangles.foreach_get('material_index', mi)
        invM = np.linalg.pinv(M[:3, :3]) if abs(np.linalg.det(M[:3, :3])) < 1e-8 else np.linalg.inv(M[:3, :3])
        nr = np.empty(len(me.loops)*3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)[l]@invM
        nr /= np.linalg.norm(nr, axis=1, keepdims=True)+1e-9
        uv = np.zeros((t*3, 2), np.float32)
        if me.uv_layers: a = np.empty(len(me.loops)*2, np.float32); me.uv_layers[0].data.foreach_get('uv', a); uv = a.reshape(-1, 2)[l]
        vc = np.ones((t*3, 3), np.float32)
        if me.color_attributes:
            a = me.color_attributes[0]; b = np.empty(len(a.data)*4, np.float32); a.data.foreach_get('color', b); b = b.reshape(-1, 4)[:, :3]; vc = b[l] if a.domain == 'CORNER' else b[f]
        k = np.zeros(t, np.int32); uv3 = uv.reshape(-1, 3, 2); col = np.ones((t, 3))
        for i in range(max(1, len(o.material_slots))):
            s = mi == i if o.material_slots else np.ones(t, bool)
            if not s.any(): continue
            m = o.material_slots[i].material if o.material_slots else None; bc, im = base(m); c = np.repeat(bc[None], s.sum(), 0)*vc.reshape(-1, 3, 3)[s].mean(1); u = uv3[s].mean(1)
            if im: A = image(im); h, w = A.shape[:2]; c = c*A[(u[:, 1]%1*h).astype(int)%h, (u[:, 0]%1*w).astype(int)%w]
            nm = m.name if m else '-'; nm = nm[:-4] if len(nm) > 4 and nm[-4] == '.' and nm[-3:].isdigit() else nm
            q = spec['f'](nm, o.name, c, u); q = I[q] if isinstance(q, str) else q; k[s] = q; col[s] = c
            if im and np.any(np.isin(q, [I['tex'], I['headtex'], I['tailtex']])): tex['img'] = im
        V.append(v); F.append(f.reshape(-1, 3)+off); U.append(uv3); K.append(k); Q.append(col); N.append(nr.reshape(-1, 3, 3)); G.append(np.full(t, len(G))); off += n
    V, F, U, K, Q, N, G = [np.concatenate(x) for x in (V, F, U, K, Q, N, G)]
    tex = tex.get('img'); H = np.ptp(V[:, 2]); w = 5e-4*np.ptp(V, axis=0).max()/4.5
    _, ix, inv = np.unique(np.round(V/w).astype(np.int64), axis=0, return_index=True, return_inverse=True); V, F = V[ix], inv.reshape(-1)[F]
    g = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); one = np.zeros(len(F), bool); one[np.unique(np.sort(F, axis=1), axis=0, return_index=True)[1]] = True; g &= one # ustma-ust yuzalar ham kerak emas
    if spec.get('trim'): g &= spec['trim'](V, F)
    F, U, K, Q, N, G = F[g], U[g], K[g], Q[g], N[g], G[g]
    return V, F, U, K, Q, N, G, tex

def box(V, F, L): # har bo'lakning chegaralari
    u, i = np.unique(L[F[:, 0]], return_inverse=True); lo = np.full((len(u), 3), 1e9); hi = -lo
    for k in range(3): np.minimum.at(lo, i, V[F[:, k]]); np.maximum.at(hi, i, V[F[:, k]])
    return i, lo, hi
def align(V, F, spec): # 4 shinani topib, mashinani old tomoni -Y, o'qlar o'rtasi 0, metrda
    V = V.copy(); UF = V[F].reshape(-1, 3); z0 = UF[:, 2].min(); H = np.ptp(UF[:, 2]); L = islands(F, len(V)); i, lo, hi = box(V, F, L); d = hi-lo; c = (lo+hi)/2
    a = np.maximum(d[:, 0], d[:, 1]); b = np.minimum(d[:, 0], d[:, 1])
    wmin = spec.get('wmin', .28); wmax = spec.get('wmax', .55); wrat = spec.get('wrat', .55); ztol = spec.get('ztol', .06)
    s = (np.abs(a/d[:, 2].clip(1e-9)-1) < .06) & (b < wrat*a) & (d[:, 2] > wmin*H) & (d[:, 2] < wmax*H) & (np.abs(lo[:, 2]-z0) < ztol*H)
    assert s.sum() >= 4, ('shina topilmadi', s.sum())
    T = c[s]; mid = (T.min(0)+T.max(0))/2; Q4 = [T[((T[:, 0] > mid[0]) == p) & ((T[:, 1] > mid[1]) == q)].mean(0) for p, q in ((0, 0), (0, 1), (1, 0), (1, 1))]
    e = max(((Q4[2]+Q4[3]-Q4[0]-Q4[1])/2, (Q4[1]+Q4[3]-Q4[0]-Q4[2])/2), key=lambda v: np.hypot(v[0], v[1])) # uzun yo'nalish
    O = sum(Q4)/4; an = math.atan2(e[1], e[0]); V -= O; r = -math.pi/2-an; R = np.array(((math.cos(r), -math.sin(r), 0), (math.sin(r), math.cos(r), 0), (0, 0, 1))); return V@R.T, R
def frame(V, F, K, N, spec):
    V, R = align(V, F, spec); N = N@R.T
    # old tomon: orqa chiroqlar (qizil) qarama-qarshi tarafda
    t = np.isin(K, [I['tail']]); y = V[F].mean(1)[:, 1]
    flip = y[t].mean() < 0 if t.sum() > 20 else spec.get('flip', False)
    if spec.get('flip') is not None: flip = spec['flip']
    if flip: V = V*(-1, -1, 1); N = N*(-1, -1, 1)
    UF = V[F].reshape(-1, 3); s = spec['L']/np.ptp(UF[:, 1]); V = V*s; V[:, 2] -= UF[:, 2].min()*s; print('  o\'lcham', np.ptp(V[F].reshape(-1, 3), axis=0).round(2)); return V, N

def mesh(name, V, F, K, U=None, Q=None):
    me = bpy.data.meshes.new(name); u, i = np.unique(F, return_inverse=True); me.vertices.add(len(u)); me.vertices.foreach_set('co', V[u].astype(np.float32).ravel())
    me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index', i.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F)*3, 3, dtype=np.int32))
    for c in C: me.materials.append(MT[c])
    me.polygons.foreach_set('material_index', K.astype(np.int32)); me.update(calc_edges=True)
    if U is not None: me.uv_layers.new(name='UV').data.foreach_set('uv', U.astype(np.float32).ravel())
    if Q is not None: a = me.color_attributes.new('Q', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[np.repeat(Q, 3, 0), np.ones(len(Q)*3)].astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def decimate(o, n, tries=0):
    t = len(o.data.polygons)
    if t > n:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n/t; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        if len(me.polygons) > n*1.25 and tries < 6: # mayda bo'laklar qisilmasa, yaqin uchlar birlashtiriladi
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0015*1.8**tries); bm.to_mesh(me); bm.free(); decimate(o, n, tries+1)
def read(o):
    me = o.data; me.calc_loop_triangles(); t = len(me.loop_triangles); v = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', v); f = np.empty(t*3, np.int32); me.loop_triangles.foreach_get('vertices', f); l = np.empty(t*3, np.int32); me.loop_triangles.foreach_get('loops', l)
    k = np.empty(t, np.int32); me.loop_triangles.foreach_get('material_index', k); u = np.empty(len(me.loops)*2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); q = np.empty(len(me.loops)*4, np.float32); me.color_attributes['Q'].data.foreach_get('color', q)
    return v.reshape(-1, 3), f.reshape(-1, 3), k, u.reshape(-1, 2)[l].reshape(-1, 3, 2), q.reshape(-1, 4)[l].reshape(-1, 3, 4)[..., :3].mean(1)
DIR = [Vector((math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e))) for e, n in ((-.12, 14), (.08, 18), (.35, 14), (.75, 9), (1.25, 4)) for a in np.arange(n)*2*math.pi/n+e]
def cull(V, F, K, clear, eye=None): # tashqaridan (oyna orqali ham) ko'rinmaydigan uchburchaklar olib tashlanadi
    op = ~np.isin(K, clear); B = BVHTree.FromPolygons(V.tolist(), F[op].tolist()); P = V[F].mean(1); keep = np.zeros(len(F), bool)
    X = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); AR = np.linalg.norm(X, axis=1, keepdims=True); X /= AR+1e-12; T3 = V[F]
    BA = [(.8, .1, .1), (.1, .8, .1), (.1, .1, .8), (.45, .45, .1), (.1, .45, .45), (.45, .1, .45)]
    def seen(p, n):
        for d in DIR:
            s = n.dot(d)
            if abs(s) > .06 and B.ray_cast(p+n*(.0015 if s > 0 else -.0015), d)[0] is None: return True
        return False
    for i in range(len(F)):
        p, n = Vector(P[i]), Vector(X[i])
        # katta uchburchak qisman yopiq bo'lishi mumkin: bir necha nuqtasi tekshiriladi
        k = seen(p, n) or (AR[i, 0] > 6e-4 and any(seen(Vector(np.dot(b, T3[i])), n) for b in BA))
        if not k and eye: d = eye-p; q = d.length; k = B.ray_cast(p+d*(.003/q), d/q, q)[0] is None
        keep[i] = k
    return keep
class Smooth: # asl modelning silliq normallari: yuzadagi eng yaqin nuqtadan olinadi (bo'yoq va qolgani alohida)
    def __init__(s, V, F, N, K):
        s.V, s.t = V, []
        for g in (K == I['paint'], K != I['paint']): s.t.append((BVHTree.FromPolygons(V.tolist(), F[g].tolist()) if g.any() else None, F[g], N[g]))
    def at(s, paint, p, n):
        B, F, N = s.t[0 if paint else 1]
        if not B: return None
        for r in (.003, .012, .05):
            c = []
            for q, fn, j, d in B.find_nearest_range(p, r):
                if abs(fn.dot(n)) > .5: c.append((d, j, q))
            if c:
                d, j, q = min(c, key=lambda x: x[0]); A, b, cc = [s.V[i] for i in F[j]]; e0, e1, e2 = b-A, cc-A, np.array(q)-A; d00, d01, d11, d20, d21 = e0@e0, e0@e1, e1@e1, e2@e0, e2@e1; D = d00*d11-d01*d01
                if abs(D) < 1e-18: v = w = 1/3
                else: v, w = (d11*d20-d01*d21)/D, (d00*d21-d01*d20)/D
                m = Vector(N[j][0]*(1-v-w)+N[j][1]*v+N[j][2]*w); return None if m.length < .1 else m.normalized()
def normals(o, sm):
    me = o.data; out = [None]*len(me.loops); mesh_n = [Vector(x.vector) for x in me.vertex_normals]
    for p in me.polygons:
        n = p.normal.copy(); c = p.center.copy(); pt = p.material_index == I['paint']
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index; co = me.vertices[vi].co; m = sm.at(pt, co.lerp(c, .02), n)
            if m is None: m = mesh_n[vi] if mesh_n[vi].dot(n) > .7 else n
            q = m.dot(n); out[li] = m if q > .3 else (-m if q < -.3 else n)
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.normals_split_custom_set(out)
def simplify(v, f, k, u, q, paint, rest, name): # bo'yoq va qolgan qismlar alohida soddalashtiriladi
    P = []
    for s, lim in ((k == I['paint'], paint), (k != I['paint'], rest)):
        if s.any(): o = mesh(name, v, f[s], k[s], u[s], q[s]); decimate(o, lim); P.append(o)
    return join(P, name)
LIN = dict(glass=(.018, .024, .028), lens=(.5, .53, .55), black=(.014,)*3, rubber=(.016,)*3, trim=(.02,)*3, chrome=(.55, .56, .57), alloy=(.42, .44, .46), disc=(.2,)*3, reflector=(.55, .56, .58), head=(.7, .7, .68), tail=(.32, .008, .01), reverse=(.7,)*3, amber=(.6, .16, .01), plate=(.75,)*3)
def put(o, name, f): # yakuniy uchlar rangi
    me = o.data; a = me.color_attributes.get(name) or me.color_attributes.new(name, 'BYTE_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[f.clip(0, 1), np.ones(len(f))].astype(np.float32).ravel()); me.color_attributes.active_color = a; me.color_attributes.render_color_index = me.color_attributes.find(name)
def ao(o, dist=.5): # har uchda ikki tomonlama ochiqlik; bo'yoqda esa faqat balandlikka qarab (dog' chiqmasin)
    me = o.data; n = len(me.vertices); v = np.empty(n*3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); vn = np.empty(n*3, np.float32); me.vertex_normals.foreach_get('vector', vn); vn = vn.reshape(-1, 3)
    m = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', m); op = [tuple(p.vertices) for p, x in zip(me.polygons, m) if x not in (I['glass'], I['lens'])]; bv = BVHTree.FromPolygons(v.tolist(), op); out = np.ones(n)
    ga = math.pi*(3-5**.5); H = [Vector((math.cos(j*ga)*math.sqrt((j+.5)/20), math.sin(j*ga)*math.sqrt((j+.5)/20), math.sqrt(1-(j+.5)/20))) for j in range(20)]
    for i in range(n):
        p, best = Vector(v[i]), 0
        for s in (1, -1):
            N = Vector(vn[i])*s
            if N.length < .5: best = 1; break
            q = N.to_track_quat('Z', 'Y'); acc = 0; b = p+N*.004
            for h in H:
                d = q@h; t = bv.ray_cast(b, d, dist)[3]; g = b.z/-d.z if d.z < -1e-3 else 9; t = min(t if t is not None else 9, g); acc += min(1, t/dist)
            best = max(best, acc/20)
        out[i] = best
    li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); A = out[li]; ml = np.repeat(m, lt); z = v[li][:, 2]; e = np.clip((z-.1)/.65, 0, 1); pa = np.minimum(1, .5+.55*e*e*(3-2*e)); return np.where(ml == I['paint'], pa/1.12, A)[:, None]
def lodwheel(D, W, R, wd, n, color): # turgan mashina g'ildiragi: yaqinda soddalashtirilgan, uzoqda silindr
    sc = bpy.context.scene
    if n:
        o = bpy.data.objects.new('lw', W.data.copy()); sc.collection.objects.link(o); v, f, kk, u, q = read(o); i, lo, hi = box(v, f, islands(f, len(v))); s = ((hi-lo).max(1) > .11)[i]; bpy.data.objects.remove(o); o = mesh('lw', v, f[s], kk[s], u[s], q[s]); decimate(o, n); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); q, _ = color(o, np.full((len(o.data.loops), 1), .8), True)
    else:
        S = 14; r = [(R, -wd/2), (R, wd/2), (R*.68, wd/2), (R*.62, wd*.36), (0, wd*.4)]; me = bpy.data.meshes.new('lw'); vs = [(x, a*math.cos(j*2*math.pi/S), a*math.sin(j*2*math.pi/S)) for a, x in r for j in range(S)]; fs, cs = [], []
        for i in range(4):
            for j in range(S): k = (j+1)%S; fs += [(i*S+j, i*S+k, (i+1)*S+k), (i*S+j, (i+1)*S+k, (i+1)*S+j)][:1 if i == 3 else 2]; cs += [(.02,)*3 if i < 2 else (.3, .31, .32)]*(1 if i == 3 else 2)
        me.from_pydata(vs, [], fs); me.uv_layers.new(name='UV'); me.color_attributes.new('Q', 'FLOAT_COLOR', 'CORNER'); q = np.repeat(np.array(cs), 3, 0)
        for c in C: me.materials.append(MT[c])
        o = bpy.data.objects.new('lw', me); sc.collection.objects.link(o)
    o.data.color_attributes['Q'].data.foreach_set('color', np.c_[q, np.ones(len(q))].astype(np.float32).ravel()); m = D.matrix_basis.copy(); o.data.transform(m)
    if m.determinant() < 0: o.data.flip_normals()
    return o
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o
def strip(o, uv): # ishlatilmagan material va qatlamlar
    me = o.data
    for n in [a.name for a in me.color_attributes if a.name != 'Col']: me.color_attributes.remove(me.color_attributes[n])
    if not uv:
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    bpy.context.view_layer.objects.active = o; bpy.ops.object.material_slot_remove_unused()
def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_yup=True, export_animations=False, export_extras=True, export_image_format='JPEG', export_jpeg_quality=82); print('  ', os.path.basename(path), os.path.getsize(path)//1024, 'KB')

def materials(tex):
    global MT; MT = {}
    for c in C:
        m = bpy.data.materials.get(c)
        if m: m.name = c+'_eski'
        m = MT[c] = bpy.data.materials.new(c); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = dict(paint=.25, chrome=.1, alloy=.3, glass=.02, gloss=.15).get(c, .5); b.inputs['Metallic'].default_value = 1. if c in ('chrome', 'reflector') else 0.
        if c.endswith('tex') and tex: t = nt.nodes.new('ShaderNodeTexImage'); t.image = tex; nt.links.new(t.outputs[0], b.inputs[0])
def small(im):
    if im and max(im.size) > 1024: im.scale(1024, 1024)

def process(k, spec):
    print('##', k); V, F, U, K, Q, N, GR, tex = load(spec); V, N = frame(V, F, K, N, spec); materials(tex)
    P = V[F]; plate = []
    for s in (-1, 1): # mavjud raqamlar o'rni
        g = (K == DEL) & (P[:, :, 1].mean(1)*s > 1)
        if g.any(): q = P[g].reshape(-1, 3); plate.append(((q.min(0)+q.max(0))/2, s))
    g = K != DEL; F, U, K, Q, N, GR = F[g], U[g], K[g], Q[g], N[g], GR[g]
    # g'ildiraklar
    L = islands(F, len(V)); i, lo, hi = box(V, F, L); d = hi-lo; c = (lo+hi)/2
    dmin = spec.get('dmin', .48); dmax = spec.get('dmax', .75); wdmin = spec.get('wdmin', 0); wdmax = spec.get('wdmax', .4); loz = spec.get('loz', .11)
    ty = (np.abs(d[:, 1]/d[:, 2].clip(1e-9)-1) < .06) & (d[:, 0] > wdmin) & (d[:, 0] < wdmax) & (d[:, 2] > dmin) & (d[:, 2] < dmax) & (lo[:, 2] < loz)
    T = [np.flatnonzero(ty & (c[:, 0]*x > 0) & (c[:, 1]*y > 0)) for y in (-1, 1) for x in (1, -1)]; assert all(len(t) for t in T), [len(t) for t in T]
    wh = np.full(len(d), -1); info = []; wh_in = spec.get('wh_in', .2); wh_out = spec.get('wh_out', .07)
    for n, t in enumerate(T):
        t = t[np.argmax(np.abs(c[t, 0]))] if spec.get('wout') else t[np.argmax(d[t, 2])]; r = d[t, 2]/2; info.append((c[t], r, d[t, 0])); far = np.hypot(np.maximum(abs(lo[:, 1]-c[t, 1]), abs(hi[:, 1]-c[t, 1])), 0)
        wh[(far < r*1.04) & (np.maximum(abs(lo[:, 2]-c[t, 2]), abs(hi[:, 2]-c[t, 2])) < r*1.04) & (lo[:, 0] > c[t, 0]-d[t, 0]*.5-(wh_in if c[t, 0] > 0 else wh_out)) & (hi[:, 0] < c[t, 0]+d[t, 0]*.5+(wh_out if c[t, 0] > 0 else wh_in))] = n
    w = wh[i]; R = float(np.mean([q[1] for q in info])); zf = float(-(info[0][0][1]+info[1][0][1])/2); zr = float(-(info[2][0][1]+info[3][0][1])/2); hw = float(np.mean([abs(q[0][0]) for q in info]))
    pc = V[F].mean(1)
    for n, q in enumerate(info):
        s = w == n; rr = np.hypot(pc[:, 1]-q[0][1], pc[:, 2]-q[0][2])/q[1]; K[s & (rr > spec.get('tyre', .8)) & (K != I['chrome'])] = I['rubber']; K[s & (K == I['paint'])] = I['alloy']
    dy = (zf+zr)/2; V = V+np.array((0, dy, 0)); zf -= dy; zr -= dy; plate = [(p+np.array((0, dy, 0)), s) for p, s in plate]
    # chiroq shishalari: old va orqa burchakdagi kichik oynalar; rasmli qismlar joyiga qarab chiroq bo'ladi
    lo, hi = lo+(0, dy, 0), hi+(0, dy, 0); UFy = V[F][:, :, 1]; ye = UFy.min(), UFy.max(); cy = ((lo+hi)/2)[i][:, 1]; sz = np.sort(hi-lo, axis=1)[:, 1][i]
    s = (K == I['glass']) & (sz < .42) & ((cy < ye[0]+.75) | (cy > ye[1]-.55)) & (((lo+hi)/2)[i][:, 2] < .95 if k != 'spark' else ((hi-lo)[i][:, 0] < .5)); K[s] = I['lens']
    fy = V[F].mean(1)[:, 1]; K[(K == I['tex']) & (fy < ye[0]+.9)] = I['headtex']; K[(K == I['tex']) & (fy > ye[1]-.7)] = I['tailtex']; K[(K == I['amber']) & (fy > ye[1]-.4) & (k == 'damas')] = I['tail']
    if k == 'nexia3': K[(K == I['lens']) & (fy > ye[1]-.7)] = I['tail']
    K[(K == I['reflector']) & (fy > 0) & (k != 'damas')] = I['chrome']
    sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(sc.objects)]
    sm = Smooth(V, F, N, K)
    b = w < 0; big = 10**9 if spec.get('group') else 90000; B = simplify(V, F[b], K[b], U[b], Q[b], big, big, 'b0'); v, f, kk, u, q = read(B); keep = cull(v, f, kk, [I['glass'], I['lens']], Vector((0, -spec.get('eye', .2), 1.16))); bpy.data.objects.remove(B)
    print('  uchburchak', b.sum(), '->', len(f), '->', keep.sum(), end=' ')
    if spec.get('group'): # har material alohida: yupqa tasma va bezaklar buzilmaydi
        gr = GR[b][keep]; f, kk, u, q = f[keep], kk[keep], u[keep], q[keep]; n = np.bincount(gr); lim = 20000; pg = {int(x) for x in np.unique(gr[kk == I['paint']])}; m = np.array([j not in pg for j in range(len(n))])
        while np.minimum(n[m], lim).sum() > spec['body']*.7: lim *= .93
        P = []
        for j in np.flatnonzero(n): s = gr == j; o = mesh('p', v, f[s], kk[s], u[s], q[s]); decimate(o, 10**9 if j in pg else int(lim)); P.append(o)
        B = join(P, 'b1')
    else: np_ = min(int((kk[keep] == I['paint']).sum()), 24000); print('(bo\'yoq', int((kk[keep] == I['paint']).sum()), end=') '); B = simplify(v, f[keep], kk[keep], u[keep], q[keep], np_, spec['body']+4000-np_, 'b1'); print('->', len(B.data.polygons))
    wv = V-(info[0][0]+np.array((0, dy, 0))); g = w == 0; W = mesh('w', wv, F[g], K[g], U[g], Q[g]); decimate(W, 4200)
    normals(B, sm); normals(W, Smooth(wv, F[g], N[g], K[g]))
    # raqam belgilari
    bv = BVHTree.FromObject(B, bpy.context.evaluated_depsgraph_get()); ray_y = float(np.ptp(V[:, 1])*0.6+2)
    for s, z in zip((-1, 1), spec.get('plate', ())):
        if z is None: continue
        h = [bv.ray_cast(Vector((x, s*ray_y, zz)), Vector((0, -s, 0)))[0] for x in (-.24, 0, .24) for zz in (z-.05, z+.05)]; h = [p.y for p in h if p]
        if h: plate.append((np.array((0, (min(h) if s < 0 else max(h)), z)), s))
    PL = []
    for p, s in plate:
        x, y, z = float(p[0]) if abs(p[0]) > .05 else 0., float(p[1])+s*.012, float(p[2]); X = .26*-s; me = bpy.data.meshes.new('pl'); me.from_pydata([(x-X*-1*-1, y, z-.056), (x+X, y, z-.056), (x+X, y, z+.056), (x-X, y, z+.056)], [], [(0, 1, 2, 3)]); me.uv_layers.new(name='UV').data.foreach_set('uv', (0, 0, 1, 0, 1, 1, 0, 1))
        for c in C: me.materials.append(MT[c])
        me.polygons[0].material_index = I['plate']; o = bpy.data.objects.new('pl', me); sc.collection.objects.link(o); a = me.color_attributes.new('Q', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', [1.]*16); PL.append(o)
    if PL: B = join([B, *PL], 'carbody')
    B.name = B.data.name = 'carbody'; W.name = W.data.name = 'wheel'
    # soyalanish (AO) uchlarga pishiriladi; oyna soya bermaydi
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 32; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .5
    for c in ('glass', 'lens'):
        nt = MT[c].node_tree; tr = nt.nodes.new('ShaderNodeBsdfTransparent'); nt.links.new(tr.outputs[0], nt.nodes['Material Output'].inputs[0])
    demo = []
    for n, (x, y) in enumerate(((hw, -zf), (-hw, -zf), (hw, -zr), (-hw, -zr))): o = bpy.data.objects.new('dw', W.data); o.location = (x, y, R); o.scale = (1 if x > 0 else -1, 1, 1); sc.collection.objects.link(o); demo.append(o)
    W.hide_render = True; gm = bpy.data.meshes.new('g'); gm.from_pydata([(-5, -5, 0), (5, -5, 0), (5, 5, 0), (-5, 5, 0)], [], [(0, 1, 2, 3)]); G = bpy.data.objects.new('g', gm); sc.collection.objects.link(G)
    def color(o, A, lod):
        me = o.data; m = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', m); q = np.empty(len(me.loops)*4, np.float32); me.color_attributes['Q'].data.foreach_get('color', q); q = q.reshape(-1, 4)[:, :3].copy(); n = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', n); m = np.repeat(m, n); r = np.ones_like(q)
        for c in C:
            g = m == I[c]
            if c in ('mat', 'gloss') or (lod and c.endswith('tex')): r[g] = q[g]
            elif lod and c in LIN: r[g] = LIN[c]
        return r*(.18+.82*np.clip(A*1.12, 0, 1)), m
    A = ao(B); q, _ = color(B, A, False); put(B, 'Col', q); q, _ = color(W, np.ones((len(W.data.loops), 1)), False); put(W, 'Col', q)
    LO = []
    if not spec.get('nolod'):
        # turgan mashina: faqat tashqi qobiq, oyna qora
        ob = B.copy(); ob.data = B.data.copy(); sc.collection.objects.link(ob); q, m = color(ob, A, True); a = ob.data.color_attributes['Q']; a.data.foreach_set('color', np.c_[q, np.ones(len(q))].astype(np.float32).ravel())
        v, f, kk, u, q = read(ob); bpy.data.objects.remove(ob); keep = cull(v, f, kk, [I['lens']]); f, kk, u, q = f[keep], kk[keep], u[keep], q[keep]; ii, lo2, hi2 = box(v, f, islands(f, len(v))); sz = (hi2-lo2).max(1)[ii]
        gl = kk == I['glass']; lamp = np.isin(kk, [I[c] for c in ('lens', 'head', 'tail', 'reflector', 'amber', 'headtex', 'tailtex')]); pm = kk == I['paint']; big = sz > .12; oth = ~(gl | lamp | pm); thin = np.sort(hi2-lo2, axis=1)[:, 1][ii] < .05
        pl = spec.get('lod', (3200, 1500))
        for nm, nw, np_, sets in (('yaqin', 900, pl[0], ((gl, 700), (lamp & (sz > .05), 700), (oth & big, spec.get('rest', (2300,))[0]))), ('uzoq', 0, pl[1], ((gl, 320), (lamp & (sz > .2), 260), (oth & (sz > .3) & ~thin, spec.get('rest', (0, 900))[1])))):
            for part in ('paint', 'rest'):
                P = []
                for sel, lim in ((pm & (sz > (.12 if nw else .3)), np_),) if part == 'paint' else sets:
                    if sel.any(): o = mesh('l', v, f[sel], kk[sel], u[sel], q[sel]); decimate(o, lim); normals(o, sm); P.append(o)
                if part == 'rest':
                    for D in demo: P.append(lodwheel(D, W, R, info[0][2], nw, color))
                    for o in P: me = o.data; q4 = np.empty(len(me.loops)*4, np.float32); me.color_attributes['Q'].data.foreach_get('color', q4); put(o, 'Col', q4.reshape(-1, 4)[:, :3])
                    o = join(P, 'l')
                else: o = P[0]; me = o.data; q4 = np.empty(len(me.loops)*4, np.float32); me.color_attributes['Q'].data.foreach_get('color', q4); put(o, 'Col', q4.reshape(-1, 4)[:, :3])
                o.name = o.data.name = f'{k}_{nm}_{part}'; o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons)); o.data.materials.clear(); o.data.materials.append(MT['paint' if part == 'paint' else 'gloss']); strip(o, False); LO.append(o)
        print('  LOD', [(o.name, len(o.data.polygons)) for o in LO])
    if PREV: preview(k, B, demo, LO, G, float(np.ptp(V[:, 1])))
    has = any(c.endswith('tex') for c in (C[i] for i in {p.material_index for p in B.data.polygons})); small(tex)
    strip(B, True); strip(W, False); W.hide_render = False; os.makedirs(OUT, exist_ok=True); export([B, W], OUT+k+'.glb')
    if spec.get('nolod'): return None, None
    tmp = tempfile.mkdtemp()+'/l.blend'; bpy.data.libraries.write(tmp, set(LO))
    return tmp, dict(R=round(R, 3), zf=round(zf, 3), zr=round(zr, 3), x=round(hw, 3), L=round(float(ye[1]-ye[0]), 2), W=round(float(hw*2+info[0][2]), 2), H=round(float(np.percentile(V[F[K == I['paint']]].reshape(-1, 3)[:, 2], 99.9)), 2), front=round(float(-ye[0]), 2), rear=round(float(ye[1]), 2))

def preview(k, B, demo, LO, G, L=4.8):
    sc = bpy.context.scene; w = sc.world; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .78, .9, 1); sc.render.resolution_x, sc.render.resolution_y = 760, 480; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'
    for c, m in MT.items():
        nt = m.node_tree; b = nt.nodes['Principled BSDF']; mx = nt.nodes.new('ShaderNodeVertexColor'); mx.layer_name = 'Col'; mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; nt.links.new(mx.outputs[0], mu.inputs[6]); mu.inputs[7].default_value = (*{**LIN, 'gloss': (1, 1, 1), 'paint': (.02, .09, .2)}.get(c, (1, 1, 1)), 1)
        t = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
        if t: nt.links.new(t.outputs[0], mu.inputs[7])
        nt.links.new(mu.outputs[2], b.inputs[0])
        if c in ('glass', 'lens'): ms = nt.nodes.new('ShaderNodeMixShader'); ms.inputs[0].default_value = .66 if c == 'glass' else .2; nt.links.new(nt.nodes['Transparent BSDF'].outputs[0], ms.inputs[1]); nt.links.new(b.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], nt.nodes['Material Output'].inputs[0])
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50; s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 2.5; s.rotation_euler = (.8, .3, .6); sc.collection.objects.link(s)
    k_ = max(1.0, L/4.8); tz = 1.2 if L > 8 else (0.9 if L > 5.5 else 0.6)
    def shot(n, p, t=(0, 0, tz)): cam.location = p; cam.rotation_euler = (Vector(t)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{PREV}/{k}_{n}.png'; bpy.ops.render.render(write_still=True)
    for o in LO: o.hide_render = True
    shot('1', (3.6*k_, -5.6*k_, 1.7*k_)); shot('2', (-3.6*k_, 5.6*k_, 1.7*k_)); shot('3', (7*k_, 0, 1.2*k_))
    rows = 3
    if LO:
        for o in (B, *demo): o.hide_render = True
        for o in LO: o.hide_render = 'yaqin' not in o.name
        shot('4', (3.6*k_, -5.6*k_, 1.7*k_))
        for o in LO: o.hide_render = 'uzoq' not in o.name
        shot('5', (3.6*k_, -5.6*k_, 1.7*k_)); rows = 5
    [bpy.data.objects.remove(o) for o in (cam, s)]
    for o in (B, *demo, *LO): o.hide_render = False
    W, H = 760, 480; out = np.ones((H*rows, W, 4), np.float32)
    for r in range(rows): im = bpy.data.images.load(f'{PREV}/{k}_{r+1}.png'); a = np.empty(W*H*4, np.float32); im.pixels.foreach_get(a); out[H*(rows-1-r):H*(rows-r)] = a.reshape(H, W, 4)
    im = bpy.data.images.new('o', W, H*rows); im.pixels.foreach_set(out.ravel()); im.filepath_raw = f'{PREV}/{k}.png'; im.file_format = 'PNG'; im.save()

if __name__ == '__main__':
    ids = [a for a in arg if a in CARS] or list(CARS); jp = ROOT+'/src/cars.json'; J = json.load(open(jp)) if os.path.exists(jp) else {}; keepdir = tempfile.gettempdir()+'/andijon-lod/'; os.makedirs(keepdir, exist_ok=True)
    need_kocha = False
    for k in ids:
        t, info = process(k, CARS[k])
        if t is not None:
            J[k] = info; print('  ', J[k]); need_kocha = True
            os.replace(t, keepdir+k+'.blend') if os.path.splitdrive(t)[0] == os.path.splitdrive(keepdir)[0] else None
    if need_kocha:
        os.makedirs(OUT, exist_ok=True); json.dump({k: J[k] for k in CARS if k in J}, open(jp, 'w'), indent=1)
        kocha = OUT+'kocha.glb'
        built = [k for k in CARS if os.path.exists(keepdir+k+'.blend')]
        if built and (len(built) == len([x for x in CARS if not CARS[x].get('nolod')]) or os.path.exists(kocha)):
            bpy.ops.wm.read_factory_settings(use_empty=True); obs = []
            if os.path.exists(kocha) and len(built) < len([x for x in CARS if not CARS[x].get('nolod')]):
                bpy.ops.import_scene.gltf(filepath=kocha); bpy.context.view_layer.update()
                bset = set(built)
                for o in list(bpy.context.scene.objects):
                    if o.type != 'MESH': continue
                    nm = re.sub(r'\.\d{3}$', '', o.name)
                    if nm.split('_')[0] in bset: d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d); continue  # eskisi qolsa yangisining nomi .001 bo'lib ketadi
                    M = o.matrix_world.copy(); o.parent = None; o.data.transform(M); o.matrix_world.identity()
                    o.name = o.data.name = nm
                    if o.data.color_attributes:
                        ca = o.data.color_attributes[0]
                        o.data.color_attributes.active_color = ca
                        o.data.color_attributes.render_color_index = 0
                    obs.append(o)
            for k in built:
                with bpy.data.libraries.load(keepdir+k+'.blend') as (a, b): b.objects = [n for n in a.objects if n.startswith(k+'_')]
                for o in b.objects: bpy.context.scene.collection.objects.link(o); obs.append(o)
            export(obs, kocha)
