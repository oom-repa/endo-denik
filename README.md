# Endo deník

Deník pro ženy s endometriózou: denní záznam bolesti, symptomů a spouštěčů (do minuty na mobilu), kalendář obarvený podle bolesti, popisné vzorce (bolest podle dne cyklu, korelace spouštěčů), PDF pro lékaře a ozdrojované tipy. Appka neradí léčbu.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, recharts, pdf-lib; Neon Postgres + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Hosting Vercel (`fra1`), záložně `Dockerfile`.

> **Citlivá data.** Jde o zdravotní údaje. Demo (Vercel Hobby + Neon Free) je jen pro fiktivní data, ne pro skutečné uživatelky. Každý dotaz na deník filtruje podle přihlášené uživatelky (`lib/logs.ts`); test `tests/access.test.ts` ověřuje, že se cizí uživatelka k záznamům nedostane.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Endometrióza postihuje zhruba každou desátou ženu a k diagnóze se čeká roky. Ženy hledají, co potíže zhoršuje a co pomáhá, a lékaři těžko popisují průběh. Obecné menstruační appky nestačí a specializované jsou v angličtině.

### Pro koho
Ženy s endometriózou. Appka vzniká spolu s pacientkou, která je první uživatelkou a spravuje obsah.

### Co má appka dělat
- Denní záznam do minuty: bolest 0–10 a kde, symptomy, cyklus (den se počítá sám, tlačítko „začala menstruace“), možné spouštěče (jídlo, aktivita, stres, spánek), léky a jestli pomohly, poznámka. Jeden záznam na den; „dnes bez potíží“ jedním klikem.
- Kalendář obarvený podle bolesti s vyznačenou menstruací.
- Vzorce jsou hlavní hodnota: bolest v čase, průměrná bolest podle dne cyklu, četnost symptomů a jednoduchá souvislost spouštěčů řečená větou včetně počtu pozorování.
- PDF pro lékaře za období: graf, kalendář, hlavní symptomy, dny se silnou bolestí, léky.
- Články s tipy v kategoriích (strava, pohyb, spánek, komunikace s lékařem, mýty), každý s povinnými zdroji; spravuje je správkyně.
- Soukromí: každá vidí jen svá data, export dat, smazání účtu se vším.
- Všude upozornění, že jde o informace a osobní data, ne diagnózu ani léčbu.

### Co záměrně není v rozsahu
- Předpovědi a „hlídač“ vzplanutí (další fáze, teď jen popisné vzorce), e-mailová a push oznámení (denní připomínka zatím jen v appce a jako oznámení otevřeného prohlížeče), komunita a sdílení, napojení na lékaře a nositelnou elektroniku, platby, diagnostická tvrzení.

### Hotovo, když
1. Denní záznam vyplním na mobilu do minuty; kalendář se barví podle bolesti.
2. Graf bolesti podle dne cyklu ukazuje vzorec; souvislosti spouštěčů jsou srozumitelné věty s počtem pozorování.
3. Vyexportuju PDF pro lékaře za 90 dní.
4. Články mají zdroje, všude jsou upozornění a cizí data nikdy nevidím.

### Kde je potenciál a co má prototyp ověřit
- Jako appka pro jednotlivé ženy komerčně slabé: malý trh, nízká ochota platit, velcí hráči mají náskok.
- Reálnější cesta je přes gynekologické ambulance a centra endometriózy, které by nástroj platily pro své pacientky (příprava na konzultaci šetří čas lékaře). V Německu existuje appka hrazená pojišťovnami; u nás taková cesta zatím není.
- Česká mezera je obsah a cesta pacientky českým systémem, tedy hlavně obsahový a komunitní projekt. Doporučení z analýz: začít obsahem a publikem, appka až potom.
- Ověřit: vydrží uživatelka zapisovat? Přinese jí přehled vzorců a výstup pro lékaře něco?

### Rizika a hranice
- Appka neradí léčbu. Deník je nízké riziko, rady a předpovědi jsou regulovaná oblast.
- Obsah musí být podložený zdroji a ideálně garantovaný lékařem; je to trvalý závazek.
- Zdravotní údaje: na demu jen vymyšlená data, bezplatné tarify hostingu nejsou pro skutečné uživatelky.
- Vzhled klidný a respektující, bez růžových klišé.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Demo

Stejný popis je v appce na stránce **O tomto demu** (`/o-demu`, odkaz z přihlašovací stránky, úvodu i z patičky po přihlášení; `app/o-demu/page.tsx`).

**K čemu appka slouží.** Deník pro ženy s endometriózou: za minutu denně zapíše bolest, symptomy a možné spouštěče, appka ukáže vzorce (např. bolest podle dne cyklu) a připraví PDF pro lékaře. Neradí léčbu.

**Role.** *Uživatelka* (`uzivatelka.jana`) – deník, kalendář, vzorce, PDF, články. *Provozovatel* (`provozovatel`) – správa článků se zdroji. Heslo vždy `demo`, na přihlašovací stránce tlačítka „Vyzkoušet jako …“.

**Co opravdu funguje.** Přihlášení a oddělená data (každý vidí jen svůj deník), tlačítko „Přegenerovat demo data“ (Správa, O tomto demu), denní záznam včetně „Dnes bez potíží“, kalendář podle bolesti, vzorce počítané z uložených záznamů, PDF pro lékaře, správa a publikace článků, denní připomínka zápisu (pruh v appce + oznámení prohlížeče), export dat (JSON, CSV) a smazání účtu, zpětná vazba z každé stránky.

**Co je simulované nebo chybí.** Všechna data jsou vymyšlená (deník Jany za 90 dní, 4 týdny historie pro každý nový účet). Demo účty mají pevnou roli a společné heslo; registrace jen pro povolené adresy. Články jsou ukázkové, nekontroloval je lékař. Oznámení připomínky chodí jen při otevřené appce (stačí na pozadí), bez e-mailu a push; nastavení platí pro prohlížeč. Chybí předpovědi a hlídač vzplanutí, komunita, napojení na lékaře a nositelnou elektroniku, platby.

**Ukázka za pět minut.**
1. Přihlašovací stránka → „Vyzkoušet jako Uživatelka Jana“.
2. Dnes: vyplnit a uložit záznam → kalendář obarvený podle bolesti.
3. Vzorce: bolest podle dne cyklu a věta o mléčných výrobcích s počtem pozorování.
4. Pro lékaře: stáhnout PDF za 90 dní.
5. Odhlásit, „Vyzkoušet jako Provozovatel“ → Správa: článek se zdroji a koncept.

## Struktura

- `app/zaznam/[datum]` – denní záznam (`components/log-form.tsx`), `app/kalendar`, `app/vzorce`, `app/export` + `app/api/export/pdf`, `app/clanky`, `app/admin` (správa článků), `app/ucet` (export JSON/CSV, smazání účtu)
- Správa článků (`/admin`) jen pro e-maily v env `ADMIN_EMAILS` (čárkami oddělené); smazání účtu maže data i `neon_auth."user"` v jedné transakci, protože Neon Auth samoobslužné `deleteUser` nenabízí (404).
- Denní připomínka (`/ucet`): zapnutí a čas se ukládají v prohlížeči (`lib/reminder.ts`, `lib/reminder-client.ts`). Po zvoleném čase, dokud chybí dnešní záznam, ukazuje layout pruh s odkazem a „Dnes bez potíží“ (`components/daily-reminder.tsx`); s povolenými oznámeními přijde ve zvolený čas oznámení prohlížeče přes `public/sw.js` (klik otevře dnešní záznam). Push se zavřenou appkou by potřeboval VAPID klíče a plánovač.
- `app/actions.ts` – server actions (uložení záznamu, „dnes bez potíží“, článek, smazání účtu)
- `lib/logs.ts` – veškerý přístup k deníku (vždy podle `userId`); `lib/patterns.ts` – vzorce a korelace (čisté funkce); `lib/pdf.ts` – PDF pro lékaře; `lib/options.ts` – číselníky a barvy bolesti
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `lib/demo-seed.mjs` – výchozí demo data: 90 dní fiktivního deníku k dnešku + 4 články a 1 koncept (automaticky při buildu přes `scripts/demo-setup.mjs`) a jejich úplná obnova `resetDemoData`
- Zpětná vazba: plovoucí tlačítko na každé stránce (`components/feedback.tsx`) a otázky ve správnou chvíli (po 7. dni se záznamem v kalendáři po uložení, palec u zjištění ve Vzorcích, „Bylo to užitečné?“ u článku). `app/api/feedback` uloží hlášení do tabulky `feedback` a s env `FEEDBACK_GITHUB_TOKEN` založí issue v `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `endo-denik`. Přikládá se stránka, verze, prohlížeč, okno, poslední chyba z konzole, účet a role a `?od=jmeno` (cookie); záznamy z deníku nikdy (`lib/feedback.ts`).
- `tests/` – `node --test` (vzorce; oprávnění jen s `DATABASE_URL`)

Vyzkoušení bez registrace: na přihlašovací stránce tlačítka „Vyzkoušet jako …“, nebo ručně (heslo vždy `demo`):

| Jméno | Role v appce |
|---|---|
| `uzivatelka.jana` | uživatelka Jana Nováková (deník se 3 měsíci záznamů, vzorce, PDF) |
| `provozovatel` | provozovatel, správa obsahu (správa článků `/admin`) |

Starší `demo1` (= `uzivatelka.jana`), `demo2` a `demo` (= `provozovatel`) fungují dál jako skryté aliasy, na stránce se neukazují. Server jméno přeloží na technický e-mail (`<jméno>@endo-denik-demo.cz`, uživatel ho nevidí) a heslo z env `DEMO_PASSWORD` (`lib/demo-account.ts`, seznam účtů, aliasů a zobrazovaných jmen v `lib/demo-accounts.mjs`). Role demo účtů je pevná v kódu, `ADMIN_EMAILS` ji nemění. Zobrazované jméno (hlavička, PDF pro lékaře) se při zakládání účtu srovná podle seznamu. Původní účty `demoN@endo-denik-demo.cz` v databázi zůstávají, nikdo se na ně už nepřihlašuje. Kdo ještě nemá žádný záznam, dostane po přihlášení fiktivní 4 týdny deníku (`lib/demo-data.ts`).

Demo účty i ukázková data vznikají samy, nic se nespouští ručně:
- **Při produkčním buildu** (`vercel-build`: migrace → `scripts/demo-setup.mjs` → `next build`; v Dockeru při startu) se idempotentně založí chybějící demo účty a nahrají výchozí data z `lib/demo-seed.mjs` (deník uživatelky Jany obnovený k dnešku, chybějící články).
- **Přegenerovat demo data**: tlačítko ve Správě (`/admin`) a na stránce O tomto demu (pro demo účty) po potvrzení smaže deníky a menstruace všech demo účtů (`…@endo-denik-demo.cz`), zbytky automatických testů (`user_id` `test-…`) a všechny články a nahraje výchozí sadu znovu včetně demo účtů pro všechny role; data jsou vždy relativně k dnešku. Účty mimo demo a zpětná vazba zůstávají. Z příkazové řádky `npm run db:reset-demo`. Integrační test `tests/access.test.ts` po sobě maže vlastní data.
- **Pojistka při přihlášení**: před přihlášením demo jménem server účet ověří a případně založí (`lib/demo-ensure.ts`).
- Účty se zapisují přímo do schématu `neon_auth` (Neon Auth = Managed Better Auth, uživatelé žijí v naší databázi): `user` s ověřeným e-mailem + `account` typu `credential` s hashem hesla ve formátu Better Auth (scrypt, `lib/demo-provision.mjs`; kompatibilitu hlídá test). Nezávisí to na trusted domains, webhooku `user.before_create` ani na ověřování e-mailu. Když se `DEMO_PASSWORD` změní, heslo účtů se při dalším buildu nebo přihlášení srovná.

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate
npm run db:seed              # demo účty + ukázková data (totéž běží samo při buildu)
npm run db:reset-demo        # smazat demo data a nahrát výchozí sadu znovu (totéž tlačítko ve Správě)
npm run dev
npm test && npm run lint && npm run build
```

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, Node 22, build command `npm run vercel-build` (migrace + build), proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Docker: `docker build -t endo-denik . && docker run -p 3000:3000 --env-file .env.local endo-denik`.
