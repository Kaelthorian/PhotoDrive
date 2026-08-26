import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateContainedSize,
  dataUrlPayload,
  isConfigured,
  isTrustedAppsScriptOrigin,
  makePhotoFilename
} from "../web/photo-utils.js";

test("calculateContainedSize preserves ratio and does not upscale", () => {
  assert.deepEqual(calculateContainedSize(4000, 3000, 2000), { width: 2000, height: 1500 });
  assert.deepEqual(calculateContainedSize(800, 600, 1920), { width: 800, height: 600 });
});

test("dataUrlPayload extracts only valid image payloads", () => {
  assert.equal(dataUrlPayload("data:image/jpeg;base64,YWJj"), "YWJj");
  assert.throws(() => dataUrlPayload("data:text/plain;base64,YWJj"));
});

test("configuration requires an Apps Script exec URL and non-placeholder key", () => {
  assert.equal(isConfigured({
    appsScriptUrl: "https://script.google.com/macros/s/example-deployment/exec",
    eventId: "boda-2026",
    eventKey: "abcdefghijkl"
  }), true);
  assert.equal(isConfigured({
    appsScriptUrl: "https://example.com/upload",
    eventId: "boda-2026",
    eventKey: "abcdefghijkl"
  }), false);
});

test("Apps Script response origins are restricted", () => {
  assert.equal(isTrustedAppsScriptOrigin("https://script.google.com"), true);
  assert.equal(isTrustedAppsScriptOrigin("https://script.googleusercontent.com"), true);
  assert.equal(isTrustedAppsScriptOrigin("https://example.googleusercontent.com"), true);
  assert.equal(isTrustedAppsScriptOrigin("https://googleusercontent.com.evil.test"), false);
});

test("photo filenames are event-scoped JPEGs", () => {
  const filename = makePhotoFilename("boda-2026", new Date("2026-08-26T12:30:00.000Z"));
  assert.match(filename, /^boda-2026-2026-08-26T12-30-00-000Z-[a-z0-9]{6}\.jpg$/);
});
