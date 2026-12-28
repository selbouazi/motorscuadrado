// Inventado: ni los clientes ni los importes son reales. Los teléfonos 600 000 0xx no se usan para llamar a nadie.
const h = (dias, hora = 10) => { const d = new Date(Date.now() - dias * 864e5); d.setHours(hora, 20, 0, 0); return new Date(Math.min(d, Date.now() - 6e4)).toISOString(); };
export const fichas = () => [
  { estado: 'nueva', moto: 'KYMCO Agility 125', nombre: 'Marta (ejemplo)', averias: ['Frenos: Chirrían al frenar', 'Neumáticos: Pierde aire'], franjas: ['lunes por la mañana', 'martes por la tarde'], origen: 'web', d: 0 },
  { estado: 'nueva', moto: 'Piaggio Liberty', nombre: 'Joan (ejemplo)', averias: ['Batería: No arranca'], notas: 'Lleva parada desde septiembre.', franjas: ['jueves por la tarde'], origen: 'web', idioma: 'ca', d: 1 },
  { estado: 'citada', moto: 'Honda SH 125', nombre: 'Laura (ejemplo)', averias: ['Revisión: Toca por kilómetros'], origen: 'web', d: 1 },
  { estado: 'taller', moto: 'Yamaha XMAX 300', nombre: 'Óscar (ejemplo)', matricula: '0000 XXX', notas: 'Da tirones al salir.', presupuesto: { importe: 148.5, detalle: 'Correa y rodillos, con montaje', estado: 'pendiente' }, origen: 'mostrador', d: 2 },
  { estado: 'taller', moto: 'Suzuki Burgman 400', nombre: 'Rosa (ejemplo)', matricula: '0001 XXX', averias: ['Encendido: Se cala'], presupuesto: { importe: 62, detalle: 'Bujía y puesta a punto', estado: 'aceptado', aceptadoPor: 62 }, origen: 'mostrador', d: 1 },
  { estado: 'pieza', moto: 'Kawasaki Z500', nombre: 'Iván (ejemplo)', matricula: '0002 XXX', averias: ['Golpes: El manillar está torcido'], presupuesto: { importe: 310, detalle: 'Manillar, maneta y retrovisor', estado: 'hablar' }, origen: 'mostrador', d: 4 },
  { estado: 'lista', moto: 'KYMCO Super Dink 350', nombre: 'Nuria (ejemplo)', matricula: '0003 XXX', averias: ['Cadena y corona: Toca cambiar el kit'], origen: 'web', idioma: 'ca', d: 0 },
  { estado: 'entregada', moto: 'Derbi Senda', nombre: 'Pau (ejemplo)', averias: ['Luces: No va el faro'], origen: 'mostrador', d: 3 },
].map(({ d, ...f }, i) => ({ _id: `entrada.ejemplo-${i}`, _type: 'entrada', idioma: 'es', telefono: `600 000 0${10 + i}`, codigo: `EJEM${'ABCDEFGH'[i]}${2 + i}`, creada: h(d + 1), movida: h(d), ...f }));
/** Las mismas tres que enseña la web mientras el taller no tiene ninguna (src/lib/ocasion.ts). */
export const motos = () => [
  { _id: 'ejemplo-scooter-125', nombre: 'Scooter 125 (ejemplo)', precio: 1950, ano: 2021, km: 12400, estado: 'disponible' },
  { _id: 'ejemplo-naked-500', nombre: 'Naked 500 (ejemplo)', precio: 4600, ano: 2020, km: 18900, estado: 'reservada' },
  { _id: 'ejemplo-ciclomotor-50', nombre: 'Ciclomotor 50 (ejemplo)', precio: 980, ano: 2019, km: 7300, estado: 'disponible' },
].map((m) => ({ _type: 'ocasion', ...m }));
