// Data jako řetězce YYYY-MM-DD (tak je vrací i Postgres `date`), počítáno v UTC bez časových pásem.

export function todayPrague() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Počet dní mezi dvěma daty (b − a). */
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export function isDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function formatDate(date: string) {
  const [y, m, d] = date.split("-");
  return `${Number(d)}. ${Number(m)}. ${y}`;
}

const WEEKDAYS = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];
export function weekday(date: string) {
  return WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

const MONTHS = [
  "leden", "únor", "březen", "duben", "květen", "červen",
  "červenec", "srpen", "září", "říjen", "listopad", "prosinec",
];
export function monthName(month: string) {
  const [y, m] = month.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Posun měsíce ve tvaru YYYY-MM. */
export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Týdny měsíce (po–ne) pro kalendář; dny mimo měsíc jsou null. */
export function monthGrid(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; // pondělí = 0
  const days = daysBetween(first, `${addMonths(month, 1)}-01`);
  const cells: (string | null)[] = Array(offset).fill(null);
  for (let i = 0; i < days; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Den cyklu = dny od posledního začátku menstruace (včetně), nebo null. */
export function cycleDay(date: string, periodStarts: string[]) {
  const last = periodStarts.filter((s) => s <= date).sort().at(-1);
  return last ? daysBetween(last, date) + 1 : null;
}
