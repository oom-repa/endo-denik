import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { currentUser, isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo-account";
import { APP_LABEL, buildIssue, DEFAULT_FEEDBACK_REPO, normalizeFeedback, type Feedback, type FeedbackMeta } from "@/lib/feedback";
import { feedback as feedbackTable } from "@/lib/schema";
import { GITHUB_TIMEOUT_MS, takeFeedbackSlot } from "@/lib/feedback-limit";

/**
 * Přijme zpětnou vazbu (i od nepřihlášených): uloží ji do tabulky feedback a s FEEDBACK_GITHUB_TOKEN
 * založí issue v soukromém repu se zpětnou vazbou (štítek = název appky). Token zůstává na serveru.
 */
export async function POST(request: Request) {
  const input = normalizeFeedback(await request.json().catch(() => null));
  if (!input) return Response.json({ ok: false }, { status: 400 });

  const user = await currentUser().catch(() => null);
  const limited = await takeFeedbackSlot(db(), request.headers, user?.id);
  if (limited) return Response.json({ ok: false, error: limited }, { status: 429 });
  const od = (await cookies()).get("od")?.value;
  const meta: FeedbackMeta = {
    userEmail: user?.email ?? null,
    userRole: !user ? "nepřihlášená" : isDemoEmail(user.email) ? "demo účet" : isAdmin(user) ? "správkyně" : "uživatelka",
    od: od ? decodeURIComponent(od).slice(0, 100) : null,
  };
  const context = { ...input.context, version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "lokální" };
  const f: Feedback = { ...input, context };

  try {
    const [row] = await db()
      .insert(feedbackTable)
      .values({ ...f, userId: user?.id ?? null, ...meta })
      .returning({ id: feedbackTable.id });
    const url = await createIssue(f, meta);
    if (url) await db().update(feedbackTable).set({ githubIssueUrl: url }).where(eq(feedbackTable.id, row.id));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("feedback", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}

/** Založí issue přes GitHub REST; bez tokenu nebo při chybě vrací null (hlášení zůstane v DB). */
async function createIssue(f: Feedback, meta: FeedbackMeta) {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  const post = (labels: string[]) =>
    fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": APP_LABEL,
      },
      body: JSON.stringify({ ...buildIssue(f, meta), labels }),
    });
  try {
    let res = await post([APP_LABEL]);
    if (res.status === 422) res = await post([]); // štítek nejde použít/založit → aspoň bez něj
    if (!res.ok) {
      console.error("feedback github", res.status);
      return null;
    }
    return ((await res.json()) as { html_url: string }).html_url;
  } catch (error) {
    console.error("feedback github", error);
    return null;
  }
}
