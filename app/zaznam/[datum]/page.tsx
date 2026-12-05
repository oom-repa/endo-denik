import Link from "next/link";
import { notFound } from "next/navigation";
import { LogForm } from "@/components/log-form";
import { requireUser } from "@/lib/auth";
import { addDays, cycleDay, formatDate, isDate, todayPrague, weekday } from "@/lib/dates";
import { getLog, listPeriodStarts } from "@/lib/logs";

export default async function LogPage({ params }: { params: Promise<{ datum: string }> }) {
  const { datum } = await params;
  const today = todayPrague();
  if (!isDate(datum) || datum > today) notFound();

  const user = await requireUser();
  const [log, starts] = await Promise.all([getLog(user.id, datum), listPeriodStarts(user.id)]);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Link href={`/zaznam/${addDays(datum, -1)}`} className="btn" aria-label="Předchozí den">
          ←
        </Link>
        <div className="text-center">
          <h1 className="text-xl font-semibold">{datum === today ? "Dnes" : formatDate(datum)}</h1>
          <p className="text-sm text-stone-500">
            {weekday(datum)} {formatDate(datum)} {log ? "· uloženo" : ""}
          </p>
        </div>
        {datum < today ? (
          <Link href={`/zaznam/${addDays(datum, 1)}`} className="btn" aria-label="Další den">
            →
          </Link>
        ) : (
          <span className="w-10" />
        )}
      </div>
      <LogForm
        key={datum}
        date={datum}
        cycleDay={log?.periodStarted ? 1 : cycleDay(datum, starts)}
        initial={log}
      />
    </div>
  );
}
