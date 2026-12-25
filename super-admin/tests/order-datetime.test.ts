import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatLocalDateTime, formatLocalizedDate, formatLocalizedTime } from "../src/lib/utils.ts";

const ISO = "2026-08-06T15:30:00.000000Z";
const TZ = "Asia/Gaza";

describe("formatLocalDateTime", () => {
  it("formats English as 'Aug 6, 2026, 6:30 PM'", () => {
    assert.equal(formatLocalDateTime(ISO, "en", TZ), "Aug 6, 2026, 6:30 PM");
  });

  it("formats Arabic with Arabic month labels and 12-hour time", () => {
    const out = formatLocalDateTime(ISO, "ar", TZ);
    assert.equal(out, "6 أغسطس 2026، 6:30 م");
    assert.ok(out.includes("أغسطس"), "expected Arabic month name");
    assert.ok(out.endsWith("م"), "expected Arabic PM marker");
  });

  it("does not render seconds", () => {
    assert.ok(!formatLocalDateTime(ISO, "en", TZ).includes(":30:"), "seconds must not appear");
  });

  it("does not emit raw ISO/UTC text", () => {
    const out = formatLocalDateTime(ISO, "en", TZ);
    assert.ok(!out.includes("2026-08-06"), "ISO date must not leak");
    assert.ok(!out.includes("T"), "ISO 'T' separator must not leak");
    assert.ok(!out.includes("Z"), "UTC 'Z' suffix must not leak");
    assert.ok(!out.includes("15:30"), "raw UTC time must not leak");
  });

  it("converts from UTC to the requested timezone", () => {
    assert.equal(formatLocalDateTime(ISO, "en", TZ), "Aug 6, 2026, 6:30 PM");
    assert.equal(formatLocalDateTime(ISO, "en", "UTC"), "Aug 6, 2026, 3:30 PM");
  });

  it("defaults to the project timezone when none is passed", () => {
    assert.equal(formatLocalDateTime(ISO, "en"), "Aug 6, 2026, 6:30 PM");
  });

  it("accepts a Date object input", () => {
    assert.equal(formatLocalDateTime(new Date(ISO), "en", TZ), "Aug 6, 2026, 6:30 PM");
  });
});

describe("formatLocalizedDate", () => {
  it("formats English with weekday, long month, and year", () => {
    assert.equal(formatLocalizedDate(ISO, "en", TZ), "Thursday, August 6, 2026");
  });

  it("formats Arabic with Arabic weekday and month labels", () => {
    const out = formatLocalizedDate(ISO, "ar", TZ);
    assert.equal(out, "الخميس، 6 أغسطس 2026");
    assert.ok(out.includes("أغسطس"), "expected Arabic month name");
  });

  it("does not emit raw ISO/UTC text", () => {
    const out = formatLocalizedDate(ISO, "en", TZ);
    assert.ok(!/\d{4}-\d{2}-\d{2}/.test(out), "ISO date must not leak");
    assert.ok(!/\d{2}:\d{2}/.test(out), "raw clock time must not leak");
    assert.ok(!out.includes("Z"), "UTC 'Z' suffix must not leak");
  });

  it("converts from UTC to the requested timezone", () => {
    assert.equal(formatLocalizedDate(ISO, "en", TZ), "Thursday, August 6, 2026");
    assert.equal(formatLocalizedDate(ISO, "en", "UTC"), "Thursday, August 6, 2026");
    assert.equal(formatLocalizedDate("2026-08-06T22:30:00.000000Z", "en", TZ), "Friday, August 7, 2026");
  });
});

describe("formatLocalizedTime", () => {
  it("formats English time in 12-hour format without seconds", () => {
    assert.equal(formatLocalizedTime(ISO, "en", TZ), "6:30 PM");
  });

  it("formats Arabic time with Arabic PM marker without seconds", () => {
    assert.equal(formatLocalizedTime(ISO, "ar", TZ), "6:30 م");
    assert.ok(formatLocalizedTime(ISO, "ar", TZ).endsWith("م"), "expected Arabic PM marker");
  });

  it("does not render seconds", () => {
    assert.ok(!formatLocalizedTime(ISO, "en", TZ).includes(":30:"), "seconds must not appear");
    assert.ok(!formatLocalizedTime(ISO, "ar", TZ).includes(":30:"), "seconds must not appear");
  });

  it("does not emit raw UTC text", () => {
    const out = formatLocalizedTime(ISO, "en", TZ);
    assert.ok(!out.includes("15:30"), "raw UTC time must not leak");
    assert.ok(!out.includes("Z"), "UTC 'Z' suffix must not leak");
  });

  it("converts from UTC to the requested timezone", () => {
    assert.equal(formatLocalizedTime(ISO, "en", TZ), "6:30 PM");
    assert.equal(formatLocalizedTime(ISO, "en", "UTC"), "3:30 PM");
  });

  it("defaults to the project timezone when none is passed", () => {
    assert.equal(formatLocalizedTime(ISO, "en"), "6:30 PM");
  });
});
