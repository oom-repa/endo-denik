import assert from "node:assert/strict";
import { test } from "node:test";
import { isReminderDue, msUntil, parseReminder, pragueTime } from "../lib/reminder.ts";

// 15. 12. 2026 18:30:00 UTC = 19:30 v Praze (zimní čas)
const now = new Date("2026-12-15T18:30:00Z");

test("pražský čas", () => {
  assert.equal(pragueTime(now), "19:30");
  assert.equal(pragueTime(new Date("2026-07-01T18:30:00Z")), "20:30"); // letní čas
});

test("čas do připomínky", () => {
  assert.equal(msUntil("20:00", now), 30 * 60_000);
  assert.equal(msUntil("19:30", now), 0);
  assert.equal(msUntil("08:00", now), 0);
});

test("připomenout jen se zapnutou připomínkou, bez dnešního záznamu a po zvoleném čase", () => {
  assert.equal(isReminderDue({ enabled: true, time: "19:00" }, false, now), true);
  assert.equal(isReminderDue({ enabled: true, time: "19:00" }, true, now), false);
  assert.equal(isReminderDue({ enabled: false, time: "19:00" }, false, now), false);
  assert.equal(isReminderDue({ enabled: true, time: "21:00" }, false, now), false);
});

test("neplatné nastavení = vypnuto", () => {
  assert.deepEqual(parseReminder(null), { enabled: false, time: "20:00" });
  assert.deepEqual(parseReminder("{"), { enabled: false, time: "20:00" });
  assert.deepEqual(parseReminder('{"enabled":true,"time":"25:00"}'), { enabled: false, time: "20:00" });
  assert.deepEqual(parseReminder('{"enabled":true,"time":"07:15"}'), { enabled: true, time: "07:15" });
});
