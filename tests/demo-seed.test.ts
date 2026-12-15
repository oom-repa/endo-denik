import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_EMAIL_DOMAIN, SEED_SQL } from "../lib/demo-seed.mjs";
import { DEMO_ACCOUNTS } from "../lib/demo-accounts.mjs";

test("výchozí demo data neobsahují testovací zbytky", () => {
  assert.doesNotMatch(SEED_SQL, /\b(TEST|E2E|lorem|asdf)\b/i);
});

test("deník v demo datech je relativně k dnešku", () => {
  assert.match(SEED_SQL, /today date := \(now\(\) AT TIME ZONE 'Europe\/Prague'\)::date/);
  assert.doesNotMatch(SEED_SQL, /'20\d\d-\d\d-\d\d'/); // žádná pevná data
});

test("všechny demo účty spadají pod doménu, kterou přegenerování maže", () => {
  for (const a of DEMO_ACCOUNTS) assert.ok(a.email.endsWith(DEMO_EMAIL_DOMAIN), a.email);
});
