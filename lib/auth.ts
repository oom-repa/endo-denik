import { createHash } from "node:crypto";
import { createNeonAuth } from "@neon/auth/next/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { demoAdminRole, isDemoEmail } from "@/lib/demo-account";

// Tajemství pro cookies odvozujeme z DATABASE_URL, ať není potřeba další secret.
// Kdo zná DATABASE_URL, má stejně přístup ke všemu.
export function cookieSecret() {
  return createHash("sha256").update(`${process.env.DATABASE_URL}:cookie`).digest("base64");
}

let instance: ReturnType<typeof createNeonAuth> | undefined;

export function auth() {
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: cookieSecret() },
  });
  return instance;
}

/** Přihlášený uživatel, nebo null. */
export async function currentUser() {
  await connection(); // stránky se sezením se vždy renderují na požádání
  const { data } = await auth().getSession();
  return data?.user ?? null;
}

/** Přihlášený uživatel; jinak vyhodí chybu (pro server actions a API). */
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new Error("Nepřihlášený uživatel");
  return user;
}

/**
 * Admin (správa článků) = e-mail je v env ADMIN_EMAILS (čárkami oddělený seznam).
 * Demo účty mají roli pevnou (lib/demo-account.ts), env ji nezmění.
 */
export function isAdmin(user: { email: string } | null) {
  const demoRole = user?.email ? demoAdminRole(user.email) : undefined;
  if (demoRole !== undefined) return demoRole;
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
  return Boolean(user?.email) && admins.includes(user!.email.toLowerCase());
}

/** Přihlášený admin; ostatním se správa tváří jako neexistující (404). */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}

/** Smí přegenerovat demo data: provozovatel (admin) nebo kdokoli přihlášený demo účtem. */
export function canResetDemo(user: { email: string } | null) {
  return Boolean(user && (isAdmin(user) || isDemoEmail(user.email)));
}
