export type QualityTier = "low" | "medium" | "high";
export type QualityInput = QualityTier | boolean;
export type VegetationStride = 0 | 1 | 3 | 6;

export interface InstanceBudgetOptions {
  mobile?: boolean;
  quality?: QualityInput;
  maxCount?: number;
  desktopRange?: number;
}

export interface InstanceBudget {
  count: number;
  range: number;
}

export interface DirtyInstanceRange {
  start: number;
  count: number;
}

export function resolveQualityTier(mode: QualityInput): QualityTier;
export function groundVegetationStride(mode: QualityInput, mobile?: boolean): VegetationStride;
export function decorativeInstanceBudget(options?: InstanceBudgetOptions): InstanceBudget;
export function computeDirtyInstanceRange(
  applied: ArrayLike<number>,
  desired: ArrayLike<number>,
  length?: number
): DirtyInstanceRange | null;
