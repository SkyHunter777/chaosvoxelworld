import { Matrix4x4, Vector3 } from "@zephyr3d/base";
import { getEngine, type Mesh, type SceneNode, type SkinBinding } from "@zephyr3d/scene";
import {
  clampPositive,
  includesAny,
  normalizeLayer,
  normalizeNameTokens,
  normalizeRegion,
  regionsOverlap,
  type WardrobeCalibrationLayer,
  type WardrobeCalibrationRegion,
  type WardrobeCalibrationSummary,
  type WardrobeCalibrationTarget,
} from "./shared";
import { readMeshIndexData, readMeshPositionData, readMeshSkinningData } from "./mesh-io";
import {
  createRuntimePrimitiveOverride,
  restoreRuntimePrimitiveOverride,
  type RuntimePrimitiveOverride,
} from "./primitive-override";

type OutfitPartScriptLike = {
  __editorPluginType?: string;
  enabled?: boolean;
  runtimeResolvedMode?: string;
  slot?: string;
  calibrationEnabled?: boolean;
  calibrationLayer?: string;
  calibrationRegion?: string;
  calibrationPushbackClearance?: number;
  calibrationMaxPushbackDistance?: number;
  calibrationPushbackFalloff?: number;
  calibrationPenetrationTolerance?: number;
  calibrationTrimHiddenTriangles?: boolean;
  calibrationBodySearchRadius?: number;
  calibrationReferenceRayCellSize?: number;
  calibrationTrimRayExtension?: number;
  calibrationTrimInwardFalloff?: number;
  calibrationTrimEdgeFalloffMode?: string;
  calibrationTrimEdgeFalloff?: number;
  calibrationTrimWeightThreshold?: number;
  calibrationTrimMaxShellThickness?: number;
  calibrationTrimBodyDepth?: number;
  calibrationBodyBindingDataByMesh?: string;
  calibrationBodyBindingSignatureByMesh?: string;
};

type ScriptAttachmentLike = {
  script?: string;
  config?: any;
};

type SceneNodeWithScriptAttachments = SceneNode & {
  script?: string;
  scriptConfig?: any;
  scripts?: ScriptAttachmentLike[];
};

type WardrobeHostScriptConfigData = {
  __editorPluginType?: string;
  bodyRegions?: Array<{
    name?: string;
    nodeId?: string;
    useAsCalibrationReference?: boolean;
  }>;
};

type MeshCandidate = {
  mesh: Mesh;
  partHostNode: SceneNode;
  layer: WardrobeCalibrationLayer;
  region: WardrobeCalibrationRegion;
  pushbackEnabled: boolean;
  pushbackClearance: number;
  maxPushbackDistance: number;
  pushbackFalloff: number;
  penetrationTolerance: number;
  trimHiddenTriangles: boolean;
  bodySearchRadius: number;
  referenceRayCellSize: number;
  trimRayExtension: number;
  trimInwardFalloff: number;
  trimEdgeFalloffMode: "ring" | "distance";
  trimEdgeFalloff: number;
  trimWeightThreshold: number;
  trimMaxShellThickness: number;
  trimBodyDepth: number;
  bodyBindingDataByMesh: string;
  bodyBindingSignatureByMesh: string;
};

type LoadedMesh = MeshCandidate & {
  basePositions: Float32Array;
  indices: Uint32Array;
  worldPositions: Float32Array;
  blendIndices: Float32Array | null;
  blendWeights: Float32Array | null;
  jointNamesByVertex?: string[][];
  cachedBodyBinding: SerializedBodyBindingMeshEntry | null;
  vertexAdjacency?: number[][];
  vertexTriangleAdjacency?: number[][];
};

type BodyReferenceMesh = {
  mesh: Mesh;
  region: WardrobeCalibrationRegion;
};

type LoadedBodyReferenceMesh = BodyReferenceMesh & {
  positions: Float32Array;
  indices: Uint32Array;
  worldPositions: Float32Array;
  blendIndices: Float32Array | null;
  blendWeights: Float32Array | null;
  jointNamesByVertex?: string[][];
  triangleJointSemanticTagsCache?: Map<string, string[]>;
};

type TriangleReferenceMesh = {
  mesh: Mesh;
  layer?: WardrobeCalibrationLayer;
  outfitId?: string;
  region: WardrobeCalibrationRegion;
  indices: Uint32Array;
  worldPositions: Float32Array;
};

type TriangleTrimResult = {
  indices: Uint32Array | null;
  removedTriangleCount: number;
  debugStats?: Record<string, number>;
};

type BindPoseState = {
  skeletons: SkinBinding[];
  nodeTransforms: Array<{
    node: SceneNode;
    position: [number, number, number];
    rotation: [number, number, number, number];
    scale: [number, number, number];
  }>;
};

type SpatialPoint = {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
};

type SpatialIndex = {
  cellSize: number;
  cells: Map<string, SpatialPoint[]>;
};

type TriangleHit = {
  meshIndex: number;
  triangleOrdinal: number;
  triangleIndices: [number, number, number];
  barycentrics: [number, number, number];
  closestPoint: [number, number, number];
  distanceSq: number;
  normal: [number, number, number];
};

type RayTriangleHit = {
  meshIndex: number;
  triangleOrdinal: number;
  triangleIndices: [number, number, number];
  distance: number;
  normal: [number, number, number];
  layer: WardrobeCalibrationLayer | null;
  outfitId: string | null;
};

type SegmentTriangleHit = {
  meshIndex: number;
  triangleOrdinal: number;
  triangleIndices: [number, number, number];
  distance: number;
  normal: [number, number, number];
  layer: WardrobeCalibrationLayer | null;
  outfitId: string | null;
};

type BodyTriangleRecord = {
  id: number;
  meshIndex: number;
  triangleOrdinal: number;
  region: WardrobeCalibrationRegion;
  triangleIndices: [number, number, number];
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  normal: [number, number, number];
};

type BodyTriangleSpatialIndex = {
  cellSize: number;
  cells: Map<string, BodyTriangleRecord[]>;
};

type TriangleReferenceScene = {
  meshes: TriangleReferenceMesh[];
  index: BodyTriangleSpatialIndex | null;
};

type MeshSkinningData = Awaited<ReturnType<typeof readMeshSkinningData>>;

type BodyBinding = {
  meshIndex: number;
  triangleIndices: [number, number, number];
  barycentrics: [number, number, number];
  localOffset: [number, number, number];
  normal: [number, number, number];
};

type SerializedBodyBinding = {
  meshIndex: number;
  triangleIndices: [number, number, number];
  barycentrics: [number, number, number];
  localOffset: [number, number, number];
  normal: [number, number, number];
};

type SerializedBodyBindingMeshEntry = {
  version: number;
  meshId: string;
  bodyReferenceIds: string[];
  vertexCount: number;
  bindings: Array<SerializedBodyBinding | null>;
};

type CalibrationResult = {
  movedVertexCount: number;
  positions: Float32Array | null;
  normals: Float32Array | null;
  indices: Uint32Array | null;
  removedTriangleCount: number;
  debug: {
    reason: string;
    bindingSource: "cached" | "runtime" | "none";
    referenceCount: number;
    bodyReferenceCount: number;
    penetrationVertexCount: number;
    influencedVertexCount: number;
    penetrationSeedTriangleCount: number;
    penetrationRayHitCount: number;
    bodySampleCount: number;
    bindingCount: number;
    movedVertexCount: number;
    removedTriangleCount: number;
    stableHiddenVertexCount: number;
    averagePenetrationScore: number;
    averagePenetrationWeight: number;
    averageStableHiddenCoverage: number;
    effectiveBodySearchRadius: number;
    effectiveMaxMove: number;
    detectionStats?: Record<string, number>;
    movementStats?: Record<string, number>;
    stableHiddenTrimStats?: Record<string, number>;
    triangleTrimStats?: Record<string, number>;
    sharedBodyObservationStats?: Record<string, number>;
  };
};

type PenetrationSeedBuildResult = {
  triangleScores: Float32Array;
  triangleHitCounts: Uint16Array;
  rayHitCount: number;
  bodySampleCount: number;
  detectionStats: Record<string, number>;
  sharedBodyObservationStats?: Record<string, number>;
};

type PenetrationInfluenceWeightResult = {
  trianglePenetrationSeeds: Uint8Array;
  triangleInfluenceWeights: Float32Array;
  vertexInfluenceWeights: Float32Array;
  penetratingVertices: Uint8Array;
  penetrationSeedTriangleCount: number;
};

type StableHiddenTrimCoverageResult = {
  bodyCoverage: Float32Array;
  coveredVertices: Uint8Array;
  trimVertexWeights: Float32Array;
  stableHiddenVertexCount: number;
  averageStableHiddenCoverage: number;
  debugStats?: Record<string, number>;
};

type SharedBodySampleObservation = {
  surfacePoint: [number, number, number];
  axis: [number, number, number] | null;
  axisAlignment: number;
  segmentLength: number;
  outwardDepth: number;
  lateralDistance: number;
  allowsLateralRecovery: boolean;
  probeBias: number;
  availableDistance: number;
  blockerDepth: number | null;
  normalValid: boolean;
  referenceAvailable: boolean;
  directionValid: boolean;
};

type SharedBodySampleObservationBuildResult = {
  observations: Array<SharedBodySampleObservation | null>;
  bodySampleCount: number;
  debugStats: Record<string, number>;
};

type SharedTrimSampleState = "no-hit" | "shell-too-thin" | "shell-too-thick" | "accepted";

type SharedTrimSampleObservation = {
  state: SharedTrimSampleState;
  validSample: boolean;
  sampleCoverage: number;
};

type SharedTrimVertexObservation = {
  finalCoverage: number;
  validSamples: number;
  noBlockingHitCount: number;
  shellTooThinCount: number;
  shellTooThickCount: number;
  fallbackSampleUsed: number;
  fallbackSampleRecoveredNoHit: number;
  fallbackSampleRecoveredShell: number;
  primaryFinalCoverage: number;
};

type SharedTrimObservationBuildResult = {
  observations: Array<SharedTrimVertexObservation | null>;
  debugStats: Record<string, number>;
};

type BodyBindingBuildResult = {
  bindings: Array<BodyBinding | null>;
  source: "cached" | "runtime";
};

type MeshBindingCacheMap = Record<string, SerializedBodyBindingMeshEntry>;

const hostCalibrationStates = new WeakMap<
  SceneNode,
  {
    overrides: RuntimePrimitiveOverride[];
  }
>();
const hostCalibrationTasks = new WeakMap<
  SceneNode,
  {
    running: Promise<WardrobeCalibrationSummary> | null;
    scheduled: Promise<WardrobeCalibrationSummary> | null;
    rerunRequested: boolean;
  }
>();

const DEFAULT_PUSHBACK_CLEARANCE = 0.002;
const DEFAULT_MAX_PUSHBACK_DISTANCE = 0.015;
const DEFAULT_PUSHBACK_FALLOFF = 3;
const DEFAULT_PENETRATION_TOLERANCE = 0.001;
const DEFAULT_BODY_SEARCH_RADIUS = 0.03;
const DEFAULT_TRIM_RAY_EXTENSION = 0.03;
const DEFAULT_TRIM_INWARD_FALLOFF = 3;
const DEFAULT_TRIM_EDGE_FALLOFF = 2;
const DEFAULT_TRIM_WEIGHT_THRESHOLD = 0.72;
const DEFAULT_TRIM_BODY_DEPTH = 0;
const GLOBAL_CALIBRATION_API_KEY = "__wardrobeCalibrationApi";
const GLOBAL_CALIBRATION_DEBUG_KEY = "__wardrobeCalibrationDebug";
const ASYNC_CHUNK_SIZE = 2048;
const BODY_BINDING_MIN_SEARCH_RADIUS = 0.06;
const BODY_BINDING_MAX_SEARCH_RADIUS = 0.12;
const BODY_MIN_MAX_MOVE = 0.08;
const BODY_OCCLUSION_MIN_SAMPLE_RADIUS = 0.0025;
const BODY_OCCLUSION_MAX_SAMPLE_RADIUS = 0.0075;
const BODY_BINDING_CACHE_VERSION = 3;

type CalibrationPassDiagnostics = {
  transientZeroBinding: boolean;
};

function isCalibrationDebugEnabled() {
  return (globalThis as Record<string, unknown>)[GLOBAL_CALIBRATION_DEBUG_KEY] === true;
}

function calibrationDebugLog(message: string, ...args: unknown[]) {
  if (!isCalibrationDebugEnabled()) {
    return;
  }
  console.log(message, ...args);
}

function normalizeScriptPath(path: unknown) {
  return String(path ?? "").trim().toLowerCase().replace(/\\/g, "/");
}

function sanitizeStringArray(value: unknown) {
  return Array.isArray(value)
    ? [...new Set(value.map((item) => String(item ?? "").trim()).filter((item) => !!item))]
    : [];
}

function getTriangleSceneOutfitId(mesh: Mesh) {
  return String(mesh.parent?.persistentId ?? mesh.persistentId ?? "").trim();
}

function parseBodyBindingCacheMap(source: unknown): MeshBindingCacheMap {
  const text = String(source ?? "").trim();
  if (!text) {
    return {};
  }
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: MeshBindingCacheMap = {};
    for (const [meshId, value] of Object.entries(parsed)) {
      const normalizedMeshId = String(meshId ?? "").trim();
      if (!normalizedMeshId) {
        continue;
      }
      const parsedValue =
        typeof value === "string"
          ? (() => {
              try {
                return JSON.parse(value);
              } catch {
                return null;
              }
            })()
          : value;
      if (!parsedValue || typeof parsedValue !== "object" || Array.isArray(parsedValue)) {
        continue;
      }
      const entry = parsedValue as Partial<SerializedBodyBindingMeshEntry>;
      result[normalizedMeshId] = {
        version: Number(entry.version) || 1,
        meshId: String(entry.meshId ?? normalizedMeshId).trim() || normalizedMeshId,
        bodyReferenceIds: sanitizeStringArray(entry.bodyReferenceIds),
        vertexCount: Math.max(0, Number(entry.vertexCount) || 0),
        bindings: Array.isArray(entry.bindings)
          ? entry.bindings.map((binding) => {
              if (!binding || typeof binding !== "object" || Array.isArray(binding)) {
                return null;
              }
              const item = binding as Partial<SerializedBodyBinding>;
              const meshIndex = Number(item.meshIndex);
              const triangleIndices = Array.isArray(item.triangleIndices)
                ? item.triangleIndices.slice(0, 3).map((v) => Number(v) || 0)
                : [];
              const barycentrics = Array.isArray(item.barycentrics)
                ? item.barycentrics.slice(0, 3).map((v) => Number(v) || 0)
                : [];
              const localOffset = Array.isArray(item.localOffset)
                ? item.localOffset.slice(0, 3).map((v) => Number(v) || 0)
                : [];
              const normal = Array.isArray(item.normal)
                ? item.normal.slice(0, 3).map((v) => Number(v) || 0)
                : [];
              if (
                !Number.isFinite(meshIndex) ||
                triangleIndices.length !== 3 ||
                barycentrics.length !== 3 ||
                localOffset.length !== 3 ||
                normal.length !== 3
              ) {
                return null;
              }
              return {
                meshIndex,
                triangleIndices: triangleIndices as [number, number, number],
                barycentrics: barycentrics as [number, number, number],
                localOffset: localOffset as [number, number, number],
                normal: normal as [number, number, number],
              } satisfies SerializedBodyBinding;
            })
          : [],
      };
    }
    return result;
  } catch {
    return {};
  }
}

function parseStringMap(source: unknown): Record<string, string> {
  const text = String(source ?? "").trim();
  if (!text) {
    return {};
  }
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const normalizedKey = String(key ?? "").trim();
      if (!normalizedKey) {
        continue;
      }
      const normalizedValue = String(value ?? "").trim();
      if (!normalizedValue) {
        continue;
      }
      result[normalizedKey] = normalizedValue;
    }
    return result;
  } catch {
    return {};
  }
}

function serializeStringMap(value: Record<string, string>) {
  const entries = Object.entries(value)
    .map(([key, encoded]) => [String(key ?? "").trim(), String(encoded ?? "").trim()] as const)
    .filter(([key, encoded]) => !!key && !!encoded)
    .sort((a, b) => a[0].localeCompare(b[0]));
  return entries.length > 0 ? JSON.stringify(Object.fromEntries(entries)) : "";
}

function getWardrobeHostSearchScope(host: SceneNode | null) {
  if (!host) {
    return null;
  }
  return (
    (typeof (host as any)?.getPrefabNode === "function" && (host as any).getPrefabNode()) ||
    host.scene?.rootNode ||
    host
  );
}

function resolveSceneNodeById(host: SceneNode | null, id: string) {
  const normalizedId = String(id ?? "").trim();
  if (!host || !normalizedId) {
    return null;
  }
  return getWardrobeHostSearchScope(host)?.findNodeById?.(normalizedId) ?? null;
}

function isOutfitPartScriptPath(path: unknown) {
  return /(^|\/)outfitpart(\.ts|\.js)?$/.test(normalizeScriptPath(path));
}

function isWardrobeHostScriptPath(path: unknown) {
  return /(^|\/)wardrobehost(\.ts|\.js)?$/.test(normalizeScriptPath(path));
}

function getScriptAttachments(host: SceneNode) {
  return Array.isArray((host as SceneNodeWithScriptAttachments).scripts)
    ? [...(((host as SceneNodeWithScriptAttachments).scripts ?? []) as ScriptAttachmentLike[])]
    : [];
}

function getOutfitPartRuntimeScript(node: SceneNode) {
  return getEngine()
    .getScriptObjects<any>(node)
    .find((script) => String(script?.__editorPluginType ?? "").trim() === "outfitPart") as OutfitPartScriptLike | undefined;
}

function getOutfitPartConfig(node: SceneNode) {
  const attachments = getScriptAttachments(node);
  const attachment = attachments.find(
    (item) =>
      String((item?.config as any)?.__editorPluginType ?? "").trim() === "outfitPart" ||
      isOutfitPartScriptPath(item?.script),
  );
  if (attachment?.config && typeof attachment.config === "object" && !Array.isArray(attachment.config)) {
    return attachment.config as OutfitPartScriptLike;
  }
  const directConfig = (node as SceneNodeWithScriptAttachments).scriptConfig;
  if (
    directConfig &&
    typeof directConfig === "object" &&
    !Array.isArray(directConfig) &&
    (
      String((directConfig as any).__editorPluginType ?? "").trim() === "outfitPart" ||
      isOutfitPartScriptPath((node as SceneNodeWithScriptAttachments).script)
    )
  ) {
    return directConfig as OutfitPartScriptLike;
  }
  return undefined;
}

function getMutableOutfitPartConfig(node: SceneNode) {
  const attachments = getScriptAttachments(node);
  const attachmentIndex = attachments.findIndex(
    (item) =>
      String((item?.config as any)?.__editorPluginType ?? "").trim() === "outfitPart" ||
      isOutfitPartScriptPath(item?.script),
  );
  if (attachmentIndex >= 0) {
    const liveAttachments = Array.isArray((node as SceneNodeWithScriptAttachments).scripts)
      ? (((node as SceneNodeWithScriptAttachments).scripts ?? []) as ScriptAttachmentLike[])
      : [];
    const liveConfig = liveAttachments[attachmentIndex]?.config;
    if (liveConfig && typeof liveConfig === "object" && !Array.isArray(liveConfig)) {
      return liveConfig as OutfitPartScriptLike;
    }
  }
  const directConfig = (node as SceneNodeWithScriptAttachments).scriptConfig;
  if (
    directConfig &&
    typeof directConfig === "object" &&
    !Array.isArray(directConfig) &&
    (
      String((directConfig as any).__editorPluginType ?? "").trim() === "outfitPart" ||
      isOutfitPartScriptPath((node as SceneNodeWithScriptAttachments).script)
    )
  ) {
    return directConfig as OutfitPartScriptLike;
  }
  return null;
}

function getWardrobeHostRuntimeScript(node: SceneNode) {
  return getEngine()
    .getScriptObjects<any>(node)
    .find((script) => String(script?.__editorPluginType ?? "").trim() === "wardrobeHost") as
      | WardrobeHostScriptConfigData
      | undefined;
}

function getWardrobeHostConfig(node: SceneNode) {
  const attachments = getScriptAttachments(node);
  const attachment = attachments.find(
    (item) =>
      String((item?.config as any)?.__editorPluginType ?? "").trim() === "wardrobeHost" ||
      isWardrobeHostScriptPath(item?.script),
  );
  if (attachment?.config && typeof attachment.config === "object" && !Array.isArray(attachment.config)) {
    return attachment.config as WardrobeHostScriptConfigData;
  }
  const directConfig = (node as SceneNodeWithScriptAttachments).scriptConfig;
  if (
    directConfig &&
    typeof directConfig === "object" &&
    !Array.isArray(directConfig) &&
    (
      String((directConfig as any).__editorPluginType ?? "").trim() === "wardrobeHost" ||
      isWardrobeHostScriptPath((node as SceneNodeWithScriptAttachments).script)
    )
  ) {
    return directConfig as WardrobeHostScriptConfigData;
  }
  return undefined;
}

function normalizeSlot(slot: unknown) {
  return String(slot ?? "").trim().toLowerCase();
}

function inferLayer(
  script: OutfitPartScriptLike | undefined,
  host: SceneNode,
  mesh: Mesh,
): WardrobeCalibrationLayer {
  const configured = normalizeLayer(script?.calibrationLayer);
  if (configured !== "auto") {
    return configured;
  }
  const text = normalizeNameTokens(script?.slot, host.name, mesh.name, (mesh as any).prefabId);
  if (includesAny(text, ["body", "basebody", "avatarbody", "nude"])) {
    return "body";
  }
  if (includesAny(text, ["shoe", "boot", "sneaker", "heel"])) {
    return "shoe";
  }
  if (includesAny(text, ["inner", "under", "base", "underwear", "undershirt", "lining"])) {
    return "inner";
  }
  if (includesAny(text, ["middle", "mid", "shirt", "vest", "sweater", "hoodie"])) {
    return "middle";
  }
  if (includesAny(text, ["outer", "coat", "jacket", "robe", "cloak", "over"])) {
    return "outer";
  }
  return "outer";
}

function inferRegion(
  script: { calibrationRegion?: string; slot?: string } | undefined,
  host: SceneNode,
  mesh: Mesh,
): WardrobeCalibrationRegion {
  const configured = normalizeRegion(script?.calibrationRegion);
  if (configured !== "auto") {
    return configured;
  }
  const slot = normalizeSlot(script?.slot);
  if (slot.includes("hair") || slot.includes("head")) {
    return "head";
  }
  const text = normalizeNameTokens(slot, host.name, mesh.name, (mesh as any).prefabId);
  if (includesAny(text, ["shoe", "boot", "foot", "feet"])) {
    return "feet";
  }
  if (includesAny(text, ["pant", "pants", "trouser", "skirt", "short", "leg", "bottom"])) {
    return "bottom";
  }
  if (includesAny(text, ["shirt", "coat", "jacket", "top", "upper", "torso", "chest"])) {
    return "top";
  }
  if (includesAny(text, ["head", "face", "hair"])) {
    return "head";
  }
  return "full";
}

function collectOutfitPartHosts(wardrobeHost: SceneNode) {
  const hosts: Array<{ node: SceneNode; script: OutfitPartScriptLike; source: "runtime" | "config" }> = [];
  wardrobeHost.iterate((node) => {
    const runtimeScript = getOutfitPartRuntimeScript(node);
    const configScript = getOutfitPartConfig(node);
    const script = runtimeScript ?? configScript;
    if (script && script.enabled !== false) {
      hosts.push({
        node,
        script,
        source: runtimeScript ? "runtime" : "config",
      });
    }
    return false;
  });
  return hosts;
}

function iterateNodeSelfAndDescendants(root: SceneNode, visitor: (node: SceneNode) => void) {
  visitor(root);
  root.iterate((node) => {
    if (node !== root) {
      visitor(node);
    }
    return false;
  });
}

function collectMeshCandidates(wardrobeHost: SceneNode) {
  const partHosts = collectOutfitPartHosts(wardrobeHost);
  const candidates: MeshCandidate[] = [];
  for (const partHost of partHosts) {
    const pushbackEnabled = partHost.script.calibrationEnabled !== false;
    const trimHiddenTriangles = partHost.script.calibrationTrimHiddenTriangles !== false;
    if (!pushbackEnabled && !trimHiddenTriangles) {
      continue;
    }
    iterateNodeSelfAndDescendants(partHost.node, (node) => {
      if (!node.isMesh() || !node.primitive) {
        return;
      }
      const mesh = node as Mesh;
      const layer = inferLayer(partHost.script, partHost.node, mesh);
      const region = inferRegion(partHost.script, partHost.node, mesh);
      if (layer === "outer" || layer === "middle" || layer === "inner") {
        candidates.push({
          mesh,
          partHostNode: partHost.node,
          layer,
          region,
          pushbackEnabled,
          pushbackClearance: clampPositive(
            partHost.script.calibrationPushbackClearance,
            DEFAULT_PUSHBACK_CLEARANCE,
            0,
          ),
          maxPushbackDistance: clampPositive(
            partHost.script.calibrationMaxPushbackDistance,
            DEFAULT_MAX_PUSHBACK_DISTANCE,
            0,
          ),
          pushbackFalloff: clampPositive(
            partHost.script.calibrationPushbackFalloff,
            DEFAULT_PUSHBACK_FALLOFF,
            1,
          ),
          penetrationTolerance: clampPositive(
            partHost.script.calibrationPenetrationTolerance,
            DEFAULT_PENETRATION_TOLERANCE,
            0,
          ),
          trimHiddenTriangles,
          bodySearchRadius: clampPositive(
            partHost.script.calibrationBodySearchRadius,
            DEFAULT_BODY_SEARCH_RADIUS,
            0.001,
          ),
          referenceRayCellSize: clampPositive(
            partHost.script.calibrationReferenceRayCellSize,
            0.015,
            0.001,
          ),
          trimRayExtension: clampPositive(
            partHost.script.calibrationTrimRayExtension,
            DEFAULT_TRIM_RAY_EXTENSION,
            0.001,
          ),
          trimInwardFalloff: clampPositive(
            partHost.script.calibrationTrimInwardFalloff,
            DEFAULT_TRIM_INWARD_FALLOFF,
            1,
          ),
          trimEdgeFalloffMode:
            String(partHost.script.calibrationTrimEdgeFalloffMode ?? "ring").trim().toLowerCase() === "distance"
              ? "distance"
              : "ring",
          trimEdgeFalloff: clampPositive(
            partHost.script.calibrationTrimEdgeFalloff,
            DEFAULT_TRIM_EDGE_FALLOFF,
            0,
          ),
          trimWeightThreshold: Math.max(
            0,
            Math.min(
              1,
              clampPositive(
                partHost.script.calibrationTrimWeightThreshold,
                DEFAULT_TRIM_WEIGHT_THRESHOLD,
                0,
              ),
            ),
          ),
          trimMaxShellThickness: clampPositive(
            partHost.script.calibrationTrimMaxShellThickness,
            0,
            0,
          ),
          trimBodyDepth: clampPositive(
            partHost.script.calibrationTrimBodyDepth,
            DEFAULT_TRIM_BODY_DEPTH,
            0,
          ),
          bodyBindingDataByMesh: String(partHost.script.calibrationBodyBindingDataByMesh ?? "").trim(),
          bodyBindingSignatureByMesh: String(partHost.script.calibrationBodyBindingSignatureByMesh ?? "").trim(),
        });
      }
    });
  }
  return candidates;
}

function collectBodyReferenceMeshes(wardrobeHost: SceneNode) {
  const hostScript = getWardrobeHostRuntimeScript(wardrobeHost) ?? getWardrobeHostConfig(wardrobeHost);
  const references: BodyReferenceMesh[] = [];
  const seen = new Set<string>();
  const bodyRegions = Array.isArray(hostScript?.bodyRegions) ? hostScript.bodyRegions : [];
  for (const entry of bodyRegions) {
    if (entry?.useAsCalibrationReference === false) {
      continue;
    }
    const nodeId = String(entry?.nodeId ?? "").trim();
    const regionNode = resolveSceneNodeById(wardrobeHost, nodeId);
    if (!regionNode) {
      continue;
    }
    iterateNodeSelfAndDescendants(regionNode, (node) => {
      if (!node.isMesh() || !node.primitive) {
        return;
      }
      const mesh = node as Mesh;
      const meshId = String(mesh.persistentId ?? "");
      if (!meshId || seen.has(meshId)) {
        return;
      }
      seen.add(meshId);
      references.push({
        mesh,
        region: inferRegion(undefined, wardrobeHost, mesh),
      });
    });
  }
  return references;
}

function describeNode(node: SceneNode) {
  return `${String(node.name ?? "<unnamed>")}#${String(node.persistentId ?? "")}`;
}

function collectSkeletons(root: SceneNode) {
  const seen = new Set<string>();
  const skeletons: SkinBinding[] = [];
  root.iterate((node) => {
    for (const ref of node.animationSet.skeletons as any[]) {
      const skeleton = ref?.get?.() as SkinBinding | null;
      const id = String(skeleton?.persistentId ?? "");
      if (skeleton && !seen.has(id)) {
        seen.add(id);
        skeletons.push(skeleton);
      }
    }
    return false;
  });
  return skeletons;
}

function captureBindPoseState(root: SceneNode): BindPoseState {
  const skeletons = collectSkeletons(root);
  const nodeMap = new Map<string, SceneNode>();
  for (const skeleton of skeletons) {
    for (const joint of skeleton.joints) {
      nodeMap.set(joint.persistentId, joint);
    }
    if (skeleton.rig.rootJoint) {
      nodeMap.set(skeleton.rig.rootJoint.persistentId, skeleton.rig.rootJoint);
    }
  }
  return {
    skeletons,
    nodeTransforms: [...nodeMap.values()].map((node) => ({
      node,
      position: [node.position.x, node.position.y, node.position.z],
      rotation: [node.rotation.x, node.rotation.y, node.rotation.z, node.rotation.w],
      scale: [node.scale.x, node.scale.y, node.scale.z],
    })),
  };
}

function applyBindPose(state: BindPoseState) {
  for (const skeleton of state.skeletons) {
    skeleton.computeBindPose();
    skeleton.apply();
  }
}

function restoreBindPoseState(state: BindPoseState) {
  for (const item of state.nodeTransforms) {
    item.node.position.setXYZ(item.position[0], item.position[1], item.position[2]);
    item.node.rotation.setXYZW(
      item.rotation[0],
      item.rotation[1],
      item.rotation[2],
      item.rotation[3],
    );
    item.node.scale.setXYZ(item.scale[0], item.scale[1], item.scale[2]);
  }
  for (const skeleton of state.skeletons) {
    skeleton.apply();
  }
}

function transformPositionsToWorld(mesh: Mesh, localPositions: Float32Array) {
  const out = new Float32Array(localPositions.length);
  const worldMatrix = mesh.worldMatrix;
  const v = new Vector3();
  const dst = new Vector3();
  for (let i = 0; i + 2 < localPositions.length; i += 3) {
    v.setXYZ(localPositions[i], localPositions[i + 1], localPositions[i + 2]);
    worldMatrix.transformPointAffine(v, dst);
    out[i] = dst.x;
    out[i + 1] = dst.y;
    out[i + 2] = dst.z;
  }
  return out;
}

function computeVertexNormals(positions: Float32Array, indices: Uint32Array) {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const ia = indices[i] * 3;
    const ib = indices[i + 1] * 3;
    const ic = indices[i + 2] * 3;
    if (
      ic + 2 >= positions.length ||
      ib + 2 >= positions.length ||
      ia + 2 >= positions.length
    ) {
      continue;
    }
    const ax = positions[ia];
    const ay = positions[ia + 1];
    const az = positions[ia + 2];
    const bx = positions[ib];
    const by = positions[ib + 1];
    const bz = positions[ib + 2];
    const cx = positions[ic];
    const cy = positions[ic + 1];
    const cz = positions[ic + 2];
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    normals[ia] += nx;
    normals[ia + 1] += ny;
    normals[ia + 2] += nz;
    normals[ib] += nx;
    normals[ib + 1] += ny;
    normals[ib + 2] += nz;
    normals[ic] += nx;
    normals[ic + 1] += ny;
    normals[ic + 2] += nz;
  }
  for (let i = 0; i + 2 < normals.length; i += 3) {
    const x = normals[i];
    const y = normals[i + 1];
    const z = normals[i + 2];
    const len = Math.hypot(x, y, z);
    if (len > 1e-6) {
      normals[i] = x / len;
      normals[i + 1] = y / len;
      normals[i + 2] = z / len;
    } else {
      normals[i] = 0;
      normals[i + 1] = 1;
      normals[i + 2] = 0;
    }
  }
  return normals;
}

function skinToCurrentLocal(
  mesh: WardrobeCalibrationTarget,
  basePositions: Float32Array,
  skinning?: MeshSkinningData | null,
) {
  const skeletonId = String(mesh.skinBindingName ?? "");
  const skeleton =
    skeletonId && typeof (mesh as any).findSkeletonById === "function"
      ? ((mesh as any).findSkeletonById(skeletonId) as SkinBinding | null)
      : null;
  if (!skeleton) {
    return basePositions.slice();
  }
  const invWorldMatrix =
    ((mesh as any).invWorldMatrix as Matrix4x4 | undefined) ??
    Matrix4x4.invertAffine(mesh.worldMatrix);
  const loadSkinning = skinning ? Promise.resolve(skinning) : readMeshSkinningData(mesh as Mesh);
  return loadSkinning.then((resolvedSkinning) => {
    if (!resolvedSkinning.blendIndices || !resolvedSkinning.blendWeights) {
      return basePositions.slice();
    }
    return skeleton.skinPositionsToLocal(
      basePositions,
      resolvedSkinning.blendIndices,
      resolvedSkinning.blendWeights,
      invWorldMatrix,
      new Float32Array(basePositions.length),
    );
  });
}

async function loadCandidate(candidate: MeshCandidate): Promise<LoadedMesh> {
  const [basePositions, indices, skinning] = await Promise.all([
    readMeshPositionData(candidate.mesh),
    readMeshIndexData(candidate.mesh),
    readMeshSkinningData(candidate.mesh),
  ]);
  const localPositions = await skinToCurrentLocal(
    candidate.mesh as WardrobeCalibrationTarget,
    basePositions,
    skinning,
  );
  const meshId = String(candidate.mesh.persistentId ?? "").trim();
  const cachedBodyBinding =
    meshId && candidate.bodyBindingDataByMesh
      ? parseBodyBindingCacheMap(candidate.bodyBindingDataByMesh)[meshId] ?? null
      : null;
  return {
    ...candidate,
    basePositions,
    indices,
    worldPositions: transformPositionsToWorld(candidate.mesh, localPositions),
    blendIndices: skinning.blendIndices,
    blendWeights: skinning.blendWeights,
    jointNamesByVertex: getJointNamesByVertex(candidate.mesh, skinning.blendIndices, skinning.blendWeights),
    cachedBodyBinding,
  };
}

async function loadBodyReference(reference: BodyReferenceMesh): Promise<LoadedBodyReferenceMesh> {
  const [positions, indices, skinning] = await Promise.all([
    readMeshPositionData(reference.mesh),
    readMeshIndexData(reference.mesh),
    readMeshSkinningData(reference.mesh),
  ]);
  const localPositions = await skinToCurrentLocal(
    reference.mesh as WardrobeCalibrationTarget,
    positions,
    skinning,
  );
  return {
    ...reference,
    positions: localPositions,
    indices,
    worldPositions: transformPositionsToWorld(reference.mesh, localPositions),
    blendIndices: skinning.blendIndices,
    blendWeights: skinning.blendWeights,
    jointNamesByVertex: getJointNamesByVertex(reference.mesh, skinning.blendIndices, skinning.blendWeights),
  };
}

function makeCellKey(cellSize: number, x: number, y: number, z: number) {
  return `${Math.floor(x / cellSize)}|${Math.floor(y / cellSize)}|${Math.floor(z / cellSize)}`;
}

function buildSpatialIndex(
  meshes: Array<Pick<LoadedMesh | LoadedBodyReferenceMesh, "worldPositions" | "indices">>,
  cellSize: number,
) {
  const cells = new Map<string, SpatialPoint[]>();
  for (const mesh of meshes) {
    const normals = computeVertexNormals(mesh.worldPositions, mesh.indices);
    for (let i = 0; i + 2 < mesh.worldPositions.length; i += 3) {
      const point: SpatialPoint = {
        x: mesh.worldPositions[i],
        y: mesh.worldPositions[i + 1],
        z: mesh.worldPositions[i + 2],
        nx: normals[i],
        ny: normals[i + 1],
        nz: normals[i + 2],
      };
      const key = makeCellKey(cellSize, point.x, point.y, point.z);
      const bucket = cells.get(key);
      if (bucket) {
        bucket.push(point);
      } else {
        cells.set(key, [point]);
      }
    }
  }
  return {
    cellSize,
    cells,
  } satisfies SpatialIndex;
}

function findNearestReference(
  index: SpatialIndex,
  x: number,
  y: number,
  z: number,
  maxDistance: number,
) {
  const cellRadius = Math.max(1, Math.ceil(maxDistance / index.cellSize));
  const baseX = Math.floor(x / index.cellSize);
  const baseY = Math.floor(y / index.cellSize);
  const baseZ = Math.floor(z / index.cellSize);
  let nearest: SpatialPoint | null = null;
  let nearestDistanceSq = maxDistance * maxDistance;
  for (let ix = -cellRadius; ix <= cellRadius; ix++) {
    for (let iy = -cellRadius; iy <= cellRadius; iy++) {
      for (let iz = -cellRadius; iz <= cellRadius; iz++) {
        const bucket = index.cells.get(`${baseX + ix}|${baseY + iy}|${baseZ + iz}`);
        if (!bucket) {
          continue;
        }
        for (const point of bucket) {
          const dx = x - point.x;
          const dy = y - point.y;
          const dz = z - point.z;
          const distanceSq = dx * dx + dy * dy + dz * dz;
          if (distanceSq < nearestDistanceSq) {
            nearestDistanceSq = distanceSq;
            nearest = point;
          }
        }
      }
    }
  }
  return nearest;
}

function cloneFloat32Array(source: Float32Array) {
  const out = new Float32Array(source.length);
  out.set(source);
  return out;
}

function countNonZeroValues(values: ArrayLike<number>) {
  let count = 0;
  for (let i = 0; i < values.length; i++) {
    if (values[i] > 0) {
      count++;
    }
  }
  return count;
}

function countValuesAtLeast(values: ArrayLike<number>, threshold: number) {
  let count = 0;
  for (let i = 0; i < values.length; i++) {
    if (values[i] >= threshold) {
      count++;
    }
  }
  return count;
}

function averageValues(values: ArrayLike<number>) {
  if (!values.length) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += Number(values[i]) || 0;
  }
  return sum / values.length;
}

function countBindings(bindings: Array<BodyBinding | null>) {
  let count = 0;
  for (const binding of bindings) {
    if (binding) {
      count++;
    }
  }
  return count;
}

function getEffectiveBodySearchRadius(target: LoadedMesh) {
  return Math.max(
    target.bodySearchRadius,
    Math.min(BODY_BINDING_MAX_SEARCH_RADIUS, BODY_BINDING_MIN_SEARCH_RADIUS),
  );
}

function getBodyTriangleIndexCellSize(target: LoadedMesh) {
  return Math.max(0.01, Math.min(target.bodySearchRadius, 0.05));
}

function getReferenceRayCellSize(target: LoadedMesh) {
  return Math.max(0.005, Math.min(target.referenceRayCellSize, 0.05));
}

function getStableTrimProbeReach(target: LoadedMesh) {
  return Math.max(target.bodySearchRadius, target.trimRayExtension);
}

function getEffectiveBodyMaxMove(target: LoadedMesh) {
  return Math.min(
    BODY_BINDING_MAX_SEARCH_RADIUS,
    Math.max(target.maxPushbackDistance * 6, target.trimRayExtension * 2, BODY_MIN_MAX_MOVE),
  );
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function dot3(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
) {
  return ax * bx + ay * by + az * bz;
}

function getOffsetDirectionMetrics(
  offsetX: number,
  offsetY: number,
  offsetZ: number,
  normalX: number,
  normalY: number,
  normalZ: number,
) {
  const segmentLength = Math.hypot(offsetX, offsetY, offsetZ);
  if (segmentLength <= 1e-6) {
    return null;
  }
  const axis = normalizeVector(offsetX, offsetY, offsetZ);
  const outwardDepth = dot3(offsetX, offsetY, offsetZ, normalX, normalY, normalZ);
  const lateralDistance = Math.sqrt(
    Math.max(0, segmentLength * segmentLength - outwardDepth * outwardDepth),
  );
  return {
    segmentLength,
    axis,
    outwardDepth,
    lateralDistance,
    axisAlignment: outwardDepth / segmentLength,
  };
}

function buildMinorDirectionalFallbacks(
  direction: [number, number, number],
  angleScale = 0.18,
) {
  const basis = buildHemisphereBasis(direction);
  const blendDirection = (x: number, y: number, z: number) =>
    normalizeVector(
      basis.normal[0] + x,
      basis.normal[1] + y,
      basis.normal[2] + z,
    );
  return [
    blendDirection(basis.tangent[0] * angleScale, basis.tangent[1] * angleScale, basis.tangent[2] * angleScale),
    blendDirection(-basis.tangent[0] * angleScale, -basis.tangent[1] * angleScale, -basis.tangent[2] * angleScale),
    blendDirection(
      basis.bitangent[0] * angleScale,
      basis.bitangent[1] * angleScale,
      basis.bitangent[2] * angleScale,
    ),
    blendDirection(
      -basis.bitangent[0] * angleScale,
      -basis.bitangent[1] * angleScale,
      -basis.bitangent[2] * angleScale,
    ),
  ] as Array<[number, number, number]>;
}

function findBlockingHitWithDirectionalFallback(
  target: LoadedMesh,
  index: BodyTriangleSpatialIndex | null,
  references: TriangleReferenceMesh[],
  origin: [number, number, number],
  direction: [number, number, number],
  maxDistance: number,
  region: WardrobeCalibrationRegion,
  fallbackAngleScale = 0.16,
  excludedMeshIndex?: number,
  debugStats?: Record<string, number>,
) {
  if (!index || references.length === 0) {
    return null;
  }
  if (debugStats) {
    debugStats.primaryQueries = (debugStats.primaryQueries ?? 0) + 1;
  }
  let blockerHit = findNearestBlockingHitAlongRay(
    target,
    index,
    references,
    origin,
    direction,
    maxDistance,
    region,
    excludedMeshIndex,
  );
  if (blockerHit) {
    return blockerHit;
  }
  const fallbackDirections = buildMinorDirectionalFallbacks(direction, fallbackAngleScale);
  for (const fallbackDirection of fallbackDirections) {
    if (debugStats) {
      debugStats.fallbackQueries = (debugStats.fallbackQueries ?? 0) + 1;
    }
    blockerHit = findNearestBlockingHitAlongRay(
      target,
      index,
      references,
      origin,
      fallbackDirection,
      maxDistance,
      region,
      excludedMeshIndex,
    );
    if (blockerHit) {
      if (debugStats) {
        debugStats.fallbackHits = (debugStats.fallbackHits ?? 0) + 1;
      }
      return blockerHit;
    }
  }
  return null;
}

function observeBodyDirectedSurfaceSamples(
  target: LoadedMesh,
  bodyReferences: LoadedBodyReferenceMesh[],
  bindings: Array<BodyBinding | null>,
  referenceScene: TriangleReferenceScene,
  options?: {
    excludedMeshIndex?: number;
    fallbackAngleScale?: number;
  },
): SharedBodySampleObservationBuildResult {
  const observations: Array<SharedBodySampleObservation | null> = new Array(bindings.length).fill(null);
  const debugStats: Record<string, number> = {
    primaryQueries: 0,
    fallbackQueries: 0,
    fallbackHits: 0,
    blockerHits: 0,
    directionValid: 0,
    directionInvalid: 0,
  };
  const referenceTriangleMeshes = referenceScene.meshes;
  const referenceTriangleIndex = referenceScene.index;
  const probeBias = getBodyRayProbeBias(target);
  const lateralAllowance = getBodyOcclusionLateralAllowance(target);
  const effectiveMaxMove = getEffectiveBodyMaxMove(target);
  const maxDistance = Math.max(target.trimRayExtension * 1.6, 0.045);
  const excludedMeshIndex = options?.excludedMeshIndex;
  const fallbackAngleScale = options?.fallbackAngleScale ?? 0.16;
  let bodySampleCount = 0;
  for (let vertex = 0; vertex < bindings.length; vertex++) {
    const binding = bindings[vertex];
    if (!binding) {
      continue;
    }
    bodySampleCount++;
    const surfacePoint = reconstructBodySurfacePoint(binding, bodyReferences);
    const normalX = binding.normal[0];
    const normalY = binding.normal[1];
    const normalZ = binding.normal[2];
    const normalLength = Math.hypot(normalX, normalY, normalZ);
    if (normalLength <= 1e-6) {
      observations[vertex] = {
        surfacePoint,
        axis: null,
        axisAlignment: 0,
        segmentLength: 0,
        outwardDepth: 0,
        lateralDistance: 0,
        allowsLateralRecovery: false,
        probeBias,
        availableDistance: 0,
        blockerDepth: null,
        normalValid: false,
        referenceAvailable: !!referenceTriangleIndex && referenceTriangleMeshes.length > 0,
        directionValid: false,
      };
      debugStats.directionInvalid++;
      continue;
    }
    const unitNormalX = normalX / normalLength;
    const unitNormalY = normalY / normalLength;
    const unitNormalZ = normalZ / normalLength;
    const base = vertex * 3;
    const offsetX = target.worldPositions[base] - surfacePoint[0];
    const offsetY = target.worldPositions[base + 1] - surfacePoint[1];
    const offsetZ = target.worldPositions[base + 2] - surfacePoint[2];
    const directionMetrics = getOffsetDirectionMetrics(
      offsetX,
      offsetY,
      offsetZ,
      unitNormalX,
      unitNormalY,
      unitNormalZ,
    );
    if (!directionMetrics) {
      observations[vertex] = {
        surfacePoint,
        axis: null,
        axisAlignment: 0,
        segmentLength: 0,
        outwardDepth: 0,
        lateralDistance: 0,
        allowsLateralRecovery: false,
        probeBias,
        availableDistance: 0,
        blockerDepth: null,
        normalValid: true,
        referenceAvailable: !!referenceTriangleIndex && referenceTriangleMeshes.length > 0,
        directionValid: false,
      };
      debugStats.directionInvalid++;
      continue;
    }
    const {
      segmentLength,
      axis,
      axisAlignment,
      lateralDistance,
      outwardDepth,
    } = directionMetrics;
    const allowsLateralRecovery =
      outwardDepth > -probeBias &&
      lateralDistance <= lateralAllowance &&
      segmentLength <= effectiveMaxMove * 1.35;
    const localProbeBias = Math.min(probeBias, Math.max(segmentLength * 0.2, 0.0005));
    const availableDistance = segmentLength - localProbeBias;
    let blockerDepth: number | null = null;
    if (referenceTriangleIndex && referenceTriangleMeshes.length > 0 && availableDistance > 1e-6) {
      const blockerHit = findBlockingHitWithDirectionalFallback(
        target,
        referenceTriangleIndex,
        referenceTriangleMeshes,
        [
          surfacePoint[0] + axis[0] * localProbeBias,
          surfacePoint[1] + axis[1] * localProbeBias,
          surfacePoint[2] + axis[2] * localProbeBias,
        ],
        axis,
        Math.min(maxDistance, availableDistance),
        target.region,
        fallbackAngleScale,
        excludedMeshIndex,
        debugStats,
      );
      blockerDepth = blockerHit ? localProbeBias + blockerHit.distance : null;
      if (blockerHit) {
        debugStats.blockerHits++;
      }
    }
    observations[vertex] = {
      surfacePoint,
      axis,
      axisAlignment,
      segmentLength,
      outwardDepth,
      lateralDistance,
      allowsLateralRecovery,
      probeBias: localProbeBias,
      availableDistance,
      blockerDepth,
      normalValid: true,
      referenceAvailable: !!referenceTriangleIndex && referenceTriangleMeshes.length > 0,
      directionValid: true,
    };
    debugStats.directionValid++;
  }
  return {
    observations,
    bodySampleCount,
    debugStats,
  };
}

function observeStableHiddenTrimSamples(
  target: LoadedMesh,
  bodyReferences: LoadedBodyReferenceMesh[],
  referenceScene: TriangleReferenceScene,
  bindings: Array<BodyBinding | null>,
): SharedTrimObservationBuildResult {
  const debugStats: Record<string, number> = {
    missingBinding: 0,
    noBlockingHit: 0,
    shellTooThin: 0,
    shellTooThick: 0,
    noValidSamples: 0,
    belowCoverageThreshold: 0,
    protectedByEdgeFalloff: 0,
    fallbackDirectionCandidate: 0,
    fallbackDirectionUsed: 0,
    fallbackRecoveredNoHit: 0,
    fallbackRecoveredCoverage: 0,
    fallbackSampleUsed: 0,
    fallbackSampleRecoveredNoHit: 0,
    fallbackSampleRecoveredShell: 0,
  };
  const observations: Array<SharedTrimVertexObservation | null> = new Array(bindings.length).fill(null);
  if (bodyReferences.length === 0 || referenceScene.meshes.length === 0 || bindings.length === 0) {
    return {
      observations,
      debugStats,
    };
  }
  const blockingLayers = getBlockingLayersForTarget(target);
  if (blockingLayers.length === 0) {
    return {
      observations,
      debugStats,
    };
  }
  const referenceTriangleMeshes = referenceScene.meshes;
  const referenceTriangleIndex = referenceScene.index;
  if (!referenceTriangleIndex || referenceTriangleMeshes.length === 0) {
    return {
      observations,
      debugStats,
    };
  }
  const probeBias = getBodyRayProbeBias(target);
  const blockerInset = getBodyRayBlockerInset(target);
  const trimProbeReach = getStableTrimProbeReach(target);
  const searchDistance = Math.max(trimProbeReach * 4, 0.1);
  const sampleRadius = Math.max(target.pushbackClearance * 3, 0.005);
  const shellMinThickness = Math.max(target.pushbackClearance * 1.2, 0.001);
  const shellMaxThickness = target.trimMaxShellThickness > 0 ? target.trimMaxShellThickness : Number.POSITIVE_INFINITY;
  const thinShellCoverageFloor = 0.3;
  const sampleWeights = [0.45, 0.1375, 0.1375, 0.1375, 0.1375] as const;
  const createSampleOrigins = (
    surfacePoint: [number, number, number],
    basis: ReturnType<typeof buildHemisphereBasis>,
  ) => [
    [
      surfacePoint[0] + basis.normal[0] * probeBias,
      surfacePoint[1] + basis.normal[1] * probeBias,
      surfacePoint[2] + basis.normal[2] * probeBias,
    ],
    [
      surfacePoint[0] + basis.tangent[0] * sampleRadius + basis.normal[0] * probeBias,
      surfacePoint[1] + basis.tangent[1] * sampleRadius + basis.normal[1] * probeBias,
      surfacePoint[2] + basis.tangent[2] * sampleRadius + basis.normal[2] * probeBias,
    ],
    [
      surfacePoint[0] - basis.tangent[0] * sampleRadius + basis.normal[0] * probeBias,
      surfacePoint[1] - basis.tangent[1] * sampleRadius + basis.normal[1] * probeBias,
      surfacePoint[2] - basis.tangent[2] * sampleRadius + basis.normal[2] * probeBias,
    ],
    [
      surfacePoint[0] + basis.bitangent[0] * sampleRadius + basis.normal[0] * probeBias,
      surfacePoint[1] + basis.bitangent[1] * sampleRadius + basis.normal[1] * probeBias,
      surfacePoint[2] + basis.bitangent[2] * sampleRadius + basis.normal[2] * probeBias,
    ],
    [
      surfacePoint[0] - basis.bitangent[0] * sampleRadius + basis.normal[0] * probeBias,
      surfacePoint[1] - basis.bitangent[1] * sampleRadius + basis.normal[1] * probeBias,
      surfacePoint[2] - basis.bitangent[2] * sampleRadius + basis.normal[2] * probeBias,
    ],
  ] as Array<[number, number, number]>;
  const evaluateTrimSample = (
    origin: [number, number, number],
    direction: [number, number, number],
  ): SharedTrimSampleObservation => {
    const blockerHit = findNearestBlockingHitAlongRay(
      target,
      referenceTriangleIndex,
      referenceTriangleMeshes,
      origin,
      direction,
      searchDistance,
      target.region,
    );
    if (!blockerHit) {
      return {
        state: "no-hit",
        validSample: false,
        sampleCoverage: 0,
      };
    }
    const blockerDepth = probeBias + blockerHit.distance;
    const shellDepth = blockerDepth - blockerInset;
    const shellThickness = shellDepth;
    if (shellThickness <= shellMinThickness) {
      const thinShellT = clamp01(shellThickness / Math.max(shellMinThickness, 1e-4));
      return {
        state: "shell-too-thin",
        validSample: true,
        sampleCoverage: thinShellCoverageFloor + thinShellT * (0.42 - thinShellCoverageFloor),
      };
    }
    const normalizedShellRange = Number.isFinite(shellMaxThickness)
      ? Math.max(shellMaxThickness - shellMinThickness, shellMinThickness)
      : Math.max(trimProbeReach - shellMinThickness, shellMinThickness);
    const shellT = clamp01(
      (shellThickness - shellMinThickness) / normalizedShellRange,
    );
    return {
      state: "accepted",
      validSample: true,
      sampleCoverage: clamp01(0.42 + shellT * 0.58),
    };
  };
  const summarizeTrimSamples = (sampleResults: SharedTrimSampleObservation[]) => {
    let validSamples = 0;
    let accumulatedCoverage = 0;
    let minSampleCoverage = 1;
    let noBlockingHitCount = 0;
    let shellTooThinCount = 0;
    let shellTooThickCount = 0;
    for (let sampleIndex = 0; sampleIndex < sampleResults.length; sampleIndex++) {
      const result = sampleResults[sampleIndex];
      if (!result.validSample) {
        noBlockingHitCount++;
        minSampleCoverage = 0;
        continue;
      }
      validSamples++;
      if (result.state === "shell-too-thin") {
        shellTooThinCount++;
        accumulatedCoverage += result.sampleCoverage * (sampleWeights[sampleIndex] ?? 0);
        minSampleCoverage = Math.min(minSampleCoverage, result.sampleCoverage);
        continue;
      }
      if (result.state === "shell-too-thick") {
        shellTooThickCount++;
        minSampleCoverage = 0;
        continue;
      }
      accumulatedCoverage += result.sampleCoverage * (sampleWeights[sampleIndex] ?? 0);
      minSampleCoverage = Math.min(minSampleCoverage, result.sampleCoverage);
    }
    const sampleConfidence = validSamples >= 5 ? 1 : validSamples === 4 ? 0.95 : validSamples === 3 ? 0.85 : 0.7;
    const normalizedCoverage = clamp01(accumulatedCoverage / 0.35);
    return {
      validSamples,
      finalCoverage:
        validSamples > 0
          ? clamp01(normalizedCoverage * sampleConfidence * (0.82 + minSampleCoverage * 0.18))
          : 0,
      noBlockingHitCount,
      shellTooThinCount,
      shellTooThickCount,
    };
  };
  for (let vertex = 0; vertex < bindings.length; vertex++) {
    const binding = bindings[vertex];
    if (!binding) {
      debugStats.missingBinding++;
      continue;
    }
    const surfacePoint = reconstructBodySurfacePoint(binding, bodyReferences);
    const base = vertex * 3;
    const offsetX = target.worldPositions[base] - surfacePoint[0];
    const offsetY = target.worldPositions[base + 1] - surfacePoint[1];
    const offsetZ = target.worldPositions[base + 2] - surfacePoint[2];
    const offsetLength = Math.hypot(offsetX, offsetY, offsetZ);
    const fallbackDirection = offsetLength > 1e-5
      ? normalizeVector(offsetX, offsetY, offsetZ)
      : undefined;
    if (offsetLength > 1e-5) {
      debugStats.fallbackDirectionCandidate++;
    }
    const primaryBasis = buildHemisphereBasis(binding.normal);
    const primaryOrigins = createSampleOrigins(surfacePoint, primaryBasis);
    const primarySampleResults = primaryOrigins.map((origin) => evaluateTrimSample(origin, primaryBasis.normal));
    const primarySummary = summarizeTrimSamples(primarySampleResults);
    let selectedSampleResults = [...primarySampleResults];
    let fallbackSampleUsed = 0;
    let fallbackSampleRecoveredNoHit = 0;
    let fallbackSampleRecoveredShell = 0;
    if (fallbackDirection) {
      const fallbackBasis = buildHemisphereBasis(fallbackDirection);
      const fallbackOrigins = createSampleOrigins(surfacePoint, fallbackBasis);
      for (let sampleIndex = 0; sampleIndex < selectedSampleResults.length; sampleIndex++) {
        const primaryResult = primarySampleResults[sampleIndex];
        if (!primaryResult || primaryResult.state === "accepted") {
          continue;
        }
        const fallbackResult = evaluateTrimSample(fallbackOrigins[sampleIndex], fallbackBasis.normal);
        const shouldUseFallback =
          fallbackResult.state === "accepted" ||
          (primaryResult.state === "no-hit" && fallbackResult.state !== "no-hit");
        if (!shouldUseFallback) {
          continue;
        }
        selectedSampleResults[sampleIndex] = fallbackResult;
        fallbackSampleUsed++;
        if (primaryResult.state === "no-hit" && fallbackResult.state !== "no-hit") {
          fallbackSampleRecoveredNoHit++;
        }
        if (
          (primaryResult.state === "shell-too-thin" || primaryResult.state === "shell-too-thick") &&
          fallbackResult.state === "accepted"
        ) {
          fallbackSampleRecoveredShell++;
        }
      }
    }
    const selectedSummary = summarizeTrimSamples(selectedSampleResults);
    observations[vertex] = {
      ...selectedSummary,
      fallbackSampleUsed,
      fallbackSampleRecoveredNoHit,
      fallbackSampleRecoveredShell,
      primaryFinalCoverage: primarySummary.finalCoverage,
    };
    if (fallbackSampleUsed > 0) {
      debugStats.fallbackDirectionUsed++;
    }
    if (fallbackSampleRecoveredNoHit > 0) {
      debugStats.fallbackRecoveredNoHit++;
    }
    if (selectedSummary.finalCoverage > primarySummary.finalCoverage + 1e-4) {
      debugStats.fallbackRecoveredCoverage++;
    }
    debugStats.fallbackSampleUsed += fallbackSampleUsed;
    debugStats.fallbackSampleRecoveredNoHit += fallbackSampleRecoveredNoHit;
    debugStats.fallbackSampleRecoveredShell += fallbackSampleRecoveredShell;
    debugStats.noBlockingHit += selectedSummary.noBlockingHitCount;
    debugStats.shellTooThin += selectedSummary.shellTooThinCount;
    debugStats.shellTooThick += selectedSummary.shellTooThickCount;
    if (selectedSummary.validSamples <= 0) {
      debugStats.noValidSamples++;
    }
  }
  return {
    observations,
    debugStats,
  };
}

function createReferenceTriangleMeshes(references: LoadedMesh[]): TriangleReferenceMesh[] {
  return references.map((reference) => ({
    mesh: reference.mesh,
    layer: reference.layer,
    outfitId: getTriangleSceneOutfitId(reference.mesh),
    region: reference.region,
    indices: reference.indices,
    worldPositions: reference.worldPositions,
  }));
}

function createTriangleReferenceScene(
  meshes: TriangleReferenceMesh[],
  cellSize: number,
): TriangleReferenceScene {
  return {
    meshes,
    index: meshes.length > 0 ? buildBodyTriangleSpatialIndex(meshes, cellSize) : null,
  };
}

function getOrBuildVertexAdjacency(target: LoadedMesh, vertexCount: number) {
  if (!target.vertexAdjacency || target.vertexAdjacency.length !== vertexCount) {
    target.vertexAdjacency = buildVertexAdjacency(target.indices, vertexCount);
  }
  return target.vertexAdjacency;
}

function getOrBuildVertexTriangleAdjacency(target: LoadedMesh, vertexCount: number) {
  if (!target.vertexTriangleAdjacency || target.vertexTriangleAdjacency.length !== vertexCount) {
    target.vertexTriangleAdjacency = buildVertexTriangleAdjacency(target.indices, vertexCount);
  }
  return target.vertexTriangleAdjacency;
}

function buildHemisphereBasis(normal: [number, number, number]) {
  const unitNormal = normalizeVector(normal[0], normal[1], normal[2]);
  const helper = Math.abs(unitNormal[1]) < 0.9 ? ([0, 1, 0] as const) : ([1, 0, 0] as const);
  const tangent = normalizeVector(
    helper[1] * unitNormal[2] - helper[2] * unitNormal[1],
    helper[2] * unitNormal[0] - helper[0] * unitNormal[2],
    helper[0] * unitNormal[1] - helper[1] * unitNormal[0],
  );
  const bitangent = normalizeVector(
    unitNormal[1] * tangent[2] - unitNormal[2] * tangent[1],
    unitNormal[2] * tangent[0] - unitNormal[0] * tangent[2],
    unitNormal[0] * tangent[1] - unitNormal[1] * tangent[0],
  );
  return {
    normal: unitNormal,
    tangent,
    bitangent,
  };
}

function getBodyOcclusionSampleRadius(target: LoadedMesh) {
  return Math.min(
    BODY_OCCLUSION_MAX_SAMPLE_RADIUS,
    Math.max(
      BODY_OCCLUSION_MIN_SAMPLE_RADIUS,
      target.pushbackClearance * 4,
      target.trimRayExtension * 0.12,
    ),
  );
}

function getBodyOcclusionLateralAllowance(target: LoadedMesh) {
  return Math.max(target.pushbackClearance * 3, getBodyOcclusionSampleRadius(target) * 1.35, 0.004);
}

function getBodyOcclusionFrontDepth(target: LoadedMesh) {
  return Math.max(target.pushbackClearance * 6, target.trimRayExtension * 0.7, 0.008);
}

function getBodyRayProbeBias(target: LoadedMesh) {
  void target;
  return 0;
}

function getBodyRayBlockerInset(target: LoadedMesh) {
  return Math.max(target.pushbackClearance, 0.0008);
}

function getBodyRayPenetrationEpsilon(target: LoadedMesh) {
  return Math.max(target.penetrationTolerance, 0.0003);
}

function getBlockingLayersForTarget(target: LoadedMesh): WardrobeCalibrationLayer[] {
  return target.layer === "inner"
    ? ["middle", "outer"]
    : target.layer === "middle"
      ? ["outer"]
      : [];
}

function createUnitDampenArray(vertexCount: number) {
  const dampen = new Float32Array(vertexCount);
  dampen.fill(1);
  return dampen;
}

function getLoopYieldModulo(totalCount: number) {
  if (totalCount <= ASYNC_CHUNK_SIZE) {
    return 0;
  }
  return Math.max(ASYNC_CHUNK_SIZE, Math.min(8192, Math.ceil(totalCount / 8)));
}

function yieldToMainThread() {
  return new Promise<void>((resolve) => {
    const raf = (globalThis as Record<string, unknown>).requestAnimationFrame;
    if (typeof raf === "function") {
      (raf as (callback: FrameRequestCallback) => number)(() => resolve());
      return;
    }
    const timeout = (globalThis as Record<string, unknown>).setTimeout;
    if (typeof timeout === "function") {
      (timeout as (callback: () => void, delay?: number) => number)(() => resolve(), 0);
      return;
    }
    resolve();
  });
}

function scheduleNextFrame() {
  return new Promise<void>((resolve) => {
    const raf = (globalThis as Record<string, unknown>).requestAnimationFrame;
    if (typeof raf === "function") {
      (raf as (callback: FrameRequestCallback) => number)(() => resolve());
      return;
    }
    const timeout = (globalThis as Record<string, unknown>).setTimeout;
    if (typeof timeout === "function") {
      (timeout as (callback: () => void, delay?: number) => unknown)(() => resolve(), 0);
      return;
    }
    resolve();
  });
}

function worldToLocal(mesh: Mesh, worldPositions: Float32Array) {
  const out = new Float32Array(worldPositions.length);
  const invWorldMatrix =
    ((mesh as any).invWorldMatrix as Matrix4x4 | undefined) ??
    Matrix4x4.invertAffine(mesh.worldMatrix);
  const src = new Vector3();
  const dst = new Vector3();
  for (let i = 0; i + 2 < worldPositions.length; i += 3) {
    src.setXYZ(worldPositions[i], worldPositions[i + 1], worldPositions[i + 2]);
    invWorldMatrix.transformPointAffine(src, dst);
    out[i] = dst.x;
    out[i + 1] = dst.y;
    out[i + 2] = dst.z;
  }
  return out;
}

function getMeshSkeleton(mesh: WardrobeCalibrationTarget | Mesh) {
  const skeletonId = String((mesh as any).skinBindingName ?? "");
  return skeletonId && typeof (mesh as any).findSkeletonById === "function"
    ? (((mesh as any).findSkeletonById(skeletonId) as SkinBinding | null) ?? null)
    : null;
}

function getJointNamesByVertex(
  mesh: WardrobeCalibrationTarget | Mesh,
  blendIndices: Float32Array | null,
  blendWeights: Float32Array | null,
) {
  const skeleton = getMeshSkeleton(mesh);
  if (
    !skeleton ||
    !blendIndices ||
    !blendWeights ||
    blendIndices.length === 0 ||
    blendWeights.length === 0
  ) {
    return undefined;
  }
  const matrixOffset = ((skeleton as any)._jointOffsets?.[0] ?? 1) - 1;
  const joints = skeleton.joints ?? [];
  const vertexCount = Math.min(
    Math.floor(blendIndices.length / 4),
    Math.floor(blendWeights.length / 4),
  );
  const jointNamesByVertex = new Array<string[]>(vertexCount);
  for (let vertex = 0; vertex < vertexCount; vertex++) {
    const weightedNames: Array<{ name: string; weight: number }> = [];
    for (let i = 0; i < 4; i++) {
      const weight = Number(blendWeights[vertex * 4 + i]) || 0;
      if (weight <= 0.05) {
        continue;
      }
      const jointIndex = (Number(blendIndices[vertex * 4 + i]) || 0) + matrixOffset;
      const joint = joints[jointIndex];
      const name = String(joint?.name ?? "").trim();
      if (!name) {
        continue;
      }
      weightedNames.push({ name, weight });
    }
    weightedNames.sort((a, b) => b.weight - a.weight);
    jointNamesByVertex[vertex] = [...new Set(weightedNames.map((item) => item.name).slice(0, 3))];
  }
  return jointNamesByVertex;
}

function unskinCurrentLocalToBindLocal(target: LoadedMesh, currentLocalPositions: Float32Array) {
  const skeletonId = String(target.mesh.skinBindingName ?? "");
  const skeleton =
    skeletonId && typeof (target.mesh as any).findSkeletonById === "function"
      ? (((target.mesh as any).findSkeletonById(skeletonId) as SkinBinding | null) ?? null)
      : null;
  if (
    !skeleton ||
    !target.blendIndices ||
    !target.blendWeights ||
    target.blendIndices.length === 0 ||
    target.blendWeights.length === 0
  ) {
    return currentLocalPositions;
  }
  const out = new Float32Array(currentLocalPositions.length);
  const worldPositions = transformPositionsToWorld(target.mesh, currentLocalPositions);
  const matrixOffset = ((skeleton as any)._jointOffsets?.[0] ?? 1) - 1;
  const jointMatrices = ((skeleton as any)._jointMatrices ?? []) as Matrix4x4[];
  const world = new Vector3();
  const bind = new Vector3();
  for (let i = 0; i + 2 < currentLocalPositions.length; i += 3) {
    const vertexIndex = (i / 3) >> 0;
    world.setXYZ(worldPositions[i], worldPositions[i + 1], worldPositions[i + 2]);
    const blended = new Matrix4x4(
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    );
    let weightSum = 0;
    for (let j = 0; j < 4; j++) {
      const weight = Number(target.blendWeights[vertexIndex * 4 + j]) || 0;
      if (weight <= 0) {
        continue;
      }
      const jointIndex = (Number(target.blendIndices[vertexIndex * 4 + j]) || 0) + matrixOffset;
      const matrix = jointMatrices[jointIndex];
      if (!matrix) {
        continue;
      }
      for (let k = 0; k < 16; k++) {
        blended[k] += matrix[k] * weight;
      }
      weightSum += weight;
    }
    if (weightSum <= 1e-6) {
      out[i] = target.basePositions[i];
      out[i + 1] = target.basePositions[i + 1];
      out[i + 2] = target.basePositions[i + 2];
      continue;
    }
    const invBlended = Matrix4x4.invertAffine(blended);
    invBlended.transformPointAffine(world, bind);
    out[i] = bind.x;
    out[i + 1] = bind.y;
    out[i + 2] = bind.z;
  }
  return out;
}

function filterByLayer(
  meshes: LoadedMesh[],
  layer: WardrobeCalibrationLayer,
) {
  return meshes.filter((mesh) => mesh.layer === layer);
}

function filterReferencesForTarget(
  meshes: LoadedMesh[],
  target: LoadedMesh,
  allowedLayers: WardrobeCalibrationLayer[],
) {
  return meshes.filter(
    (mesh) =>
      mesh !== target &&
      allowedLayers.includes(mesh.layer) &&
      regionsOverlap(mesh.region, target.region),
  );
}

function createTriangleCentroid(
  positions: Float32Array,
  ia: number,
  ib: number,
  ic: number,
) {
  return {
    x: (positions[ia] + positions[ib] + positions[ic]) / 3,
    y: (positions[ia + 1] + positions[ib + 1] + positions[ic + 1]) / 3,
    z: (positions[ia + 2] + positions[ib + 2] + positions[ic + 2]) / 3,
  };
}

function isAccessoryJointName(name: string) {
  const text = name.toLowerCase();
  return (
    text.includes("skirt") ||
    text.includes("dress") ||
    text.includes("ribbon") ||
    text.includes("strap") ||
    text.includes("belt") ||
    text.includes("cape") ||
    text.includes("tail") ||
    text.includes("hair") ||
    text.includes("cloth") ||
    text.includes("jiggle")
  );
}

function normalizeJointSemanticTag(name: string) {
  const text = name.toLowerCase();
  const side =
    text.includes("left") || /(^|[_\-\s])l($|[_\-\s])/.test(text) || text.includes("_l") || text.endsWith(".l")
      ? "l"
      : text.includes("right") || /(^|[_\-\s])r($|[_\-\s])/.test(text) || text.includes("_r") || text.endsWith(".r")
        ? "r"
        : "c";
  const base = text
    .replace(/left|right/g, "")
    .replace(/(^|[_\-\s])([lr])($|[_\-\s])/g, "$1$3")
    .replace(/twist|helper|aux|offset|roll|stretch|end|nub/g, "")
    .replace(/[.\-_\s]+/g, "")
    .trim();
  if (!base) {
    return side === "c" ? "" : `side:${side}`;
  }
  const semantic =
    base.includes("clavicle") || base.includes("shoulder")
      ? "shoulder"
      : base.includes("upperarm") || base.includes("arm")
        ? "upperarm"
        : base.includes("forearm") || base.includes("elbow")
          ? "forearm"
          : base.includes("hand") || base.includes("wrist")
            ? "hand"
            : base.includes("neck")
              ? "neck"
              : base.includes("head")
                ? "head"
                : base.includes("chest") || base.includes("breast")
                  ? "chest"
                  : base.includes("spine") || base.includes("torso") || base.includes("upperbody")
                    ? "spine"
                    : base.includes("pelvis") || base.includes("hip") || base.includes("waist")
                      ? "pelvis"
                      : base.includes("thigh") || base.includes("upleg") || base.includes("leg")
                        ? "thigh"
                        : base.includes("calf") || base.includes("knee") || base.includes("lowerleg")
                          ? "calf"
                          : base.includes("foot") || base.includes("ankle")
                            ? "foot"
                            : base.includes("toe")
                              ? "toe"
                              : base;
  return side === "c" ? semantic : `${side}:${semantic}`;
}

function normalizeJointSemanticTags(jointNames: string[] | undefined) {
  if (!jointNames || jointNames.length === 0) {
    return [];
  }
  return [...new Set(
    jointNames
      .map((name) => normalizeJointSemanticTag(name))
      .filter((tag) => !!tag && !tag.endsWith(":")),
  )];
}

function shouldUseSkeletonConstrainedBinding(jointNames: string[] | undefined) {
  const tags = normalizeJointSemanticTags(jointNames);
  if (tags.length === 0) {
    return false;
  }
  return jointNames!.some((name) => !isAccessoryJointName(name));
}

function scoreJointNameSimilarity(source: string[] | undefined, candidate: string[] | undefined) {
  const sourceTags = normalizeJointSemanticTags(source);
  const candidateTags = normalizeJointSemanticTags(candidate);
  if (sourceTags.length === 0 || candidateTags.length === 0) {
    return 0;
  }
  const sourceSet = new Set(sourceTags);
  const candidateSet = new Set(candidateTags);
  let matchCount = 0;
  for (const name of sourceSet) {
    if (candidateSet.has(name)) {
      matchCount++;
      continue;
    }
    const sourceNoSide = name.includes(":") ? name.split(":").slice(1).join(":") : name;
    if ([...candidateSet].some((candidateName) => {
      const candidateNoSide = candidateName.includes(":") ? candidateName.split(":").slice(1).join(":") : candidateName;
      return candidateNoSide === sourceNoSide;
    })) {
      matchCount += 0.75;
      continue;
    }
    if ([...candidateSet].some((candidateName) => candidateName.includes(name) || name.includes(candidateName))) {
      matchCount += 0.5;
    }
  }
  return matchCount / Math.max(sourceSet.size, candidateSet.size, 1);
}

function getTriangleJointSemanticTags(
  reference: LoadedBodyReferenceMesh,
  triangleIndices: [number, number, number],
) {
  if (!reference.triangleJointSemanticTagsCache) {
    reference.triangleJointSemanticTagsCache = new Map();
  }
  const key = triangleIndices.join("|");
  const cached = reference.triangleJointSemanticTagsCache.get(key);
  if (cached) {
    return cached;
  }
  const tags = normalizeJointSemanticTags([
    ...(reference.jointNamesByVertex?.[triangleIndices[0]] ?? []),
    ...(reference.jointNamesByVertex?.[triangleIndices[1]] ?? []),
    ...(reference.jointNamesByVertex?.[triangleIndices[2]] ?? []),
  ]);
  reference.triangleJointSemanticTagsCache.set(key, tags);
  return tags;
}

function getBindingSemanticTags(binding: BodyBinding | null | undefined, references: LoadedBodyReferenceMesh[]) {
  if (!binding) {
    return [];
  }
  const reference = references[binding.meshIndex];
  if (!reference) {
    return [];
  }
  return getTriangleJointSemanticTags(reference, binding.triangleIndices);
}

function scoreSemanticTagOverlap(source: string[] | undefined, candidate: string[] | undefined) {
  if (!source || !candidate || source.length === 0 || candidate.length === 0) {
    return 0;
  }
  const sourceSet = new Set(source);
  const candidateSet = new Set(candidate);
  let overlap = 0;
  for (const tag of sourceSet) {
    if (candidateSet.has(tag)) {
      overlap++;
    }
  }
  return overlap / Math.max(sourceSet.size, candidateSet.size, 1);
}

function closestPointOnTriangle(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): {
  point: [number, number, number];
  barycentrics: [number, number, number];
  distanceSq: number;
} {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;
  const apx = px - ax;
  const apy = py - ay;
  const apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    const dx = px - ax;
    const dy = py - ay;
    const dz = pz - az;
    return {
      point: [ax, ay, az],
      barycentrics: [1, 0, 0],
      distanceSq: dx * dx + dy * dy + dz * dz,
    };
  }
  const bpx = px - bx;
  const bpy = py - by;
  const bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    const dx = px - bx;
    const dy = py - by;
    const dz = pz - bz;
    return {
      point: [bx, by, bz],
      barycentrics: [0, 1, 0],
      distanceSq: dx * dx + dy * dy + dz * dz,
    };
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const qx = ax + abx * v;
    const qy = ay + aby * v;
    const qz = az + abz * v;
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    return {
      point: [qx, qy, qz],
      barycentrics: [1 - v, v, 0],
      distanceSq: dx * dx + dy * dy + dz * dz,
    };
  }
  const cpx = px - cx;
  const cpy = py - cy;
  const cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    const dx = px - cx;
    const dy = py - cy;
    const dz = pz - cz;
    return {
      point: [cx, cy, cz],
      barycentrics: [0, 0, 1],
      distanceSq: dx * dx + dy * dy + dz * dz,
    };
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const qx = ax + acx * w;
    const qy = ay + acy * w;
    const qz = az + acz * w;
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    return {
      point: [qx, qy, qz],
      barycentrics: [1 - w, 0, w],
      distanceSq: dx * dx + dy * dy + dz * dz,
    };
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
    const edgeX = cx - bx;
    const edgeY = cy - by;
    const edgeZ = cz - bz;
    const t = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    const qx = bx + edgeX * t;
    const qy = by + edgeY * t;
    const qz = bz + edgeZ * t;
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    return {
      point: [qx, qy, qz],
      barycentrics: [0, 1 - t, t],
      distanceSq: dx * dx + dy * dy + dz * dz,
    };
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const u = 1 - v - w;
  const qx = ax * u + bx * v + cx * w;
  const qy = ay * u + by * v + cy * w;
  const qz = az * u + bz * v + cz * w;
  const dx = px - qx;
  const dy = py - qy;
  const dz = pz - qz;
  return {
    point: [qx, qy, qz],
    barycentrics: [u, v, w],
    distanceSq: dx * dx + dy * dy + dz * dz,
  };
}

function intersectRayTriangle(
  origin: [number, number, number],
  direction: [number, number, number],
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
) {
  const eps = 1e-6;
  const edge1x = bx - ax;
  const edge1y = by - ay;
  const edge1z = bz - az;
  const edge2x = cx - ax;
  const edge2y = cy - ay;
  const edge2z = cz - az;
  const pvecX = direction[1] * edge2z - direction[2] * edge2y;
  const pvecY = direction[2] * edge2x - direction[0] * edge2z;
  const pvecZ = direction[0] * edge2y - direction[1] * edge2x;
  const det = edge1x * pvecX + edge1y * pvecY + edge1z * pvecZ;
  if (Math.abs(det) <= eps) {
    return null;
  }
  const invDet = 1 / det;
  const tvecX = origin[0] - ax;
  const tvecY = origin[1] - ay;
  const tvecZ = origin[2] - az;
  const u = (tvecX * pvecX + tvecY * pvecY + tvecZ * pvecZ) * invDet;
  if (u < -eps || u > 1 + eps) {
    return null;
  }
  const qvecX = tvecY * edge1z - tvecZ * edge1y;
  const qvecY = tvecZ * edge1x - tvecX * edge1z;
  const qvecZ = tvecX * edge1y - tvecY * edge1x;
  const v = (direction[0] * qvecX + direction[1] * qvecY + direction[2] * qvecZ) * invDet;
  if (v < -eps || u + v > 1 + eps) {
    return null;
  }
  const t = (edge2x * qvecX + edge2y * qvecY + edge2z * qvecZ) * invDet;
  if (t <= eps) {
    return null;
  }
  return {
    distance: t,
    barycentrics: [1 - u - v, u, v] as [number, number, number],
  };
}

function normalizeVector(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z);
  if (len <= 1e-6) {
    return [0, 1, 0];
  }
  return [x / len, y / len, z / len];
}

function computeTriangleBounds(
  positions: Float32Array,
  base0: number,
  base1: number,
  base2: number,
) {
  const x0 = positions[base0];
  const y0 = positions[base0 + 1];
  const z0 = positions[base0 + 2];
  const x1 = positions[base1];
  const y1 = positions[base1 + 1];
  const z1 = positions[base1 + 2];
  const x2 = positions[base2];
  const y2 = positions[base2 + 1];
  const z2 = positions[base2 + 2];
  return {
    minX: Math.min(x0, x1, x2),
    minY: Math.min(y0, y1, y2),
    minZ: Math.min(z0, z1, z2),
    maxX: Math.max(x0, x1, x2),
    maxY: Math.max(y0, y1, y2),
    maxZ: Math.max(z0, z1, z2),
  };
}

function squaredDistanceToBounds(
  x: number,
  y: number,
  z: number,
  bounds: Pick<BodyTriangleRecord, "minX" | "minY" | "minZ" | "maxX" | "maxY" | "maxZ">,
) {
  const dx = x < bounds.minX ? bounds.minX - x : x > bounds.maxX ? x - bounds.maxX : 0;
  const dy = y < bounds.minY ? bounds.minY - y : y > bounds.maxY ? y - bounds.maxY : 0;
  const dz = z < bounds.minZ ? bounds.minZ - z : z > bounds.maxZ ? z - bounds.maxZ : 0;
  return dx * dx + dy * dy + dz * dz;
}

function traverseRayGridCells(
  cellSize: number,
  origin: [number, number, number],
  direction: [number, number, number],
  maxDistance: number,
  visit: (cellX: number, cellY: number, cellZ: number) => void,
) {
  const invCellSize = 1 / cellSize;
  let cellX = Math.floor(origin[0] * invCellSize);
  let cellY = Math.floor(origin[1] * invCellSize);
  let cellZ = Math.floor(origin[2] * invCellSize);
  const endX = origin[0] + direction[0] * maxDistance;
  const endY = origin[1] + direction[1] * maxDistance;
  const endZ = origin[2] + direction[2] * maxDistance;
  const targetCellX = Math.floor(endX * invCellSize);
  const targetCellY = Math.floor(endY * invCellSize);
  const targetCellZ = Math.floor(endZ * invCellSize);
  const stepX = direction[0] > 0 ? 1 : direction[0] < 0 ? -1 : 0;
  const stepY = direction[1] > 0 ? 1 : direction[1] < 0 ? -1 : 0;
  const stepZ = direction[2] > 0 ? 1 : direction[2] < 0 ? -1 : 0;
  const nextBoundaryX = stepX > 0 ? (cellX + 1) * cellSize : cellX * cellSize;
  const nextBoundaryY = stepY > 0 ? (cellY + 1) * cellSize : cellY * cellSize;
  const nextBoundaryZ = stepZ > 0 ? (cellZ + 1) * cellSize : cellZ * cellSize;
  let tMaxX = stepX !== 0 ? (nextBoundaryX - origin[0]) / direction[0] : Number.POSITIVE_INFINITY;
  let tMaxY = stepY !== 0 ? (nextBoundaryY - origin[1]) / direction[1] : Number.POSITIVE_INFINITY;
  let tMaxZ = stepZ !== 0 ? (nextBoundaryZ - origin[2]) / direction[2] : Number.POSITIVE_INFINITY;
  if (tMaxX < 0) {
    tMaxX = 0;
  }
  if (tMaxY < 0) {
    tMaxY = 0;
  }
  if (tMaxZ < 0) {
    tMaxZ = 0;
  }
  const tDeltaX = stepX !== 0 ? cellSize / Math.abs(direction[0]) : Number.POSITIVE_INFINITY;
  const tDeltaY = stepY !== 0 ? cellSize / Math.abs(direction[1]) : Number.POSITIVE_INFINITY;
  const tDeltaZ = stepZ !== 0 ? cellSize / Math.abs(direction[2]) : Number.POSITIVE_INFINITY;
  const maxIterations =
    Math.max(1, Math.abs(targetCellX - cellX) + Math.abs(targetCellY - cellY) + Math.abs(targetCellZ - cellZ) + 4);
  for (let iteration = 0; iteration < maxIterations; iteration++) {
    visit(cellX, cellY, cellZ);
    if (cellX === targetCellX && cellY === targetCellY && cellZ === targetCellZ) {
      break;
    }
    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      cellX += stepX;
      tMaxX += tDeltaX;
    } else if (tMaxY <= tMaxX && tMaxY <= tMaxZ) {
      cellY += stepY;
      tMaxY += tDeltaY;
    } else {
      cellZ += stepZ;
      tMaxZ += tDeltaZ;
    }
  }
}

function buildBodyTriangleSpatialIndex(
  references: TriangleReferenceMesh[],
  cellSize: number,
) {
  const cells = new Map<string, BodyTriangleRecord[]>();
  let nextId = 1;
  for (let meshIndex = 0; meshIndex < references.length; meshIndex++) {
    const reference = references[meshIndex];
    const positions = reference.worldPositions;
    const indices = reference.indices;
    for (let tri = 0; tri + 2 < indices.length; tri += 3) {
      const i0 = indices[tri];
      const i1 = indices[tri + 1];
      const i2 = indices[tri + 2];
      const base0 = i0 * 3;
      const base1 = i1 * 3;
      const base2 = i2 * 3;
      if (
        base2 + 2 >= positions.length ||
        base1 + 2 >= positions.length ||
        base0 + 2 >= positions.length
      ) {
        continue;
      }
      const bounds = computeTriangleBounds(positions, base0, base1, base2);
      const record: BodyTriangleRecord = {
        id: nextId++,
        meshIndex,
        triangleOrdinal: (tri / 3) >> 0,
        region: reference.region,
        triangleIndices: [i0, i1, i2],
        ...bounds,
        normal: normalizeVector(
          (positions[base1 + 1] - positions[base0 + 1]) * (positions[base2 + 2] - positions[base0 + 2]) -
            (positions[base1 + 2] - positions[base0 + 2]) * (positions[base2 + 1] - positions[base0 + 1]),
          (positions[base1 + 2] - positions[base0 + 2]) * (positions[base2] - positions[base0]) -
            (positions[base1] - positions[base0]) * (positions[base2 + 2] - positions[base0 + 2]),
          (positions[base1] - positions[base0]) * (positions[base2 + 1] - positions[base0 + 1]) -
            (positions[base1 + 1] - positions[base0 + 1]) * (positions[base2] - positions[base0]),
        ),
      };
      const minCellX = Math.floor(record.minX / cellSize);
      const minCellY = Math.floor(record.minY / cellSize);
      const minCellZ = Math.floor(record.minZ / cellSize);
      const maxCellX = Math.floor(record.maxX / cellSize);
      const maxCellY = Math.floor(record.maxY / cellSize);
      const maxCellZ = Math.floor(record.maxZ / cellSize);
      for (let cx = minCellX; cx <= maxCellX; cx++) {
        for (let cy = minCellY; cy <= maxCellY; cy++) {
          for (let cz = minCellZ; cz <= maxCellZ; cz++) {
            const key = `${cx}|${cy}|${cz}`;
            const bucket = cells.get(key);
            if (bucket) {
              bucket.push(record);
            } else {
              cells.set(key, [record]);
            }
          }
        }
      }
    }
  }
  return {
    cellSize,
    cells,
  } satisfies BodyTriangleSpatialIndex;
}

function findClosestBodyTriangle(
  index: BodyTriangleSpatialIndex,
  references: Array<TriangleReferenceMesh | LoadedBodyReferenceMesh>,
  x: number,
  y: number,
  z: number,
  maxDistance: number,
  region: WardrobeCalibrationRegion,
  preferredNormal?: [number, number, number] | null,
  preferredJointNames?: string[] | undefined,
) {
  let bestHit: TriangleHit | null = null;
  const maxDistanceSq = maxDistance * maxDistance;
  const preferredNormalLength = preferredNormal
    ? Math.hypot(preferredNormal[0], preferredNormal[1], preferredNormal[2])
    : 0;
  const useSkeletonConstraint = shouldUseSkeletonConstrainedBinding(preferredJointNames);
  const cellRadius = Math.max(1, Math.ceil(maxDistance / index.cellSize) + 1);
  const baseX = Math.floor(x / index.cellSize);
  const baseY = Math.floor(y / index.cellSize);
  const baseZ = Math.floor(z / index.cellSize);
  const visited = new Set<number>();
  for (let ix = -cellRadius; ix <= cellRadius; ix++) {
    for (let iy = -cellRadius; iy <= cellRadius; iy++) {
      for (let iz = -cellRadius; iz <= cellRadius; iz++) {
        const bucket = index.cells.get(`${baseX + ix}|${baseY + iy}|${baseZ + iz}`);
        if (!bucket) {
          continue;
        }
        for (const record of bucket) {
          if (visited.has(record.id) || !regionsOverlap(record.region, region)) {
            continue;
          }
          visited.add(record.id);
          if (squaredDistanceToBounds(x, y, z, record) > maxDistanceSq) {
            continue;
          }
          const reference = references[record.meshIndex];
          const positions = reference.worldPositions;
          const base0 = record.triangleIndices[0] * 3;
          const base1 = record.triangleIndices[1] * 3;
          const base2 = record.triangleIndices[2] * 3;
          const hit = closestPointOnTriangle(
            x,
            y,
            z,
            positions[base0],
            positions[base0 + 1],
            positions[base0 + 2],
            positions[base1],
            positions[base1 + 1],
            positions[base1 + 2],
            positions[base2],
            positions[base2 + 1],
            positions[base2 + 2],
          );
          if (hit.distanceSq > maxDistanceSq) {
            continue;
          }
          const alignmentScore = preferredNormalLength > 1e-6
            ? (
                (record.normal[0] * preferredNormal![0] +
                  record.normal[1] * preferredNormal![1] +
                  record.normal[2] * preferredNormal![2]) / preferredNormalLength
              )
            : 1;
          if (alignmentScore <= -0.2) {
            continue;
          }
          const vertexIndexA = record.triangleIndices[0];
          const vertexIndexB = record.triangleIndices[1];
          const vertexIndexC = record.triangleIndices[2];
          const referenceJointNames = [
            ...(
              (references[record.meshIndex] as LoadedBodyReferenceMesh).jointNamesByVertex?.[vertexIndexA] ??
              []
            ),
            ...(
              (references[record.meshIndex] as LoadedBodyReferenceMesh).jointNamesByVertex?.[vertexIndexB] ??
              []
            ),
            ...(
              (references[record.meshIndex] as LoadedBodyReferenceMesh).jointNamesByVertex?.[vertexIndexC] ??
              []
            ),
          ];
          const jointSimilarity = scoreJointNameSimilarity(
            preferredJointNames,
            [...new Set(referenceJointNames)],
          );
          if (useSkeletonConstraint && jointSimilarity <= 0) {
            continue;
          }
          const alignmentPenalty = alignmentScore < 0.25 ? 1.75 : alignmentScore < 0.55 ? 1.25 : 1;
          const skeletonPenalty = useSkeletonConstraint
            ? jointSimilarity >= 0.8
              ? 0.7
              : jointSimilarity >= 0.45
                ? 0.9
                : 1.35
            : 1;
          const weightedDistanceSq = hit.distanceSq * alignmentPenalty * skeletonPenalty;
          if (bestHit && weightedDistanceSq >= bestHit.distanceSq) {
            continue;
          }
          bestHit = {
            meshIndex: record.meshIndex,
            triangleOrdinal: record.triangleOrdinal,
            triangleIndices: record.triangleIndices,
            barycentrics: hit.barycentrics,
            closestPoint: hit.point,
            distanceSq: weightedDistanceSq,
            normal: record.normal,
          };
        }
      }
    }
  }
  return bestHit;
}

function collectBodyRayHits(
  index: BodyTriangleSpatialIndex,
  references: TriangleReferenceMesh[],
  origin: [number, number, number],
  direction: [number, number, number],
  maxDistance: number,
  region: WardrobeCalibrationRegion,
) {
  const maxDistanceSq = maxDistance * maxDistance;
  const hits: RayTriangleHit[] = [];
  const visited = new Set<number>();
  traverseRayGridCells(index.cellSize, origin, direction, maxDistance, (cellX, cellY, cellZ) => {
    const bucket = index.cells.get(`${cellX}|${cellY}|${cellZ}`);
    if (!bucket) {
      return;
    }
    for (const record of bucket) {
      if (visited.has(record.id) || !regionsOverlap(record.region, region)) {
        continue;
      }
      visited.add(record.id);
      if (squaredDistanceToBounds(origin[0], origin[1], origin[2], record) > maxDistanceSq) {
        continue;
      }
      const reference = references[record.meshIndex];
      const positions = reference.worldPositions;
      const base0 = record.triangleIndices[0] * 3;
      const base1 = record.triangleIndices[1] * 3;
      const base2 = record.triangleIndices[2] * 3;
      const hit = intersectRayTriangle(
        origin,
        direction,
        positions[base0],
        positions[base0 + 1],
        positions[base0 + 2],
        positions[base1],
        positions[base1 + 1],
        positions[base1 + 2],
        positions[base2],
        positions[base2 + 1],
        positions[base2 + 2],
      );
      if (!hit || hit.distance * hit.distance > maxDistanceSq) {
        continue;
      }
      if (hit.distance > maxDistance) {
        continue;
      }
      hits.push({
        meshIndex: record.meshIndex,
        triangleOrdinal: record.triangleOrdinal,
        triangleIndices: record.triangleIndices,
        distance: hit.distance,
        normal: record.normal,
        layer: reference.layer ?? null,
        outfitId: reference.outfitId ?? null,
      });
    }
  });
  hits.sort((a, b) => a.distance - b.distance);
  return hits;
}

function collectBodySegmentHits(
  index: BodyTriangleSpatialIndex,
  references: TriangleReferenceMesh[],
  origin: [number, number, number],
  direction: [number, number, number],
  maxDistance: number,
  region: WardrobeCalibrationRegion,
) {
  const hits: SegmentTriangleHit[] = [];
  if (maxDistance <= 1e-6) {
    return hits;
  }
  const rayHits = collectBodyRayHits(index, references, origin, direction, maxDistance, region);
  for (const hit of rayHits) {
    if (hit.distance <= maxDistance + 1e-6) {
      hits.push(hit);
    }
  }
  return hits;
}

function findNearestBlockingHitAlongRay(
  target: LoadedMesh,
  index: BodyTriangleSpatialIndex,
  references: TriangleReferenceMesh[],
  origin: [number, number, number],
  direction: [number, number, number],
  maxDistance: number,
  region: WardrobeCalibrationRegion,
  excludedMeshIndex?: number,
) {
  if (maxDistance <= 1e-6) {
    return null;
  }
  const blockingLayers = getBlockingLayersForTarget(target);
  if (blockingLayers.length === 0) {
    return null;
  }
  const maxDistanceSq = maxDistance * maxDistance;
  let bestHit: SegmentTriangleHit | null = null;
  const visited = new Set<number>();
  traverseRayGridCells(index.cellSize, origin, direction, maxDistance, (cellX, cellY, cellZ) => {
    const bucket = index.cells.get(`${cellX}|${cellY}|${cellZ}`);
    if (!bucket) {
      return;
    }
    for (const record of bucket) {
      if (visited.has(record.id) || !regionsOverlap(record.region, region)) {
        continue;
      }
      visited.add(record.id);
      if (
        excludedMeshIndex !== undefined &&
        record.meshIndex === excludedMeshIndex
      ) {
        continue;
      }
      if (squaredDistanceToBounds(origin[0], origin[1], origin[2], record) > maxDistanceSq) {
        continue;
      }
      const reference = references[record.meshIndex];
      const layer = reference.layer ?? null;
      if (!layer || !blockingLayers.includes(layer)) {
        continue;
      }
      const positions = reference.worldPositions;
      const base0 = record.triangleIndices[0] * 3;
      const base1 = record.triangleIndices[1] * 3;
      const base2 = record.triangleIndices[2] * 3;
      const hit = intersectRayTriangle(
        origin,
        direction,
        positions[base0],
        positions[base0 + 1],
        positions[base0 + 2],
        positions[base1],
        positions[base1 + 1],
        positions[base1 + 2],
        positions[base2],
        positions[base2 + 1],
        positions[base2 + 2],
      );
      if (!hit || hit.distance > maxDistance || hit.distance * hit.distance > maxDistanceSq) {
        continue;
      }
      if (bestHit && hit.distance >= bestHit.distance) {
        continue;
      }
      bestHit = {
        meshIndex: record.meshIndex,
        triangleOrdinal: record.triangleOrdinal,
        triangleIndices: record.triangleIndices,
        distance: hit.distance,
        normal: record.normal,
        layer,
        outfitId: reference.outfitId ?? null,
      };
    }
  });
  return bestHit;
}

function findFirstBlockingHit(
  target: LoadedMesh,
  hits: Array<RayTriangleHit | SegmentTriangleHit>,
  excludedMeshIndex?: number,
) {
  const blockingLayers = getBlockingLayersForTarget(target);
  if (blockingLayers.length === 0) {
    return null;
  }
  return hits.find(
    (hit) =>
      (excludedMeshIndex === undefined || hit.meshIndex !== excludedMeshIndex) &&
      !!hit.layer &&
      blockingLayers.includes(hit.layer),
  ) ?? null;
}

function buildVertexTriangleAdjacency(indices: Uint32Array, vertexCount: number) {
  const adjacency = Array.from({ length: vertexCount }, () => [] as number[]);
  for (let triangle = 0; triangle * 3 + 2 < indices.length; triangle++) {
    const base = triangle * 3;
    const a = indices[base];
    const b = indices[base + 1];
    const c = indices[base + 2];
    if (a < vertexCount) {
      adjacency[a].push(triangle);
    }
    if (b < vertexCount) {
      adjacency[b].push(triangle);
    }
    if (c < vertexCount) {
      adjacency[c].push(triangle);
    }
  }
  return adjacency;
}

function restoreCachedBodyBindings(
  target: LoadedMesh,
  references: LoadedBodyReferenceMesh[],
): Array<BodyBinding | null> | null {
  const cached = target.cachedBodyBinding;
  if (!cached) {
    return null;
  }
  if ((Number(cached.version) || 0) !== BODY_BINDING_CACHE_VERSION) {
    return null;
  }
  const meshId = String(target.mesh.persistentId ?? "").trim();
  if (!meshId || cached.meshId !== meshId) {
    return null;
  }
  const expectedVertexCount = target.worldPositions.length / 3;
  if (cached.vertexCount !== expectedVertexCount || cached.bindings.length !== expectedVertexCount) {
    return null;
  }
  const currentBodyReferenceIds = references.map((reference) => String(reference.mesh.persistentId ?? "").trim());
  if (
    cached.bodyReferenceIds.length !== currentBodyReferenceIds.length ||
    cached.bodyReferenceIds.some((id, index) => id !== currentBodyReferenceIds[index])
  ) {
    return null;
  }
  const bindings: Array<BodyBinding | null> = new Array(expectedVertexCount).fill(null);
  for (let i = 0; i < expectedVertexCount; i++) {
    const item = cached.bindings[i];
    if (!item) {
      continue;
    }
    if (item.meshIndex < 0 || item.meshIndex >= references.length) {
      return null;
    }
    bindings[i] = {
      meshIndex: item.meshIndex,
      triangleIndices: [...item.triangleIndices] as [number, number, number],
      barycentrics: [...item.barycentrics] as [number, number, number],
      localOffset: [...item.localOffset] as [number, number, number],
      normal: [...item.normal] as [number, number, number],
    };
  }
  return bindings;
}

async function buildBodyBindings(
  target: LoadedMesh,
  references: LoadedBodyReferenceMesh[],
  index: BodyTriangleSpatialIndex,
): Promise<BodyBindingBuildResult> {
  const restored = restoreCachedBodyBindings(target, references);
  if (restored) {
    return {
      bindings: restored,
      source: "cached",
    };
  }
  const bindings: Array<BodyBinding | null> = new Array(target.worldPositions.length / 3).fill(null);
  const yieldModulo = getLoopYieldModulo(bindings.length);
  const effectiveSearchRadius = getEffectiveBodySearchRadius(target);
  const targetNormals = computeVertexNormals(target.worldPositions, target.indices);
  for (let vertex = 0; vertex < bindings.length; vertex++) {
    if (yieldModulo > 0 && vertex > 0 && vertex % yieldModulo === 0) {
      await yieldToMainThread();
    }
    const base = vertex * 3;
    const hit = findClosestBodyTriangle(
      index,
      references,
      target.worldPositions[base],
      target.worldPositions[base + 1],
      target.worldPositions[base + 2],
      effectiveSearchRadius,
      target.region,
      [
        targetNormals[base] ?? 0,
        targetNormals[base + 1] ?? 1,
        targetNormals[base + 2] ?? 0,
      ],
      target.jointNamesByVertex?.[vertex],
    );
    if (!hit) {
      continue;
    }
    const offsetX = target.worldPositions[base] - hit.closestPoint[0];
    const offsetY = target.worldPositions[base + 1] - hit.closestPoint[1];
    const offsetZ = target.worldPositions[base + 2] - hit.closestPoint[2];
    const offsetDotNormal = offsetX * hit.normal[0] + offsetY * hit.normal[1] + offsetZ * hit.normal[2];
    const orientedNormal = offsetDotNormal >= 0
      ? hit.normal
      : ([
          -hit.normal[0],
          -hit.normal[1],
          -hit.normal[2],
        ] as [number, number, number]);
    bindings[vertex] = {
      meshIndex: hit.meshIndex,
      triangleIndices: hit.triangleIndices,
      barycentrics: hit.barycentrics,
      localOffset: [
        offsetX,
        offsetY,
        offsetZ,
      ],
      normal: orientedNormal,
    };
  }
  const refinedBindings = refineBindingsByNeighborhood(target, references, bindings);
  return {
    bindings: refinedBindings,
    source: "runtime",
  };
}

function buildTriangleAdjacency(indices: Uint32Array) {
  const triangleCount = Math.floor(indices.length / 3);
  const edgeToTriangles = new Map<string, number[]>();
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const base = triangle * 3;
    const a = indices[base];
    const b = indices[base + 1];
    const c = indices[base + 2];
    const edges: Array<[number, number]> = [[a, b], [b, c], [c, a]];
    for (const [u, v] of edges) {
      const key = u < v ? `${u}|${v}` : `${v}|${u}`;
      const bucket = edgeToTriangles.get(key);
      if (bucket) {
        bucket.push(triangle);
      } else {
        edgeToTriangles.set(key, [triangle]);
      }
    }
  }
  const adjacency = Array.from({ length: triangleCount }, () => new Set<number>());
  for (const bucket of edgeToTriangles.values()) {
    if (bucket.length < 2) {
      continue;
    }
    for (let i = 0; i < bucket.length; i++) {
      for (let j = i + 1; j < bucket.length; j++) {
        adjacency[bucket[i]].add(bucket[j]);
        adjacency[bucket[j]].add(bucket[i]);
      }
    }
  }
  return adjacency.map((set) => [...set]);
}

function buildPenetrationTriangleSeeds(
  target: LoadedMesh,
  bindings: Array<BodyBinding | null>,
  sharedObservations: SharedBodySampleObservationBuildResult,
) {
  const triangleCount = Math.floor(target.indices.length / 3);
  const triangleScores = new Float32Array(triangleCount);
  const triangleHitCounts = new Uint16Array(triangleCount);
  const detectionStats: Record<string, number> = {
    blockedByLateral: 0,
    missingRayHits: 0,
    missingBlockingHit: 0,
    belowPenetration: 0,
    acceptedVertices: 0,
  };
  if (sharedObservations.bodySampleCount === 0) {
    return {
      triangleScores,
      triangleHitCounts,
      rayHitCount: 0,
      bodySampleCount: 0,
      detectionStats,
      sharedBodyObservationStats: undefined,
    } satisfies PenetrationSeedBuildResult;
  }
  const blockingLayers = getBlockingLayersForTarget(target);
  if (blockingLayers.length === 0) {
    return {
      triangleScores,
      triangleHitCounts,
      rayHitCount: 0,
      bodySampleCount: 0,
      detectionStats,
      sharedBodyObservationStats: undefined,
    } satisfies PenetrationSeedBuildResult;
  }
  const frontDepth = getBodyOcclusionFrontDepth(target);
  const blockerInset = getBodyRayBlockerInset(target);
  const penetrationEpsilon = getBodyRayPenetrationEpsilon(target);
  const vertexTriangleAdjacency = getOrBuildVertexTriangleAdjacency(
    target,
    target.worldPositions.length / 3,
  );
  let rayHitCount = 0;
  for (let vertex = 0; vertex < bindings.length; vertex++) {
    const binding = bindings[vertex];
    if (!binding) {
      continue;
    }
    const observation = sharedObservations.observations[vertex];
    if (!observation || !observation.directionValid) {
      detectionStats.belowPenetration++;
      continue;
    }
    const {
      segmentLength,
      axisAlignment,
      allowsLateralRecovery,
      blockerDepth,
    } = observation;
    if (axisAlignment <= 0.05 && !allowsLateralRecovery) {
      detectionStats.blockedByLateral++;
      continue;
    }
    const availableDistance = observation.availableDistance;
    if (availableDistance <= 1e-6) {
      detectionStats.belowPenetration++;
      continue;
    }
    if (blockerDepth === null) {
      detectionStats.missingRayHits++;
      detectionStats.missingBlockingHit++;
      continue;
    }
    if (blockerDepth >= segmentLength - 1e-6) {
      detectionStats.belowPenetration++;
      continue;
    }
    const allowedDepth = blockerDepth - blockerInset;
    const penetration = segmentLength - allowedDepth;
    if (penetration <= penetrationEpsilon) {
      detectionStats.belowPenetration++;
      continue;
    }
    detectionStats.acceptedVertices++;
    const depthConfidence = clamp01(penetration / Math.max(frontDepth, blockerInset));
    const axisConfidence = clamp01((axisAlignment - 0.05) / 0.95);
    const score = 1.5 + depthConfidence * 1.5 + axisConfidence * 0.5;
    const hitWeight = penetration > blockerInset ? 2 : 1;
    rayHitCount += hitWeight;
    for (const triangleOrdinal of vertexTriangleAdjacency[vertex] ?? []) {
      triangleScores[triangleOrdinal] += score;
      triangleHitCounts[triangleOrdinal] += hitWeight;
    }
  }
  return {
    triangleScores,
    triangleHitCounts,
    rayHitCount,
    bodySampleCount: sharedObservations.bodySampleCount,
    detectionStats,
    sharedBodyObservationStats: sharedObservations.debugStats,
  } satisfies PenetrationSeedBuildResult;
}

function buildPenetrationInfluenceWeights(
  target: LoadedMesh,
  triangleSeeds: PenetrationSeedBuildResult,
) {
  const triangleCount = triangleSeeds.triangleScores.length;
  const adjacency = buildTriangleAdjacency(target.indices);
  const rawSeeds = new Uint8Array(triangleCount);
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const score = triangleSeeds.triangleScores[triangle];
    const hitCount = triangleSeeds.triangleHitCounts[triangle];
    if (score >= 2 || (score >= 1.25 && hitCount >= 2)) {
      rawSeeds[triangle] = 1;
    }
  }
  const seeds = new Uint8Array(triangleCount);
  const visited = new Uint8Array(triangleCount);
  let seedTriangleCount = 0;
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    if (!rawSeeds[triangle] || visited[triangle]) {
      continue;
    }
    const component: number[] = [];
    const queue: number[] = [triangle];
    visited[triangle] = 1;
    let queueIndex = 0;
    let componentMaxScore = 0;
    let componentHitCount = 0;
    while (queueIndex < queue.length) {
      const current = queue[queueIndex++];
      component.push(current);
      componentMaxScore = Math.max(componentMaxScore, triangleSeeds.triangleScores[current] ?? 0);
      componentHitCount += triangleSeeds.triangleHitCounts[current] ?? 0;
      for (const neighbor of adjacency[current] ?? []) {
        if (!rawSeeds[neighbor] || visited[neighbor]) {
          continue;
        }
        visited[neighbor] = 1;
        queue.push(neighbor);
      }
    }
    const keepComponent =
      component.length > 1 ||
      componentMaxScore >= 4 ||
      componentHitCount >= 3;
    if (!keepComponent) {
      continue;
    }
    for (const keptTriangle of component) {
      if (!seeds[keptTriangle]) {
        seeds[keptTriangle] = 1;
        seedTriangleCount++;
      }
    }
  }
  const triangleWeights = new Float32Array(triangleCount);
  const edgeSeeds: number[] = [];
  const edgeSeedBaseWeights = new Map<number, number>();
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    if (!seeds[triangle]) {
      continue;
    }
    const neighbors = adjacency[triangle] ?? [];
    let seedNeighborCount = 0;
    for (const neighbor of neighbors) {
      if (seeds[neighbor]) {
        seedNeighborCount++;
      }
    }
    const isCoreSeed =
      neighbors.length > 0 &&
      seedNeighborCount === neighbors.length;
    if (isCoreSeed) {
      triangleWeights[triangle] = 1;
      continue;
    }
    const neighborRatio = neighbors.length > 0 ? seedNeighborCount / neighbors.length : 0;
    const ratioT = clamp01((neighborRatio - 0.2) / 0.8);
    const scoreT = clamp01(((triangleSeeds.triangleScores[triangle] ?? 0) - 2) / 3);
    const hitT = clamp01(((triangleSeeds.triangleHitCounts[triangle] ?? 0) - 1) / 3);
    const confidenceT = Math.max(scoreT, hitT);
    const edgeBaseWeight = clamp01(
      0.55 +
      0.2 * (ratioT * ratioT * (3 - 2 * ratioT)) +
      0.15 * confidenceT,
    );
    triangleWeights[triangle] = Math.max(triangleWeights[triangle], edgeBaseWeight);
    edgeSeeds.push(triangle);
    edgeSeedBaseWeights.set(triangle, edgeBaseWeight);
  }
  const fadeRings = Math.max(1, Math.round(target.trimInwardFalloff));
  let frontier = edgeSeeds;
  let frontierBaseWeights = new Map<number, number>(edgeSeedBaseWeights);
  for (let ring = 1; ring <= fadeRings && frontier.length > 0; ring++) {
    const ringT = 1 - ring / (fadeRings + 1);
    const ringWeightFactor = clamp01(ringT * ringT * (3 - 2 * ringT));
    const nextFrontierBaseWeights = new Map<number, number>();
    for (const triangle of frontier) {
      const sourceBaseWeight = frontierBaseWeights.get(triangle) ?? triangleWeights[triangle] ?? 0;
      if (sourceBaseWeight <= 1e-4) {
        continue;
      }
      for (const neighbor of adjacency[triangle] ?? []) {
        if (seeds[neighbor]) {
          continue;
        }
        const candidateWeight = clamp01(sourceBaseWeight * ringWeightFactor);
        if (candidateWeight <= triangleWeights[neighbor] + 1e-6) {
          continue;
        }
        triangleWeights[neighbor] = candidateWeight;
        const prevBaseWeight = nextFrontierBaseWeights.get(neighbor) ?? 0;
        if (sourceBaseWeight > prevBaseWeight) {
          nextFrontierBaseWeights.set(neighbor, sourceBaseWeight);
        }
      }
    }
    frontier = [...nextFrontierBaseWeights.keys()];
    frontierBaseWeights = nextFrontierBaseWeights;
  }
  const vertexWeights = new Float32Array(target.worldPositions.length / 3);
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const weight = triangleWeights[triangle];
    if (weight <= 0) {
      continue;
    }
    const base = triangle * 3;
    const ia = target.indices[base];
    const ib = target.indices[base + 1];
    const ic = target.indices[base + 2];
    if (ia < vertexWeights.length) {
      vertexWeights[ia] = Math.max(vertexWeights[ia], weight);
    }
    if (ib < vertexWeights.length) {
      vertexWeights[ib] = Math.max(vertexWeights[ib], weight);
    }
    if (ic < vertexWeights.length) {
      vertexWeights[ic] = Math.max(vertexWeights[ic], weight);
    }
  }
  const vertexAdjacency = getOrBuildVertexAdjacency(target, vertexWeights.length);
  const smoothedWeights = cloneFloat32Array(vertexWeights);
  for (let pass = 0; pass < 1; pass++) {
    for (let vertex = 0; vertex < smoothedWeights.length; vertex++) {
      const weight = vertexWeights[vertex];
      if (weight <= 0 || weight >= 0.999) {
        continue;
      }
      const neighbors = vertexAdjacency[vertex] ?? [];
      if (neighbors.length === 0) {
        continue;
      }
      let sum = weight;
      let count = 1;
      for (const neighbor of neighbors) {
        sum += vertexWeights[neighbor] ?? 0;
        count++;
      }
      smoothedWeights[vertex] = clamp01(sum / count);
    }
    vertexWeights.set(smoothedWeights);
  }
  const penetratingVertices = new Uint8Array(vertexWeights.length);
  for (let vertex = 0; vertex < vertexWeights.length; vertex++) {
    if (vertexWeights[vertex] > 1e-4) {
      penetratingVertices[vertex] = 1;
    }
  }
  return {
    trianglePenetrationSeeds: seeds,
    triangleInfluenceWeights: triangleWeights,
    vertexInfluenceWeights: vertexWeights,
    penetratingVertices,
    penetrationSeedTriangleCount: seedTriangleCount,
  } satisfies PenetrationInfluenceWeightResult;
}

function buildVertexAdjacency(indices: Uint32Array, vertexCount: number) {
  const adjacency = Array.from({ length: vertexCount }, () => new Set<number>());
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];
    if (a >= vertexCount || b >= vertexCount || c >= vertexCount) {
      continue;
    }
    adjacency[a].add(b);
    adjacency[a].add(c);
    adjacency[b].add(a);
    adjacency[b].add(c);
    adjacency[c].add(a);
    adjacency[c].add(b);
  }
  return adjacency.map((set) => [...set]);
}

function refineBindingsByNeighborhood(
  target: LoadedMesh,
  references: LoadedBodyReferenceMesh[],
  bindings: Array<BodyBinding | null>,
) {
  const jointNamesByVertex = target.jointNamesByVertex;
  if (!jointNamesByVertex || jointNamesByVertex.length === 0 || !shouldUseSkeletonConstrainedBinding(jointNamesByVertex[0]) && !jointNamesByVertex.some((names) => shouldUseSkeletonConstrainedBinding(names))) {
    return bindings;
  }
  const vertexCount = bindings.length;
  const vertexAdjacency = getOrBuildVertexAdjacency(target, vertexCount);
  const refined = [...bindings];
  for (let vertex = 0; vertex < vertexCount; vertex++) {
    const ownJointNames = jointNamesByVertex[vertex];
    if (!shouldUseSkeletonConstrainedBinding(ownJointNames)) {
      continue;
    }
    const currentBinding = bindings[vertex];
    if (!currentBinding) {
      continue;
    }
    const neighbors = vertexAdjacency[vertex] ?? [];
    if (neighbors.length < 2) {
      continue;
    }
    const neighborTagLists = neighbors
      .map((neighbor) => getBindingSemanticTags(bindings[neighbor], references))
      .filter((tags) => tags.length > 0);
    if (neighborTagLists.length < 2) {
      continue;
    }
    const tagVote = new Map<string, number>();
    for (const tags of neighborTagLists) {
      for (const tag of tags) {
        tagVote.set(tag, (tagVote.get(tag) ?? 0) + 1);
      }
    }
    const dominantTags = [...tagVote.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag)
      .slice(0, 4);
    if (dominantTags.length === 0) {
      continue;
    }
    const currentTags = getBindingSemanticTags(currentBinding, references);
    const currentOverlap = scoreSemanticTagOverlap(currentTags, dominantTags);
    if (currentOverlap >= 0.5) {
      continue;
    }
    const ownSemanticTags = normalizeJointSemanticTags(ownJointNames);
    const desiredOverlap = scoreSemanticTagOverlap(ownSemanticTags, dominantTags);
    if (desiredOverlap < 0.34) {
      continue;
    }
    let replacement: BodyBinding | null = null;
    let replacementScore = currentOverlap;
    for (const neighbor of neighbors) {
      const neighborBinding = bindings[neighbor];
      if (!neighborBinding) {
        continue;
      }
      const neighborTags = getBindingSemanticTags(neighborBinding, references);
      const neighborOverlap = scoreSemanticTagOverlap(neighborTags, dominantTags);
      const selfSimilarity = scoreJointNameSimilarity(ownJointNames, neighborTags);
      if (neighborOverlap < 0.5 || selfSimilarity < 0.34) {
        continue;
      }
      const candidateScore = neighborOverlap * 0.6 + selfSimilarity * 0.4;
      if (candidateScore <= replacementScore + 1e-4) {
        continue;
      }
      replacement = {
        meshIndex: neighborBinding.meshIndex,
        triangleIndices: [...neighborBinding.triangleIndices] as [number, number, number],
        barycentrics: [...neighborBinding.barycentrics] as [number, number, number],
        localOffset: [...neighborBinding.localOffset] as [number, number, number],
        normal: [...neighborBinding.normal] as [number, number, number],
      };
      replacementScore = candidateScore;
    }
    if (replacement) {
      refined[vertex] = replacement;
    }
  }
  return refined;
}

function getSoftSelectionRingFactor(ring: number, maxRings: number) {
  if (ring <= 0) {
    return 1;
  }
  if (maxRings <= 0 || ring > maxRings) {
    return 0;
  }
  const t = 1 - ring / (maxRings + 1);
  return clamp01(t * t * (3 - 2 * t));
}

function applyTrimEdgeProtection(
  target: LoadedMesh,
  trimVertexWeights: Float32Array,
  coveredVertices: Uint8Array,
) {
  const edgeFalloff = Math.max(0, target.trimEdgeFalloff);
  if (edgeFalloff <= 1e-4 || trimVertexWeights.length === 0) {
    return coveredVertices;
  }
  const vertexAdjacency = getOrBuildVertexAdjacency(target, trimVertexWeights.length);
  const protectedCoveredVertices = new Uint8Array(coveredVertices);
  const protectedWeights = cloneFloat32Array(trimVertexWeights);
  const boundaryVertices: number[] = [];
  const maxRings = Math.max(1, Math.round(edgeFalloff));
  for (let vertex = 0; vertex < coveredVertices.length; vertex++) {
    if (!coveredVertices[vertex]) {
      continue;
    }
    const neighbors = vertexAdjacency[vertex] ?? [];
    if (neighbors.length === 0) {
      continue;
    }
    if (neighbors.some((neighbor) => !coveredVertices[neighbor])) {
      boundaryVertices.push(vertex);
    }
  }
  if (boundaryVertices.length === 0) {
    return protectedCoveredVertices;
  }
  const visited = new Int16Array(trimVertexWeights.length);
  visited.fill(-1);
  const queue: number[] = [];
  for (const vertex of boundaryVertices) {
    if (visited[vertex] >= 0) {
      continue;
    }
    visited[vertex] = 0;
    queue.push(vertex);
  }
  let queueIndex = 0;
  while (queueIndex < queue.length) {
    const vertex = queue[queueIndex++];
    const ring = visited[vertex];
    const distanceT =
      target.trimEdgeFalloffMode === "distance"
        ? clamp01(1 - ring / Math.max(edgeFalloff, 1e-4))
        : getSoftSelectionRingFactor(ring, maxRings);
    const protectFactor = 1 - distanceT * 0.85;
    protectedWeights[vertex] = Math.min(
      protectedWeights[vertex],
      trimVertexWeights[vertex] * Math.max(0.1, protectFactor),
    );
    if (protectedWeights[vertex] < target.trimWeightThreshold) {
      protectedCoveredVertices[vertex] = 0;
    }
    const shouldStop =
      target.trimEdgeFalloffMode === "distance"
        ? ring >= Math.ceil(edgeFalloff)
        : ring >= maxRings;
    if (shouldStop) {
      continue;
    }
    for (const neighbor of vertexAdjacency[vertex] ?? []) {
      if (!coveredVertices[neighbor] || visited[neighbor] >= 0) {
        continue;
      }
      visited[neighbor] = ring + 1;
      queue.push(neighbor);
    }
  }
  trimVertexWeights.set(protectedWeights);
  return protectedCoveredVertices;
}

function countWeightedVertices(weights: Float32Array, mask: Uint8Array) {
  let count = 0;
  for (let i = 0; i < weights.length; i++) {
    if (mask[i] && weights[i] > 0) {
      count++;
    }
  }
  return count;
}

function reconstructBodySurfacePoint(binding: BodyBinding, references: LoadedBodyReferenceMesh[]) {
  const reference = references[binding.meshIndex];
  const positions = reference.worldPositions;
  const base0 = binding.triangleIndices[0] * 3;
  const base1 = binding.triangleIndices[1] * 3;
  const base2 = binding.triangleIndices[2] * 3;
  const b0 = binding.barycentrics[0];
  const b1 = binding.barycentrics[1];
  const b2 = binding.barycentrics[2];
  return [
    positions[base0] * b0 + positions[base1] * b1 + positions[base2] * b2,
    positions[base0 + 1] * b0 + positions[base1 + 1] * b1 + positions[base2 + 1] * b2,
    positions[base0 + 2] * b0 + positions[base1 + 2] * b1 + positions[base2 + 2] * b2,
  ] as [number, number, number];
}

async function buildStableHiddenTrimCoverage(
  target: LoadedMesh,
  bodyReferences: LoadedBodyReferenceMesh[],
  referenceScene: TriangleReferenceScene,
  bindings: Array<BodyBinding | null>,
): Promise<StableHiddenTrimCoverageResult> {
  const bodyCoverage = new Float32Array(target.worldPositions.length / 3);
  const coveredVertices = new Uint8Array(bodyCoverage.length);
  const trimVertexWeights = new Float32Array(bodyCoverage.length);
  const { observations, debugStats } = observeStableHiddenTrimSamples(
    target,
    bodyReferences,
    referenceScene,
    bindings,
  );
  const coverageThreshold = Math.max(0.58, target.trimWeightThreshold * 0.8);
  const yieldModulo = getLoopYieldModulo(bodyCoverage.length);
  let stableHiddenVertexCount = 0;
  for (let vertex = 0; vertex < bindings.length; vertex++) {
    if (yieldModulo > 0 && vertex > 0 && vertex % yieldModulo === 0) {
      await yieldToMainThread();
    }
    const selectedEvaluation = observations[vertex];
    if (!selectedEvaluation) {
      continue;
    }
    const finalCoverage = selectedEvaluation.finalCoverage;
    bodyCoverage[vertex] = finalCoverage;
    trimVertexWeights[vertex] = finalCoverage;
    if (finalCoverage >= coverageThreshold) {
      coveredVertices[vertex] = 1;
      stableHiddenVertexCount++;
    } else {
      debugStats.belowCoverageThreshold++;
    }
  }
  const preProtectedCoveredCount = countNonZeroValues(coveredVertices);
  const protectedCoveredVertices = applyTrimEdgeProtection(
    target,
    trimVertexWeights,
    coveredVertices,
  );
  debugStats.protectedByEdgeFalloff = Math.max(
    0,
    preProtectedCoveredCount - countNonZeroValues(protectedCoveredVertices),
  );
  return {
    bodyCoverage,
    coveredVertices: protectedCoveredVertices,
    trimVertexWeights,
    stableHiddenVertexCount: countNonZeroValues(protectedCoveredVertices),
    averageStableHiddenCoverage: averageValues(bodyCoverage),
    debugStats,
  };
}

function calculateBodyDrivenPositions(
  target: LoadedMesh,
  weights: Float32Array,
  bindings: Array<BodyBinding | null>,
  sharedObservations: SharedBodySampleObservationBuildResult,
) {
  const adjustedWorld = cloneFloat32Array(target.worldPositions);
  let movedVertexCount = 0;
  const movementStats: Record<string, number> = {
    zeroWeight: 0,
    missingBinding: 0,
    invalidNormal: 0,
    missingReferenceIndex: 0,
    blockedByLateral: 0,
    missingBlockingHit: 0,
    belowPenetration: 0,
    belowAdhesion: 0,
    zeroMove: 0,
    seedMoved: 0,
    softMoved: 0,
    moved: 0,
  };
  const effectiveMaxMove = getEffectiveBodyMaxMove(target);
  const blockingLayers = getBlockingLayersForTarget(target);
  if (blockingLayers.length === 0) {
    return {
      movedVertexCount: 0,
      positions: null as Float32Array | null,
      normals: null as Float32Array | null,
      worldPositions: null as Float32Array | null,
      debug: movementStats,
    };
  }
  const blockerInset = getBodyRayBlockerInset(target);
  const penetrationEpsilon = getBodyRayPenetrationEpsilon(target);
  const frontDepth = getBodyOcclusionFrontDepth(target);
  const bodySurfaceGap = Math.min(Math.max(0, target.pushbackClearance) * 0.25, 0.0008);
  const vertexCount = weights.length;
  const vertexAdjacency = getOrBuildVertexAdjacency(target, vertexCount);
  const softSelectionRings = Math.max(1, Math.min(4, Math.round(target.pushbackFalloff)));
  const resolvedDelta = new Float32Array(vertexCount * 3);
  const resolvedStrength = new Float32Array(vertexCount);
  const isSeedVertex = new Uint8Array(vertexCount);
  const seedVertices: number[] = [];
  for (let vertex = 0; vertex < vertexCount; vertex++) {
    const weight = weights[vertex];
    if (weight <= 1e-4) {
      movementStats.zeroWeight++;
      continue;
    }
    const binding = bindings[vertex];
    if (!binding) {
      movementStats.missingBinding++;
      continue;
    }
    const observation = sharedObservations.observations[vertex];
    if (!observation) {
      movementStats.zeroMove++;
      continue;
    }
    const base = vertex * 3;
    if (!observation.normalValid) {
      movementStats.invalidNormal++;
      continue;
    }
    if (!observation.referenceAvailable) {
      movementStats.missingReferenceIndex++;
      continue;
    }
    if (!observation.directionValid || !observation.axis) {
      movementStats.zeroMove++;
      continue;
    }
    const {
      surfacePoint,
      segmentLength,
      axis,
      axisAlignment,
      allowsLateralRecovery,
      availableDistance,
      blockerDepth,
    } = observation;
    if (axisAlignment <= 0.05 && !allowsLateralRecovery) {
      movementStats.blockedByLateral++;
      continue;
    }
    if (availableDistance <= 1e-6) {
      movementStats.belowPenetration++;
      continue;
    }
    if (blockerDepth === null) {
      movementStats.missingBlockingHit++;
      continue;
    }
    const desiredDepth = Math.max(bodySurfaceGap, blockerDepth - blockerInset);
    const penetration = segmentLength - desiredDepth;
    if (penetration <= penetrationEpsilon) {
      movementStats.belowPenetration++;
      continue;
    }
    const depthConfidence = clamp01(penetration / Math.max(frontDepth, blockerInset));
    const axisConfidence = clamp01((axisAlignment - 0.05) / 0.95);
    const adhesion = clamp01((0.2 + clamp01(weight) * 0.8) * (0.6 + depthConfidence * 0.4) * (0.6 + axisConfidence * 0.4));
    if (adhesion <= 1e-4) {
      movementStats.belowAdhesion++;
      continue;
    }
    const nextDepth = Math.max(desiredDepth, segmentLength - penetration * adhesion);
    const targetX = surfacePoint[0] + axis[0] * nextDepth;
    const targetY = surfacePoint[1] + axis[1] * nextDepth;
    const targetZ = surfacePoint[2] + axis[2] * nextDepth;
    const dx = targetX - adjustedWorld[base];
    const dy = targetY - adjustedWorld[base + 1];
    const dz = targetZ - adjustedWorld[base + 2];
    const moveDistance = Math.hypot(dx, dy, dz);
    if (moveDistance <= 1e-6) {
      movementStats.zeroMove++;
      continue;
    }
    const clampedDistance = Math.min(moveDistance, effectiveMaxMove);
    const scale = moveDistance > 1e-6 ? clampedDistance / moveDistance : 0;
    const deltaX = dx * scale;
    const deltaY = dy * scale;
    const deltaZ = dz * scale;
    resolvedDelta[base] = deltaX;
    resolvedDelta[base + 1] = deltaY;
    resolvedDelta[base + 2] = deltaZ;
    resolvedStrength[vertex] = clamp01(weight) * (0.65 + depthConfidence * 0.35);
    isSeedVertex[vertex] = 1;
    seedVertices.push(vertex);
  }
  if (seedVertices.length === 0) {
    return {
      movedVertexCount: 0,
      positions: null as Float32Array | null,
      normals: null as Float32Array | null,
      worldPositions: null as Float32Array | null,
      debug: movementStats,
    };
  }
  const ringDistance = new Int32Array(vertexCount).fill(-1);
  const queue = [...seedVertices];
  for (const seed of seedVertices) {
    ringDistance[seed] = 0;
  }
  let queueIndex = 0;
  while (queueIndex < queue.length) {
    const vertex = queue[queueIndex++];
    const nextRing = ringDistance[vertex] + 1;
    if (nextRing > softSelectionRings) {
      continue;
    }
    for (const neighbor of vertexAdjacency[vertex] ?? []) {
      if (neighbor < 0 || neighbor >= vertexCount) {
        continue;
      }
      if (weights[neighbor] <= 1e-4 || ringDistance[neighbor] >= 0) {
        continue;
      }
      ringDistance[neighbor] = nextRing;
      queue.push(neighbor);
    }
  }
  for (let ring = 1; ring <= softSelectionRings; ring++) {
    const ringFactor = getSoftSelectionRingFactor(ring, softSelectionRings);
    if (ringFactor <= 1e-4) {
      continue;
    }
    for (let vertex = 0; vertex < vertexCount; vertex++) {
      if (ringDistance[vertex] !== ring || isSeedVertex[vertex] || weights[vertex] <= 1e-4) {
        continue;
      }
      let sumX = 0;
      let sumY = 0;
      let sumZ = 0;
      let sumWeight = 0;
      for (const neighbor of vertexAdjacency[vertex] ?? []) {
        const neighborStrength = resolvedStrength[neighbor] ?? 0;
        if (neighborStrength <= 1e-4 || ringDistance[neighbor] < 0 || ringDistance[neighbor] >= ring) {
          continue;
        }
        const neighborBase = neighbor * 3;
        sumX += resolvedDelta[neighborBase] * neighborStrength;
        sumY += resolvedDelta[neighborBase + 1] * neighborStrength;
        sumZ += resolvedDelta[neighborBase + 2] * neighborStrength;
        sumWeight += neighborStrength;
      }
      if (sumWeight <= 1e-6) {
        continue;
      }
      const base = vertex * 3;
      const inheritedFactor = ringFactor * clamp01(weights[vertex]);
      resolvedDelta[base] = (sumX / sumWeight) * inheritedFactor;
      resolvedDelta[base + 1] = (sumY / sumWeight) * inheritedFactor;
      resolvedDelta[base + 2] = (sumZ / sumWeight) * inheritedFactor;
      resolvedStrength[vertex] = inheritedFactor;
    }
  }
  for (let vertex = 0; vertex < vertexCount; vertex++) {
    const strength = resolvedStrength[vertex];
    if (strength <= 1e-4) {
      continue;
    }
    const base = vertex * 3;
    const dx = resolvedDelta[base];
    const dy = resolvedDelta[base + 1];
    const dz = resolvedDelta[base + 2];
    const moveDistance = Math.hypot(dx, dy, dz);
    if (moveDistance <= 1e-6) {
      movementStats.zeroMove++;
      continue;
    }
    adjustedWorld[base] += dx;
    adjustedWorld[base + 1] += dy;
    adjustedWorld[base + 2] += dz;
    movedVertexCount++;
    movementStats.moved++;
    if (isSeedVertex[vertex]) {
      movementStats.seedMoved++;
    } else {
      movementStats.softMoved++;
    }
  }
  if (movedVertexCount === 0) {
    return {
      movedVertexCount: 0,
      positions: null as Float32Array | null,
      normals: null as Float32Array | null,
      worldPositions: null as Float32Array | null,
      debug: movementStats,
    };
  }
  const currentLocalPositions = worldToLocal(target.mesh, adjustedWorld);
  const localPositions = unskinCurrentLocalToBindLocal(target, currentLocalPositions);
  return {
    movedVertexCount,
    positions: localPositions,
    normals: computeVertexNormals(localPositions, target.indices),
    worldPositions: adjustedWorld,
    debug: movementStats,
  };
}

async function classifyTrianglesForConservativeTrim(
  target: LoadedMesh,
  bodyReferences: LoadedBodyReferenceMesh[],
  bodyTriangleIndex: BodyTriangleSpatialIndex,
  trimWeights: Float32Array,
  stableHiddenVertices: Uint8Array,
): Promise<TriangleTrimResult> {
  if (!target.trimHiddenTriangles || target.indices.length < 3 || bodyReferences.length === 0) {
    return Promise.resolve({
      indices: null,
      removedTriangleCount: 0,
      debugStats: {
        trimDisabledOrNoData: 1,
      },
    });
  }
  const keptIndices: number[] = [];
  let removedTriangleCount = 0;
  const debugStats: Record<string, number> = {
    invalidVertexIndex: 0,
    coveredCountTooLow: 0,
    avgWeightTooLow: 0,
    minWeightTooLow: 0,
    noStableHiddenVertex: 0,
    noBodyHit: 0,
    beyondTrimDepth: 0,
    removed: 0,
  };
  const avgWeightThreshold = Math.max(0.58, target.trimWeightThreshold * 0.82);
  const minWeightThreshold = Math.max(0.42, target.trimWeightThreshold * 0.6);
  const triangleCount = Math.floor(target.indices.length / 3);
  const yieldModulo = getLoopYieldModulo(triangleCount);
  for (let i = 0; i + 2 < target.indices.length; i += 3) {
    if (yieldModulo > 0 && i > 0 && ((i / 3) % yieldModulo) === 0) {
      await yieldToMainThread();
    }
    const ia = target.indices[i];
    const ib = target.indices[i + 1];
    const ic = target.indices[i + 2];
    if (
      ia >= trimWeights.length ||
      ib >= trimWeights.length ||
      ic >= trimWeights.length
    ) {
      debugStats.invalidVertexIndex++;
      keptIndices.push(ia, ib, ic);
      continue;
    }
    const weightA = trimWeights[ia];
    const weightB = trimWeights[ib];
    const weightC = trimWeights[ic];
    const minWeight = Math.min(weightA, weightB, weightC);
    const coveredCount =
      (weightA >= target.trimWeightThreshold ? 1 : 0) +
      (weightB >= target.trimWeightThreshold ? 1 : 0) +
      (weightC >= target.trimWeightThreshold ? 1 : 0);
    const avgWeight = (weightA + weightB + weightC) / 3;
    if (coveredCount < 2) {
      debugStats.coveredCountTooLow++;
      keptIndices.push(ia, ib, ic);
      continue;
    }
    if (avgWeight < avgWeightThreshold) {
      debugStats.avgWeightTooLow++;
      keptIndices.push(ia, ib, ic);
      continue;
    }
    if (minWeight < minWeightThreshold) {
      debugStats.minWeightTooLow++;
      keptIndices.push(ia, ib, ic);
      continue;
    }
    if (!stableHiddenVertices[ia] && !stableHiddenVertices[ib] && !stableHiddenVertices[ic]) {
      debugStats.noStableHiddenVertex++;
      keptIndices.push(ia, ib, ic);
      continue;
    }
    const baseA = ia * 3;
    const baseB = ib * 3;
    const baseC = ic * 3;
    const centroid = createTriangleCentroid(target.worldPositions, baseA, baseB, baseC);
    const bodyHit = findClosestBodyTriangle(
      bodyTriangleIndex,
      bodyReferences,
      centroid.x,
      centroid.y,
      centroid.z,
      Math.max(target.trimBodyDepth, target.bodySearchRadius, 0.01),
      target.region,
    );
    if (!bodyHit) {
      debugStats.noBodyHit++;
      keptIndices.push(ia, ib, ic);
      continue;
    }
    const dx = centroid.x - bodyHit.closestPoint[0];
    const dy = centroid.y - bodyHit.closestPoint[1];
    const dz = centroid.z - bodyHit.closestPoint[2];
    const normalDistance =
      dx * bodyHit.normal[0] +
      dy * bodyHit.normal[1] +
      dz * bodyHit.normal[2];
    if (target.trimBodyDepth > 0 && normalDistance > target.trimBodyDepth) {
      debugStats.beyondTrimDepth++;
      keptIndices.push(ia, ib, ic);
      continue;
    }
    removedTriangleCount++;
    debugStats.removed++;
  }
  if (removedTriangleCount === 0 || keptIndices.length === target.indices.length) {
    return {
      indices: null,
      removedTriangleCount: 0,
      debugStats,
    };
  }
  return {
    indices: Uint32Array.from(keptIndices),
    removedTriangleCount,
    debugStats,
  };
}

async function calibrateTargetAgainstReferences(
  target: LoadedMesh,
  references: LoadedMesh[],
  bodyReferences: LoadedBodyReferenceMesh[],
  bodyTriangleIndex: BodyTriangleSpatialIndex,
) {
  const pushbackEnabled = target.pushbackEnabled;
  const trimEnabled = target.trimHiddenTriangles;
  const createDebugInfo = (
    reason: string,
    bindingSource: "cached" | "runtime" | "none",
    penetrationVertexCount: number,
    influencedVertexCount: number,
    penetrationSeedTriangleCount: number,
    penetrationRayHitCount: number,
    bodySampleCount: number,
    bindingCount: number,
    movedVertexCount: number,
    removedTriangleCount: number,
    stableHiddenVertexCount: number,
    averagePenetrationScore: number,
    averagePenetrationWeight: number,
    averageStableHiddenCoverage: number,
    detectionStats?: Record<string, number>,
    movementStats?: Record<string, number>,
    stableHiddenTrimStats?: Record<string, number>,
    triangleTrimStats?: Record<string, number>,
    sharedBodyObservationStats?: Record<string, number>,
  ) => ({
    reason,
    bindingSource,
    referenceCount: references.length,
    bodyReferenceCount: bodyReferences.length,
    penetrationVertexCount,
    influencedVertexCount,
    penetrationSeedTriangleCount,
    penetrationRayHitCount,
    bodySampleCount,
    bindingCount,
    movedVertexCount,
    removedTriangleCount,
    stableHiddenVertexCount,
    averagePenetrationScore,
    averagePenetrationWeight,
    averageStableHiddenCoverage,
    effectiveBodySearchRadius: getEffectiveBodySearchRadius(target),
    effectiveMaxMove: getEffectiveBodyMaxMove(target),
    detectionStats,
    movementStats,
    stableHiddenTrimStats,
    triangleTrimStats,
    sharedBodyObservationStats,
  });
  if (references.length === 0 || bodyReferences.length === 0) {
    return {
      movedVertexCount: 0,
      positions: null as Float32Array | null,
      normals: null as Float32Array | null,
      indices: null as Uint32Array | null,
      removedTriangleCount: 0,
      debug: createDebugInfo("missing-references", "none", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    } satisfies CalibrationResult;
  }
  const cellSize = getReferenceRayCellSize(target);
  const referenceTriangleScene = createTriangleReferenceScene(
    createReferenceTriangleMeshes(references),
    cellSize,
  );
  const bindingBuild = await buildBodyBindings(target, bodyReferences, bodyTriangleIndex);
  const bindingCount = countBindings(bindingBuild.bindings);
  const sharedBodyObservations = pushbackEnabled
    ? observeBodyDirectedSurfaceSamples(
        target,
        bodyReferences,
        bindingBuild.bindings,
        referenceTriangleScene,
        {
          fallbackAngleScale: 0.16,
        },
      )
    : {
        observations: new Array<SharedBodySampleObservation | null>(
          target.worldPositions.length / 3,
        ).fill(null),
        bodySampleCount: 0,
        debugStats: {
          pushbackDisabled: 1,
        },
      } satisfies SharedBodySampleObservationBuildResult;
  const penetrationSeedResult = pushbackEnabled
    ? buildPenetrationTriangleSeeds(
        target,
        bindingBuild.bindings,
        sharedBodyObservations,
      )
    : {
        triangleScores: new Float32Array(target.indices.length / 3),
        triangleHitCounts: new Uint16Array(target.indices.length / 3),
        rayHitCount: 0,
        bodySampleCount: 0,
        detectionStats: {
          pushbackDisabled: 1,
        },
        sharedBodyObservationStats: sharedBodyObservations.debugStats,
      } satisfies PenetrationSeedBuildResult;
  const penetrationInfluence = pushbackEnabled
    ? buildPenetrationInfluenceWeights(target, penetrationSeedResult)
    : {
        trianglePenetrationSeeds: new Uint8Array(target.indices.length / 3),
        triangleInfluenceWeights: new Float32Array(target.indices.length / 3),
        vertexInfluenceWeights: new Float32Array(target.worldPositions.length / 3),
        penetratingVertices: new Uint8Array(target.worldPositions.length / 3),
        penetrationSeedTriangleCount: 0,
      } satisfies PenetrationInfluenceWeightResult;
  const penetratingVertices = penetrationInfluence.penetratingVertices;
  const penetrationVertexCount = countNonZeroValues(penetratingVertices);
  const stableHiddenTrim = await buildStableHiddenTrimCoverage(
    target,
    bodyReferences,
    referenceTriangleScene,
    bindingBuild.bindings,
  );
  const hasPenetrationOrHidden =
    (pushbackEnabled && penetrationVertexCount > 0) ||
    (trimEnabled && stableHiddenTrim.stableHiddenVertexCount > 0);
  if (!hasPenetrationOrHidden) {
    return {
      movedVertexCount: 0,
      positions: null,
      normals: null,
      indices: null,
      removedTriangleCount: 0,
      debug: createDebugInfo(
        "no-penetration-or-hidden-region",
        "none",
        0,
        0,
        penetrationInfluence.penetrationSeedTriangleCount,
        penetrationSeedResult.rayHitCount,
        penetrationSeedResult.bodySampleCount,
        bindingCount,
        0,
        0,
        0,
        averageValues(penetrationSeedResult.triangleScores),
        0,
        stableHiddenTrim.averageStableHiddenCoverage,
        penetrationSeedResult.detectionStats,
        undefined,
        stableHiddenTrim.debugStats,
      ),
    } satisfies CalibrationResult;
  }
  const penetrationWeights = penetrationInfluence.vertexInfluenceWeights;
  const influencedVertexCount = countWeightedVertices(penetrationWeights, penetratingVertices);
  const averagePenetrationWeight = averageValues(penetrationWeights);
  const movedResult = pushbackEnabled
    ? calculateBodyDrivenPositions(
        target,
        penetrationWeights,
        bindingBuild.bindings,
        sharedBodyObservations,
      )
    : {
        movedVertexCount: 0,
        positions: null as Float32Array | null,
        normals: null as Float32Array | null,
        worldPositions: null as Float32Array | null,
        debug: {
          pushbackDisabled: 1,
        } satisfies Record<string, number>,
      };
  const updatedTarget = movedResult.worldPositions
    ? {
        ...target,
        worldPositions: movedResult.worldPositions,
      }
    : target;
  const trimResult = await classifyTrianglesForConservativeTrim(
    updatedTarget,
    bodyReferences,
    bodyTriangleIndex,
    stableHiddenTrim.trimVertexWeights,
    stableHiddenTrim.coveredVertices,
  );
  return {
    movedVertexCount: movedResult.movedVertexCount,
    positions: movedResult.positions,
    normals: movedResult.normals,
    indices: trimResult.indices,
    removedTriangleCount: trimResult.removedTriangleCount,
    debug: createDebugInfo(
      movedResult.movedVertexCount > 0 || trimResult.removedTriangleCount > 0
        ? "calibrated"
        : bindingCount === 0
          ? "no-body-bindings"
          : "no-movement",
      bindingCount > 0 ? bindingBuild.source : "none",
      penetrationVertexCount,
      influencedVertexCount,
      penetrationInfluence.penetrationSeedTriangleCount,
      penetrationSeedResult.rayHitCount,
      penetrationSeedResult.bodySampleCount,
      bindingCount,
      movedResult.movedVertexCount,
      trimResult.removedTriangleCount,
      stableHiddenTrim.stableHiddenVertexCount,
      averageValues(penetrationSeedResult.triangleScores),
      averagePenetrationWeight,
      stableHiddenTrim.averageStableHiddenCoverage,
      penetrationSeedResult.detectionStats,
      movedResult.debug,
      stableHiddenTrim.debugStats,
      trimResult.debugStats,
      penetrationSeedResult.sharedBodyObservationStats,
    ),
  } satisfies CalibrationResult;
}

function restoreHostCalibration(wardrobeHost: SceneNode) {
  const state = hostCalibrationStates.get(wardrobeHost);
  if (!state) {
    return;
  }
  for (const override of state.overrides) {
    restoreRuntimePrimitiveOverride(override);
  }
  hostCalibrationStates.delete(wardrobeHost);
}

export async function recalculateWardrobeCalibration(
  wardrobeHost: SceneNode,
) {
  const taskState = hostCalibrationTasks.get(wardrobeHost) ?? {
    running: null,
    scheduled: null,
    rerunRequested: false,
  };
  hostCalibrationTasks.set(wardrobeHost, taskState);
  if (taskState.running || taskState.scheduled) {
    taskState.rerunRequested = true;
    return taskState.running ?? taskState.scheduled!;
  }
  const scheduledRunner = (async () => {
    await scheduleNextFrame();
    taskState.scheduled = null;
    const runner = (async () => {
      let summary: WardrobeCalibrationSummary = {
        calibratedMeshCount: 0,
        skippedMeshCount: 0,
        targetVertexCount: 0,
        movedVertexCount: 0,
        trimmedMeshCount: 0,
        removedTriangleCount: 0,
      };
      let transientRetryRemaining = 1;
      let retryTransientZeroBinding = false;
      do {
        taskState.rerunRequested = false;
        const diagnostics: CalibrationPassDiagnostics = {
          transientZeroBinding: false,
        };
        summary = await recalculateWardrobeCalibrationOnce(wardrobeHost, diagnostics);
        retryTransientZeroBinding =
          diagnostics.transientZeroBinding && transientRetryRemaining > 0;
        if (retryTransientZeroBinding) {
          transientRetryRemaining--;
          await scheduleNextFrame();
        }
      } while (taskState.rerunRequested || retryTransientZeroBinding);
      return summary;
    })();
    taskState.running = runner;
    try {
      return await runner;
    } finally {
      if (taskState.running === runner) {
        taskState.running = null;
      }
    }
  })();
  taskState.scheduled = scheduledRunner;
  return scheduledRunner;
}

async function recalculateWardrobeCalibrationOnce(
  wardrobeHost: SceneNode,
  diagnostics?: CalibrationPassDiagnostics,
) {
  const summary: WardrobeCalibrationSummary = {
    calibratedMeshCount: 0,
    skippedMeshCount: 0,
    targetVertexCount: 0,
    movedVertexCount: 0,
    trimmedMeshCount: 0,
    removedTriangleCount: 0,
  };
  if (!wardrobeHost) {
    return summary;
  }
  restoreHostCalibration(wardrobeHost);
  const hostScript = getWardrobeHostRuntimeScript(wardrobeHost) ?? getWardrobeHostConfig(wardrobeHost);
  const configuredBodyRegions = Array.isArray(hostScript?.bodyRegions) ? hostScript.bodyRegions : [];
  const bodyRegionResolution = configuredBodyRegions.map((entry) => {
    const nodeId = String(entry?.nodeId ?? "").trim();
    const node = resolveSceneNodeById(wardrobeHost, nodeId);
    return {
      name: String(entry?.name ?? "").trim(),
      nodeId,
      calibrationReference: entry?.useAsCalibrationReference !== false,
      resolved: !!node,
      isMesh: !!node?.isMesh?.(),
      node: node ? describeNode(node) : null,
    };
  });
  const candidates = collectMeshCandidates(wardrobeHost);
  const bodyReferenceMeshes = collectBodyReferenceMeshes(wardrobeHost);
  calibrationDebugLog(
    "[WardrobeCalibration] candidate summary",
    {
      wardrobeHost: describeNode(wardrobeHost),
      candidateCount: candidates.length,
      configuredBodyRegionCount: configuredBodyRegions.length,
      bodyReferenceCount: bodyReferenceMeshes.length,
      bodyRegionResolution,
      bodyReferences: bodyReferenceMeshes.map((reference) => describeNode(reference.mesh)),
        candidates: candidates.map((candidate) => ({
          mesh: describeNode(candidate.mesh),
          layer: candidate.layer,
          region: candidate.region,
          trimRayExtension: candidate.trimRayExtension,
          trimHiddenTriangles: candidate.trimHiddenTriangles,
          bodySearchRadius: candidate.bodySearchRadius,
          referenceRayCellSize: candidate.referenceRayCellSize,
        })),
      },
  );
  if (candidates.length === 0 || bodyReferenceMeshes.length === 0) {
    return summary;
  }
  const poseState = captureBindPoseState(wardrobeHost);
  const overrides: RuntimePrimitiveOverride[] = [];
  try {
    applyBindPose(poseState);
    const loadedMeshes = await Promise.all(candidates.map((candidate) => loadCandidate(candidate)));
    const loadedBodyReferences = await Promise.all(
      bodyReferenceMeshes.map((reference) => loadBodyReference(reference)),
    );
    const bodyTriangleIndex = buildBodyTriangleSpatialIndex(
      loadedBodyReferences,
      Math.max(
        0.01,
        Math.min(
          0.05,
          loadedMeshes.reduce(
            (maxRadius, mesh) => Math.max(maxRadius, mesh.bodySearchRadius),
            DEFAULT_BODY_SEARCH_RADIUS,
          ),
        ),
      ),
    );
    const processedMeshes = [...loadedMeshes];
    for (const target of filterByLayer(loadedMeshes, "middle")) {
      summary.targetVertexCount += target.basePositions.length / 3;
      const references = filterReferencesForTarget(processedMeshes, target, ["outer"]);
      if (references.length === 0) {
        calibrationDebugLog("[WardrobeCalibration] target skipped", {
          target: describeNode(target.mesh),
          layer: target.layer,
          region: target.region,
          reason: "no-layer-references",
        });
        summary.skippedMeshCount++;
        continue;
      }
      const result = await calibrateTargetAgainstReferences(
        target,
        references,
        loadedBodyReferences,
        bodyTriangleIndex,
      );
      if (result.debug.bindingCount === 0 && diagnostics) {
        diagnostics.transientZeroBinding = true;
      }
      calibrationDebugLog(`[WardrobeCalibration] target result (${result.debug.bindingSource})`, {
        target: describeNode(target.mesh),
        layer: target.layer,
        region: target.region,
        references: references.map((reference) => describeNode(reference.mesh)),
        bodyReferences: loadedBodyReferences.map((reference) => describeNode(reference.mesh)),
        reason: result.debug.reason,
        bindingSource: result.debug.bindingSource,
        referenceCount: result.debug.referenceCount,
        bodyReferenceCount: result.debug.bodyReferenceCount,
        penetrationVertexCount: result.debug.penetrationVertexCount,
        influencedVertexCount: result.debug.influencedVertexCount,
        penetrationSeedTriangleCount: result.debug.penetrationSeedTriangleCount,
        penetrationRayHitCount: result.debug.penetrationRayHitCount,
        bodySampleCount: result.debug.bodySampleCount,
        bindingCount: result.debug.bindingCount,
        movedVertexCount: result.debug.movedVertexCount,
        removedTriangleCount: result.debug.removedTriangleCount,
        stableHiddenVertexCount: result.debug.stableHiddenVertexCount,
        averagePenetrationScore: result.debug.averagePenetrationScore,
        averagePenetrationWeight: result.debug.averagePenetrationWeight,
        averageStableHiddenCoverage: result.debug.averageStableHiddenCoverage,
        effectiveBodySearchRadius: result.debug.effectiveBodySearchRadius,
        effectiveMaxMove: result.debug.effectiveMaxMove,
        detectionStats: result.debug.detectionStats,
        movementStats: result.debug.movementStats,
        stableHiddenTrimStats: result.debug.stableHiddenTrimStats,
        triangleTrimStats: result.debug.triangleTrimStats,
        sharedBodyObservationStats: result.debug.sharedBodyObservationStats,
      });
      calibrationDebugLog(
        "[WardrobeCalibration] target debug json",
        JSON.stringify({
          target: describeNode(target.mesh),
          layer: target.layer,
          region: target.region,
          reason: result.debug.reason,
          bindingSource: result.debug.bindingSource,
          referenceCount: result.debug.referenceCount,
          bodyReferenceCount: result.debug.bodyReferenceCount,
          penetrationVertexCount: result.debug.penetrationVertexCount,
          influencedVertexCount: result.debug.influencedVertexCount,
          penetrationSeedTriangleCount: result.debug.penetrationSeedTriangleCount,
          penetrationRayHitCount: result.debug.penetrationRayHitCount,
          bodySampleCount: result.debug.bodySampleCount,
          bindingCount: result.debug.bindingCount,
          movedVertexCount: result.debug.movedVertexCount,
          removedTriangleCount: result.debug.removedTriangleCount,
          stableHiddenVertexCount: result.debug.stableHiddenVertexCount,
          averagePenetrationScore: result.debug.averagePenetrationScore,
          averagePenetrationWeight: result.debug.averagePenetrationWeight,
          averageStableHiddenCoverage: result.debug.averageStableHiddenCoverage,
          effectiveBodySearchRadius: result.debug.effectiveBodySearchRadius,
          effectiveMaxMove: result.debug.effectiveMaxMove,
          detectionStats: result.debug.detectionStats,
          movementStats: result.debug.movementStats,
          stableHiddenTrimStats: result.debug.stableHiddenTrimStats,
          triangleTrimStats: result.debug.triangleTrimStats,
          sharedBodyObservationStats: result.debug.sharedBodyObservationStats,
        }),
      );
      const activeIndices = result.indices ?? null;
      if (!result.positions || !result.normals) {
        if (activeIndices) {
          overrides.push(
            createRuntimePrimitiveOverride(target.mesh, null, null, activeIndices),
          );
          summary.calibratedMeshCount++;
          summary.trimmedMeshCount++;
          summary.removedTriangleCount += result.removedTriangleCount;
          continue;
        }
        summary.skippedMeshCount++;
        continue;
      }
      overrides.push(
        createRuntimePrimitiveOverride(target.mesh, result.positions, result.normals, activeIndices),
      );
      target.worldPositions = transformPositionsToWorld(target.mesh, result.positions);
      target.indices = activeIndices ?? target.indices;
      summary.calibratedMeshCount++;
      summary.movedVertexCount += result.movedVertexCount;
      if (activeIndices) {
        summary.trimmedMeshCount++;
        summary.removedTriangleCount += result.removedTriangleCount;
      }
    }
    for (const target of filterByLayer(loadedMeshes, "inner")) {
      summary.targetVertexCount += target.basePositions.length / 3;
      const references = filterReferencesForTarget(processedMeshes, target, ["outer", "middle"]);
      if (references.length === 0) {
        calibrationDebugLog("[WardrobeCalibration] target skipped", {
          target: describeNode(target.mesh),
          layer: target.layer,
          region: target.region,
          reason: "no-layer-references",
        });
        summary.skippedMeshCount++;
        continue;
      }
      const result = await calibrateTargetAgainstReferences(
        target,
        references,
        loadedBodyReferences,
        bodyTriangleIndex,
      );
      if (result.debug.bindingCount === 0 && diagnostics) {
        diagnostics.transientZeroBinding = true;
      }
      calibrationDebugLog(`[WardrobeCalibration] target result (${result.debug.bindingSource})`, {
        target: describeNode(target.mesh),
        layer: target.layer,
        region: target.region,
        references: references.map((reference) => describeNode(reference.mesh)),
        bodyReferences: loadedBodyReferences.map((reference) => describeNode(reference.mesh)),
        reason: result.debug.reason,
        bindingSource: result.debug.bindingSource,
        referenceCount: result.debug.referenceCount,
        bodyReferenceCount: result.debug.bodyReferenceCount,
        penetrationVertexCount: result.debug.penetrationVertexCount,
        influencedVertexCount: result.debug.influencedVertexCount,
        penetrationSeedTriangleCount: result.debug.penetrationSeedTriangleCount,
        penetrationRayHitCount: result.debug.penetrationRayHitCount,
        bodySampleCount: result.debug.bodySampleCount,
        bindingCount: result.debug.bindingCount,
        movedVertexCount: result.debug.movedVertexCount,
        removedTriangleCount: result.debug.removedTriangleCount,
        stableHiddenVertexCount: result.debug.stableHiddenVertexCount,
        averagePenetrationScore: result.debug.averagePenetrationScore,
        averagePenetrationWeight: result.debug.averagePenetrationWeight,
        averageStableHiddenCoverage: result.debug.averageStableHiddenCoverage,
        effectiveBodySearchRadius: result.debug.effectiveBodySearchRadius,
        effectiveMaxMove: result.debug.effectiveMaxMove,
        detectionStats: result.debug.detectionStats,
        movementStats: result.debug.movementStats,
        stableHiddenTrimStats: result.debug.stableHiddenTrimStats,
        triangleTrimStats: result.debug.triangleTrimStats,
        sharedBodyObservationStats: result.debug.sharedBodyObservationStats,
      });
      calibrationDebugLog(
        "[WardrobeCalibration] target debug json",
        JSON.stringify({
          target: describeNode(target.mesh),
          layer: target.layer,
          region: target.region,
          reason: result.debug.reason,
          bindingSource: result.debug.bindingSource,
          referenceCount: result.debug.referenceCount,
          bodyReferenceCount: result.debug.bodyReferenceCount,
          penetrationVertexCount: result.debug.penetrationVertexCount,
          influencedVertexCount: result.debug.influencedVertexCount,
          penetrationSeedTriangleCount: result.debug.penetrationSeedTriangleCount,
          penetrationRayHitCount: result.debug.penetrationRayHitCount,
          bodySampleCount: result.debug.bodySampleCount,
          bindingCount: result.debug.bindingCount,
          movedVertexCount: result.debug.movedVertexCount,
          removedTriangleCount: result.debug.removedTriangleCount,
          stableHiddenVertexCount: result.debug.stableHiddenVertexCount,
          averagePenetrationScore: result.debug.averagePenetrationScore,
          averagePenetrationWeight: result.debug.averagePenetrationWeight,
          averageStableHiddenCoverage: result.debug.averageStableHiddenCoverage,
          effectiveBodySearchRadius: result.debug.effectiveBodySearchRadius,
          effectiveMaxMove: result.debug.effectiveMaxMove,
          detectionStats: result.debug.detectionStats,
          movementStats: result.debug.movementStats,
          stableHiddenTrimStats: result.debug.stableHiddenTrimStats,
          triangleTrimStats: result.debug.triangleTrimStats,
          sharedBodyObservationStats: result.debug.sharedBodyObservationStats,
        }),
      );
      const activeIndices = result.indices ?? null;
      if (!result.positions || !result.normals) {
        if (activeIndices) {
          overrides.push(
            createRuntimePrimitiveOverride(target.mesh, null, null, activeIndices),
          );
          summary.calibratedMeshCount++;
          summary.trimmedMeshCount++;
          summary.removedTriangleCount += result.removedTriangleCount;
          continue;
        }
        summary.skippedMeshCount++;
        continue;
      }
      overrides.push(
        createRuntimePrimitiveOverride(target.mesh, result.positions, result.normals, activeIndices),
      );
      target.worldPositions = transformPositionsToWorld(target.mesh, result.positions);
      target.indices = activeIndices ?? target.indices;
      summary.calibratedMeshCount++;
      summary.movedVertexCount += result.movedVertexCount;
      if (activeIndices) {
        summary.trimmedMeshCount++;
        summary.removedTriangleCount += result.removedTriangleCount;
      }
    }
    if (overrides.length > 0) {
      hostCalibrationStates.set(wardrobeHost, {
        overrides,
      });
    }
    return summary;
  } finally {
    restoreBindPoseState(poseState);
  }
}

export function clearWardrobeCalibration(wardrobeHost: SceneNode) {
  restoreHostCalibration(wardrobeHost);
}

export async function bakeWardrobeBodyBindings(
  wardrobeHost: SceneNode,
  options?: {
    overwriteExisting?: boolean;
  },
) {
  const hostScript = getWardrobeHostRuntimeScript(wardrobeHost) ?? getWardrobeHostConfig(wardrobeHost);
  const bodyReferenceMeshes = collectBodyReferenceMeshes(wardrobeHost);
  if (!hostScript || bodyReferenceMeshes.length === 0) {
    return {
      bakedMeshCount: 0,
      skippedMeshCount: 0,
      updatedPartCount: 0,
      reason: "missing-body-references",
    };
  }
  const candidates = collectMeshCandidates(wardrobeHost);
  if (candidates.length === 0) {
    return {
      bakedMeshCount: 0,
      skippedMeshCount: 0,
      updatedPartCount: 0,
      reason: "no-candidates",
    };
  }
  const poseState = captureBindPoseState(wardrobeHost);
  try {
    applyBindPose(poseState);
    const loadedMeshes = await Promise.all(candidates.map((candidate) => loadCandidate(candidate)));
    const loadedBodyReferences = await Promise.all(
      bodyReferenceMeshes.map((reference) => loadBodyReference(reference)),
    );
    const bodyTriangleIndex = buildBodyTriangleSpatialIndex(
      loadedBodyReferences,
      Math.max(
        0.01,
        Math.min(
          0.05,
          loadedMeshes.reduce(
            (maxRadius, mesh) => Math.max(maxRadius, mesh.bodySearchRadius),
            DEFAULT_BODY_SEARCH_RADIUS,
          ),
        ),
      ),
    );
    const bodyReferenceIds = bodyReferenceMeshes.map((reference) => String(reference.mesh.persistentId ?? "").trim());
    const updatedPartConfigs = new Set<OutfitPartScriptLike>();
    let bakedMeshCount = 0;
    let skippedMeshCount = 0;
    for (const target of loadedMeshes) {
      const meshId = String(target.mesh.persistentId ?? "").trim();
      const config = getMutableOutfitPartConfig(target.partHostNode);
      if (!meshId || !config) {
        skippedMeshCount++;
        continue;
      }
      const existingMap = parseStringMap(config.calibrationBodyBindingDataByMesh);
      if (!options?.overwriteExisting && existingMap[meshId]) {
        skippedMeshCount++;
        continue;
      }
      const bindingBuild = await buildBodyBindings(
        {
          ...target,
          cachedBodyBinding: null,
        },
        loadedBodyReferences,
        bodyTriangleIndex,
      );
      const serialized: SerializedBodyBindingMeshEntry = {
        version: BODY_BINDING_CACHE_VERSION,
        meshId,
        bodyReferenceIds,
        vertexCount: target.worldPositions.length / 3,
        bindings: bindingBuild.bindings.map((binding) =>
          binding
            ? {
                meshIndex: binding.meshIndex,
                triangleIndices: [...binding.triangleIndices] as [number, number, number],
                barycentrics: [...binding.barycentrics] as [number, number, number],
                localOffset: [...binding.localOffset] as [number, number, number],
                normal: [...binding.normal] as [number, number, number],
              }
            : null,
        ),
      };
      const nextMap = {
        ...existingMap,
        [meshId]: JSON.stringify(serialized),
      };
      config.calibrationBodyBindingDataByMesh = serializeStringMap(nextMap);
      config.calibrationBodyBindingSignatureByMesh = JSON.stringify({
        bodyReferenceIds,
        meshCount: Object.keys(nextMap).length,
      });
      updatedPartConfigs.add(config);
      bakedMeshCount++;
    }
    return {
      bakedMeshCount,
      skippedMeshCount,
      updatedPartCount: updatedPartConfigs.size,
      reason: "ok",
    };
  } finally {
    restoreBindPoseState(poseState);
  }
}

export function clearWardrobeBodyBindingCache(wardrobeHost: SceneNode) {
  const partHosts = collectOutfitPartHosts(wardrobeHost);
  let clearedPartCount = 0;
  for (const partHost of partHosts) {
    const config = getMutableOutfitPartConfig(partHost.node);
    if (!config) {
      continue;
    }
    const hadData =
      String(config.calibrationBodyBindingDataByMesh ?? "").trim().length > 0 ||
      String(config.calibrationBodyBindingSignatureByMesh ?? "").trim().length > 0;
    config.calibrationBodyBindingDataByMesh = "";
    config.calibrationBodyBindingSignatureByMesh = "";
    if (hadData) {
      clearedPartCount++;
    }
  }
  return {
    clearedPartCount,
  };
}

(globalThis as Record<string, unknown>)[GLOBAL_CALIBRATION_API_KEY] = {
  recalculateWardrobeCalibration,
  clearWardrobeCalibration,
};
