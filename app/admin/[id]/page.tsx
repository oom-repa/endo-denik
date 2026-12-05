import Link from "next/link";
import { notFound } from "next/navigation";
import { saveArticleAction } from "@/app/actions";
import { requireAdmin } from "@/lib/access";
import { getArticle } from "@/lib/articles";
import { CATEGORIES } from "@/lib/options";

/** Úprava článku; /admin/novy = nový. */
export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const article = id === "novy" ? null : await getArticle(id);
  if (id !== "novy" && !article) notFound();

  return (
    <form action={saveArticleAction} className="flex flex-col gap-3">
      <Link href="/admin" className="text-sm text-stone-500">
        ← Správa článků
      </Link>
      <h1 className="text-xl font-semibold">{article ? "Upravit článek" : "Nový článek"}</h1>
      <input type="hidden" name="id" value={article?.id ?? ""} />
      <label className="text-sm">
        Název
        <input name="title" required defaultValue={article?.title} className="input" />
      </label>
      <label className="text-sm">
        Kategorie
        <select name="category" defaultValue={article?.category ?? "strava"} className="input">
          {Object.entries(CATEGORIES).map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Text (markdown: ## nadpis, **tučně**, - odrážka)
        <textarea name="bodyMd" required rows={14} defaultValue={article?.bodyMd} className="input font-mono text-sm" />
      </label>
      <label className="text-sm">
        Zdroje – povinné, jeden odkaz na řádek
        <textarea name="sources" required rows={4} defaultValue={article?.sources.join("\n")} className="input text-sm" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={article?.published} /> Publikovat
      </label>
      <button className="btn-primary">Uložit</button>
    </form>
  );
}
