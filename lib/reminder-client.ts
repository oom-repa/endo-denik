"use client";

import { useSyncExternalStore } from "react";
import { parseReminder, pragueTime, REMINDER_EVENT, REMINDER_KEY, type Reminder } from "@/lib/reminder";

// Prohlížečová část denní připomínky: nastavení v localStorage, stav povolení oznámení a samotné oznámení.

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(REMINDER_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(REMINDER_EVENT, callback);
  };
}

/** Nastavení připomínky z tohoto prohlížeče (na serveru null). */
export function useReminder(): Reminder | null {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(REMINDER_KEY) ?? "", () => null);
  return raw === null ? null : parseReminder(raw || null);
}

export function storeReminder(reminder: Reminder) {
  localStorage.setItem(REMINDER_KEY, JSON.stringify(reminder));
  window.dispatchEvent(new Event(REMINDER_EVENT));
}

export type Permission = NotificationPermission | "unsupported";

/** Stav povolení oznámení v prohlížeči. */
export function useNotificationPermission(): Permission | null {
  return useSyncExternalStore(
    subscribe,
    () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission),
    () => null,
  );
}

export async function requestNotificationPermission() {
  if (typeof Notification === "undefined") return;
  await Notification.requestPermission();
  window.dispatchEvent(new Event(REMINDER_EVENT));
}

/** Pražský čas „HH:MM“, obnovuje se každých 30 s (na serveru null). */
export function usePragueMinute(): string | null {
  return useSyncExternalStore(
    (callback) => {
      const id = setInterval(callback, 30_000);
      return () => clearInterval(id);
    },
    () => pragueTime(),
    () => null,
  );
}

/** Ukáže oznámení s odkazem `url`; přes service worker (funguje i na Androidu), jinak přímo. */
export async function showReminderNotification(url: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  const title = "Endo deník: dnešní záznam";
  const options = { body: "Jak ses dnes měla? Zápis zabere minutu.", tag: "endo-pripominka", icon: "/icon.svg", data: { url } };
  try {
    if ("serviceWorker" in navigator) {
      await navigator.serviceWorker.register("/sw.js");
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
      return true;
    }
  } catch {}
  try {
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      window.location.href = url;
    };
    return true;
  } catch {
    return false;
  }
}
