"use client";

import { useState } from "react";
import { noTroubleAction, saveLogAction } from "@/app/actions";
import type { FullLog } from "@/lib/logs";
import { ACTIVITY_TAGS, FOOD_TAGS, PAIN_LOCATIONS, SYMPTOMS, painColor, painTextColor } from "@/lib/options";

type Props = { date: string; cycleDay: number | null; initial: FullLog | null };

/** Denní záznam – navržený tak, aby šel vyplnit na mobilu do minuty. */
export function LogForm({ date, cycleDay, initial }: Props) {
  const [pain, setPain] = useState(initial?.pain ?? 0);
  const [meds, setMeds] = useState(initial?.meds.length ? initial.meds : [{ name: "", helped: null as boolean | null }]);
  const [pending, setPending] = useState(false);
  const has = (type: "food" | "activity", tag: string) => initial?.triggers.some((t) => t.type === type && t.tag === tag);

  return (
    <form action={saveLogAction} onSubmit={() => setPending(true)} className="flex flex-col gap-4">
      <input type="hidden" name="date" value={date} />

      {!initial && (
        <button formAction={noTroubleAction} disabled={pending} className="btn w-full py-3 text-base">
          ☀️ Dnes bez potíží
        </button>
      )}

      <section className="card">
        <label htmlFor="pain" className="label flex items-center justify-between">
          Bolest
          <span
            className="rounded-full px-3 py-1 text-lg font-bold"
            style={{ background: painColor(pain), color: painTextColor(pain) }}
          >
            {pain} / 10
          </span>
        </label>
        <input
          id="pain"
          name="pain"
          type="range"
          min={0}
          max={10}
          value={pain}
          onChange={(e) => setPain(Number(e.target.value))}
          className="h-10 w-full accent-clay"
        />
        <div className="flex justify-between text-xs text-stone-500">
          <span>žádná</span>
          <span>nejhorší</span>
        </div>
        <p className="label mt-4">Kde</p>
        <Chips name="painLocations" options={PAIN_LOCATIONS} selected={initial?.painLocations} />
      </section>

      <section className="card">
        <p className="label">Symptomy</p>
        <Chips name="symptoms" options={SYMPTOMS} selected={initial?.symptoms} />
      </section>

      <section className="card flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-stone-700">Cyklus</p>
          <p className="text-sm text-stone-500">{cycleDay ? `${cycleDay}. den cyklu` : "Zatím bez zaznamenané menstruace"}</p>
        </div>
        <label className="chip">
          <input type="checkbox" name="periodStarted" defaultChecked={initial?.periodStarted} className="sr-only" />
          🩸 Začala menstruace
        </label>
      </section>

      <section className="card">
        <p className="label">Jídlo</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(FOOD_TAGS).map(([key, text]) => (
            <label key={key} className="chip">
              <input type="checkbox" name="food" value={key} defaultChecked={has("food", key)} className="sr-only" />
              {text}
            </label>
          ))}
        </div>
        <p className="label mt-4">Aktivita</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(ACTIVITY_TAGS).map(([key, text]) => (
            <label key={key} className="chip">
              <input type="checkbox" name="activity" value={key} defaultChecked={has("activity", key)} className="sr-only" />
              {text}
            </label>
          ))}
        </div>
        <label className="label mt-4 flex items-center gap-3">
          Spánek
          <input
            name="sleepHours"
            type="number"
            inputMode="decimal"
            step="0.5"
            min={0}
            max={24}
            defaultValue={initial?.sleepHours ?? ""}
            className="input w-24"
          />
          <span className="font-normal text-stone-500">hodin</span>
        </label>
      </section>

      <section className="card">
        <p className="label">Léky a úleva</p>
        {meds.map((m, i) => (
          <div key={i} className="mb-2 flex gap-2">
            <input name="medName" defaultValue={m.name} placeholder="Název (např. ibuprofen, teplo)" className="input" />
            <select
              name="medHelped"
              defaultValue={m.helped === true ? "ano" : m.helped === false ? "ne" : ""}
              className="input w-32"
              aria-label="Pomohlo?"
            >
              <option value="">pomohlo?</option>
              <option value="ano">pomohlo</option>
              <option value="ne">nepomohlo</option>
            </select>
          </div>
        ))}
        <button type="button" onClick={() => setMeds([...meds, { name: "", helped: null }])} className="text-sm text-clay">
          + další
        </button>
      </section>

      <section className="card">
        <label htmlFor="note" className="label">
          Poznámka
        </label>
        <textarea id="note" name="note" rows={3} defaultValue={initial?.note ?? ""} className="input" />
      </section>

      <button disabled={pending} className="btn-primary sticky bottom-3 py-3 text-base shadow-lg">
        {pending ? "Ukládám…" : "Uložit záznam"}
      </button>
    </form>
  );
}

function Chips({ name, options, selected = [] }: { name: string; options: Record<string, string>; selected?: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(options).map(([key, text]) => (
        <label key={key} className="chip">
          <input type="checkbox" name={name} value={key} defaultChecked={selected.includes(key)} className="sr-only" />
          {text}
        </label>
      ))}
    </div>
  );
}
