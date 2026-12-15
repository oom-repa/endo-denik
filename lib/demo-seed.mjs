// Výchozí sada demo dat (dřív seed.sql) a její obnova. Čistý JS, aby šel načíst v build skriptu
// (scripts/demo-setup.mjs), v Dockeru i v Next.js (tlačítko „Přegenerovat demo data“, app/actions.ts).
// SQL je přímo v modulu, aby se dostalo i do serverless funkce na Vercelu (soubor .sql by se nepřibalil).
import { DEMO_ACCOUNTS } from "./demo-accounts.mjs";
import { ensureDemoAccounts } from "./demo-provision.mjs";

/** Doména technických e-mailů demo účtů (včetně starších demoN@…). */
export const DEMO_EMAIL_DOMAIN = "@endo-denik-demo.cz";

/**
 * Výchozí data. Idempotentní: deník uživatelky Jany se obnoví k dnešku (data relativně k dnešnímu dni),
 * chybějící články se doplní podle názvu.
 */
export const SEED_SQL = `
-- Fiktivní ukázková data: 90 dní deníku pro uživatelku Janu (uzivatelka.jana), 4 publikované články se zdroji
-- a rozpracovaný koncept pro provozovatele (provozovatel).
-- Spouští se automaticky při produkčním buildu po migracích (scripts/demo-setup.mjs), který předtím
-- založí demo účty. Idempotentní: deník Jany se obnoví k dnešku, chybějící články se doplní.
-- Role demo účtů je pevná (lib/demo-accounts.mjs), ostatní adminy určuje env ADMIN_EMAILS.
-- Provozovatel dostane vlastní ukázkový deník po prvním otevření stránky Dnes (lib/demo-data.ts).
DO $$
DECLARE
  uid text := (SELECT id::text FROM neon_auth."user" WHERE email = 'uzivatelka.jana@endo-denik-demo.cz');
  today date := (now() AT TIME ZONE 'Europe/Prague')::date;
  d date;
  cd int;
  pain_f numeric;
  dairy boolean;
  dairy_yesterday boolean := false;
  log uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE NOTICE 'Demo účet uzivatelka.jana@endo-denik-demo.cz neexistuje, deník přeskakuji';
    RETURN;
  END IF;
  PERFORM setseed(0.42);
  DELETE FROM daily_logs WHERE user_id = uid;
  DELETE FROM periods WHERE user_id = uid;
  INSERT INTO periods (user_id, start_date)
  VALUES (uid, today - 85), (uid, today - 57), (uid, today - 29), (uid, today - 1);

  FOR i IN REVERSE 89..0 LOOP
    d := today - i;
    cd := (SELECT d - max(start_date) + 1 FROM periods WHERE user_id = uid AND start_date <= d);
    dairy := random() < 0.3;
    -- Bolest: vyšší první 3 dny cyklu, mírně kolem ovulace, po mléčných výrobcích o ~2 víc.
    pain_f := 1 + random() * 1.5
      + CASE WHEN cd BETWEEN 1 AND 3 THEN 5 WHEN cd BETWEEN 13 AND 15 THEN 2 WHEN cd >= 27 THEN 1.5 ELSE 0 END
      + CASE WHEN dairy OR dairy_yesterday THEN 2 ELSE 0 END;
    IF random() < 0.1 THEN CONTINUE; END IF; -- občas den nevyplněn
    INSERT INTO daily_logs (user_id, date, pain, pain_locations, symptoms, period_started, sleep_hours, note)
    VALUES (
      uid, d, least(10, round(pain_f)),
      CASE WHEN cd BETWEEN 1 AND 3 THEN ARRAY['podbrisek', 'menstruace', 'zada']
           WHEN cd BETWEEN 13 AND 15 THEN ARRAY['panev', 'ovulace']
           WHEN pain_f >= 3 THEN ARRAY['podbrisek'] ELSE '{}' END,
      CASE WHEN cd BETWEEN 1 AND 3 THEN ARRAY['krece', 'silne_krvaceni', 'unava']
           WHEN pain_f >= 4 THEN ARRAY['nadymani', 'unava']
           WHEN random() < 0.3 THEN ARRAY['unava'] ELSE '{}' END,
      coalesce(cd = 1, false),
      round((5.5 + random() * 3)::numeric * 2) / 2,
      CASE WHEN cd = 1 THEN 'Ráno silné křeče, odpoledne lepší.' WHEN pain_f >= 7 THEN 'Musela jsem odejít z práce dřív.' END
    ) RETURNING id INTO log;
    IF dairy THEN INSERT INTO log_triggers (log_id, type, tag) VALUES (log, 'food', 'mlecne'); END IF;
    IF random() < 0.5 THEN INSERT INTO log_triggers (log_id, type, tag) VALUES (log, 'food', 'kava'); END IF;
    IF random() < 0.3 THEN INSERT INTO log_triggers (log_id, type, tag) VALUES (log, 'activity', 'sport'); END IF;
    IF random() < 0.25 THEN INSERT INTO log_triggers (log_id, type, tag) VALUES (log, 'activity', 'stres'); END IF;
    IF pain_f >= 5 THEN
      INSERT INTO log_meds (log_id, name, helped) VALUES (log, 'Ibuprofen', random() < 0.7);
      IF random() < 0.5 THEN INSERT INTO log_meds (log_id, name, helped) VALUES (log, 'Termofor', true); END IF;
    END IF;
    dairy_yesterday := dairy;
  END LOOP;

  UPDATE daily_logs l SET cycle_day = (
    SELECT l.date - max(p.start_date) + 1 FROM periods p WHERE p.user_id = l.user_id AND p.start_date <= l.date
  ) WHERE l.user_id = uid;
END $$;

-- Články se jen doplní, pokud chybí (podle názvu); úpravy ve správě se nepřepíšou.
INSERT INTO articles (title, category, body_md, sources, published)
SELECT * FROM (VALUES
('Strava a endometrióza: co víme a co ne', 'strava',
'Mnoho žen pozoruje, že některá jídla jejich potíže zhoršují. **Výzkum zatím nepotvrdil žádnou univerzální „endo dietu“.**

## Co můžeš zkusit
- Sleduj v deníku jídla, která tě zajímají (např. mléčné výrobky, lepek, kávu).
- Po několika týdnech se podívej do **Vzorců**, jestli se u tebe něco opakuje.
- Velké změny jídelníčku konzultuj s lékařem nebo nutričním terapeutem.

Tvoje pozorování jsou osobní a nemusí platit pro ostatní.',
ARRAY['https://www.eshre.eu/Guidelines-and-Legal/Guidelines/Endometriosis', 'https://www.nhs.uk/conditions/endometriosis/'], true),
('Pohyb, když bolí', 'pohyb',
'Pravidelný pohyb celkově podporuje zdraví. Při endometrióze je ale důležité poslouchat své tělo.

## Tipy
- Ve dnech s menší bolestí zkus lehký pohyb – chůzi, jógu, plavání.
- Ve dnech s velkou bolestí je v pořádku odpočívat.
- Zapisuj si sport jako spouštěč a sleduj, jak na něj reaguješ.',
ARRAY['https://www.who.int/news-room/fact-sheets/detail/endometriosis', 'https://www.nhs.uk/conditions/endometriosis/'], true),
('Jak se připravit na návštěvu gynekologa', 'lekar',
'Krátká návštěva u lékaře se snáz využije, když máš podklady.

## Vezmi si s sebou
1. **PDF z Endo deníku** za poslední 3 měsíce (sekce Pro lékaře).
2. Seznam léků, které užíváš, a co ti pomáhá.
3. Tři nejdůležitější otázky, na které chceš odpověď.

Nestyď se popsat bolest přesně – i při styku nebo vyprazdňování. Je to důležitá informace.',
ARRAY['https://www.nice.org.uk/guidance/ng73', 'https://www.eshre.eu/Guidelines-and-Legal/Guidelines/Endometriosis'], true),
('Pět mýtů o endometrióze', 'myty',
'## Mýtus 1: Silná menstruační bolest je normální
Bolest, která omezuje běžný život, stojí za to probrat s lékařem.

## Mýtus 2: Endometrióza postihuje jen starší ženy
Příznaky mohou začít už v dospívání.

## Mýtus 3: Těhotenství endometriózu vyléčí
Nevyléčí; příznaky se mohou během těhotenství změnit, ale nemoc nemizí.

## Mýtus 4: Hysterektomie je vždy řešení
Není univerzálním řešením a o léčbě se rozhoduje individuálně s lékařem.

## Mýtus 5: Endometrióza je vzácná
Podle WHO postihuje zhruba 10 % žen v reprodukčním věku.',
ARRAY['https://www.who.int/news-room/fact-sheets/detail/endometriosis', 'https://www.nhs.uk/conditions/endometriosis/'], true),
-- Koncept pro provozovatele (nepublikovaný, uživatelky ho nevidí).
('Spánek a bolest', 'spanek',
'Bolest a špatný spánek se často navzájem zhoršují.

## Co si všímat
- Kolik hodin spíš ve dnech s větší bolestí (zapisuje se v deníku).
- Jestli se ti po horší noci bolest druhý den zvyšuje.

_Rozpracováno: doplnit tipy a ověřit zdroje._',
ARRAY['https://www.nhs.uk/conditions/endometriosis/'], false)
) AS v (title, category, body_md, sources, published)
WHERE NOT EXISTS (SELECT 1 FROM articles a WHERE a.title = v.title);
`;

/**
 * „Přegenerovat demo data“: smaže všechna demo data a nahraje výchozí sadu znovu.
 * Maže deníky, menstruace a nastavení všech demo účtů (e-mail na @endo-denik-demo.cz), zbytky
 * automatických testů (user_id „test-…“) a všechny články (vrátí se ukázkové). Uživatelské účty mimo demo
 * a zpětnou vazbu nechává. Demo účty pro všechny role se založí nebo srovnají (jméno, heslo).
 * Deník provozovatele a dalších účtů vznikne znovu při příštím otevření stránky Dnes (lib/demo-data.ts).
 * `client` je připojený pg.Client / PoolClient.
 */
export async function resetDemoData(client, password) {
  if (!password) throw new Error("Chybí DEMO_PASSWORD");
  await ensureDemoAccounts(client, password);
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('demo-reset'))");
    const { rows } = await client.query(
      `SELECT id::text AS id FROM neon_auth."user" WHERE lower(email) LIKE '%' || $1 OR lower(email) = ANY($2)`,
      [DEMO_EMAIL_DOMAIN, DEMO_ACCOUNTS.map((a) => a.email)],
    );
    const ids = rows.map((r) => r.id);
    for (const table of RESET_USER_TABLES) {
      if (await tableExists(client, table)) {
        await client.query(`DELETE FROM ${table} WHERE user_id = ANY($1) OR user_id LIKE 'test-%'`, [ids]);
      }
    }
    await client.query("DELETE FROM articles");
    await client.query(SEED_SQL);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

/** Tabulky s daty jednotlivých uživatelů (spouštěče a léky se mažou kaskádou s denními záznamy). */
const RESET_USER_TABLES = ["daily_logs", "periods"];

async function tableExists(client, table) {
  const { rows } = await client.query("SELECT to_regclass($1) IS NOT NULL AS ok", [`public.${table}`]);
  return rows[0].ok;
}
