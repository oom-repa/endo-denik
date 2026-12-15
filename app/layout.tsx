import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { currentUser, isAdmin } from "@/lib/auth";
import { todayPrague } from "@/lib/dates";
import { hasLog } from "@/lib/logs";
import { DailyReminder } from "@/components/daily-reminder";
import { FeedbackButton } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = { title: "Endo deník", description: "Deník symptomů endometriózy" };
export const viewport: Viewport = { themeColor: "#faf7f2" };

const NAV = [
  ["/", "Dnes"],
  ["/kalendar", "Kalendář"],
  ["/vzorce", "Vzorce"],
  ["/export", "Pro lékaře"],
  ["/clanky", "Tipy"],
  ["/ucet", "Účet"],
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const admin = isAdmin(user);
  const today = todayPrague();
  const loggedToday = user ? await hasLog(user.id, today).catch(() => true) : true;

  return (
    <html lang="cs">
      <body className="min-h-screen bg-sand text-stone-800 antialiased">
        <header className="border-b border-stone-200 bg-white/80">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
            <Link href="/" className="font-semibold text-clay">
              Endo deník
            </Link>
            <span className="ml-auto flex items-center gap-3 text-sm">
              {user?.name && <span className="hidden text-stone-500 sm:inline">{user.name}</span>}
              {user ? <SignOutButton /> : <Link href="/auth/sign-in">Přihlásit</Link>}
            </span>
          </div>
          {user && (
            <nav className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-2 pb-2 text-sm">
              {[...NAV, ...(admin ? [["/admin", "Správa"]] : [])].map(([href, label]) => (
                <Link key={href} href={href} className="rounded-full px-3 py-1 whitespace-nowrap text-stone-600 hover:bg-stone-100">
                  {label}
                </Link>
              ))}
            </nav>
          )}
        </header>
        {user && <DailyReminder today={today} loggedToday={loggedToday} />}
        <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>
        <footer className="mx-auto max-w-3xl px-4 pb-20 text-xs text-stone-500">
          Informační obsah, nenahrazuje lékařskou péči. Vzorce jsou z tvých osobních záznamů, nejde o diagnózu.{" "}
          <Link href="/o-demu" className="underline">
            O tomto demu
          </Link>
        </footer>
        <FeedbackButton />
      </body>
    </html>
  );
}
