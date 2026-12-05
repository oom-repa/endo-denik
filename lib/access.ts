import { eq } from "drizzle-orm";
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
  if (!(await isAdmin(user.id))) throw new Error("Jen pro správu obsahu");
  return user;
}
