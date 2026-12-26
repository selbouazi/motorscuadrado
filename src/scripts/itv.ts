// Cuentas de la ITV, con fechas "AAAA-MM-DD" en UTC para que no bailen un día.
const f = (d: Date) => d.toISOString().slice(0, 10);
export function masAnos(iso: string, n: number) {
  const [a, m, d] = iso.split('-').map(Number), x = new Date(Date.UTC(a + n, m - 1, d));
  return f(x.getUTCMonth() === m - 1 ? x : new Date(Date.UTC(a + n, m, 0))); // 29 de febrero → 28
}
/** Primera a los `primera` años de matricularla; después, cada dos desde la última. */
export const proximaItv = (mat: string, ultima: string, primera: number) => (ultima ? masAnos(ultima, 2) : masAnos(mat, primera));
export function faltan(hoy: string, dia: string) {
  const dias = Math.round((Date.parse(dia) - Date.parse(hoy)) / 864e5), [a, m, d] = hoy.split('-').map(Number), [A, M, D] = dia.split('-').map(Number);
  return { dias, meses: Math.max(0, (A - a) * 12 + M - m - (D < d ? 1 : 0)) };
}
export function ics(dia: string, titulo: string, desc: string) {
  const c = (s: string) => s.replaceAll('-', ''), sig = f(new Date(Date.parse(dia) + 864e5)), t = (s: string) => s.replace(/([,;\\])/g, '\\$1');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Motos Cuadrado//ITV//ES', 'BEGIN:VEVENT', `UID:itv-${c(dia)}-${Date.now()}@motos-cuadrado`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${c(dia)}`, `DTEND;VALUE=DATE:${c(sig)}`, `SUMMARY:${t(titulo)}`, `DESCRIPTION:${t(desc)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t(titulo)}`, 'TRIGGER:-P30D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
