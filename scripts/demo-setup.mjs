// Demo účty + ukázková data, automaticky po migracích (vercel-build, Docker start). Idempotentní:
// 1) založí chybějící demo účty v neon_auth (lib/demo-provision.mjs), heslo z env DEMO_PASSWORD,
// 2) nahraje výchozí data z lib/demo-seed.mjs (deník uživatelky Jany se obnoví k dnešku, chybějící články se doplní).
// Úplné smazání a obnovu dělá tlačítko „Přegenerovat demo data“ (resetDemoData) nebo `npm run db:reset-demo`.
// Na Vercelu jen při produkčním buildu (jako migrace), preview deploye databázi nemění.
// Chyba tu build nezastaví: demo účet se pojistně založí i při prvním přihlášení.
import pg from "pg";
import { ensureDemoAccounts } from "../lib/demo-provision.mjs";
import { resetDemoData, SEED_SQL } from "../lib/demo-seed.mjs";

const reset = process.argv.includes("--reset");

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
  if (reset) {
    await resetDemoData(client, process.env.DEMO_PASSWORD);
    console.log("demo-setup: demo data přegenerována");
  } else if (process.env.DEMO_PASSWORD) {
    const created = await ensureDemoAccounts(client, process.env.DEMO_PASSWORD);
    console.log(`demo-setup: demo účty v pořádku${created.length ? `, nově založeno ${created.length}` : ""}`);
  } else {
    console.warn("demo-setup: chybí DEMO_PASSWORD, demo účty nezakládám");
  }
  if (!reset) {
    await client.query(SEED_SQL);
    console.log("demo-setup: ukázková data hotová");
  }
} catch (error) {
  console.error("demo-setup: selhalo –", error instanceof Error ? error.message : error);
} finally {
  await client.end().catch(() => {});
}
