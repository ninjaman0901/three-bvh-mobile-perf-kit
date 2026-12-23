# three-bvh-mobile-perf-kit

Zero-dependency adaptive **mobile WebGL / Three.js render budget scheduler** (ESM + TypeScript `.d.ts`).

Keep input, physics, and simulation on your native `requestAnimationFrame` loop while cleanly throttling only rendering work on phones:

- **Pixel-ratio capping** by viewport pixel budget (handles portrait & landscape cleanly without supersampling low-DPR displays).
- **Phase-locked 30 Hz render gate** (`due(now)`) that avoids short catch-up frames after a dropped tick.
- **Hysteretic frame-time tiering** (`observe(elapsedMs)`): ignores tab-switch pauses and shader warmup, degrades faster than it recovers to prevent resolution oscillation.
- **Cached shadow-atlas refresh throttling** under sustained GPU load.

## Quick Start

```js
import { MobileRenderBudget } from "three-bvh-mobile-perf-kit";

const budget = new MobileRenderBudget("auto");
renderer.setPixelRatio(budget.pixelRatio(innerWidth, innerHeight, devicePixelRatio));

let lastRender = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  updateSimulation(now); // Always runs at display rate
  if (!budget.due(now)) return;
  const elapsed = now - lastRender;
  lastRender = now;
  if (budget.observe(elapsed)) {
    renderer.setPixelRatio(budget.pixelRatio(innerWidth, innerHeight, devicePixelRatio));
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
```

## Scenery & InstancedMesh Budgets (`v0.2.0`)

```js
import {
  groundVegetationStride,
  decorativeInstanceBudget,
  computeDirtyInstanceRange,
} from "three-bvh-mobile-perf-kit/scenery";

const stride = groundVegetationStride("medium", isMobile); // 6 on mobile, 3 on desktop
const { count, range } = decorativeInstanceBudget({ mobile: isMobile, quality: "high" });
const dirty = computeDirtyInstanceRange(appliedSlots, desiredSlots);
if (dirty) {
  instancedMesh.instanceMatrix.addUpdateRange(dirty.start * 16, dirty.count * 16);
  instancedMesh.instanceMatrix.needsUpdate = true;
}
```

## Tests

```bash
npm test
```

## 中文简介

零依赖的 Three.js / WebGL 移动端渲染预算调度器：按像素预算限制 DPR、相位锁定 30Hz 渲染节奏、基于迟滞策略动态升降画质档位（自动忽略切后台暂停），并支持阴影图刷新节流。

## License

MIT — see [LICENSE](LICENSE).
