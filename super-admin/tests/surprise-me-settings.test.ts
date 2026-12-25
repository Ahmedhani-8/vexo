import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const settings = readFileSync(new URL("../src/pages/owner/settings-page.tsx", import.meta.url), "utf8");
const types = readFileSync(new URL("../src/types/index.ts", import.meta.url), "utf8");

test("owner settings exposes only the existing Surprise Me feature flag", () => {
  assert.match(settings, /enable_surprise_me: z\.boolean\(\)/);
  assert.match(settings, /form\.register\("enable_surprise_me"\)/);
  assert.match(settings, /without using AI/);
  assert.match(settings, /بدون استخدام الذكاء الاصطناعي/);
  assert.match(types, /enable_surprise_me: boolean/);
});
