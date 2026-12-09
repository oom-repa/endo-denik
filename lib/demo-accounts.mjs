// Seznam demo účtů – jeden pro každou roli. Čistý JS bez závislostí, aby ho šlo načíst
// v prohlížeči (přihlašovací stránka), v Next.js i v build skriptu (scripts/demo-setup.mjs).
// Přihlašuje se personalizovaným jménem (role + křestní jméno, malá písmena bez diakritiky, oddělené tečkou)
// a heslem „demo“; e-mail je technický a uživatel ho nikdy nevidí.
// `aliases` jsou skrytá jména (starší `demo1`, `demo2`, `demo`), na přihlašovací stránce se neukazují.

/** Heslo, které se zadává na přihlašovací stránce (skutečné heslo účtů je v env DEMO_PASSWORD). */
export const DEMO_PASSWORD_LOGIN = "demo";

export const DEMO_ACCOUNTS = [
  {
    login: "uzivatelka.jana",
    aliases: ["demo1"],
    email: "uzivatelka.jana@endo-denik-demo.cz",
    name: "Jana Nováková",
    title: "Uživatelka Jana",
    role: "uživatelka",
    description: "deník se třemi měsíci záznamů, vzorce a PDF pro lékaře",
    home: "/",
    admin: false,
  },
  {
    login: "provozovatel",
    aliases: ["demo2", "demo"],
    email: "provozovatel@endo-denik-demo.cz",
    name: "Provozovatel Endo deníku",
    title: "Provozovatel",
    role: "správa obsahu",
    description: "správa článků s tipy a zdroji",
    home: "/admin",
    admin: true,
  },
];
