import { DRef, Matrix4x4, Quaternion, Vector3 } from "@zephyr3d/base";
import {
  RuntimeScript,
  type Mesh,
  type SceneNode,
  SkinBinding,
  HumanoidBodyRig,
  HumanoidHandRig,
  JointDynamicsModifier,
  SpringModifier,
  SkeletonRig,
  SkeletonModifier,
  getEngine,
  scriptProp,
} from "@zephyr3d/scene";
import {
  clearWardrobeCalibration,
  recalculateWardrobeCalibration,
} from "./calibration-runtime";

type OutfitMode = "auto" | "rebind" | "follower" | "attach";
type RuntimeMode =
  | "none"
  | "rebind"
  | "follower"
  | "attach"
  | "hybrid"
  | "unsupported";

type ScriptAttachmentLike = {
  script?: string;
  config?: any;
};

type SceneNodeWithScriptAttachments = SceneNode & {
  script?: string;
  scriptConfig?: any;
  scripts?: ScriptAttachmentLike[];
};

type MeshLike = SceneNode & {
  skinBindingName?: string;
};

type SkinnedMeshUse = {
  skeleton: SkinBinding;
  meshes: MeshLike[];
};

type HostSkeletonResolution = {
  skeleton: SkinBinding | null;
  error: string;
};

type JointTransformOverrideData = {
  jointId?: string;
  jointName?: string;
  jointPath?: string;
  position?: number[];
  rotation?: number[];
  scale?: number[];
};

type RebindUsePlan = {
  use: SkinnedMeshUse;
  mappedJoints: SceneNode[];
  jointMap: Map<SceneNode, SceneNode>;
  grafts: RebindJointGraftPlan[];
  attachmentGrafts: RebindAttachmentGraftPlan[];
  extraJoints: SceneNode[];
  extraJointNames: string[];
};

type RebindJointGraftPlan = {
  sourceRig: SkeletonRig;
  joint: SceneNode;
  targetParent: SceneNode;
  bindLocalMatrix: Matrix4x4;
};

type RebindAttachmentGraftPlan = {
  node: SceneNode;
  targetParent: SceneNode;
  bindLocalMatrix: Matrix4x4;
};

export type EditorBakedSkinJointRef =
  | { kind: "target"; name: string }
  | { kind: "local"; nodeId: string; nodeName: string };

export type EditorBakedSkinGraft = {
  localNodeId: string;
  localNodeName: string;
  targetParentName: string;
  bindLocalMatrix: number[];
};

export type EditorBakedSkinBindingData = {
  version: 1;
  meshId: string;
  meshName: string;
  targetRigSignature: string;
  joints: EditorBakedSkinJointRef[];
  inverseBindMatrices: number[][];
  grafts: EditorBakedSkinGraft[];
  localRigNodes: Array<{ nodeId: string; nodeName: string }>;
  sourceJointMappings: Array<{
    sourceNodeId: string;
    sourceNodeName: string;
    targetJointName: string;
  }>;
};

export type EditorBakedSkinBindingPlan = {
  mesh: Mesh;
  sourceSkeleton: SkinBinding | null;
  targetSkeleton: SkinBinding;
  targetPaletteIndexByName: Map<string, number>;
  data: EditorBakedSkinBindingData;
};

const editorTargetBindWorldCache = new WeakMap<
  SkinBinding,
  Map<SceneNode, Matrix4x4>
>();

type AppliedRebindJointGraft = {
  joint: SceneNode;
  originalParent: SceneNode | null;
  originalLocalMatrix: Matrix4x4;
};

type RuntimeRebindableSpringSystem = {
  setRuntimeNodeMap?: (
    nodeMap: ReadonlyMap<SceneNode, SceneNode> | null,
  ) => void;
  reinitializeFromCurrentPose?: (options?: {
    recomputeAnchorOffsets?: boolean;
    recalculateRestLengths?: boolean;
  }) => void;
};

type ActivationPlan = {
  mode: RuntimeMode;
  rebindUses: RebindUsePlan[];
  followerUses: SkinnedMeshUse[];
  missingJointNames: string[];
  extraJointNames: string[];
};

type RuntimeState = {
  host: SceneNode | null;
  wardrobeHost: SceneNode | null;
  targetSkeleton: SkinBinding | null;
  activeMode: RuntimeMode;
  calibrationApplied: boolean;
  createdSkeletonIds: string[];
  createdRigIds: string[];
  originalMeshBindingNames: Map<MeshLike, string>;
  rebindJointGrafts: AppliedRebindJointGraft[];
  rebindExtraJointNames: string[];
  followerModifiers: NameCopyPoseModifier[];
  reboundSpringSystems: RuntimeRebindableSpringSystem[];
  attachModifiers: Array<{
    skeleton: SkinBinding;
    modifier: SocketAttachModifier | JointRestPoseOffsetModifier;
  }>;
  hiddenNodes: SceneNode[];
  hiddenOriginalStates: Map<SceneNode, string>;
  signature: string;
};

type OutfitRuntimeLike = {
  slot?: string;
  exclusiveWithCsv?: string;
  allowMultiple?: boolean;
  suspendPart?: (reason: string, owner?: OutfitPartScript) => void;
};

type ConflictResolution = {
  scriptsToSuspend: OutfitRuntimeLike[];
  rootsToRemove: SceneNode[];
};

type OutfitConflictCandidate = {
  node: SceneNode;
  slot: string;
  exclusiveWithCsv: string;
  allowMultiple: boolean;
  script: OutfitRuntimeLike | null;
};

const hiddenNodeRefs = new WeakMap<
  SceneNode,
  Map<SceneNode, { count: number; originalState: string }>
>();

// Grafted branches retain outfit ownership after moving under the body rig.
const outfitGraftedNodes = new WeakSet<SceneNode>();

type FollowerJointPair = {
  leaderJoint: SceneNode;
  followerJoint: SceneNode;
};

type FollowerJointMapping = FollowerJointPair & {
  transferInWorldSpace: boolean;
  leaderBindLocal: Matrix4x4;
  followerBindLocal: Matrix4x4;
  leaderBindWorld: Matrix4x4;
  followerBindWorld: Matrix4x4;
  followerBindPosition: Vector3;
  followerBindScale: Vector3;
};

function getCanonicalJointName(value: unknown) {
  const name = String(value ?? "").trim();
  const separator = name.lastIndexOf(":");
  return (separator >= 0 ? name.slice(separator + 1) : name).trim();
}

function buildUniqueJointMap(
  joints: SceneNode[],
  getKey: (joint: SceneNode) => string,
) {
  const unique = new Map<string, SceneNode | null>();
  for (const joint of joints) {
    const key = getKey(joint);
    if (!key) {
      continue;
    }
    unique.set(key, unique.has(key) ? null : joint);
  }
  return unique;
}

function getMetaHumanHandJointName(
  side: "left" | "right",
  joint: HumanoidHandRig,
) {
  const segmentByJoint: Record<HumanoidHandRig, string> = {
    [HumanoidHandRig.ThumbProximal]: "thumb_01",
    [HumanoidHandRig.ThumbIntermediate]: "thumb_02",
    [HumanoidHandRig.ThumbDistal]: "thumb_03",
    [HumanoidHandRig.IndexProximal]: "index_01",
    [HumanoidHandRig.IndexIntermediate]: "index_02",
    [HumanoidHandRig.IndexDistal]: "index_03",
    [HumanoidHandRig.MiddleProximal]: "middle_01",
    [HumanoidHandRig.MiddleIntermediate]: "middle_02",
    [HumanoidHandRig.MiddleDistal]: "middle_03",
    [HumanoidHandRig.RingProximal]: "ring_01",
    [HumanoidHandRig.RingIntermediate]: "ring_02",
    [HumanoidHandRig.RingDistal]: "ring_03",
    [HumanoidHandRig.PinkyProximal]: "pinky_01",
    [HumanoidHandRig.PinkyIntermediate]: "pinky_02",
    [HumanoidHandRig.PinkyDistal]: "pinky_03",
  };
  return `${segmentByJoint[joint]}_${side === "left" ? "l" : "r"}`;
}

function getFollowerJointPairs(
  leaderSkeleton: SkinBinding,
  followerSkeleton: SkinBinding,
): FollowerJointPair[] {
  const leaderByExactName = buildUniqueJointMap(
    leaderSkeleton.joints,
    (joint) => String(joint.name ?? "").trim(),
  );
  const leaderByCanonicalName = buildUniqueJointMap(
    leaderSkeleton.joints,
    (joint) => getCanonicalJointName(joint.name),
  );
  const usedLeaderJoints = new Set<SceneNode>();
  const pairs: FollowerJointPair[] = [];
  for (const followerJoint of followerSkeleton.joints) {
    const exactName = String(followerJoint.name ?? "").trim();
    const exactMatch = leaderByExactName.get(exactName) ?? null;
    const canonicalMatch =
      leaderByCanonicalName.get(getCanonicalJointName(followerJoint.name)) ??
      null;
    const leaderJoint = exactMatch ?? canonicalMatch;
    if (!leaderJoint || usedLeaderJoints.has(leaderJoint)) {
      continue;
    }
    usedLeaderJoints.add(leaderJoint);
    pairs.push({ leaderJoint, followerJoint });
  }
  return pairs;
}

class NameCopyPoseModifier extends SkeletonModifier {
  private readonly _jointMappings: FollowerJointMapping[];
  private readonly _copyPositionRoot: boolean;
  private readonly _copyPositionHips: boolean;
  private readonly _copyPositionOthers: boolean;
  private readonly _copyScaleRoot: boolean;
  private readonly _copyScaleHips: boolean;
  private readonly _copyScaleOthers: boolean;
  private readonly _rootJoint: SceneNode | null;
  private readonly _hipsJoint: SceneNode | null;

  constructor(
    leaderSkeleton: SkinBinding,
    followerSkeleton: SkinBinding,
    options?: {
      copyPositionRoot?: boolean;
      copyPositionHips?: boolean;
      copyPositionOthers?: boolean;
      copyScaleRoot?: boolean;
      copyScaleHips?: boolean;
      copyScaleOthers?: boolean;
    },
  ) {
    super();
    this._copyPositionRoot = options?.copyPositionRoot === true;
    this._copyPositionHips = options?.copyPositionHips === true;
    this._copyPositionOthers = options?.copyPositionOthers === true;
    this._copyScaleRoot = options?.copyScaleRoot === true;
    this._copyScaleHips = options?.copyScaleHips === true;
    this._copyScaleOthers = options?.copyScaleOthers === true;
    this._rootJoint = followerSkeleton.rig.rootJoint ?? null;
    this._hipsJoint = this.resolveHipsJoint(followerSkeleton);
    const pairs = getFollowerJointPairs(leaderSkeleton, followerSkeleton);
    const leaderByFollower = new Map(
      pairs.map((pair) => [pair.followerJoint, pair.leaderJoint]),
    );
    const leaderBindWorld = computeBindWorldMatrices(leaderSkeleton.rig);
    const followerBindWorld = computeBindWorldMatrices(followerSkeleton.rig);
    this._jointMappings = pairs.map(({ leaderJoint, followerJoint }) => {
      const leaderBindPose = getRigNodeBindPose(
        leaderSkeleton.rig,
        leaderJoint,
      );
      const followerBindPose = getRigNodeBindPose(
        followerSkeleton.rig,
        followerJoint,
      );
      return {
        leaderJoint,
        followerJoint,
        transferInWorldSpace:
          leaderByFollower.get(followerJoint.parent!) !== leaderJoint.parent,
        leaderBindLocal: Matrix4x4.compose(
          leaderBindPose.scale,
          leaderBindPose.rotation,
          leaderBindPose.position,
        ),
        followerBindLocal: Matrix4x4.compose(
          followerBindPose.scale,
          followerBindPose.rotation,
          followerBindPose.position,
        ),
        leaderBindWorld: new Matrix4x4(
          leaderBindWorld.get(leaderJoint) ?? leaderJoint.worldMatrix,
        ),
        followerBindWorld: new Matrix4x4(
          followerBindWorld.get(followerJoint) ?? followerJoint.worldMatrix,
        ),
        followerBindPosition: followerBindPose.position.clone(),
        followerBindScale: followerBindPose.scale.clone(),
      };
    });
  }

  apply(_skeleton: SkinBinding, _deltaTime: number): void {
    if (!this.enabled) {
      return;
    }
    for (const mapping of this._jointMappings) {
      const desiredLocal = mapping.transferInWorldSpace
        ? this.getWorldSpaceRetargetedLocal(mapping)
        : this.getLocalSpaceRetargetedLocal(mapping);
      const position = new Vector3();
      const rotation = Quaternion.identity();
      const scale = new Vector3();
      desiredLocal.decompose(scale, rotation, position);
      mapping.followerJoint.position.set(
        this.shouldCopyPosition(mapping.followerJoint)
          ? position
          : mapping.followerBindPosition,
      );
      mapping.followerJoint.scale.set(
        this.shouldCopyScale(mapping.followerJoint)
          ? scale
          : mapping.followerBindScale,
      );
      mapping.followerJoint.rotation.set(rotation);
    }
  }

  reset(): void {}

  private resolveHipsJoint(skeleton: SkinBinding) {
    const humanoidHips =
      skeleton.humanoidJointMapping?.body?.[HumanoidBodyRig.Hips] ?? null;
    if (humanoidHips) {
      return humanoidHips;
    }
    return (
      skeleton.joints.find((joint) =>
        /(^|[_\-\s])(hips|pelvis)($|[_\-\s])/i.test(String(joint.name ?? "")),
      ) ?? null
    );
  }

  private getJointCopyGroup(joint: SceneNode) {
    if (this._rootJoint && joint === this._rootJoint) {
      return "root";
    }
    if (this._hipsJoint && joint === this._hipsJoint) {
      return "hips";
    }
    return "others";
  }

  private shouldCopyPosition(joint: SceneNode) {
    const group = this.getJointCopyGroup(joint);
    return group === "root"
      ? this._copyPositionRoot
      : group === "hips"
        ? this._copyPositionHips
        : this._copyPositionOthers;
  }

  private shouldCopyScale(joint: SceneNode) {
    const group = this.getJointCopyGroup(joint);
    return group === "root"
      ? this._copyScaleRoot
      : group === "hips"
        ? this._copyScaleHips
        : this._copyScaleOthers;
  }

  private getLocalSpaceRetargetedLocal(mapping: FollowerJointMapping) {
    const leaderDelta = Matrix4x4.multiply(
      Matrix4x4.invertAffine(mapping.leaderBindLocal),
      mapping.leaderJoint.localMatrix,
    );
    return Matrix4x4.multiply(mapping.followerBindLocal, leaderDelta);
  }

  private getWorldSpaceRetargetedLocal(mapping: FollowerJointMapping) {
    const leaderWorldDelta = Matrix4x4.multiply(
      mapping.leaderJoint.worldMatrix,
      Matrix4x4.invertAffine(mapping.leaderBindWorld),
    );
    const desiredWorld = Matrix4x4.multiply(
      leaderWorldDelta,
      mapping.followerBindWorld,
    );
    return mapping.followerJoint.parent
      ? Matrix4x4.multiply(
          Matrix4x4.invertAffine(mapping.followerJoint.parent.worldMatrix),
          desiredWorld,
        )
      : desiredWorld;
  }

  protected _getWeight(): number {
    return 1;
  }

  protected _setWeight(_value: number): void {}
}

class SocketAttachModifier extends SkeletonModifier {
  private readonly _sourceNode: SceneNode;
  private readonly _targetSocket: SceneNode;
  private readonly _offset: Matrix4x4;
  private readonly _originalLocal: Matrix4x4;
  private readonly _inheritScale: boolean;
  private readonly _unitScale = Vector3.one();
  private readonly _tmpScale = new Vector3();
  private readonly _tmpRotation = Quaternion.identity();
  private readonly _tmpPosition = new Vector3();
  private readonly _tmpTargetWorld = new Matrix4x4();

  constructor(
    sourceNode: SceneNode,
    targetSocket: SceneNode,
    offset: Matrix4x4,
    inheritScale: boolean,
  ) {
    super();
    this._sourceNode = sourceNode;
    this._targetSocket = targetSocket;
    this._offset = new Matrix4x4(offset);
    this._originalLocal = new Matrix4x4(sourceNode.localMatrix);
    this._inheritScale = inheritScale;
  }

  apply(_skeleton: SkinBinding, _deltaTime: number): void {
    if (!this.enabled || !this._sourceNode.parent) {
      return;
    }
    const targetWorld = this.getTargetWorldMatrix();
    const desiredWorld = Matrix4x4.multiply(targetWorld, this._offset);
    const local = Matrix4x4.multiply(
      Matrix4x4.invertAffine(this._sourceNode.parent.worldMatrix),
      desiredWorld,
    );
    this._sourceNode.localMatrix = local;
  }

  restore(): void {
    this._sourceNode.localMatrix = this._originalLocal;
  }

  reset(): void {}

  private getTargetWorldMatrix() {
    if (this._inheritScale) {
      return this._targetSocket.worldMatrix;
    }
    this._targetSocket.worldMatrix.decompose(
      this._tmpScale,
      this._tmpRotation,
      this._tmpPosition,
    );
    return this._tmpTargetWorld.compose(
      this._unitScale,
      this._tmpRotation,
      this._tmpPosition,
    );
  }

  protected _getWeight(): number {
    return 1;
  }

  protected _setWeight(_value: number): void {}
}

type ResolvedJointTransformOverride = {
  joint: SceneNode;
  adjustment: Matrix4x4;
  anchor: boolean;
};

class JointRestPoseOffsetModifier extends SkeletonModifier {
  private readonly _overrides: ResolvedJointTransformOverride[];
  private readonly _originalLocalByJoint = new Map<SceneNode, Matrix4x4>();
  private _previewOverrides: ResolvedJointTransformOverride[] | null = null;

  constructor(overrides: ResolvedJointTransformOverride[]) {
    super();
    this._overrides = overrides;
    for (const entry of overrides) {
      if (!entry.anchor) {
        this._originalLocalByJoint.set(
          entry.joint,
          new Matrix4x4(entry.joint.localMatrix),
        );
      }
    }
  }

  apply(rig: SkeletonRig, _deltaTime: number): void {
    if (!this.enabled) {
      return;
    }
    for (const entry of this._previewOverrides ?? this._overrides) {
      const base = entry.anchor
        ? entry.joint.localMatrix
        : getJointRestLocalMatrix(rig, entry.joint);
      entry.joint.localMatrix = Matrix4x4.multiply(base, entry.adjustment);
    }
  }

  setPreviewOverrides(overrides: ResolvedJointTransformOverride[]) {
    this._previewOverrides = overrides;
    for (const entry of overrides) {
      if (!entry.anchor && !this._originalLocalByJoint.has(entry.joint)) {
        this._originalLocalByJoint.set(
          entry.joint,
          new Matrix4x4(entry.joint.localMatrix),
        );
      }
    }
  }

  clearPreviewOverrides() {
    this._previewOverrides = null;
  }

  restore(): void {
    for (const [joint, localMatrix] of this._originalLocalByJoint) {
      joint.localMatrix = localMatrix;
    }
  }

  reset(): void {}

  protected _getWeight(): number {
    return 1;
  }

  protected _setWeight(_value: number): void {}
}

function normalizeCsvList(value: unknown) {
  return [
    ...new Set(
      String(value ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter((item) => !!item),
    ),
  ];
}

function normalizeScriptPath(path: unknown) {
  return String(path ?? "")
    .trim()
    .toLowerCase()
    .replace(/\\/g, "/");
}

function isWardrobeHostScriptPath(path: unknown) {
  return /(^|\/)wardrobehost(\.ts|\.js)?$/.test(normalizeScriptPath(path));
}

function isOutfitPartScriptPath(path: unknown) {
  return /(^|\/)outfitpart(\.ts|\.js)?$/.test(normalizeScriptPath(path));
}

function isExternalAnimationsScriptPath(path: unknown) {
  return /(^|\/)externalanimations(\.ts|\.js)?$/.test(
    normalizeScriptPath(path),
  );
}

function getScriptAttachments(host: SceneNode) {
  return Array.isArray((host as SceneNodeWithScriptAttachments).scripts)
    ? [
        ...(((host as SceneNodeWithScriptAttachments).scripts ??
          []) as ScriptAttachmentLike[]),
      ]
    : [];
}

function findScriptConfig(
  host: SceneNode,
  markerType: string,
  scriptMatcher: (path: unknown) => boolean,
) {
  const attachments = getScriptAttachments(host);
  const attachment = attachments.find(
    (item) =>
      String((item?.config as any)?.__editorPluginType ?? "").trim() ===
        markerType || scriptMatcher(item?.script),
  );
  if (
    attachment?.config &&
    typeof attachment.config === "object" &&
    !Array.isArray(attachment.config)
  ) {
    return attachment.config;
  }
  const directConfig = (host as SceneNodeWithScriptAttachments).scriptConfig;
  if (
    directConfig &&
    typeof directConfig === "object" &&
    !Array.isArray(directConfig) &&
    (String((directConfig as any).__editorPluginType ?? "").trim() ===
      markerType ||
      scriptMatcher((host as SceneNodeWithScriptAttachments).script))
  ) {
    return directConfig;
  }
  return null;
}

function collectSkeletons(root: SceneNode) {
  const visited = new Set<string>();
  const skeletons: SkinBinding[] = [];
  iterateNodeSelfAndDescendants(root, (node) => {
    for (const ref of node.animationSet.skeletons as DRef<SkinBinding>[]) {
      const skeleton = ref.get();
      if (!skeleton || visited.has(skeleton.persistentId)) {
        continue;
      }
      visited.add(skeleton.persistentId);
      skeletons.push(skeleton);
    }
  });
  return skeletons;
}

function collectSkeletonInstances(root: SceneNode) {
  const visited = new Set<SkinBinding>();
  const skeletons: SkinBinding[] = [];
  iterateNodeSelfAndDescendants(root, (node) => {
    for (const ref of node.animationSet.skeletons as DRef<SkinBinding>[]) {
      const skeleton = ref.get();
      if (!skeleton || visited.has(skeleton)) {
        continue;
      }
      visited.add(skeleton);
      skeletons.push(skeleton);
    }
  });
  return skeletons;
}

function collectDirectSkeletonInstances(host: SceneNode) {
  return [
    ...new Set(
      (host.animationSet.skeletons as DRef<SkinBinding>[])
        .map((ref) => ref.get())
        .filter((skeleton): skeleton is SkinBinding => !!skeleton),
    ),
  ];
}

function hasExternalAnimationsScript(host: SceneNode) {
  const runtimeScript = getEngine()
    .getScriptObjects<any>(host)
    .some(
      (item) =>
        String(item?.__editorPluginType ?? "").trim() === "externalAnimations",
    );
  if (runtimeScript) {
    return true;
  }
  const attachments = getScriptAttachments(host);
  if (
    attachments.some(
      (item) =>
        String((item?.config as any)?.__editorPluginType ?? "").trim() ===
          "externalAnimations" || isExternalAnimationsScriptPath(item?.script),
    )
  ) {
    return true;
  }
  const directConfig = (host as SceneNodeWithScriptAttachments).scriptConfig;
  return (
    String((directConfig as any)?.__editorPluginType ?? "").trim() ===
      "externalAnimations" ||
    isExternalAnimationsScriptPath(
      (host as SceneNodeWithScriptAttachments).script,
    )
  );
}

function isSkeletonOwnedBySubtree(root: SceneNode, skeleton: SkinBinding) {
  const joints = skeleton.rig.joints;
  return (
    joints.length > 0 && joints.every((joint) => isNodeInSubtree(root, joint))
  );
}

function selectMappedHostSkeleton(
  candidates: SkinBinding[],
  outfitHost: SceneNode,
  uses: SkinnedMeshUse[],
  sourceLabel: string,
): HostSkeletonResolution {
  const eligible = [
    ...new Set(
      candidates.filter(
        (candidate) => !isSkeletonOwnedBySubtree(outfitHost, candidate),
      ),
    ),
  ];
  if (eligible.length === 0) {
    return {
      skeleton: null,
      error: `${sourceLabel} has no skeleton outside this outfit part.`,
    };
  }
  if (eligible.length === 1) {
    return { skeleton: eligible[0], error: "" };
  }

  const scored = eligible
    .map((skeleton) => {
      let sharedJointCount = 0;
      let missingJointCount = 0;
      for (const use of uses) {
        const mapping = getJointMapping(use.skeleton, skeleton);
        sharedJointCount += mapping.jointMap.size;
        missingJointCount += mapping.missingJointNames.length;
      }
      return { skeleton, sharedJointCount, missingJointCount };
    })
    .filter((item) => item.missingJointCount === 0)
    .sort((a, b) => b.sharedJointCount - a.sharedJointCount);
  if (scored.length === 0) {
    return {
      skeleton: null,
      error: `${sourceLabel} has no skeleton compatible with this outfit part.`,
    };
  }
  const best = scored[0];
  const tied = scored.filter(
    (item) => item.sharedJointCount === best.sharedJointCount,
  );
  if (tied.length > 1) {
    return {
      skeleton: null,
      error: `${sourceLabel} skeleton is ambiguous (${tied.length} equally compatible candidates).`,
    };
  }
  return { skeleton: best.skeleton, error: "" };
}

function resolveHostSkeleton(
  root: SceneNode,
  outfitHost: SceneNode,
  uses: SkinnedMeshUse[],
  preferredSkeletonId: string,
): HostSkeletonResolution {
  const preferred = String(preferredSkeletonId ?? "").trim();
  if (preferred) {
    const skeleton = root.findSkeletonById(preferred);
    if (skeleton) {
      return { skeleton, error: "" };
    }
    return {
      skeleton: null,
      error: `Wardrobe Host skeleton '${preferred}' was not found.`,
    };
  }

  const animationHosts: SceneNode[] = [];
  root.iterate((node) => {
    if (hasExternalAnimationsScript(node)) {
      animationHosts.push(node);
    }
    return false;
  });
  if (animationHosts.length > 0) {
    const animationSkeletons = animationHosts.flatMap((node) =>
      collectDirectSkeletonInstances(node),
    );
    const resolved = selectMappedHostSkeleton(
      animationSkeletons,
      outfitHost,
      uses,
      "External Animations host",
    );
    if (resolved.skeleton || animationSkeletons.length > 0) {
      return resolved;
    }
  }

  return selectMappedHostSkeleton(
    collectSkeletonInstances(root),
    outfitHost,
    uses,
    "Wardrobe Host",
  );
}

function resolveWardrobeInstanceRoot(
  node: SceneNode | null,
  wardrobeHost: SceneNode | null,
) {
  if (!node) {
    return null;
  }
  if (!wardrobeHost) {
    return node;
  }
  let current: SceneNode | null = node;
  let candidate: SceneNode | null = node;
  while (current && current !== wardrobeHost) {
    candidate = current;
    if (current.parent === wardrobeHost) {
      return current;
    }
    current = current.parent;
  }
  return candidate;
}

function shouldSlotsConflict(
  slotId: string,
  slotConfig: any,
  exclusiveWithCsv: unknown,
  allowMultiple: boolean,
  otherSlot: string,
  otherSlotConfig: any,
  otherExclusiveWithCsv: unknown,
  otherAllowMultiple: boolean,
) {
  if (!slotId || !otherSlot) {
    return false;
  }
  const currentAllowsMultiple =
    allowMultiple === true || slotConfig?.allowMultiple === true;
  const currentExclusiveWith = [
    ...normalizeCsvList(slotConfig?.exclusiveWithCsv),
    ...normalizeCsvList(exclusiveWithCsv),
  ];
  const otherAllowsMultiple =
    otherAllowMultiple === true || otherSlotConfig?.allowMultiple === true;
  const otherExclusiveWith = [
    ...normalizeCsvList(otherSlotConfig?.exclusiveWithCsv),
    ...normalizeCsvList(otherExclusiveWithCsv),
  ];
  return (
    (!currentAllowsMultiple &&
      !otherAllowsMultiple &&
      normalizeSlotId(otherSlot) === normalizeSlotId(slotId)) ||
    currentExclusiveWith.some(
      (value) => normalizeSlotId(value) === normalizeSlotId(otherSlot),
    ) ||
    otherExclusiveWith.some(
      (value) => normalizeSlotId(value) === normalizeSlotId(slotId),
    )
  );
}

function normalizeSlotId(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function findSlotConfig(slots: any[], slotId: string) {
  const normalizedTarget = normalizeSlotId(slotId);
  return (
    slots.find(
      (entry: any) => normalizeSlotId(entry?.id) === normalizedTarget,
    ) ?? null
  );
}

function iterateNodeSelfAndDescendants(
  root: SceneNode,
  visitor: (node: SceneNode) => void,
) {
  visitor(root);
  root.iterate((node) => {
    if (node !== root) {
      visitor(node);
    }
    return false;
  });
}

type NodePathSegment = {
  name: string;
  sameNameIndex: number;
};

function parseNodePath(value: unknown): NodePathSegment[] | null {
  try {
    const parsed = JSON.parse(String(value ?? ""));
    if (!Array.isArray(parsed)) {
      return null;
    }
    return parsed
      .map((item) => ({
        name: String(item?.name ?? ""),
        sameNameIndex: Math.max(
          0,
          Math.floor(Number(item?.sameNameIndex) || 0),
        ),
      }))
      .filter((item) => !!item.name);
  } catch {
    return null;
  }
}

function resolveNodePath(root: SceneNode, value: unknown) {
  const serializedPath = String(value ?? "").trim();
  if (!serializedPath) {
    return null;
  }
  const path = parseNodePath(serializedPath);
  if (!path) {
    return null;
  }
  let current: SceneNode | null = root;
  for (const segment of path) {
    const matches = current.children.filter(
      (child) => child.name === segment.name,
    );
    current = matches[segment.sameNameIndex] ?? null;
    if (!current) {
      return null;
    }
  }
  return current;
}

function findUniqueNodeByName(
  root: SceneNode,
  name: unknown,
  acceptNode?: (node: SceneNode) => boolean,
) {
  const targetName = String(name ?? "").trim();
  if (!targetName) {
    return { node: null, ambiguous: false };
  }
  const exactMatches: SceneNode[] = [];
  const canonicalMatches: SceneNode[] = [];
  const canonicalTargetName = getCanonicalJointName(targetName);
  iterateNodeSelfAndDescendants(root, (node) => {
    if (acceptNode && !acceptNode(node)) {
      return;
    }
    const nodeName = String(node.name ?? "").trim();
    if (nodeName === targetName) {
      exactMatches.push(node);
    } else if (
      canonicalTargetName &&
      getCanonicalJointName(nodeName) === canonicalTargetName
    ) {
      canonicalMatches.push(node);
    }
  });
  const matches = exactMatches.length > 0 ? exactMatches : canonicalMatches;
  return {
    node: matches.length === 1 ? matches[0] : null,
    ambiguous: matches.length > 1,
  };
}

function isNodeInSubtree(root: SceneNode, node: SceneNode) {
  return node === root || root.isParentOf(node);
}

function isNativeRigNode(root: SceneNode, node: SceneNode) {
  let current: SceneNode | null = node;
  while (current) {
    if (
      outfitGraftedNodes.has(current) ||
      findScriptConfig(current, "outfitPart", isOutfitPartScriptPath) ||
      getScriptAttachments(current).some((item) =>
        isOutfitPartScriptPath(item.script),
      ) ||
      isOutfitPartScriptPath((current as SceneNodeWithScriptAttachments).script) ||
      getEngine().getScriptObjects<any>(current).some(
        (script) => (script?.instance ?? script)?.__editorPluginType === "outfitPart",
      )
    ) {
      return false;
    }
    if (current === root) {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function collectSkinnedMeshes(root: SceneNode): SkinnedMeshUse[] {
  const skeletons = collectSkeletons(root);
  if (skeletons.length === 0) {
    return [];
  }
  const meshUses = new Map<SkinBinding, MeshLike[]>();
  iterateNodeSelfAndDescendants(root, (node) => {
    if (!node.isMesh()) {
      return;
    }
    const mesh = node as MeshLike;
    const skeleton =
      skeletons.find(
        (item) => item.persistentId === String(mesh.skinBindingName ?? ""),
      ) ?? (skeletons.length === 1 ? skeletons[0] : null);
    if (skeleton) {
      const meshes = meshUses.get(skeleton) ?? [];
      meshes.push(mesh);
      meshUses.set(skeleton, meshes);
    }
  });
  return [...meshUses.entries()].map(([skeleton, meshes]) => ({
    skeleton,
    meshes,
  }));
}

function collectOutfitConflictCandidates(wardrobeHost: SceneNode) {
  const candidates: OutfitConflictCandidate[] = [];
  wardrobeHost.iterate((node) => {
    const runtimeScript = getEngine()
      .getScriptObjects<any>(node)
      .find(
        (item) =>
          String(item?.__editorPluginType ?? "").trim() === "outfitPart",
      );
    if (runtimeScript) {
      candidates.push({
        node,
        slot: String(runtimeScript.slot ?? "").trim(),
        exclusiveWithCsv: String(runtimeScript.exclusiveWithCsv ?? ""),
        allowMultiple: runtimeScript.allowMultiple === true,
        script: runtimeScript,
      });
      return false;
    }
    const attachments = getScriptAttachments(node);
    const attachment = attachments.find(
      (item) =>
        String((item?.config as any)?.__editorPluginType ?? "").trim() ===
          "outfitPart" || isOutfitPartScriptPath(item?.script),
    );
    const config =
      attachment?.config &&
      typeof attachment.config === "object" &&
      !Array.isArray(attachment.config)
        ? attachment.config
        : findScriptConfig(node, "outfitPart", isOutfitPartScriptPath);
    if (config) {
      candidates.push({
        node,
        slot: String((config as any).slot ?? "").trim(),
        exclusiveWithCsv: String((config as any).exclusiveWithCsv ?? ""),
        allowMultiple: (config as any).allowMultiple === true,
        script: null,
      });
    }
    return false;
  });
  return candidates;
}

function getJointMapping(
  sourceSkeleton: SkinBinding,
  targetSkeleton: SkinBinding,
) {
  const targetRigJoints = targetSkeleton.rig.joints;
  const targetByExactName = buildUniqueJointMap(targetRigJoints, (joint) =>
    String(joint.name ?? "").trim(),
  );
  const targetByCanonicalName = buildUniqueJointMap(targetRigJoints, (joint) =>
    getCanonicalJointName(joint.name),
  );
  const sourceRigJoints = sourceSkeleton.rig.joints;
  const sourceRigJointSet = new Set(sourceRigJoints);
  const candidateBySource = new Map<SceneNode, SceneNode>();
  const candidatePriorityBySource = new Map<SceneNode, number>();
  const ambiguousSourceJoints = new Set<SceneNode>();

  for (const sourceJoint of sourceRigJoints) {
    const exactName = String(sourceJoint.name ?? "").trim();
    if (exactName && targetByExactName.has(exactName)) {
      const exactMatch = targetByExactName.get(exactName);
      if (exactMatch) {
        candidateBySource.set(sourceJoint, exactMatch);
        candidatePriorityBySource.set(sourceJoint, 3);
      } else {
        ambiguousSourceJoints.add(sourceJoint);
      }
      continue;
    }
    const canonicalName = getCanonicalJointName(sourceJoint.name);
    if (canonicalName && targetByCanonicalName.has(canonicalName)) {
      const canonicalMatch = targetByCanonicalName.get(canonicalName);
      if (canonicalMatch) {
        candidateBySource.set(sourceJoint, canonicalMatch);
        candidatePriorityBySource.set(sourceJoint, 1);
      } else {
        ambiguousSourceJoints.add(sourceJoint);
      }
    }
  }

  const sourceHumanoid = sourceSkeleton.rig.humanoidJointMapping;
  const targetHumanoid = targetSkeleton.rig.humanoidJointMapping;
  const sourceHumanoidJoints = new Set<SceneNode>();
  const addHumanoidPair = (
    sourceJoint: SceneNode | undefined,
    targetJoint: SceneNode | undefined,
  ) => {
    if (!sourceJoint) {
      return;
    }
    sourceHumanoidJoints.add(sourceJoint);
    if (targetJoint && !candidateBySource.has(sourceJoint)) {
      candidateBySource.set(sourceJoint, targetJoint);
      candidatePriorityBySource.set(sourceJoint, 2);
    }
  };
  if (sourceHumanoid) {
    for (const joint of Object.values(HumanoidBodyRig)) {
      addHumanoidPair(sourceHumanoid.body[joint], targetHumanoid?.body[joint]);
    }
    for (const joint of Object.values(HumanoidHandRig)) {
      const leftTarget =
        targetHumanoid?.leftHand?.[joint] ??
        targetByCanonicalName.get(getMetaHumanHandJointName("left", joint)) ??
        undefined;
      const rightTarget =
        targetHumanoid?.rightHand?.[joint] ??
        targetByCanonicalName.get(getMetaHumanHandJointName("right", joint)) ??
        undefined;
      addHumanoidPair(
        sourceHumanoid.leftHand?.[joint],
        leftTarget ?? undefined,
      );
      addHumanoidPair(
        sourceHumanoid.rightHand?.[joint],
        rightTarget ?? undefined,
      );
    }
  }

  const sourcesByTarget = new Map<SceneNode, SceneNode[]>();
  for (const [sourceJoint, targetJoint] of candidateBySource) {
    const sources = sourcesByTarget.get(targetJoint) ?? [];
    sources.push(sourceJoint);
    sourcesByTarget.set(targetJoint, sources);
  }
  for (const sources of sourcesByTarget.values()) {
    if (sources.length <= 1) {
      continue;
    }
    const highestPriority = Math.max(
      ...sources.map((source) => candidatePriorityBySource.get(source) ?? 0),
    );
    const preferredSources = sources.filter(
      (source) =>
        (candidatePriorityBySource.get(source) ?? 0) === highestPriority,
    );
    if (preferredSources.length === 1) {
      const preferred = preferredSources[0];
      for (const sourceJoint of sources) {
        if (sourceJoint !== preferred) {
          candidateBySource.delete(sourceJoint);
          candidatePriorityBySource.delete(sourceJoint);
          sourceHumanoidJoints.delete(sourceJoint);
        }
      }
      continue;
    }
    for (const sourceJoint of sources) {
      candidateBySource.delete(sourceJoint);
      candidatePriorityBySource.delete(sourceJoint);
      ambiguousSourceJoints.add(sourceJoint);
    }
  }

  const findMatchedAncestor = (joint: SceneNode) => {
    let current = joint.parent;
    while (current) {
      if (ambiguousSourceJoints.has(current)) {
        return null;
      }
      const targetJoint = candidateBySource.get(current);
      if (targetJoint) {
        return { sourceJoint: current, targetJoint };
      }
      current = current.parent;
    }
    return null;
  };

  // Any unmatched rig joint below a safely matched ancestor is an outfit-only
  // extension. Keeping the complete branch also preserves terminal physics
  // joints that are not referenced directly by the mesh skin palette.
  const extraJointSet = new Set<SceneNode>();
  for (const joint of sourceRigJoints) {
    if (
      !candidateBySource.has(joint) &&
      !ambiguousSourceJoints.has(joint) &&
      !sourceHumanoidJoints.has(joint) &&
      findMatchedAncestor(joint)
    ) {
      extraJointSet.add(joint);
    }
  }

  const mappedJoints: SceneNode[] = [];
  const missingJointNames: string[] = [];
  for (const sourceJoint of sourceSkeleton.joints) {
    const targetJoint = candidateBySource.get(sourceJoint);
    if (targetJoint) {
      mappedJoints.push(targetJoint);
    } else if (
      sourceRigJointSet.has(sourceJoint) &&
      extraJointSet.has(sourceJoint)
    ) {
      mappedJoints.push(sourceJoint);
    } else {
      missingJointNames.push(
        String(sourceJoint.name ?? "").trim() || "<unnamed>",
      );
    }
  }
  for (const sourceJoint of sourceHumanoidJoints) {
    if (
      !candidateBySource.has(sourceJoint) &&
      !extraJointSet.has(sourceJoint)
    ) {
      missingJointNames.push(
        String(sourceJoint.name ?? "").trim() || "<unnamed>",
      );
    }
  }

  const sourceBindWorld = computeBindWorldMatrices(sourceSkeleton.rig);
  const targetBindWorld = computeBindWorldMatrices(targetSkeleton.rig);
  const grafts: RebindJointGraftPlan[] = [];
  for (const joint of extraJointSet) {
    if (joint.parent && extraJointSet.has(joint.parent)) {
      continue;
    }
    const anchor = findMatchedAncestor(joint);
    if (!anchor) {
      continue;
    }
    const sourceJointBind =
      sourceBindWorld.get(joint) ?? new Matrix4x4(joint.worldMatrix);
    const targetParentBind =
      targetBindWorld.get(anchor.targetJoint) ??
      new Matrix4x4(anchor.targetJoint.worldMatrix);
    grafts.push({
      sourceRig: sourceSkeleton.rig,
      joint,
      targetParent: anchor.targetJoint,
      bindLocalMatrix: Matrix4x4.multiply(
        Matrix4x4.invertAffine(targetParentBind),
        sourceJointBind,
      ),
    });
  }

  const attachmentGrafts: RebindAttachmentGraftPlan[] = [];
  for (const [sourceJoint, targetJoint] of candidateBySource) {
    const sourceParentBind =
      sourceBindWorld.get(sourceJoint) ??
      new Matrix4x4(sourceJoint.worldMatrix);
    const targetParentBind =
      targetBindWorld.get(targetJoint) ??
      new Matrix4x4(targetJoint.worldMatrix);
    for (const child of sourceJoint.children) {
      const meta = (child as any)?.metaData;
      const collider = meta?.sceneCollider ?? meta?.springCollider;
      if (!collider || typeof collider !== "object") {
        continue;
      }
      const sourceAttachmentBind = Matrix4x4.multiply(
        sourceParentBind,
        child.localMatrix,
      );
      attachmentGrafts.push({
        node: child,
        targetParent: targetJoint,
        bindLocalMatrix: Matrix4x4.multiply(
          Matrix4x4.invertAffine(targetParentBind),
          sourceAttachmentBind,
        ),
      });
    }
  }

  return {
    mappedJoints,
    jointMap: candidateBySource,
    missingJointNames: [...new Set(missingJointNames)],
    grafts,
    attachmentGrafts,
    extraJoints: [...extraJointSet],
    extraJointNames: [
      ...new Set(
        [...extraJointSet].map(
          (joint) => String(joint.name ?? "").trim() || "<unnamed>",
        ),
      ),
    ],
  };
}

function summarizeNames(names: string[], limit = 6) {
  if (names.length <= limit) {
    return names.join(", ");
  }
  return `${names.slice(0, limit).join(", ")} ... (+${names.length - limit})`;
}

function getRigNodeBindPose(rig: SkeletonRig, node: SceneNode) {
  return (
    rig.getBindPoseForJoint(node) ??
    (node === rig.rootJoint
      ? rig.rootBindPose
      : {
          position: node.position,
          rotation: node.rotation,
          scale: node.scale,
        })
  );
}

function getJointRestLocalMatrix(rig: SkeletonRig, joint: SceneNode) {
  const bindPose = getRigNodeBindPose(rig, joint);
  return Matrix4x4.compose(
    bindPose.scale,
    bindPose.rotation,
    bindPose.position,
  );
}

function normalizeTransformVector(
  value: unknown,
  fallback: [number, number, number],
) {
  const source = Array.isArray(value) ? value : [];
  return fallback.map((fallbackValue, index) => {
    const numericValue = Number(source[index]);
    return Number.isFinite(numericValue) ? numericValue : fallbackValue;
  }) as [number, number, number];
}

function createJointTransformAdjustment(data: JointTransformOverrideData) {
  const position = normalizeTransformVector(data.position, [0, 0, 0]);
  const rotation = normalizeTransformVector(data.rotation, [0, 0, 0]);
  const scale = normalizeTransformVector(data.scale, [1, 1, 1]);
  return Matrix4x4.compose(
    new Vector3(scale[0], scale[1], scale[2]),
    Quaternion.fromEulerAngle(
      (rotation[0] * Math.PI) / 180,
      (rotation[1] * Math.PI) / 180,
      (rotation[2] * Math.PI) / 180,
    ),
    new Vector3(position[0], position[1], position[2]),
  );
}

function isIdentityJointTransform(data: JointTransformOverrideData) {
  const position = normalizeTransformVector(data.position, [0, 0, 0]);
  const rotation = normalizeTransformVector(data.rotation, [0, 0, 0]);
  const scale = normalizeTransformVector(data.scale, [1, 1, 1]);
  return (
    position.every((value) => Math.abs(value) <= 1e-8) &&
    rotation.every((value) => Math.abs(value) <= 1e-8) &&
    scale.every((value) => Math.abs(value - 1) <= 1e-8)
  );
}

function computeBindWorldMatrices(rig: SkeletonRig) {
  const cache = new Map<SceneNode, Matrix4x4>();
  const jointSet = new Set(rig.joints);
  const compute = (node: SceneNode): Matrix4x4 => {
    const cached = cache.get(node);
    if (cached) {
      return cached;
    }
    const bindPose = getRigNodeBindPose(rig, node);
    const local = Matrix4x4.compose(
      bindPose.scale,
      bindPose.rotation,
      bindPose.position,
    );
    const parent = node.parent;
    const world =
      parent && (jointSet.has(parent) || parent === rig.rootJoint)
        ? Matrix4x4.multiply(compute(parent), local)
        : parent
          ? Matrix4x4.multiply(parent.worldMatrix, local)
          : local;
    cache.set(node, world);
    return world;
  };
  for (const joint of rig.joints) {
    compute(joint);
  }
  if (rig.rootJoint) {
    compute(rig.rootJoint);
  }
  return cache;
}

function computeNodeBindWorldMatrix(node: SceneNode, rig: SkeletonRig) {
  const bindWorld = computeBindWorldMatrices(rig);
  const cached = bindWorld.get(node);
  if (cached) {
    return cached;
  }
  const rigRoot = rig.rootJoint;
  if (!rigRoot || !isNodeInSubtree(rigRoot, node)) {
    return new Matrix4x4(node.worldMatrix);
  }
  const chain: SceneNode[] = [];
  let current: SceneNode | null = node;
  while (current && !bindWorld.has(current)) {
    chain.unshift(current);
    current = current.parent;
  }
  let world = current
    ? new Matrix4x4(bindWorld.get(current) ?? current.worldMatrix)
    : new Matrix4x4();
  for (const item of chain) {
    world = Matrix4x4.multiply(world, item.localMatrix);
  }
  return world;
}

function withoutScale(matrix: Matrix4x4) {
  const rotation = Quaternion.identity();
  const position = new Vector3();
  matrix.decompose(new Vector3(), rotation, position);
  return Matrix4x4.compose(Vector3.one(), rotation, position);
}

function createSelectiveAttachOffset(
  sourceBindWorld: Matrix4x4,
  targetBindWorld: Matrix4x4,
  maintainPosition: boolean,
  maintainRotation: boolean,
  maintainScale: boolean,
) {
  const fullOffset = Matrix4x4.multiply(
    Matrix4x4.invertAffine(targetBindWorld),
    sourceBindWorld,
  );
  const offsetScale = new Vector3();
  const offsetRotation = Quaternion.identity();
  const offsetPosition = new Vector3();
  fullOffset.decompose(offsetScale, offsetRotation, offsetPosition);
  return Matrix4x4.compose(
    maintainScale ? offsetScale : Vector3.one(),
    maintainRotation ? offsetRotation : Quaternion.identity(),
    maintainPosition ? offsetPosition : new Vector3(),
  );
}

function createInverseBindMatrices(
  sourceSkeleton: SkinBinding,
  targetSkeleton: SkinBinding,
  targetJoints: SceneNode[],
  grafts: RebindJointGraftPlan[] = [],
  sourceBindWorldOverride?: Map<SceneNode, Matrix4x4>,
) {
  // Extra joints are grafted before the binding is created. Keep using the
  // source hierarchy's bind pose captured before that mutation; otherwise the
  // grafted parent falls back to its current target animation world matrix.
  const sourceBindWorld =
    sourceBindWorldOverride ?? computeBindWorldMatrices(sourceSkeleton.rig);
  const targetBindWorld = computeBindWorldMatrices(targetSkeleton.rig);
  const graftByJoint = new Map(grafts.map((graft) => [graft.joint, graft]));
  const sourceRigJointSet = new Set(sourceSkeleton.rig.joints);
  const computeTargetJointBind = (joint: SceneNode): Matrix4x4 => {
    const cached = targetBindWorld.get(joint);
    if (cached) {
      return cached;
    }
    const graft = graftByJoint.get(joint);
    const local = graft
      ? graft.bindLocalMatrix
      : sourceRigJointSet.has(joint)
        ? getJointRestLocalMatrix(sourceSkeleton.rig, joint)
        : joint.localMatrix;
    // Editor baking captures the graft before mutating the scene hierarchy.
    // Evaluate the joint under its planned target parent so the baked inverse
    // bind matrix matches the hierarchy later created in the derived Prefab.
    const parent = graft?.targetParent ?? joint.parent;
    const world = parent
      ? Matrix4x4.multiply(computeTargetJointBind(parent), local)
      : new Matrix4x4(local);
    targetBindWorld.set(joint, world);
    return world;
  };
  const sourceInverseBindMatrices = ((sourceSkeleton as any)
    .inverseBindMatrices ?? []) as Matrix4x4[];
  return sourceInverseBindMatrices.map((sourceInverseBind, index) => {
    const sourceJoint = sourceSkeleton.joints[index];
    const targetJoint = targetJoints[index];
    const sourceJointBind =
      sourceBindWorld.get(sourceJoint) ?? sourceJoint.worldMatrix;
    const targetJointBind = computeTargetJointBind(targetJoint);
    const sourceFinalBind = Matrix4x4.multiply(
      sourceJointBind,
      sourceInverseBind,
    );
    return Matrix4x4.multiply(
      Matrix4x4.invertAffine(targetJointBind),
      sourceFinalBind,
    );
  });
}

function matrixToNumberArray(matrix: Matrix4x4) {
  return Array.from(matrix as unknown as ArrayLike<number>);
}

function computeRigSignature(skeleton: SkinBinding) {
  let hash = 2166136261;
  const names = skeleton.rig.joints
    .map((joint) => String(joint.name ?? "").trim())
    .filter(Boolean)
    .sort();
  for (const value of names.join("\n")) {
    hash ^= value.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return `rig1-${names.length}-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

function selectEditorTargetSkeleton(
  rigRoot: SceneNode,
  outfitRoot: SceneNode,
  sourceMeshes: readonly Mesh[],
) {
  const candidates = collectSkeletonInstances(rigRoot).filter(
    (skeleton) =>
      rigRoot === outfitRoot || !isSkeletonOwnedBySubtree(outfitRoot, skeleton),
  );
  if (candidates.length === 0) {
    throw new Error("The selected main Rig Prefab has no usable skeleton.");
  }

  const sourceBindingCount = new Map<string, number>();
  for (const mesh of sourceMeshes) {
    const bindingId = String((mesh as MeshLike).skinBindingName ?? "").trim();
    if (bindingId) {
      sourceBindingCount.set(
        bindingId,
        (sourceBindingCount.get(bindingId) ?? 0) + 1,
      );
    }
  }
  const sourceUsesMetaHumanHead = candidates.some(
    (skeleton) =>
      (sourceBindingCount.get(skeleton.persistentId) ?? 0) > 0 &&
      skeleton.rig.joints.some((joint) =>
        String(joint.name ?? "").startsWith("MHHead:"),
      ),
  );
  if (sourceUsesMetaHumanHead) {
    const bodyCandidates = candidates
      .map((skeleton) => ({
        skeleton,
        count: skeleton.rig.joints.reduce(
          (total, joint) =>
            total + (String(joint.name ?? "").startsWith("MHBody:") ? 1 : 0),
          0,
        ),
      }))
      .filter((item) => item.count > 0)
      .sort((left, right) => right.count - left.count);
    if (
      bodyCandidates.length > 0 &&
      (bodyCandidates.length === 1 ||
        bodyCandidates[0].count > bodyCandidates[1].count)
    ) {
      return bodyCandidates[0].skeleton;
    }
  }

  const boundCandidates = candidates
    .map((skeleton) => ({
      skeleton,
      count: sourceBindingCount.get(skeleton.persistentId) ?? 0,
    }))
    .filter((item) => item.count > 0)
    .sort((left, right) => right.count - left.count);
  if (
    boundCandidates.length > 0 &&
    (boundCandidates.length === 1 ||
      boundCandidates[0].count > boundCandidates[1].count)
  ) {
    return boundCandidates[0].skeleton;
  }
  if (candidates.length === 1) {
    return candidates[0];
  }

  const humanoidCandidates = candidates.filter(
    (skeleton) => !!skeleton.rig.humanoidJointMapping,
  );
  const ranked = (
    humanoidCandidates.length > 0 ? humanoidCandidates : candidates
  ).sort((left, right) => right.rig.joints.length - left.rig.joints.length);
  if (
    ranked.length > 1 &&
    ranked[0].rig.joints.length === ranked[1].rig.joints.length
  ) {
    throw new Error(
      "The selected main Rig Prefab has multiple ambiguous skeletons. Select source weight meshes bound to the intended main rig.",
    );
  }
  return ranked[0];
}

export type EditorBakedSkinBindingOptions = {
  targetMeshes?: readonly Mesh[];
  sourceMeshes?: readonly Mesh[];
  includeExistingSkinnedMeshes?: boolean;
};

/** Editor-only helper used by Wardrobe Tool to capture the runtime fast-path data. */
export function createEditorBakedSkinBindingPlans(
  rigRoot: SceneNode,
  outfitRoot: SceneNode,
  options: EditorBakedSkinBindingOptions = {},
) {
  const sourceMeshes = [...new Set(options.sourceMeshes ?? [])];
  const targetSkeleton = selectEditorTargetSkeleton(
    rigRoot,
    outfitRoot,
    sourceMeshes,
  );
  const targetRigSignature = computeRigSignature(targetSkeleton);
  const targetJointSet = new Set(targetSkeleton.rig.joints);
  const sourceUses = collectSkinnedMeshes(outfitRoot);
  const sourceUseByMesh = new Map<Mesh, SkinnedMeshUse>();
  for (const use of sourceUses) {
    for (const mesh of use.meshes) {
      const bindingId = String(mesh.skinBindingName ?? "").trim();
      if (bindingId !== use.skeleton.persistentId) {
        continue;
      }
      sourceUseByMesh.set(mesh as Mesh, use);
    }
  }

  const requestedMeshes = options.targetMeshes
    ? [...new Set(options.targetMeshes)]
    : [...sourceUseByMesh.keys()];
  if (options.includeExistingSkinnedMeshes) {
    for (const mesh of sourceUseByMesh.keys()) {
      if (!requestedMeshes.includes(mesh)) {
        requestedMeshes.push(mesh);
      }
    }
  }
  for (const mesh of requestedMeshes) {
    if (!isNodeInSubtree(outfitRoot, mesh)) {
      throw new Error(
        `Target mesh '${mesh.name || mesh.persistentId}' is outside the selected destination Prefab.`,
      );
    }
  }

  const plans: EditorBakedSkinBindingPlan[] = [];
  const capturedSourceMappings = new Set<SkinBinding>();
  for (const mesh of requestedMeshes) {
    const use = sourceUseByMesh.get(mesh) ?? null;
    const refs: EditorBakedSkinJointRef[] = [];
    const matrices: Matrix4x4[] = [];
    const grafts: EditorBakedSkinGraft[] = [];
    const localRigNodes: Array<{ nodeId: string; nodeName: string }> = [];
    const sourceJointMappings: EditorBakedSkinBindingData["sourceJointMappings"] =
      [];
    if (use) {
      const mapping = getJointMapping(use.skeleton, targetSkeleton);
      if (mapping.missingJointNames.length > 0) {
        throw new Error(
          `Mesh ${mesh.name || mesh.persistentId} has unmapped joints: ${summarizeNames(mapping.missingJointNames)}`,
        );
      }
      const mappedMatrices = createInverseBindMatrices(
        use.skeleton,
        targetSkeleton,
        mapping.mappedJoints,
        mapping.grafts,
      );
      for (let i = 0; i < mapping.mappedJoints.length; i++) {
        const joint = mapping.mappedJoints[i];
        refs.push(
          targetJointSet.has(joint)
            ? { kind: "target", name: String(joint.name ?? "").trim() }
            : {
                kind: "local",
                nodeId: joint.persistentId,
                nodeName: String(joint.name ?? "").trim(),
              },
        );
        matrices.push(mappedMatrices[i]);
      }
      for (const graft of [...mapping.grafts, ...mapping.attachmentGrafts]) {
        const localNode = "joint" in graft ? graft.joint : graft.node;
        grafts.push({
          localNodeId: localNode.persistentId,
          localNodeName: String(localNode.name ?? "").trim(),
          targetParentName: String(graft.targetParent.name ?? "").trim(),
          bindLocalMatrix: matrixToNumberArray(graft.bindLocalMatrix),
        });
      }
      for (const joint of mapping.extraJoints) {
        localRigNodes.push({
          nodeId: joint.persistentId,
          nodeName: String(joint.name ?? "").trim(),
        });
      }
      if (!capturedSourceMappings.has(use.skeleton)) {
        for (const [sourceJoint, targetJoint] of mapping.jointMap) {
          sourceJointMappings.push({
            sourceNodeId: sourceJoint.persistentId,
            sourceNodeName: String(sourceJoint.name ?? "").trim(),
            targetJointName: String(targetJoint.name ?? "").trim(),
          });
        }
        capturedSourceMappings.add(use.skeleton);
      }
    }

    const targetPaletteIndexByName = new Map<string, number>();
    for (let i = 0; i < refs.length; i++) {
      const ref = refs[i];
      if (ref.kind === "target") {
        targetPaletteIndexByName.set(ref.name, i);
      }
    }
    if (refs.length !== matrices.length) {
      throw new Error(
        `Mesh ${mesh.name || mesh.persistentId} has no valid prebound palette.`,
      );
    }
    plans.push({
      mesh,
      sourceSkeleton: use?.skeleton ?? null,
      targetSkeleton,
      targetPaletteIndexByName,
      data: {
        version: 1,
        meshId: mesh.persistentId,
        meshName: String(mesh.name ?? ""),
        targetRigSignature,
        joints: refs,
        inverseBindMatrices: matrices.map(matrixToNumberArray),
        grafts,
        localRigNodes,
        sourceJointMappings,
      },
    });
  }
  if (plans.length === 0) {
    throw new Error("The selected destination Prefab has no bindable meshes.");
  }
  return { targetSkeleton, targetRigSignature, plans };
}

export function ensureEditorBakedTargetJoint(
  plan: EditorBakedSkinBindingPlan,
  name: string,
) {
  const normalizedName = String(name ?? "").trim();
  const existing = plan.targetPaletteIndexByName.get(normalizedName);
  if (existing !== undefined) {
    return existing;
  }
  const matches = plan.targetSkeleton.rig.joints.filter(
    (joint) => String(joint.name ?? "").trim() === normalizedName,
  );
  if (matches.length !== 1) {
    return -1;
  }
  const index = plan.data.joints.length;
  plan.data.joints.push({ kind: "target", name: normalizedName });
  plan.data.inverseBindMatrices.push(
    createEditorTargetInverseBindMatrix(plan, matches[0]),
  );
  plan.targetPaletteIndexByName.set(normalizedName, index);
  return index;
}

function createEditorTargetInverseBindMatrix(
  plan: EditorBakedSkinBindingPlan,
  joint: SceneNode,
) {
  let targetBindWorld = editorTargetBindWorldCache.get(plan.targetSkeleton);
  if (!targetBindWorld) {
    targetBindWorld = computeBindWorldMatrices(plan.targetSkeleton.rig);
    editorTargetBindWorldCache.set(plan.targetSkeleton, targetBindWorld);
  }
  const jointBindWorld =
    targetBindWorld.get(joint) ?? new Matrix4x4(joint.worldMatrix);
  const inverseJointBind = Matrix4x4.invertAffine(jointBindWorld);
  if (plan.sourceSkeleton) {
    return matrixToNumberArray(inverseJointBind);
  }
  // Unskinned vertices are authored in mesh-local space. Preserve the mesh's
  // bind transform when introducing skinning so non-unit import nodes do not
  // get canceled by the renderer's mesh inverse-world transform.
  return matrixToNumberArray(
    Matrix4x4.multiply(inverseJointBind, new Matrix4x4(plan.mesh.worldMatrix)),
  );
}

function createPreviewSupersetRig(
  targetRig: SkeletonRig,
  sourceRig: SkeletonRig,
  extraJoints: SceneNode[],
  grafts: RebindJointGraftPlan[],
) {
  const graftByJoint = new Map(grafts.map((graft) => [graft.joint, graft]));
  const joints = [...targetRig.joints, ...extraJoints];
  const currentLocalMatrices = joints.map(
    (joint) => new Matrix4x4(joint.localMatrix),
  );
  const bindPose = [
    ...targetRig.bindPose.map((pose) => ({
      position: pose.position.clone(),
      rotation: pose.rotation.clone(),
      scale: pose.scale.clone(),
    })),
    ...extraJoints.map((joint) => {
      const graft = graftByJoint.get(joint);
      if (!graft) {
        const pose = getRigNodeBindPose(sourceRig, joint);
        return {
          position: pose.position.clone(),
          rotation: pose.rotation.clone(),
          scale: pose.scale.clone(),
        };
      }
      const position = new Vector3();
      const rotation = Quaternion.identity();
      const scale = new Vector3();
      graft.bindLocalMatrix.decompose(scale, rotation, position);
      return { position, rotation, scale };
    }),
  ];
  const rig = new SkeletonRig(joints, bindPose, {
    rootJoint: targetRig.rootJoint,
    rootBindPose: {
      position: targetRig.rootBindPose.position.clone(),
      rotation: targetRig.rootBindPose.rotation.clone(),
      scale: targetRig.rootBindPose.scale.clone(),
    },
  });
  for (let i = 0; i < joints.length; i++) {
    joints[i].localMatrix = currentLocalMatrices[i];
  }
  return rig;
}

function removeSkeletonRefs(
  refs: DRef<SkinBinding>[],
  predicate: (item: SkinBinding) => boolean,
) {
  for (let i = refs.length - 1; i >= 0; i--) {
    const item = refs[i].get();
    if (item && predicate(item)) {
      refs[i].dispose();
      refs.splice(i, 1);
    }
  }
}

function removeRigRefs(
  refs: DRef<SkeletonRig>[],
  predicate: (item: SkeletonRig) => boolean,
) {
  for (let i = refs.length - 1; i >= 0; i--) {
    const item = refs[i].get();
    if (item && predicate(item)) {
      refs[i].dispose();
      refs.splice(i, 1);
    }
  }
}

export default class OutfitPartScript extends RuntimeScript<SceneNode> {
  @scriptProp({ type: "string", default: "outfitPart", hidden: true })
  __editorPluginType = "outfitPart";

  @scriptProp({
    type: "bool",
    label: "Enabled",
    group: "Outfit Part",
    default: true,
  })
  enabled = true;

  @scriptProp({
    type: "bool",
    label: "Auto Activate",
    group: "Outfit Part",
    default: true,
  })
  autoActivate = true;

  @scriptProp({
    type: "bool",
    label: "Enable Calibration",
    description:
      "Enables penetration pushback during wardrobe calibration. Hidden-triangle trimming remains controlled by its own switch.",
    group: "Calibration",
    default: true,
  })
  calibrationEnabled = true;

  @scriptProp({
    type: "string",
    label: "Layer",
    description:
      "Relative clothing layer used to decide which garments can block this mesh.",
    group: "Calibration",
    default: "auto",
    enum: {
      labels: ["Auto", "Body", "Inner", "Middle", "Outer", "Shoe"],
      values: ["auto", "body", "inner", "middle", "outer", "shoe"],
    },
  })
  calibrationLayer = "auto";

  @scriptProp({
    type: "string",
    label: "Region",
    description:
      "Body region used to limit penetration and trim checks to relevant references.",
    group: "Calibration",
    default: "auto",
    enum: {
      labels: ["Auto", "Top", "Bottom", "Full", "Feet", "Head"],
      values: ["auto", "top", "bottom", "full", "feet", "head"],
    },
  })
  calibrationRegion = "auto";

  @scriptProp({
    type: "float",
    label: "Pushback Clearance",
    description:
      "Gap preserved between pushed-back vertices and the blocking outer layer.",
    group: "Calibration",
    default: 0.002,
  })
  calibrationPushbackClearance = 0.002;

  @scriptProp({
    type: "float",
    label: "Max Pushback Distance",
    description:
      "Maximum distance a vertex may be moved inward during penetration correction.",
    group: "Calibration",
    default: 0.015,
  })
  calibrationMaxPushbackDistance = 0.015;

  @scriptProp({
    type: "float",
    label: "Penetration Tolerance",
    description:
      "Minimum penetration depth before a vertex is considered worth correcting.",
    group: "Calibration",
    default: 0.001,
  })
  calibrationPenetrationTolerance = 0.001;

  @scriptProp({
    type: "float",
    label: "Pushback Falloff",
    description:
      "How far penetration correction spreads from seed vertices to their neighbors.",
    group: "Calibration",
    default: 3,
  })
  calibrationPushbackFalloff = 3;

  @scriptProp({
    type: "bool",
    label: "Trim Hidden Triangles",
    description:
      "Remove inner-layer triangles that are stably hidden behind outer garments.",
    group: "Calibration",
    default: true,
  })
  calibrationTrimHiddenTriangles = true;

  @scriptProp({
    type: "float",
    label: "Body Search Radius",
    description:
      "Local search radius used for body nearest-surface queries and body spatial index granularity.",
    group: "Calibration",
    default: 0.03,
  })
  calibrationBodySearchRadius = 0.03;

  @scriptProp({
    type: "float",
    label: "Reference Ray Cell Size",
    description:
      "Spatial bucket size used by outer-garment blocker ray queries. Smaller values reduce per-bucket candidates, larger values reduce grid traversal steps.",
    group: "Calibration",
    default: 0.015,
  })
  calibrationReferenceRayCellSize = 0.015;

  @scriptProp({
    type: "float",
    label: "Trim Ray Extension",
    description:
      "How far body-surface trim probes search outward for stable outer blockers.",
    group: "Calibration",
    default: 0.03,
  })
  calibrationTrimRayExtension = 0.03;

  @scriptProp({
    type: "float",
    label: "Trim Inward Falloff",
    description:
      "Controls how quickly trim weights fade inward from the hidden boundary.",
    group: "Calibration",
    default: 3,
  })
  calibrationTrimInwardFalloff = 3;

  @scriptProp({
    type: "string",
    label: "Trim Edge Falloff Mode",
    description:
      "Choose whether edge protection fades by mesh rings or by continuous boundary distance.",
    group: "Calibration",
    default: "ring",
    enum: {
      labels: ["Ring", "Distance"],
      values: ["ring", "distance"],
    },
  })
  calibrationTrimEdgeFalloffMode: "ring" | "distance" = "ring";

  @scriptProp({
    type: "float",
    label: "Trim Edge Falloff",
    description:
      "Protects the hidden-region boundary by fading trim weights inward from exposed edges before triangle removal.",
    group: "Calibration",
    default: 2,
  })
  calibrationTrimEdgeFalloff = 2;

  @scriptProp({
    type: "float",
    label: "Trim Weight Threshold",
    description:
      "Minimum trim weight required before hidden vertices and triangles become removable.",
    group: "Calibration",
    default: 0.72,
  })
  calibrationTrimWeightThreshold = 0.72;

  @scriptProp({
    type: "float",
    label: "Trim Max Shell Thickness",
    description:
      "Maximum body-to-blocker shell thickness accepted by stable hidden-region sampling. Set to 0 or below to disable the limit.",
    group: "Calibration",
    default: 0,
  })
  calibrationTrimMaxShellThickness = 0;

  @scriptProp({
    type: "float",
    label: "Trim Body Depth",
    description:
      "Maximum allowed distance from the body surface for a hidden triangle to be safely removed. Set to 0 or below to disable the limit.",
    group: "Calibration",
    default: 0,
  })
  calibrationTrimBodyDepth = 0;

  @scriptProp({ type: "string", default: "", hidden: true })
  calibrationBodyBindingDataByMesh = "";

  @scriptProp({ type: "string", default: "", hidden: true })
  calibrationBodyBindingSignatureByMesh = "";

  @scriptProp({ type: "string", default: "", hidden: true })
  bakedSkinBindingDataByMesh = "";

  @scriptProp({ type: "string", default: "", hidden: true })
  bakedTargetRigSignature = "";

  @scriptProp({
    type: "string",
    label: "Slot",
    group: "Outfit Part",
    default: "default",
  })
  slot = "default";

  @scriptProp({
    type: "string",
    label: "Exclusive With",
    group: "Outfit Part",
    default: "",
  })
  exclusiveWithCsv = "";

  @scriptProp({
    type: "bool",
    label: "Allow Multiple",
    group: "Outfit Part",
    default: false,
  })
  allowMultiple = false;

  @scriptProp({
    type: "string",
    label: "Mode",
    group: "Outfit Part",
    default: "auto",
    hidden: true,
    enum: {
      labels: ["Auto", "Rebind", "Follower Rig", "Attach Socket"],
      values: ["auto", "rebind", "follower", "attach"],
    },
  })
  mode: OutfitMode = "auto";

  @scriptProp({ type: "string", default: "", hidden: true })
  attachSourceNodeId = "";

  @scriptProp({ type: "string", default: "", hidden: true })
  attachSourceNodeName = "";

  @scriptProp({ type: "string", default: "", hidden: true })
  attachSourceNodePath = "";

  @scriptProp({ type: "string", default: "", hidden: true })
  attachTargetSocketNodeId = "";

  @scriptProp({ type: "string", default: "HeadSocket", hidden: true })
  attachTargetSocketName = "HeadSocket";

  @scriptProp({ type: "string", default: "", hidden: true })
  attachTargetSocketPath = "";

  @scriptProp({ type: "bool", default: true, hidden: true })
  attachMaintainOffset = true;

  @scriptProp({ type: "bool", default: true, hidden: true })
  attachMaintainPosition = true;

  @scriptProp({ type: "bool", default: true, hidden: true })
  attachMaintainRotation = true;

  @scriptProp({ type: "bool", default: true, hidden: true })
  attachMaintainScale = true;

  @scriptProp({ type: "bool", default: false, hidden: true })
  attachInheritScale = false;

  @scriptProp({ type: "float", default: 0, hidden: true })
  attachTransformPositionX = 0;

  @scriptProp({ type: "float", default: 0, hidden: true })
  attachTransformPositionY = 0;

  @scriptProp({ type: "float", default: 0, hidden: true })
  attachTransformPositionZ = 0;

  @scriptProp({ type: "float", default: 0, hidden: true })
  attachTransformRotationX = 0;

  @scriptProp({ type: "float", default: 0, hidden: true })
  attachTransformRotationY = 0;

  @scriptProp({ type: "float", default: 0, hidden: true })
  attachTransformRotationZ = 0;

  @scriptProp({ type: "float", default: 1, hidden: true })
  attachTransformScaleX = 1;

  @scriptProp({ type: "float", default: 1, hidden: true })
  attachTransformScaleY = 1;

  @scriptProp({ type: "float", default: 1, hidden: true })
  attachTransformScaleZ = 1;

  @scriptProp({
    type: "object_array",
    default: [],
    hidden: true,
    element: {
      type: "object",
      fields: [
        { name: "jointId", type: "string", default: "" },
        { name: "jointName", type: "string", default: "" },
        { name: "jointPath", type: "string", default: "" },
        { name: "position", type: "vec3", default: [0, 0, 0] },
        { name: "rotation", type: "vec3", default: [0, 0, 0] },
        { name: "scale", type: "vec3", default: [1, 1, 1] },
      ],
    },
  })
  attachJointTransformOverrides: JointTransformOverrideData[] = [];

  @scriptProp({
    type: "bool",
    label: "Copy Position Root",
    group: "Follower Rig",
    default: false,
    hidden: true,
  })
  copyPositionRoot = false;

  @scriptProp({
    type: "bool",
    label: "Copy Position Hips",
    group: "Follower Rig",
    default: false,
    hidden: true,
  })
  copyPositionHips = false;

  @scriptProp({
    type: "bool",
    label: "Copy Position Others",
    group: "Follower Rig",
    default: false,
    hidden: true,
  })
  copyPositionOthers = false;

  @scriptProp({
    type: "bool",
    label: "Copy Scale Root",
    group: "Follower Rig",
    default: false,
    hidden: true,
  })
  copyScaleRoot = false;

  @scriptProp({
    type: "bool",
    label: "Copy Scale Hips",
    group: "Follower Rig",
    default: false,
    hidden: true,
  })
  copyScaleHips = false;

  @scriptProp({
    type: "bool",
    label: "Copy Scale Others",
    group: "Follower Rig",
    default: false,
    hidden: true,
  })
  copyScaleOthers = false;

  @scriptProp({
    type: "string",
    label: "Hide Body Regions",
    group: "Outfit Part",
    default: "",
  })
  hideBodyRegionsCsv = "";

  @scriptProp({ type: "string", default: "Idle.", hidden: true })
  runtimeStatus = "Idle.";

  @scriptProp({ type: "string", default: "none", hidden: true })
  runtimeResolvedMode = "none";

  private _suppressedBy: OutfitPartScript | null = null;
  private _suppressedReason = "";
  private _activationInFlight: Promise<boolean> | null = null;
  private _needsActivationCheck = true;
  private _activationRequestedWhileRunning = false;

  private _state: RuntimeState = {
    host: null,
    wardrobeHost: null,
    targetSkeleton: null,
    activeMode: "none",
    calibrationApplied: false,
    createdSkeletonIds: [],
    createdRigIds: [],
    originalMeshBindingNames: new Map(),
    rebindJointGrafts: [],
    rebindExtraJointNames: [],
    followerModifiers: [],
    reboundSpringSystems: [],
    attachModifiers: [],
    hiddenNodes: [],
    hiddenOriginalStates: new Map(),
    signature: "",
  };

  async onAttached(host: SceneNode): Promise<void> {
    this._state.host = host;
    this._state.signature = this.buildConfigSignature(host);
    this.markDirty();
    if (this.autoActivate) {
      await this.activate();
    } else {
      this._needsActivationCheck = false;
      this.runtimeStatus = "Ready.";
    }
  }

  onUpdate(): void {
    const host = this._state.host;
    if (!host) {
      return;
    }
    this.syncConfigSignature(host);
    if (this._activationInFlight) {
      return;
    }
    if (!this.enabled) {
      if (this._state.activeMode !== "none") {
        this.deactivate();
      }
      this._suppressedBy = null;
      this._suppressedReason = "";
      this._needsActivationCheck = false;
      this.runtimeStatus = "Disabled.";
      this.runtimeResolvedMode = "none";
      return;
    }
    if (this.isSuppressed()) {
      this.runtimeStatus =
        this._suppressedReason || "Inactive due to slot conflict.";
      this.runtimeResolvedMode = "none";
      return;
    }
    if (this._suppressedBy) {
      this._suppressedBy = null;
      this._suppressedReason = "";
      this.markDirty();
    }
    if (this._needsActivationCheck) {
      if (!this.autoActivate && this._state.activeMode === "none") {
        this._needsActivationCheck = false;
        this.runtimeStatus = "Ready.";
        this.runtimeResolvedMode = "none";
        return;
      }
      void this.activate();
    }
  }

  onDetached(): void {
    this.deactivate();
  }

  onDestroy(): void {
    this.deactivate();
  }

  async activate() {
    if (this._activationInFlight) {
      this._activationRequestedWhileRunning = true;
      return this._activationInFlight;
    }
    this._needsActivationCheck = false;
    this._activationRequestedWhileRunning = false;
    const runner = this.activateOnce();
    this._activationInFlight = runner;
    try {
      return await runner;
    } finally {
      if (this._activationInFlight === runner) {
        this._activationInFlight = null;
      }
      if (this._activationRequestedWhileRunning) {
        this._activationRequestedWhileRunning = false;
        this._needsActivationCheck = true;
      }
    }
  }

  previewJointTransformOverrides(overrides: JointTransformOverrideData[]) {
    const host = this._state.host;
    if (!host || this._state.activeMode !== "attach") {
      return false;
    }
    const poseEntry = this._state.attachModifiers.find(
      (entry) => entry.modifier instanceof JointRestPoseOffsetModifier,
    );
    const poseModifier = poseEntry?.modifier;
    const sourceNode = this.resolveAttachSourceNode(host);
    if (
      !(poseModifier instanceof JointRestPoseOffsetModifier) ||
      !poseEntry ||
      !sourceNode
    ) {
      return false;
    }
    poseModifier.setPreviewOverrides(
      this.resolveJointTransformOverrides(
        host,
        poseEntry.skeleton,
        sourceNode,
        overrides,
        false,
      ),
    );
    return true;
  }

  clearJointTransformPreview() {
    const poseEntry = this._state.attachModifiers.find(
      (entry) => entry.modifier instanceof JointRestPoseOffsetModifier,
    );
    if (!(poseEntry?.modifier instanceof JointRestPoseOffsetModifier)) {
      return false;
    }
    poseEntry.modifier.clearPreviewOverrides();
    return true;
  }

  private async activateOnce() {
    const host = this._state.host;
    if (!host) {
      return false;
    }
    const signature = this.buildConfigSignature(host);
    this._suppressedBy = null;
    this._suppressedReason = "";
    this.deactivate();
    this._state.host = host;
    if (!this.enabled) {
      this.runtimeStatus = "Disabled.";
      this.runtimeResolvedMode = "none";
      return false;
    }

    const wardrobeHost = this.findWardrobeHost(host);
    if (!wardrobeHost) {
      this._state.activeMode = "unsupported";
      this._state.signature = signature;
      this.runtimeStatus = "No Wardrobe Host found on parent chain.";
      this.runtimeResolvedMode = "unsupported";
      return false;
    }
    this._state.wardrobeHost = wardrobeHost;
    const wardrobeScript =
      this.getWardrobeHostScript(wardrobeHost) ??
      this.getWardrobeHostConfig(wardrobeHost);

    const uses = collectSkinnedMeshes(host);
    if (uses.length === 0) {
      this._state.activeMode = "unsupported";
      this._state.signature = signature;
      this.runtimeStatus = "No skinned meshes found in this outfit part.";
      this.runtimeResolvedMode = "unsupported";
      return false;
    }

    const targetResolution = resolveHostSkeleton(
      wardrobeHost,
      host,
      uses,
      String(wardrobeScript?.rigId ?? ""),
    );
    const targetSkeleton = targetResolution.skeleton;
    if (!targetSkeleton) {
      this._state.activeMode = "unsupported";
      this._state.signature = signature;
      this.runtimeStatus =
        targetResolution.error || "Wardrobe Host has no available skeleton.";
      this.runtimeResolvedMode = "unsupported";
      return false;
    }
    this._state.targetSkeleton = targetSkeleton;

    this.enforceSlotExclusivity(wardrobeHost, wardrobeScript);
    let resolvedMode: RuntimeMode = "unsupported";
    if (this.mode === "attach") {
      const attachError = this.applyAttach(host, uses, targetSkeleton);
      if (attachError) {
        this._state.activeMode = "unsupported";
        this._state.signature = signature;
        this.runtimeStatus = attachError;
        this.runtimeResolvedMode = "unsupported";
        console.error(`[OutfitPart] ${attachError}`);
        return false;
      }
      resolvedMode = "attach";
    }
    if (this.mode !== "attach") {
      const activationPlan = this.createActivationPlan(uses, targetSkeleton);
      if (!activationPlan || activationPlan.mode === "unsupported") {
        this._state.activeMode = "unsupported";
        this.runtimeStatus =
          this.mode === "rebind" && activationPlan?.missingJointNames.length
            ? `Rebind could not map or anchor joints: ${summarizeNames(activationPlan.missingJointNames)}`
            : "Failed to resolve runtime mode.";
        this.runtimeResolvedMode = "unsupported";
        this._state.signature = signature;
        return false;
      }
      try {
        if (activationPlan.rebindUses.length > 0) {
          this.applyRebind(host, activationPlan.rebindUses, targetSkeleton);
        }
        if (activationPlan.followerUses.length > 0) {
          this.applyFollower(activationPlan.followerUses, targetSkeleton);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        this.deactivate();
        this._state.activeMode = "unsupported";
        this._state.signature = signature;
        this.runtimeStatus = `Failed to apply wardrobe binding: ${message}`;
        this.runtimeResolvedMode = "unsupported";
        console.error("[OutfitPart] failed to apply wardrobe binding:", err);
        return false;
      }
      resolvedMode = activationPlan.mode;
    }

    this.applyBodyRegionHide(wardrobeHost, wardrobeScript);
    this._state.activeMode = resolvedMode;
    this._state.signature = signature;
    if (this.shouldParticipateInCalibration()) {
      try {
        await recalculateWardrobeCalibration(wardrobeHost);
        this._state.calibrationApplied = true;
      } catch (err) {
        console.warn("[OutfitPart] wardrobe calibration failed:", err);
      }
    }
    this._state.signature = signature;
    const extraJointSuffix = this._state.rebindExtraJointNames.length
      ? ` Grafted ${this._state.rebindExtraJointNames.length} outfit-only joints.`
      : "";
    if (this._state.activeMode === "rebind") {
      this.runtimeStatus = `Active: using shared skeleton rebind.${extraJointSuffix}`;
      this.runtimeResolvedMode = "rebind";
    } else if (this._state.activeMode === "follower") {
      this.runtimeStatus = "Active: using follower rig copy pose.";
      this.runtimeResolvedMode = "follower";
    } else if (this._state.activeMode === "attach") {
      this.runtimeStatus = `Active: attached '${this.attachSourceNodeName}' to socket '${this.attachTargetSocketName}'.`;
      this.runtimeResolvedMode = "attach";
    } else if (this._state.activeMode === "hybrid") {
      this.runtimeStatus = `Active: using hybrid rebind + follower rig.${extraJointSuffix}`;
      this.runtimeResolvedMode = "hybrid";
    }
    return true;
  }

  deactivate() {
    const host = this._state.host;
    if (!host) {
      return;
    }
    const signature = this._state.signature;

    for (const modifier of this._state.followerModifiers) {
      modifier.enabled = false;
    }
    for (const entry of this._state.attachModifiers) {
      entry.modifier.enabled = false;
      entry.modifier.restore();
      const index = entry.skeleton.modifiers.indexOf(entry.modifier);
      if (index >= 0) {
        entry.skeleton.modifiers.splice(index, 1);
      }
    }
    const modifierSet = new Set(this._state.followerModifiers);
    for (const use of collectSkinnedMeshes(host)) {
      const skeleton = use.skeleton;
      skeleton.modifiers.splice(
        0,
        skeleton.modifiers.length,
        ...skeleton.modifiers.filter(
          (modifier) => !modifierSet.has(modifier as NameCopyPoseModifier),
        ),
      );
    }

    const createdSkeletonIds = new Set(this._state.createdSkeletonIds);
    const createdRigIds = new Set(this._state.createdRigIds);
    iterateNodeSelfAndDescendants(host, (node) => {
      if (!node.isMesh()) {
        return;
      }
      const mesh = node as MeshLike;
      if (createdSkeletonIds.has(String(mesh.skinBindingName ?? ""))) {
        mesh.skinBindingName =
          this._state.originalMeshBindingNames.get(mesh) ?? "";
      }
    });
    removeSkeletonRefs(
      host.animationSet.skeletons as DRef<SkinBinding>[],
      (skeleton) => createdSkeletonIds.has(skeleton.persistentId),
    );
    for (let i = this._state.rebindJointGrafts.length - 1; i >= 0; i--) {
      const graft = this._state.rebindJointGrafts[i];
      graft.joint.parent = graft.originalParent;
      graft.joint.localMatrix = graft.originalLocalMatrix;
      outfitGraftedNodes.delete(graft.joint);
    }
    for (const system of this._state.reboundSpringSystems) {
      system.setRuntimeNodeMap?.(null);
      system.reinitializeFromCurrentPose?.({
        recomputeAnchorOffsets: false,
        recalculateRestLengths: true,
      });
    }
    removeRigRefs(host.animationSet.rigs as DRef<SkeletonRig>[], (rig) =>
      createdRigIds.has(rig.persistentId),
    );

    const wardrobeHost = this._state.wardrobeHost;
    if (wardrobeHost) {
      for (const node of this._state.hiddenNodes) {
        this.releaseHiddenNode(wardrobeHost, node);
      }
    }
    if (this._state.calibrationApplied && this._state.wardrobeHost) {
      clearWardrobeCalibration(this._state.wardrobeHost);
    }

    this._state = {
      host,
      wardrobeHost: null,
      targetSkeleton: null,
      activeMode: "none",
      calibrationApplied: false,
      createdSkeletonIds: [],
      createdRigIds: [],
      originalMeshBindingNames: new Map(),
      rebindJointGrafts: [],
      rebindExtraJointNames: [],
      followerModifiers: [],
      reboundSpringSystems: [],
      attachModifiers: [],
      hiddenNodes: [],
      hiddenOriginalStates: new Map(),
      signature,
    };
    this.runtimeResolvedMode = "none";
    if (this.enabled) {
      this.runtimeStatus = "Inactive.";
    }
  }

  private findWardrobeHost(startNode: SceneNode) {
    let current: SceneNode | null = startNode;
    while (current) {
      if (
        this.getWardrobeHostScript(current) ||
        this.getWardrobeHostConfig(current)
      ) {
        return current;
      }
      current = current.parent;
    }
    return null;
  }

  private getWardrobeHostConfig(host: SceneNode) {
    return findScriptConfig(host, "wardrobeHost", isWardrobeHostScriptPath);
  }

  private getOutfitPartConfig(host: SceneNode) {
    return findScriptConfig(host, "outfitPart", isOutfitPartScriptPath);
  }

  private getAttachMaintainFlags(host: SceneNode) {
    const config = this.getOutfitPartConfig(host) as
      | Record<string, unknown>
      | null;
    const legacyMaintainOffset =
      typeof config?.attachMaintainOffset === "boolean"
        ? config.attachMaintainOffset
        : this.attachMaintainOffset !== false;
    const readFlag = (name: string, fallback: boolean) =>
      typeof config?.[name] === "boolean"
        ? config[name] === true
        : fallback;
    const defaultFallback = config
      ? legacyMaintainOffset
      : this.attachMaintainPosition !== undefined
        ? this.attachMaintainPosition
        : legacyMaintainOffset;
    return {
      position: readFlag("attachMaintainPosition", defaultFallback),
      rotation: readFlag("attachMaintainRotation", defaultFallback),
      scale: readFlag("attachMaintainScale", defaultFallback),
    };
  }

  private getWardrobeHostScript(host: SceneNode) {
    return getEngine()
      .getScriptObjects<any>(host)
      .find(
        (script) =>
          String(script?.__editorPluginType ?? "").trim() === "wardrobeHost",
      );
  }

  private isSuppressed() {
    return !!(
      this._suppressedBy &&
      this._suppressedBy !== this &&
      this._suppressedBy.enabled &&
      this._suppressedBy._state.activeMode !== "none" &&
      this._suppressedBy._state.activeMode !== "unsupported"
    );
  }

  private suspendPart(reason: string, owner?: OutfitPartScript) {
    this.deactivate();
    this._suppressedBy = owner ?? null;
    this._suppressedReason = reason;
    this.markDirty();
    this.runtimeStatus = reason;
    this.runtimeResolvedMode = "none";
  }

  private markDirty() {
    this._needsActivationCheck = true;
    if (this._activationInFlight) {
      this._activationRequestedWhileRunning = true;
    }
  }

  private shouldParticipateInCalibration() {
    return this.calibrationEnabled || this.calibrationTrimHiddenTriangles;
  }

  private syncConfigSignature(host: SceneNode) {
    const nextSignature = this.buildConfigSignature(host);
    if (nextSignature === this._state.signature) {
      return false;
    }
    this._state.signature = nextSignature;
    this.markDirty();
    return true;
  }

  private createActivationPlan(
    uses: SkinnedMeshUse[],
    targetSkeleton: SkinBinding,
  ): ActivationPlan | null {
    const rebindUses: RebindUsePlan[] = [];
    const followerUses: SkinnedMeshUse[] = [];
    const followerCompatibleUses: SkinnedMeshUse[] = [];
    const missingJointNames = new Set<string>();
    const extraJointNames = new Set<string>();
    for (const use of uses) {
      const mapping = getJointMapping(use.skeleton, targetSkeleton);
      const followerJointCount = getFollowerJointPairs(
        targetSkeleton,
        use.skeleton,
      ).length;
      if (followerJointCount > 0) {
        followerCompatibleUses.push(use);
      }
      if (mapping.missingJointNames.length === 0) {
        rebindUses.push({
          use,
          mappedJoints: mapping.mappedJoints,
          jointMap: mapping.jointMap,
          grafts: mapping.grafts,
          attachmentGrafts: mapping.attachmentGrafts,
          extraJoints: mapping.extraJoints,
          extraJointNames: mapping.extraJointNames,
        });
        for (const name of mapping.extraJointNames) {
          extraJointNames.add(name);
        }
      } else if (followerJointCount > 0) {
        followerUses.push(use);
        for (const name of mapping.missingJointNames) {
          missingJointNames.add(name);
        }
      } else {
        for (const name of mapping.missingJointNames) {
          missingJointNames.add(name);
        }
      }
    }
    if (this.mode === "rebind") {
      return rebindUses.length === uses.length
        ? {
            mode: "rebind",
            rebindUses,
            followerUses: [],
            missingJointNames: [],
            extraJointNames: [...extraJointNames],
          }
        : {
            mode: "unsupported",
            rebindUses: [],
            followerUses: [],
            missingJointNames: [...missingJointNames],
            extraJointNames: [],
          };
    }
    if (this.mode === "follower") {
      return followerCompatibleUses.length === uses.length
        ? {
            mode: "follower",
            rebindUses: [],
            followerUses: uses,
            missingJointNames: [],
            extraJointNames: [],
          }
        : {
            mode: "unsupported",
            rebindUses: [],
            followerUses: [],
            missingJointNames: [...missingJointNames],
            extraJointNames: [],
          };
    }
    if (rebindUses.length + followerUses.length !== uses.length) {
      return {
        mode: "unsupported",
        rebindUses: [],
        followerUses: [],
        missingJointNames: [...missingJointNames],
        extraJointNames: [],
      };
    }
    const mode =
      rebindUses.length > 0 && followerUses.length > 0
        ? "hybrid"
        : rebindUses.length > 0
          ? "rebind"
          : followerUses.length > 0
            ? "follower"
            : "unsupported";
    return {
      mode,
      rebindUses,
      followerUses,
      missingJointNames: [...missingJointNames],
      extraJointNames: [...extraJointNames],
    };
  }

  private applyAttach(
    host: SceneNode,
    uses: SkinnedMeshUse[],
    targetSkeleton: SkinBinding,
  ) {
    const sourceName = String(this.attachSourceNodeName ?? "").trim();
    const sourceByName = findUniqueNodeByName(host, sourceName);
    const sourceNode = this.resolveAttachSourceNode(host);
    if (!sourceNode || !isNodeInSubtree(host, sourceNode)) {
      return sourceByName.ambiguous
        ? `Attach source node '${this.attachSourceNodeName}' is ambiguous in this outfit part.`
        : `Attach source node '${this.attachSourceNodeName || this.attachSourceNodeId}' was not found in this outfit part.`;
    }

    const sourceUse = uses.find(
      (use) =>
        use.skeleton.joints.includes(sourceNode) ||
        use.skeleton.rig.rootJoint === sourceNode,
    );
    if (!sourceUse) {
      return `Attach source node '${sourceNode.name || sourceNode.persistentId}' is not a joint in the outfit skeleton.`;
    }

    const targetRoot = targetSkeleton.rig.rootJoint;
    if (!targetRoot) {
      return "Attach target rig has no root joint.";
    }
    const targetName = String(this.attachTargetSocketName ?? "").trim();
    const targetByName = findUniqueNodeByName(targetRoot, targetName, (node) =>
      isNativeRigNode(targetRoot, node),
    );
    const targetSocket = targetName
      ? targetByName.node
      : (resolveNodePath(targetRoot, this.attachTargetSocketPath) ??
        (this.attachTargetSocketNodeId
          ? targetRoot.findNodeById(this.attachTargetSocketNodeId)
          : null));
    if (!targetSocket || !isNativeRigNode(targetRoot, targetSocket)) {
      return targetByName.ambiguous
        ? `Attach target socket '${this.attachTargetSocketName}' is ambiguous under the target rig.`
        : `Attach target socket '${this.attachTargetSocketName || this.attachTargetSocketNodeId}' was not found under the target rig.`;
    }

    const targetBindWorld = computeNodeBindWorldMatrix(
      targetSocket,
      targetSkeleton.rig,
    );
    const sourceBindWorld = computeNodeBindWorldMatrix(
      sourceNode,
      sourceUse.skeleton.rig,
    );
    const normalizedTargetBind = this.attachInheritScale
      ? targetBindWorld
      : withoutScale(targetBindWorld);
    const maintainFlags = this.getAttachMaintainFlags(host);
    const offset = createSelectiveAttachOffset(
      sourceBindWorld,
      normalizedTargetBind,
      maintainFlags.position,
      maintainFlags.rotation,
      maintainFlags.scale,
    );
    const modifier = new SocketAttachModifier(
      sourceNode,
      targetSocket,
      offset,
      this.attachInheritScale,
    );
    sourceUse.skeleton.modifiers.unshift(modifier);
    modifier.apply(sourceUse.skeleton, 0);
    this._state.attachModifiers.push({
      skeleton: sourceUse.skeleton,
      modifier,
    });

    const jointOverrides = this.resolveJointTransformOverrides(
      host,
      sourceUse.skeleton,
      sourceNode,
    );
    const poseModifier = new JointRestPoseOffsetModifier(jointOverrides);
    const modifiers = sourceUse.skeleton.modifiers;
    const physicsIndex = modifiers.findIndex(
      (item) =>
        item instanceof SpringModifier || item instanceof JointDynamicsModifier,
    );
    modifiers.splice(
      physicsIndex >= 0 ? physicsIndex : modifiers.length,
      0,
      poseModifier,
    );
    poseModifier.apply(sourceUse.skeleton.rig, 0);
    this._state.attachModifiers.push({
      skeleton: sourceUse.skeleton,
      modifier: poseModifier,
    });
    return "";
  }

  private resolveAttachSourceNode(host: SceneNode) {
    const sourceName = String(this.attachSourceNodeName ?? "").trim();
    return sourceName
      ? findUniqueNodeByName(host, sourceName).node
      : (resolveNodePath(host, this.attachSourceNodePath) ??
          (this.attachSourceNodeId
            ? host.findNodeById(this.attachSourceNodeId)
            : null));
  }

  private resolveJointTransformOverrides(
    host: SceneNode,
    skeleton: SkinBinding,
    sourceNode: SceneNode,
    overrideData: JointTransformOverrideData[] = this
      .attachJointTransformOverrides,
    includeLegacyAnchor = true,
  ) {
    const jointSet = new Set<SceneNode>(skeleton.joints);
    if (skeleton.rig.rootJoint) {
      jointSet.add(skeleton.rig.rootJoint);
    }
    const resolvedByJoint = new Map<
      SceneNode,
      ResolvedJointTransformOverride
    >();
    const configuredOverrides = Array.isArray(overrideData) ? overrideData : [];
    for (const data of configuredOverrides) {
      if (!data || typeof data !== "object" || isIdentityJointTransform(data)) {
        continue;
      }
      const jointPath = String(data.jointPath ?? "").trim();
      const jointId = String(data.jointId ?? "").trim();
      const jointName = String(data.jointName ?? "").trim();
      const byName = jointName
        ? findUniqueNodeByName(host, jointName)
        : { node: null };
      const joint =
        resolveNodePath(host, jointPath) ??
        (jointId ? host.findNodeById(jointId) : null) ??
        byName.node;
      if (
        !joint ||
        !jointSet.has(joint) ||
        !isNodeInSubtree(sourceNode, joint)
      ) {
        continue;
      }
      resolvedByJoint.set(joint, {
        joint,
        adjustment: createJointTransformAdjustment(data),
        anchor: joint === sourceNode,
      });
    }

    const legacyAnchorOverride: JointTransformOverrideData = {
      position: [
        Number(this.attachTransformPositionX) || 0,
        Number(this.attachTransformPositionY) || 0,
        Number(this.attachTransformPositionZ) || 0,
      ],
      rotation: [
        Number(this.attachTransformRotationX) || 0,
        Number(this.attachTransformRotationY) || 0,
        Number(this.attachTransformRotationZ) || 0,
      ],
      scale: [
        Number.isFinite(Number(this.attachTransformScaleX))
          ? Number(this.attachTransformScaleX)
          : 1,
        Number.isFinite(Number(this.attachTransformScaleY))
          ? Number(this.attachTransformScaleY)
          : 1,
        Number.isFinite(Number(this.attachTransformScaleZ))
          ? Number(this.attachTransformScaleZ)
          : 1,
      ],
    };
    if (
      includeLegacyAnchor &&
      !resolvedByJoint.has(sourceNode) &&
      !isIdentityJointTransform(legacyAnchorOverride)
    ) {
      resolvedByJoint.set(sourceNode, {
        joint: sourceNode,
        adjustment: createJointTransformAdjustment(legacyAnchorOverride),
        anchor: true,
      });
    }
    return [...resolvedByJoint.values()];
  }

  private applyRebind(
    host: SceneNode,
    uses: RebindUsePlan[],
    targetSkeleton: SkinBinding,
  ) {
    const sourceBindWorldByRig = new Map<
      SkeletonRig,
      Map<SceneNode, Matrix4x4>
    >();
    for (const usePlan of uses) {
      const sourceRig = usePlan.use.skeleton.rig;
      if (!sourceBindWorldByRig.has(sourceRig)) {
        sourceBindWorldByRig.set(
          sourceRig,
          computeBindWorldMatrices(sourceRig),
        );
      }
    }

    const appliedGraftJoints = new Set(
      this._state.rebindJointGrafts.map((graft) => graft.joint),
    );
    const applyNodeGraft = (
      node: SceneNode,
      targetParent: SceneNode,
      localMatrix: Matrix4x4,
    ) => {
      if (appliedGraftJoints.has(node)) {
        return;
      }
      this._state.rebindJointGrafts.push({
        joint: node,
        originalParent: node.parent,
        originalLocalMatrix: new Matrix4x4(node.localMatrix),
      });
      outfitGraftedNodes.add(node);
      node.parent = targetParent;
      node.localMatrix = localMatrix;
      appliedGraftJoints.add(node);
    };
    for (const usePlan of uses) {
      for (const graft of usePlan.grafts) {
        applyNodeGraft(graft.joint, graft.targetParent, graft.bindLocalMatrix);
      }
      for (const graft of usePlan.attachmentGrafts) {
        applyNodeGraft(graft.node, graft.targetParent, graft.bindLocalMatrix);
      }
    }

    this.rebindSpringSystems(uses);

    const previewRigBySource = new Map<SkeletonRig, SkeletonRig>();
    for (const usePlan of uses) {
      const { use, mappedJoints, grafts, extraJoints } = usePlan;
      const inverseBindMatrices = createInverseBindMatrices(
        use.skeleton,
        targetSkeleton,
        mappedJoints,
        grafts,
        sourceBindWorldByRig.get(use.skeleton.rig),
      );
      let bindingRig = targetSkeleton.rig;
      if (extraJoints.length > 0) {
        const previewRig = previewRigBySource.get(use.skeleton.rig);
        if (previewRig) {
          bindingRig = previewRig;
        } else {
          bindingRig = createPreviewSupersetRig(
            targetSkeleton.rig,
            use.skeleton.rig,
            extraJoints,
            grafts,
          );
          previewRigBySource.set(use.skeleton.rig, bindingRig);
          host.animationSet.rigs.push(new DRef(bindingRig));
          this._state.createdRigIds.push(bindingRig.persistentId);
        }
      }
      const binding = new SkinBinding(
        bindingRig,
        inverseBindMatrices,
        mappedJoints,
      );
      host.animationSet.skeletons.push(new DRef(binding));
      this._state.createdSkeletonIds.push(binding.persistentId);
      for (const mesh of use.meshes) {
        this._state.originalMeshBindingNames.set(
          mesh,
          String(mesh.skinBindingName ?? ""),
        );
        mesh.skinBindingName = binding.persistentId;
      }
    }
    this._state.rebindExtraJointNames = [
      ...new Set(uses.flatMap((usePlan) => usePlan.extraJointNames)),
    ];
    host.scene?.queueUpdateNode(host);
  }

  private rebindSpringSystems(uses: RebindUsePlan[]) {
    const nodeMapByRig = new Map<SkeletonRig, Map<SceneNode, SceneNode>>();
    for (const usePlan of uses) {
      const sourceRig = usePlan.use.skeleton.rig;
      const nodeMap = nodeMapByRig.get(sourceRig) ?? new Map();
      for (const [sourceJoint, targetJoint] of usePlan.jointMap) {
        nodeMap.set(sourceJoint, targetJoint);
      }
      nodeMapByRig.set(sourceRig, nodeMap);
    }

    this.rebindSpringSystemsFromNodeMaps(nodeMapByRig);
  }

  private rebindSpringSystemsFromNodeMaps(
    nodeMapByRig: Map<SkeletonRig, Map<SceneNode, SceneNode>>,
  ) {
    const reboundSystems = new Set<RuntimeRebindableSpringSystem>();
    for (const [sourceRig, nodeMap] of nodeMapByRig) {
      for (const modifier of sourceRig.modifiers) {
        if (!(modifier instanceof SpringModifier)) {
          continue;
        }
        const system = modifier.springSystem as RuntimeRebindableSpringSystem;
        if (
          typeof system.setRuntimeNodeMap !== "function" ||
          typeof system.reinitializeFromCurrentPose !== "function"
        ) {
          continue;
        }
        system.setRuntimeNodeMap(nodeMap);
        system.reinitializeFromCurrentPose({
          recomputeAnchorOffsets: true,
          recalculateRestLengths: true,
        });
        reboundSystems.add(system);
      }
    }
    this._state.reboundSpringSystems.push(...reboundSystems);
  }

  private applyFollower(uses: SkinnedMeshUse[], targetSkeleton: SkinBinding) {
    const modifiers: NameCopyPoseModifier[] = [];
    const visited = new Set<SkinBinding>();
    for (const use of uses) {
      if (visited.has(use.skeleton)) {
        continue;
      }
      visited.add(use.skeleton);
      const modifier = new NameCopyPoseModifier(targetSkeleton, use.skeleton, {
        copyPositionRoot: this.copyPositionRoot,
        copyPositionHips: this.copyPositionHips,
        copyPositionOthers: this.copyPositionOthers,
        copyScaleRoot: this.copyScaleRoot,
        copyScaleHips: this.copyScaleHips,
        copyScaleOthers: this.copyScaleOthers,
      });
      use.skeleton.modifiers.push(modifier);
      modifiers.push(modifier);
    }
    this._state.followerModifiers.push(...modifiers);
  }

  private resolveSlotConflicts(
    wardrobeHost: SceneNode,
    wardrobeScript: any,
  ): ConflictResolution {
    const slotId = String(this.slot ?? "").trim();
    if (!slotId) {
      return {
        scriptsToSuspend: [],
        rootsToRemove: [],
      };
    }
    const currentRoot = resolveWardrobeInstanceRoot(
      this._state.host,
      wardrobeHost,
    );
    const slots = Array.isArray(wardrobeScript?.slots)
      ? wardrobeScript.slots
      : [];
    const slotConfig = findSlotConfig(slots, slotId);
    const scriptsToSuspend: OutfitRuntimeLike[] = [];
    const rootsToRemove = new Set<SceneNode>();
    const candidates = collectOutfitConflictCandidates(wardrobeHost);
    for (const candidate of candidates) {
      if (candidate.script === this) {
        continue;
      }
      const otherSlot = String(candidate.slot ?? "").trim();
      const otherSlotConfig = findSlotConfig(slots, otherSlot);
      if (
        shouldSlotsConflict(
          slotId,
          slotConfig,
          this.exclusiveWithCsv,
          this.allowMultiple,
          otherSlot,
          otherSlotConfig,
          candidate.exclusiveWithCsv,
          candidate.allowMultiple,
        )
      ) {
        if (candidate.script && !scriptsToSuspend.includes(candidate.script)) {
          scriptsToSuspend.push(candidate.script);
        }
        const root = resolveWardrobeInstanceRoot(candidate.node, wardrobeHost);
        if (root && root !== currentRoot) {
          rootsToRemove.add(root);
        }
      }
    }
    return {
      scriptsToSuspend,
      rootsToRemove: [...rootsToRemove],
    };
  }

  private enforceSlotExclusivity(wardrobeHost: SceneNode, wardrobeScript: any) {
    const slotId = String(this.slot ?? "").trim();
    const resolution = this.resolveSlotConflicts(wardrobeHost, wardrobeScript);
    for (const script of resolution.scriptsToSuspend) {
      if (typeof script.suspendPart === "function") {
        script.suspendPart(`Inactive due to slot conflict: ${slotId}`, this);
      }
    }
    for (const root of resolution.rootsToRemove) {
      root.remove();
    }
  }

  private applyBodyRegionHide(wardrobeHost: SceneNode, wardrobeScript: any) {
    if (wardrobeScript?.autoHideBodyRegions === false) {
      return;
    }
    const regionByName = new Map<string, string>();
    const bodyRegions = Array.isArray(wardrobeScript?.bodyRegions)
      ? wardrobeScript.bodyRegions
      : [];
    for (const entry of bodyRegions) {
      const regionName = String(entry?.name ?? "").trim();
      const nodeId = String(entry?.nodeId ?? "").trim();
      if (!regionName || !nodeId) {
        continue;
      }
      regionByName.set(regionName, nodeId);
    }

    const slotId = String(this.slot ?? "").trim();
    const slotConfig = Array.isArray(wardrobeScript?.slots)
      ? wardrobeScript.slots.find(
          (entry: any) => String(entry?.id ?? "").trim() === slotId,
        )
      : null;
    const regionNames = [
      ...normalizeCsvList(slotConfig?.hideBodyRegionsCsv),
      ...normalizeCsvList(this.hideBodyRegionsCsv),
    ];
    const hiddenNodes: SceneNode[] = [];
    const hiddenOriginalStates = new Map<SceneNode, string>();
    for (const regionName of regionNames) {
      const nodeId = regionByName.get(regionName);
      const node = nodeId ? wardrobeHost.findNodeById(nodeId) : null;
      if (!node || hiddenOriginalStates.has(node)) {
        continue;
      }
      hiddenOriginalStates.set(node, node.showState as any);
      this.retainHiddenNode(wardrobeHost, node);
      hiddenNodes.push(node);
    }
    this._state.hiddenNodes = hiddenNodes;
    this._state.hiddenOriginalStates = hiddenOriginalStates;
  }

  private retainHiddenNode(wardrobeHost: SceneNode, node: SceneNode) {
    let refMap = hiddenNodeRefs.get(wardrobeHost);
    if (!refMap) {
      refMap = new Map();
      hiddenNodeRefs.set(wardrobeHost, refMap);
    }
    const entry = refMap.get(node);
    if (entry) {
      entry.count += 1;
      return;
    }
    refMap.set(node, {
      count: 1,
      originalState: node.showState as any,
    });
    node.showState = "hidden";
  }

  private releaseHiddenNode(wardrobeHost: SceneNode, node: SceneNode) {
    const refMap = hiddenNodeRefs.get(wardrobeHost);
    const entry = refMap?.get(node);
    if (!entry) {
      node.showState =
        (this._state.hiddenOriginalStates.get(node) as any) ?? "inherit";
      return;
    }
    entry.count -= 1;
    if (entry.count <= 0) {
      node.showState = entry.originalState as any;
      refMap?.delete(node);
    }
  }

  private buildConfigSignature(host: SceneNode) {
    const wardrobeHost = this.findWardrobeHost(host);
    const wardrobeScript = wardrobeHost
      ? (this.getWardrobeHostScript(wardrobeHost) ??
        this.getWardrobeHostConfig(wardrobeHost))
      : null;
    const attachMaintainFlags = this.getAttachMaintainFlags(host);
    return [
      this.enabled ? 1 : 0,
      this.autoActivate ? 1 : 0,
      this.calibrationEnabled ? 1 : 0,
      this.calibrationLayer,
      this.calibrationRegion,
      this.calibrationPushbackClearance,
      this.calibrationMaxPushbackDistance,
      this.calibrationPenetrationTolerance,
      this.calibrationPushbackFalloff,
      this.calibrationTrimHiddenTriangles ? 1 : 0,
      this.calibrationBodySearchRadius,
      this.calibrationReferenceRayCellSize,
      this.calibrationTrimRayExtension,
      this.calibrationTrimInwardFalloff,
      this.calibrationTrimEdgeFalloffMode,
      this.calibrationTrimEdgeFalloff,
      this.calibrationTrimWeightThreshold,
      this.calibrationTrimMaxShellThickness,
      this.calibrationTrimBodyDepth,
      this.calibrationBodyBindingDataByMesh,
      this.calibrationBodyBindingSignatureByMesh,
      this.slot,
      this.mode,
      this.copyPositionRoot ? 1 : 0,
      this.copyPositionHips ? 1 : 0,
      this.copyPositionOthers ? 1 : 0,
      this.copyScaleRoot ? 1 : 0,
      this.copyScaleHips ? 1 : 0,
      this.copyScaleOthers ? 1 : 0,
      this.attachSourceNodeId,
      this.attachSourceNodeName,
      this.attachSourceNodePath,
      this.attachTargetSocketNodeId,
      this.attachTargetSocketName,
      this.attachTargetSocketPath,
      attachMaintainFlags.position ? 1 : 0,
      attachMaintainFlags.rotation ? 1 : 0,
      attachMaintainFlags.scale ? 1 : 0,
      this.attachInheritScale ? 1 : 0,
      this.attachTransformPositionX,
      this.attachTransformPositionY,
      this.attachTransformPositionZ,
      this.attachTransformRotationX,
      this.attachTransformRotationY,
      this.attachTransformRotationZ,
      this.attachTransformScaleX,
      this.attachTransformScaleY,
      this.attachTransformScaleZ,
      JSON.stringify(this.attachJointTransformOverrides ?? []),
      this.hideBodyRegionsCsv,
      this.exclusiveWithCsv,
      this.allowMultiple ? 1 : 0,
      host.persistentId,
      host.parent?.persistentId ?? "",
      wardrobeHost?.persistentId ?? "",
      JSON.stringify(wardrobeScript?.bodyRegions ?? []),
      JSON.stringify(wardrobeScript?.slots ?? []),
      wardrobeScript?.autoHideBodyRegions === false ? 0 : 1,
    ].join("|");
  }
}
