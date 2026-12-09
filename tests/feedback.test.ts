import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIssue, normalizeFeedback } from "../lib/feedback.ts";

test("prázdné nebo neznámé hlášení se odmítne", () => {
  assert.equal(normalizeFeedback(null), null);
  assert.equal(normalizeFeedback({ kind: "chyba", text: "  " }), null);
  assert.equal(normalizeFeedback({ kind: "spam", text: "ahoj" }), null);
  assert.notEqual(normalizeFeedback({ kind: "otazka", questionId: "x", thumbsUp: false }), null);
});

test("z kontextu projdou jen povolené klíče – nic z deníku", () => {
  const f = normalizeFeedback({
    kind: "dojem",
    text: "Pěkné",
    context: { page: "/vzorce", browser: "Firefox", pain: "8", note: "soukromá poznámka", logs: [{ pain: 9 }] },
  })!;
  assert.deepEqual(f.context, { page: "/vzorce", browser: "Firefox" });
  const { body } = buildIssue(f, { userEmail: null, userRole: "nepřihlášená", od: null });
  assert.doesNotMatch(body, /soukromá poznámka|pain/);
});

test("issue obsahuje typ, hodnocení, kdo a štítek z odkazu", () => {
  const f = normalizeFeedback({
    kind: "otazka",
    questionId: "tyden-zapisovani",
    question: "Co vám deník dal a co v něm chybí?",
    thumbsUp: true,
    who: "Jana",
    context: { page: "/kalendar" },
  })!;
  const { title, body } = buildIssue(f, { userEmail: "demo@endo-denik-demo.cz", userRole: "demo účet", od: "jana" });
  assert.match(title, /^\[endo-denik\] Odpověď na otázku: 👍 Co vám deník dal/);
  assert.match(body, /\| Kdo \(vyplnil\) \| Jana \|/);
  assert.match(body, /\| Odkaz \?od= \| jana \|/);
  assert.match(body, /\| Role \| demo účet \|/);
});
