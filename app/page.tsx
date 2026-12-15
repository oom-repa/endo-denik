import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { todayPrague } from "@/lib/dates";
import { ensureDemoData } from "@/lib/demo-data";

export default async function Home() {
  const user = await currentUser();
  if (user) {
    await ensureDemoData(user.id);
    redirect(`/zaznam/${todayPrague()}`);
  }

  return (
    <div className="mx-auto max-w-md py-8 text-center">
      <h1 className="text-3xl font-semibold text-stone-900">Endo deník</h1>
      <p className="mt-4 text-stone-600">
        Klidný deník pro ženy s endometriózou. Za minutu zapíšeš bolest, symptomy a spouštěče, uvidíš vlastní vzorce
        a lékaři doneseš přehledné PDF.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/auth/sign-up" className="btn-primary">
          Založit deník
        </Link>
        <Link href="/auth/sign-in" className="btn">
          Přihlásit
        </Link>
      </div>
      <p className="mt-8 text-sm text-stone-500">
        Tvoje záznamy vidíš jen ty. Appka neradí léčbu – sleduje a ukazuje vzorce z tvých dat.
      </p>
      <p className="mt-4 text-sm">
        <Link href="/o-demu" className="text-clay underline">
          O tomto demu
        </Link>
      </p>
    </div>
  );
}
