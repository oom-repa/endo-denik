import { Disclaimer } from "@/components/disclaimer";
import { requireUser } from "@/lib/auth";
import { addDays, todayPrague } from "@/lib/dates";

export default async function ExportPage() {
  await requireUser();
  const today = todayPrague();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Přehled pro lékaře</h1>
      <p className="text-stone-600">
        PDF s grafem bolesti, kalendářem, nejčastějšími symptomy, dny s bolestí 7 a více a užitými léky. Vytiskni ho
        nebo pošli lékaři.
      </p>
      <form action="/api/export/pdf" method="get" target="_blank" className="card flex flex-col gap-3">
        <div className="flex gap-3">
          <label className="flex-1 text-sm">
            Od
            <input type="date" name="od" defaultValue={addDays(today, -89)} max={today} className="input" />
          </label>
          <label className="flex-1 text-sm">
            Do
            <input type="date" name="do" defaultValue={today} max={today} className="input" />
          </label>
        </div>
        <button className="btn-primary">Stáhnout PDF</button>
        <p className="text-xs text-stone-500">Výchozí období je posledních 90 dní.</p>
      </form>
      <Disclaimer>Report obsahuje jen tvoje vlastní záznamy. Nejde o diagnózu.</Disclaimer>
    </div>
  );
}
