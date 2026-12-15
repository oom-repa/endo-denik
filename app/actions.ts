"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canResetDemo, requireAdmin, requireUser } from "@/lib/auth";
import { isDate } from "@/lib/dates";
import { resetDemoData } from "@/lib/demo-seed.mjs";
import { db, pool } from "@/lib/db";
import { saveLog, type LogInput } from "@/lib/logs";
import { CATEGORIES } from "@/lib/options";
import { admins, articles, dailyLogs, feedback, periods } from "@/lib/schema";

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

/**
 * Smaže účet se vším v jedné transakci: buď vše, nebo nic (při chybě zůstane účet i data a jde to zkusit znovu).
 * Neon Auth samoobslužné mazání (deleteUser) nemá zapnuté (vrací 404), proto mažeme řádek neon_auth."user";
 * sezení, přihlašovací účty a členství jdou kaskádou.
 */
export async function deleteAccount() {
  const user = await requireUser();
  await db().transaction(async (tx) => {
    await tx.delete(dailyLogs).where(eq(dailyLogs.userId, user.id)); // spouštěče a léky kaskádou
    await tx.delete(periods).where(eq(periods.userId, user.id));
    await tx.delete(admins).where(eq(admins.userId, user.id));
    await tx.update(feedback).set({ userId: null, userEmail: null }).where(eq(feedback.userId, user.id)); // zpětná vazba zůstane anonymně
    await tx.execute(sql`delete from neon_auth."user" where id::text = ${user.id}`);
  });
}

/**
 * „Přegenerovat demo data“: smaže všechna demo data a nahraje výchozí sadu (lib/demo-seed.mjs),
 * včetně demo účtů pro všechny role. Data jsou relativně k dnešku, jde to opakovat kdykoli.
 */
export async function resetDemoDataAction(): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!canResetDemo(user)) return { error: "Přegenerovat demo data může jen provozovatel nebo demo účet." };
  if (!process.env.DEMO_PASSWORD) return { error: "Na serveru chybí DEMO_PASSWORD, demo účty nejde založit." };
  const client = await pool().connect();
  try {
    await resetDemoData(client, process.env.DEMO_PASSWORD);
  } catch (error) {
    console.error("přegenerování demo dat:", error);
    return { error: "Přegenerování se nepovedlo, nic se nezměnilo. Zkus to prosím znovu." };
  } finally {
    client.release();
  }
  revalidatePath("/", "layout");
  return {};
}
