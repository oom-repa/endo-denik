import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { addDays, addMonths, daysBetween, formatDate, monthGrid, monthName } from "@/lib/dates";
import type { FullLog } from "@/lib/logs";
import { label, PAIN_LOCATIONS, painColor, SYMPTOMS } from "@/lib/options";
import { symptomCounts } from "@/lib/patterns";
import { wrapText } from "@/lib/wrap";

// PDF report pro lékaře za období: souhrn, graf bolesti, kalendář, top symptomy,
// dny s bolestí ≥ 7 a užité léky. Generuje se na serveru knihovnou pdf-lib.

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 50;
const WIDTH = A4[0] - 2 * MARGIN;
const GREY = rgb(0.45, 0.43, 0.4);
const LIGHT = rgb(0.88, 0.86, 0.83);
const CLAY = rgb(0.72, 0.37, 0.28);

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

class Writer {
  page!: PDFPage;
  y = 0;
  constructor(
    private pdf: PDFDocument,
    public font: PDFFont,
    public bold: PDFFont,
  ) {
    this.newPage();
  }

  newPage() {
    this.page = this.pdf.addPage(A4);
    this.y = A4[1] - MARGIN;
  }

  ensure(height: number) {
    if (this.y - height < MARGIN) this.newPage();
  }

  text(text: string, { size = 10, bold = false, indent = 0, color = rgb(0.15, 0.14, 0.13) as RGB } = {}) {
    const font = bold ? this.bold : this.font;
    for (const line of wrapText(text, WIDTH - indent, (s) => font.widthOfTextAtSize(s, size))) {
      this.ensure(size * 1.4);
      this.y -= size * 1.4;
      this.page.drawText(line, { x: MARGIN + indent, y: this.y, size, font, color });
    }
  }

  heading(text: string, needed = 40) {
    this.ensure(needed + 30);
    this.gap(14);
    this.text(text, { size: 13, bold: true });
    this.gap(4);
  }

  gap(height = 8) {
    this.y -= height;
  }
}

export async function buildDoctorPdf(opts: { name: string; from: string; to: string; logs: FullLog[]; periodStarts: string[] }) {
  const { from, to, logs, periodStarts } = opts;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fontDir = path.join(process.cwd(), "fonts");
  const font = await pdf.embedFont(await readFile(path.join(fontDir, "LiberationSans-Regular.ttf")), { subset: true });
  const bold = await pdf.embedFont(await readFile(path.join(fontDir, "LiberationSans-Bold.ttf")), { subset: true });
  pdf.setTitle(`Endo deník – ${formatDate(from)} až ${formatDate(to)}`);
  const w = new Writer(pdf, font, bold);

  // Hlavička a souhrn
  w.text("Endo deník – přehled pro lékaře", { size: 20, bold: true });
  w.text(`${opts.name} · období ${formatDate(from)} – ${formatDate(to)}`, { size: 11, color: GREY });
  w.gap(10);
  const days = daysBetween(from, to) + 1;
  const avgPain = logs.length ? logs.reduce((a, l) => a + l.pain, 0) / logs.length : 0;
  const severe = logs.filter((l) => l.pain >= 7);
  const starts = periodStarts.filter((d) => d >= from && d <= to);
  w.text(`Vyplněno ${logs.length} z ${days} dní · průměrná bolest ${avgPain.toFixed(1).replace(".", ",")} / 10 · dnů s bolestí ≥ 7: ${severe.length}`, { size: 11 });
  w.text(`Začátky menstruace: ${starts.map(formatDate).join(", ") || "nezaznamenány"}`, { size: 11 });
  w.text("Data zapsala pacientka sama do osobního deníku. Nejde o diagnózu.", { size: 9, color: GREY });

  // Graf bolesti v čase
  w.heading("Bolest v čase", 150);
  const chartH = 120;
  const top = w.y;
  const bottom = top - chartH;
  for (let p = 0; p <= 10; p += 2) {
    const y = bottom + (p / 10) * chartH;
    w.page.drawLine({ start: { x: MARGIN + 20, y }, end: { x: MARGIN + WIDTH, y }, thickness: 0.4, color: LIGHT });
    w.page.drawText(String(p), { x: MARGIN, y: y - 3, size: 8, font, color: GREY });
  }
  const xOf = (date: string) => MARGIN + 20 + (daysBetween(from, date) / Math.max(1, days - 1)) * (WIDTH - 20);
  const yOf = (pain: number) => bottom + (pain / 10) * chartH;
  logs.forEach((l, i) => {
    const prev = logs[i - 1];
    if (prev && daysBetween(prev.date, l.date) === 1) {
      w.page.drawLine({ start: { x: xOf(prev.date), y: yOf(prev.pain) }, end: { x: xOf(l.date), y: yOf(l.pain) }, thickness: 1.2, color: CLAY });
    }
    w.page.drawCircle({ x: xOf(l.date), y: yOf(l.pain), size: 1.6, color: CLAY });
  });
  for (const s of starts) w.page.drawText("M", { x: xOf(s) - 3, y: bottom - 11, size: 7, font: bold, color: CLAY });
  w.page.drawText(formatDate(from), { x: MARGIN + 20, y: bottom - 22, size: 8, font, color: GREY });
  const toLabel = formatDate(to);
  w.page.drawText(toLabel, { x: MARGIN + WIDTH - font.widthOfTextAtSize(toLabel, 8), y: bottom - 22, size: 8, font, color: GREY });
  w.y = bottom - 30;

  // Kalendář: měsíce vedle sebe, buňka obarvená podle bolesti, M = začátek menstruace
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const months: string[] = [];
  for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = addMonths(m, 1)) months.push(m);
  const cell = 20;
  const colW = cell * 7 + 18;
  const perRow = Math.floor(WIDTH / colW);
  w.heading("Kalendář bolesti", cell * 7 + 20);
  for (let r = 0; r < months.length; r += perRow) {
    w.ensure(cell * 7 + 20);
    const rowTop = w.y;
    let lowest = rowTop;
    months.slice(r, r + perRow).forEach((month, k) => {
      const x0 = MARGIN + k * colW;
      w.page.drawText(monthName(month), { x: x0, y: rowTop - 10, size: 9, font: bold });
      monthGrid(month).forEach((week, wi) =>
        week.forEach((date, di) => {
          if (!date) return;
          const x = x0 + di * cell;
          const y = rowTop - 18 - (wi + 1) * cell;
          const log = date >= from && date <= to ? byDate.get(date) : undefined;
          w.page.drawRectangle({
            x, y, width: cell - 2, height: cell - 2,
            color: log ? hex(painColor(log.pain)) : rgb(1, 1, 1),
            borderColor: LIGHT, borderWidth: 0.5,
          });
          const dark = log && log.pain >= 6;
          w.page.drawText(String(Number(date.slice(8))), { x: x + 2, y: y + 9, size: 6, font, color: dark ? rgb(1, 1, 1) : GREY });
          if (log) w.page.drawText(String(log.pain), { x: x + 9, y: y + 2, size: 7, font: bold, color: dark ? rgb(1, 1, 1) : rgb(0.2, 0.2, 0.2) });
          if (starts.includes(date)) w.page.drawText("M", { x: x + 11, y: y + 10, size: 6, font: bold, color: dark ? rgb(1, 1, 1) : CLAY });
          lowest = Math.min(lowest, y);
        }),
      );
    });
    w.y = lowest - 10;
  }
  w.text("Číslo v buňce = bolest 0–10, barva podle intenzity, M = začátek menstruace.", { size: 8, color: GREY });

  // Top symptomy a lokalizace
  w.heading("Nejčastější symptomy");
  const symptoms = symptomCounts(logs).slice(0, 8);
  if (!symptoms.length) w.text("Žádné.", { color: GREY });
  for (const s of symptoms) w.text(`${label(SYMPTOMS, s.symptom)} – ${s.count} dní`, { indent: 10 });
  const locations = new Map<string, number>();
  for (const l of logs) for (const loc of l.painLocations) locations.set(loc, (locations.get(loc) ?? 0) + 1);
  if (locations.size) {
    w.gap(4);
    w.text(
      `Lokalizace bolesti: ${[...locations].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${label(PAIN_LOCATIONS, k)} (${n})`).join(", ")}`,
    );
  }

  // Dny s bolestí ≥ 7
  w.heading("Dny s bolestí 7 a více");
  if (!severe.length) w.text("Žádné.", { color: GREY });
  for (const l of severe) {
    const details = [
      l.cycleDay ? `${l.cycleDay}. den cyklu` : null,
      l.symptoms.map((s) => label(SYMPTOMS, s)).join(", ") || null,
      l.meds.length ? `léky: ${l.meds.map((m) => m.name).join(", ")}` : null,
    ].filter(Boolean);
    w.text(`${formatDate(l.date)} – bolest ${l.pain}/10${details.length ? ` · ${details.join(" · ")}` : ""}`, { indent: 10 });
    if (l.note) w.text(`„${l.note}“`, { indent: 20, size: 9, color: GREY });
  }

  // Užité léky
  w.heading("Užité léky a úleva");
  const meds = new Map<string, { days: number; helped: number; notHelped: number }>();
  for (const l of logs)
    for (const m of l.meds) {
      const key = m.name.trim().toLowerCase();
      const e = meds.get(key) ?? { days: 0, helped: 0, notHelped: 0 };
      e.days++;
      if (m.helped === true) e.helped++;
      if (m.helped === false) e.notHelped++;
      meds.set(key, e);
    }
  if (!meds.size) w.text("Žádné.", { color: GREY });
  for (const [name, e] of [...meds].sort((a, b) => b[1].days - a[1].days)) {
    w.text(`${name} – ${e.days}× · pomohlo ${e.helped}×, nepomohlo ${e.notHelped}×`, { indent: 10 });
  }

  // Patička
  const pages = pdf.getPages();
  pages.forEach((page, i) =>
    page.drawText(`Endo deník · ${formatDate(from)} – ${formatDate(to)} · strana ${i + 1} / ${pages.length} · osobní záznamy, ne diagnóza`, {
      x: MARGIN, y: 25, size: 8, font, color: GREY,
    }),
  );
  return pdf.save();
}

/** Výchozí období exportu: posledních 90 dní. */
export function defaultRange(today: string) {
  return { from: addDays(today, -89), to: today };
}
