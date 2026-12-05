import assert from "node:assert/strict";
import { test } from "node:test";
import { renderMarkdown } from "../lib/markdown.ts";

test("markdown článku nepustí skript ani javascript: odkaz", () => {
  const html = renderMarkdown(
    'Ahoj <script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n\n[klik](javascript:alert(1)) [zdroj](https://example.org)',
  );
  assert.ok(!html.includes("<script"));
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(html.includes('<a href="https://example.org">zdroj</a>'));
});

test("běžný markdown funguje", () => {
  assert.match(renderMarkdown("# Nadpis\n\n**tučně**"), /<h1>Nadpis<\/h1>[\s\S]*<strong>tučně<\/strong>/);
});
