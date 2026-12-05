import assert from "node:assert/strict";
import { after, test } from "node:test";

// Integrační test „každá vidí jen svá data“: běží jen s DATABASE_URL (např. ve Vercel Sandboxu), jinak se přeskočí.
const skip = !process.env.DATABASE_URL && "bez DATABASE_URL";

test("cizí uživatelka se k záznamům nedostane", { skip }, async () => {
  const { getLog, listLogs, listPeriodStarts, saveLog, deleteAllData, exportAll } = await import("../lib/logs.ts");
  const owner = `test-owner-${Date.now()}`;
  const stranger = `test-stranger-${Date.now()}`;
  await saveLog(owner, {
    date: "2026-01-15",
    pain: 7,
    painLocations: ["panev"],
    symptoms: ["krece"],
    periodStarted: true,
    sleepHours: 6,
    note: "test",
    triggers: [{ type: "food", tag: "mlecne" }],
    meds: [{ name: "Ibuprofen", helped: true }],
  });
  try {
    const own = await getLog(owner, "2026-01-15");
    assert.equal(own?.pain, 7);
    assert.equal(own?.cycleDay, 1);
    assert.equal(own?.meds[0].name, "Ibuprofen");
    assert.equal(await getLog(stranger, "2026-01-15"), null);
    assert.equal((await listLogs(stranger, "2026-01-01", "2026-01-31")).length, 0);
    assert.equal((await listPeriodStarts(stranger)).length, 0);
    assert.equal((await exportAll(stranger)).logs.length, 0);
  } finally {
    await deleteAllData(owner);
  }
});

after(async () => {
  if (!skip) process.exit(0); // ukončí pool spojení
});
