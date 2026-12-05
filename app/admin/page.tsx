import Link from "next/link";
import { requireAdmin } from "@/lib/access";
import { listAll } from "@/lib/articles";
import { CATEGORIES, label } from "@/lib/options";

export default async function AdminPage() {
  await requireAdmin();
  const rows = await listAll();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Správa článků</h1>
        <Link href="/admin/novy" className="btn-primary">
          Nový článek
        </Link>
      </div>
      <ul className="flex flex-col gap-2">
        {rows.map((a) => (
          <li key={a.id}>
            <Link href={`/admin/${a.id}`} className="card flex items-center gap-3">
              <span className="flex-1">
                <span className="block font-semibold">{a.title}</span>
                <span className="text-xs text-stone-500">
                  {label(CATEGORIES, a.category)} · {a.sources.length} zdrojů
                </span>
              </span>
              <span className={`text-xs ${a.published ? "text-sage" : "text-stone-400"}`}>
                {a.published ? "publikováno" : "koncept"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
