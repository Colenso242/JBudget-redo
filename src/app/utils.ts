export const MONTH_NAMES = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];

export function toIso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayIso(): string {
  return toIso(new Date());
}

/** Aggiunge n mesi mantenendo il giorno quando possibile (altrimenti ultimo del mese). */
export function addMonths(d: Date, n: number): Date {
  const result = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(d.getDate(), lastDay));
  return result;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Verifica se una data ISO ricade nel periodo (mese specifico o intero anno). */
export function inPeriod(isoDate: string, year: number, month: number | null): boolean {
  const y = Number(isoDate.slice(0, 4));
  const m = Number(isoDate.slice(5, 7));
  return y === year && (month === null || m === month);
}

export function periodLabel(year: number, month: number | null): string {
  return month === null ? `Anno ${year}` : `${MONTH_NAMES[month - 1]} ${year}`;
}
