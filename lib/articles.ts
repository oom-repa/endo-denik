import { and, asc, desc, eq } from "drizzle-orm";
import { marked } from "marked";
import { db } from "@/lib/db";
import { articles } from "@/lib/schema";

// Články píše jen admin (Zuzka), proto markdown převádíme na HTML bez dalšího čištění.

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

export function renderMarkdown(md: string) {
  return marked.parse(md, { async: false });
}
