import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/schema";

export { renderMarkdown } from "@/lib/markdown";

// Články píše admin; markdown se převádí bez raw HTML (lib/markdown.ts).

export function listPublished(category?: string) {
  const published = eq(articles.published, true);
  return db()
    .select()
    .from(articles)
    .where(category ? and(published, eq(articles.category, category)) : published)
    .orderBy(asc(articles.category), desc(articles.createdAt));
}

export function listAll() {
  return db().select().from(articles).orderBy(desc(articles.updatedAt));
}

export async function getArticle(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [row] = await db().select().from(articles).where(eq(articles.id, id));
  return row ?? null;
}
