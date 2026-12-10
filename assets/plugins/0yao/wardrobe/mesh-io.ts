import type { Nullable } from "@zephyr3d/base";
import { PBPrimitiveType } from "@zephyr3d/device";
import type { Mesh } from "@zephyr3d/scene";

async function readMeshVertexAttributeData(
  mesh: Mesh,
  semantic: "position" | "normal" | "blendIndices" | "blendWeights",
  minComponents: number,
): Promise<Nullable<Float32Array>> {
  const primitive = mesh.primitive;
  if (!primitive) {
    throw new Error("Mesh has no primitive.");
  }
  const info = primitive.getVertexBufferInfo(semantic);
  if (!info) {
    return null;
  }
  if (!info.type.isPrimitiveType() || info.type.cols < minComponents) {
    throw new Error(`Unsupported ${semantic} buffer format.`);
  }
  const vertexCount = primitive.getNumVertices();
  if (vertexCount <= 0) {
    return null;
  }
  const bytes = await info.buffer.getBufferSubData();
  const result = new Float32Array(vertexCount * minComponents);
  const scalarType = info.type.scalarType;
  const normalized = info.type.normalized;
  const componentByteSize = getPrimitiveScalarByteSize(scalarType);
  const baseByteOffset = info.drawOffset + info.offset;
  if (
    scalarType === PBPrimitiveType.F32 &&
    !normalized &&
    baseByteOffset % 4 === 0 &&
    info.stride % 4 === 0
  ) {
    const raw = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 2);
    const stride = info.stride >> 2;
    const srcOffset = baseByteOffset >> 2;
    for (let i = 0; i < vertexCount; i++) {
      const src = srcOffset + i * stride;
      const dst = i * minComponents;
      for (let c = 0; c < minComponents; c++) {
        result[dst + c] = raw[src + c];
      }
    }
    return result;
  }
  if (scalarType === PBPrimitiveType.F16) {
    throw new Error(`Unsupported ${semantic} buffer format.`);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < vertexCount; i++) {
    const src = baseByteOffset + i * info.stride;
    const dst = i * minComponents;
    for (let c = 0; c < minComponents; c++) {
      result[dst + c] = readPrimitiveScalar(
        view,
        src + c * componentByteSize,
        scalarType,
        normalized,
      );
    }
  }
  return result;
}

function getPrimitiveScalarByteSize(type: PBPrimitiveType) {
  switch (type) {
    case PBPrimitiveType.I16:
    case PBPrimitiveType.I16_NORM:
    case PBPrimitiveType.U16:
    case PBPrimitiveType.U16_NORM:
    case PBPrimitiveType.F16:
      return 2;
    case PBPrimitiveType.I32:
    case PBPrimitiveType.I32_NORM:
    case PBPrimitiveType.U32:
    case PBPrimitiveType.U32_NORM:
    case PBPrimitiveType.F32:
      return 4;
    default:
      return 1;
  }
}

function readPrimitiveScalar(
  view: DataView,
  byteOffset: number,
  scalarType: PBPrimitiveType,
  normalized: boolean,
) {
  switch (scalarType) {
    case PBPrimitiveType.I8:
    case PBPrimitiveType.I8_NORM: {
      const value = view.getInt8(byteOffset);
      return normalized ? Math.max(-1, value / 127) : value;
    }
    case PBPrimitiveType.U8:
    case PBPrimitiveType.U8_NORM: {
      const value = view.getUint8(byteOffset);
      return normalized ? value / 255 : value;
    }
    case PBPrimitiveType.I16:
    case PBPrimitiveType.I16_NORM: {
      const value = view.getInt16(byteOffset, true);
      return normalized ? Math.max(-1, value / 32767) : value;
    }
    case PBPrimitiveType.U16:
    case PBPrimitiveType.U16_NORM: {
      const value = view.getUint16(byteOffset, true);
      return normalized ? value / 65535 : value;
    }
    case PBPrimitiveType.I32:
    case PBPrimitiveType.I32_NORM: {
      const value = view.getInt32(byteOffset, true);
      return normalized ? Math.max(-1, value / 2147483647) : value;
    }
    case PBPrimitiveType.U32:
    case PBPrimitiveType.U32_NORM: {
      const value = view.getUint32(byteOffset, true);
      return normalized ? value / 4294967295 : value;
    }
    case PBPrimitiveType.F32:
      return view.getFloat32(byteOffset, true);
    default:
      throw new Error(`Unsupported vertex scalar type: ${scalarType}`);
  }
}

function buildNonIndexedTriangles(mesh: Mesh, vertexCount: number) {
  const primitive = mesh.primitive;
  if (!primitive || primitive.primitiveType !== "triangle-list") {
    throw new Error("Only triangle-list meshes are supported.");
  }
  const start = primitive.indexStart;
  const count = primitive.indexCount;
  if (count <= 0 || count % 3 !== 0 || start < 0 || start + count > vertexCount) {
    throw new Error("Invalid non-indexed triangle range.");
  }
  const indices = new Uint32Array(count);
  for (let i = 0; i < count; i++) {
    indices[i] = start + i;
  }
  return indices;
}

export async function readMeshPositionData(mesh: Mesh) {
  const positions = await readMeshVertexAttributeData(mesh, "position", 3);
  if (!positions) {
    throw new Error("Mesh has no position buffer.");
  }
  return positions;
}

export async function readMeshNormalData(mesh: Mesh) {
  return readMeshVertexAttributeData(mesh, "normal", 3);
}

export async function readMeshSkinningData(mesh: Mesh) {
  const [blendIndices, blendWeights] = await Promise.all([
    readMeshVertexAttributeData(mesh, "blendIndices", 4),
    readMeshVertexAttributeData(mesh, "blendWeights", 4),
  ]);
  return {
    blendIndices,
    blendWeights,
  };
}

export async function readMeshIndexData(mesh: Mesh) {
  const primitive = mesh.primitive;
  if (!primitive) {
    throw new Error("Mesh has no primitive.");
  }
  if (primitive.primitiveType !== "triangle-list") {
    throw new Error("Only triangle-list meshes are supported.");
  }
  const vertexCount = primitive.getNumVertices();
  const indexBuffer = primitive.getIndexBuffer();
  if (!indexBuffer) {
    return buildNonIndexedTriangles(mesh, vertexCount);
  }
  const start = primitive.indexStart;
  const count = primitive.indexCount;
  const bytes = await indexBuffer.getBufferSubData();
  if (indexBuffer.indexType.primitiveType === PBPrimitiveType.U16) {
    const src = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1);
    if (count <= 0 || count % 3 !== 0 || start < 0 || start + count > src.length) {
      throw new Error("Invalid index buffer range.");
    }
    const out = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = src[start + i];
    }
    return out;
  }
  const src = new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 2);
  if (count <= 0 || count % 3 !== 0 || start < 0 || start + count > src.length) {
    throw new Error("Invalid index buffer range.");
  }
  return src.slice(start, start + count);
}
