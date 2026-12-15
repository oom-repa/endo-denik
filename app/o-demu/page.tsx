import Link from "next/link";
import { ResetDemoButton } from "@/components/reset-demo-button";
import { canResetDemo, currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_LOGIN } from "@/lib/demo-account";

export const metadata = { title: "O tomto demu · Endo deník" };

// Popis dema pro člověka, který ho nestavěl: co appka dělá, jaké má role, co opravdu funguje,
// co je simulované a jak ji za pět minut předvést. Stejný text je v README (sekce „Demo“).
// Veřejná stránka (proxy.ts), odkaz z přihlašovací stránky, úvodu i z patičky po přihlášení.

const WORKS = [
  "Přihlášení a oddělená data: každý účet vidí jen svůj deník (ověřuje to automatický test).",
  "Denní záznam: bolest 0–10 a kde, symptomy, cyklus, spouštěče (jídlo, aktivita, stres, spánek), léky a jestli pomohly, poznámka. Tlačítko „Dnes bez potíží“ uloží den jedním klikem.",
  "Kalendář obarvený podle bolesti s vyznačenou menstruací.",
  "Vzorce: bolest v čase, průměrná bolest podle dne cyklu, četnost symptomů a souvislosti spouštěčů řečené větou s počtem pozorování. Vše se počítá z uložených záznamů.",
  "PDF pro lékaře za zvolené období (graf, kalendář, symptomy, dny se silnou bolestí, léky) – skutečně se vygeneruje a stáhne.",
  "Články s tipy a povinnými zdroji; provozovatel je zakládá, upravuje a publikuje ve Správě.",
  "Denní připomínka zápisu (Účet): po zvoleném čase pruh v appce s odkazem na dnešní záznam a „Dnes bez potíží“; s povolenými oznámeními i oznámení prohlížeče.",
  "Export vlastních dat (JSON, CSV) a smazání účtu se vším.",
  "Tlačítko „Přegenerovat demo data“ (ve Správě a níže na této stránce po přihlášení demo účtem) vrátí demo do výchozího stavu.",
  "Zpětná vazba: plovoucí tlačítko na každé stránce uloží hlášení pro vývojáře i s technickým kontextem stránky.",
];

const SIMULATED = [
  "Všechna data jsou vymyšlená: deník uživatelky Jany (posledních 90 dní) i 4 týdny historie, které dostane každý nový účet, aby bylo hned co ukázat.",
  "Demo účty mají pevnou roli a společné heslo, přihlašují se bez registrace. Registrace vlastního účtu je povolená jen pro vybrané adresy.",
  "Oznámení připomínky přijde jen tehdy, když je appka v prohlížeči otevřená (stačí na pozadí); e-mail ani push se zavřenou appkou zatím nejsou. Nastavení připomínky platí pro daný prohlížeč.",
  "Články jsou ukázkové, zatím je nekontroloval lékař.",
  "Zatím chybí: předpovědi a „hlídač“ vzplanutí, komunita a sdílení, napojení na lékaře a nositelnou elektroniku, platby. Appka záměrně neradí léčbu.",
];

const STEPS = [
  "Na přihlašovací stránce klikněte na „Vyzkoušet jako Uživatelka Jana“.",
  "Na stránce Dnes vyplňte dnešní záznam (bolest, symptomy, spouštěč) a uložte – otevře se kalendář obarvený podle bolesti.",
  "Ve Vzorcích ukažte graf bolesti podle dne cyklu a větu o mléčných výrobcích jako možném spouštěči s počtem pozorování.",
  "V sekci Pro lékaře stáhněte PDF za 90 dní.",
  "Odhlaste se, přihlaste jako Provozovatel a ve Správě ukažte článek se zdroji a rozpracovaný koncept.",
];

export default async function AboutDemoPage() {
  const user = await currentUser();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">O tomto demu</h1>

      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">K čemu appka slouží</h2>
        <p className="text-sm text-stone-700">
          Endo deník je deník pro ženy s endometriózou. Za minutu denně zapíše bolest, symptomy a možné spouštěče,
          appka z toho ukáže vzorce (např. bolest podle dne cyklu) a připraví přehledné PDF, které si vezme k lékaři.
          Appka neradí léčbu, jen sleduje a ukazuje vzorce z vlastních záznamů.
        </p>
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">Role a demo účty</h2>
        <ul className="flex flex-col gap-1 text-sm text-stone-700">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.login}>
              <span className="font-semibold">{a.title}</span> ({a.role}) – {a.description}. Přihlášení{" "}
              <code>{a.login}</code>, heslo <code>{DEMO_PASSWORD_LOGIN}</code>.
            </li>
          ))}
        </ul>
        {!user && (
          <Link href="/auth/sign-in" className="btn-primary self-start">
            Vyzkoušet demo
          </Link>
        )}
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">Co opravdu funguje</h2>
        <ul className="list-disc pl-5 text-sm text-stone-700">
          {WORKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">Co je simulované nebo zatím chybí</h2>
        <ul className="list-disc pl-5 text-sm text-stone-700">
          {SIMULATED.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-semibold">Jak demo předvést za pět minut</h2>
        <ol className="list-decimal pl-5 text-sm text-stone-700">
          {STEPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      {canResetDemo(user) && (
        <section className="card flex flex-col gap-2">
          <h2 className="font-semibold">Vrátit demo do výchozího stavu</h2>
          <p className="text-sm text-stone-600">
            Po ukázce nebo testování smaže všechny změny v demu a nahraje výchozí data s daty k dnešku, včetně demo
            účtů pro všechny role.
          </p>
          <ResetDemoButton />
        </section>
      )}
    </div>
  );
}
