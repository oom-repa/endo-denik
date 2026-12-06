import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

// Ukázková data pro každou uživatelku: kdo ještě nemá žádný záznam, dostane po přihlášení
// fiktivní 4 týdny deníku (bolest podle cyklu, mléčné výrobky jako spouštěč, léky), ať jsou vidět
// kalendář, Vzorce i export. Dnešek zůstává prázdný k vyplnění.
// Idempotentní: zámek na uživatelku + kontrola, že ještě nemá záznam ani menstruaci.

export async function ensureDemoData(userId: string) {
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + userId}))`);
    const existing = await tx.execute(sql`
      SELECT 1 FROM daily_logs WHERE user_id = ${userId}
      UNION ALL SELECT 1 FROM periods WHERE user_id = ${userId}
      LIMIT 1`);
    if (existing.rows.length > 0) return;

    const today = sql`(now() AT TIME ZONE 'Europe/Prague')::date`;
    await tx.execute(sql`
      INSERT INTO periods (user_id, start_date) VALUES (${userId}, ${today} - 54), (${userId}, ${today} - 26)`);

    // Den i (1–28 dní zpět); každý 6. den nevyplněný. Bolest vyšší první 3 dny cyklu, mírně kolem ovulace
    // a o 2 vyšší ve dny s mléčnými výrobky (každý 3. den).
    await tx.execute(sql`
      INSERT INTO daily_logs (user_id, date, pain, pain_locations, symptoms, cycle_day, period_started, sleep_hours, note)
      SELECT ${userId}, d.date, least(10, 1 + (i % 2)
          + CASE WHEN cd BETWEEN 1 AND 3 THEN 5 WHEN cd BETWEEN 13 AND 15 THEN 2 ELSE 0 END
          + CASE WHEN i % 3 = 0 THEN 2 ELSE 0 END),
        CASE WHEN cd BETWEEN 1 AND 3 THEN ARRAY['podbrisek', 'menstruace', 'zada']
             WHEN cd BETWEEN 13 AND 15 THEN ARRAY['panev', 'ovulace']
             WHEN i % 3 = 0 THEN ARRAY['podbrisek'] ELSE '{}' END,
        CASE WHEN cd BETWEEN 1 AND 3 THEN ARRAY['krece', 'silne_krvaceni', 'unava']
             WHEN i % 3 = 0 THEN ARRAY['nadymani', 'unava'] ELSE '{}' END,
        cd, cd = 1, 6 + (i % 5) * 0.5,
        CASE WHEN cd = 1 THEN 'Ráno silné křeče, odpoledne lepší.' END
      FROM generate_series(1, 28) AS i
      CROSS JOIN LATERAL (SELECT ${today} - i AS date) d
      CROSS JOIN LATERAL (
        SELECT d.date - max(start_date) + 1 AS cd FROM periods WHERE user_id = ${userId} AND start_date <= d.date
      ) c
      WHERE i % 6 <> 0`);

    const daysAgo = sql`(${today} - date)`;
    await tx.execute(sql`
      INSERT INTO log_triggers (log_id, type, tag)
      SELECT id, 'food', 'mlecne' FROM daily_logs WHERE user_id = ${userId} AND ${daysAgo} % 3 = 0
      UNION ALL SELECT id, 'food', 'kava' FROM daily_logs WHERE user_id = ${userId} AND ${daysAgo} % 2 = 0
      UNION ALL SELECT id, 'activity', 'sport' FROM daily_logs WHERE user_id = ${userId} AND ${daysAgo} % 4 = 1
      UNION ALL SELECT id, 'activity', 'stres' FROM daily_logs WHERE user_id = ${userId} AND ${daysAgo} % 5 = 2`);
    await tx.execute(sql`
      INSERT INTO log_meds (log_id, name, helped)
      SELECT id, 'Ibuprofen', ${daysAgo} % 4 <> 0 FROM daily_logs WHERE user_id = ${userId} AND pain >= 5
      UNION ALL SELECT id, 'Termofor', true FROM daily_logs WHERE user_id = ${userId} AND pain >= 7`);
  });
}
