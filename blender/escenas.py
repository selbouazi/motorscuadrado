"""Escenas cuadradas: el mosaico de servicios y las parejas pieza vieja / pieza nueva.
Salen como objeto + sombra para montarlas sobre el color exacto de la web.
Uso: blender -b --factory-startup -P escenas.py -- salida_dir muestras id,id,…"""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib, piezas as P, mesa
from mesa import lee, guarda, suelo_claro

ROJO_, BLANCO, GRAFITO, AMARILLO = (.40, .0085, .0135), (.80, .80, .79), (.012, .012, .013), (.82, .42, .015)

# ───────── montajes especiales

def frenos():
    k = 1.26; d = nodo_padre('d', P.disco(), (0, 0, 0), .18, k); fi = math.radians(52); r = 2.62*k
    c = nodo_padre('c', P.pinza(), (r*math.cos(fi), r*math.sin(fi), .12), fi-math.pi/2, 1.16); return [d, c]

def cadena_corona():
    c = P.corona(); Z = 33; R = P.PASO/(2*math.sin(math.pi/Z)); O = [nodo_padre('co', c, (0, 0, .16))]
    t = np.arange(math.radians(200), math.radians(62), -TAU/Z/40); a0 = round(math.radians(200)/(TAU/Z))*TAU/Z
    cam = [(R*math.cos(a), R*math.sin(a)) for a in np.arange(a0, math.radians(60), -TAU/Z/60)]; f = cam[-1]; d = np.array(cam[-1])-cam[-2]; d /= np.linalg.norm(d); cam += [tuple(f+d*q) for q in np.linspace(.01, 5, 60)]
    return O+P.cadena(cam)

def pastillas_canto(vieja):
    """Desde arriba: pistón, chapa, forro, disco, forro, chapa, pistón."""
    O = []; g = .10 if vieja else .47; hueco = .02; ch = metal(color=(.26, .20, .16) if vieja else (.10, .10, .105), rug=.62 if vieja else .40, var=.22 if vieja else .08, grano=.3 if vieja else .1)
    st = metal(color=(.52, .50, .47) if vieja else (.66, .655, .645), rug=.34 if vieja else .24, var=.2 if vieja else .08, cepillo='x', fuerza=.12 if vieja else .06)
    O.append(P.malla_caja((0, 0, .75), (6, .155, .75), st, .03))
    if vieja: O += [P.malla_caja((0, y, 1.502), (6, .012, .006), metal(color=(.30, .28, .26), rug=.5), .003) for y in (-.09, -.03, .05, .10)]
    fe = P.ferodo() if not vieja else P.ferodo((.085, .070, .058))
    for s in (-1, 1):
        y0 = .155+hueco; Q = []
        b = [(-1.02, 0), (1.02, 0), (1.02, 1.15), (-1.02, 1.15)] if vieja else None
        if vieja: Q.append(P.malla_caja((0, y0+g/2, .82), (1.02, g/2, .56), fe, .012))
        else: Q += [P.malla_caja((q*.545, y0+g/2, .82), (.475, g/2, .56), fe, .045) for q in (-1, 1)]
        e = placa('chapa', [P.contorno_pastilla(), circ(.12, 32, -1.24, .41), circ(.12, 32, 1.24, .41)], .16, ch, .022, 0); e.rotation_euler = (math.pi/2, 0, 0); e.location = (0, y0+g+.16, .86); Q.append(e)
        for x in (-.62, .62):
            q = torno('piston_p', [(0, 0), (.46, 0), (.50, .04), (.50, 2.2), (0, 2.2)], metal(color=(.70, .695, .68), rug=.30 if vieja else .14, var=.2 if vieja else .06), 128, radio=.02); q.rotation_euler = (-math.pi/2, 0, 0); q.location = (x, y0+g+.165, .80); Q.append(q)
            w = torno('guarda', [(.50, 0), (.58, 0), (.60, .05), (.55, .11), (.60, .17), (.60, .24), (.50, .24)], goma(.02 if vieja else .011, .7), 96, cerrado=True, radio=.02); w.rotation_euler = (-math.pi/2, 0, 0); w.location = (x, y0+(.47 if not vieja else .47)+.38, .80); Q.append(w)
        c = P.malla_caja((0, y0+.47+.38+.95, .80), (1.75, .74, .82), metal(color=(.05, .05, .055) if not vieja else (.09, .075, .065), rug=.40 if not vieja else .62, var=.1, grano=.25), .10); Q.append(c)
        n = nodo_padre('lado', Q)
        if s < 0: n.scale = (1, -1, 1)
        O.append(n)
    return O

def goma_vieja():
    m = M('goma_vieja'); man = m.ruido(1.5, 8, .65); g = m.ruido(46, 4, .7); parche = m.rango(m.ruido(.9, 4, .6), .46, .60, 1, 0)
    q = m.mezcla(.16, m.pos, m.n('ShaderNodeTexNoise', {'Vector': m.pos, 'Scale': 5., 'Detail': 8.}).outputs[1])
    v = m.n('ShaderNodeTexVoronoi', {'Vector': m.escala(1., 1., .42, q), 'Scale': 15.}, feature='DISTANCE_TO_EDGE'); gr = m.op('MAXIMUM', m.rango(v.outputs[0], 0, .035, 0, 1), parche)
    c = m.mezcla(m.rango(man, .30, .75, 0, 1), (.020, .0195, .019), (.058, .054, .048)); c = m.mezcla(gr, (.009, .009, .009), c)
    return m.fin(Base_Color=c, Roughness=m.rango(man, .2, .8, .62, .92), Specular_IOR_Level=.25, Normal=m.relieve(gr, .35, .02, m.relieve(g, .30, .012)))

def neumatico(viejo):
    """El neumático de canto: se ve la banda de rodadura entera."""
    O = P.cubierta(desgaste=.75 if viejo else 0., texto_=False, zc=0, testigos=(math.pi/2+.045, 6), mat=goma_vieja() if viejo else goma(.016, .50), seg=2000, arco=(math.pi/2-.62, math.pi/2+.62), np_=760, filo=.018)
    if not viejo:
        rnd = np.random.default_rng(3); g = goma(.030, .45); N = 34; paso = TAU*4.45/N      # pelillos del molde: rectos, peinados hacia abajo y nunca en un surco
        def cerca(a, z):
            for lado, f0 in ((1, 0.), (-1, .5)):
                zz = z*lado
                for z0, z1, f, w in ((.10, 1.045, f0+.10, .062), (.52, .99, f0+.60, .040)):
                    if z0-.06 < zz < z1+.06 and abs((a*N/TAU-(f+.95*max(zz, 0)**1.25*lado)+.5) % 1-.5)*paso < w+.075: return True
            return False
        for z in (-.80, -.40, .26, .66):
            for a in np.arange(math.pi/2-.40, math.pi/2+.40, .055):
                a += rnd.uniform(-.012, .012)
                if cerca(a, z) or cerca(a-.028, z): continue
                r = np.interp(abs(z), [0, .46, .84], [4.57, 4.50, 4.34])-.01; L = rnd.uniform(.12, .17); n = np.array([math.cos(a), math.sin(a), z*.3]); tg = np.array([math.sin(a), -math.cos(a), 0]); u = n*.55+tg*.83+np.array([0, 0, rnd.uniform(-.10, .10)]); u /= np.linalg.norm(u)
                q = np.array([r*math.cos(a), r*math.sin(a), z]); O.append(tubo('pelo', [q, q+n*L*.3+u*L*.25, q+n*L*.3+u*L], .0075, g, res=3))
    e = nodo_padre('n', O); e.rotation_euler = (math.radians(90), 0, math.radians(90)); return [nodo_padre('n2', [e], (0, 0, 1.25-4.57))]

def bujia_punta(vieja):
    O = P.bujia(usada=1. if vieja else 0.); f = P.tumba(O, .50, math.pi/2, 0); return [f]

# id: ancho del encuadre, px, rebote, piezas [(fn, x, y, escala, giro, kwargs)] · x,y desde arriba-izquierda
ESC = {
 'neumaticos': (9.0, 1500, ROJO_, [(P.rueda, 6.35, 6.35, 1.02, 0, {})]),
 'kymco': (8.2, 1260, BLANCO, [(P.llave, 5.55, 4.95, 1.42, 0, {})]),
 'llave-roja': (9.6, 1300, ROJO_, [(P.llave, 4.95, 4.75, 1.36, 34, {})]),
 # portadas interiores: la pieza entera, sin cortes
 'p-taller': (10.6, 1360, GRAFITO, [(frenos, 4.55, 5.65, 1.04, 0, {}), (P.pastillas, 7.55, 9.55, .92, 0, {})]),
 'p-motos': (12.4, 1360, BLANCO, [(P.casco, 4.75, 7.55, 1.24, 0, {}), (P.llave, 10.05, 5.55, 1.36, -14, {})]),
 # fichas de /taller/: cada servicio con la luz de su propio color de fondo
 'f-neumaticos': (10.8, 760, ROJO_, [(P.rueda, 5.4, 5.3, 1.0, 0, {})]),
 'f-frenos': (9.6, 760, GRAFITO, [(P.disco, 3.95, 3.75, 1.12, 0, {}), (P.pastillas, 3.45, 8.25, .95, 0, {}), (P.pinza, 6.75, 6.65, .98, 0, {})]),
 'f-revision': (9.4, 760, AMARILLO, [(P.aceite, 6.35, 4.65, 1.02, 0, {}), (P.filtro, 2.6, 6.55, 1.2, 90, {})]),
 'f-variador': (10.8, 760, BLANCO, [(P.rodillos, 2.9, 3.1, 1.06, 0, {'nx': 3, 'ny': 2, 's': 1.38}), (P.variador, 7.75, 3.3, 1.08, 0, {}), (P.correa, 5.4, 8.2, .93, 0, {})]),
 'f-bateria': (7.8, 760, BLANCO, [(P.bateria, 3.9, 3.85, 1.04, 0, {})]),
 'f-transmision': (8.2, 760, ROJO_, [(P.cadena_escuadra, 1.35, 7.25, 1.1, 0, {}), (P.corona, 5.07, 3.68, 1.05, 0, {})]),
 'f-encendido': (8.2, 760, GRAFITO, [(P.bujia_pieza, 4.1, 4.1, 1.16, -38, {})]),
 'f-motor': (8.0, 760, AMARILLO, [(P.piston, 3.15, 3.2, 1.16, 0, {}), (P.rodamiento, 5.95, 5.95, 1.12, 0, {})]),
 'f-suspension': (9.4, 760, ROJO_, [(P.amortiguador, 4.7, 4.65, 1.0, -38, {})]),
 'f-golpe': (7.4, 760, BLANCO, [(P.espejo, 3.7, 3.65, 1.04, 0, {})]),
 'f-nose': (11.4, 760, AMARILLO, [(P.fijas, 5.7, 5.6, 1.06, 0, {})]),
 'frenos': (7.6, 1180, GRAFITO, [(frenos, 4.95, 5.05, 1.0, 0, {})]),
 'variador': (8.0, 860, AMARILLO, [(P.variador, 5.65, 3.55, .96, 0, {}), (P.rodillos, 1.55, 4.02, 1.0, 0, {'nx': 2, 'ny': 2, 's': 1.12}), (P.correa, 4.05, 7.05, .775, 0, {})]),
 'cascos': (7.6, 780, ROJO_, [(P.casco, 4.35, 5.05, 1.0, 0, {})]),
 'revision': (8.6, 700, AMARILLO, [(P.aceite, 6.35, 5.05, .94, 0, {}), (P.filtro, 2.75, 6.55, 1.16, 0, {})]),
 'cadena': (4.6, 360, BLANCO, [(cadena_corona, 3.35, 4.05, .95, 0, {})]),
 'tuerca': (1.3, 128, GRAFITO, [(P.tuerca, .65, .65, 1.0, 0, {'ec': .80, 'h': .34, 'd': .46})]),
 'pastillas-nueva': (3.7, 1300, BLANCO, [(pastillas_canto, 1.85, 1.85, 1, 0, {'vieja': False})]), 'pastillas-vieja': (3.7, 1300, BLANCO, [(pastillas_canto, 1.85, 1.85, 1, 0, {'vieja': True})]),
 'neumatico-nueva': (3.3, 1300, BLANCO, [(neumatico, 1.65, 1.65, 1, 0, {'viejo': False})]), 'neumatico-vieja': (3.3, 1300, BLANCO, [(neumatico, 1.65, 1.65, 1, 0, {'viejo': True})]),
 'bujia-nueva': (2.1, 1300, BLANCO, [(bujia_punta, 1.45, 1.05, 1, 0, {'vieja': False})]), 'bujia-vieja': (2.1, 1300, BLANCO, [(bujia_punta, 1.45, 1.05, 1, 0, {'vieja': True})]),
 'correa-nueva': (4.6, 1300, BLANCO, [(P.correa, -.9, 2.3, 1.05, 0, {})]), 'correa-vieja': (4.6, 1300, BLANCO, [(P.correa, -.9, 2.3, 1.05, 0, {'desgaste': 1.})]),
}

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--')+1:]; dirs, sp = a[0], int(a[1]); esc = float(a[3]) if len(a) > 3 else 1.; os.makedirs(dirs, exist_ok=True)
    for n in a[2].split(','):
        t = time.time(); V, px, reb, lista = ESC[n]; px = int(px*esc); bpy.ops.wm.read_factory_settings(use_empty=True); lib._cache.clear()
        sc = cycles(sp); su = estudio_mesa(reb); rojo = su.data.materials[0]; claro = suelo_claro(); fijo = set(bpy.data.objects); r = sc.render
        H = max(30., V*5); c = bpy.data.cameras.new('c'); c.lens_unit = 'FOV'; c.angle = 2*math.atan(V/2/H); c.clip_end = 400; cam = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(cam); cam.location = (0, 0, H); sc.camera = cam; fijo.add(cam)
        for f, x, y, e, g, kw in lista: nodo_padre(n, f(**kw), (x-V/2, V/2-y, 0), math.radians(g), e)
        objs = [o for o in bpy.data.objects if o not in fijo]; su.visible_camera = False; r.resolution_x = r.resolution_y = px; r.filepath = os.path.join(dirs, n+'.png'); bpy.ops.render.render(write_still=True)
        su.data.materials[0] = claro; su.visible_camera = True; r.film_transparent = False; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '32'; sc.cycles.samples = 160; r.resolution_x = r.resolution_y = max(64, px//2); res = []
        for paso in (0, 1):
            for o in objs: o.visible_camera = False; o.hide_render = bool(paso)
            r.filepath = os.path.join(dirs, n+'_t.exr'); bpy.ops.render.render(write_still=True); res.append(lee(r.filepath)[..., :3].mean(-1))
        A = np.clip(1-res[0]/np.maximum(res[1], 1e-4), 0, 1); A = np.clip((A-.012)/.988, 0, 1); A += (np.random.rand(*A.shape)-.5)/255; A[A < .004] = 0
        S = np.zeros((*A.shape, 4)); S[..., 3] = A; guarda(os.path.join(dirs, n+'_s.png'), S); os.remove(os.path.join(dirs, n+'_t.exr')); print('ESCENA', n, round(time.time()-t, 1), 's', flush=True)
