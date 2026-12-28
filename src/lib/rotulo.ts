// El rótulo del taller, calcado de una foto de su fachada: «Motos» en rojo y «CUADRADO» en rojo con el borde negro.
// Lo usan la web (Logo.astro), los iconos (scripts/iconos.mjs), la hoja (scripts/hoja.mjs) y el gestor.
const e = (x: number, y: number, a: number, b: number) => `M${x - a},${y}a${a},${b} 0 1 0 ${2 * a},0a${a},${b} 0 1 0 ${-2 * a},0z`;
const A = (x: number) => `M${x + 67},68h73l42,254h-68l-3,-33h-36l-5,33h-70z`, D = (x: number) => `M${x + 9},68h65C${x + 128},68 ${x + 161},122 ${x + 160},190C${x + 158},268 ${x + 122},322 ${x + 62},322h-62z`, d = (x: number) => `M${x + 73},152C${x + 90},152 ${x + 97},171 ${x + 96},190C${x + 95},216 ${x + 83},231 ${x + 69},233z`, a = (x: number) => `M${x + 101},172l9,53h-16z`;
const cuerpo = ['M1527,74C1512,62 1494,59 1480,59C1424,62 1391,128 1391,195C1391,262 1424,326 1476,326C1492,326 1505,321 1514,312L1523,204C1512,222 1500,234 1484,234C1465,234 1457,214 1457,194C1457,172 1467,156 1484,156C1500,156 1514,172 1525,188z',
  'M1539,68h68L1600,215C1600,232 1604,239 1610,239C1618,239 1622,229 1622,215L1629,68h65L1688,232C1685,290 1650,326 1605,326C1560,326 1533,290 1534,232z', A(1674), D(1861) + d(1861), 'M2030,68h75C2150,68 2172,103 2172,144C2172,180 2160,208 2142,222L2177,322h-73L2092,262L2089,322h-67zM2095,145C2105,143 2109,152 2108,160C2107,172 2100,180 2092,180z', A(2172), D(2358) + d(2358), e(2612, 192, 88, 133) + e(2614, 190, 21, 38)];
const huecos = [a(1674), a(2172)];
const motos = ['M828,73h44L885,186L903,73h42L953,316h-38L912,196L892,316h-26L851,196L842,316h-37z', e(1012, 232, 44, 91) + e(1012, 230, 10, 26), 'M1087,90h37v57h7l-3,55h-9L1115,316h-38L1082,202h-10l3,-55h12z', e(1184, 232, 45, 91) + e(1184, 230, 11, 26), 'M1311,152L1304,203C1296,196 1281,190 1279,200C1277,213 1313,212 1311,258C1309,300 1285,324 1262,324C1250,324 1240,318 1233,312L1242,262C1250,268 1268,276 1271,264C1273,250 1243,250 1243,206C1243,165 1268,140 1290,140C1300,140 1308,146 1311,152z'];
const ROJO = '#cf1f2a', NEGRO = '#1c1b1e';
const pinta = (l: string[], color: string, x = '') => l.map((p) => `<path d="${p}" fill="${color}" fill-rule="evenodd"${x}/>`).join('');
const nombre = pinta(motos, ROJO), apellido = pinta(cuerpo, ROJO, ` stroke="${NEGRO}" stroke-width="11" stroke-linejoin="round"`) + pinta(huecos, NEGRO);
/** Solo la «C», para el icono de la pestaña. */
export const letraC = pinta([cuerpo[0]], ROJO, ` stroke="${NEGRO}" stroke-width="13" stroke-linejoin="round"`);
/** En una línea, como en la fachada, o apilado para sitios estrechos. `dentro` se dibuja en un lienzo de `w` por `h`. */
export const rotulo = (apilado = false) => apilado
  ? { w: 1610, h: 480, dentro: `<g transform="translate(-590 -34) scale(.744 .62)">${nombre}</g><g transform="translate(-1660 146) scale(1.2 1)">${apellido}</g>` }
  : { w: 2310, h: 290, dentro: `<g transform="translate(-956 -46) scale(1.2 1)">${nombre}${apellido}</g>` };
