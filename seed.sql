-- Fiktivní ukázková data: 60 dní deníku pro demo účet + 4 články se zdroji.
-- Demo účet se nejdřív zaregistruje v appce (demo@endo-denik-demo.cz), pak: npm run db:seed
-- Spuštění znovu demo deník přepíše. Demo účet je zároveň admin (správa článků).
DO $$
DECLARE
  uid text := (SELECT id::text FROM neon_auth."user" WHERE email = 'demo@endo-denik-demo.cz');
  today date := (now() AT TIME ZONE 'Europe/Prague')::date;
  d date;
  cd int;
  pain_f numeric;
  dairy boolean;
  dairy_yesterday boolean := false;
  log uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Nejdřív zaregistruj demo@endo-denik-demo.cz';
  END IF;
  PERFORM setseed(0.42);
  DELETE FROM daily_logs WHERE user_id = uid;
  DELETE FROM periods WHERE user_id = uid;
  INSERT INTO admins (user_id) VALUES (uid) ON CONFLICT DO NOTHING;
  INSERT INTO periods (user_id, start_date)
  VALUES (uid, today - 57), (uid, today - 29), (uid, today - 1);

  FOR i IN REVERSE 59..0 LOOP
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

DELETE FROM articles WHERE title IN (
  'Strava a endometrióza: co víme a co ne',
  'Pohyb, když bolí',
  'Jak se připravit na návštěvu gynekologa',
  'Pět mýtů o endometrióze'
);
INSERT INTO articles (title, category, body_md, sources, published) VALUES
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
ARRAY['https://www.who.int/news-room/fact-sheets/detail/endometriosis', 'https://www.nhs.uk/conditions/endometriosis/'], true);
