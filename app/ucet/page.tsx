import { DeleteAccountButton } from "@/components/delete-account-button";
import { ReminderSettings } from "@/components/reminder-settings";
import { requireUser } from "@/lib/auth";
import { todayPrague } from "@/lib/dates";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Účet a soukromí</h1>
      <section className="card">
        <p className="text-sm text-stone-500">Přihlášena jako</p>
        <p className="font-semibold">{user.email}</p>
      </section>
      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">Denní připomínka</h2>
        <ReminderSettings today={todayPrague()} />
      </section>
      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">Moje data</h2>
        <p className="text-sm text-stone-600">
          Tvoje záznamy vidíš jen ty. Kdykoli si je můžeš stáhnout nebo je smazat i s účtem.
        </p>
        <div className="flex flex-wrap gap-2">
          <a href="/api/export/data?format=json" className="btn">
            Stáhnout vše (JSON)
          </a>
          <a href="/api/export/data?format=csv" className="btn">
            Stáhnout záznamy (CSV)
          </a>
        </div>
      </section>
      <section className="card">
        <h2 className="mb-2 font-semibold">Smazání účtu</h2>
        <p className="mb-3 text-sm text-stone-600">Nevratně smaže účet, všechny záznamy, spouštěče, léky i menstruace.</p>
        <DeleteAccountButton />
      </section>
    </div>
  );
}
