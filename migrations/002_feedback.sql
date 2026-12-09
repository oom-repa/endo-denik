-- Zpětná vazba z appky (tlačítko „Zpětná vazba“ a otázky ve správnou chvíli).
-- Nikdy neobsahuje záznamy z deníku, jen text od uživatelky a technický kontext.

CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL CHECK (kind IN ('chyba', 'napad', 'dojem', 'otazka')),
  text text,
  who text,
  -- Odpověď na otázku: id otázky, její znění a palec nahoru (true) / dolů (false).
  question_id text,
  question text,
  thumbs_up boolean,
  -- Kdo: přihlášený účet a role (bez FK, uživatelky jsou v neon_auth), štítek z odkazu ?od=jmeno.
  user_id text,
  user_email text,
  user_role text,
  od text,
  -- Technický kontext: adresa stránky, verze, prohlížeč, okno, poslední chyba z konzole.
  context jsonb NOT NULL DEFAULT '{}',
  github_issue_url text
);
CREATE INDEX feedback_created_idx ON feedback (created_at DESC);
