import Link from "next/link";
import { notFound } from "next/navigation";
import { Disclaimer } from "@/components/disclaimer";
import { InlineThumbs } from "@/components/feedback";
import { getArticle, renderMarkdown } from "@/lib/articles";
import { isAdmin, requireUser } from "@/lib/auth";
import { CATEGORIES, label } from "@/lib/options";

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const article = await getArticle((await params).id);
  if (!article || (!article.published && !isAdmin(user))) notFound();

  return (
    <article className="flex flex-col gap-4">
      <Link href="/clanky" className="text-sm text-stone-500">
        ← Tipy a články
      </Link>
      <div>
        <p className="text-xs text-stone-500 uppercase">{label(CATEGORIES, article.category)}</p>
        <h1 className="text-2xl font-semibold">{article.title}</h1>
      </div>
      <Disclaimer />
      <div className="prose-md" dangerouslySetInnerHTML={{ __html: renderMarkdown(article.bodyMd) }} />
      <section className="card">
        <h2 className="mb-2 font-semibold">Zdroje</h2>
        <ol className="list-decimal pl-5 text-sm">
          {article.sources.map((s) => (
            <li key={s} className="break-all">
              {/^https?:\/\//.test(s) ? (
                <a href={s} target="_blank" rel="noreferrer" className="text-clay underline">
                  {s}
                </a>
              ) : (
                s
              )}
            </li>
          ))}
        </ol>
      </section>
      <section className="card">
        <InlineThumbs id={`clanek:${article.id}`} question="Bylo to užitečné?" />
      </section>
    </article>
  );
}
