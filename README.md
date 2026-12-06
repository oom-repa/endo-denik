# Endo deník

Deník pro ženy s endometriózou: denní záznam bolesti, symptomů a spouštěčů (do minuty na mobilu), kalendář obarvený podle bolesti, popisné vzorce (bolest podle dne cyklu, korelace spouštěčů), PDF pro lékaře a ozdrojované tipy. Appka neradí léčbu. Zadání: https://trello.com/c/CmAUjDKq

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, recharts, pdf-lib; Neon Postgres + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Hosting Vercel (`fra1`), záložně `Dockerfile`.

> **Citlivá data.** Jde o zdravotní údaje. Demo (Vercel Hobby + Neon Free) je jen pro fiktivní data, ne pro skutečné uživatelky. Každý dotaz na deník filtruje podle přihlášené uživatelky (`lib/logs.ts`); test `tests/access.test.ts` ověřuje, že se cizí uživatelka k záznamům nedostane.

## Struktura

- `app/zaznam/[datum]` – denní záznam (`components/log-form.tsx`), `app/kalendar`, `app/vzorce`, `app/export` + `app/api/export/pdf`, `app/clanky`, `app/admin` (správa článků), `app/ucet` (export JSON/CSV, smazání účtu)
- Správa článků (`/admin`) jen pro e-maily v env `ADMIN_EMAILS` (čárkami oddělené); smazání účtu maže data i `neon_auth."user"` v jedné transakci, protože Neon Auth samoobslužné `deleteUser` nenabízí (404).
- `app/actions.ts` – server actions (uložení záznamu, „dnes bez potíží“, článek, smazání účtu)
- `lib/logs.ts` – veškerý přístup k deníku (vždy podle `userId`); `lib/patterns.ts` – vzorce a korelace (čisté funkce); `lib/pdf.ts` – PDF pro lékaře; `lib/options.ts` – číselníky a barvy bolesti
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `seed.sql` – 60 dní fiktivních dat + 4 články
- `tests/` – `node --test` (vzorce; oprávnění jen s `DATABASE_URL`)

Vyzkoušení: na přihlašovací stránce jméno `demo` a heslo `demo` – server je přeloží na demo účet `demo@endo-denik-demo.cz` s fiktivními daty (`lib/demo-account.ts`), jeho heslo je v env `DEMO_PASSWORD`. Kdo ještě nemá žádný záznam, dostane po přihlášení fiktivní 4 týdny deníku (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate
npm run dev                  # zaregistruj demo@endo-denik-demo.cz
npm run db:seed              # ukázková data pro demo účet
npm test && npm run lint && npm run build
```

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, Node 22, build command `npm run vercel-build` (migrace + build), proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Docker: `docker build -t endo-denik . && docker run -p 3000:3000 --env-file .env.local endo-denik`.
