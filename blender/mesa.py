"""La mesa: 23 piezas en un cuadrado de 24×24 casillas. Cada una sale por separado (objeto + sombra)
con la misma cámara y la misma luz, así que al recomponerla en la web parece una sola foto.
Uso: blender -b --factory-startup -P mesa.py -- salida_dir [px_por_casilla] [muestras] [id,id,…]"""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib, piezas as P

# id: (función, x, y, escala, giro°, argumentos) · x,y = centro en casillas desde arriba a la izquierda
MESA = {
 'rueda': (P.rueda, 4.62, 4.62, .985, 0, {}), 'amortiguador': (P.amortiguador, 10.86, 4.62, .93, 0, {}),
 'casco': (P.casco, 15.68, 3.40, 1.0, 0, {}), 'maneta': (P.maneta, 15.62, 8.38, .82, 0, {}), 'fijas': (P.fijas, 21.98, 4.62, 1.06, 0, {}),
 'aceite': (P.aceite, 1.72, 13.55, .98, 0, {}), 'disco': (P.disco, 6.62, 12.62, .985, 0, {}), 'pastillas': (P.pastillas, 6.62, 16.50, .92, 0, {}),
 'bujia': (P.bujia_pieza, 10.52, 13.52, 1.13, 0, {}), 'bateria': (P.bateria, 14.36, 12.02, 1.0, 0, {}), 'pinza': (P.pinza, 14.36, 15.92, 1.0, 0, {}),
 'llave': (P.llave, 18.55, 13.62, 1.10, 0, {}), 'variador': (P.variador, 21.96, 11.90, .985, 0, {}), 'rodillos': (P.rodillos, 21.96, 15.86, 1.0, 0, {'nx': 3, 'ny': 2, 's': 1.38}),
 'correa': (P.correa, 4.82, 19.46, 1.0, 0, {}), 'pinon': (P.pinon, 1.20, 22.80, 1.0, 0, {}), 'bombilla': (P.bombilla, 4.86, 22.80, .98, -90, {}), 'rodamiento': (P.rodamiento, 8.42, 22.80, 1.0, 0, {}),
 'cadena': (P.cadena_escuadra, 10.34, 23.66, 1.0, 0, {}), 'corona': (P.corona, 13.72, 20.42, .955, 0, {}),
 'piston': (P.piston, 18.36, 19.38, .98, 0, {}), 'filtro': (P.filtro, 18.36, 22.62, 1.18, 90, {}), 'espejo': (P.espejo, 22.22, 20.90, 1.0, 0, {}),
}
LADO, H, V = 24., 80., 32.     # mesa, altura de cámara y campo de visión en casillas

def camara(sc):
    c = bpy.data.cameras.new('c'); c.lens_unit = 'FOV'; c.angle = 2*math.atan(V/2/H); c.clip_end = 400
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, 0, H); sc.camera = o; return o

def caja(objs):
    """Caja en el plano de la mesa, vista desde la cámara, y altura máxima."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); lo, hi, zm = np.full(2, 1e9), np.full(2, -1e9), 0
    for o in objs:
        if o.type not in ('MESH', 'CURVE', 'FONT'): continue
        e = o.evaluated_get(dg)
        for b in e.bound_box:
            w = o.matrix_world@Vector(b); k = H/(H-w.z); lo = np.minimum(lo, (w.x*k, w.y*k)); hi = np.maximum(hi, (w.x*k, w.y*k)); zm = max(zm, w.z)
    return lo, hi, zm

def region(sc, x0, x1, y0, y1, ppc):
    """Recorta el render a la región dada, ajustada a píxel."""
    n = int(V*ppc); r = sc.render; r.resolution_x = r.resolution_y = n; f = lambda q: (q+V/2)/V*n
    a, b, c, d = math.floor(f(x0)), math.ceil(f(x1)), math.floor(f(y0)), math.ceil(f(y1))
    r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = a/n, b/n, c/n, d/n
    g = lambda q: q/n*V-V/2; return g(a), g(b), g(c), g(d)

def lee(ruta):
    im = bpy.data.images.load(ruta, check_existing=False); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)

def guarda(ruta, a):
    h, w = a.shape[:2]; im = bpy.data.images.new('g', w, h, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'STRAIGHT'; im.pixels.foreach_set(a.astype(np.float32).ravel()); im.file_format = 'PNG'; im.filepath_raw = ruta; im.save(); bpy.data.images.remove(im)

def foto(sc, objs, su, claro, rojo, dirs, nombre, ppc, muestras, quieto=()):
    lo, hi, zm = caja(objs); r = sc.render; cy = sc.cycles; m = .12
    # 1 · la pieza sola, con el rebote rojo de la mesa
    reg = region(sc, lo[0]-m, hi[0]+m, lo[1]-m, hi[1]+m, ppc)
    su.data.materials[0] = rojo; su.visible_camera = False; r.film_transparent = True; cy.samples = muestras
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
    r.filepath = os.path.join(dirs, nombre+'.png'); bpy.ops.render.render(write_still=True)
    # 2 · su sombra: cociente entre la mesa con y sin pieza
    k = 1.0+1.7*zm; reg_s = region(sc, lo[0]-1.0-.35*zm, hi[0]+k, lo[1]-k, hi[1]+1.0+.35*zm, ppc/3)
    su.data.materials[0] = claro; su.visible_camera = True; r.film_transparent = False; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '32'; cy.samples = 160
    res = []
    for paso in (0, 1):
        for o in objs: o.visible_camera = False; o.hide_render = bool(paso)
        r.filepath = os.path.join(dirs, '_s.exr'); bpy.ops.render.render(write_still=True); res.append(lee(r.filepath)[..., :3].mean(-1))
    for o in objs: o.visible_camera = True; o.hide_render = False
    a = np.clip(1-res[0]/np.maximum(res[1], 1e-4), 0, 1); a = np.clip((a-.012)/.988, 0, 1); a += (np.random.rand(*a.shape)-.5)/255; a[a < .004] = 0
    s = np.zeros((*a.shape, 4)); s[..., 3] = a; guarda(os.path.join(dirs, nombre+'_s.png'), s); os.remove(os.path.join(dirs, '_s.exr'))
    a_mesa = lambda q: [round(q[0]+LADO/2, 4), round(LADO/2-q[3], 4), round(q[1]-q[0], 4), round(q[3]-q[2], 4)]     # x, y, ancho, alto desde arriba-izquierda
    return {'obj': a_mesa(reg), 'sombra': a_mesa(reg_s), 'alto': round(float(zm), 3)}

def suelo_claro():
    m = lib.M('claro'); return m.fin(Base_Color=(.5, .5, .5), Roughness=1., Specular_IOR_Level=0.)

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--')+1:]; dirs = a[0]; ppc = float(a[1]) if len(a) > 1 else 80; sp = int(a[2]) if len(a) > 2 else 256; cuales = a[3].split(',') if len(a) > 3 else list(MESA)
    os.makedirs(dirs, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = cycles(sp); su = estudio_mesa((.40, .0085, .0135)); rojo = su.data.materials[0]; claro = suelo_claro(); rojo.use_fake_user = claro.use_fake_user = True; camara(sc); fijo = set(bpy.data.objects)
    for n in cuales:
        t = time.time(); f, x, y, e, g, kw = MESA[n]; lib._cache.clear(); O = f(**kw); nodo_padre(n, O, (x-LADO/2, LADO/2-y, 0), math.radians(g), e)
        d = foto(sc, [o for o in bpy.data.objects if o not in fijo], su, claro, rojo, dirs, n, ppc, sp); json.dump(d, open(os.path.join(dirs, n+'.json'), 'w'))
        for o in [o for o in bpy.data.objects if o not in fijo]: bpy.data.objects.remove(o)
        bpy.data.orphans_purge(do_recursive=True); print('PIEZA', n, round(time.time()-t, 1), 's', flush=True)
