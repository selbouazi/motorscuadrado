"""Escenas completas (con suelo): bombilla encendida y estantería de cascos.
Uso: blender -b --factory-startup -P luces.py -- salida_dir muestras luces|cascos [escala]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib, piezas as P
a = sys.argv[sys.argv.index('--')+1:]; dirs, sp, que = a[0], int(a[1]), a[2]; esc = float(a[3]) if len(a) > 3 else 1.
os.makedirs(dirs, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = cycles(sp, transparente=False); r = sc.render; r.image_settings.color_mode = 'RGB'

def cam(loc, mira, fov):
    c = bpy.data.cameras.new('c'); c.lens_unit = 'FOV'; c.angle = math.radians(fov); c.clip_end = 400; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(mira)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; return o

if que == 'luces':
    mundo((.55, .65, 1.), .10); suelo((.030, .029, .030), rug=.50)
    area('ventana', (-26, 27, 34), (0, 0, 0), (17, 17), 13500, (.86, .92, 1.))
    panel('techo', (-6, 6, 78), (0, 0, 0), (110, 110), .55, (.9, .95, 1.), (0, [(0, 1.), (.4, .3), (.6, .6), (1., .1)]))
    O = P.bombilla(); m = M('fil_on'); on = m.fin(Emission_Color=(1., .60, .24), Emission_Strength=260.)
    for o in bpy.data.objects:
        if o.name.startswith('filam'): o.data.materials.clear(); o.data.materials.append(on)
    nodo_padre('b', O, (.55, -.62, 0), 0, 1.04); cam((0, 0, 30), (0, 0, 0), 2*math.degrees(math.atan(2.5/30))); sc.cycles.sample_clamp_indirect = 40
    l = bpy.data.lights.new('p', 'POINT'); l.energy = 520; l.color = (1., .66, .32); l.shadow_soft_size = .28; q = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(q); q.location = (.55, .45, 1.9)
    r.resolution_x = r.resolution_y = int(620*esc)
else:
    # estantería roja 4×2, cada hueco es un cuadrado
    mundo((.90, .94, 1.), .55); C, G, F = 7.6, .42, 7.2; nx, nz = 4, 2; W, Hh = nx*C, nz*C
    roja = M('laca'); man = roja.ruido(.5, 6); laca = roja.fin(Base_Color=(.50, .0105, .0165), Roughness=roja.rango(man, .3, .75, .30, .42), Coat_Weight=.35, Coat_Roughness=.12)
    for i in range(nx+1): P.malla_caja(((i-nx/2)*C, F/2, Hh/2), (G/2, F/2, Hh/2+G/2), laca, .05)
    for k in range(nz+1): P.malla_caja((0, F/2+.001, k*C), (W/2+G/2, F/2+.001, G/2), laca, .05)
    P.malla_caja((0, F+.1, Hh/2), (W/2+G/2, .1, Hh/2+G/2), laca, .02)
    base = P.casco(True)[0]; piezas_ = familia(base)
    def lis(c, rug=.30, coat=1.): return pintura(c, rug, coat)
    am, ne, ro, bl, gr = lis((.80, .40, .01)), pintura((.012, .012, .013), .55, .15), lis((.52, .010, .016)), lis((.80, .79, .77)), metal(color=(.34, .35, .37), rug=.36, var=.06, coat=1.)
    az = lis((.012, .085, .36)); ver = [(None, -24), (ne, 16), (am, -12), (gr, 26), (bl, 20), (az, -20), (None, 24), (ne, -26)]
    ori = [(o, o.data.materials[0] if o.data.materials else None) for o in piezas_ if o.type == 'MESH']; cols = bpy.context.collection
    vo = M('visera_oro'); oro_ = vo.fin(Base_Color=(.75, .42, .10), Metallic=1., Roughness=.05, Coat_Weight=1.)
    for n, (mat, g) in enumerate(ver):
        i, k = n % nx, 1-n//nx; e = bpy.data.objects.new('h', None); cols.objects.link(e)
        for o, mt in ori:
            c = o.copy(); cols.objects.link(c); c.parent = e
            if o.name.startswith('carcasa') and mat is not None: c.data = o.data.copy(); c.data.materials.clear(); c.data.materials.append(mat)
            if o.name.startswith('visera') and n in (1, 4): c.data = o.data.copy(); c.data.materials.clear(); c.data.materials.append(oro_)
        e.matrix_world = Matrix.Translation(((i-nx/2+.5)*C, 3.55, k*C+G/2+2.97))@Matrix.Rotation(math.radians(g), 4, 'Z')@Matrix.Rotation(math.pi/2, 4, 'X')
    for o in piezas_+[base]: o.hide_render = True
    area('ventana', (-24, -34, 30), (0, 2, Hh/2), (20, 20), 17500, (1., .97, .93)); area('frente', (22, -40, 12), (0, 2, Hh/2), (12, 26), 5200, (.88, .94, 1.))
    for k in range(nz): area('led', (0, 1.2, (k+1)*C-G/2-.06), (0, 2.2, k*C), (W-1, .5), 620, (1., .96, .90))
    s0 = suelo((.55, .54, .52)); s0.location.z = -14
    cam((0, -62, Hh/2+1.5), (0, 0, Hh/2), 2*math.degrees(math.atan((W/2+G/2)/62))); r.resolution_x, r.resolution_y = int(2000*esc), int(2000*esc*(Hh+G)/(W+G))
r.filepath = os.path.join(dirs, 'full-'+que+'.png'); bpy.ops.render.render(write_still=True); print('LISTO', que)
