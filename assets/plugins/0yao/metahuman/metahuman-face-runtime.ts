// @ts-nocheck
// Canonical source: plugin-0yao-metahuman. Project copies are overwritten on plugin activation.
import {
  MetaHumanSceneBinding,
  applyMetaHumanIdentityToGuiControls,
  arkitBlendShapeSamplesToWeights,
  mapArkitWeightsToMetaHumanGui,
  parseMetaHumanIdentityAsset,
  parseRigLogicAsset,
  solveMetaHumanFrame,
  type ArkitBlendShapeSample,
  type ArkitBlendShapeWeights,
  type MetaHumanGuiControlValues,
} from "./metahuman-runtime.js";
import { getEngine, RuntimeScript, scriptProp, type SceneNode } from "@zephyr3d/scene";

type MetaHumanFaceRuntimeDebugSnapshot = {
  status: string;
  inputCount: number;
  maxInputWeight: number;
  guiControlCount: number;
  activeGuiControlCount: number;
  solvedJointCount: number;
  activeJointCount: number;
  solvedBlendShapeCount: number;
  activeBlendShapeCount: number;
  boundJointCount: number;
  boundBlendShapeCount: number;
  unmatchedJointCount: number;
  unmatchedBlendShapeCount: number;
  inputSerial: number;
};

export default class MetaHumanFaceRuntime extends RuntimeScript<SceneNode> {
  @scriptProp({ type: "string", default: "metahumanFaceRuntime", hidden: true })
  __editorPluginType = "metahumanFaceRuntime";

  @scriptProp({ type: "string", default: "", hidden: true })
  rigLogicPath = "";

  @scriptProp({ type: "string", default: "", hidden: true })
  identityPath = "";

  @scriptProp({ type: "string", default: "Idle.", hidden: true })
  runtimeStatus = "Idle.";

  private _host: SceneNode | null = null;
  private _binding: MetaHumanSceneBinding | null = null;
  private _rigLogic: ReturnType<typeof parseRigLogicAsset> | null = null;
  private _identity: ReturnType<typeof parseMetaHumanIdentityAsset> | null = null;
  private _guiControls: MetaHumanGuiControlValues = {};
  private _inputCount = 0;
  private _maxInputWeight = 0;
  private _inputSerial = 0;
  private _loadVersion = 0;

  onAttached(host: SceneNode): void {
    this._host = host;
    void this.initialize(++this._loadVersion);
  }

  onDetached(): void {
    ++this._loadVersion;
    this._binding?.reset();
    this._binding = null;
    this._rigLogic = null;
    this._identity = null;
    this._host = null;
    this.runtimeStatus = "Detached.";
  }

  setGuiControls(values: MetaHumanGuiControlValues): void {
    this._guiControls = Object.fromEntries(
      Object.entries(values ?? {}).map(([name, value]) => [name, Number(value)]),
    );
    this.applyCurrentFrame();
  }

  setArkitWeights(
    values: Readonly<ArkitBlendShapeWeights> | readonly ArkitBlendShapeSample[],
  ): void {
    const weights = Array.isArray(values)
      ? arkitBlendShapeSamplesToWeights(values)
      : values;
    const finiteWeights = Object.values(weights ?? {})
      .map(Number)
      .filter(Number.isFinite);
    this._inputCount = finiteWeights.length;
    this._maxInputWeight = finiteWeights.reduce(
      (max, value) => Math.max(max, Math.abs(value)),
      0,
    );
    this._inputSerial++;
    this.setGuiControls(mapArkitWeightsToMetaHumanGui(weights));
  }

  resetFace(): void {
    this._guiControls = {};
    this.reapplyFace();
  }

  reapplyFace(): void {
    this._binding?.invalidateAppliedState();
    this.applyCurrentFrame();
  }

  private async initialize(version: number): Promise<void> {
    try {
      const rigLogicPath = String(this.rigLogicPath ?? "").trim();
      const identityPath = String(this.identityPath ?? "").trim();
      if (!rigLogicPath || !identityPath || !this._host) {
        throw new Error("MetaHuman face runtime asset paths are missing.");
      }
      this.runtimeStatus = "Loading identity.";
      const [rigLogicText, identityText] = await Promise.all([
        getEngine().VFS.readFile(rigLogicPath, { encoding: "utf8" }),
        getEngine().VFS.readFile(identityPath, { encoding: "utf8" }),
      ]);
      if (version !== this._loadVersion || !this._host) {
        return;
      }
      const rigLogic = parseRigLogicAsset(String(rigLogicText));
      const identity = parseMetaHumanIdentityAsset(String(identityText));
      if (identity.rigDef !== rigLogic.rigDef) {
        throw new Error(
          `MetaHuman identity rig ${identity.rigDef} does not match ${rigLogic.rigDef}.`,
        );
      }
      const binding = new MetaHumanSceneBinding();
      binding.setUseBindPoseAsBase(true);
      binding.setTarget(this._host);
      binding.configureRigLogic(
        rigLogic.blendShapeChannelNames,
        rigLogic.jointNames,
        rigLogic.jointRotation,
        rigLogic.neutralJoints?.values ?? [],
      );
      binding.setIdentityJointTranslations(identity.neutralJointOffsets);
      binding.setIdentityJointRotations(identity.neutralJointRotationOffsets, true);
      binding.setIdentityJointScales(identity.neutralJointScaleMultipliers);
      this._binding?.reset();
      this._binding = binding;
      this._rigLogic = rigLogic;
      this._identity = identity;
      this.applyCurrentFrame();
      this.runtimeStatus = "Ready.";
    } catch (error) {
      this.runtimeStatus = `Failed: ${error instanceof Error ? error.message : String(error)}`;
      console.error("[MetaHumanFaceRuntime] initialization failed:", error);
    }
  }

  private applyCurrentFrame(): void {
    if (!this._binding || !this._rigLogic || !this._identity) {
      return;
    }
    const solvedFrame = solveMetaHumanFrame(
      this._rigLogic,
      applyMetaHumanIdentityToGuiControls(this._guiControls, this._identity),
      0,
    );
    this._binding.apply(solvedFrame);
  }

  getDebugSnapshot(): MetaHumanFaceRuntimeDebugSnapshot {
    const bindingInfo = this._binding?.getInfo();
    const frame = this._rigLogic && this._identity
      ? solveMetaHumanFrame(
        this._rigLogic,
        applyMetaHumanIdentityToGuiControls(this._guiControls, this._identity),
        0,
      )
      : null;
    return {
      status: this.runtimeStatus,
      inputCount: this._inputCount,
      maxInputWeight: this._maxInputWeight,
      guiControlCount: Object.keys(frame?.guiControls ?? {}).length,
      activeGuiControlCount: countActiveValues(frame?.guiControls),
      solvedJointCount: Object.keys(frame?.jointChannels ?? {}).length,
      activeJointCount: countActiveChannelValues(frame?.jointChannels),
      solvedBlendShapeCount: Object.keys(frame?.blendShapeChannels ?? {}).length,
      activeBlendShapeCount: countActiveValues(frame?.blendShapeChannels),
      boundJointCount: bindingInfo?.jointBindings.length ?? 0,
      boundBlendShapeCount: bindingInfo?.bindings.length ?? 0,
      unmatchedJointCount: bindingInfo?.unmatchedJointNames.length ?? 0,
      unmatchedBlendShapeCount: bindingInfo?.unmatchedChannels.length ?? 0,
      inputSerial: this._inputSerial,
    };
  }
}

function countActiveValues(values: Record<string, unknown> | null | undefined): number {
  return Object.values(values ?? {}).filter(
    (value) => Number.isFinite(Number(value)) && Math.abs(Number(value)) > 1e-6,
  ).length;
}

function countActiveChannelValues(
  values: Record<string, Record<string, unknown>> | null | undefined,
): number {
  return Object.values(values ?? {}).filter(
    (channels) => countActiveValues(channels) > 0,
  ).length;
}
