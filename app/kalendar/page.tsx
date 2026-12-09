import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { addMonths, monthGrid, monthName, todayPrague } from "@/lib/dates";
import { FeedbackQuestion } from "@/components/feedback";
import { countLogs, listLogs, listPeriodStarts } from "@/lib/logs";
import { label, painColor, painTextColor, SYMPTOMS } from "@/lib/options";

type Search = Promise<{ mesic?: string; ulozeno?: string }>;

/** Měsíční kalendář obarvený podle bolesti; tap na den otevře záznam. */
export default async function CalendarPage({ searchParams }: { searchParams: Search }) {
  const { mesic, ulozeno } = await searchParams;
  const today = todayPrague();
  const month = mesic && /^\d{4}-\d{2}$/.test(mesic) ? mesic : today.slice(0, 7);
  const user = await requireUser();
  const [logs, starts, logCount] = await Promise.all([
    listLogs(user.id, `${month}-01`, `${month}-31`),
    listPeriodStarts(user.id),
    countLogs(user.id),
  ]);
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const periodDays = new Set(starts);
  const recent = [...logs].reverse().slice(0, 7);

  return (
    <div>
      {ulozeno && <p className="mb-3 rounded-lg bg-sage/15 px-3 py-2 text-sm text-sage">Záznam uložen.</p>}
      {/* Po sedmém dni se záznamem, hned po uložení (jednou za návštěvu, po odpovědi už nikdy). */}
      {ulozeno && logCount >= 7 && (
        <FeedbackQuestion id="tyden-zapisovani" question="Co vám deník dal a co v něm chybí?" />
      )}
      <div className="mb-3 flex items-center justify-between">
        <Link href={`/kalendar?mesic=${addMonths(month, -1)}`} className="btn" aria-label="Předchozí měsíc">
          ←
        </Link>
        <h1 className="text-xl font-semibold capitalize">{monthName(month)}</h1>
        <Link href={`/kalendar?mesic=${addMonths(month, 1)}`} className="btn" aria-label="Další měsíc">
          →
        </Link>
      </div>

      <div className="card p-2">
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-stone-500">
          {["po", "út", "st", "čt", "pá", "so", "ne"].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        {monthGrid(month).map((week, i) => (
          <div key={i} className="mt-1 grid grid-cols-7 gap-1">
            {week.map((date, j) => {
              if (!date) return <div key={j} />;
              const log = byDate.get(date);
              const day = Number(date.slice(8));
              const cell = "relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm";
              if (date > today) return <div key={j} className={`${cell} text-stone-300`}>{day}</div>;
              return (
                <Link
                  key={j}
                  href={`/zaznam/${date}`}
                  data-pain={log?.pain ?? ""}
                  className={`${cell} ${log ? "" : "border border-dashed border-stone-200 text-stone-400"} ${date === today ? "ring-2 ring-stone-800" : ""}`}
                  style={log ? { background: painColor(log.pain), color: painTextColor(log.pain) } : undefined}
                >
                  {day}
                  {periodDays.has(date) && <span className="absolute top-0.5 right-1 text-[10px]">🩸</span>}
                  {log && <span className="text-[10px] opacity-80">{log.pain}</span>}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="mt-3 flex items-center gap-1 px-1 text-xs text-stone-500">
          bolest 0
          {Array.from({ length: 11 }, (_, p) => (
            <span key={p} className="h-3 w-4 rounded-sm" style={{ background: painColor(p) }} />
          ))}
          10 · 🩸 začátek menstruace
        </div>
      </div>

      <h2 className="mt-6 mb-2 font-semibold">Poslední záznamy</h2>
      <ul className="flex flex-col gap-2">
        {recent.map((l) => (
          <li key={l.id}>
            <Link href={`/zaznam/${l.date}`} className="card flex items-center gap-3 py-2">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold"
                style={{ background: painColor(l.pain), color: painTextColor(l.pain) }}
              >
                {l.pain}
              </span>
              <span className="text-sm">
                {Number(l.date.slice(8))}. {Number(l.date.slice(5, 7))}.
                {l.cycleDay ? ` · ${l.cycleDay}. den cyklu` : ""}
                <span className="block text-stone-500">{l.symptoms.map((s) => label(SYMPTOMS, s)).join(", ") || "bez symptomů"}</span>
              </span>
            </Link>
          </li>
        ))}
        {!recent.length && <li className="text-sm text-stone-500">V tomhle měsíci zatím nic.</li>}
      </ul>
    </div>
  );
}
