import assert from "node:assert/strict";
import test from "node:test";
import { MobileRenderBudget, normalizeRenderProfile } from "../src/mobileRenderBudget.mjs";

test("normalizes unknown profiles to auto", () => {
  assert.equal(normalizeRenderProfile(null), "auto");
  assert.equal(normalizeRenderProfile("invalid"), "auto");
  assert.equal(normalizeRenderProfile("smooth"), "smooth");
});

test("caps pixel ratios and schedules phase-locked 30Hz draws", () => {
  const budget = new MobileRenderBudget("auto");
  assert.equal(budget.directionalShadowRefresh, undefined);

  const pixelCount = (w, h, dpr) => w * h * budget.pixelRatio(w, h, dpr) ** 2;
  assert.ok(pixelCount(390, 844, 3) <= 345_000);
  assert.ok(pixelCount(844, 390, 3) <= 345_000);

  const dueFrames = Array.from({ length: 120 }, (_, i) => i * (1000 / 60)).filter((t) => budget.due(t));
  assert.equal(dueFrames.length, 60);
  assert.deepEqual(dueFrames.slice(0, 4).map(Math.round), [0, 33, 67, 100]);
});

test("degrades under sustained load, ignores tab pauses, and recovers slowly", () => {
  const budget = new MobileRenderBudget("auto");
  for (let i = 0; i < 28; i += 1) budget.observe(68);
  assert.equal(budget.distanceTier, 2);
  assert.deepEqual(budget.directionalShadowRefresh, { period: 0.5, idlePeriod: 1.16, maxDisplacement: 5.5 });

  for (let i = 0; i < 28; i += 1) budget.observe(300);
  assert.equal(budget.distanceTier, 3);
  assert.equal(budget.observe(10_000), false);

  for (let i = 0; i < 250; i += 1) budget.observe(1000 / 30);
  assert.equal(budget.distanceTier, 2);
  for (let i = 0; i < 250; i += 1) budget.observe(1000 / 30);
  assert.equal(budget.distanceTier, 1);
  assert.equal(budget.directionalShadowRefresh, undefined);
});

test("cycles through fixed profiles cleanly", () => {
  const budget = new MobileRenderBudget("auto");
  assert.equal(budget.cycle(), "standard");
  assert.equal(budget.cycle(), "smooth");
  assert.equal(budget.lighting.shadowSize, 0);
  assert.equal(budget.cycle(), "detail");
  assert.ok(budget.due(0) && budget.due(8));
  assert.equal(budget.cycle(), "auto");
});
