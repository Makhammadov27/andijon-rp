# Butun shahar GLB uchun teksturalar: rasmning chap (rang) yarmi, 512 px JPEG
import bpy, sys, os, numpy as np
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = os.path.abspath(sys.argv[sys.argv.index('--')+1]).replace('\\', '/'); os.makedirs(O, exist_ok=True)
for f in sorted(os.listdir(R+'/public/tex')):
    if f[:2] not in ('f_', 'g_'): continue
    im = bpy.data.images.load(R+'/public/tex/'+f); w, h = im.size; a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[:, :w//2]; k = max(1, h//512); a = a[:h//k*k, :w//2//k*k].reshape(h//k, k, w//2//k, k, 4).mean((1, 3)).copy(); a[..., :3] *= 1.45 if 'asphalt' in f else 1; a[..., 3] = 1
    o = bpy.data.images.new(f[:-5], a.shape[1], a.shape[0]); o.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel()); o.filepath_raw = O+'/'+f[:-5]+'.jpg'; o.file_format = 'JPEG'; bpy.context.scene.render.image_settings.quality = 82; o.save()
