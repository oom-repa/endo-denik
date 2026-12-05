import { addDays } from "./dates.ts";

// Popisné vzorce z vlastních záznamů – žádné predikce ani diagnózy.

export type PatternLog = {
  date: string;
  pain: number;
  cycleDay: number | null;
  symptoms: string[];
  triggers: { type: "food" | "activity"; tag: string }[];
};

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const round1 = (x: number) => Math.round(x * 10) / 10;

/** Průměrná bolest podle dne cyklu (jen dny s nalogovaným dnem cyklu). */
export function painByCycleDay(logs: PatternLog[]) {
  const byDay = new Map<number, number[]>();
  for (const l of logs) {
    if (l.cycleDay === null) continue;
    byDay.set(l.cycleDay, [...(byDay.get(l.cycleDay) ?? []), l.pain]);
  }
  return [...byDay.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([cycleDay, pains]) => ({ cycleDay, pain: round1(avg(pains)), count: pains.length }));
}

/** Četnost symptomů, od nejčastějšího. */
export function symptomCounts(logs: PatternLog[]) {
  const counts = new Map<string, number>();
  for (const l of logs) for (const s of l.symptoms) counts.set(s, (counts.get(s) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([symptom, count]) => ({ symptom, count }));
}

export type Correlation = {
  type: "food" | "activity";
  tag: string;
  diff: number; // o kolik je bolest vyšší (záporné = nižší)
  withPain: number;
  withoutPain: number;
  observations: number; // počet dní „se spouštěčem“ (den výskytu + den po něm)
};

/**
 * Pro každý spouštěč porovná průměrnou bolest ve dnech s ním nebo den po něm
 * s ostatními nalogovanými dny. Vrací jen spouštěče s aspoň `minDays` dny na obou stranách.
 */
export function triggerCorrelations(logs: PatternLog[], minDays = 3): Correlation[] {
  const painByDate = new Map(logs.map((l) => [l.date, l.pain]));
  const tags = new Map<string, { type: "food" | "activity"; tag: string; dates: Set<string> }>();
  for (const l of logs) {
    for (const t of l.triggers) {
      const key = `${t.type}:${t.tag}`;
      const entry = tags.get(key) ?? { ...t, dates: new Set<string>() };
      entry.dates.add(l.date);
      entry.dates.add(addDays(l.date, 1));
      tags.set(key, entry);
    }
  }

  const result: Correlation[] = [];
  for (const { type, tag, dates } of tags.values()) {
    const withP: number[] = [];
    const withoutP: number[] = [];
    for (const [date, pain] of painByDate) (dates.has(date) ? withP : withoutP).push(pain);
    if (withP.length < minDays || withoutP.length < minDays) continue;
    const withPain = avg(withP);
    const withoutPain = avg(withoutP);
    result.push({
      type,
      tag,
      diff: round1(withPain - withoutPain),
      withPain: round1(withPain),
      withoutPain: round1(withoutPain),
      observations: withP.length,
    });
  }
  return result.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}

const num = (x: number) => String(Math.abs(x)).replace(".", ",");

/** Srozumitelná věta k jedné korelaci. */
export function correlationSentence(c: Correlation, tagLabel: string) {
  const trend =
    Math.abs(c.diff) < 0.5
      ? "je tvoje bolest zhruba stejná jako jindy"
      : `je tvoje bolest v průměru o ${num(c.diff)} ${c.diff > 0 ? "vyšší" : "nižší"}`;
  return `Ve dnech se spouštěčem „${tagLabel}“ a den po něm ${trend} — ${c.observations} pozorování.`;
}
