import { InterpolatorScalar, Vector3 } from "@zephyr3d/base";
import {
  JointDynamicsModifier,
  JointDynamicsSystem,
  RuntimeScript,
  SceneNode,
  scriptProp,
} from "@zephyr3d/scene";

type JointDynamicsColliderType = "sphere" | "capsule" | "plane" | "box";
const JOINT_DYNAMICS_EDITOR_TYPE = "jointdynamics";
const DEFAULT_JOINT_DYNAMICS_GROUP = "Default";

type JointDynamicsGroupData = {
  name?: string;
  enabled?: boolean;
  modifierWeight?: number;
  gravity?: [number, number, number];
  windForce?: [number, number, number];
  relaxation?: number;
  subSteps?: number;
  rootSlideLimit?: number;
  rootRotateLimit?: number;
  constraintShrinkLimit?: number;
  stabilizationFrameRate?: number;
  preserveTwist?: boolean;
  enableBroadPhase?: boolean;
  enableSurfaceCollision?: boolean;
  isFakeWave?: boolean;
  fakeWaveSpeed?: number;
  fakeWavePower?: number;
  angleLimit?: number;
  angleLimitFromRoot?: boolean;
  resistanceRoot?: number;
  resistanceTip?: number;
  hardnessRoot?: number;
  hardnessTip?: number;
  frictionRoot?: number;
  frictionTip?: number;
  pointRadiusRoot?: number;
  pointRadiusTip?: number;
  gravityScaleRoot?: number;
  gravityScaleTip?: number;
  windForceScaleRoot?: number;
  windForceScaleTip?: number;
  massScaleRoot?: number;
  massScaleTip?: number;
  sliderJointLengthRoot?: number;
  sliderJointLengthTip?: number;
  allShrinkScaleRoot?: number;
  allShrinkScaleTip?: number;
  allStretchScaleRoot?: number;
  allStretchScaleTip?: number;
  structuralShrinkVerticalRoot?: number;
  structuralShrinkVerticalTip?: number;
  structuralStretchVerticalRoot?: number;
  structuralStretchVerticalTip?: number;
  structuralShrinkHorizontalRoot?: number;
  structuralShrinkHorizontalTip?: number;
  structuralStretchHorizontalRoot?: number;
  structuralStretchHorizontalTip?: number;
  shearShrinkRoot?: number;
  shearShrinkTip?: number;
  shearStretchRoot?: number;
  shearStretchTip?: number;
  bendingShrinkVerticalRoot?: number;
  bendingShrinkVerticalTip?: number;
  bendingStretchVerticalRoot?: number;
  bendingStretchVerticalTip?: number;
  bendingShrinkHorizontalRoot?: number;
  bendingShrinkHorizontalTip?: number;
  bendingStretchHorizontalRoot?: number;
  bendingStretchHorizontalTip?: number;
  fakeWaveFreqRoot?: number;
  fakeWaveFreqTip?: number;
  structuralVertical?: boolean;
  structuralHorizontal?: boolean;
  shear?: boolean;
  bendingVertical?: boolean;
  bendingHorizontal?: boolean;
  isLoop?: boolean;
  collideStructuralVertical?: boolean;
  collideStructuralHorizontal?: boolean;
  collideShear?: boolean;
  chains?: JointDynamicsChainData[];
  anchorChains?: JointDynamicsAnchorChainData[];
};

type JointDynamicsChainData = {
  group?: string;
  startBone?: string;
  endBone?: string;
};

type JointDynamicsAnchorChainData = {
  group?: string;
  startBone?: string;
  endBone?: string;
  startAnchorNode?: string;
  endAnchorNode?: string;
  maintainOffset?: boolean;
};

type JointDynamicsColliderData = {
  group?: string;
  type?: JointDynamicsColliderType;
  enabled?: boolean;
  bone?: string;
  offsetX?: number;
  offsetY?: number;
  offsetZ?: number;
  endOffsetX?: number;
  endOffsetY?: number;
  endOffsetZ?: number;
  radius?: number;
  sizeX?: number;
  sizeY?: number;
  sizeZ?: number;
  friction?: number;
  normalX?: number;
  normalY?: number;
  normalZ?: number;
};

type JointDynamicsResolvedGroup = JointDynamicsGroupData & {
  name: string;
  chains: JointDynamicsChainData[];
  anchorChains: JointDynamicsAnchorChainData[];
};

type SceneColliderMetaEntry = {
  config: Record<string, unknown>;
  legacy: boolean;
};

type JointDynamicsColliderRuntimeRecord = {
  kind: "collider";
  colliderType: "sphere" | "capsule" | "box";
  radius: number;
  height?: number;
  boxHalfExtents?: Vector3;
  transform: SceneNode;
  friction: number;
  enabled: boolean;
};

type JointDynamicsPlaneRuntimeRecord = {
  kind: "plane";
  up: Vector3;
  position: Vector3;
  enabled: boolean;
};

type JointDynamicsResolvedChain = {
  start: SceneNode;
  end: SceneNode;
  startAnchor?: SceneNode;
  endAnchor?: SceneNode;
  startAnchorOffset?: Vector3;
  endAnchorOffset?: Vector3;
};

type JointDynamicsModifierEntry = {
  name: string;
  modifier: JointDynamicsModifier;
};

type JointDynamicsGroupPlan = {
  name: string;
  weight: number;
  resolvedChains: JointDynamicsResolvedChain[];
  gravity?: [number, number, number];
  windForce?: [number, number, number];
  relaxation?: number;
  subSteps?: number;
  rootSlideLimit?: number;
  rootRotateLimit?: number;
  constraintShrinkLimit?: number;
  stabilizationFrameRate?: number;
  preserveTwist?: boolean;
  enableBroadPhase?: boolean;
  enableSurfaceCollision?: boolean;
  isFakeWave?: boolean;
  fakeWaveSpeed?: number;
  fakeWavePower?: number;
  angleLimit?: number;
  angleLimitFromRoot?: boolean;
  resistanceRoot?: number;
  resistanceTip?: number;
  hardnessRoot?: number;
  hardnessTip?: number;
  frictionRoot?: number;
  frictionTip?: number;
  pointRadiusRoot?: number;
  pointRadiusTip?: number;
  gravityScaleRoot?: number;
  gravityScaleTip?: number;
  windForceScaleRoot?: number;
  windForceScaleTip?: number;
  massScaleRoot?: number;
  massScaleTip?: number;
  sliderJointLengthRoot?: number;
  sliderJointLengthTip?: number;
  allShrinkScaleRoot?: number;
  allShrinkScaleTip?: number;
  allStretchScaleRoot?: number;
  allStretchScaleTip?: number;
  structuralShrinkVerticalRoot?: number;
  structuralShrinkVerticalTip?: number;
  structuralStretchVerticalRoot?: number;
  structuralStretchVerticalTip?: number;
  structuralShrinkHorizontalRoot?: number;
  structuralShrinkHorizontalTip?: number;
  structuralStretchHorizontalRoot?: number;
  structuralStretchHorizontalTip?: number;
  shearShrinkRoot?: number;
  shearShrinkTip?: number;
  shearStretchRoot?: number;
  shearStretchTip?: number;
  bendingShrinkVerticalRoot?: number;
  bendingShrinkVerticalTip?: number;
  bendingStretchVerticalRoot?: number;
  bendingStretchVerticalTip?: number;
  bendingShrinkHorizontalRoot?: number;
  bendingShrinkHorizontalTip?: number;
  bendingStretchHorizontalRoot?: number;
  bendingStretchHorizontalTip?: number;
  fakeWaveFreqRoot?: number;
  fakeWaveFreqTip?: number;
  structuralVertical?: boolean;
  structuralHorizontal?: boolean;
  shear?: boolean;
  bendingVertical?: boolean;
  bendingHorizontal?: boolean;
  isLoop?: boolean;
  collideStructuralVertical?: boolean;
  collideStructuralHorizontal?: boolean;
  collideShear?: boolean;
};

type JointDynamicsConfigData = {
  __editorPluginType?: string;
  groups?: JointDynamicsGroupData[];
  chains?: JointDynamicsChainData[];
  anchorChains?: JointDynamicsAnchorChainData[];
  colliders?: JointDynamicsColliderData[];
};

function sanitizeJointDynamicsGroupName(value: unknown) {
  const name = String(value ?? "").trim();
  return name || DEFAULT_JOINT_DYNAMICS_GROUP;
}

function createDefaultJointDynamicsGroup(
  name = DEFAULT_JOINT_DYNAMICS_GROUP,
): JointDynamicsGroupData {
  return {
    name: sanitizeJointDynamicsGroupName(name),
    enabled: true,
    modifierWeight: 1,
    gravity: [0, -9.8, 0],
    windForce: [0, 0, 0],
    relaxation: 3,
    subSteps: 3,
    rootSlideLimit: -1,
    rootRotateLimit: -1,
    constraintShrinkLimit: 1,
    stabilizationFrameRate: 60,
    preserveTwist: true,
    enableBroadPhase: false,
    enableSurfaceCollision: false,
    isFakeWave: false,
    fakeWaveSpeed: 0,
    fakeWavePower: 0,
    angleLimit: -1,
    angleLimitFromRoot: false,
    resistanceRoot: 0.92,
    resistanceTip: 0.92,
    hardnessRoot: 0.04,
    hardnessTip: 0.04,
    frictionRoot: 0.5,
    frictionTip: 0.5,
    pointRadiusRoot: 0.03,
    pointRadiusTip: 0.03,
    gravityScaleRoot: 1,
    gravityScaleTip: 1,
    windForceScaleRoot: 1,
    windForceScaleTip: 1,
    massScaleRoot: 1,
    massScaleTip: 1,
    sliderJointLengthRoot: 0,
    sliderJointLengthTip: 0,
    allShrinkScaleRoot: 1,
    allShrinkScaleTip: 1,
    allStretchScaleRoot: 1,
    allStretchScaleTip: 1,
    structuralShrinkVerticalRoot: 1,
    structuralShrinkVerticalTip: 1,
    structuralStretchVerticalRoot: 1,
    structuralStretchVerticalTip: 1,
    structuralShrinkHorizontalRoot: 0.5,
    structuralShrinkHorizontalTip: 0.5,
    structuralStretchHorizontalRoot: 0.5,
    structuralStretchHorizontalTip: 0.5,
    shearShrinkRoot: 0.5,
    shearShrinkTip: 0.5,
    shearStretchRoot: 0.5,
    shearStretchTip: 0.5,
    bendingShrinkVerticalRoot: 0.5,
    bendingShrinkVerticalTip: 0.5,
    bendingStretchVerticalRoot: 0.5,
    bendingStretchVerticalTip: 0.5,
    bendingShrinkHorizontalRoot: 0.5,
    bendingShrinkHorizontalTip: 0.5,
    bendingStretchHorizontalRoot: 0.5,
    bendingStretchHorizontalTip: 0.5,
    fakeWaveFreqRoot: 0,
    fakeWaveFreqTip: 0,
    structuralVertical: true,
    structuralHorizontal: false,
    shear: false,
    bendingVertical: true,
    bendingHorizontal: false,
    isLoop: false,
    collideStructuralVertical: false,
    collideStructuralHorizontal: false,
    collideShear: false,
    chains: [],
    anchorChains: [],
  };
}

function resolveJointDynamicsGroups(
  config: JointDynamicsConfigData | null | undefined,
): JointDynamicsResolvedGroup[] {
  const groupList = Array.isArray(config?.groups) ? config.groups : [];
  const groupMap = new Map<string, JointDynamicsResolvedGroup>();

  const ensureGroup = (name: unknown) => {
    const groupName = sanitizeJointDynamicsGroupName(name);
    let group = groupMap.get(groupName);
    if (!group) {
      group = {
        ...createDefaultJointDynamicsGroup(groupName),
        name: groupName,
        chains: [],
        anchorChains: [],
      };
      groupMap.set(groupName, group);
    }
    return group;
  };

  for (const entry of groupList) {
    const group = ensureGroup(entry?.name);
    Object.assign(group, createDefaultJointDynamicsGroup(group.name), entry, {
      name: group.name,
      chains: group.chains,
      anchorChains: group.anchorChains,
    });
    group.chains = [];
    group.anchorChains = [];
    for (const chain of Array.isArray(entry?.chains) ? entry.chains : []) {
      group.chains.push({
        group: group.name,
        startBone: String(chain?.startBone ?? ""),
        endBone: String(chain?.endBone ?? ""),
      });
    }
    for (const chain of Array.isArray(entry?.anchorChains)
      ? entry.anchorChains
      : []) {
      group.anchorChains.push({
        group: group.name,
        startBone: String(chain?.startBone ?? ""),
        endBone: String(chain?.endBone ?? ""),
        startAnchorNode: String(chain?.startAnchorNode ?? ""),
        endAnchorNode: String(chain?.endAnchorNode ?? ""),
        maintainOffset: chain?.maintainOffset === true,
      });
    }
  }

  for (const chain of Array.isArray(config?.chains) ? config.chains : []) {
    ensureGroup(chain?.group).chains.push({
      group: sanitizeJointDynamicsGroupName(chain?.group),
      startBone: String(chain?.startBone ?? ""),
      endBone: String(chain?.endBone ?? ""),
    });
  }

  for (const chain of Array.isArray(config?.anchorChains)
    ? config.anchorChains
    : []) {
    ensureGroup(chain?.group).anchorChains.push({
      group: sanitizeJointDynamicsGroupName(chain?.group),
      startBone: String(chain?.startBone ?? ""),
      endBone: String(chain?.endBone ?? ""),
      startAnchorNode: String(chain?.startAnchorNode ?? ""),
      endAnchorNode: String(chain?.endAnchorNode ?? ""),
      maintainOffset: chain?.maintainOffset === true,
    });
  }

  if (groupMap.size === 0) {
    ensureGroup(DEFAULT_JOINT_DYNAMICS_GROUP);
  }

  return [...groupMap.values()];
}

function parseCapsuleDistance(value: unknown, fallback: number, scale = 1) {
  const minValue = 0.0001 * scale;
  let distance = Math.abs(Number(fallback) || 0);
  if (typeof value === "number" && Number.isFinite(value)) {
    distance = Math.abs(value);
  } else if (Array.isArray(value) && value.length >= 3) {
    const x = Number(value[0]) || 0;
    const y = Number(value[1]) || 0;
    const z = Number(value[2]) || 0;
    const legacyDistance =
      Math.abs(x) > 1e-6 ? Math.abs(x) : Math.hypot(x, y, z);
    distance = legacyDistance || distance;
  }
  return Math.max(minValue, distance * scale);
}

function parsePlaneNormalY(value: unknown, fallback = 1) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 0 ? -1 : 1;
  }
  if (Array.isArray(value) && value.length >= 3) {
    return (Number(value[1]) || 0) < 0 ? -1 : 1;
  }
  return fallback < 0 ? -1 : 1;
}

function resolveHostScope(host: SceneNode) {
  return (
    host?.scene?.rootNode ||
    (typeof (host as any)?.getPrefabNode === "function" &&
      (host as any).getPrefabNode()) ||
    host
  );
}

function resolveActiveSkeletonBinding(root: any) {
  const bindings = (root?.animationSet?.skeletons ?? [])
    .map((ref: any) => ref?.get?.())
    .filter((binding: any) => !!binding);
  if (bindings.length === 0) {
    return null;
  }
  const activeBindingIds = new Set<string>();
  const collectMeshBinding = (node: any) => {
    if (node?.isMesh?.()) {
      const bindingId = String(node.skinBindingName ?? "").trim();
      if (bindingId) {
        activeBindingIds.add(bindingId);
      }
    }
  };
  collectMeshBinding(root);
  root?.iterate?.((node: any) => {
    collectMeshBinding(node);
    return false;
  });
  return (
    bindings.find((binding: any) => activeBindingIds.has(String(binding.persistentId ?? ""))) ?? bindings[0]
  );
}

function resolveRigNode(root: SceneNode, rig: any, name: unknown) {
  const jointName = String(name ?? "").trim();
  if (!jointName) {
    return null;
  }
  const joints = Array.isArray(rig?.joints) ? rig.joints : [];
  const matches = joints.filter((joint: SceneNode) => String(joint.name ?? "").trim() === jointName);
  return matches.length === 1 ? matches[0] : root.findNodeByName(jointName);
}

function getSceneColliderMeta(node: SceneNode): SceneColliderMetaEntry | null {
  const meta = (node as any)?.metaData;
  const collider = meta?.sceneCollider;
  if (collider && typeof collider === "object") {
    return { config: collider, legacy: false };
  }
  const legacyCollider = meta?.springCollider;
  if (legacyCollider && typeof legacyCollider === "object") {
    return { config: legacyCollider, legacy: true };
  }
  return null;
}

function buildVec3FromArray(value: unknown, fallback: [number, number, number]) {
  const source = Array.isArray(value) ? value : fallback;
  return new Vector3(
    Number(source[0] ?? fallback[0]) || 0,
    Number(source[1] ?? fallback[1]) || 0,
    Number(source[2] ?? fallback[2]) || 0,
  );
}

function makeConstantCurve(value: unknown, fallback: number) {
  return InterpolatorScalar.constant(
    Number.isFinite(Number(value)) ? Number(value) : fallback,
  );
}

function pickNumber(value: unknown, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function pickBool(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function makeCurveFromPair(
  rootValue: unknown,
  tipValue: unknown,
  fallbackRoot: number,
  fallbackTip = fallbackRoot,
) {
  const root = pickNumber(rootValue, fallbackRoot);
  const tip = pickNumber(tipValue, fallbackTip);
  return root === tip
    ? InterpolatorScalar.constant(root)
    : InterpolatorScalar.linear(root, tip);
}

function buildConfigColliders(
  root: SceneNode,
  rig: any,
  configColliders: JointDynamicsColliderData[],
): Array<JointDynamicsColliderRuntimeRecord | JointDynamicsPlaneRuntimeRecord> {
  const colliders: Array<
    JointDynamicsColliderRuntimeRecord | JointDynamicsPlaneRuntimeRecord
  > = [];
  for (const colliderConfig of configColliders ?? []) {
    const type = String(colliderConfig?.type ?? "sphere");
    const attachNode = resolveRigNode(root, rig, colliderConfig?.bone) ?? root;
    const enabled = colliderConfig?.enabled !== false;
    const friction = Math.max(0, Number(colliderConfig?.friction) || 0);
    if (type === "sphere") {
      colliders.push({
        kind: "collider",
        colliderType: "sphere",
        radius: Math.max(0, Number(colliderConfig?.radius) || 0.15),
        transform: attachNode,
        friction,
        enabled,
      });
    } else if (type === "capsule") {
      const start = new Vector3(
        Number(colliderConfig?.offsetX) || 0,
        Number(colliderConfig?.offsetY) || 0,
        Number(colliderConfig?.offsetZ) || 0,
      );
      const end = new Vector3(
        Number(colliderConfig?.endOffsetX) || 0,
        Number(colliderConfig?.endOffsetY) || 0.2,
        Number(colliderConfig?.endOffsetZ) || 0,
      );
      colliders.push({
        kind: "collider",
        colliderType: "capsule",
        radius: Math.max(0, Number(colliderConfig?.radius) || 0.1),
        height: Math.max(0.0001, Vector3.distance(start, end)),
        transform: attachNode,
        friction,
        enabled,
      });
    } else if (type === "plane") {
      colliders.push({
        kind: "plane",
        up: new Vector3(
          Number(colliderConfig?.normalX) || 0,
          Number(colliderConfig?.normalY) || 1,
          Number(colliderConfig?.normalZ) || 0,
        ).inplaceNormalize(),
        position: attachNode.getWorldPosition().addBy(
          new Vector3(
            Number(colliderConfig?.offsetX) || 0,
            Number(colliderConfig?.offsetY) || 0,
            Number(colliderConfig?.offsetZ) || 0,
          ),
        ),
        enabled,
      });
    } else if (type === "box") {
      colliders.push({
        kind: "collider",
        colliderType: "box",
        radius: Math.max(0.0001, Number(colliderConfig?.sizeX) || 0.3) * 0.5,
        boxHalfExtents: new Vector3(
          Math.max(0.0001, Number(colliderConfig?.sizeX) || 0.3) * 0.5,
          Math.max(0.0001, Number(colliderConfig?.sizeY) || 0.3) * 0.5,
          Math.max(0.0001, Number(colliderConfig?.sizeZ) || 0.3) * 0.5,
        ),
        transform: attachNode,
        friction,
        enabled,
      });
    }
  }
  return colliders;
}

function collectSceneNodeColliders(host: SceneNode) {
  const colliders: Array<
    JointDynamicsColliderRuntimeRecord | JointDynamicsPlaneRuntimeRecord
  > = [];
  resolveHostScope(host)?.iterate?.((node: SceneNode) => {
    const entry = getSceneColliderMeta(node);
    const colliderConfig = entry?.config;
    const type = String(colliderConfig?.type ?? "");
    if (type !== "sphere" && type !== "capsule" && type !== "plane" && type !== "box") {
      return false;
    }
    const unitScale = entry?.legacy ? 0.1 : 1;
    const enabled = colliderConfig?.enabled !== false;
    const friction = Math.max(0, Number(colliderConfig?.friction) || 0);
    if (type === "sphere") {
      colliders.push({
        kind: "collider",
        colliderType: "sphere",
        radius: Math.max(
          0,
          (Number(colliderConfig?.radius) || 0.15) * unitScale,
        ),
        transform: node,
        friction,
        enabled,
      });
    } else if (type === "capsule") {
      const start = new Vector3(
        parseCapsuleDistance(colliderConfig?.offset, 0.1, unitScale),
        0,
        0,
      );
      const end = new Vector3(
        -parseCapsuleDistance(colliderConfig?.endOffset, 0.1, unitScale),
        0,
        0,
      );
      colliders.push({
        kind: "collider",
        colliderType: "capsule",
        radius: Math.max(
          0,
          (Number(colliderConfig?.radius) || 0.1) * unitScale,
        ),
        height: Math.max(0.0001, Vector3.distance(start, end)),
        transform: node,
        friction,
        enabled,
      });
    } else if (type === "box") {
      colliders.push({
        kind: "collider",
        colliderType: "box",
        radius: Math.max(0.0001, (Number(colliderConfig?.sizeX) || 0.3) * 0.5 * unitScale),
        boxHalfExtents: new Vector3(
          Math.max(0.0001, (Number(colliderConfig?.sizeX) || 0.3) * 0.5 * unitScale),
          Math.max(0.0001, (Number(colliderConfig?.sizeY) || 0.3) * 0.5 * unitScale),
          Math.max(0.0001, (Number(colliderConfig?.sizeZ) || 0.3) * 0.5 * unitScale),
        ),
        transform: node,
        friction,
        enabled,
      });
    } else {
      colliders.push({
        kind: "plane",
        up: new Vector3(0, parsePlaneNormalY(colliderConfig?.normal), 0),
        position: node.getWorldPosition(),
        enabled,
      });
    }
    return false;
  });
  return colliders;
}

function buildSignature(config: JointDynamicsConfigData | null) {
  return JSON.stringify(
    resolveJointDynamicsGroups(config ?? {}).map((group) => ({
      name: group.name,
      enabled: group.enabled !== false,
      modifierWeight: pickNumber(group.modifierWeight, 1),
      gravity: group.gravity ?? [0, -9.8, 0],
      windForce: group.windForce ?? [0, 0, 0],
      relaxation: pickNumber(group.relaxation, 3),
      subSteps: pickNumber(group.subSteps, 3),
      rootSlideLimit: pickNumber(group.rootSlideLimit, -1),
      rootRotateLimit: pickNumber(group.rootRotateLimit, -1),
      constraintShrinkLimit: pickNumber(group.constraintShrinkLimit, 1),
      stabilizationFrameRate: pickNumber(group.stabilizationFrameRate, 60),
      preserveTwist: group.preserveTwist !== false,
      enableBroadPhase: group.enableBroadPhase === true,
      enableSurfaceCollision: group.enableSurfaceCollision === true,
      isFakeWave: group.isFakeWave === true,
      fakeWaveSpeed: pickNumber(group.fakeWaveSpeed, 0),
      fakeWavePower: pickNumber(group.fakeWavePower, 0),
      angleLimit: pickNumber(group.angleLimit, -1),
      angleLimitFromRoot: group.angleLimitFromRoot === true,
      resistanceRoot: pickNumber(group.resistanceRoot, 0.92),
      resistanceTip: pickNumber(group.resistanceTip, 0.92),
      hardnessRoot: pickNumber(group.hardnessRoot, 0.04),
      hardnessTip: pickNumber(group.hardnessTip, 0.04),
      frictionRoot: pickNumber(group.frictionRoot, 0.5),
      frictionTip: pickNumber(group.frictionTip, 0.5),
      pointRadiusRoot: pickNumber(group.pointRadiusRoot, 0.03),
      pointRadiusTip: pickNumber(group.pointRadiusTip, 0.03),
      gravityScaleRoot: pickNumber(group.gravityScaleRoot, 1),
      gravityScaleTip: pickNumber(group.gravityScaleTip, 1),
      windForceScaleRoot: pickNumber(group.windForceScaleRoot, 1),
      windForceScaleTip: pickNumber(group.windForceScaleTip, 1),
      massScaleRoot: pickNumber(group.massScaleRoot, 1),
      massScaleTip: pickNumber(group.massScaleTip, 1),
      sliderJointLengthRoot: pickNumber(group.sliderJointLengthRoot, 0),
      sliderJointLengthTip: pickNumber(group.sliderJointLengthTip, 0),
      allShrinkScaleRoot: pickNumber(group.allShrinkScaleRoot, 1),
      allShrinkScaleTip: pickNumber(group.allShrinkScaleTip, 1),
      allStretchScaleRoot: pickNumber(group.allStretchScaleRoot, 1),
      allStretchScaleTip: pickNumber(group.allStretchScaleTip, 1),
      structuralShrinkVerticalRoot: pickNumber(group.structuralShrinkVerticalRoot, 1),
      structuralShrinkVerticalTip: pickNumber(group.structuralShrinkVerticalTip, 1),
      structuralStretchVerticalRoot: pickNumber(group.structuralStretchVerticalRoot, 1),
      structuralStretchVerticalTip: pickNumber(group.structuralStretchVerticalTip, 1),
      structuralShrinkHorizontalRoot: pickNumber(group.structuralShrinkHorizontalRoot, 0.5),
      structuralShrinkHorizontalTip: pickNumber(group.structuralShrinkHorizontalTip, 0.5),
      structuralStretchHorizontalRoot: pickNumber(group.structuralStretchHorizontalRoot, 0.5),
      structuralStretchHorizontalTip: pickNumber(group.structuralStretchHorizontalTip, 0.5),
      shearShrinkRoot: pickNumber(group.shearShrinkRoot, 0.5),
      shearShrinkTip: pickNumber(group.shearShrinkTip, 0.5),
      shearStretchRoot: pickNumber(group.shearStretchRoot, 0.5),
      shearStretchTip: pickNumber(group.shearStretchTip, 0.5),
      bendingShrinkVerticalRoot: pickNumber(group.bendingShrinkVerticalRoot, 0.5),
      bendingShrinkVerticalTip: pickNumber(group.bendingShrinkVerticalTip, 0.5),
      bendingStretchVerticalRoot: pickNumber(group.bendingStretchVerticalRoot, 0.5),
      bendingStretchVerticalTip: pickNumber(group.bendingStretchVerticalTip, 0.5),
      bendingShrinkHorizontalRoot: pickNumber(group.bendingShrinkHorizontalRoot, 0.5),
      bendingShrinkHorizontalTip: pickNumber(group.bendingShrinkHorizontalTip, 0.5),
      bendingStretchHorizontalRoot: pickNumber(group.bendingStretchHorizontalRoot, 0.5),
      bendingStretchHorizontalTip: pickNumber(group.bendingStretchHorizontalTip, 0.5),
      fakeWaveFreqRoot: pickNumber(group.fakeWaveFreqRoot, 0),
      fakeWaveFreqTip: pickNumber(group.fakeWaveFreqTip, 0),
      structuralVertical: pickBool(group.structuralVertical, true),
      structuralHorizontal: pickBool(group.structuralHorizontal, false),
      shear: pickBool(group.shear, false),
      bendingVertical: pickBool(group.bendingVertical, true),
      bendingHorizontal: pickBool(group.bendingHorizontal, false),
      isLoop: pickBool(group.isLoop, false),
      collideStructuralVertical: pickBool(group.collideStructuralVertical, false),
      collideStructuralHorizontal: pickBool(group.collideStructuralHorizontal, false),
      collideShear: pickBool(group.collideShear, false),
      chains: group.chains,
      anchorChains: group.anchorChains,
      colliders: config?.colliders ?? [],
    })),
  );
}

function getScriptConfigForHost(
  host: SceneNode,
  marker = JOINT_DYNAMICS_EDITOR_TYPE,
) {
  const attachments = Array.isArray((host as any)?.scripts)
    ? (host as any).scripts
    : [];
  for (const attachment of attachments) {
    const config = attachment?.config;
    if (config && typeof config === "object" && !Array.isArray(config)) {
      if (String(config.__editorPluginType ?? "").trim() === marker) {
        return config as JointDynamicsConfigData;
      }
    }
  }
  const fallback = (host as any)?.scriptConfig;
  return fallback && typeof fallback === "object" && !Array.isArray(fallback)
    ? (fallback as JointDynamicsConfigData)
    : null;
}

function resolveGroupChains(
  root: SceneNode,
  rig: any,
  groupChains: JointDynamicsChainData[],
  groupAnchorChains: JointDynamicsAnchorChainData[],
) {
  let hasValidChainPose = false;
  const resolvedChains: JointDynamicsResolvedChain[] = [];

  for (const chainConfig of groupChains ?? []) {
    const chainStart = resolveRigNode(root, rig, chainConfig.startBone);
    const chainEnd = resolveRigNode(root, rig, chainConfig.endBone);
    if (!chainStart || !chainEnd || !chainStart.isParentOf(chainEnd)) {
      continue;
    }
    resolvedChains.push({ start: chainStart, end: chainEnd });
    if (
      Vector3.distance(
        chainStart.getWorldPosition(),
        chainEnd.getWorldPosition(),
      ) > 1e-4
    ) {
      hasValidChainPose = true;
    }
  }

  for (const chainConfig of groupAnchorChains ?? []) {
    const chainStart = resolveRigNode(root, rig, chainConfig.startBone);
    const chainEnd = resolveRigNode(root, rig, chainConfig.endBone);
    const startAnchor = resolveRigNode(root, rig, chainConfig.startAnchorNode);
    const endAnchor = resolveRigNode(root, rig, chainConfig.endAnchorNode);
    if (
      !chainStart ||
      !chainEnd ||
      !chainStart.isParentOf(chainEnd) ||
      !startAnchor ||
      !endAnchor
    ) {
      continue;
    }
    const maintainOffset = chainConfig.maintainOffset === true;
    resolvedChains.push({
      start: chainStart,
      end: chainEnd,
      startAnchor,
      endAnchor,
      startAnchorOffset: maintainOffset
        ? startAnchor.worldToThis(chainStart.getWorldPosition(), new Vector3())
        : undefined,
      endAnchorOffset: maintainOffset
        ? endAnchor.worldToThis(chainEnd.getWorldPosition(), new Vector3())
        : undefined,
    });
    if (
      Vector3.distance(
        chainStart.getWorldPosition(),
        chainEnd.getWorldPosition(),
      ) > 1e-4
    ) {
      hasValidChainPose = true;
    }
  }

  return {
    resolvedChains,
    hasValidChainPose,
  };
}

function getDefaultGroups() {
  return [];
}

export default class extends RuntimeScript<SceneNode> {
  @scriptProp({ type: "string", default: JOINT_DYNAMICS_EDITOR_TYPE, hidden: true })
  __editorPluginType = JOINT_DYNAMICS_EDITOR_TYPE;

  @scriptProp({
    type: "object_array",
    label: "Groups",
    description:
      "Each group owns one parameter set. Use groups to give hair, necklace, tassels and similar chains different physics behavior.",
    group: "Groups",
    element: {
      type: "object",
      fields: [
        { name: "name", type: "string", label: "Name", default: DEFAULT_JOINT_DYNAMICS_GROUP },
        { name: "enabled", type: "bool", label: "Enabled", default: true },
        {
          name: "modifierWeight",
          type: "float",
          label: "Modifier Weight",
          default: 1,
          minValue: 0,
          maxValue: 1,
        },
        { name: "gravity", type: "vec3", label: "Gravity", default: [0, -9.8, 0] },
        { name: "windForce", type: "vec3", label: "Wind Force", default: [0, 0, 0] },
        { name: "relaxation", type: "int", label: "Relaxation", default: 3, minValue: 1, maxValue: 32 },
        { name: "subSteps", type: "int", label: "Sub Steps", default: 3, minValue: 1, maxValue: 16 },
        { name: "rootSlideLimit", type: "float", label: "Root Slide Limit", default: -1 },
        { name: "rootRotateLimit", type: "float", label: "Root Rotate Limit", default: -1 },
        {
          name: "constraintShrinkLimit",
          type: "float",
          label: "Constraint Shrink Limit",
          default: 1,
          minValue: 0,
        },
        {
          name: "stabilizationFrameRate",
          type: "float",
          label: "Stabilization FPS",
          default: 60,
          minValue: 1,
        },
        { name: "preserveTwist", type: "bool", label: "Preserve Twist", default: true },
        { name: "enableBroadPhase", type: "bool", label: "Enable Broad Phase", default: false },
        {
          name: "enableSurfaceCollision",
          type: "bool",
          label: "Enable Surface Collision",
          default: false,
        },
        { name: "isFakeWave", type: "bool", label: "Fake Wave", default: false },
        { name: "fakeWaveSpeed", type: "float", label: "Fake Wave Speed", default: 0, minValue: 0 },
        { name: "fakeWavePower", type: "float", label: "Fake Wave Power", default: 0, minValue: 0 },
        { name: "angleLimit", type: "float", label: "Angle Limit", default: -1 },
        { name: "angleLimitFromRoot", type: "bool", label: "Limit From Root", default: false },
      ],
    },
    hidden: true,
    default: getDefaultGroups(),
  })
  groups: JointDynamicsGroupData[] = getDefaultGroups();

  @scriptProp({
    type: "object_array",
    label: "Bone Chains",
    description:
      "Each entry defines one simulated chain and assigns it to a group. Start must be an ancestor of End.",
    group: "Chains",
    element: {
      type: "object",
      fields: [
        { name: "group", type: "string", label: "Group", default: DEFAULT_JOINT_DYNAMICS_GROUP },
        { name: "startBone", type: "string", label: "Start", default: "" },
        { name: "endBone", type: "string", label: "End", default: "" },
      ],
    },
    hidden: true,
    default: [],
  })
  chains: JointDynamicsChainData[] = [];

  @scriptProp({
    type: "object_array",
    label: "Anchor Chains",
    description:
      "Dual-anchor chains for items like necklaces. Assign them to a group so they use that group's parameters.",
    group: "Chains",
    element: {
      type: "object",
      fields: [
        { name: "group", type: "string", label: "Group", default: DEFAULT_JOINT_DYNAMICS_GROUP },
        { name: "startBone", type: "string", label: "Start Bone", default: "" },
        { name: "endBone", type: "string", label: "End Bone", default: "" },
        { name: "startAnchorNode", type: "string", label: "Start Anchor", default: "" },
        { name: "endAnchorNode", type: "string", label: "End Anchor", default: "" },
        { name: "maintainOffset", type: "bool", label: "Maintain Offset", default: false },
      ],
    },
    hidden: true,
    default: [],
  })
  anchorChains: JointDynamicsAnchorChainData[] = [];

  @scriptProp({
    type: "object_array",
    label: "Colliders",
    description:
      "Extra colliders defined directly on this script and shared by all joint dynamics groups. Scene colliders are also shared automatically.",
    group: "Collider",
    element: {
      type: "object",
      fields: [
        {
          name: "type",
          type: "string",
          label: "Type",
          default: "sphere",
          enum: {
            labels: ["Sphere", "Capsule", "Plane", "Box"],
            values: ["sphere", "capsule", "plane", "box"],
          },
        },
        { name: "enabled", type: "bool", label: "Enabled", default: true },
        { name: "bone", type: "string", label: "Bone", default: "" },
        { name: "offsetX", type: "float", label: "Offset X", default: 0 },
        { name: "offsetY", type: "float", label: "Offset Y", default: 0 },
        { name: "offsetZ", type: "float", label: "Offset Z", default: 0 },
        { name: "endOffsetX", type: "float", label: "End Offset X", default: 0 },
        { name: "endOffsetY", type: "float", label: "End Offset Y", default: 0.2 },
        { name: "endOffsetZ", type: "float", label: "End Offset Z", default: 0 },
        { name: "radius", type: "float", label: "Radius", default: 0.15, minValue: 0 },
        { name: "friction", type: "float", label: "Friction", default: 0, minValue: 0 },
        { name: "normalX", type: "float", label: "Normal X", default: 0 },
        { name: "normalY", type: "float", label: "Normal Y", default: 1 },
        { name: "normalZ", type: "float", label: "Normal Z", default: 0 },
      ],
    },
    hidden: true,
    default: [],
  })
  colliders: JointDynamicsColliderData[] = [];

  _host: SceneNode | null = null;
  _modifiers: JointDynamicsModifierEntry[] = [];
  _skeleton: any = null;
  _signature = "";
  _initDelayFrames = 1;
  _initRetryFrames = 120;

  onAttached(host: SceneNode) {
    this._host = host;
    this._modifiers = [];
    this._skeleton = null;
    this._signature = "";
    this._initDelayFrames = 1;
    this._initRetryFrames = 120;
  }

  onUpdate() {
    const root = this._host;
    const config = root ? getScriptConfigForHost(root, JOINT_DYNAMICS_EDITOR_TYPE) : null;
    if (!root || !config) {
      this.disposeJointDynamicsState();
      return;
    }
    if (this._initDelayFrames > 0) {
      this._initDelayFrames -= 1;
      return;
    }
    const skeletonBinding = resolveActiveSkeletonBinding(root);
    const skeletonRig =
      skeletonBinding?.rig ?? root.animationSet?.rigs?.[0]?.get?.() ?? null;
    if (!skeletonBinding || !skeletonRig) {
      if (this._initRetryFrames > 0) {
        this._initRetryFrames -= 1;
      }
      this.disposeJointDynamicsState();
      return;
    }

    const runtimeGroups = resolveJointDynamicsGroups(config).filter(
      (group) => group.enabled !== false,
    );
    if (runtimeGroups.length === 0) {
      this.disposeJointDynamicsState();
      return;
    }

    const groupPlans: JointDynamicsGroupPlan[] = [];

    for (const group of runtimeGroups) {
      const { resolvedChains, hasValidChainPose } = resolveGroupChains(
        root,
        skeletonRig,
        group.chains,
        group.anchorChains,
      );
      if (resolvedChains.length === 0 || !hasValidChainPose) {
        continue;
      }
      groupPlans.push({
        name: sanitizeJointDynamicsGroupName(group.name),
        weight: Math.max(0, Math.min(1, pickNumber(group.modifierWeight, 1))),
        resolvedChains,
        gravity: group.gravity,
        windForce: group.windForce,
        relaxation: group.relaxation,
        subSteps: group.subSteps,
        rootSlideLimit: group.rootSlideLimit,
        rootRotateLimit: group.rootRotateLimit,
        constraintShrinkLimit: group.constraintShrinkLimit,
        stabilizationFrameRate: group.stabilizationFrameRate,
        preserveTwist: group.preserveTwist,
        enableBroadPhase: group.enableBroadPhase,
        enableSurfaceCollision: group.enableSurfaceCollision,
        isFakeWave: group.isFakeWave,
        fakeWaveSpeed: group.fakeWaveSpeed,
        fakeWavePower: group.fakeWavePower,
        angleLimit: group.angleLimit,
        angleLimitFromRoot: group.angleLimitFromRoot,
        resistanceRoot: group.resistanceRoot,
        resistanceTip: group.resistanceTip,
        hardnessRoot: group.hardnessRoot,
        hardnessTip: group.hardnessTip,
        frictionRoot: group.frictionRoot,
        frictionTip: group.frictionTip,
        pointRadiusRoot: group.pointRadiusRoot,
        pointRadiusTip: group.pointRadiusTip,
        gravityScaleRoot: group.gravityScaleRoot,
        gravityScaleTip: group.gravityScaleTip,
        windForceScaleRoot: group.windForceScaleRoot,
        windForceScaleTip: group.windForceScaleTip,
        massScaleRoot: group.massScaleRoot,
        massScaleTip: group.massScaleTip,
        sliderJointLengthRoot: group.sliderJointLengthRoot,
        sliderJointLengthTip: group.sliderJointLengthTip,
        allShrinkScaleRoot: group.allShrinkScaleRoot,
        allShrinkScaleTip: group.allShrinkScaleTip,
        allStretchScaleRoot: group.allStretchScaleRoot,
        allStretchScaleTip: group.allStretchScaleTip,
        structuralShrinkVerticalRoot: group.structuralShrinkVerticalRoot,
        structuralShrinkVerticalTip: group.structuralShrinkVerticalTip,
        structuralStretchVerticalRoot: group.structuralStretchVerticalRoot,
        structuralStretchVerticalTip: group.structuralStretchVerticalTip,
        structuralShrinkHorizontalRoot: group.structuralShrinkHorizontalRoot,
        structuralShrinkHorizontalTip: group.structuralShrinkHorizontalTip,
        structuralStretchHorizontalRoot: group.structuralStretchHorizontalRoot,
        structuralStretchHorizontalTip: group.structuralStretchHorizontalTip,
        shearShrinkRoot: group.shearShrinkRoot,
        shearShrinkTip: group.shearShrinkTip,
        shearStretchRoot: group.shearStretchRoot,
        shearStretchTip: group.shearStretchTip,
        bendingShrinkVerticalRoot: group.bendingShrinkVerticalRoot,
        bendingShrinkVerticalTip: group.bendingShrinkVerticalTip,
        bendingStretchVerticalRoot: group.bendingStretchVerticalRoot,
        bendingStretchVerticalTip: group.bendingStretchVerticalTip,
        bendingShrinkHorizontalRoot: group.bendingShrinkHorizontalRoot,
        bendingShrinkHorizontalTip: group.bendingShrinkHorizontalTip,
        bendingStretchHorizontalRoot: group.bendingStretchHorizontalRoot,
        bendingStretchHorizontalTip: group.bendingStretchHorizontalTip,
        fakeWaveFreqRoot: group.fakeWaveFreqRoot,
        fakeWaveFreqTip: group.fakeWaveFreqTip,
        structuralVertical: group.structuralVertical,
        structuralHorizontal: group.structuralHorizontal,
        shear: group.shear,
        bendingVertical: group.bendingVertical,
        bendingHorizontal: group.bendingHorizontal,
        isLoop: group.isLoop,
        collideStructuralVertical: group.collideStructuralVertical,
        collideStructuralHorizontal: group.collideStructuralHorizontal,
        collideShear: group.collideShear,
      });
    }

    if (groupPlans.length === 0) {
      if (this._initRetryFrames > 0) {
        this._initRetryFrames -= 1;
      }
      this.disposeJointDynamicsState();
      return;
    }

    const signature = buildSignature(config);
    if (
      this._skeleton === skeletonRig &&
      this._signature === signature &&
      this._modifiers.length === groupPlans.length
    ) {
      return;
    }

    const sharedSceneColliders = collectSceneNodeColliders(root);
    const sharedConfigColliders = buildConfigColliders(
      root,
      skeletonRig,
      Array.isArray(config.colliders) ? config.colliders : [],
    );
    const groupSystems: Array<{
      name: string;
      system: JointDynamicsSystem;
      weight: number;
    }> = [];

    for (const groupPlan of groupPlans) {
      const jointDynamicsSystem = new JointDynamicsSystem({
        chainConfig: {
          systemRoot: skeletonRig.rootJoint ?? root,
          chains: groupPlan.resolvedChains,
        },
        controllerConfig: {
          gravity: buildVec3FromArray(groupPlan.gravity, [0, -9.8, 0]),
          windForce: buildVec3FromArray(groupPlan.windForce, [0, 0, 0]),
          relaxation: Math.max(1, Math.trunc(pickNumber(groupPlan.relaxation, 3))),
          subSteps: Math.max(1, Math.trunc(pickNumber(groupPlan.subSteps, 3))),
          rootSlideLimit: pickNumber(groupPlan.rootSlideLimit, -1),
          rootRotateLimit: pickNumber(groupPlan.rootRotateLimit, -1),
          constraintShrinkLimit: Math.max(
            0,
            pickNumber(groupPlan.constraintShrinkLimit, 1),
          ),
          stabilizationFrameRate: Math.max(
            1,
            pickNumber(groupPlan.stabilizationFrameRate, 60),
          ),
          isFakeWave: groupPlan.isFakeWave === true,
          fakeWaveSpeed: Math.max(0, pickNumber(groupPlan.fakeWaveSpeed, 0)),
          fakeWavePower: Math.max(0, pickNumber(groupPlan.fakeWavePower, 0)),
          enableSurfaceCollision: groupPlan.enableSurfaceCollision === true,
          enableBroadPhase: groupPlan.enableBroadPhase === true,
          preserveTwist: groupPlan.preserveTwist !== false,
          angleLimitConfig: {
            angleLimit: pickNumber(groupPlan.angleLimit, -1),
            limitFromRoot: groupPlan.angleLimitFromRoot === true,
          },
          constraintOptions: {
            structuralVertical: pickBool(groupPlan.structuralVertical, true),
            structuralHorizontal: pickBool(groupPlan.structuralHorizontal, false),
            shear: pickBool(groupPlan.shear, false),
            bendingVertical: pickBool(groupPlan.bendingVertical, true),
            bendingHorizontal: pickBool(groupPlan.bendingHorizontal, false),
            isLoop: pickBool(groupPlan.isLoop, false),
            collideStructuralVertical: pickBool(groupPlan.collideStructuralVertical, false),
            collideStructuralHorizontal: pickBool(groupPlan.collideStructuralHorizontal, false),
            collideShear: pickBool(groupPlan.collideShear, false),
            enableSurfaceCollision: groupPlan.enableSurfaceCollision === true,
          },
          curves: {
            resistance: makeCurveFromPair(groupPlan.resistanceRoot, groupPlan.resistanceTip, 0.92),
            hardness: makeCurveFromPair(groupPlan.hardnessRoot, groupPlan.hardnessTip, 0.04),
            friction: makeCurveFromPair(groupPlan.frictionRoot, groupPlan.frictionTip, 0.5),
            pointRadius: makeCurveFromPair(
              groupPlan.pointRadiusRoot,
              groupPlan.pointRadiusTip,
              0.03,
            ),
            gravityScale: makeCurveFromPair(groupPlan.gravityScaleRoot, groupPlan.gravityScaleTip, 1),
            windForceScale: makeCurveFromPair(
              groupPlan.windForceScaleRoot,
              groupPlan.windForceScaleTip,
              1,
            ),
            massScale: makeCurveFromPair(groupPlan.massScaleRoot, groupPlan.massScaleTip, 1),
            sliderJointLength: makeCurveFromPair(
              groupPlan.sliderJointLengthRoot,
              groupPlan.sliderJointLengthTip,
              0,
            ),
            allShrinkScale: makeCurveFromPair(
              groupPlan.allShrinkScaleRoot,
              groupPlan.allShrinkScaleTip,
              1,
            ),
            allStretchScale: makeCurveFromPair(
              groupPlan.allStretchScaleRoot,
              groupPlan.allStretchScaleTip,
              1,
            ),
            structuralShrinkVertical: makeCurveFromPair(
              groupPlan.structuralShrinkVerticalRoot,
              groupPlan.structuralShrinkVerticalTip,
              1,
            ),
            structuralStretchVertical: makeCurveFromPair(
              groupPlan.structuralStretchVerticalRoot,
              groupPlan.structuralStretchVerticalTip,
              1,
            ),
            structuralShrinkHorizontal: makeCurveFromPair(
              groupPlan.structuralShrinkHorizontalRoot,
              groupPlan.structuralShrinkHorizontalTip,
              0.5,
            ),
            structuralStretchHorizontal: makeCurveFromPair(
              groupPlan.structuralStretchHorizontalRoot,
              groupPlan.structuralStretchHorizontalTip,
              0.5,
            ),
            shearShrink: makeCurveFromPair(
              groupPlan.shearShrinkRoot,
              groupPlan.shearShrinkTip,
              0.5,
            ),
            shearStretch: makeCurveFromPair(
              groupPlan.shearStretchRoot,
              groupPlan.shearStretchTip,
              0.5,
            ),
            bendingShrinkVertical: makeCurveFromPair(
              groupPlan.bendingShrinkVerticalRoot,
              groupPlan.bendingShrinkVerticalTip,
              0.5,
            ),
            bendingStretchVertical: makeCurveFromPair(
              groupPlan.bendingStretchVerticalRoot,
              groupPlan.bendingStretchVerticalTip,
              0.5,
            ),
            bendingShrinkHorizontal: makeCurveFromPair(
              groupPlan.bendingShrinkHorizontalRoot,
              groupPlan.bendingShrinkHorizontalTip,
              0.5,
            ),
            bendingStretchHorizontal: makeCurveFromPair(
              groupPlan.bendingStretchHorizontalRoot,
              groupPlan.bendingStretchHorizontalTip,
              0.5,
            ),
            fakeWaveFreq: makeCurveFromPair(groupPlan.fakeWaveFreqRoot, groupPlan.fakeWaveFreqTip, 0),
          },
        },
      });

      const combinedColliders = [
        ...sharedSceneColliders,
        ...sharedConfigColliders,
      ];
      for (const collider of combinedColliders) {
        if (collider.kind === "plane") {
          const handle = jointDynamicsSystem.addFlatPlane(
            collider.up,
            collider.position,
          );
          if (!collider.enabled) {
            jointDynamicsSystem.setFlatPlaneEnabled(handle, false);
          }
        } else if (collider.colliderType === "sphere") {
          const handle = jointDynamicsSystem.addSphereCollider(
            collider.radius,
            collider.transform,
            collider.friction,
          );
          if (!collider.enabled) {
            jointDynamicsSystem.setColliderEnabled(handle, false);
          }
        } else if (collider.colliderType === "box") {
          const handle = jointDynamicsSystem.addBoxCollider(
            collider.boxHalfExtents ?? new Vector3(0.15, 0.15, 0.15),
            collider.transform,
            collider.friction,
          );
          if (!collider.enabled) {
            jointDynamicsSystem.setColliderEnabled(handle, false);
          }
        } else {
          const handle = jointDynamicsSystem.addCapsuleCollider(
            collider.radius,
            Math.max(0.0001, collider.height || 0.0001),
            collider.transform,
            1,
            collider.friction,
          );
          if (!collider.enabled) {
            jointDynamicsSystem.setColliderEnabled(handle, false);
          }
        }
      }

      groupSystems.push({
        name: groupPlan.name,
        system: jointDynamicsSystem,
        weight: groupPlan.weight,
      });
    }

    this.disposeJointDynamicsState();
    for (const groupSystem of groupSystems) {
      const modifier = new JointDynamicsModifier(groupSystem.system);
      modifier.enabled = true;
      modifier.weight = groupSystem.weight;
      skeletonRig.modifiers.push(modifier);
      this._modifiers.push({
        name: groupSystem.name,
        modifier,
      });
    }
    this._skeleton = skeletonRig;
    this._signature = signature;
  }

  onDetached(host: SceneNode) {
    if (host === this._host) {
      this.disposeJointDynamicsState();
      this._host = null;
      this._initDelayFrames = 0;
      this._initRetryFrames = 0;
    }
  }

  onDestroy() {
    this.disposeJointDynamicsState();
    this._host = null;
    this._initDelayFrames = 0;
    this._initRetryFrames = 0;
  }

  disposeJointDynamicsState() {
    if (this._skeleton && this._modifiers.length > 0) {
      for (const entry of this._modifiers) {
        const index = this._skeleton.modifiers.indexOf(entry.modifier);
        if (index >= 0) {
          this._skeleton.modifiers.splice(index, 1);
        }
      }
    }
    this._modifiers = [];
    this._skeleton = null;
    this._signature = "";
  }
}
