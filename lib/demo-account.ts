/**
 * Demo účty pro zájemce, jeden pro každou roli (seznam v lib/demo-accounts.mjs).
 * Přihlašuje se personalizovaným jménem (`uzivatelka.jana`, `provozovatel`) a heslem „demo“; starší
 * `demo1`, `demo2` a `demo` zůstávají jako skryté aliasy (`demo` = provozovatel). Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server
 * (app/api/auth/[...path]/route.ts) dvojici přeloží na technický e-mail a heslo z env `DEMO_PASSWORD`.
 * Účty se zakládají samy (lib/demo-provision.mjs): při buildu a pojistně při prvním přihlášení.
 * Role demo účtů je pevná (provozovatel je admin vždy, uživatelka nikdy), env `ADMIN_EMAILS` ji nemění.
 */
import { DEMO_ACCOUNTS, DEMO_PASSWORD_LOGIN } from "./demo-accounts.mjs";

export { DEMO_ACCOUNTS, DEMO_PASSWORD_LOGIN };

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

/** Demo účet podle přihlašovacího jména (`uzivatelka.jana`, `provozovatel`) nebo skrytého aliasu (`demo1`, `demo`, …). */
export function findDemoAccount(login: string): DemoAccount | undefined {
  const name = login.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.login === name || a.aliases.includes(name));
}

/** Je e-mail některého demo účtu? */
export function isDemoEmail(email: string) {
  const address = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.some((a) => a.email === address);
}

/** Pevná role demo účtu: true/false, nebo undefined, když nejde o demo účet. */
export function demoAdminRole(email: string): boolean | undefined {
  const address = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === address)?.admin;
}

/** Demo jméno (i alias) → technický e-mail demo účtu a `demoPassword`; bez `demoPassword` nebo jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const account = findDemoAccount(email);
  if (demoPassword && account && password === DEMO_PASSWORD_LOGIN) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
