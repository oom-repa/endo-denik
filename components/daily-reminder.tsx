"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { noTroubleAction } from "@/app/actions";
import { isReminderDue, msUntil, REMINDER_NOTIFIED_KEY } from "@/lib/reminder";
import { showReminderNotification, useNotificationPermission, usePragueMinute, useReminder } from "@/lib/reminder-client";

/**
 * Denní připomínka zápisu (nastavení v Účtu). Po zvoleném čase, dokud dnešní záznam chybí, ukazuje pruh
 * s odkazem na dnešní záznam a „Dnes bez potíží“ jedním klikem. S povolenými oznámeními navíc ve zvolený čas
 * pošle oznámení prohlížeče (jednou za den, dokud je appka otevřená, i na pozadí).
 */
export function DailyReminder({ today, loggedToday }: { today: string; loggedToday: boolean }) {
  const reminder = useReminder();
  const permission = useNotificationPermission();
  const minute = usePragueMinute();
  const pathname = usePathname();
  const url = `/zaznam/${today}`;

  useEffect(() => {
    if (!reminder?.enabled || loggedToday || permission !== "granted") return;
    if (localStorage.getItem(REMINDER_NOTIFIED_KEY) === today) return;
    const id = setTimeout(async () => {
      if (await showReminderNotification(url)) localStorage.setItem(REMINDER_NOTIFIED_KEY, today);
    }, msUntil(reminder.time));
    return () => clearTimeout(id);
  }, [reminder?.enabled, reminder?.time, loggedToday, permission, today, url]);

  if (!reminder || !minute || pathname === url) return null;
  if (!isReminderDue(reminder, loggedToday)) return null;

  return (
    <div className="mx-auto mt-3 flex max-w-3xl flex-wrap items-center gap-2 px-4" role="status">
      <div className="flex w-full flex-wrap items-center gap-2 rounded-2xl border border-sage/40 bg-white px-4 py-3">
        <span className="flex-1 text-sm text-stone-700">
          <span className="font-semibold">Připomínka:</span> dnešní záznam ještě chybí. Zabere minutu.
        </span>
        <Link href={url} className="btn-primary">
          Vyplnit dnešek
        </Link>
        <form action={noTroubleAction}>
          <input type="hidden" name="date" value={today} />
          <button className="btn">Dnes bez potíží</button>
        </form>
      </div>
    </div>
  );
}
