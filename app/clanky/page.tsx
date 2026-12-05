import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { listPublished } from "@/lib/articles";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, label } from "@/lib/options";

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ kategorie?: string }> }) {
  await requireUser();
  const { kategorie } = await searchParams;
  const category = kategorie && kategorie in CATEGORIES ? kategorie : undefined;
  const rows = await listPublished(category);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Tipy a články</h1>
      <Disclaimer />
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/clanky" className={category ? "btn" : "btn-primary"}>
          Vše
        </Link>
        {Object.entries(CATEGORIES).map(([key, text]) => (
          <Link key={key} href={`/clanky?kategorie=${key}`} className={category === key ? "btn-primary" : "btn"}>
            {text}
          </Link>
        ))}
      </div>
      <ul className="flex flex-col gap-2">
        {rows.map((a) => (
          <li key={a.id}>
            <Link href={`/clanky/${a.id}`} className="card block hover:border-stone-300">
              <span className="text-xs text-stone-500 uppercase">{label(CATEGORIES, a.category)}</span>
              <span className="block font-semibold">{a.title}</span>
              <span className="text-xs text-stone-500">{a.sources.length} zdrojů</span>
            </Link>
          </li>
        ))}
        {!rows.length && <li className="text-sm text-stone-500">Zatím tu nic není.</li>}
      </ul>
    </div>
  );
}
