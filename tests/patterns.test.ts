import assert from "node:assert/strict";
import { test } from "node:test";
import { cycleDay, monthGrid } from "../lib/dates.ts";
import { correlationSentence, painByCycleDay, symptomCounts, triggerCorrelations, type PatternLog } from "../lib/patterns.ts";

const log = (date: string, pain: number, tags: string[] = [], cd: number | null = null): PatternLog => ({
  date,
  pain,
  cycleDay: cd,
  symptoms: pain > 5 ? ["krece"] : [],
  triggers: tags.map((tag) => ({ type: "food", tag })),
});

test("den cyklu se počítá od posledního začátku menstruace", () => {
  assert.equal(cycleDay("2026-11-10", ["2026-10-05", "2026-11-01"]), 10);
  assert.equal(cycleDay("2026-10-01", ["2026-10-05"]), null);
});

test("kalendář začíná pondělím", () => {
  const weeks = monthGrid("2026-12"); // 1. 12. 2026 je úterý
  assert.deepEqual(weeks[0].slice(0, 2), [null, "2026-12-01"]);
  assert.equal(weeks.flat().filter(Boolean).length, 31);
});

test("korelace: mléčné zvedají bolest v den výskytu a den po něm", () => {
  const logs = [
    log("2026-11-01", 2), log("2026-11-02", 7, ["mlecne"]), log("2026-11-03", 6),
    log("2026-11-04", 1), log("2026-11-05", 2), log("2026-11-06", 8, ["mlecne"]),
    log("2026-11-07", 6), log("2026-11-08", 1),
  ];
  const [c] = triggerCorrelations(logs);
  assert.equal(c.tag, "mlecne");
  assert.equal(c.observations, 4);
  assert.equal(c.withPain, 6.8);
  assert.equal(c.withoutPain, 1.5);
  assert.equal(
    correlationSentence(c, "mléčné"),
    "Ve dnech se spouštěčem „mléčné“ a den po něm je tvoje bolest v průměru o 5,3 vyšší — 4 pozorování.",
  );
});

test("bolest podle dne cyklu a četnost symptomů", () => {
  const logs = [log("2026-11-01", 8, [], 1), log("2026-12-01", 6, [], 1), log("2026-11-10", 2, [], 10)];
  assert.deepEqual(painByCycleDay(logs), [
    { cycleDay: 1, pain: 7, count: 2 },
    { cycleDay: 10, pain: 2, count: 1 },
  ]);
  assert.deepEqual(symptomCounts(logs), [{ symptom: "krece", count: 2 }]);
});
