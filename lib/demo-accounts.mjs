// Seznam demo účtů – jeden pro každou roli. Čistý JS bez závislostí, aby ho šlo načíst
// v prohlížeči (přihlašovací stránka), v Next.js i v build skriptu (scripts/demo-setup.mjs).
// Přihlašuje se jménem `demoN` a heslem „demo“; e-mail je technický a uživatel ho nikdy nevidí.
// Pořadí: hlavní uživatelka = demo1, správa obsahu (admin) = poslední číslo.

/** Heslo, které se zadává na přihlašovací stránce (skutečné heslo účtů je v env DEMO_PASSWORD). */
export const DEMO_PASSWORD_LOGIN = "demo";

/** Původní jméno „demo“ – alias pro posledního (správkyni), na stránce se už neukazuje. */
export const DEMO_LEGACY_LOGIN = "demo";

export const DEMO_ACCOUNTS = [
  {
    login: "demo1",
    email: "demo1@endo-denik-demo.cz",
    name: "Demo uživatelka",
    role: "uživatelka",
    description: "deník se třemi měsíci záznamů, vzorce a PDF pro lékaře",
    home: "/",
    admin: false,
  },
  {
    login: "demo2",
    email: "demo2@endo-denik-demo.cz",
    name: "Demo správkyně obsahu",
    role: "správkyně obsahu",
    description: "správa článků s tipy a zdroji",
    home: "/admin",
    admin: true,
  },
];
