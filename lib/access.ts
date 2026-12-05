import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { admins } from "@/lib/schema";

// Správa článků jen pro adminy (Zuzka). Ostatní data jsou osobní a filtrují se v lib/logs.ts.

export async function isAdmin(userId: string) {
  const [row] = await db().select().from(admins).where(eq(admins.userId, userId));
  return Boolean(row);
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!(await isAdmin(user.id))) notFound(); // ostatním se správa tváří jako neexistující
  return user;
}
