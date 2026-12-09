/**
 * Demo účty pro zájemce, jeden pro každou roli. Přihlašuje se jménem (např. „demo“) a heslem „demo“.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]/route.ts)
 * tuto dvojici přeloží na skutečný demo účet s fiktivními daty. Heslo demo účtů
 * je jen v env `DEMO_PASSWORD` (společné pro všechny), v kódu není.
 * Role demo účtů je pevná (správkyně je admin vždy, uživatelka nikdy), env `ADMIN_EMAILS` ji nemění.
 */
export const DEMO_PASSWORD_LOGIN = "demo";

export const DEMO_ACCOUNTS = [
  {
    login: "demo",
    email: "demo@endo-denik-demo.cz",
    role: "uživatelka",
    description: "deník se třemi měsíci záznamů, vzorce a PDF pro lékaře",
    home: "/",
    admin: false,
  },
  {
    login: "demo-spravkyne",
    email: "demo-spravkyne@endo-denik-demo.cz",
    role: "správkyně obsahu",
    description: "správa článků s tipy a zdroji",
    home: "/admin",
    admin: true,
  },
] as const;

export const DEMO_LOGIN = DEMO_ACCOUNTS[0].login;
export const DEMO_EMAIL = DEMO_ACCOUNTS[0].email;
export const DEMO_ADMIN_EMAIL = DEMO_ACCOUNTS[1].email;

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

/** `demo` / `demo` (a další demo jména) → e-mail demo účtu a `demoPassword`; bez `demoPassword` nebo jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const login = email.trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find((a) => a.login === login);
  if (demoPassword && account && password === DEMO_PASSWORD_LOGIN) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
