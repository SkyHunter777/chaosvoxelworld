import { RuntimeScript, scriptProp } from "@zephyr3d/scene";
import type { SceneNode } from "@zephyr3d/scene";

export default class ExternalAnimationsScript extends RuntimeScript<SceneNode> {
  @scriptProp({ type: "string", default: "externalAnimations", hidden: true })
  __editorPluginType = "externalAnimations";

  @scriptProp({
    type: "asset",
    label: "Animation Prefab",
    group: "External Animations",
    default: "",
    mimeTypes: ["application/vnd.zephyr3d.prefab+json"],
    hidden: true,
  })
  animationPrefab = "";

  @scriptProp({
    type: "string",
    label: "Default Clip",
    group: "External Animations",
    default: "",
    hidden: true,
  })
  defaultClip = "";

  @scriptProp({
    type: "string",
    label: "Bind Mode",
    group: "External Animations",
    default: "humanoid",
    enum: {
      labels: ["Humanoid", "Exact Skeleton"],
      values: ["humanoid", "skeleton"],
    },
  })
  bindMode = "humanoid";

  @scriptProp({
    type: "bool",
    label: "Loop",
    group: "Playback",
    default: true,
  })
  loop = true;

  @scriptProp({
    type: "float",
    label: "Speed",
    group: "Playback",
    default: 1,
    minValue: -4,
    maxValue: 4,
  })
  speed = 1;

  @scriptProp({
    type: "object_array",
    label: "Imported Clips",
    group: "Playback",
    default: [],
    hidden: true,
    element: {
      type: "string",
      label: "Clip",
      default: "",
    },
  })
  importedClips: string[] = [];

  @scriptProp({
    type: "string",
    label: "Last Applied Clip",
    group: "Playback",
    default: "",
    hidden: true,
  })
  lastAppliedClip = "";

  onAttached(): void {}
  onDetached(): void {}
  onDestroy(): void {}
}
