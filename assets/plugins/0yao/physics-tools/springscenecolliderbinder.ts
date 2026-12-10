import { Vector3 } from "@zephyr3d/base";
import {
  createBoxCollider,
  createCapsuleCollider,
  createPlaneCollider,
  createSphereCollider,
  RuntimeScript,
  scriptProp,
  SpringModifier,
  type SceneNode,
  type SpringCollider,
} from "@zephyr3d/scene";

type SceneColliderType = "sphere" | "capsule" | "plane" | "box";

type SceneColliderConfig = {
  type?: SceneColliderType;
  enabled?: boolean;
  offset?: unknown;
  endOffset?: unknown;
  radius?: unknown;
  normal?: unknown;
  sizeX?: unknown;
  sizeY?: unknown;
  sizeZ?: unknown;
};

type SceneColliderEntry = {
  node: SceneNode;
  config: SceneColliderConfig;
  unitScale: number;
};

type SpringSystemWithColliders = {
  colliders: SpringCollider[];
  addCollider(collider: SpringCollider): void;
  removeCollider?(collider: SpringCollider): boolean;
};

type RuntimeColliderRegistration = {
  system: SpringSystemWithColliders;
  collider: SpringCollider;
};

// Runtime-only ownership shared with the publisher; never serialized to assets.
const BAKED_COLLIDERS = Symbol.for("com.0yao.physics-tools.spring.bakedColliders");

function isPublishedCharacterNode(node: SceneNode) {
  for (let current: SceneNode | null = node; current; current = current.parent) {
    const runtime = Reflect.get(current.metaData ?? {}, "smartOutfitRuntime");
    if (runtime?.compiler === "smart-outfit") {
      return true;
    }
  }
  return false;
}

function parseCapsuleDistance(value: unknown, fallback: number, scale: number) {
  let distance = Math.abs(fallback);
  if (typeof value === "number" && Number.isFinite(value)) {
    distance = Math.abs(value);
  } else if (Array.isArray(value) && value.length >= 3) {
    const x = Number(value[0]) || 0;
    const y = Number(value[1]) || 0;
    const z = Number(value[2]) || 0;
    distance =
      (Math.abs(x) > 1e-6 ? Math.abs(x) : Math.hypot(x, y, z)) || distance;
  }
  return Math.max(0.0001 * scale, distance * scale);
}

function parsePlaneNormalY(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 0 ? -1 : 1;
  }
  if (Array.isArray(value) && value.length >= 3) {
    return (Number(value[1]) || 0) < 0 ? -1 : 1;
  }
  return 1;
}

function getSceneColliderEntry(node: SceneNode): SceneColliderEntry | null {
  const meta = (node as any)?.metaData;
  const sceneCollider = meta?.sceneCollider;
  if (sceneCollider && typeof sceneCollider === "object") {
    return { node, config: sceneCollider, unitScale: 1 };
  }
  const legacyCollider = meta?.springCollider;
  if (legacyCollider && typeof legacyCollider === "object") {
    return { node, config: legacyCollider, unitScale: 0.1 };
  }
  return null;
}

function collectSceneColliders(root: SceneNode) {
  const entries: SceneColliderEntry[] = [];
  const collect = (node: SceneNode) => {
    if (isPublishedCharacterNode(node)) return;
    const entry = getSceneColliderEntry(node);
    if (
      entry &&
      (entry.config.type === "sphere" ||
        entry.config.type === "capsule" ||
        entry.config.type === "plane" ||
        entry.config.type === "box")
    ) {
      entries.push(entry);
    }
  };
  collect(root);
  root.iterate?.((node: SceneNode) => {
    collect(node);
    return false;
  });
  return entries;
}

function collectSpringSystems(root: SceneNode) {
  const rigs = new Set<any>();
  const publishedRigs = new Set<any>();
  const systems = new Set<SpringSystemWithColliders>();
  const collect = (node: SceneNode) => {
    const animationSet = (node as any).animationSet;
    const published = isPublishedCharacterNode(node);
    for (const ref of animationSet?.rigs ?? []) {
      const rig = ref?.get?.();
      if (rig) {
        if (published) publishedRigs.add(rig);
        rigs.add(rig);
      }
    }
    for (const ref of animationSet?.skeletons ?? []) {
      const binding = ref?.get?.();
      if (binding?.rig) {
        if (published) publishedRigs.add(binding.rig);
        rigs.add(binding.rig);
      } else if (Array.isArray(binding?.modifiers)) {
        if (published) publishedRigs.add(binding);
        rigs.add(binding);
      }
    }
  };
  collect(root);
  root.iterate?.((node: SceneNode) => {
    collect(node);
    return false;
  });
  for (const rig of rigs) {
    for (const modifier of rig.modifiers ?? []) {
      if (modifier instanceof SpringModifier) {
        if (publishedRigs.has(rig)) {
          Reflect.set(modifier.springSystem, BAKED_COLLIDERS, true);
        }
        if (Reflect.get(modifier.springSystem, BAKED_COLLIDERS)) continue;
        systems.add(
          modifier.springSystem as unknown as SpringSystemWithColliders,
        );
      }
    }
  }
  return [...systems];
}

function resolveSceneRoot(host: unknown): SceneNode | null {
  const candidate = host as any;
  return candidate?.rootNode ?? candidate?.scene?.rootNode ?? candidate ?? null;
}

function createCollider(entry: SceneColliderEntry): SpringCollider {
  const { node, config, unitScale } = entry;
  let collider: SpringCollider;
  if (config.type === "capsule") {
    collider = createCapsuleCollider(
      new Vector3(parseCapsuleDistance(config.offset, 0.1, unitScale), 0, 0),
      new Vector3(
        -parseCapsuleDistance(config.endOffset, 0.1, unitScale),
        0,
        0,
      ),
      Math.max(0, (Number(config.radius) || 0.1) * unitScale),
      node,
    );
    (collider as any).localRadiusScaleRef = 1;
  } else if (config.type === "plane") {
    collider = createPlaneCollider(
      Vector3.zero(),
      new Vector3(0, parsePlaneNormalY(config.normal), 0),
      node,
    );
  } else if (config.type === "box") {
    collider = createBoxCollider(
      Vector3.zero(),
      new Vector3(
        Math.max(0.0001, (Number(config.sizeX) || 0.3) * 0.5 * unitScale),
        Math.max(0.0001, (Number(config.sizeY) || 0.3) * 0.5 * unitScale),
        Math.max(0.0001, (Number(config.sizeZ) || 0.3) * 0.5 * unitScale),
      ),
      node,
    );
  } else {
    collider = createSphereCollider(
      Vector3.zero(),
      Math.max(0, (Number(config.radius) || 0.15) * unitScale),
      node,
    );
    (collider as any).localRadiusScaleRef = 1;
  }
  collider.enabled = config.enabled !== false;
  return collider;
}

function hasCollider(
  system: SpringSystemWithColliders,
  entry: SceneColliderEntry,
) {
  return system.colliders.some(
    (collider) =>
      collider.node === entry.node && collider.type === entry.config.type,
  );
}

export default class SpringSceneColliderBinder extends RuntimeScript<any> {
  @scriptProp({ type: "bool", label: "Enabled", default: true })
  enabled = true;

  @scriptProp({
    type: "int",
    label: "Scan Delay Frames",
    default: 2,
    minValue: 0,
    maxValue: 600,
  })
  scanDelayFrames = 2;

  private _host: unknown = null;
  private _root: SceneNode | null = null;
  private _delayFrames = 0;
  private _pending = false;
  private _wasEnabled = true;
  private _registrations: RuntimeColliderRegistration[] = [];
  private readonly _onRefresh = (request?: { immediate?: boolean }) => {
    this._pending = true;
    this._delayFrames = Math.max(0, Math.trunc(this.scanDelayFrames));
    if (request?.immediate && this.enabled) this.refreshColliders();
  };

  onAttached(host: unknown) {
    this.unsubscribe();
    this.removeRuntimeColliders();
    this._host = host;
    this._root = resolveSceneRoot(host);
    (this._root as any)?.on("springcollidersrefresh", this._onRefresh);
    this._wasEnabled = this.enabled;
    this._onRefresh();
  }

  onUpdate() {
    if (!this.enabled || !this._host) {
      if (this._wasEnabled) this.removeRuntimeColliders();
      this._wasEnabled = false;
      return;
    }
    if (!this._wasEnabled) {
      this._wasEnabled = true;
      this._onRefresh();
    }
    if (!this._pending) return;
    if (this._delayFrames > 0) {
      this._delayFrames -= 1;
      return;
    }
    this.refreshColliders();
  }

  private refreshColliders() {
    this._pending = false;
    const root = this._root;
    if (!root) {
      this.removeRuntimeColliders();
      return;
    }
    const colliderEntries = collectSceneColliders(root);
    const springSystems = collectSpringSystems(root);
    const activeSystems = new Set(springSystems);
    const colliderNodes = new Set(colliderEntries.map((entry) => entry.node));
    this._registrations = this._registrations.filter((registration) => {
      const { system, collider } = registration;
      if (Reflect.get(system, BAKED_COLLIDERS)) return false;
      if (
        !activeSystems.has(system) ||
        !colliderNodes.has(collider.node!)
      ) {
        system.removeCollider?.(collider);
        return false;
      }
      return system.colliders.includes(collider);
    });
    let addedColliders = 0;
    for (const system of springSystems) {
      for (const entry of colliderEntries) {
        if (hasCollider(system, entry)) {
          continue;
        }
        const collider = createCollider(entry);
        system.addCollider(collider);
        this._registrations.push({
          system,
          collider,
        });
        addedColliders += 1;
      }
    }
    if (addedColliders > 0) {
      console.info(
        `[SpringSceneColliderBinder] scanned ${colliderEntries.length} collider(s) and ${springSystems.length} Spring system(s); added ${addedColliders} runtime collider(s).`,
      );
    }
  }

  onDetached(host: unknown) {
    if (host === this._host) {
      this.unsubscribe();
      this.removeRuntimeColliders();
      this._host = null;
    }
  }

  onDestroy() {
    this.unsubscribe();
    this.removeRuntimeColliders();
    this._host = null;
  }

  private unsubscribe() {
    (this._root as any)?.off("springcollidersrefresh", this._onRefresh);
    this._root = null;
    this._pending = false;
  }

  private removeRuntimeColliders() {
    for (const { system, collider } of this._registrations) {
      if (Reflect.get(system, BAKED_COLLIDERS)) continue;
      system.removeCollider?.(collider);
    }
    this._registrations = [];
  }
}
