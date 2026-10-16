/**
 * Días hábiles en Colombia: lunes a viernes sin festivos. Festivos según la Ley 51 de 1983
 * ("Ley Emiliani": varios se trasladan al lunes siguiente) y los que dependen de la Pascua.
 * Fechas como "AAAA-MM-DD" en hora de Colombia (sin horario de verano: UTC-5 fijo).
 */

const DAY = 86_400_000;

function utc(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m - 1, d));
}

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Domingo de Pascua (algoritmo anónimo gregoriano). */
function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(year, month, day);
}

/** Traslada al lunes siguiente si no cae en lunes (Ley Emiliani). */
function nextMonday(date: Date): Date {
  const dow = date.getUTCDay();
  return dow === 1 ? date : new Date(date.getTime() + ((8 - dow) % 7) * DAY);
}

const cache = new Map<number, Set<string>>();

export function colombianHolidays(year: number): Set<string> {
  const cached = cache.get(year);
  if (cached) return cached;
  const e = easter(year);
  const plus = (days: number) => new Date(e.getTime() + days * DAY);
  const days = [
    // Fijos
    utc(year, 1, 1), // Año Nuevo
    utc(year, 5, 1), // Día del Trabajo
    utc(year, 7, 20), // Independencia
    utc(year, 8, 7), // Batalla de Boyacá
    utc(year, 12, 8), // Inmaculada Concepción
    utc(year, 12, 25), // Navidad
    // Ley Emiliani (al lunes siguiente)
    nextMonday(utc(year, 1, 6)), // Reyes
    nextMonday(utc(year, 3, 19)), // San José
    nextMonday(utc(year, 6, 29)), // San Pedro y San Pablo
    nextMonday(utc(year, 8, 15)), // Asunción
    nextMonday(utc(year, 10, 12)), // Día de la Raza
    nextMonday(utc(year, 11, 1)), // Todos los Santos
    nextMonday(utc(year, 11, 11)), // Independencia de Cartagena
    // Según la Pascua
    plus(-3), // Jueves Santo
    plus(-2), // Viernes Santo
    plus(43), // Ascensión (lunes)
    plus(64), // Corpus Christi (lunes)
    plus(71), // Sagrado Corazón (lunes)
  ];
  const set = new Set(days.map(iso));
  cache.set(year, set);
  return set;
}

/** Fecha (AAAA-MM-DD) en Colombia de un instante. */
export function bogotaDate(instant: Date): string {
  return iso(new Date(instant.getTime() - 5 * 3_600_000));
}

export function isBusinessDay(dateIso: string): boolean {
  const d = new Date(`${dateIso}T00:00:00Z`);
  const dow = d.getUTCDay();
  return dow !== 0 && dow !== 6 && !colombianHolidays(d.getUTCFullYear()).has(dateIso);
}

/**
 * Instante en que vencen N días hábiles después de `from` (el día de la entrega no cuenta):
 * el final (23:59:59 de Colombia) del N-ésimo día hábil siguiente.
 */
export function addBusinessDays(from: Date, days: number): Date {
  let cursor = new Date(`${bogotaDate(from)}T00:00:00Z`);
  let counted = 0;
  while (counted < days) {
    cursor = new Date(cursor.getTime() + DAY);
    if (isBusinessDay(iso(cursor))) counted++;
  }
  // Fin de ese día en Colombia = 04:59:59 UTC del día siguiente.
  return new Date(cursor.getTime() + DAY + 5 * 3_600_000 - 1000);
}
