export type RenderProfile = "auto" | "standard" | "smooth" | "detail";

export const renderProfiles: readonly RenderProfile[];
export const defaultBudgetStorageKey: string;
export function normalizeRenderProfile(value: string | null | undefined): RenderProfile;

export interface LightProfile {
  readonly shadowSize: number;
  readonly shadowStrength: number;
  readonly shadowPeriod: number;
  readonly spots: number;
  readonly pointLights: number;
  readonly emissiveWindows: number;
  readonly heroShadow: boolean;
  readonly surfaceDetail: boolean;
  readonly movingShadows: boolean;
}

export interface ShadowRefreshConfig {
  readonly period: number;
  readonly idlePeriod: number;
  readonly maxDisplacement: number;
}

export class MobileRenderBudget {
  constructor(mode?: RenderProfile);
  readonly profile: RenderProfile;
  readonly lighting: LightProfile;
  readonly directionalShadowRefresh: ShadowRefreshConfig | undefined;
  readonly distanceTier: number;
  cycle(): RenderProfile;
  pixelRatio(w: number, h: number, dpr: number): number;
  observe(elapsedMs: number): boolean;
  due(nowMs: number, force?: boolean): boolean;
}
