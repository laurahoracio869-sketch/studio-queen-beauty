import assert from "node:assert/strict";
import test from "node:test";
import {
  digitsPhone,
  intervalBusy,
  isValidPhone,
  normalizeDate,
  normalizeStatus,
  normalizeTime,
  timeToMinutes,
} from "../js/booking.js";

const BROKEN_DATE = "Mon Dec 07 2026 00:00:00 GMT-0300 (Horário Padrão de Brasília)";
const BROKEN_TIME = "Sat Dec 30 1899 08:00:00 GMT-0306 (Horário Padrão de Brasília)";

test("normalizeDate accepts ISO, BR and Apps Script Date strings", () => {
  assert.equal(normalizeDate("2026-12-07"), "2026-12-07");
  assert.equal(normalizeDate("07/12/2026"), "2026-12-07");
  assert.equal(normalizeDate("7/12/2026"), "2026-12-07");
  assert.equal(normalizeDate(BROKEN_DATE), "2026-12-07");
  assert.equal(normalizeDate(""), "");
});

test("normalizeTime keeps HH:mm and extracts 08:00 from 1899 GMT-0306 strings", () => {
  assert.equal(normalizeTime("08:00"), "08:00");
  assert.equal(normalizeTime("8:00"), "08:00");
  assert.equal(normalizeTime("08:00:00"), "08:00");
  assert.equal(normalizeTime(BROKEN_TIME), "08:00");
  assert.equal(normalizeTime(""), "");
});

test("timeToMinutes understands the broken Apps Script time string", () => {
  assert.equal(timeToMinutes(BROKEN_TIME), 8 * 60);
  assert.equal(timeToMinutes("13:30"), 13 * 60 + 30);
});

test("normalizeStatus defaults empty to agendado", () => {
  assert.equal(normalizeStatus(""), "agendado");
  assert.equal(normalizeStatus(null), "agendado");
  assert.equal(normalizeStatus("Realizado"), "realizado");
  assert.equal(normalizeStatus("CANCELADO"), "cancelado");
});

test("intervalBusy still blocks a slot when the API returns Date strings", () => {
  const agenda = {
    blocks: [
      {
        date: BROKEN_DATE,
        start: BROKEN_TIME,
        minutes: 120,
        scope: "steffane",
      },
    ],
  };
  assert.equal(intervalBusy("2026-12-07", 8 * 60, 10 * 60, "steffane", agenda), true);
  assert.equal(intervalBusy("2026-12-07", 10 * 60, 11 * 60, "steffane", agenda), false);
  assert.equal(intervalBusy("2026-12-07", 8 * 60, 10 * 60, "talita", agenda), false);
  assert.equal(intervalBusy("2026-12-08", 8 * 60, 10 * 60, "steffane", agenda), false);
});

test("cancelled rows are excluded from busy checks by the admin filter contract", () => {
  const active = {
    blocks: [{ date: "2026-12-07", start: "08:00", minutes: 120, scope: "steffane" }],
  };
  const cancelledSkipped = { blocks: [] };
  assert.equal(intervalBusy("2026-12-07", 8 * 60, 9 * 60, "steffane", active), true);
  assert.equal(intervalBusy("2026-12-07", 8 * 60, 9 * 60, "steffane", cancelledSkipped), false);
});

test("isValidPhone accepts Brazilian numbers with 10 or 11 digits", () => {
  assert.equal(isValidPhone("71987957160"), true);
  assert.equal(isValidPhone("(71) 98795-7160"), true);
  assert.equal(isValidPhone("71 3322-1234"), true);
  assert.equal(isValidPhone("+55 71 98795-7160"), true);
  assert.equal(isValidPhone("5571987957160"), true);
  assert.equal(isValidPhone(""), false);
  assert.equal(isValidPhone("98795-7160"), false);
  assert.equal(isValidPhone("71 98795"), false);
});

test("digitsPhone strips punctuation and optional 55 country code", () => {
  assert.equal(digitsPhone("(71) 98795-7160"), "71987957160");
  assert.equal(digitsPhone("+55 (71) 98795-7160"), "71987957160");
});
