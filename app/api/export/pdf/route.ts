import { currentUser } from "@/lib/auth";
import { isDate, todayPrague } from "@/lib/dates";
import { listLogs, listPeriodStarts } from "@/lib/logs";
import { buildDoctorPdf, defaultRange } from "@/lib/pdf";

/** PDF pro lékaře za období ?od=YYYY-MM-DD&do=YYYY-MM-DD (výchozí posledních 90 dní). */
export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Nepřihlášena" }, { status: 401 });

  const params = new URL(request.url).searchParams;
  const range = defaultRange(todayPrague());
  const from = isDate(params.get("od") ?? "") ? params.get("od")! : range.from;
  const to = isDate(params.get("do") ?? "") ? params.get("do")! : range.to;

  const [logs, periodStarts] = await Promise.all([listLogs(user.id, from, to), listPeriodStarts(user.id)]);
  const pdf = await buildDoctorPdf({ name: user.name || user.email, from, to, logs, periodStarts });
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="endo-denik-${from}-${to}.pdf"`,
    },
  });
}
