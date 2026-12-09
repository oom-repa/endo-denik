import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ADMIN_EMAIL, DEMO_EMAIL, demoAdminRole, resolveDemoLogin } from "../lib/demo-account.ts";

test("demo / demo se přeloží na demo účet", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo", "spatne", "x"), { email: "demo", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("demo-spravkyne / demo se přeloží na účet správkyně", () => {
  assert.deepEqual(resolveDemoLogin("demo-spravkyne", "demo", "x"), { email: DEMO_ADMIN_EMAIL, password: "x" });
  assert.deepEqual(resolveDemoLogin("demo-spravkyne", "spatne", "x"), { email: "demo-spravkyne", password: "spatne" });
});

test("role demo účtů je pevná", () => {
  assert.equal(demoAdminRole(DEMO_EMAIL), false);
  assert.equal(demoAdminRole(DEMO_ADMIN_EMAIL.toUpperCase()), true);
  assert.equal(demoAdminRole("jan@firma.cz"), undefined);
});
