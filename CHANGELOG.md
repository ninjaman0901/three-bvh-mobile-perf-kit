# Changelog

## 0.2.0 — 2026-12-23

- Added `three-bvh-mobile-perf-kit/scenery` (`src/sceneryBudgets.mjs` + TypeScript `.d.ts`):
  - `resolveQualityTier` for unified boolean/string quality presets
  - `groundVegetationStride` for strictly nested mobile/desktop decor densities
  - `decorativeInstanceBudget` for mobile instance count and draw-range capping
  - `computeDirtyInstanceRange` for minimal contiguous `InstancedMesh.instanceMatrix.addUpdateRange` uploads
- Added unit tests covering all new helpers (`test/sceneryBudgets.test.mjs`).

## 0.1.0 — 2026-12-23

- Initial release with `MobileRenderBudget`, phase-locked 30Hz scheduling, hysteretic frame-time tiering, and shadow refresh throttling.
