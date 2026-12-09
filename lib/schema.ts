import { boolean, date, jsonb, numeric, pgTable, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const dailyLogs = pgTable("daily_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  pain: smallint("pain").notNull(),
  painLocations: text("pain_locations").array().notNull(),
  symptoms: text("symptoms").array().notNull(),
  cycleDay: smallint("cycle_day"),
  periodStarted: boolean("period_started").notNull(),
  sleepHours: numeric("sleep_hours", { mode: "number" }),
  note: text("note"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const logTriggers = pgTable("log_triggers", {
  id: uuid("id").primaryKey().defaultRandom(),
  logId: uuid("log_id").notNull(),
  type: text("type").$type<"food" | "activity">().notNull(),
  tag: text("tag").notNull(),
});

export const logMeds = pgTable("log_meds", {
  id: uuid("id").primaryKey().defaultRandom(),
  logId: uuid("log_id").notNull(),
  name: text("name").notNull(),
  helped: boolean("helped"),
});

export const periods = pgTable("periods", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  startDate: date("start_date", { mode: "string" }).notNull(),
});

export const articles = pgTable("articles", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  bodyMd: text("body_md").notNull(),
  sources: text("sources").array().notNull(),
  published: boolean("published").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  kind: text("kind").$type<"chyba" | "napad" | "dojem" | "otazka">().notNull(),
  text: text("text"),
  who: text("who"),
  questionId: text("question_id"),
  question: text("question"),
  thumbsUp: boolean("thumbs_up"),
  userId: text("user_id"),
  userEmail: text("user_email"),
  userRole: text("user_role"),
  od: text("od"),
  context: jsonb("context").$type<Record<string, string>>().notNull(),
  githubIssueUrl: text("github_issue_url"),
});

// Nepoužívá se: admin se určuje podle env ADMIN_EMAILS (lib/auth.ts). Tabulka zůstává z migrace 001.
export const admins = pgTable("admins", {
  userId: text("user_id").primaryKey(),
});
