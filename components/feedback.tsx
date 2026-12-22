"use client";

import { useEffect, useRef, useState } from "react";
import { FEEDBACK_KINDS, type FeedbackKind } from "@/lib/feedback";

// Zpětná vazba v prohlížeči. Posílá jen text od uživatelky a technický kontext (stránka, prohlížeč,
// okno, poslední chyba z konzole) – nikdy obsah deníku. Účet, roli a verzi doplní server.

let lastError: string | null = null;

function context() {
  return {
    page: window.location.pathname + window.location.search,
    browser: navigator.userAgent,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    ...(lastError ? { lastError } : {}),
  };
}

type Payload = {
  kind: FeedbackKind;
  text?: string;
  who?: string;
  questionId?: string;
  question?: string;
  thumbsUp?: boolean;
};

const SEND_ERROR = "Odeslání se nepovedlo, zkuste to prosím znovu.";

async function sendFeedback(payload: Payload): Promise<string | null> {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, context: context() }),
  });
  return res.ok ? null : ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? SEND_ERROR;
}

/** Zachytávání poslední chyby z konzole a uložení `?od=jmeno` do cookie. */
function useFeedbackSetup() {
  useEffect(() => {
    const od = new URLSearchParams(window.location.search).get("od");
    if (od) document.cookie = `od=${encodeURIComponent(od.slice(0, 100))}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

    const remember = (message: unknown) => {
      lastError = String(message instanceof Error ? message.message : message).slice(0, 500);
    };
    const onError = (e: ErrorEvent) => remember(e.message);
    const onRejection = (e: PromiseRejectionEvent) => remember(e.reason);
    const original = console.error;
    console.error = (...args: unknown[]) => {
      remember(args.map((a) => (a instanceof Error ? a.message : String(a))).join(" "));
      original(...args);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      console.error = original;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
}

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: (e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
};

/** Tlačítko diktování (Web Speech API); v prohlížečích bez podpory se nezobrazí. */
function DictateButton({ onText }: { onText: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- podpora se zjistí až v prohlížeči
    setSupported(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);
  if (!supported) return null;

  function toggle() {
    if (listening) return rec.current?.stop();
    const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition)!;
    const r = new Ctor();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  }

  return (
    <button type="button" onClick={toggle} className="btn" aria-pressed={listening}>
      {listening ? "⏹ Zastavit diktování" : "🎤 Diktovat"}
    </button>
  );
}

/** Plovoucí tlačítko „Zpětná vazba“ na každé stránce (i pro nepřihlášené). */
export function FeedbackButton() {
  useFeedbackSetup();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>("chyba");
  const [text, setText] = useState("");
  const [who, setWho] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const failed = await sendFeedback({ kind, text, who });
    setError(failed ?? "");
    setState(failed ? "error" : "sent");
    if (!failed) setText("");
  }

  if (!open) {
    return (
      <button
        onClick={() => {
          setOpen(true);
          setState("idle");
        }}
        className="fixed right-4 bottom-4 z-40 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 shadow-md hover:bg-stone-50"
      >
        Zpětná vazba
      </button>
    );
  }

  return (
    <div className="fixed right-4 bottom-4 z-40 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-stone-200 bg-white p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Zpětná vazba</h2>
        <button onClick={() => setOpen(false)} className="text-stone-500 hover:text-stone-900" aria-label="Zavřít">
          ✕
        </button>
      </div>
      {state === "sent" ? (
        <p className="text-sm text-sage">Děkujeme, zpráva odešla.</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            {(["chyba", "napad", "dojem"] as const).map((k) => (
              <label key={k} className="chip">
                <input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
                {FEEDBACK_KINDS[k]}
              </label>
            ))}
          </div>
          <textarea
            className="input min-h-24"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Co nefunguje, co chybí, jak to na vás působí…"
            required
          />
          <DictateButton onText={(t) => setText((prev) => (prev ? `${prev} ${t}` : t))} />
          <input className="input" value={who} onChange={(e) => setWho(e.target.value)} placeholder="Kdo jste (nepovinné)" />
          <p className="text-xs text-stone-500">
            Přiložíme adresu stránky, prohlížeč a případnou chybu. Záznamy z deníku nikdy.
          </p>
          {state === "error" && <p className="text-sm text-clay">{error}</p>}
          <button className="btn-primary" disabled={state === "sending" || !text.trim()}>
            {state === "sending" ? "Odesílám…" : "Odeslat"}
          </button>
        </form>
      )}
    </div>
  );
}

/** Palec nahoru / dolů a nepovinná věta. Po odpovědi poděkuje. */
function Thumbs({ id, question, compact, onAnswer }: { id: string; question: string; compact?: boolean; onAnswer?: () => void }) {
  const [thumbsUp, setThumbsUp] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);

  // Palec se odešle hned (hodnocení se neztratí), nepovinná věta pak jako doplnění s týmž hodnocením.
  async function send(value: boolean, note?: string) {
    if (note !== undefined && !note.trim()) return setSent(true);
    const failed = await sendFeedback({ kind: "otazka", questionId: id, question, thumbsUp: value, text: note });
    if (!failed && note !== undefined) setSent(true);
  }

  if (sent) return <p className="text-sm text-sage">Děkujeme.</p>;
  const thumb = (value: boolean) => (
    <button
      type="button"
      onClick={() => {
        setThumbsUp(value);
        send(value);
        onAnswer?.();
      }}
      aria-pressed={thumbsUp === value}
      aria-label={value ? "Ano" : "Ne"}
      className={`rounded-full border px-2 py-0.5 ${thumbsUp === value ? "border-sage bg-sage/15" : "border-stone-200 hover:bg-stone-50"} ${compact ? "text-xs" : "text-base"}`}
    >
      {value ? "👍" : "👎"}
    </button>
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className={compact ? "text-xs text-stone-500" : "text-sm font-medium"}>{question}</span>
        {thumb(true)}
        {thumb(false)}
      </div>
      {thumbsUp !== null && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(thumbsUp!, text);
          }}
        >
          <input className="input text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder="Chcete něco dodat? (nepovinné)" />
          <button className="btn">Odeslat</button>
        </form>
      )}
    </div>
  );
}

/** Drobné hodnocení u zjištění nebo článku (vždy viditelné). */
export function InlineThumbs({ id, question }: { id: string; question: string }) {
  return <Thumbs id={id} question={question} compact />;
}

/**
 * Jedna otázka ve správnou chvíli: nejvýš jednou za návštěvu (sessionStorage), jde zavřít;
 * po odpovědi se už neptá vůbec (localStorage).
 */
export function FeedbackQuestion({ id, question }: { id: string; question: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const key = `feedback:${id}`;
    if (localStorage.getItem(key) || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "shown");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- úložiště je jen v prohlížeči
    setVisible(true);
  }, [id]);
  if (!visible) return null;

  return (
    <div className="card mb-4 flex flex-col gap-2 border-sage/40">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-stone-500 uppercase">Krátká otázka</p>
        <button onClick={() => setVisible(false)} className="text-stone-500 hover:text-stone-900" aria-label="Zavřít">
          ✕
        </button>
      </div>
      <Thumbs id={id} question={question} onAnswer={() => localStorage.setItem(`feedback:${id}`, "answered")} />
    </div>
  );
}
