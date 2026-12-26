"""Utillaje común de la mesa: geometría, materiales y estudio.
Blender 5.3 · Cycles + OptiX. Todo sale de código: sin modelos ni texturas de terceros."""
import bpy, math, os
import numpy as np
import openvdb as vdb
from mathutils import Vector, Matrix

TAU = math.tau
AQUI = os.path.dirname(os.path.abspath(__file__))
FUENTES = os.path.join(AQUI, 'fuentes')
ROJO = (0.571, 0.0137, 0.0212)          # rojo del rótulo en lineal

# ───────────────────────── geometría 2D

def circ(r, n=96, cx=0, cy=0, a0=0):
    a = a0 + np.linspace(0, TAU, n, endpoint=False)
    return np.stack([cx + r*np.cos(a), cy + r*np.sin(a)], -1)

def redondea(pts, r, n=6, cerrado=True):
    """Redondea las esquinas de una poligonal. r: número o lista por vértice."""
    P = [np.array(p, float) for p in pts]; N = len(P)
    R = [r]*N if np.isscalar(r) else list(r)
    out = []
    for i, p in enumerate(P):
        if (not cerrado and i in (0, N-1)) or R[i] <= 0:
            out.append(p); continue
        a, b = P[i-1]-p, P[(i+1) % N]-p
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        if la < 1e-9 or lb < 1e-9: out.append(p); continue
        a, b = a/la, b/lb
        ang = math.acos(np.clip(a@b, -1, 1))
        if abs(math.pi-ang) < 1e-3: out.append(p); continue
        t = min(R[i]/math.tan(ang/2), la*.49, lb*.49); rr = t*math.tan(ang/2)
        bis = (a+b); bis /= np.linalg.norm(bis)
        c = p + bis*(rr/math.sin(ang/2))
        v0, v1 = p+a*t-c, p+b*t-c
        a0, a1 = math.atan2(v0[1], v0[0]), math.atan2(v1[1], v1[0])
        d = (a1-a0+math.pi) % TAU - math.pi
        for k in range(n+1):
            q = a0 + d*k/n; out.append(c + rr*np.array([math.cos(q), math.sin(q)]))
    return np.array(out)

def curva(pts, n=200, cerrado=False):
    """Catmull-Rom por los puntos dados, muestreada a longitud casi uniforme."""
    P = np.array(pts, float); m = len(P)
    if cerrado: Q = np.vstack([P[-1], P, P[0], P[1]]); tramos = m
    else: Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); tramos = m-1
    s = []
    for i in range(tramos):
        p0, p1, p2, p3 = Q[i:i+4]; t = np.linspace(0, 1, 40, endpoint=False)[:, None]
        s.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t**2+(-p0+3*p1-3*p2+p3)*t**3))
    s = np.vstack(s + ([P[:1]] if cerrado else [P[-1:]]))
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s, axis=0), axis=1))]
    u = np.linspace(0, L[-1], n, endpoint=not cerrado)
    return np.stack([np.interp(u, L, s[:, k]) for k in range(s.shape[1])], -1)

def rect(w, h, r=0, n=6, cx=0, cy=0):
    p = [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]
    return redondea(p, r, n) + np.array([cx, cy])

def gira(p, a, c=(0, 0)):
    p = np.asarray(p, float)-c; k, s = math.cos(a), math.sin(a)
    return p@np.array([[k, s], [-s, k]]) + c

# ───────────────────────── mallas

def _enlaza(o, mat=None):
    bpy.context.collection.objects.link(o)
    if mat is not None and len(o.data.materials) == 0: o.data.materials.append(mat)
    return o

def malla(nombre, v, f, mat=None, angulo=38):
    v = np.asarray(v, np.float32); me = bpy.data.meshes.new(nombre)
    if isinstance(f, np.ndarray):
        n, k = f.shape
        me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
        me.loops.add(n*k); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32))
        me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n*k, k, dtype=np.int32))
        me.update(calc_edges=True)
    else:
        me.from_pydata(v.tolist(), [], f); me.update()
    me.shade_smooth()
    if angulo < 180: me.set_sharp_from_angle(angle=math.radians(angulo))
    return _enlaza(bpy.data.objects.new(nombre, me), mat)

def rejilla(nu, nv, cierra_u=False, cierra_v=False):
    """Índices de cuadriláteros de una rejilla nu×nv."""
    i = np.arange(nu if cierra_u else nu-1)[:, None]; j = np.arange(nv if cierra_v else nv-1)[None, :]
    i2, j2 = (i+1) % nu, (j+1) % nv
    return np.stack(np.broadcast_arrays(i*nv+j, i*nv+j2, i2*nv+j2, i2*nv+j), -1).reshape(-1, 4)

def torno(nombre, perfil, mat, seg=192, angulo=35, cerrado=False, radio=None):
    """Revoluciona (r, z). El perfil sube por fuera y baja por dentro."""
    p = np.asarray(perfil, float)
    if radio: p = redondea(p, radio, 4, cerrado)
    if cerrado: p = np.vstack([p, p[:1]])
    a = np.linspace(0, TAU, seg, endpoint=False); r = np.maximum(p[:, 0], 1e-4)
    v = np.stack([np.outer(r, np.cos(a)), np.outer(r, np.sin(a)), np.repeat(p[:, 1:2], seg, 1)], -1).reshape(-1, 3)
    return malla(nombre, v, rejilla(len(p), seg, False, True), mat, angulo)

def rosca(nombre, r1, r0, paso, z0, z1, mat, seg=72):
    """Cilindro roscado de verdad (hélice), eje Z."""
    n = int((z1-z0)/paso*14); z = np.linspace(z0, z1, n); a = np.linspace(0, TAU, seg, endpoint=False)
    Z, A = np.meshgrid(z, a, indexing='ij')
    f = (Z/paso - A/TAU) % 1; t = np.clip(1.25-np.abs(f-.5)*2.6, 0, 1)
    borde = np.clip(np.minimum(Z-z0, z1-Z)/(paso*.9), 0, 1)
    R = r0 + (r1-r0)*t*borde
    v = np.stack([R*np.cos(A), R*np.sin(A), Z], -1).reshape(-1, 3)
    o = malla(nombre, v, rejilla(n, seg, False, True), mat, 60)
    tapa(o, nombre, r0, z0, z1, mat); return o

def tapa(padre, nombre, r, z0, z1, mat):
    t = torno(nombre+'_t', [(0, z0), (r, z0), (r, z1), (0, z1)], mat, 64); t.parent = padre; return t

def _area(c): x, y = c[:, 0], c[:, 1]; return .5*np.sum(x*np.roll(y, -1)-np.roll(x, -1)*y)

def placa(nombre, contornos, alto, mat, bisel=.03, z=0, res=3):
    """Chapa: primer contorno exterior, los demás agujeros. Apoya en z. Cantos redondeados y tapas por Delaunay."""
    from mathutils.geometry import delaunay_2d_cdt
    bisel = min(bisel, alto*.499); C, NN = [], []
    for i, c in enumerate(contornos):
        c = np.asarray(c, float); c = c[np.linalg.norm(c-np.roll(c, 1, 0), axis=1) > 1e-5]
        if (_area(c) > 0) != (i == 0): c = c[::-1]              # exterior antihorario, agujeros horario: el material queda a la izquierda
        d = np.roll(c, -1, 0)-c; d /= np.linalg.norm(d, axis=1)[:, None]; e = np.roll(d, 1, 0)
        n = np.stack([-(d+e)[:, 1], (d+e)[:, 0]], -1); m = np.linalg.norm(n, axis=1)[:, None]; n /= np.maximum(m, 1e-6)
        C.append(c); NN.append(n/np.clip(m/2, .55, 1))
    c, n = np.vstack(C), np.vstack(NN); N = len(c)
    t = np.linspace(0, math.pi/2, res+1)
    niv = [(bisel*(1-math.sin(q)), bisel*(1-math.cos(q))) for q in t]; niv += [(i, alto-h) for i, h in niv[::-1]]
    if alto-2*bisel < 1e-5: niv.pop(res)
    v = np.vstack([np.c_[c+n*i, np.full(N, h+z)] for i, h in niv]); f = []; k = 0; ar = []
    for q in C:
        a = np.arange(len(q)); b = (a+1) % len(q)
        ar += [(k+int(x), k+int(y)) for x, y in zip(a, b)]
        for l in range(len(niv)-1): f.append(np.stack([l*N+k+a, l*N+k+b, (l+1)*N+k+b, (l+1)*N+k+a], -1))
        k += len(q)
    top = c+n*niv[-1][0]; r = delaunay_2d_cdt([Vector(q) for q in top], ar, [], 1, 1e-7, True)
    ids = [o[0] if o else -1 for o in r[3]]; tri = [[ids[j] for j in q] for q in r[2]]; tri = [q for q in tri if -1 not in q and len(set(q)) == 3]
    T = np.array(tri); G = top[T].mean(1); par = np.zeros(len(T), bool); k = 0      # par-impar: fuera los agujeros
    for q in C:
        a = top[k:k+len(q)]; b = np.roll(a, -1, 0); k += len(q)
        for i in range(0, len(G), 512):
            g = G[i:i+512]; y = g[:, 1:2]; cr = (a[:, 1] > y) != (b[:, 1] > y); dy = np.where(np.abs(b[:, 1]-a[:, 1]) < 1e-12, 1e-12, b[:, 1]-a[:, 1])
            par[i:i+512] ^= ((cr & (g[:, 0:1] < (b[:, 0]-a[:, 0])*(y-a[:, 1])/dy+a[:, 0])).sum(1) % 2).astype(bool)
    T = T[par]; A = top[T]; g = (A[:, 1, 0]-A[:, 0, 0])*(A[:, 2, 1]-A[:, 0, 1])-(A[:, 2, 0]-A[:, 0, 0])*(A[:, 1, 1]-A[:, 0, 1]); T[g < 0] = T[g < 0][:, ::-1]
    L = (len(niv)-1)*N; caras = np.vstack(f).tolist()+(T+L).tolist()+T[:, ::-1].tolist()
    me = bpy.data.meshes.new(nombre); me.from_pydata(v.tolist(), [], caras); me.update(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(50))
    o = _enlaza(bpy.data.objects.new(nombre, me), mat)
    m = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 80
    return o

def tubo(nombre, pts, r, mat, cerrado=False, res=10, radios=None):
    p = np.asarray(pts, float); cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; cu.twist_mode = 'MINIMUM'
    s = cu.splines.new('POLY'); s.points.add(len(p)-1)
    s.points.foreach_set('co', np.c_[p, np.ones(len(p))].ravel()); s.use_cyclic_u = cerrado
    if radios is not None: s.points.foreach_set('radius', np.asarray(radios, np.float32))
    return _enlaza(bpy.data.objects.new(nombre, cu), mat)

def muelle(nombre, r, hilo, vueltas, z0, z1, mat, mano=1):
    t = np.linspace(0, 1, int(vueltas*64)); e = 1.0/vueltas
    # espiras de los extremos juntas, como un muelle de verdad
    w = np.interp(t, [0, e, 1-e, 1], [0, .30*e, 1-.30*e, 1]); z = z0+hilo+(z1-z0-2*hilo)*w
    a = mano*t*vueltas*TAU
    return tubo(nombre, np.stack([r*np.cos(a), r*np.sin(a), z], -1), hilo, mat, res=12)

def hexagono(ec):                      # entre caras
    return np.array([(ec/math.sqrt(3)*math.cos(k*TAU/6), ec/math.sqrt(3)*math.sin(k*TAU/6)) for k in range(6)])

def hex_solido(nombre, ec, z0, z1, mat, chaf=.12, agujero=0):
    """Prisma hexagonal con el chaflán cónico real de tuercas y tornillos."""
    R = ec/math.sqrt(3); seg = 180; a = np.linspace(0, TAU, seg, endpoint=False)
    rh = (ec/2)/np.cos((a % (TAU/6)) - TAU/12); filas = []
    c = chaf*(R-ec/2)/R*3
    for z, cap in ((z0, ec/2*.985), (z0+c*.55, None), (z1-c*.55, None), (z1, ec/2*.985)):
        filas.append((np.minimum(rh, cap) if cap else rh, z))
    # el cono recorta las aristas
    perf = [(np.full(seg, max(agujero, 1e-4)), z0)] + filas + [(np.full(seg, max(agujero, 1e-4)), z1)]
    if agujero: perf.append((np.full(seg, agujero), z0))
    v = np.concatenate([np.stack([r*np.cos(a), r*np.sin(a), np.full(seg, z)], -1) for r, z in perf])
    return malla(nombre, v, rejilla(len(perf), seg, False, True), mat, 24)

def texto(cad, alto, mat, x=0, y=0, z=0, rot=0, grosor=.01, fuente='Any-800-100', alin='CENTER', ancho=None):
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = cad
    cu.font = bpy.data.fonts.load(os.path.join(FUENTES, fuente+'.ttf'), check_existing=True)
    cu.size = alto/.68; cu.extrude = grosor; cu.align_x = alin; cu.align_y = 'CENTER'; cu.bevel_depth = min(grosor*.4, .006)
    o = _enlaza(bpy.data.objects.new('txt', cu), mat)
    if ancho:
        bpy.context.view_layer.update(); o.scale.x = o.scale.y = min(1, ancho/max(o.dimensions.x, 1e-6))
    o.location = (x, y, z); o.rotation_euler.z = rot
    return o

# ───────────────────────── SDF (formas orgánicas: casco, maneta, botella…)

def _l(*c): return np.sqrt(sum(x*x for x in c))
def s_caja(X, Y, Z, c, b, r=0):
    qx, qy, qz = np.abs(X-c[0])-b[0]+r, np.abs(Y-c[1])-b[1]+r, np.abs(Z-c[2])-b[2]+r
    return _l(np.maximum(qx, 0), np.maximum(qy, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - r
def s_caps(X, Y, Z, a, b, r1, r2=None):
    r2 = r1 if r2 is None else r2; a, b = np.array(a, float), np.array(b, float); d = b-a
    px, py, pz = X-a[0], Y-a[1], Z-a[2]; h = np.clip((px*d[0]+py*d[1]+pz*d[2])/(d@d), 0, 1)
    return _l(px-d[0]*h, py-d[1]*h, pz-d[2]*h) - (r1+(r2-r1)*h)
def s_elip(X, Y, Z, c, r):
    px, py, pz = X-c[0], Y-c[1], Z-c[2]
    k0 = _l(px/r[0], py/r[1], pz/r[2]); k1 = _l(px/r[0]**2, py/r[1]**2, pz/r[2]**2)
    return k0*(k0-1)/np.maximum(k1, 1e-6)
def s_cil(X, Y, Z, c, r, h, eje=2, red=0):
    p = [X-c[0], Y-c[1], Z-c[2]]; ax = p.pop(eje); a, b = _l(*p)-r+red, np.abs(ax)-h+red
    return np.minimum(np.maximum(a, b), 0) + _l(np.maximum(a, 0), np.maximum(b, 0)) - red
def une(a, b, k=0):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
def quita(a, b, k=0): return -une(-a, b, k)
def corta(a, b, k=0): return -une(-a, -b, k)

def sdf(nombre, f, lim, paso, mat, angulo=180):
    ejes = [np.arange(a-paso*3, b+paso*3, paso, dtype=np.float32) for a, b in lim]
    X, Y, Z = np.meshgrid(*ejes, indexing='ij'); d = np.clip(f(X, Y, Z), -4*paso, 4*paso).astype(np.float32)
    g = vdb.FloatGrid(background=float(4*paso)); g.copyFromArray(d)
    p, t, q = g.convertToPolygons(isovalue=0.0, adaptivity=0.0)
    p = p*paso + np.array([e[0] for e in ejes], np.float32)
    # orientación hacia fuera
    a, b, c = p[q[:, 0]], p[q[:, 1]], p[q[:, 2]]
    if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0: q = q[:, ::-1]
    o = malla(nombre, p, np.ascontiguousarray(q), mat, angulo)
    return o

# ───────────────────────── materiales

class M:
    """Azúcar para nodos: si el valor es un socket, lo enlaza; si no, lo asigna."""
    def __init__(s, nombre):
        s.m = bpy.data.materials.new(nombre)
        if s.m.node_tree is None: s.m.use_nodes = True
        s.t = s.m.node_tree; s.b = next(n for n in s.t.nodes if n.type == 'BSDF_PRINCIPLED')
        s.pos = s.n('ShaderNodeTexCoord').outputs['Object']
    def pon(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif sock.type == 'RGBA' and len(v) == 3: sock.default_value = (*v, 1)
        else: sock.default_value = v
    def n(s, tipo, ent=None, **kw):
        n = s.t.nodes.new(tipo)
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in (ent or {}).items(): s.pon(n.inputs[k], v)
        return n
    def ruido(s, esc, det=5, rug=.55, vec=None, dist=0):
        return s.n('ShaderNodeTexNoise', {'Vector': vec or s.pos, 'Scale': esc, 'Detail': det, 'Roughness': rug, 'Distortion': dist}).outputs[0]
    def op(s, o, a, b=0., c=None):
        e = {0: a, 1: b}
        if c is not None: e[2] = c
        return s.n('ShaderNodeMath', e, operation=o).outputs[0]
    def rango(s, v, a0, a1, b0, b1): return s.n('ShaderNodeMapRange', {'Value': v, 'From Min': a0, 'From Max': a1, 'To Min': b0, 'To Max': b1}).outputs[0]
    def rampa(s, v, *paradas):
        n = s.n('ShaderNodeValToRGB', {0: v}); e = n.color_ramp.elements
        while len(e) < len(paradas): e.new(.5)
        for el, (p, c) in zip(e, paradas): el.position = p; el.color = (*c, 1) if len(c) == 3 else c
        return n.outputs[0]
    def mezcla(s, f, a, b):
        n = s.n('ShaderNodeMix', data_type='RGBA'); s.pon(n.inputs[0], f); s.pon(n.inputs[6], a); s.pon(n.inputs[7], b); return n.outputs[2]
    def escala(s, x, y, z, vec=None): return s.n('ShaderNodeMapping', {'Vector': vec or s.pos, 'Scale': (x, y, z)}).outputs[0]
    def relieve(s, h, fuerza=.2, dist=.02, normal=None):
        e = {'Strength': fuerza, 'Distance': dist, 'Height': h}
        if normal: e['Normal'] = normal
        return s.n('ShaderNodeBump', e).outputs[0]
    def radio(s):
        x = s.n('ShaderNodeSeparateXYZ', {0: s.pos}); return s.op('SQRT', s.op('ADD', s.op('MULTIPLY', x.outputs[0], x.outputs[0]), s.op('MULTIPLY', x.outputs[1], x.outputs[1])))
    def fin(s, **kw):
        for k, v in kw.items(): s.pon(s.b.inputs[k.replace('_', ' ')], v)
        return s.m

_cache = {}
def unico(f):
    def g(*a, **k):
        c = (f.__name__, a, tuple(sorted(k.items())))
        if c not in _cache: _cache[c] = f(*a, **k)
        return _cache[c]
    return g

@unico
def metal(color=(.62, .62, .62), rug=.25, var=.10, cepillo=None, fuerza=.05, grano=0, coat=0, anis=.62, giro=0.):
    """Metal con manchas de uso y, si toca, cepillado (x, y, z o radial)."""
    m = M('metal'); man = m.ruido(.9, 8, .62); fino = m.ruido(14, 6, .7)
    r = m.op('ADD', rug-var*.75, m.op('MULTIPLY', m.op('ADD', m.op('MULTIPLY', man, .7), m.op('MULTIPLY', fino, .3)), var*1.5))
    kw = {}
    if cepillo:
        if cepillo == 'radial':
            rr = m.radio(); v = m.n('ShaderNodeCombineXYZ', {0: m.op('MULTIPLY', rr, 1.0), 1: m.op('MULTIPLY', m.ruido(.8, 2), .06), 2: 0.}).outputs[0]
            raya = m.ruido(26, 9, .78, v); m.pon(m.b.inputs['Tangent'], m.n('ShaderNodeTangent', direction_type='RADIAL', axis='Z').outputs[0]); kw = {'Anisotropic': anis, 'Anisotropic_Rotation': giro}
        else:
            e = [38, 38, 38]; e['xyz'.index(cepillo)] = .55; raya = m.ruido(1.6, 9, .74, m.escala(*e))
        r = m.op('ADD', r, m.op('MULTIPLY', m.op('SUBTRACT', raya, .5), var*1.6)); alto = raya
        n = m.relieve(alto, fuerza, .012)
    else:
        n = m.relieve(m.ruido(60, 4, .6), grano or fuerza*.4, .008)
    col = m.mezcla(m.rango(man, .35, .75, 0, .35), color, tuple(c*.72 for c in color))
    return m.fin(Base_Color=col, Metallic=1., Roughness=m.op('MAXIMUM', r, .04), Normal=n, Coat_Weight=float(coat), Coat_Roughness=.12, **kw)

@unico
def goma(v=.011, rug=.62, tinte=(1, 1, 1)):
    m = M('goma'); man = m.ruido(1.3, 7, .6); g = m.ruido(70, 3, .6)
    c = m.mezcla(m.rango(man, .3, .75, 0, 1), tuple(v*.75*t for t in tinte), tuple(v*1.5*t for t in tinte))
    return m.fin(Base_Color=c, Roughness=m.rango(man, .2, .8, rug-.12, rug+.14), Specular_IOR_Level=.34, Normal=m.relieve(g, .16, .008))

@unico
def plastico(color=(.02, .02, .02), rug=.42, grano=.12, coat=0.):
    m = M('plastico'); man = m.ruido(1.1, 7, .6); g = m.ruido(95, 3, .7)
    return m.fin(Base_Color=color, Roughness=m.rango(man, .25, .75, rug-.09, rug+.10), Normal=m.relieve(g, grano, .006), Coat_Weight=coat, Coat_Roughness=.05)

@unico
def pintura(color, rug=.38, coat=.9):
    m = M('pintura'); man = m.ruido(1.2, 6, .6); piel = m.ruido(16, 2, .5)
    return m.fin(Base_Color=color, Roughness=m.rango(man, .25, .75, rug-.05, rug+.08), Coat_Weight=coat, Coat_Roughness=m.rango(man, .3, .8, .02, .10), Normal=m.relieve(piel, .035, .01))

@unico
def ceramica(v=.86):
    m = M('ceramica'); man = m.ruido(1.6, 6, .6)
    return m.fin(Base_Color=(v, v*.985, v*.95), Roughness=m.rango(man, .3, .8, .10, .22), Coat_Weight=.6, Coat_Roughness=.03, Subsurface_Weight=.12, Subsurface_Scale=.08)

@unico
def vidrio(tinte=(1, 1, 1), rug=0.):
    m = M('vidrio'); return m.fin(Base_Color=tinte, Roughness=rug, Transmission_Weight=1., IOR=1.47)

@unico
def mate(color, rug=.85):
    m = M('mate'); man = m.ruido(2.2, 6, .6)
    return m.fin(Base_Color=m.mezcla(m.rango(man, .3, .75, 0, .5), color, tuple(c*.82 for c in color)), Roughness=rug, Specular_IOR_Level=.25)

def acero(**k): return metal(color=(.58, .575, .565), **k)
def cromo(): return metal(color=(.78, .78, .79), rug=.07, var=.06, fuerza=.02)
def alu(**k): return metal(color=(.72, .725, .735), **k)
def oro(**k): return metal(color=(.86, .56, .17), **k)
def negro_an(rug=.34): return metal(color=(.028, .028, .032), rug=rug, var=.08)
def cobre(): return metal(color=(.86, .40, .24), rug=.3, var=.14)
def laton(): return metal(color=(.80, .60, .28), rug=.24, var=.12)

# ───────────────────────── estudio

def area(nombre, loc, mira, tam, e, color=(1, 1, 1), visible=True):
    l = bpy.data.lights.new(nombre, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = tam; l.energy = e; l.color = color
    o = bpy.data.objects.new(nombre, l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(mira)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def panel(nombre, loc, mira, tam, fuerza, color=(1, 1, 1), degradado=None):
    """Panel emisor con caída: es lo que ven los metales."""
    w, h = tam; o = malla(nombre, [(-w/2, -h/2, 0), (w/2, -h/2, 0), (w/2, h/2, 0), (-w/2, h/2, 0)], [(0, 1, 2, 3)])
    m = bpy.data.materials.new(nombre)
    if m.node_tree is None: m.use_nodes = True
    t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); s = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], s.inputs[0])
    e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = fuerza
    if degradado:
        tc = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'], sx.inputs[0])
        r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'EASE'
        t.links.new(sx.outputs[degradado[0]], r.inputs[0]); el = r.color_ramp.elements
        while len(el) < len(degradado[1]): el.new(.5)
        for k, (p, v) in zip(el, degradado[1]): k.position = p; k.color = (v, v, v, 1)
        mu = t.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; t.links.new(r.outputs[0], mu.inputs[0]); mu.inputs[1].default_value = fuerza; t.links.new(mu.outputs[0], e.inputs[1])
    o.data.materials.append(m); o.location = loc
    o.rotation_euler = (Vector(mira)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o

def cycles(muestras=192, expo=0., look='AgX - Medium High Contrast', transparente=True):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    cy.device = 'GPU'; cy.samples = muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .008
    cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_use_gpu = True; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    cy.max_bounces = 10; cy.diffuse_bounces = 4; cy.glossy_bounces = 6; cy.transmission_bounces = 10
    cy.sample_clamp_indirect = 8; cy.caustics_reflective = False; cy.caustics_refractive = False
    cy.film_transparent_glass = True; cy.filter_width = 1.2
    r = sc.render; r.film_transparent = transparente; r.use_persistent_data = True; r.resolution_percentage = 100
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = look; sc.view_settings.exposure = expo; sc.view_settings.gamma = 1.0
    return sc

def mundo(color=(.80, .87, 1.), fuerza=.30):
    w = bpy.data.worlds.new('mundo'); bpy.context.scene.world = w
    if w.node_tree is None: w.use_nodes = True
    b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); b.inputs[0].default_value = (*color, 1); b.inputs[1].default_value = fuerza

def suelo(color=ROJO, lado=160, rug=.6):
    o = malla('suelo', [(-lado, -lado, 0), (lado, -lado, 0), (lado, lado, 0), (-lado, lado, 0)], [(0, 1, 2, 3)])
    m = M('suelo'); o.data.materials.append(m.fin(Base_Color=color, Roughness=rug, Specular_IOR_Level=.2)); return o

def estudio_mesa(color=ROJO):
    """Luz de la mesa: ventana grande arriba a la izquierda, relleno frío a la derecha y techo con franjas."""
    mundo(); s = suelo(color)
    area('ventana', (-26, 27, 34), (0, 0, 0), (17, 17), 26000, (1., .965, .91))
    area('relleno', (34, -16, 22), (0, 0, 0), (10, 30), 3600, (.84, .92, 1.))
    # techo: bandas claras y oscuras que dibujan los metales
    panel('techo', (-6, 6, 78), (0, 0, 0), (110, 110), 1.15, (1, .985, .96),
          (0, [(0, 1.), (.26, .9), (.40, .22), (.52, .78), (.64, .10), (.80, .42), (1., .22)]))
    panel('canto', (0, 52, 14), (0, 0, 2), (90, 16), 1.5, (1, 1, 1))
    return s

def nodo_padre(nombre, objs, loc=(0, 0, 0), rot=0, esc=1):
    e = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler.z = rot; e.scale = (esc,)*3; return e

def familia(e):
    r = []
    for h in e.children: r.append(h); r += familia(h)
    return r
