"use client";

import { useState } from "react";
import { resetDemoDataAction } from "@/app/actions";

/** Tlačítko „Přegenerovat demo data“ (Správa a O tomto demu). */
export function ResetDemoButton() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function reset() {
    if (!confirm("Smazat všechna demo data a nahrát výchozí ukázku znovu? Změny v demu (záznamy, články) se ztratí.")) return;
    setPending(true);
    setMessage(null);
    const { error } = await resetDemoDataAction().catch(() => ({ error: "Přegenerování se nepovedlo." }));
    setPending(false);
    setMessage(error ? { ok: false, text: error } : { ok: true, text: "Hotovo, demo je ve výchozím stavu." });
  }

  return (
    <div className="flex flex-col gap-2">
      <button onClick={reset} disabled={pending} className="btn self-start">
        {pending ? "Přegenerovávám…" : "Přegenerovat demo data"}
      </button>
      {message && <p className={`text-sm ${message.ok ? "text-sage" : "text-red-700"}`}>{message.text}</p>}
    </div>
  );
}
