"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_LOGIN } from "@/lib/demo-account";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<{ error?: unknown }>, home = "/") {
    setPending(true);
    setError("");
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } = await action();
      if (error) throw error;
      window.location.replace(home);
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    run(() =>
      mode === "sign-up"
        ? authClient.signUp.email({ email, password, name: String(form.get("name")) })
        : authClient.signIn.email({ email, password }),
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">{mode === "sign-up" ? "Registrace" : "Přihlášení"}</h1>
      {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
      {/* Při přihlášení type="text", aby prošla i demo jména jako „uzivatelka.jana“ (na demo účet ho přeloží server). */}
      <input
        name="email"
        type={mode === "sign-up" ? "email" : "text"}
        inputMode="email"
        autoCapitalize="none"
        placeholder={mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}
        required
        className="input"
      />
      <input
        name="password"
        type="password"
        placeholder={mode === "sign-up" ? "Heslo (aspoň 8 znaků)" : "Heslo"}
        minLength={mode === "sign-up" ? 8 : undefined}
        required
        className="input"
      />
      {error && <p className="text-red-700">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
      </button>
      {mode === "sign-in" && (
        <div className="mt-4 flex flex-col gap-2 border-t border-stone-200 pt-4">
          <p className="text-sm text-stone-500">Vyzkoušení bez registrace (heslo vždy {DEMO_PASSWORD_LOGIN}):</p>
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.login}
              type="button"
              disabled={pending}
              className="btn flex flex-col items-start text-left"
              onClick={() =>
                run(() => authClient.signIn.email({ email: a.login, password: DEMO_PASSWORD_LOGIN }), a.home)
              }
            >
              <span className="font-semibold">
                Vyzkoušet jako {a.title} – {a.login}
              </span>
              <span className="text-xs text-stone-500">
                {a.role} · {a.description}
              </span>
            </button>
          ))}
          <Link href="/o-demu" className="text-sm text-clay underline">
            O tomto demu – co funguje a jak ho předvést
          </Link>
        </div>
      )}
      {mode === "sign-up" ? (
        <Link href="/auth/sign-in" className="text-sm text-stone-500">
          Už mám účet
        </Link>
      ) : (
        <Link href="/auth/sign-up" className="text-sm text-stone-500">
          Nemám účet – registrace
        </Link>
      )}
    </form>
  );
}
