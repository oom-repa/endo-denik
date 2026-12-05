import { Marked } from "marked";

// Markdown článků bez raw HTML: HTML v textu se zobrazí jako text a odkazy/obrázky smí jen na http(s),
// mailto nebo relativní adresu. Vložený <script> ani javascript: odkaz tak nic nespustí.

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const safeUrl = (href: string) => /^(https?:|mailto:|\/|#)/i.test(href.trim());

const marked = new Marked({
  renderer: {
    html: ({ text }) => escapeHtml(text),
    link(token) {
      return safeUrl(token.href) ? false : this.parser.parseInline(token.tokens);
    },
    image: ({ href, text }) => (safeUrl(href) ? false : escapeHtml(text)),
  },
});

export function renderMarkdown(md: string) {
  return marked.parse(md, { async: false });
}
