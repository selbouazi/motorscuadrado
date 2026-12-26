"""Prueba rápida: blender -b -P prueba.py -- salida.png vista px muestras pieza[:x:y:rot] ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import piezas, time
a = sys.argv[sys.argv.index('--')+1:]; salida, V, px, sp = a[0], float(a[1]), int(a[2]), int(a[3])
bpy.ops.wm.read_factory_settings(use_empty=True); sc = cycles(sp, transparente=False); s = estudio_mesa(); t0 = time.time()
for q in a[4:]:
    p = (q.split(':')+['0', '0', '0'])[:4]; O = getattr(piezas, p[0])(); nodo_padre(p[0], O, (float(p[1]), float(p[2]), 0), math.radians(float(p[3])))
print('modelado', round(time.time()-t0, 1))
c = bpy.data.cameras.new('c'); c.lens_unit = 'FOV'; H = 56.; c.angle = 2*math.atan(V/2/H); c.clip_end = 300
o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, 0, H); sc.camera = o
sc.render.resolution_x = sc.render.resolution_y = px; sc.render.filepath = salida; t0 = time.time(); bpy.ops.render.render(write_still=True); print('render', round(time.time()-t0, 1))
