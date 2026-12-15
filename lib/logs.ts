import { and, asc, count, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "./db.ts";
import { dailyLogs, logMeds, logTriggers, periods } from "./schema.ts";

// Veškerý přístup k deníku. Každá funkce dostává userId a filtruje podle něj –
// cizí záznamy se chovají, jako by neexistovaly („každá vidí jen svá data“).

export type LogInput = {
  date: string;
  pain: number;
  painLocations: string[];
  symptoms: string[];
  periodStarted: boolean;
  sleepHours: number | null;
  note: string | null;
  triggers: { type: "food" | "activity"; tag: string }[];
  meds: { name: string; helped: boolean | null }[];
};

export type FullLog = typeof dailyLogs.$inferSelect & {
  triggers: { type: "food" | "activity"; tag: string }[];
  meds: { name: string; helped: boolean | null }[];
};

/** Záznamy za období (včetně spouštěčů a léků), seřazené podle data. */
export async function listLogs(userId: string, from: string, to: string): Promise<FullLog[]> {
  const logs = await db()
    .select()
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, userId), gte(dailyLogs.date, from), lte(dailyLogs.date, to)))
    .orderBy(asc(dailyLogs.date));
  return withDetails(logs);
}

export async function getLog(userId: string, date: string): Promise<FullLog | null> {
  const logs = await db()
    .select()
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, userId), eq(dailyLogs.date, date)));
  return (await withDetails(logs))[0] ?? null;
}

/** Má uživatelka záznam pro daný den? (denní připomínka) */
export async function hasLog(userId: string, date: string) {
  const rows = await db()
    .select({ id: dailyLogs.id })
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, userId), eq(dailyLogs.date, date)))
    .limit(1);
  return rows.length > 0;
}

async function withDetails(logs: (typeof dailyLogs.$inferSelect)[]): Promise<FullLog[]> {
  const ids = logs.map((l) => l.id);
  if (!ids.length) return [];
  const [triggers, meds] = await Promise.all([
    db().select().from(logTriggers).where(inArray(logTriggers.logId, ids)),
    db().select().from(logMeds).where(inArray(logMeds.logId, ids)),
  ]);
  return logs.map((l) => ({
    ...l,
    triggers: triggers.filter((t) => t.logId === l.id).map(({ type, tag }) => ({ type, tag })),
    meds: meds.filter((m) => m.logId === l.id).map(({ name, helped }) => ({ name, helped })),
  }));
}

/** Kolik dní má uživatelka zapsáno (pro otázku po týdnu zapisování). */
export async function countLogs(userId: string) {
  const [row] = await db().select({ n: count() }).from(dailyLogs).where(eq(dailyLogs.userId, userId));
  return row.n;
}

export async function listPeriodStarts(userId: string) {
  const rows = await db()
    .select({ startDate: periods.startDate })
    .from(periods)
    .where(eq(periods.userId, userId))
    .orderBy(asc(periods.startDate));
  return rows.map((r) => r.startDate);
}

/** Uloží (nebo přepíše) záznam dne a přepočítá dny cyklu. */
export async function saveLog(userId: string, input: LogInput) {
  await db().transaction(async (tx) => {
    const values = {
      userId,
      date: input.date,
      pain: input.pain,
      painLocations: input.painLocations,
      symptoms: input.symptoms,
      periodStarted: input.periodStarted,
      sleepHours: input.sleepHours,
      note: input.note,
      updatedAt: new Date(),
    };
    const [log] = await tx
      .insert(dailyLogs)
      .values(values)
      .onConflictDoUpdate({ target: [dailyLogs.userId, dailyLogs.date], set: values })
      .returning({ id: dailyLogs.id });

    await tx.delete(logTriggers).where(eq(logTriggers.logId, log.id));
    await tx.delete(logMeds).where(eq(logMeds.logId, log.id));
    if (input.triggers.length) await tx.insert(logTriggers).values(input.triggers.map((t) => ({ ...t, logId: log.id })));
    if (input.meds.length) await tx.insert(logMeds).values(input.meds.map((m) => ({ ...m, logId: log.id })));

    if (input.periodStarted) {
      await tx.insert(periods).values({ userId, startDate: input.date }).onConflictDoNothing();
    } else {
      await tx.delete(periods).where(and(eq(periods.userId, userId), eq(periods.startDate, input.date)));
    }
    await tx.execute(recomputeCycleDays(userId));
  });
}

/** Den cyklu ve všech záznamech podle začátků menstruace (změna menstruace mění i další dny). */
function recomputeCycleDays(userId: string) {
  return sql`
    UPDATE daily_logs l SET cycle_day = (
      SELECT l.date - max(p.start_date) + 1 FROM periods p
      WHERE p.user_id = l.user_id AND p.start_date <= l.date
    )
    WHERE l.user_id = ${userId}`;
}

/** Všechna data uživatelky (export JSON/CSV). */
export async function exportAll(userId: string) {
  const logs = await listLogs(userId, "0001-01-01", "9999-12-31");
  return { logs, periods: await listPeriodStarts(userId) };
}

/** Smaže všechna data deníku uživatelky (spouštěče a léky kaskádou). */
export async function deleteAllData(userId: string) {
  await db().delete(dailyLogs).where(eq(dailyLogs.userId, userId));
  await db().delete(periods).where(eq(periods.userId, userId));
}
