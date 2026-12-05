-- Endo deník: denní záznamy, spouštěče, léky, menstruace, články.
-- Uživatelky jsou v neon_auth; tady jen user_id (text) bez FK.

CREATE TABLE daily_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  date date NOT NULL,
  pain smallint NOT NULL DEFAULT 0 CHECK (pain BETWEEN 0 AND 10),
  pain_locations text[] NOT NULL DEFAULT '{}',
  symptoms text[] NOT NULL DEFAULT '{}',
  cycle_day smallint,
  period_started boolean NOT NULL DEFAULT false,
  sleep_hours numeric(3, 1),
  note text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);

CREATE TABLE log_triggers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  log_id uuid NOT NULL REFERENCES daily_logs (id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('food', 'activity')),
  tag text NOT NULL
);
CREATE INDEX log_triggers_log_idx ON log_triggers (log_id);

CREATE TABLE log_meds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  log_id uuid NOT NULL REFERENCES daily_logs (id) ON DELETE CASCADE,
  name text NOT NULL,
  helped boolean
);
CREATE INDEX log_meds_log_idx ON log_meds (log_id);

CREATE TABLE periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  start_date date NOT NULL,
  UNIQUE (user_id, start_date)
);

CREATE TABLE articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  body_md text NOT NULL,
  sources text[] NOT NULL CHECK (cardinality(sources) > 0),
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Kdo smí spravovat články (Zuzka / admin). Přidává se skriptem scripts/make-admin.mjs.
CREATE TABLE admins (
  user_id text PRIMARY KEY
);
