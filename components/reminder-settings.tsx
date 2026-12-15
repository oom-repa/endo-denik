"use client";

import { useState } from "react";
import {
  requestNotificationPermission,
  showReminderNotification,
  storeReminder,
  useNotificationPermission,
  useReminder,
} from "@/lib/reminder-client";
import { DEFAULT_REMINDER } from "@/lib/reminder";

/** Nastavení denní připomínky v Účtu (ukládá se v tomto prohlížeči). */
export function ReminderSettings({ today }: { today: string }) {
  const reminder = useReminder() ?? DEFAULT_REMINDER;
  const permission = useNotificationPermission();
  const [tested, setTested] = useState("");

  async function test() {
    setTested((await showReminderNotification(`/zaznam/${today}`)) ? "Oznámení odesláno." : "Oznámení se nepodařilo zobrazit.");
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={reminder.enabled}
          onChange={(e) => storeReminder({ ...reminder, enabled: e.target.checked })}
        />
        Připomenout každý den zápis
      </label>
      <label className="flex items-center gap-2 text-sm">
        v
        <input
          type="time"
          value={reminder.time}
          disabled={!reminder.enabled}
          onChange={(e) => e.target.value && storeReminder({ ...reminder, time: e.target.value })}
          className="input w-auto"
        />
        hodin (pokud ještě nemám dnešní záznam)
      </label>
      {reminder.enabled && (
        <div className="flex flex-col gap-2 text-sm text-stone-600">
          <p>
            Po zvoleném čase uvidíš v appce pruh s odkazem na dnešní záznam a tlačítkem „Dnes bez potíží“.
            {permission === "granted" && " Ve zvolený čas ti navíc přijde oznámení, pokud máš appku otevřenou (i na pozadí)."}
          </p>
          {permission === "default" && (
            <button type="button" onClick={requestNotificationPermission} className="btn self-start">
              Povolit oznámení v tomto prohlížeči
            </button>
          )}
          {permission === "denied" && <p>Oznámení jsou v prohlížeči zakázaná; povolíš je v nastavení stránky.</p>}
          {permission === "unsupported" && <p>Tento prohlížeč oznámení nepodporuje, zůstane jen pruh v appce.</p>}
          {permission === "granted" && (
            <span className="flex items-center gap-2">
              <button type="button" onClick={test} className="btn">
                Vyzkoušet oznámení
              </button>
              {tested}
            </span>
          )}
        </div>
      )}
      <p className="text-xs text-stone-500">Nastavení platí pro tento prohlížeč. Vypnout ho můžeš kdykoli tady.</p>
    </div>
  );
}
