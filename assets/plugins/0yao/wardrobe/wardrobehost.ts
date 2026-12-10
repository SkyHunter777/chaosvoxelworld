import { RuntimeScript, scriptProp } from "@zephyr3d/scene";
import type { SceneNode } from "@zephyr3d/scene";

export default class WardrobeHostScript extends RuntimeScript<SceneNode> {
  @scriptProp({ type: "string", default: "wardrobeHost", hidden: true })
  __editorPluginType = "wardrobeHost";

  @scriptProp({
    type: "string",
    label: "Rig Id",
    group: "Wardrobe Host",
    default: "",
    hidden: true,
  })
  rigId = "";

  @scriptProp({
    type: "bool",
    label: "Auto Hide Body Regions",
    group: "Wardrobe Host",
    default: true,
  })
  autoHideBodyRegions = true;

  @scriptProp({
    type: "object_array",
    label: "Slots",
    group: "Wardrobe Host",
    default: [],
    element: {
      type: "object",
      fields: [
        { name: "id", type: "string", label: "Slot", default: "default" },
        { name: "hideBodyRegionsCsv", type: "string", label: "Hide Regions", default: "" },
        { name: "exclusiveWithCsv", type: "string", label: "Exclusive With", default: "" },
        { name: "allowMultiple", type: "bool", label: "Allow Multiple", default: false },
      ],
    },
  })
  slots: Array<{
    id?: string;
    hideBodyRegionsCsv?: string;
    exclusiveWithCsv?: string;
    allowMultiple?: boolean;
  }> = [];

  @scriptProp({
    type: "object_array",
    label: "Body Regions",
    group: "Wardrobe Host",
    default: [],
    element: {
      type: "object",
      fields: [
        { name: "name", type: "string", label: "Region", default: "" },
        {
          name: "nodeId",
          type: "node",
          label: "Body Node",
          default: "",
          sceneNode: { kind: "node" },
        },
        {
          name: "useAsCalibrationReference",
          type: "bool",
          label: "Calibration Reference",
          default: true,
        },
      ],
    },
  })
  bodyRegions: Array<{
    name?: string;
    nodeId?: string;
    useAsCalibrationReference?: boolean;
  }> = [];
}
