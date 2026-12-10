import { DRef, Vector3 } from "@zephyr3d/base";
import { BoundingBox, Primitive, type Mesh } from "@zephyr3d/scene";

export type RuntimePrimitiveOverride = {
  mesh: Mesh;
  originalPrimitiveRef: DRef<Primitive>;
  overridePrimitive: Primitive;
};

function computeBoundingBox(positions: Float32Array) {
  const min = new Vector3(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  const max = new Vector3(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    if (x < min.x) {
      min.x = x;
    }
    if (y < min.y) {
      min.y = y;
    }
    if (z < min.z) {
      min.z = z;
    }
    if (x > max.x) {
      max.x = x;
    }
    if (y > max.y) {
      max.y = y;
    }
    if (z > max.z) {
      max.z = z;
    }
  }
  if (!Number.isFinite(min.x)) {
    return new BoundingBox(new Vector3(), new Vector3());
  }
  return new BoundingBox(min, max);
}

function validatePositions(positions: Float32Array) {
  for (let i = 0; i < positions.length; i++) {
    const value = positions[i];
    if (!Number.isFinite(value) || Math.abs(value) > 1e4) {
      return {
        valid: false,
        index: i,
        value,
      };
    }
  }
  return {
    valid: true,
    index: -1,
    value: 0,
  };
}

export function createRuntimePrimitiveOverride(
  mesh: Mesh,
  positions: Float32Array | null,
  normals: Float32Array | null,
  indices?: Uint32Array | null,
) {
  const originalPrimitive = mesh.primitive;
  if (!originalPrimitive) {
    throw new Error("Mesh has no primitive.");
  }
  const originalPrimitiveRef = new DRef(originalPrimitive);
  const primitive = originalPrimitive.clone();
  if (positions) {
    const validation = validatePositions(positions);
    if (!validation.valid) {
      throw new Error(
        `Refusing runtime primitive override for ${String(mesh.name ?? "<unnamed>")}: invalid position at ${validation.index} = ${validation.value}`,
      );
    }
    primitive.removeVertexBuffer("position");
    primitive.createAndSetVertexBuffer("position_f32x3", positions);
  }
  if (positions && normals) {
    primitive.removeVertexBuffer("normal");
    primitive.createAndSetVertexBuffer("normal_f32x3", normals);
  }
  if (indices) {
    primitive.createAndSetIndexBuffer(indices);
    primitive.indexStart = 0;
    primitive.indexCount = indices.length;
  }
  if (positions) {
    primitive.setBoundingVolume(computeBoundingBox(positions));
  }
  mesh.primitive = primitive;
  mesh.scene?.queueUpdateNode(mesh);
  return {
    mesh,
    originalPrimitiveRef,
    overridePrimitive: primitive,
  } satisfies RuntimePrimitiveOverride;
}

export function restoreRuntimePrimitiveOverride(state: RuntimePrimitiveOverride) {
  const originalPrimitive = state.originalPrimitiveRef.get();
  try {
    if (originalPrimitive && state.mesh.primitive === state.overridePrimitive) {
      state.mesh.primitive = originalPrimitive;
      state.mesh.scene?.queueUpdateNode(state.mesh);
    }
  } finally {
    state.originalPrimitiveRef.dispose();
  }
}
