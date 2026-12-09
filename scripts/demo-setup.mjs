// Demo účty + ukázková data, automaticky po migracích (vercel-build, Docker start). Idempotentní:
// 1) založí chybějící demo účty v neon_auth (lib/demo-provision.mjs), heslo z env DEMO_PASSWORD,
// 2) nahraje seed.sql (deník demo uživatelky se obnoví k dnešku, chybějící články se doplní).
// Na Vercelu jen při produkčním buildu (jako migrace), preview deploye databázi nemění.
// Chyba tu build nezastaví: demo účet se pojistně založí i při prvním přihlášení.
import { readFile } from "node:fs/promises";
import pg from "pg";
import { ensureDemoAccounts } from "../lib/demo-provision.mjs";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`demo-setup: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}
if (!process.env.DATABASE_URL) {
  console.log("demo-setup: přeskočeno (chybí DATABASE_URL)");
  process.exit(0);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("-pooler.", ".") });
try {
  await client.connect();
  if (process.env.DEMO_PASSWORD) {
    const created = await ensureDemoAccounts(client, process.env.DEMO_PASSWORD);
    console.log(`demo-setup: demo účty v pořádku${created.length ? `, nově založeno ${created.length}` : ""}`);
  } else {
    console.warn("demo-setup: chybí DEMO_PASSWORD, demo účty nezakládám");
  }
  await client.query(await readFile(new URL("../seed.sql", import.meta.url), "utf8"));
  console.log("demo-setup: ukázková data hotová");
} catch (error) {
  console.error("demo-setup: selhalo –", error instanceof Error ? error.message : error);
} finally {
  await client.end().catch(() => {});
}
