import type { SceneNode } from "@zephyr3d/scene";

export type WardrobeCalibrationLayer =
  | "auto"
  | "body"
  | "inner"
  | "middle"
  | "outer"
  | "shoe";

export type WardrobeCalibrationRegion =
  | "auto"
  | "top"
  | "bottom"
  | "full"
  | "feet"
  | "head";

export type WardrobeCalibrationTarget = SceneNode & {
  skinBindingName?: string;
};

export type WardrobeCalibrationSummary = {
  calibratedMeshCount: number;
  skippedMeshCount: number;
  targetVertexCount: number;
  movedVertexCount: number;
  trimmedMeshCount: number;
  removedTriangleCount: number;
};

export function clampPositive(value: unknown, fallback: number, min = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.max(min, num) : fallback;
}

export function normalizeLayer(value: unknown): WardrobeCalibrationLayer {
  const text = String(value ?? "").trim().toLowerCase();
  return text === "body" ||
    text === "inner" ||
    text === "middle" ||
    text === "outer" ||
    text === "shoe"
    ? text
    : "auto";
}

export function normalizeRegion(value: unknown): WardrobeCalibrationRegion {
  const text = String(value ?? "").trim().toLowerCase();
  return text === "top" ||
    text === "bottom" ||
    text === "full" ||
    text === "feet" ||
    text === "head"
    ? text
    : "auto";
}

export function normalizeNameTokens(...values: unknown[]) {
  return values
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter((value) => !!value)
    .join(" ");
}

export function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

export function regionsOverlap(
  reference: WardrobeCalibrationRegion,
  target: WardrobeCalibrationRegion,
) {
  return (
    reference === "full" ||
    target === "full" ||
    reference === target
  );
}
