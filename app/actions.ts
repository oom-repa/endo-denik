"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { isDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { deleteAllData, saveLog, type LogInput } from "@/lib/logs";
import { CATEGORIES } from "@/lib/options";
import { admins, articles } from "@/lib/schema";

const list = (form: FormData, key: string) => form.getAll(key).map(String).filter(Boolean);
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/** Uloží denní záznam z formuláře. */
export async function saveLogAction(form: FormData) {
  const user = await requireUser();
  const date = text(form, "date");
  if (!isDate(date)) throw new Error("Neplatné datum");

  const helped = list(form, "medHelped");
  const meds = form
    .getAll("medName")
    .map((name, i) => ({ name: String(name).trim(), helped: helped[i] === "ano" ? true : helped[i] === "ne" ? false : null }))
    .filter((m) => m.name);
  const sleep = text(form, "sleepHours").replace(",", ".");

  const input: LogInput = {
    date,
    pain: Math.max(0, Math.min(10, Number(form.get("pain")) || 0)),
    painLocations: list(form, "painLocations"),
    symptoms: list(form, "symptoms"),
    periodStarted: form.get("periodStarted") === "on",
    sleepHours: sleep ? Number(sleep) : null,
    note: text(form, "note") || null,
    triggers: [
      ...list(form, "food").map((tag) => ({ type: "food" as const, tag })),
      ...list(form, "activity").map((tag) => ({ type: "activity" as const, tag })),
    ],
    meds,
  };
  await saveLog(user.id, input);
  revalidatePath("/", "layout");
  redirect(`/kalendar?mesic=${date.slice(0, 7)}&ulozeno=${date}`);
}

/** „Dnes bez potíží“ jedním klikem: bolest 0, nic dalšího. */
export async function noTroubleAction(form: FormData) {
  const user = await requireUser();
  const date = text(form, "date");
  if (!isDate(date)) throw new Error("Neplatné datum");
  await saveLog(user.id, {
    date,
    pain: 0,
    painLocations: [],
    symptoms: [],
    periodStarted: form.get("periodStarted") === "on",
    sleepHours: null,
    note: null,
    triggers: [],
    meds: [],
  });
  revalidatePath("/", "layout");
  redirect(`/kalendar?mesic=${date.slice(0, 7)}&ulozeno=${date}`);
}

/** Nový nebo upravený článek (jen admin). Zdroje jsou povinné – jeden odkaz na řádek. */
export async function saveArticleAction(form: FormData) {
  await requireAdmin();
  const id = text(form, "id");
  const category = text(form, "category");
  const sources = text(form, "sources").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (!(category in CATEGORIES)) throw new Error("Neznámá kategorie");
  if (!sources.length) throw new Error("Článek musí mít aspoň jeden zdroj");

  const values = {
    title: text(form, "title"),
    category,
    bodyMd: text(form, "bodyMd"),
    sources,
    published: form.get("published") === "on",
    updatedAt: new Date(),
  };
  if (id) await db().update(articles).set(values).where(eq(articles.id, id));
  else await db().insert(articles).values(values);
  revalidatePath("/clanky", "layout");
  redirect("/admin");
}

/** Smaže účet se vším: deník, menstruace, admin role i účet v Neon Auth. */
export async function deleteAccount() {
  const user = await requireUser();
  await deleteAllData(user.id);
  await db().delete(admins).where(eq(admins.userId, user.id));
  await db().transaction(async (tx) => {
    for (const table of ["session", "account", "member"]) {
      await tx.execute(sql`delete from ${sql.identifier("neon_auth")}.${sql.identifier(table)} where "userId"::text = ${user.id}`);
    }
    await tx.execute(sql`delete from neon_auth."user" where id::text = ${user.id}`);
  });
}
