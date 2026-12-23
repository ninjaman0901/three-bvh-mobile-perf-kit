// Visual scheduling only. Input, simulation, clocks, and saves stay on the
// original RAF loop, unaffected by these render-only quality profiles.
export const renderProfiles = Object.freeze(["auto", "standard", "smooth", "detail"]);

export const defaultBudgetStorageKey = "webgl.mobileRenderBudget.v1";

export function normalizeRenderProfile(value) {
  return value === "standard" || value === "smooth" || value === "detail" ? value : "auto";
}

const tiers = Object.freeze([
  Object.freeze({ pixels: 620_000, dpr: 1.3, step: 0, shadowPeriod: 0.08, lightRadius: 6.5 }),
  // Auto starts here. Fixed Standard uses the rotated reference box below instead.
  Object.freeze({ pixels: 279_450, dpr: 0.9, step: 1000 / 30, shadowPeriod: 0.125, lightRadius: 5.2 }),
  Object.freeze({ pixels: 345_000, dpr: 1, step: 1000 / 30, shadowPeriod: 0.18, lightRadius: 4.4 }),
  Object.freeze({ pixels: 145_000, dpr: 0.69, step: 1000 / 30, shadowPeriod: 0.25, lightRadius: 3.8 }),
]);

const standardReference = Object.freeze({ long: 1088, short: 612 });
const mobileResolutionScale = 0.88;
const adaptiveMiddle = Object.freeze({ ...tiers[2], pixels: 230_000, dpr: 0.85 });

export const defaultLightProfiles = Object.freeze({
  standard: Object.freeze({
    shadowSize: 640,
    shadowStrength: 0.67,
    shadowPeriod: 0.36,
    spots: 3,
    pointLights: 1,
    emissiveWindows: 1,
    heroShadow: false,
    surfaceDetail: false,
    movingShadows: true,
  }),
  smooth: Object.freeze({
    shadowSize: 0,
    shadowStrength: 0,
    shadowPeriod: 0,
    spots: 2,
    pointLights: 1,
    emissiveWindows: 0,
    heroShadow: false,
    surfaceDetail: false,
    movingShadows: false,
  }),
  detail: Object.freeze({
    shadowSize: 1024,
    shadowStrength: 1,
    shadowPeriod: 0.08,
    spots: 8,
    pointLights: 2,
    emissiveWindows: 4,
    heroShadow: true,
    surfaceDetail: true,
    movingShadows: false,
  }),
});

// Throttle only cached directional shadow atlas refreshes under sustained load.
const adaptiveShadowRefresh = Object.freeze({
  2: Object.freeze({ period: 0.5, idlePeriod: 1.16, maxDisplacement: 5.5 }),
  3: Object.freeze({ period: 0.68, idlePeriod: 1.4, maxDisplacement: 7 }),
});

export class MobileRenderBudget {
  #mode;
  #tier = 1;
  #poor = 0;
  #good = 0;
  #next = 0;
  #lastWake = -1;
  #displayTick = 0;
  #age = 0;

  constructor(mode = "auto") {
    this.#mode = normalizeRenderProfile(mode);
    this.#reset();
  }

  #reset() {
    this.#tier = this.#mode === "smooth" ? 2 : this.#mode === "detail" ? 0 : 1;
    this.#poor = 0;
    this.#good = 0;
    this.#next = 0;
    this.#age = 0;
    this.#displayTick = 0;
    this.#lastWake = -1;
  }

  get profile() {
    return this.#mode;
  }

  get lighting() {
    return defaultLightProfiles[this.#mode === "auto" ? "standard" : this.#mode];
  }

  get directionalShadowRefresh() {
    return this.#mode === "auto" && (this.#tier === 2 || this.#tier === 3)
      ? adaptiveShadowRefresh[this.#tier]
      : undefined;
  }

  get current() {
    return this.#mode === "auto" && this.#tier === 2 ? adaptiveMiddle : tiers[this.#tier];
  }

  get distanceTier() {
    return this.#tier;
  }

  cycle() {
    const nextIdx = (renderProfiles.indexOf(this.#mode) + 1) % renderProfiles.length;
    this.#mode = renderProfiles[nextIdx];
    this.#reset();
    return this.#mode;
  }

  /** Compute capped devicePixelRatio for a viewport of width w, height h, and native dpr. */
  pixelRatio(w, h, dpr) {
    if (this.#mode === "standard") {
      const long = Math.max(1, w, h);
      const short = Math.max(1, Math.min(w, h));
      return Math.min(dpr, standardReference.long / long, standardReference.short / short) * mobileResolutionScale;
    }
    const ratio = Math.min(dpr, this.current.dpr, Math.sqrt(this.current.pixels / Math.max(1, w * h)));
    return ratio * (this.#mode === "detail" ? 1 : mobileResolutionScale);
  }

  /**
   * Feed rendered frame elapsed time (ms). Ignores tab-switch pauses and shader
   * warmup; degrades faster than it recovers to prevent resolution oscillation.
   * Returns true if the adaptive tier changed.
   */
  observe(elapsed) {
    if (this.#mode !== "auto" || elapsed > 1200 || elapsed < 1) return false;
    const clamped = Math.min(elapsed, 180);
    this.#age += clamped;
    if (this.#age < 1000) return false;

    this.#poor = clamped > 42 ? this.#poor + clamped : Math.max(0, this.#poor - clamped * 1.8);
    this.#good = clamped <= 36.5 ? this.#good + clamped : Math.max(0, this.#good - clamped * 3);

    const before = this.#tier;
    if (this.#poor >= 680 && this.#tier < 3) this.#tier += 1;
    else if (this.#good >= 6200 && this.#tier > 1) this.#tier -= 1;

    if (this.#tier !== before) {
      this.#poor = 0;
      this.#good = 0;
      this.#age = 0;
      this.#next = 0;
      return true;
    }
    return false;
  }

  /** Phase-locked render gate called once per requestAnimationFrame tick. */
  due(now, force = false) {
    const step = this.current.step;
    if (!step) return true;
    const gap = this.#lastWake < 0 ? 0 : now - this.#lastWake;
    this.#lastWake = now;

    const previous = this.#displayTick;
    if (gap >= 5 && gap <= 25 && (!previous || gap < previous * 1.45)) {
      this.#displayTick = previous ? previous + (gap - previous) * 0.18 : gap;
    }
    if (!force && this.#next && now + 1.5 < this.#next) return false;

    const late = now - this.#next;
    const missed = previous > 0 && gap > previous * 1.45 && late > Math.max(2, previous * 0.52);
    this.#next = force || !this.#next || late > step || missed ? now + step : this.#next + step;
    return true;
  }
}
