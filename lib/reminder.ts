// Denní připomínka zápisu (issue #1). Nastavení se drží v prohlížeči (localStorage), protože oznámení
// jsou vždy vázaná na konkrétní zařízení a prohlížeč. Připomínka má dvě podoby:
// 1) pruh v appce „Dnešní záznam ještě chybí“ s odkazem a „Dnes bez potíží“ (components/daily-reminder.tsx),
// 2) oznámení prohlížeče ve zvolený čas, pokud ho uživatelka povolí a appka je otevřená (i na pozadí).
// Skutečný web push i se zavřenou appkou by potřeboval VAPID klíče a plánovač na serveru (viz PR).
// Čisté funkce bez závislostí, testy v tests/reminder.test.ts.

export type Reminder = { enabled: boolean; time: string };

export const REMINDER_KEY = "endo-pripominka";
export const REMINDER_NOTIFIED_KEY = "endo-pripominka-oznameno";
export const REMINDER_EVENT = "endo-pripominka";
export const DEFAULT_REMINDER: Reminder = { enabled: false, time: "20:00" };

export function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/** Nastavení z localStorage (neplatné nebo chybějící = výchozí, vypnuto). */
export function parseReminder(raw: string | null): Reminder {
  try {
    const value = JSON.parse(raw ?? "null");
    if (value && typeof value.enabled === "boolean" && isTime(value.time)) return { enabled: value.enabled, time: value.time };
  } catch {}
  return DEFAULT_REMINDER;
}

/** Pražský čas jako „HH:MM“. */
export function pragueTime(now = new Date()) {
  return now.toLocaleTimeString("sv-SE", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" });
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Kolik milisekund zbývá do `time` (pražského času) dnes; 0, když už nastal. */
export function msUntil(time: string, now = new Date()) {
  const diff = minutes(time) - minutes(pragueTime(now));
  return diff <= 0 ? 0 : diff * 60_000 - now.getSeconds() * 1000;
}

/** Má se dnes připomenout? Jen se zapnutou připomínkou, když dnešní záznam chybí a čas už nastal. */
export function isReminderDue(reminder: Reminder, loggedToday: boolean, now = new Date()) {
  return reminder.enabled && !loggedToday && msUntil(reminder.time, now) === 0;
}
