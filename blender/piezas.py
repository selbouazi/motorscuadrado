"""Las piezas de la mesa. 1 unidad = 1 casilla (la mesa mide 24×24).
Cada función construye su pieza centrada en el origen, apoyada en z=0, y devuelve los objetos."""
from lib import *
import random

def vaciado(r0, r1, a0, a1, medio, rr):
    """Ventana trapezoidal en coordenadas polares: radio r0→r1, semiángulos a0 (dentro) y a1 (fuera)."""
    n = 14; ext = [(r1*math.cos(medio+t), r1*math.sin(medio+t)) for t in np.linspace(-a1, a1, n)]
    inn = [(r0*math.cos(medio+t), r0*math.sin(medio+t)) for t in np.linspace(a0, -a0, 8)]
    R = [rr]+[0]*(n-2)+[rr]+[rr*.7]+[0]*6+[rr*.7]
    return redondea(ext+inn, R, 7)

def texto_circular(cad, r, alto, mat, z, centro, sep=.05, grosor=.02, fuente='Any-800-100', dentro=False):
    """Letras de pie sobre una circunferencia, leídas en sentido horario por arriba."""
    objs = []; anchos = []
    for ch in cad:
        if ch == ' ': objs.append(None); anchos.append(alto*.55); continue
        o = texto(ch, alto, mat, grosor=grosor, fuente=fuente); objs.append(o)
    bpy.context.view_layer.update(); anchos = [alto*.5 if o is None else o.dimensions.x for o in objs]
    total = sum(anchos)+sep*(len(cad)-1); a = centro+total/2/r
    for o, w in zip(objs, anchos):
        a -= w/2/r
        if o:
            o.location = (r*math.cos(a), r*math.sin(a), z); o.rotation_euler.z = a-math.pi/2
        a -= (w/2+sep)/r
    return [o for o in objs if o]

def cinta(nombre, pts, ancho, grosor, mat, eje=(1, 0, 0)):
    """Fleje de sección rectangular redondeada siguiendo un camino; 'eje' es la dirección del ancho."""
    P = np.array(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, L[-1], 90); P = np.stack([np.interp(u, L, P[:, k]) for k in range(3)], -1)
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; E = np.array(eje, float); Nn = np.cross(T, E); Nn /= np.linalg.norm(Nn, axis=1)[:, None]
    q = rect(ancho, grosor, grosor*.24, 4); m = len(q); v = np.concatenate([[p+E*x+n*y for x, y in q] for p, n in zip(P, Nn)])
    f = [tuple(int(x) for x in c) for c in rejilla(len(P), m, False, True)]+[tuple(range(m))[::-1], tuple(m*(len(P)-1)+k for k in range(m))]
    return malla(nombre, v, f, mat, 40)

@unico
def hollin():
    """Carbonilla seca con restos claros."""
    m = M('hollin'); g = m.ruido(30, 8, .75); h = m.ruido(9, 6, .7)
    c = m.mezcla(m.rango(h, .56, .70, 0, .55), (.016, .014, .013), (.20, .155, .11))
    return m.fin(Base_Color=c, Roughness=.97, Specular_IOR_Level=.15, Normal=m.relieve(g, .9, .035))

def tumba(objs, z=0, rot=0, giro=0):
    """Acuesta una pieza hecha en el eje Z sobre el eje Y."""
    e = nodo_padre('t', objs); e.rotation_euler = (-math.pi/2, 0, 0)
    f = nodo_padre('g', [e], (0, 0, z), rot)
    if giro: e.rotation_euler = (Matrix.Rotation(-math.pi/2, 4, 'X')@Matrix.Rotation(giro, 4, 'Z')).to_euler()
    return f

# ───────────────────────── rueda

def cubierta(R=4.57, desgaste=0., seg=3400, texto_=True, zc=1.16, testigos=None, mat=None, arco=None, np_=220, filo=.014):
    k = R/4.57
    pts = [(3.14, -.80), (3.30, -.985), (3.55, -1.10), (3.85, -1.15), (4.12, -1.08), (4.34, -.84), (4.50, -.46), (4.57, 0)]
    pts += [(r, -z) for r, z in pts[-2::-1]]
    p = curva([(r*k, z*k) for r, z in pts], np_); r, z = p[:, 0].copy(), p[:, 1].copy()
    lat = np.abs(z) > .9*k
    for r0, h, w in ((3.40, .030, .022), (3.47, .018, .012), (4.02, .022, .016)):
        z += np.sign(z)*lat*h*k*np.exp(-((r-r0*k)/(w*k))**2)
    d = np.gradient(np.stack([r, z], -1), axis=0); n = np.stack([d[:, 1], -d[:, 0]], -1); n /= np.linalg.norm(n, axis=1)[:, None]
    a = np.linspace(0, TAU, seg, endpoint=False) if not arco else np.linspace(*arco, seg); A, Zz = np.meshgrid(a, z/k, indexing='ij'); Rr = np.broadcast_to(r/k, A.shape)
    N = 34; paso = TAU*4.45/N
    def surco(z0, z1, fase, w, lado, curv):
        zz = Zz*lado; fi = A*N/TAU; c = fase+curv*np.clip(zz, 0, 1.1)**1.25*lado
        dd = np.abs((fi-c+.5) % 1-.5)*paso; e = filo
        return np.clip((w+e-dd)/(2*e), 0, 1)*np.clip((zz-z0)/.04, 0, 1)*np.clip((z1-zz)/.04, 0, 1)
    s = np.zeros_like(A)
    for lado, f0 in ((1, 0.), (-1, .5)):
        s = np.maximum(s, surco(.10, 1.045, f0+.10, .062, lado, .95)); s = np.maximum(s, surco(.52, .99, f0+.60, .040, lado, .95))
    s = np.maximum(s, np.clip((.055-np.abs(Zz))/.02, 0, 1))
    prof = .135*(1-desgaste); banda = np.clip((Rr-4.0)/.14, 0, 1)
    if testigos:                                            # barras TWI: en el surco central, a 1,6 mm del fondo
        ang = ((A-testigos[0]+math.pi/testigos[1]) % (TAU/testigos[1])-math.pi/testigos[1])*4.45
        prof = np.where((np.abs(ang) < .10) & (np.abs(Zz) < .09), max(prof-.034, 0), prof)
    # el uso come goma en el centro de la banda
    come = desgaste*.13*np.clip(1-(np.abs(Zz)/.72)**2, 0, 1)
    off = -(prof*s*banda+come)*k
    P = np.stack([r[None]+off*n[None, :, 0], z[None]+off*n[None, :, 1]], -1)
    v = np.stack([P[..., 0]*np.cos(A), P[..., 0]*np.sin(A), P[..., 1]+zc], -1).reshape(-1, 3)
    o = malla('cubierta', v, rejilla(seg, len(r), not arco, False), mat or goma(.0095+.012*desgaste, .60+.08*desgaste), 32); objs = [o]
    if texto_:
        g = goma(.014, .46)
        objs += texto_circular('MOTOS CUADRADO', 3.73*k, .33*k, g, zc+1.14*k, math.pi/2, .07*k, .03)
        objs += texto_circular('120/70-12  51L  TUBELESS', 3.73*k, .22*k, g, zc+1.14*k, -math.pi/2, .05*k, .03)
    return objs

def rueda():
    zc = 1.16; O = cubierta(zc=zc)
    sat = metal(color=(.70, .705, .715), rug=.33, var=.05, grano=.10); pul = alu(rug=.13, var=.05, cepillo='radial', fuerza=.03)
    O.append(torno('garganta', [(3.02, zc-.86), (3.28, zc-.86), (3.33, zc-.80), (3.28, zc-.72), (3.08, zc-.70), (3.05, zc+.70), (3.28, zc+.72), (3.33, zc+.80), (3.28, zc+.86), (3.05, zc+.865), (2.94, zc+.74), (2.84, zc+.40), (2.84, zc-.40), (2.94, zc-.74)], sat, 256, cerrado=True, radio=.035))
    O.append(torno('labio', [(3.045, zc+.858), (3.285, zc+.858), (3.30, zc+.868), (3.285, zc+.878), (3.045, zc+.878), (3.03, zc+.868)], pul, 256, cerrado=True))
    v = []
    for k in range(5):
        m = math.pi/2+k*TAU/5
        v.append(vaciado(1.20, 2.68, .20, .365, m, .26)); v.append(vaciado(1.62, 2.68, .035, .088, m+TAU/10, .09))
    O.append(placa('radios', [circ(2.9, 256)]+v, .74, sat, .12, zc-.20, 5))
    O.append(torno('buje', [(.30, zc-.8), (.92, zc-.8), (1.02, zc+.30), (.98, zc+.70), (.62, zc+.78), (.60, zc+.66), (.30, zc+.66)], sat, 160, radio=.05))
    O.append(torno('reten', [(.31, zc+.62), (.58, zc+.62), (.58, zc+.71), (.50, zc+.73), (.44, zc+.69), (.31, zc+.70)], goma(.02, .4), 128, radio=.015))
    O.append(torno('casquillo', [(.17, zc+.4), (.30, zc+.4), (.30, zc+.86), (.17, zc+.86), (.17, zc+.4)], acero(rug=.2), 96, radio=.02))
    for k in range(5):
        a = math.pi/2+TAU/10+k*TAU/5; x, y = .80*math.cos(a), .80*math.sin(a)
        t = hex_solido('t', .19, zc+.72, zc+.86, acero(rug=.22)); t.location = (x, y, 0); O.append(t)
        w = torno('w', [(.0, zc+.69), (.145, zc+.69), (.145, zc+.725), (0, zc+.725)], acero(rug=.3), 48); w.location = (x, y, 0); O.append(w)
    # válvula
    a = math.pi/2+TAU/10; e = nodo_padre('valvula', [torno('vg', [(.0, 0), (.13, 0), (.10, .20), (.075, .26), (0, .26)], goma(), 48, radio=.02), rosca('vr', .058, .05, .02, .24, .50, laton(), 48), torno('vt', [(0, .44), (.075, .44), (.075, .62), (.05, .66), (0, .66)], negro_an(), 48, radio=.012)])
    e.location = (2.86*math.cos(a), 2.86*math.sin(a), zc+.55); e.rotation_euler = (0, -math.radians(78), a); O.append(e)
    return O

# ───────────────────────── frenos

def disco(R=2.75):
    k = R/2.75; ag = []
    for g in range(10):
        a = g*TAU/10
        for j in range(5 if g % 2 else 4):
            r = (2.10+.128*j+(0 if g % 2 else .064))*k; ag.append(circ(.058*k, 28, r*math.cos(a+j*.066), r*math.sin(a+j*.066)))
    st = metal(color=(.62, .615, .605), rug=.32, var=.10, cepillo='radial', fuerza=.10, anis=.92, giro=.25); O = []
    O.append(placa('pista', [circ(R, 420), circ(1.99*k, 300)]+ag, .17, st, .016, .10, 2))
    t = np.linspace(0, TAU, 720, endpoint=False); c = np.cos(8*t); f = np.clip((c+.15)/.9, 0, 1); f = f*f*(3-2*f)
    ext = np.stack([(1.50+.40*f)*k*np.cos(t), (1.50+.40*f)*k*np.sin(t)], -1)
    ven = [vaciado(1.18*k, 1.66*k, .05, .085, i*TAU/8, .05*k) for i in range(8)]
    to = [circ(.085*k, 32, 1.02*k*math.cos(TAU/16+i*TAU/8), 1.02*k*math.sin(TAU/16+i*TAU/8)) for i in range(8)]
    O.append(placa('arana', [ext, circ(.80*k, 200)]+ven+to, .20, oro(rug=.34, var=.07, cepillo='radial', fuerza=.03, anis=.8, giro=.25), .035, .085, 4))
    for i in range(8):
        a = i*TAU/8; x, y = 1.925*k*math.cos(a), 1.925*k*math.sin(a)
        b = torno('bobina', [(.055, .05), (.165, .05), (.165, .32), (.13, .335), (.085, .33), (.055, .30)], acero(rug=.18), 72, cerrado=True, radio=.012); b.location = (x, y, 0); O.append(b)
    return O

# ───────────────────────── bujía

def bujia(largo=6.2, usada=0.):
    ni = metal(color=(.66, .65, .62), rug=.24, var=.10) if not usada else metal(color=(.36, .33, .29), rug=.50, var=.28, grano=.15); hol = hollin() if usada else None; O = []
    O.append(rosca('rosca', .400, .338, .104, .0, 1.36, ni if not usada else metal(color=(.205, .180, .155), rug=.64, var=.28, grano=.35)))
    O.append(torno('cuello', [(0, 1.3), (.335, 1.3), (.335, 1.46), (0, 1.46)], ni))
    O.append(torno('junta', [(.34, 1.44), (.50, 1.44), (.545, 1.475), (.545, 1.545), (.50, 1.58), (.34, 1.58)], metal(color=(.74, .72, .68), rug=.18), 128, radio=.02))
    O.append(torno('asiento', [(0, 1.58), (.47, 1.58), (.56, 1.66), (.56, 1.80), (0, 1.80)], ni, 128, radio=.02))
    O.append(hex_solido('hex', .98, 1.80, 2.62, ni))
    O.append(torno('hombro', [(0, 2.60), (.45, 2.60), (.45, 2.74), (.40, 2.86), (.355, 2.93), (.30, 2.93)], ni, 128, radio=.03))
    p = [(.30, 2.85), (.335, 2.95), (.335, 3.20)]
    for i in range(5): z = 3.22+i*.27; p += [(.285, z+.03), (.285, z+.10), (.335, z+.15), (.335, z+.24)]
    p += [(.29, 4.66), (.28, 5.30), (.255, 5.42), (.12, 5.42)]
    O.append(torno('ceramica', p, ceramica(), 160, radio=.03, angulo=60))
    O.append(torno('borne', [(0, 5.38), (.15, 5.38), (.15, 5.50), (.205, 5.54), (.205, 5.60), (.165, 5.66), (.165, 5.72), (.205, 5.78), (.205, 5.88), (.15, 5.96), (0, 5.97)], ni, 96, radio=.014))
    # electrodos
    O.append(torno('nariz', [(.10, -.10), (.13, -.08), (.20, .5), (.10, .5)], ceramica(.80) if not usada else hol, 64, radio=.02))
    O.append(torno('masa_c', [(0, -.20+.09*usada), (.052-.022*usada, -.19+.09*usada), (.052+.012*usada, -.03), (.052, 0), (0, 0)], hol or metal(color=(.62, .60, .58), rug=.3), 48))
    O.append(torno('boca', [(.29, .02), (.36, .02), (.385, .06), (.37, .12), (.29, .12)], hol or ni, 96, cerrado=True, radio=.01))
    pts = redondea([(.335, .08), (.335, -.34-.03*usada), (-.09, -.34-.03*usada)], .14, 10, cerrado=False)
    O.append(cinta('masa', [(-x, 0, z) for x, z in pts], .15, .062-.022*usada, hol or ni, (0, 1, 0)))
    return O

def bujia_pieza():
    f = tumba([o for o in bujia()], .50, 0, math.pi/2)
    t = texto('CR 7', .17, mate((.05, .05, .06), .5), 0, 5.02, .80, math.pi/2, .012, 'Any-600-90'); t.parent = f; t.location = (0, 5.0, .272)
    g = nodo_padre('b', [f]); f.location.y = -2.85; return [g]

# ───────────────────────── amortiguador

def ojo(r, ri, ancho, mat, z):
    O = [torno('ojo', [(ri, -ancho/2), (r, -ancho/2), (r, ancho/2), (ri, ancho/2)], mat, 128, cerrado=True, radio=.05),
         torno('silent', [(ri*.62, -ancho*.52), (ri, -ancho*.52), (ri, ancho*.52), (ri*.62, ancho*.52)], goma(.02, .5), 96, cerrado=True, radio=.02),
         torno('casq', [(ri*.40, -ancho*.60), (ri*.63, -ancho*.60), (ri*.63, ancho*.60), (ri*.40, ancho*.60)], acero(rug=.2), 96, cerrado=True, radio=.02)]
    e = nodo_padre('ojo', O, (0, 0, z)); e.rotation_euler = (math.pi/2, 0, 0); return e

def tuerca_muescas(r, ri, z, h, mat, n=8):
    t = np.linspace(0, TAU, 720, endpoint=False); c = np.cos(n*t); f = np.clip((c-.55)/.16, 0, 1)
    rr = r-.13*f; return placa('collarin', [np.stack([rr*np.cos(t), rr*np.sin(t)], -1), circ(ri, 128)], h, mat, .025, z, 3)

def amortiguador(color=(.86, .45, .0)):
    neg, al = negro_an(.32), alu(rug=.24, var=.08, grano=.06); O = []
    O.append(ojo(.56, .33, .86, al, .0))
    O.append(torno('horq', [(0, .30), (.36, .34), (.42, .62), (.52, .82), (.52, .95), (0, .95)], al, 128, radio=.05))
    O.append(torno('plato', [(0, .92), (1.10, .92), (1.16, .99), (1.16, 1.10), (1.08, 1.16), (.80, 1.16), (.74, 1.30), (.40, 1.32), (0, 1.32)], neg, 160, radio=.03))
    O.append(torno('tope', [(.2, 1.30), (.42, 1.30), (.46, 1.42), (.40, 1.54), (.45, 1.68), (.38, 1.82), (.42, 1.95), (.33, 2.10), (.2, 2.10)], mate((.62, .50, .22), .7), 128, radio=.05))
    O.append(torno('vastago', [(0, 1.2), (.205, 1.2), (.205, 3.4), (0, 3.4)], cromo(), 128))
    O.append(torno('cuerpo', [(0, 3.10), (.40, 3.10), (.56, 3.20), (.60, 3.30), (.60, 5.6), (0, 5.6)], oro(rug=.20, var=.05), 160, radio=.03))
    O.append(muelle('muelle', .905, .150, 7.6, 1.16, 5.72, pintura(color)))
    O.append(tuerca_muescas(1.13, .60, 5.72, .25, neg)); O.append(tuerca_muescas(1.08, .60, 6.02, .22, neg))
    O.append(rosca('rosca', .68, .635, .085, 5.55, 7.32, al, 96))
    O.append(torno('tapa', [(0, 7.28), (.76, 7.28), (.80, 7.34), (.80, 7.78), (.70, 7.92), (.50, 7.98), (.42, 8.10), (.38, 8.32), (0, 8.32)], al, 160, radio=.04))
    O.append(ojo(.56, .33, .86, al, 8.62))
    f = tumba(O, 1.13); f.location.y = -4.31; return [nodo_padre('amortiguador', [f])]

# ───────────────────────── transmisión

PASO = .50
def eslabon(p=PASO, r=.215, c=.148):
    d = [(p/2+r*math.cos(t), r*math.sin(t)) for t in np.linspace(-math.radians(118), math.radians(118), 26)]
    i = [(-x, -y) for x, y in d]
    return curva(d+[(0, c)]+i+[(0, -c)], 160, True)

def cadena(camino=None, n=20):
    """Cadena sobre una poligonal (x, y); los pasadores van a paso constante."""
    au, st = oro(rug=.22, var=.10), acero(rug=.24, var=.12); O = []; e = eslabon()
    if camino is None: camino = [(-(n-1)*PASO/2, 0), ((n-1)*PASO/2+1e-4, 0)]
    c = np.array(camino, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; u = np.linspace(0, L[-1], 6000); P = np.stack([np.interp(u, L, c[:, k]) for k in (0, 1)], -1)
    pin = [P[0]]
    for q in P:
        if np.linalg.norm(q-pin[-1]) >= PASO-1e-6: pin.append(q)
    ag = [circ(.095, 24, -PASO/2), circ(.095, 24, PASO/2)]
    ext = [placa('ext', [e], .066, au, .014, z, 2) for z in (0, .545)]; inn = [placa('int', [e]+ag, .066, st, .014, z, 2) for z in (.078, .467)]
    rod = torno('rod', [(.10, .150), (.155, .150), (.155, .462), (.10, .462)], st, 48, cerrado=True, radio=.012)
    pas = torno('pas', [(0, -.012), (.082, -.012), (.10, .01), (.10, .600), (.088, .634), (.050, .640), (.036, .622), (0, .620)], st, 48, radio=.008)
    def cop(b, x, y, a=0): o = b.copy(); bpy.context.collection.objects.link(o); o.location = (x, y, 0); o.rotation_euler.z = a; O.append(o)
    for k, q in enumerate(pin):
        cop(rod, *q); cop(pas, *q)
        if k < len(pin)-1:
            d = pin[k+1]-q; m = (pin[k+1]+q)/2
            for b in (ext if k % 2 == 0 else inn): cop(b, *m, math.atan2(d[1], d[0]))
    for b in ext+inn+[rod, pas]: bpy.data.objects.remove(b)
    return [nodo_padre('cadena', O, (0, 0, .013))]

def cadena_escuadra(a=5.75, b=5.6, r=.8):
    """La cadena hace de escuadra: baja, dobla a 90° y sigue recta."""
    t = np.linspace(math.pi, 1.5*math.pi, 30); return cadena([(0, a)]+[(r+r*math.cos(q), r+r*math.sin(q)) for q in t]+[(b, 0)])

def dientes(Z, p=PASO, rr=.165, tip=.135):
    R = p/(2*math.sin(math.pi/Z)); P, Q = [], []
    for k in range(Z):
        a = k*TAU/Z; c = np.array([R*math.cos(a), R*math.sin(a)])
        for t in np.linspace(math.radians(118), math.radians(242), 9): P.append(c+rr*np.array([math.cos(a+t), math.sin(a+t)])[::1]); Q.append(0)
        b = a+TAU/Z/2; w = .055/R
        for s in (-1, 1): P.append(np.array([(R+tip)*math.cos(b+s*w), (R+tip)*math.sin(b+s*w)])); Q.append(.03)
    # los arcos se recorren al revés para cerrar bien el valle
    L = []; m = 11
    for k in range(Z): v = P[k*m:k*m+9][::-1]; L += v+P[k*m+9:k*m+11]
    return redondea(L, Q, 4), R

def corona(Z=33):
    c, R = dientes(Z); st = metal(color=(.54, .535, .525), rug=.34, var=.10, cepillo='radial', fuerza=.08, anis=.90, giro=.25)
    v = [vaciado(1.66, 2.26, .24, .33, TAU/12+k*TAU/6, .10) for k in range(6)]
    t = [circ(.115, 36, 1.36*math.cos(k*TAU/6), 1.36*math.sin(k*TAU/6)) for k in range(6)]
    return [placa('corona', [c, circ(1.02, 200)]+v+t, .17, st, .022, 0, 3)]

def pinon(Z=13):
    c, R = dientes(Z); st = metal(color=(.30, .295, .29), rug=.34, var=.12); n = 12; e = []
    for k in range(n):
        for s, r in ((-.30, .33), (-.2, .42), (.2, .42), (.30, .33)): e.append((r*math.cos((k+s)*TAU/n), r*math.sin((k+s)*TAU/n)))
    al = [circ(.075, 24, .70*math.cos(k*TAU/6), .70*math.sin(k*TAU/6)) for k in range(6)]
    return [placa('pinon', [c, redondea(e, .02, 2)]+al, .24, st, .03, 0, 3), placa('cubo', [circ(.56, 96), redondea(e, .02, 2)], .36, st, .025, 0, 3)]

# ───────────────────────── pinza y pastillas

def tornillo_allen(ec, z0, h, mat, r=None):
    r = r or ec*.95; c = np.array([*hexagono(ec)])
    return placa('allen', [circ(r, 72), c], h, mat, .02, z0, 3)

def pinza():
    Rc = 4.1; negro = metal(color=(.035, .035, .038), rug=.36, var=.06, grano=.20)
    def pol(X, Y): return np.arctan2(X, Y+Rc)*Rc, np.sqrt(X**2+(Y+Rc)**2)-Rc
    def f(X, Y, Z):
        a, r = pol(X, Y)
        d = s_caja(a, r, Z, (0, -.05, .62), (1.72, .72, .62), .22)
        for s in (-1, 1):
            d = une(d, s_cil(a, r, Z, (s*.80, -.05, .72), .80, .72, 2, .10), .10)
            d = une(d, s_caps(a, r, Z, (s*1.6, .05, .45), (s*2.12, .10, .45), .44, .40), .16)
        d = une(d, s_caja(a, r, Z, (0, .55, .55), (.62, .42, .50), .14), .15)
        # cajera central, hueco de las pastillas y taladros
        d = quita(d, s_caja(a, r, Z, (0, -.15, 1.42), (.10, 1.2, .24), .04), .05)
        d = quita(d, s_caja(a, r, Z, (0, -.95, .55), (1.25, .42, .20), .05), .03)
        for s in (-1, 1):
            d = quita(d, s_cil(a, r, Z, (s*2.12, .10, .5), .19, 2), .02)
            d = quita(d, s_cil(a, r, Z, (s*.80, -.05, 1.46), .58, .06, 2, .02), .02)
        return d
    O = [sdf('pinza', f, ((-2.75, 2.75), (-1.6, 1.4), (0, 1.55)), .022, negro)]
    def en(a, r): t = a/Rc; return (Rc+r)*math.sin(t), (Rc+r)*math.cos(t)-Rc, -t
    for s in (-1, 1):
        x, y, t = en(s*.80, -.05); st = metal(color=(.60, .59, .57), rug=.22, var=.08, cepillo='radial', fuerza=.08)
        c = torno('tapon', [(0, 1.30), (.56, 1.30), (.56, 1.43), (.52, 1.46), (.30, 1.46), (.27, 1.43), (0, 1.43)], st, 128, radio=.015); c.location = (x, y, 0); O.append(c)
        h = tornillo_allen(.22, 1.40, .07, negro_an(), .24); h.location.x, h.location.y = x, y; O.append(h)
        x, y, t = en(s*2.12, .10); w = torno('cas', [(.12, .0), (.185, .0), (.185, .93), (.12, .93)], acero(rug=.2), 64, cerrado=True, radio=.015); w.location = (x, y, 0); O.append(w)
    for a in (-.36, .36):
        x, y, t = en(a, .62); b = tornillo_allen(.17, .98, .17, acero(rug=.2), .17); b.location.x, b.location.y = x, y; O.append(b)
    # purgador y racor
    x, y, t = en(.0, .98); e = nodo_padre('purga', [hex_solido('ph', .24, 0, .16, laton()), torno('pc', [(0, .1), (.075, .1), (.075, .40), (.095, .43), (.095, .50), (.055, .56), (0, .56)], laton(), 48, radio=.01)], (x, y-.06, .55)); e.rotation_euler = (-math.pi/2, 0, 0); O.append(e)
    g = nodo_padre('pinza', O); return [g]

def contorno_pastilla(s=1):
    p = [(-1.12, -.62), (1.12, -.62), (1.18, .10), (1.42, .22), (1.42, .60), (1.06, .60), (.72, .46), (-.72, .46), (-1.06, .60), (-1.42, .60), (-1.42, .22), (-1.18, .10)]
    return redondea([(x*s, y*s) for x, y in p], [.12, .12, .1, .12, .12, .1, .2, .2, .1, .12, .12, .1], 6)

def ferodo(color=(.055, .050, .046)):
    m = M('ferodo'); v = m.n('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 26.}); g = m.ruido(38, 5, .7)
    c = m.mezcla(m.rango(g, .56, .70, 0, 1), color, (.36, .22, .12)); c = m.mezcla(m.rango(m.ruido(55, 3), .62, .72, 0, 1), c, (.30, .30, .30))
    return m.fin(Base_Color=c, Roughness=.78, Metallic=m.rango(g, .58, .70, 0, .7), Normal=m.relieve(g, .35, .02))

def pastilla(cara=True, grueso=.34):
    ch = metal(color=(.10, .10, .105), rug=.42, var=.1, grano=.12); O = []
    if cara:
        O.append(placa('chapa', [contorno_pastilla(), circ(.12, 32, -1.24, .41), circ(.12, 32, 1.24, .41)], .15, ch, .02, 0))
        for s in (-1, 1): O.append(placa('forro', [redondea([(s*.05, -.56), (s*1.02, -.56), (s*1.08, .06), (s*.78, .34), (s*.05, .34)][::s], .07, 4)], grueso, ferodo(), .035, .15))
    else:
        O.append(placa('forro', [redondea([(-1.02, -.56), (1.02, -.56), (1.08, .06), (.78, .34), (-.78, .34), (-1.08, .06)], .07, 4)], grueso, ferodo(), .035, 0))
        O.append(placa('chapa', [contorno_pastilla(), circ(.12, 32, -1.24, .41), circ(.12, 32, 1.24, .41)], .15, ch, .02, grueso))
        O.append(placa('calza', [redondea([(-.98, -.46), (.98, -.46), (.98, .22), (.70, .34), (-.70, .34), (-.98, .22)], .08, 4)], .03, acero(rug=.3, var=.16), .008, grueso+.15))
        O.append(texto('MC 187', .20, mate((.03, .03, .03), .5), 0, -.06, grueso+.181, 0, .004, 'Any-600-90'))
    return O

def pastillas(): return [nodo_padre('p1', pastilla(True), (-1.50, 0, 0)), nodo_padre('p2', pastilla(False), (1.50, 0, 0))]

# ───────────────────────── batería

def bateria():
    neg = plastico((.016, .016, .018), .40, .10); O = []; W, H, D = 5.3, 3.62, 2.35
    def f(X, Y, Z):
        d = s_caja(X, Y, Z, (0, -.30, D/2-.04), (W/2-.07, H/2, D/2-.06), .13)
        d = une(d, s_caja(X, Y, Z, (0, 1.22, D/2), (W/2, .36, D/2), .13), .03)
        d = une(d, s_caja(X, Y, Z, (0, 1.72, D/2-.10), (W/2-1.12, .30, D/2-.25), .10), .04)
        for s in (-1, 1):
            for k in range(3): d = quita(d, s_caja(X, Y, Z, (s*(W/2-.30-.17*k), -.62, D), (.030, 1.22, .05), .02), .02)
        return d
    O.append(sdf('caja', f, ((-W/2, W/2), (-2.2, 2.1), (0, D)), .024, neg))
    pl = metal(color=(.70, .69, .66), rug=.30, var=.14)
    for s in (-1, 1):
        x = s*(W/2-.56); O.append(nodo_padre('borne', [malla_caja((x, 1.80, D/2+.05), (.34, .26, .36), pl), ], (0, 0, 0)))
        e = nodo_padre('tornillo', [hex_solido('b', .34, 0, .17, acero(rug=.2)), torno('a', [(0, -.05), (.24, -.05), (.24, .0), (0, .0)], acero(rug=.25), 64)], (x, 1.80, D/2+.43)); O.append(e)
        cap = placa('capuchon', [rect(.94, .50, .10, cy=1.80, cx=x), rect(.62, .60, .06, cy=1.92, cx=x)], D-.35, plastico((.42, .008, .010) if s < 0 else (.02, .02, .022), .38, .06), .04, .15); O.append(cap)
    bl = mate((.80, .79, .77), .42); tin = mate((.022, .022, .024), .45); am = mate((.80, .42, .01), .45)
    O.append(placa('etiqueta', [rect(3.92, 2.42, .10, cy=-.62)], .012, bl, .003, D-.10+.002)); z = D-.10+.016
    O.append(placa('franja', [rect(1.10, 2.42, .10, cx=-1.41, cy=-.62)], .004, am, .001, z-.003)); z += .003
    O += [texto('12', .74, tin, .62, -.12, z, 0, .003, 'Any-900-75'), texto('V', .74, tin, 1.50, -.12, z, 0, .003, 'Any-900-75'), texto('7 Ah', .30, tin, .30, -.95, z, 0, .003, 'Any-600-90'), texto('130 A (EN)', .15, tin, .43, -1.45, z, 0, .003, 'Any-600-90'),
          texto('+', .62, tin, -1.41, -.12, z, 0, .003), texto('GEL', .30, tin, -1.41, -1.30, z, 0, .003, 'Any-800-60')]
    return [nodo_padre('bateria', O, (0, 0, 0))]

def malla_caja(c, b, mat, bisel=.035):
    v = [(c[0]+sx*b[0], c[1]+sy*b[1], c[2]+sz*b[2]) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    o = malla('caja', v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], mat, 30)
    m = o.modifiers.new('b', 'BEVEL'); m.width = bisel; m.segments = 4; m.limit_method = 'ANGLE'; m.harden_normals = True; return o

# ───────────────────────── correa, variador y rodillos

def correa(W=9.6, H=3.3, desgaste=0.):
    c = curva([(W/2, 0), (W/2-.62, H/2-.28), (W/2-1.9, H/2), (0, H/2-.13), (-W/2+1.7, H/2-.02), (-W/2+.5, H/2-.42), (-W/2, 0), (-W/2+.5, -H/2+.42), (-W/2+1.7, -H/2+.02), (0, -H/2+.13), (W/2-1.9, -H/2), (W/2-.62, -H/2+.28)], 2400, True)
    d = np.roll(c, -1, 0)-np.roll(c, 1, 0); n = np.stack([d[:, 1], -d[:, 0]], -1); n /= np.linalg.norm(n, axis=1)[:, None]
    if ((c+n*.1)**2).sum() < (c**2).sum(): n = -n
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; N = int(L[-1]/.345); f = (L/L[-1]*N) % 1
    t = np.clip((np.abs(f-.5)-.18)/.10, 0, 1); t = t*t*(3-2*t)
    g = goma(.012, .55) if not desgaste else goma(.026, .80, (1.05, 1, .92)); O = []; h = np.full(len(c), .20)
    if desgaste:
        rnd = np.random.default_rng(5); d_ = (L/L[-1]*N).astype(int) % N; al = rnd.uniform(.35, .85, N); al[rnd.choice(N, 5, False)] = .06; h = .20*al[d_]
        grieta = np.where(np.abs(f-.03-.05*rnd.uniform(-1, 1, N)[d_]) < .035, 1, 0)*(rnd.uniform(0, 1, N)[d_] < .7)*rnd.uniform(.06, .17, N)[d_]
        inn = c-n*(.30+h*(1-t)-grieta)[:, None]
    else: inn = c-n*(.30+h*(1-t))[:, None]
    ext = c
    O.append(placa('correa', [ext, inn], .92, g, .028, 0, 3))
    O.append(placa('cordon', [c-n*.10, c-n*.145], .012, mate((.30, .26, .20), .8), .002, .916))
    O.append(placa('lona', [c-n*.012, c-n*.05], .008, mate((.075, .072, .07), .9), .002, .917))
    return O

def variador(R=2.05):
    al = metal(color=(.70, .70, .71), rug=.36, var=.08, grano=.22); tor = metal(color=(.68, .68, .685), rug=.28, var=.07, cepillo='radial', fuerza=.09, anis=.9, giro=.25); O = []
    O.append(torno('plato', [(.42, 0), (1.80, .0), (R, .10), (R, .30), (R-.06, .34), (1.42, .22), (1.05, .30), (.92, .42), (.42, .42)], al, 256, radio=.03))
    N = 20
    for k in range(N):
        a = k*TAU/N; p = [(1.08+t*.90, a+.34*t**1.5) for t in np.linspace(0, 1, 12)]
        P = np.array([(r*math.cos(b), r*math.sin(b), 0) for r, b in p]); z1 = np.interp(np.linspace(0, 1, 12), [0, .25, 1], [.42, .80, .72])
        T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; Nn = np.stack([-T[:, 1], T[:, 0], T[:, 2]*0], -1); g = .035
        v = np.concatenate([[q+m*g*1.3+[0, 0, .15], q-m*g*1.3+[0, 0, .15], q-m*g+[0, 0, h], q+m*g+[0, 0, h]] for q, m, h in zip(P, Nn, z1)])
        fa = [tuple(int(x) for x in q)[::-1] for q in rejilla(12, 4, False, True)]+[(0, 1, 2, 3), (47, 46, 45, 44)]
        o = malla('aspa', v, fa, al, 30); b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 3; b.limit_method = 'ANGLE'; O.append(o)
    O.append(torno('cubo', [(.40, .3), (1.00, .3), (.98, .62), (.80, .70), (.40, .70)], tor, 200, radio=.03))
    n = 18; e = [((.33 if (i//2) % 2 else .40)*math.cos((i+(.0))*TAU/(2*n)*1.0), (.33 if (i//2) % 2 else .40)*math.sin(i*TAU/(2*n))) for i in range(2*n)]
    O.append(placa('estriado', [circ(.55, 96), redondea(e, .015, 2)], .84, acero(rug=.26), .025, 0))
    return O

def rodillo(color=(.012, .085, .42)):
    return [torno('nylon', [(.235, 0), (.40, 0), (.40, .62), (.235, .62)], plastico(color, .34, .05), 96, cerrado=True, radio=.045),
            torno('nucleo', [(.13, .015), (.245, .015), (.245, .605), (.13, .605)], laton(), 72, cerrado=True, radio=.018)]

def rodillos(nx=2, ny=3, s=1.0, color=(.012, .085, .42)):
    return [nodo_padre('r', rodillo(color), ((i-(nx-1)/2)*s, (j-(ny-1)/2)*s, 0)) for i in range(nx) for j in range(ny)]

# ───────────────────────── aceite y filtro

def aceite():
    neg = plastico((.012, .012, .014), .30, .05, .25); O = []
    def f(X, Y, Z):
        d = s_caja(X, Y, Z, (0, -1.05, .92), (1.56, 2.35, .90), .42)
        h = s_caja(X, Y, Z, (.0, 1.0, .92), (1.50, .62, .84), .40); d = une(d, h, .3)
        cu = s_caps(X, Y, Z, (.42, 1.35, .92), (.62, 2.35, .92), .95, .52); d = une(d, cu, .45)
        d = une(d, s_cil(X, Y, Z, (.62, 2.62, .92), .50, .42, 1, .04), .06)
        # cintura para agarrarla
        for k in range(4): d = quita(d, s_caps(X, Y, Z, (-1.78, .62-.26*k, .4), (-1.78, .62-.26*k, 1.5), .17), .06)
        return quita(d, s_caja(X, Y, Z, (.0, -1.12, 1.86), (1.26, 1.86, .07), .05), .04)
    O.append(sdf('botella', f, ((-1.75, 1.75), (-3.55, 3.15), (0, 1.95)), .026, neg))
    # tapón con estrías
    a = np.linspace(0, TAU, 720, endpoint=False); r = .70+.030*np.clip(np.cos(a*30)*1.6, -1, 1)
    z = [(0, .0), (.93, .02), (1, .06), (1, .72), (.94, .80), (.80, .83), (0, .83)]
    v = np.concatenate([np.stack([(r if 0 < i < 5 else r*0+.7)*k*np.cos(a), (r if 0 < i < 5 else r*0+.7)*k*np.sin(a), np.full(720, h)], -1) for i, (k, h) in enumerate(z)])
    t = nodo_padre('tapon', [malla('tapon', v, rejilla(len(z), 720, False, True), plastico((.74, .73, .70), .34, .05), 30), torno('anillo', [(.52, -.12), (.68, -.12), (.68, -.03), (.52, -.03)], plastico((.74, .73, .70), .34, .05), 128, cerrado=True, radio=.02)], (.62, 2.92, .92)); t.rotation_euler = (-math.pi/2, 0, 0); O.append(t)
    bl, tin, am = mate((.80, .79, .77), .40), mate((.022, .022, .024), .45), mate((.80, .42, .01), .42); z = 1.795
    O.append(placa('etiqueta', [rect(2.44, 3.62, .10, cy=-1.12)], .012, bl, .003, z)); z += .013
    O.append(placa('campo', [rect(2.44, 1.30, .10, cy=-2.28)], .004, am, .001, z-.002)); z += .003
    O += [texto('4T', 1.0, tin, 0, -.10, z, 0, .003, 'Any-900-75'), texto('10W-40', .40, tin, 0, -1.12, z, 0, .003, 'Any-800-60', ancho=2.0), texto('1 L', .52, tin, 0, -2.28, z, 0, .003, 'Any-800-100')]
    return [nodo_padre('aceite', O)]

def papel():
    m = M('papel'); g = m.ruido(30, 6, .7); return m.fin(Base_Color=m.mezcla(m.rango(g, .3, .7, 0, 1), (.62, .43, .19), (.74, .55, .28)), Roughness=.9, Subsurface_Weight=.15, Subsurface_Scale=.05, Normal=m.relieve(g, .12, .01))

def filtro(L=2.5, R=1.02):
    a = np.linspace(0, TAU, 1760, endpoint=False); tri = np.abs((a*46/TAU) % 1-.5)*2; r = R-.05-.26*tri**.8
    v = np.concatenate([np.stack([r*np.cos(a), r*np.sin(a), np.full(1760, z)], -1) for z in np.linspace(.08, L-.08, 6)])
    st = metal(color=(.66, .655, .64), rug=.26, var=.10, cepillo='radial', fuerza=.06); O = [malla('pliegues', v, rejilla(6, 1760, False, True), papel(), 70)]
    for z, s in ((0, 1), (L, -1)):
        O.append(torno('tapa', [(.42, min(z, z+s*.12)), (R, min(z, z+s*.12)), (R, max(z, z+s*.12)), (.42, max(z, z+s*.12))], st, 192, cerrado=True, radio=.03))
        O.append(torno('goma', [(.40, z-.05), (.56, z-.05), (.56, z+.05), (.40, z+.05)], goma(.02, .5), 96, cerrado=True, radio=.02))
    f = tumba(O, R); f.location.y = -L/2; return [nodo_padre('filtro', [f])]

# ───────────────────────── motor

def piston(R=1.72, H=3.0):
    al = metal(color=(.70, .70, .705), rug=.30, var=.09, grano=.05); O = []; b = 1.30      # b: altura del bulón desde la falda
    def f(X, Y, Z):   # eje del pistón = Y, bulón = Z
        r = np.sqrt(X**2+Z**2); d = np.maximum(r-R, np.abs(Y-H/2)-H/2)
        d = np.maximum(d, (r-R+(Y-H+.07))*.707)
        d = np.maximum(d, -(np.maximum(r-R+.24, np.maximum(Y-H+.55, -Y-.2))))        # hueco
        cara = np.maximum(np.abs(Z)-1.22, 0)*0+(np.abs(Z)-1.16); bajo = Y-(H-1.22)
        d = np.maximum(d, -np.maximum(-(-cara), 0)*0+np.where(bajo < 0, np.minimum(cara, 9), -9))  # rebaje lateral bajo los segmentos
        pared = np.maximum(s_caja(X, Y, np.abs(Z), (0, 1.16, .96), (1.42, .86, .10), .04), r-R+.05); d = une(d, pared, .10)
        bos = np.maximum(np.sqrt(X**2+(Y-b)**2)-.70, np.abs(Z)-1.30); bos = np.maximum(bos, r-R)
        d = une(d, bos, .10); d = np.maximum(d, -(np.sqrt(X**2+(Y-b)**2)-.42)); d = np.maximum(d, -(np.maximum(np.sqrt(X**2+(Y-b)**2)-.48, 1.20-np.abs(Z))))
        d = np.maximum(d, -(_curva_falda(X, Y)))
        for y0, h in ((H-.34, .055), (H-.62, .055), (H-.93, .085)): d = np.maximum(d, -np.maximum(np.abs(Y-y0)-h, -(r-R+.13)))
        return d
    O.append(sdf('piston', f, ((-R, R), (0, H), (-R, R)), .021, al, 40))
    for y0, h, c in ((H-.34, .048, (.50, .49, .48)), (H-.62, .048, (.16, .16, .165)), (H-.93, .078, (.55, .54, .52))):
        o = torno('segmento', [(R-.13, -h), (R+.012, -h), (R+.012, h), (R-.13, h)], metal(color=c, rug=.22, var=.1), 256, cerrado=True, radio=.012); o.rotation_euler = (-math.pi/2, 0, 0); o.location.y = y0; O.append(o)
    o = torno('bulon', [(.24, -1.17), (.41, -1.17), (.41, 1.17), (.24, 1.17)], cromo(), 128, cerrado=True, radio=.03); o.location.y = b; O.append(o)
    c = tubo('circlip', [(.44*math.cos(t), .44*math.sin(t)+b, 1.235) for t in np.linspace(math.radians(110), math.radians(430), 80)], .028, acero(rug=.25)); O.append(c)
    e = nodo_padre('piston', O, (0, -H/2, R)); return [e]

def _curva_falda(X, Y): return .0+np.sqrt(X**2/1.25+(Y+.62)**2*1.0)-1.02    # >0 fuera del arco que se recorta en la falda

def valvula(R=.80, L=4.6, color=(.60, .59, .57)):
    st = metal(color=color, rug=.20, var=.10, cepillo='z', fuerza=.05)
    p = np.vstack([[(0, 0), (R-.03, 0), (R, .03), (R, .11), (R-.10, .20)], curva([(R-.10, .20), (R*.56, .36), (R*.28, .66), (.15, 1.10), (.125, 1.6)], 40)[1:], [(.125, L-.42), (.10, L-.40), (.10, L-.32), (.125, L-.30), (.125, L-.04), (.10, L), (0, L)]])
    return [torno('valvula', p, st, 160, 40)]

def valvulas():
    a = nodo_padre('v1', valvula(.78, 4.5), (0, -2.25, 0)); b = nodo_padre('v2', valvula(.64, 4.4, (.44, .37, .31)), (0, 0, 0))
    a.rotation_euler = (-math.pi/2, 0, 0); b.rotation_euler = (math.pi/2, 0, 0); a.location = (-.52, -2.25, .78); b.location = (.62, 2.2, .64); return [a, b]

def rodamiento(R=1.2):
    st = metal(color=(.68, .68, .685), rug=.24, var=.07, cepillo='radial', fuerza=.05, anis=.88, giro=.25); k = R/1.2; O = []; h = .56*k
    O.append(torno('ext', [(.90*k, 0), (R, 0), (R, h), (.90*k, h), (.90*k, h*.78), (.965*k, h*.5), (.90*k, h*.22)], st, 256, cerrado=True, radio=.02))
    O.append(torno('int', [(.46*k, 0), (.66*k, 0), (.66*k, h*.22), (.60*k, h*.5), (.66*k, h*.78), (.66*k, h), (.46*k, h)], st, 256, cerrado=True, radio=.02))
    n = 10; rc = .782*k
    for i in range(n):
        a = i*TAU/n; b = torno('bola', [(.165*k*math.sin(t), h/2-.165*k*math.cos(t)) for t in np.linspace(0, math.pi, 40)], cromo(), 64, 180); b.location = (rc*math.cos(a), rc*math.sin(a), 0); O.append(b)
    t = np.linspace(0, TAU, 900, endpoint=False); s = np.clip(np.cos(n*t)*1.5+.2, 0, 1)
    O.append(placa('jaula', [np.stack([(rc+.055*k+.055*k*s)*np.cos(t), (rc+.055*k+.055*k*s)*np.sin(t)], -1), np.stack([(rc-.055*k-.055*k*s)*np.cos(t), (rc-.055*k-.055*k*s)*np.sin(t)], -1)]+[circ(.125*k, 28, rc*math.cos(i*TAU/n), rc*math.sin(i*TAU/n)) for i in range(n)], .05, laton(), .012, h*.62))
    return O

def junta():
    p = redondea([(-2.1, -1.55), (-1.1, -1.75), (1.2, -1.75), (2.25, -1.35), (2.25, 1.35), (1.2, 1.75), (-1.1, 1.75), (-2.1, 1.55)], [.4, .3, .3, .45, .45, .3, .3, .4], 10)
    t = [circ(.16, 32, x, y) for x, y in ((-1.62, -1.12), (-1.62, 1.12), (.92, -1.36), (.92, 1.36))]+[circ(.09, 24, 1.86, y) for y in (-1.05, 1.05)]+[rect(.42, 1.5, .18, cx=1.72)]+[circ(.075, 20, -.35+1.44*math.cos(a), 1.44*math.sin(a)) for a in np.radians([62, 118, 180, 242, 298])]
    g = metal(color=(.13, .13, .135), rug=.44, var=.1, grano=.1)
    return [placa('junta', [p, circ(1.24, 200, -.35)]+t, .05, g, .01, .01), placa('aro', [circ(1.30, 200, -.35), circ(1.17, 200, -.35)], .075, metal(color=(.60, .59, .56), rug=.22, var=.1), .02, 0)]

# ───────────────────────── casco

@unico
def grafico_casco():
    """Blanco con una banda de cuadros: el apellido, a su manera."""
    m = M('casco'); x = m.n('ShaderNodeSeparateXYZ', {0: m.pos}); lado = .46
    def alt(v, d=0.): return m.op('FLOORED_MODULO', m.op('FLOOR', m.op('ADD', m.op('DIVIDE', v, lado), 100+d)), 2.)
    ang = m.op('MULTIPLY', m.op('ARCTAN2', x.outputs[1], x.outputs[2]), 3.2)
    dam = m.op('ABSOLUTE', m.op('SUBTRACT', alt(x.outputs[0]), alt(ang)))
    ban = m.op('LESS_THAN', m.op('ABSOLUTE', x.outputs[0]), lado*2); fil = m.op('MULTIPLY', m.op('GREATER_THAN', m.op('ABSOLUTE', x.outputs[0]), lado*2+.10), m.op('LESS_THAN', m.op('ABSOLUTE', x.outputs[0]), lado*2+.19))
    arr = m.op('GREATER_THAN', x.outputs[1], 1.0)
    f = m.op('MULTIPLY', m.op('MAXIMUM', m.op('MULTIPLY', dam, ban), fil), arr); man = m.ruido(1.2, 6)
    return m.fin(Base_Color=m.mezcla(f, (.82, .81, .78), (.012, .012, .014)), Roughness=.30, Coat_Weight=1., Coat_Roughness=m.rango(man, .3, .8, .015, .07))

def casco(entero=False, pintura_=None, visera=None):
    O = []; fondo = -3.35 if entero else -1.2
    def ext(X, Y, Z, k=0.):
        a = s_elip(X, Y, Z, (0, .62, 0), (3.05+k, 3.02+k, 3.05+k)); b = s_elip(X, Y, Z, (0, -1.55, .62), (2.34+k, 1.95+k, 2.62+k))
        return une(a, b, 1.1)
    def boca(X, Y, Z, k=0.): return s_caja(X, Y, Z, (0, .30+.05*0, 2.6), (2.72+k, 1.20+k, 2.45+k), .72+k*.8)
    def cor(X, Y, Z): return -(Y+2.95+.10*Z)
    def carcasa(X, Y, Z):
        E = ext(X, Y, Z); d = np.maximum(E, -(E+.24)); d = corta(d, cor(X, Y, Z), .06); d = quita(d, boca(X, Y, Z), .05)
        # tomas de aire
        d = quita(d, np.maximum(s_caja(X, Y, Z, (0, -1.86, 3.0), (.98, .15, 1.0), .14), -(E+.11)), .04)
        return d
    lim = ((-3.2, 3.2), (-3.4, 3.8), (fondo, 3.4)); O.append(sdf('carcasa', carcasa, lim, .040 if entero else .034, pintura_ or grafico_casco()))
    neg = goma(.010, .55); tela = mate((.012, .012, .013), .95)
    O.append(sdf('interior', lambda X, Y, Z: corta(np.maximum(ext(X, Y, Z)+.22, -(ext(X, Y, Z)+.9)), np.maximum(cor(X, Y, Z)-.06, -boca(X, Y, Z, -.10)), .08), lim, .045, tela))
    O.append(sdf('junta', lambda X, Y, Z: corta(np.abs(boca(X, Y, Z, .015))-.075, np.abs(ext(X, Y, Z)+.045)-.10, .03), lim, .030, neg))
    # visera ahumada
    vi = M('visera'); man = vi.ruido(1.1, 5)
    vis = vi.fin(Base_Color=(.010, .012, .016), Roughness=vi.rango(man, .3, .8, .012, .05), Coat_Weight=1., Coat_Roughness=.01, IOR=1.6); vis = visera or vis
    O.append(sdf('visera', lambda X, Y, Z: corta(np.abs(ext(X, Y, Z)+.055)-.035, boca(X, Y, Z, -.06), .02), lim, .026, vis))
    O.append(sdf('rejilla', lambda X, Y, Z: corta(np.abs(ext(X, Y, Z)+.10)-.035, s_caja(X, Y, Z, (0, -1.86, 3.0), (.95, .13, 1.0), .12), .01), lim, .026, plastico((.012, .012, .013), .5, .1)))
    for k in range(-4, 5): O.append(sdf('lama', lambda X, Y, Z, k=k: corta(np.abs(ext(X, Y, Z)+.05)-.05, s_caja(X, Y, Z, (k*.21, -1.86, 3.0), (.022, .15, 1.0), .01), .01), ((k*.21-.1, k*.21+.1), (-2.1, -1.6), (1.6, 3.4)), .014, plastico((.02, .02, .022), .4, .05)))
    # pestaña, cierres laterales y rejillas
    p = nodo_padre('pest', [sdf('pest', lambda X, Y, Z: corta(np.abs(ext(X, Y, Z)-.03)-.05, s_caja(X, Y, Z, (-1.9, -.66, 3), (.36, .09, 3), .08), .03), lim, .026, vis)]); O.append(p)
    for s in (-1, 1):
        O.append(sdf('toma', lambda X, Y, Z, s=s: corta(np.abs(ext(X, Y, Z)-.05)-.085, s_caja(X, Y, Z, (s*1.42, 2.55, 1), (.36, .13, 3), .10), .05), lim, .026, plastico((.02, .02, .022), .35, .05)))
    if entero: return [nodo_padre('casco', O)]
    f = nodo_padre('casco', O, (0, -.32, .95)); f.scale = (1, 1, .82); return [f]

# ───────────────────────── llave de contacto

def llave():
    O = []; neg = plastico((.014, .014, .016), .42, .14); st = metal(color=(.68, .67, .65), rug=.20, var=.10, cepillo='y', fuerza=.05)
    cab = redondea([(-.80, 0), (.80, 0), (1.02, .95), (.78, 1.86), (-.78, 1.86), (-1.02, .95)], [.22, .22, .5, .42, .42, .5], 8)
    O.append(placa('cabeza', [cab, circ(.23, 48, 0, 1.52)], .34, neg, .09, .02, 5))
    O.append(placa('placa_l', [rect(.92, .92, .10, cy=.66)], .02, mate((.80, .79, .76), .4), .006, .355))
    tin = mate((.022, .022, .024), .4); O += [texto(t, .215, tin, 0, y, .376, 0, .003, 'Any-900-75', ancho=.72) for t, y in (('MOTOS', .92), ('CUAD', .66), ('RADO', .40))]
    # paletón con fresado
    d = [(.27, .05), (.27, -.25)]; y = -.25; random.seed(4)
    for h in (.10, .02, .14, .05, .12, .0, .08): d += [(.27-h*1.5, y-.16), (.27-h*1.5, y-.28)]; y -= .36
    d += [(.16, -3.02), (.0, -3.12), (-.16, -3.02), (-.27, -2.86), (-.27, .05)]
    O.append(placa('paleton', [redondea(d, .03, 3)], .15, st, .022, .10, 3)); O.append(malla_caja((-.09, -1.35, .252), (.045, 1.28, .008), metal(color=(.22, .22, .22), rug=.4), .01))
    O.append(malla_caja((0, -.04, .19), (.40, .13, .13), acero(rug=.25), .04))
    # anilla
    a = np.linspace(0, TAU*1.9, 200); an = tubo('anilla', np.stack([.62*np.cos(a), .62*np.sin(a), .05*a/TAU], -1), .05, cromo(), res=8); an.location = (.10, 2.02, .20); an.rotation_euler = (math.radians(9), math.radians(-6), 0); O.append(an)
    return [nodo_padre('llave', O, (0, .30, 0))]

# ───────────────────────── herramientas y tornillería

def fija(n=13, L=7.4, k=1.):
    """Llave combinada: boca, estrella y número en relieve."""
    st = metal(color=(.70, .70, .71), rug=.19, var=.09, cepillo='y', fuerza=.04, grano=.03); y1, y0 = L/2-.72*k, -L/2+.62*k; h = .17*k
    def f(X, Y, Z):
        d = s_caja(X, Y, Z, (0, 0, h), (.27*k, L/2-.9*k, h*.86), .09*k)
        d = une(d, s_cil(X, Y, Z, (0, y1, h), .72*k, h*1.05, 2, .05*k), .30*k); d = une(d, s_cil(X, Y, Z, (0, y0, h), .60*k, h*1.35, 2, .07*k), .26*k)
        t = math.radians(15); c, s = math.cos(t), math.sin(t); x, y = X*c+(Y-y1)*s, -X*s+(Y-y1)*c
        d = quita(d, np.maximum(np.maximum(np.abs(x)-.335*k, -(y+.20*k)), -9), .02)
        a = np.arctan2(Y-y0, X); r = np.sqrt(X**2+(Y-y0)**2); d = quita(d, r-(.375+.028*np.abs(np.cos(a*6))*1.6-.03)*k, .02)
        return quita(d, s_caja(X, Y, Z, (0, 0, h*2), (.135*k, L/2-1.75*k, .055), .03), .02)
    O = [sdf('fija', f, ((-.8*k, .8*k), (-L/2-.1, L/2+.1), (0, h*2.4)), .019, st)]
    t = texto(str(n), .17*k, st, 0, 0, h*1.72+.01, math.pi/2, .022, 'Any-600-90'); O.append(t); return [nodo_padre('fija', O)]

def fijas(): return [nodo_padre('f', fija(n, L, k), (x, 0, 0)) for n, L, k, x in ((17, 8.6, 1., -1.42), (13, 7.6, .88, -.05), (10, 6.6, .76, 1.12))]

def vaso(r=.52, h=.95):
    st = metal(color=(.74, .74, .75), rug=.12, var=.07); a = np.linspace(0, TAU, 480, endpoint=False); ri = r*.72+r*.06*np.abs(np.cos(a*6))*1.0-.03*r
    O = [torno('vaso', [(r*.80, 0), (r*.94, 0), (r, .04), (r, h*.30), (r*.955, h*.34), (r*.955, h*.44), (r, h*.48), (r, h-.05), (r*.95, h), (r*.80, h)], st, 160)]
    O.append(placa('corona_v', [circ(r*.86, 160), np.stack([ri*np.cos(a), ri*np.sin(a)], -1)], h*.94, st, .03, h*.055, 3))
    O.append(torno('fondo', [(0, .06), (r*.8, .06), (r*.8, .10), (0, .10)], metal(color=(.10, .10, .10), rug=.5), 64)); return O

def vasos(): return [nodo_padre('v', vaso(r), (0, y, 0)) for r, y in ((.56, 1.32), (.48, .10), (.40, -.94))]

def tornillo(ec=.72, d=.40, L=1.7, cab=.34):
    st = metal(color=(.68, .665, .62), rug=.22, var=.10); r = d/2
    return [hex_solido('cab', ec, -cab, 0, st), torno('arand', [(0, -.01), (ec*.47, -.01), (ec*.47, .035), (0, .035)], st, 96), torno('cana', [(0, 0), (r, 0), (r, L*.38), (0, L*.38)], st, 72), rosca('rosca', r, r*.84, d*.16, L*.36, L, st)]

def tuerca(ec=.72, h=.32, d=.40):
    st = metal(color=(.68, .665, .62), rug=.24, var=.10); o = hex_solido('tuerca', ec, 0, h, st, agujero=d/2); a = np.linspace(0, TAU, 72, endpoint=False)
    t = [torno('hilo', [(d/2-.03, k*h/6+h/12-.012), (d/2+.01, k*h/6), (d/2+.01, (k+1)*h/6), (d/2-.03, k*h/6+h/12+.012)], st, 72) for k in range(6)]; return [o]+t

def arandela(r=.42, ri=.22): return [torno('arandela', [(ri, 0), (r, 0), (r, .055), (ri, .055)], metal(color=(.70, .69, .66), rug=.24, var=.12, cepillo='radial'), 96, cerrado=True, radio=.012)]

def tornilleria():
    """Tres tornillos, tres tuercas y tres arandelas, en fila y a escuadra."""
    O = []
    for i, (x, k) in enumerate(((-.98, 1.0), (0, .90), (.90, .78))):
        f = tumba(tornillo(.74*k, .42*k, 1.95), .37*k); f.location = (x, .10, .37*k); O.append(f)
        O.append(nodo_padre('tu', tuerca(.74*k, .32*k, .42*k), (x, -.92, 0))); O.append(nodo_padre('ar', arandela(.42*k, .23*k), (x, -1.86, 0)))
    return O

# ───────────────────────── mandos: maneta, puño y espejo

def maneta():
    al = metal(color=(.74, .745, .755), rug=.17, var=.08, fuerza=.03); c = curva([(-3.35, .12), (-2.6, .34), (-1.5, .36), (0, .06), (1.5, -.24), (2.7, -.28), (3.35, -.14)], 26)
    def f(X, Y, Z):
        d = None
        for i in range(len(c)-1):
            u = i/(len(c)-1); r = .34-.12*u; q = s_caps(X, Y, (Z-.36)*1.25, (*c[i], 0), (*c[i+1], 0), r, r-.12/(len(c)-1)); d = q if d is None else np.minimum(d, q)
        d = une(d, s_elip(X, Y, Z, (3.42, -.10, .36), (.30, .30, .30)), .12); d = une(d, s_cil(X, Y, Z, (-3.10, .20, .36), .50, .27, 2, .05), .22); d = une(d, s_caja(X, Y, Z, (-3.35, -.38, .36), (.26, .34, .21), .10), .15)
        return quita(d, s_cil(X, Y, Z, (-3.10, .20, .36), .19, 2), .02)
    O = [sdf('maneta', f, ((-3.8, 3.9), (-.95, 1.0), (0, .8)), .024, al)]
    b = torno('casq', [(.10, .05), (.19, .05), (.19, .67), (.10, .67)], laton(), 72, cerrado=True, radio=.015); b.location = (-3.10, .20, 0); O.append(b); return [nodo_padre('maneta', O)]

def puno(L=4.5, r=.64):
    g = goma(.010, .58); n, m = 900, 420; z = np.linspace(0, L-.55, n); a = np.linspace(0, TAU, m, endpoint=False); Z, A = np.meshgrid(z, a, indexing='ij')
    u, v = Z/.21+A*22/TAU, Z/.21-A*22/TAU; ro = np.clip((np.minimum(np.abs((u % 1)-.5), np.abs((v % 1)-.5))*-1+.36)*7, 0, 1); zona = np.clip((np.minimum(Z-.50, L-.98-Z))/.05, 0, 1)
    R = r-.055+.055*ro*zona+.055*(1-zona)+.10*np.exp(-((Z-.10)/.10)**2)+.02*np.exp(-((Z-L+.62)/.05)**2)
    v = np.stack([R*np.cos(A), R*np.sin(A), Z], -1).reshape(-1, 3); al = metal(color=(.72, .725, .735), rug=.16, var=.08)
    O = [malla('puno', v, rejilla(n, m, False, True), g, 50), torno('brida', [(0, -.16), (.86, -.16), (.92, -.10), (.92, .0), (.86, .06), (0, .06)], g, 128, radio=.03),
         torno('contrapeso', [(0, L-.60), (.50, L-.60), (.50, L-.50), (.62, L-.46), (.64, L-.10), (.56, L-.02), (.22, L), (.20, L-.10), (0, L-.10)], al, 128, radio=.03)]
    f = tumba(O, .92); f.location.y = -L/2+.08; return [nodo_padre('puno', [f])]

def espejo():
    neg = plastico((.013, .013, .015), .36, .10); O = []; p = redondea([(-1.55, -1.05), (1.30, -1.38), (1.75, .60), (1.15, 1.42), (-1.15, 1.45), (-1.78, .60)], [.70, .66, .66, .56, .70, .66], 12)
    O.append(placa('carcasa', [p], .62, neg, .24, 0, 8)); g = p*np.array([.905, .875])
    es = M('espejo'); cr = placa('cristal', [g], .03, es.fin(Base_Color=(.90, .92, .94), Metallic=1., Roughness=.012), .012, .0, 3); cr.location.z = .625; cr.rotation_euler = (math.radians(-1.6), math.radians(2.2), 0); O.append(cr); O.append(placa('marco', [p*np.array([.93, .905]), g*.995], .10, goma(.01, .5), .012, .595))
    v = curva([(.35, -1.05, .28), (.30, -1.75, .30), (.10, -2.6, .28), (-.35, -3.25, .26)], 60); O.append(tubo('vastago', v, .17, neg, radios=np.linspace(1.25, .95, 60)))
    d = (v[-1]-v[-2]); d /= np.linalg.norm(d); e = nodo_padre('fin', [hex_solido('h', .50, 0, .24, neg), rosca('r', .17, .14, .06, .24, .95, acero(rug=.25))], tuple(v[-1])); e.rotation_euler = Vector(d).to_track_quat('Z', 'X').to_euler(); O.append(e)
    return [nodo_padre('espejo', O, (0, .85, 0))]

# ───────────────────────── bombilla y fusibles

def bombilla():
    vd = vidrio(); st = metal(color=(.70, .69, .66), rug=.20, var=.10); O = []
    p = np.vstack([[(.02, 0), (.44, 0)], [(.46, .3), (.46, 1.55)], curva([(.46, 1.55), (.43, 1.82), (.28, 2.02), (.12, 2.10), (.0, 2.14)], 24)[1:]]); q = p.copy(); q[:, 0] = np.maximum(p[:, 0]-.035, 0); q[-1, 1] -= .035
    O.append(torno('ampolla', np.vstack([p, q[::-1]]), vd, 128, 60)); O.append(torno('punta', [(max(r-.012, 0)+.0, z-.004) for r, z in p if z > 1.70]+[(0, 2.06)], pintura((.012, .012, .016), .3), 96, 60))
    fil = metal(color=(.55, .50, .45), rug=.3); a = np.linspace(0, TAU*11, 300)
    for x, y0 in ((-.13, .75), (.13, 1.20)):
        O.append(tubo('filam', np.stack([x+.045*np.cos(a), .045*np.sin(a), y0+.34*a/a[-1]], -1), .012, fil, res=4)); O += [tubo('hilo', [(x*1.3, 0, 0), (x*1.3, 0, y0-.05), (x, 0, y0)], .016, st, res=4), tubo('hilo', [(x*.4, 0, 0), (x*.4, .05, y0+.38), (x, 0, y0+.34)], .016, st, res=4)]
    O.append(placa('pantalla', [redondea([(-.02, 0), (.30, 0), (.26, .36), (.02, .36)], .05, 3)], .03, st, .008)); O[-1].rotation_euler = (math.pi/2, 0, 0); O[-1].location = (0, .10, 1.10)
    O.append(torno('casquillo', [(0, -.85), (.50, -.85), (.50, -.12), (.47, .05), (.47, .18), (.42, .18), (.42, -.02), (0, -.02)], st, 128, radio=.02))
    t = [circ(.66, 200)]; O.append(placa('brida', t, .09, st, .02, -.24)); O += [malla_caja((.74*math.cos(k), .74*math.sin(k), -.195), (.13, .13, .045), st, .02) for k in np.radians([90, 210, 330])]
    O.append(torno('base', [(0, -1.42), (.46, -1.42), (.50, -1.36), (.50, -.85), (0, -.85)], plastico((.03, .03, .032), .4, .08), 128, radio=.02))
    lt = laton(); O += [malla_caja((-.26, 0, -1.75), (.035, .15, .36), lt, .015), malla_caja((.26, 0, -1.75), (.035, .15, .36), lt, .015), malla_caja((0, .24, -1.75), (.15, .035, .36), lt, .015)]
    f = tumba(O, .66, 0, math.radians(0)); f.location.y = 0; return [nodo_padre('bombilla', [f])]

def fusible(color, n):
    m = M('fus'); pl = m.fin(Base_Color=color, Roughness=.16, Transmission_Weight=.55, IOR=1.45, Coat_Weight=.5); zn = metal(color=(.72, .72, .70), rug=.22, var=.1)
    p = redondea([(-.52, 0), (.52, 0), (.52, .34), (.60, .34), (.60, .70), (-.60, .70), (-.60, .34), (-.52, .34)], .04, 4)
    return [placa('cuerpo', [p], .26, pl, .03, 0), malla_caja((-.33, -.32, .13), (.15, .36, .028), zn, .012), malla_caja((.33, -.32, .13), (.15, .36, .028), zn, .012), texto(str(n), .22, mate((.85, .85, .83), .4), 0, .36, .262, 0, .004, 'Any-600-90')]

def fusibles(): return [nodo_padre('f', fusible(c, n), (0, y, 0)) for c, n, y in (((.72, .42, .01), 20, 1.30), ((.02, .16, .62), 15, 0), ((.03, .36, .10), 30, -1.30))]
