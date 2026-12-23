/**
 * Scenery & instanced-effect budget helpers for mobile WebGL / Three.js.
 * Keeps lower quality tiers strictly nested inside higher tiers so scenes
 * degrade gracefully without popping unrelated props.
 */

export function resolveQualityTier(mode) {
  if (mode === true) return "low";
  if (mode === false) return "high";
  return mode === "low" || mode === "medium" || mode === "high" ? mode : "medium";
}

/**
 * Nested decor density stride: every "medium" item is also in "high",
 * and every "high" item is in desktop authoring density. Returns 0 to disable.
 */
export function groundVegetationStride(mode, mobile = false) {
  const quality = resolveQualityTier(mode);
  if (quality === "low") return 0;
  if (quality === "medium") return mobile ? 6 : 3;
  return mobile ? 3 : 1;
}

/**
 * Compute instance count and draw range caps for decorative particles/props.
 */
export function decorativeInstanceBudget({
  mobile = false,
  quality = "medium",
  maxCount = 44,
  desktopRange = 110,
} = {}) {
  const tier = resolveQualityTier(quality);
  if (!mobile) {
    return { count: maxCount, range: desktopRange };
  }
  if (tier === "high") {
    return { count: Math.min(maxCount, 12), range: Math.min(desktopRange, 90) };
  }
  if (tier === "medium") {
    return { count: Math.min(maxCount, 6), range: Math.min(desktopRange, 68) };
  }
  return { count: Math.min(maxCount, 3), range: Math.min(desktopRange, 48) };
}

/**
 * Find the minimal contiguous dirty slice `[start, count)` between two slot
 * index arrays for partial `InstancedMesh.instanceMatrix.addUpdateRange(...)`.
 * Returns `null` when nothing changed.
 */
export function computeDirtyInstanceRange(applied, desired, length = desired.length) {
  let first = length;
  let end = 0;
  for (let i = 0; i < length; i += 1) {
    if (applied[i] !== desired[i]) {
      if (i < first) first = i;
      end = i + 1;
    }
  }
  return first < end ? { start: first, count: end - first } : null;
}
