import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, demoAdminRole, findDemoAccount, isDemoEmail, resolveDemoLogin } from "../lib/demo-account.ts";

const [user, admin] = DEMO_ACCOUNTS;

test("demo1 = uživatelka, poslední = správkyně (admin)", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.login),
    DEMO_ACCOUNTS.map((_, i) => `demo${i + 1}`),
  );
  assert.equal(user.admin, false);
  assert.equal(admin.admin, true);
  assert.equal(DEMO_ACCOUNTS.at(-1), admin);
});

test("demoN / demo se přeloží na technický e-mail a heslo z env", () => {
  assert.deepEqual(resolveDemoLogin("demo1", "demo", "smyslene-heslo"), { email: user.email, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo2 ", "demo", "x"), { email: admin.email, password: "x" });
});

test("původní demo / demo je alias pro správkyni", () => {
  assert.equal(findDemoAccount("demo"), admin);
  assert.deepEqual(resolveDemoLogin("demo", "demo", "x"), { email: admin.email, password: "x" });
});

test("ostatní přihlášení i chybějící heslo demo účtů projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jana@firma.cz", "heslo123", "x"), { email: "jana@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo1", "spatne", "x"), { email: "demo1", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo9", "demo", "x"), { email: "demo9", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo1", "demo", undefined), { email: "demo1", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("role demo účtů je pevná", () => {
  assert.equal(demoAdminRole(user.email), false);
  assert.equal(demoAdminRole(admin.email.toUpperCase()), true);
  assert.equal(demoAdminRole("jan@firma.cz"), undefined);
  assert.equal(isDemoEmail(admin.email), true);
  assert.equal(isDemoEmail("demo@endo-denik-demo.cz"), false);
});
