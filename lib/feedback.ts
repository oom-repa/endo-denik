// Zpětná vazba: čisté funkce (normalizace vstupu a text issue). Ukládání a odeslání je v app/api/feedback.
// Zásada: do hlášení nikdy nejdou záznamy z deníku. Prohlížeč posílá jen text od uživatelky a technický
// kontext z pevného seznamu klíčů (CONTEXT_KEYS); účet a role doplní server ze sezení.

export const FEEDBACK_KINDS = { chyba: "Chyba", napad: "Nápad", dojem: "Dojem", otazka: "Odpověď na otázku" } as const;
export type FeedbackKind = keyof typeof FEEDBACK_KINDS;

/** Jediné klíče kontextu, které se přikládají (vše ostatní z prohlížeče se zahodí). */
export const CONTEXT_KEYS = ["page", "version", "browser", "viewport", "lastError"] as const;

export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";
export const APP_LABEL = "endo-denik";

export type Feedback = {
  kind: FeedbackKind;
  text: string | null;
  who: string | null;
  questionId: string | null;
  question: string | null;
  thumbsUp: boolean | null;
  context: Record<string, string>;
};

export type FeedbackMeta = { userEmail: string | null; userRole: string | null; od: string | null };

const str = (value: unknown, max: number) => {
  const s = typeof value === "string" ? value.trim().slice(0, max) : "";
  return s || null;
};

/** Ověří a ořízne vstup z prohlížeče; vrací null, když hlášení nedává smysl (prázdné). */
export function normalizeFeedback(input: unknown): Feedback | null {
  const raw = (input ?? {}) as Record<string, unknown>;
  const kind = String(raw.kind) as FeedbackKind;
  if (!(kind in FEEDBACK_KINDS)) return null;
  const rawContext = (raw.context ?? {}) as Record<string, unknown>;
  const context: Record<string, string> = {};
  for (const key of CONTEXT_KEYS) {
    const value = str(rawContext[key], 500);
    if (value) context[key] = value;
  }
  const feedback: Feedback = {
    kind,
    text: str(raw.text, 5000),
    who: str(raw.who, 200),
    questionId: str(raw.questionId, 100),
    question: str(raw.question, 300),
    thumbsUp: typeof raw.thumbsUp === "boolean" ? raw.thumbsUp : null,
    context,
  };
  if (kind === "otazka" ? feedback.thumbsUp === null && !feedback.text : !feedback.text) return null;
  return feedback;
}

/** Název a tělo issue v repu se zpětnou vazbou. */
export function buildIssue(f: Feedback, meta: FeedbackMeta) {
  const summary =
    f.kind === "otazka"
      ? `${f.thumbsUp === true ? "👍" : f.thumbsUp === false ? "👎" : "💬"} ${f.question ?? f.questionId ?? ""}`
      : (f.text ?? "").split("\n")[0];
  const title = `[${APP_LABEL}] ${FEEDBACK_KINDS[f.kind]}: ${summary.length > 70 ? `${summary.slice(0, 70)}…` : summary}`;

  const rows: [string, string | null | undefined][] = [
    ["Typ", FEEDBACK_KINDS[f.kind]],
    ["Otázka", f.question ? `${f.question}${f.questionId ? ` (\`${f.questionId}\`)` : ""}` : null],
    ["Hodnocení", f.thumbsUp === null ? null : f.thumbsUp ? "👍 ano" : "👎 ne"],
    ["Kdo (vyplnil)", f.who],
    ["Odkaz ?od=", meta.od],
    ["Účet", meta.userEmail],
    ["Role", meta.userRole],
    ["Stránka", f.context.page],
    ["Verze", f.context.version],
    ["Prohlížeč", f.context.browser],
    ["Okno", f.context.viewport],
    ["Poslední chyba v konzoli", f.context.lastError],
  ];
  const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  const table = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `| ${k} | ${cell(v!)} |`)
    .join("\n");
  const body = `${f.text ? `${f.text}\n\n` : ""}| | |\n|---|---|\n${table}\n`;
  return { title, body };
}
