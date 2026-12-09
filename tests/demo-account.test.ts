import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, demoAdminRole, findDemoAccount, isDemoEmail, resolveDemoLogin } from "../lib/demo-account.ts";

const [user, admin] = DEMO_ACCOUNTS;

test("personalizovaná jména: jeden účet na roli, malá písmena bez diakritiky", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.login),
    ["uzivatelka.jana", "provozovatel"],
  );
  for (const a of DEMO_ACCOUNTS) {
    assert.match(a.login, /^[a-z]+(\.[a-z]+)?$/);
    assert.equal(a.email, `${a.login}@endo-denik-demo.cz`);
  }
  assert.equal(user.admin, false);
  assert.equal(admin.admin, true);
  assert.match(user.name, /^Jana /);
});

test("demo jméno se přeloží na technický e-mail a heslo z env", () => {
  assert.deepEqual(resolveDemoLogin("uzivatelka.jana", "demo", "smyslene-heslo"), {
    email: user.email,
    password: "smyslene-heslo",
  });
  assert.deepEqual(resolveDemoLogin(" Provozovatel ", "demo", "x"), { email: admin.email, password: "x" });
});

test("skryté aliasy: demo1 = uživatelka, demo2 i demo = provozovatel", () => {
  assert.equal(findDemoAccount("demo1"), user);
  assert.equal(findDemoAccount("demo2"), admin);
  assert.equal(findDemoAccount("demo"), admin);
  assert.deepEqual(resolveDemoLogin("demo", "demo", "x"), { email: admin.email, password: "x" });
});

test("ostatní přihlášení i chybějící heslo demo účtů projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jana@firma.cz", "heslo123", "x"), { email: "jana@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("uzivatelka.jana", "spatne", "x"), { email: "uzivatelka.jana", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo9", "demo", "x"), { email: "demo9", password: "demo" });
  assert.deepEqual(resolveDemoLogin("uzivatelka.jana", "demo", undefined), { email: "uzivatelka.jana", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("role demo účtů je pevná", () => {
  assert.equal(demoAdminRole(user.email), false);
  assert.equal(demoAdminRole(admin.email.toUpperCase()), true);
  assert.equal(demoAdminRole("jan@firma.cz"), undefined);
  assert.equal(isDemoEmail(admin.email), true);
  assert.equal(isDemoEmail("demo@endo-denik-demo.cz"), false);
});
