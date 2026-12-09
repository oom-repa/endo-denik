import Link from "next/link";
import { PainByCycleDay, PainOverTime, SymptomFrequency } from "@/components/charts";
import { Disclaimer } from "@/components/disclaimer";
import { InlineThumbs } from "@/components/feedback";
import { requireUser } from "@/lib/auth";
import { addDays, todayPrague } from "@/lib/dates";
import { listLogs } from "@/lib/logs";
import { label, SYMPTOMS, triggerLabel } from "@/lib/options";
import { correlationSentence, painByCycleDay, symptomCounts, triggerCorrelations } from "@/lib/patterns";

export default async function PatternsPage({ searchParams }: { searchParams: Promise<{ dni?: string }> }) {
  const days = (await searchParams).dni === "30" ? 30 : 90;
  const user = await requireUser();
  const to = todayPrague();
  const logs = await listLogs(user.id, addDays(to, -(days - 1)), to);

  // Graf v čase: každý den období, nevyplněné dny bez hodnoty.
  const byDate = new Map(logs.map((l) => [l.date, l.pain]));
  const timeline = Array.from({ length: days }, (_, i) => {
    const date = addDays(to, i - days + 1);
    return { date: `${Number(date.slice(8))}. ${Number(date.slice(5, 7))}.`, pain: byDate.get(date) ?? null };
  });
  const cycle = painByCycleDay(logs);
  const symptoms = symptomCounts(logs).map((s) => ({ name: label(SYMPTOMS, s.symptom), count: s.count }));
  const correlations = triggerCorrelations(logs);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Vzorce</h1>
        <div className="flex gap-1 text-sm">
          {[30, 90].map((d) => (
            <Link key={d} href={`/vzorce?dni=${d}`} className={d === days ? "btn-primary" : "btn"}>
              {d} dní
            </Link>
          ))}
        </div>
      </div>
      <Disclaimer>
        Vzorce počítáme jen z tvých osobních záznamů ({logs.length} dní). Nejde o diagnózu ani doporučení léčby – jsou to
        podklady pro rozhovor s lékařem.
      </Disclaimer>

      <section className="card">
        <h2 className="mb-2 font-semibold">Bolest v čase</h2>
        <PainOverTime data={timeline} />
        <Finding id="vzorce:bolest-v-case" />
      </section>

      <section className="card">
        <h2 className="font-semibold">Průměrná bolest podle dne cyklu</h2>
        <p className="mb-2 text-sm text-stone-500">Ukáže, jestli se bolest opakuje kolem menstruace nebo ovulace.</p>
        {cycle.length ? <PainByCycleDay data={cycle} /> : <p className="text-sm text-stone-500">Zaznamenej začátek menstruace.</p>}
        {cycle.length > 0 && <Finding id="vzorce:bolest-podle-cyklu" />}
      </section>

      <section className="card">
        <h2 className="mb-2 font-semibold">Spouštěče</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {correlations.map((c, i) => (
            <li key={`${c.type}:${c.tag}`} className="flex flex-col gap-1">
              <span className="flex gap-2">
                <span className={c.diff >= 0.5 ? "text-clay" : c.diff <= -0.5 ? "text-sage" : "text-stone-400"}>●</span>
                {correlationSentence(c, triggerLabel(c.type, c.tag))}
              </span>
              {/* Do hlášení jde jen pořadí zjištění, ne spouštěč ani čísla (zdravotní údaje). */}
              <Finding id={`vzorce:spoustec-${i + 1}`} />
            </li>
          ))}
          {!correlations.length && (
            <li className="text-stone-500">Zatím málo dat – každý spouštěč potřebuje aspoň 3 dny s ním i bez něj.</li>
          )}
        </ul>
        <p className="mt-3 text-xs text-stone-500">
          Porovnáváme průměrnou bolest ve dnech se spouštěčem a den po něm s ostatními dny. Souvislost neznamená příčinu.
        </p>
      </section>

      <section className="card">
        <h2 className="mb-2 font-semibold">Symptomy – kolik dní</h2>
        {symptoms.length ? <SymptomFrequency data={symptoms} /> : <p className="text-sm text-stone-500">Zatím žádné.</p>}
        {symptoms.length > 0 && <Finding id="vzorce:symptomy" />}
      </section>
    </div>
  );
}

/** Palec u zjištění: „Odpovídá to vaší zkušenosti?“ – přikládá jen id zjištění, nikdy hodnoty. */
function Finding({ id }: { id: string }) {
  return (
    <div className="mt-2">
      <InlineThumbs id={id} question="Odpovídá to vaší zkušenosti?" />
    </div>
  );
}
