# Yer va tom teksturalari (takrorlanadigan, rang + normal). numpy bilan hisoblanadi.
import bpy, os, sys, math
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); N = 1024; rng = np.random.default_rng(60)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); fy = np.fft.fftfreq(N)[:, None]*N; fx = np.fft.fftfreq(N)[None]*N
def nz(v): return (v-v.mean())/(v.std()+1e-9)
def noise(f, p=1.8, ax=1, ay=1): r = np.sqrt((fx*ax)**2+(fy*ay)**2); return nz(np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N)))*(r > 0)*np.exp(-(r/(f*6))**2)/(1+r/f)**p))).astype(np.float32)
def blur(v, s): return np.real(np.fft.ifft2(np.fft.fft2(v)*np.exp(-(fx**2+fy**2)*(2*math.pi*s/N)**2/2))).astype(np.float32)
def cells(n, jit=.9): # voronoy: eng yaqin va ikkinchi masofa, katak raqami
    c = N/n; P = rng.random((n, n, 2))*jit+(1-jit)/2; ix = (xx//c).astype(int); iy = (yy//c).astype(int); d1 = np.full((N, N), 9e9, np.float32); d2 = d1.copy(); idn = np.zeros((N, N), int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            jx, jy = ix+a, iy+b; q = P[jy % n, jx % n]; d = np.hypot(xx/c-(jx+q[..., 0]), yy/c-(jy+q[..., 1])); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idn = np.where(m, (jy % n)*n+(jx % n), idn); d1 = np.where(m, d, d1)
    return d1, d2, idn
def C(h): c = np.array([int(h[i:i+2], 16) for i in (0, 2, 4)])/255; return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
def mix(a, b, t): t = np.clip(t, 0, 1)[..., None]; return a*(1-t)+b*t
def save(name, col, h, k):
    h = h.astype(np.float32); dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; l = np.sqrt(dx*dx+dy*dy+1); col = np.clip(col, 0, 1); s = np.where(col <= .0031308, col*12.92, 1.055*col**(1/2.4)-.055)
    o = np.ones((N, 2*N, 4), np.float32); o[:, :N, :3] = s; o[:, N:, 0] = -dx/l*.5+.5; o[:, N:, 1] = -dy/l*.5+.5; o[:, N:, 2] = np.clip(.5+h*.15, 0, 1)
    im = bpy.data.images.new(name, 2*N, N); im.pixels.foreach_set(o.ravel()); im.update(); sc = bpy.context.scene; sc.view_settings.view_transform = 'Standard'; q = sc.render.image_settings; q.file_format = 'WEBP'; q.quality = 88; q.color_mode = 'RGB'; p = f'{ROOT}/public/tex/g_{name}.webp'; im.save_render(p, scene=sc); print('YER', name, os.path.getsize(p)//1024, 'KB', flush=True)
one = np.ones((N, N, 3))
# asfalt (4 m): tosh donalari, yoriqlar, yamoqlar
d1, d2, i = cells(200); e1, e2, j = cells(90); tone = rng.random(200*200)[i]; stone = np.clip((.42-d1)*4, 0, 1); big = np.clip((.30-e1)*5, 0, 1)*(rng.random(90*90)[j] > .72)
f1, f2, _ = cells(5); wob = noise(20); g1, g2, _ = cells(7); cr = np.clip(1-np.abs(np.roll(f2-f1, 0)+wob*.02)/.012, 0, 1)*(noise(2.5) > .35)
al = one*(.108+.050*(tone-.5)*stone[...]*1.0)[..., None]; al = al+(stone*(tone > .8)*.030+big*.022)[..., None]*np.array([1, .97, .92]); al *= (1+.13*noise(3)+.05*noise(12))[..., None]*np.array([1.0, .995, .985]); al = mix(al, one*.025, cr*.85)
save('asphalt', al, stone*.55*tone+big*.5-cr*2.2+noise(150, .3)*.10, .9)
# bruschatka (2.4 m): 20x10 sm g'ishtchalar
cx, cy = 12, 24; row = (yy*cy/N).astype(int); u = (xx*cx/N+.5*(row % 2)) % cx; v = (yy*cy/N) % 1; bx = u.astype(int); du = np.minimum(u % 1, 1-u % 1)*2; dv = np.minimum(v, 1-v); ed = np.minimum(du, dv); br = np.clip((ed-.045)*14, 0, 1); t = rng.random(cx*cy)[(row*cx+bx) % (cx*cy)]; t2 = rng.random(cx*cy)[(row*cx+bx) % (cx*cy)]
pv = mix(one*C('a39a8c'), one*C('9d7565'), (t2 > .62)*1.0)*(.82+.30*t)[..., None]*(1+.07*noise(60, 1)+.09*noise(4))[..., None]; pv = mix(one*C('5d564b'), pv, br); save('paver', pv, br*1.5+noise(110, .5)*.10+t*.3, 1.1)
# tuproq (5 m)
d1, d2, i = cells(70); peb = np.clip((.30-d1)*6, 0, 1)*(rng.random(4900)[i] > .70); so = mix(one*C('a08b6c'), one*C('82704f'), .5+.35*noise(4)); so = mix(so, one*C('6f7345'), np.clip(noise(7)*.8-.75, 0, .55)); so *= (1+.10*noise(60, .9)+.06*noise(200, .2))[..., None]; so = mix(so, one*C('b1a797')*(.75+.5*rng.random(4900)[i])[..., None], peb*.8); save('soil', so, peb*1.0+noise(30, 1.2)*.45+noise(160, .4)*.16, 1.0)
# maysa (3 m): turli yo'nalishdagi poyalar
H = np.zeros((N, N), np.float32)-9; G = np.zeros((N, N), np.float32)
for k in range(9):
    a = k*math.pi/9; X = fx*math.cos(a)+fy*math.sin(a); Y = -fx*math.sin(a)+fy*math.cos(a); s = nz(np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N)))*np.exp(-(X/26)**2-(Y/170)**2)))); s += rng.random()*.3; m = s > H; H = np.where(m, s, H); G = np.where(m, rng.random(), G)
hh = np.clip((H-.6)/2.4, 0, 1); gr = mix(one*C('2f3d1a'), mix(one*C('5f7c34'), one*C('8b9a4d'), G*.8+.1*noise(5)), hh**.8); gr = mix(gr, one*C('9b9258'), np.clip(noise(6)*.5-.5, 0, .5)); gr *= (1+.10*noise(3))[..., None]; save('grass', gr, H*.7, 1.0)
# beton
co = one*C('b4afa5')*(1+.08*noise(5)+.05*noise(60, .8)+.03*noise(300, .1))[..., None]; pit = np.clip(noise(90, .5)-2.1, 0, 1); co = mix(co, one*C('6e6a62'), pit*.8+np.clip(noise(3)*.3-.3, 0, .3)); save('concrete', co, -pit*1.3+noise(120, .5)*.14, 1.0)
# shag'al (3 m)
d1, d2, i = cells(46, 1); t = rng.random(46*46)[i]; w = np.clip((d2-d1)*3.2, 0, 1); gv = mix(one*C('8e8578'), one*C('b7ada0'), t)*(.35+.75*w)[..., None]*(1+.08*noise(120, .5))[..., None]; save('gravel', gv, np.sqrt(w)*1.6+t*1.0, 1.4)
# shifer tom: to'lqinli (3 m, 20 to'lqin), qator choklari
ph = xx*20/N*2*math.pi; wv = np.sin(ph); rowe = np.clip(1-np.abs((yy*2/N) % 1-.02)/.02, 0, 1); sh = one*C('b9b8b2')*(.86+.14*wv)[..., None]*(1+.09*noise(4, 1.8, 1, .3)+.05*noise(80, .8))[..., None]; lich = np.clip(noise(14)-1.0, 0, 1)*.55; sh = mix(sh, one*C('7c7a5e'), lich); sh = mix(sh, one*C('3f3d3a'), rowe*.8); save('shifer', sh, wv*4.2+rowe*2, 1.0)
# ruberoid tom
bi = one*C('8d8880')*(1+.12*noise(3)+.06*noise(200, .2)+.07*noise(20))[..., None]; s = np.clip(1-np.abs((xx*4/N) % 1-.02)/.012, 0, 1); bi = mix(bi, one*C('4a4743'), s*.8); pud = np.clip(noise(3.5)-1.0, 0, 1)*.6; bi = mix(bi, one*C('5b5751'), pud); save('bitumen', bi, noise(180, .3)*.22+s*1.2, 1.0)
