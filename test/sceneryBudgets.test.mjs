import assert from "node:assert/strict";
import test from "node:test";
import {
  computeDirtyInstanceRange,
  decorativeInstanceBudget,
  groundVegetationStride,
  resolveQualityTier,
} from "../src/sceneryBudgets.mjs";

test("resolveQualityTier maps booleans and validates strings", () => {
  assert.equal(resolveQualityTier(true), "low");
  assert.equal(resolveQualityTier(false), "high");
  assert.equal(resolveQualityTier("high"), "high");
  assert.equal(resolveQualityTier("unknown"), "medium");
});

test("groundVegetationStride returns nested density steps", () => {
  assert.equal(groundVegetationStride("low", true), 0);
  assert.equal(groundVegetationStride("medium", true), 6);
  assert.equal(groundVegetationStride("medium", false), 3);
  assert.equal(groundVegetationStride("high", true), 3);
  assert.equal(groundVegetationStride("high", false), 1);
});

test("decorativeInstanceBudget scales count and draw range for mobile tiers", () => {
  assert.deepEqual(decorativeInstanceBudget({ mobile: false, quality: "high" }), { count: 44, range: 110 });
  assert.deepEqual(decorativeInstanceBudget({ mobile: true, quality: "high" }), { count: 12, range: 90 });
  assert.deepEqual(decorativeInstanceBudget({ mobile: true, quality: "medium" }), { count: 6, range: 68 });
  assert.deepEqual(decorativeInstanceBudget({ mobile: true, quality: "low" }), { count: 3, range: 48 });
});

test("computeDirtyInstanceRange finds minimal contiguous update span", () => {
  const applied = new Int8Array([0, 1, 2, 3, 4]);
  const same = new Int8Array([0, 1, 2, 3, 4]);
  assert.equal(computeDirtyInstanceRange(applied, same), null);

  const changed = new Int8Array([0, 9, 2, 8, 4]);
  assert.deepEqual(computeDirtyInstanceRange(applied, changed), { start: 1, count: 3 });
});
