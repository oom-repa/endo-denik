import { currentUser } from "@/lib/auth";
import { exportAll } from "@/lib/logs";

const csvCell = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;

/** Export všech dat přihlášené uživatelky: ?format=json (výchozí) nebo csv. */
export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Nepřihlášena" }, { status: 401 });
  const { logs, periods } = await exportAll(user.id);

  if (new URL(request.url).searchParams.get("format") === "csv") {
    const header = ["datum", "bolest", "lokalizace", "symptomy", "den_cyklu", "zacala_menstruace", "spanek_h", "jidlo", "aktivita", "leky", "poznamka"];
    const rows = logs.map((l) => [
      l.date,
      l.pain,
      l.painLocations.join("|"),
      l.symptoms.join("|"),
      l.cycleDay,
      l.periodStarted ? "ano" : "ne",
      l.sleepHours,
      l.triggers.filter((t) => t.type === "food").map((t) => t.tag).join("|"),
      l.triggers.filter((t) => t.type === "activity").map((t) => t.tag).join("|"),
      l.meds.map((m) => `${m.name}${m.helped === null ? "" : m.helped ? " (pomohlo)" : " (nepomohlo)"}`).join("|"),
      l.note,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    return new Response(`﻿${csv}`, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="endo-denik.csv"' },
    });
  }

  const data = {
    exportedAt: new Date().toISOString(),
    user: { id: user.id, email: user.email, name: user.name },
    periods,
    logs: logs.map((l) => ({ ...l, userId: undefined })),
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="endo-denik.json"' },
  });
}
