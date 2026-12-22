import test from "node:test";
import assert from "node:assert/strict";
import { toPersianDigits, toAsciiDigits } from "@/lib/format";
import {
  formatCountdownHMS,
  formatPersianDate,
  getSecondsUntilTehranMidnight,
  getTehranDateString,
  getTehranPreviousDateString,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import { getSiteUrl } from "@/lib/site";

test("toPersianDigits converts ASCII digits in numbers and strings", () => {
  const cases: Array<[number | string, string]> = [
    [0, "۰"],
    [1234567890, "۱۲۳۴۵۶۷۸۹۰"],
    [-42, "-۴۲"],
    ["abc19xyz", "abc۱۹xyz"],
    ["", ""],
    ["۱۲۳", "۱۲۳"],
    ["hello world", "hello world"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(toPersianDigits(input), expected, `input: ${String(input)}`);
  }
});

test("toAsciiDigits converts Persian and Arabic-Indic digits", () => {
  assert.equal(toAsciiDigits("۱۲۳۴۵۶۷۸۹۰"), "1234567890");
  assert.equal(toAsciiDigits("٠١٢٣٤٥٦٧٨٩"), "0123456789");
  assert.equal(toAsciiDigits("mixed ۱۲ and ٣ and 5"), "mixed 12 and 3 and 5");
  assert.equal(toAsciiDigits(""), "");
});

test("getTehranDateString uses Asia/Tehran day boundaries", () => {
  assert.equal(getTehranDateString(new Date("2025-03-20T20:29:59Z")), "2025-03-20");
  assert.equal(getTehranDateString(new Date("2025-03-20T20:30:00Z")), "2025-03-21");
  assert.equal(getTehranDateString(new Date("2024-12-31T20:30:00Z")), "2025-01-01");
});

test("getTehranPreviousDateString crosses month and year boundaries", () => {
  assert.equal(getTehranPreviousDateString(new Date("2025-03-21T00:00:00+03:30")), "2025-03-20");
  assert.equal(getTehranPreviousDateString(new Date("2025-03-01T10:00:00+03:30")), "2025-02-28");
  assert.equal(getTehranPreviousDateString(new Date("2024-03-01T10:00:00+03:30")), "2024-02-29");
  assert.equal(getTehranPreviousDateString(new Date("2025-01-01T09:00:00+03:30")), "2024-12-31");
});

test("getSecondsUntilTehranMidnight counts down to midnight", () => {
  assert.equal(getSecondsUntilTehranMidnight(new Date("2025-03-21T00:00:00+03:30")), 86400);
  assert.equal(getSecondsUntilTehranMidnight(new Date("2025-03-21T00:00:01+03:30")), 86399);
  assert.equal(getSecondsUntilTehranMidnight(new Date("2025-03-21T23:59:59+03:30")), 1);
  assert.equal(getSecondsUntilTehranMidnight(new Date("2025-03-21T12:00:00+03:30")), 43200);
});

test("formatCountdownHMS formats, clamps and pads", () => {
  const cases: Array<[number, string]> = [
    [0, "00:00:00"],
    [-10, "00:00:00"],
    [59, "00:00:59"],
    [61, "00:01:01"],
    [3600, "01:00:00"],
    [86399, "23:59:59"],
    [90061.9, "25:01:01"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(formatCountdownHMS(input), expected);
  }
});

test("formatPersianDate formats valid dates and preserves invalid input", () => {
  const valid = formatPersianDate("2025-03-21");
  assert.match(valid, /[۰-۹]/);
  assert.ok(valid.includes("۲۰۲۵") || valid.includes("۱۴۰۴"), `unexpected Persian date: ${valid}`);
  assert.equal(formatPersianDate("not-a-date"), "not-a-date");
  assert.equal(formatPersianDate(""), "");
});

test("cn merges conditional classes and resolves Tailwind conflicts", () => {
  assert.equal(cn("px-2 py-1", "px-4"), "py-1 px-4");
  assert.equal(cn("a", false && "b", undefined, null, "", "c"), "a c");
  assert.equal(cn(), "");
});

function withEnv(patch: Record<string, string | undefined>, fn: () => void) {
  const keys = [
    "NEXT_PUBLIC_SITE_URL",
    "VERCEL_PROJECT_PRODUCTION_URL",
    "VERCEL_URL",
  ];
  const saved: Record<string, string | undefined> = {};
  for (const key of keys) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    fn();
  } finally {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

test("getSiteUrl falls back, normalizes origins and tolerates invalid URLs", () => {
  withEnv({}, () => {
    assert.equal(getSiteUrl(), "http://localhost:3000");
  });
  withEnv({ NEXT_PUBLIC_SITE_URL: "https://borhan.example.com/" }, () => {
    assert.equal(getSiteUrl(), "https://borhan.example.com");
  });
  withEnv({ NEXT_PUBLIC_SITE_URL: "https://borhan.example.com/deep/path?x=1" }, () => {
    assert.equal(getSiteUrl(), "https://borhan.example.com");
  });
  withEnv({ NEXT_PUBLIC_SITE_URL: "not a url", VERCEL_URL: "preview.vercel.app" }, () => {
    assert.equal(getSiteUrl(), "http://localhost:3000");
  });
  withEnv({ VERCEL_URL: "preview.vercel.app" }, () => {
    assert.equal(getSiteUrl(), "https://preview.vercel.app");
  });
  withEnv({ VERCEL_PROJECT_PRODUCTION_URL: "prod.vercel.app" }, () => {
    assert.equal(getSiteUrl(), "https://prod.vercel.app");
  });
  withEnv({ VERCEL_PROJECT_PRODUCTION_URL: "prod.vercel.app", VERCEL_URL: "preview.vercel.app" }, () => {
    assert.equal(getSiteUrl(), "https://prod.vercel.app");
  });
  withEnv({ NEXT_PUBLIC_SITE_URL: "http://[::1" }, () => {
    assert.equal(getSiteUrl(), "http://localhost:3000");
  });
});
