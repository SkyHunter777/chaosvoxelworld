import { SceneNode, Scene, getEngine, createTransformAccess } from '@zephyr3d/scene';
import { Quaternion, Vector3 } from '@zephyr3d/base';

function _define_property$5(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
function _object_spread$3(target) {
    for(var i = 1; i < arguments.length; i++){
        var source = arguments[i] != null ? arguments[i] : {};
        var ownKeys = Object.keys(source);
        if (typeof Object.getOwnPropertySymbols === "function") {
            ownKeys = ownKeys.concat(Object.getOwnPropertySymbols(source).filter(function(sym) {
                return Object.getOwnPropertyDescriptor(source, sym).enumerable;
            }));
        }
        ownKeys.forEach(function(key) {
            _define_property$5(target, key, source[key]);
        });
    }
    return target;
}
const METAHUMAN_HEAD_AUTHORING_METADATA_KEY = "com.0yao.metahuman.head";
const METAHUMAN_HEAD_AUTHORING_METADATA_VERSION = 1;
const UE_TEMPLATE_AUTHORING_METADATA_KEY = "com.0yao.ue.template";
const UE_TEMPLATE_AUTHORING_METADATA_VERSION = 1;
function normalizeMetaHumanHeadAuthoringConfig(value) {
    const metahuman = resolveMetaHumanFlag(value === null || value === undefined ? undefined : value.metahuman);
    return {
        baseRigLogicPath: metahuman ? normalizeJsonAssetPath(value === null || value === undefined ? undefined : value.baseRigLogicPath, "base RigLogic path") : normalizeOptionalJsonAssetPath(value === null || value === undefined ? undefined : value.baseRigLogicPath),
        dnaPath: metahuman ? normalizeOptionalDnaAssetPath(value === null || value === undefined ? undefined : value.dnaPath) : "",
        metahuman,
        ueTemplateName: normalizeOptionalUETemplateName(value === null || value === undefined ? undefined : value.ueTemplateName)
    };
}
function getUECharacterTemplateAuthoringConfig(host) {
    const metaHumanConfig = getMetaHumanHeadAuthoringConfig(host);
    if (metaHumanConfig) {
        return {
            metahuman: true,
            ueTemplateName: metaHumanConfig.ueTemplateName
        };
    }
    if (!hasUECharacterTemplateAuthoringMetadata(host)) {
        return null;
    }
    const metadata = host.metaData[UE_TEMPLATE_AUTHORING_METADATA_KEY];
    if (!isRecord$1(metadata) || metadata.version !== UE_TEMPLATE_AUTHORING_METADATA_VERSION) {
        throw new Error(`Unsupported UE template authoring metadata version ${String(isRecord$1(metadata) ? metadata.version : undefined)}.`);
    }
    if (!isRecord$1(metadata) || !isRecord$1(metadata.config)) {
        throw new Error("UE template authoring metadata has no config object.");
    }
    if (metadata.config.metahuman !== false) {
        throw new Error("Generic UE template authoring metadata must set metahuman=false.");
    }
    return {
        metahuman: false,
        ueTemplateName: normalizeOptionalUETemplateName(metadata.config.ueTemplateName)
    };
}
function hasUECharacterTemplateAuthoringMetadata(host) {
    return isRecord$1(host === null || host === undefined ? undefined : host.metaData) && Object.prototype.hasOwnProperty.call(host.metaData, UE_TEMPLATE_AUTHORING_METADATA_KEY);
}
function setUECharacterTemplateAuthoringConfig(host, value) {
    const config = normalizeUECharacterTemplateAuthoringConfig(value);
    const metadata = isRecord$1(host.metaData) ? _object_spread$3({}, host.metaData) : {};
    metadata[UE_TEMPLATE_AUTHORING_METADATA_KEY] = {
        version: UE_TEMPLATE_AUTHORING_METADATA_VERSION,
        config
    };
    host.metaData = metadata;
    return config;
}
function normalizeUECharacterTemplateAuthoringConfig(value) {
    if ((value === null || value === undefined ? undefined : value.metahuman) !== undefined && typeof value.metahuman !== "boolean") {
        throw new Error("UE template metahuman flag must be a boolean.");
    }
    return {
        metahuman: (value === null || value === undefined ? undefined : value.metahuman) === true,
        ueTemplateName: normalizeOptionalUETemplateName(value === null || value === undefined ? undefined : value.ueTemplateName)
    };
}
function clearUECharacterTemplateAuthoringConfig(host) {
    if (!hasUECharacterTemplateAuthoringMetadata(host)) {
        return false;
    }
    const metadata = _object_spread$3({}, host.metaData);
    delete metadata[UE_TEMPLATE_AUTHORING_METADATA_KEY];
    host.metaData = Object.keys(metadata).length > 0 ? metadata : null;
    return true;
}
function hasMetaHumanHeadAuthoringMetadata(host) {
    return isRecord$1(host === null || host === undefined ? undefined : host.metaData) && Object.prototype.hasOwnProperty.call(host.metaData, METAHUMAN_HEAD_AUTHORING_METADATA_KEY);
}
function getMetaHumanHeadAuthoringConfig(host) {
    if (!hasMetaHumanHeadAuthoringMetadata(host)) {
        return null;
    }
    const metadata = host.metaData[METAHUMAN_HEAD_AUTHORING_METADATA_KEY];
    if (!isRecord$1(metadata)) {
        throw new Error("MetaHuman head authoring metadata is not an object.");
    }
    if (metadata.version !== METAHUMAN_HEAD_AUTHORING_METADATA_VERSION) {
        throw new Error(`Unsupported MetaHuman head authoring metadata version ${String(metadata.version)}.`);
    }
    if (!isRecord$1(metadata.config)) {
        throw new Error("MetaHuman head authoring metadata has no config object.");
    }
    return normalizeMetaHumanHeadAuthoringConfig(metadata.config);
}
function setMetaHumanHeadAuthoringConfig(host, value) {
    const config = normalizeMetaHumanHeadAuthoringConfig(value);
    const metadata = isRecord$1(host.metaData) ? _object_spread$3({}, host.metaData) : {};
    metadata[METAHUMAN_HEAD_AUTHORING_METADATA_KEY] = {
        version: METAHUMAN_HEAD_AUTHORING_METADATA_VERSION,
        config
    };
    host.metaData = metadata;
    return config;
}
function clearMetaHumanHeadAuthoringConfig(host) {
    if (!hasMetaHumanHeadAuthoringMetadata(host)) {
        return false;
    }
    const metadata = _object_spread$3({}, host.metaData);
    delete metadata[METAHUMAN_HEAD_AUTHORING_METADATA_KEY];
    host.metaData = Object.keys(metadata).length > 0 ? metadata : null;
    return true;
}
function normalizeJsonAssetPath(value, label) {
    const path = String(value !== null && value !== undefined ? value : "").trim().replace(/\\/g, "/");
    if (!path.startsWith("/assets/") || !path.toLowerCase().endsWith(".json")) {
        throw new Error(`MetaHuman ${label} must be an absolute /assets/*.json path.`);
    }
    if (path.includes("?") || path.includes("#") || path.split("/").includes("..")) {
        throw new Error(`MetaHuman ${label} contains an unsupported path segment.`);
    }
    return path;
}
function normalizeOptionalDnaAssetPath(value) {
    const path = String(value !== null && value !== undefined ? value : "").trim().replace(/\\/g, "/");
    if (!path) return "";
    if (!path.startsWith("/assets/") || !path.toLowerCase().endsWith(".dna")) {
        throw new Error("MetaHuman DNA path must be an absolute /assets/*.dna path.");
    }
    if (path.includes("?") || path.includes("#") || path.split("/").includes("..")) {
        throw new Error("MetaHuman DNA path contains an unsupported path segment.");
    }
    return path;
}
function normalizeOptionalJsonAssetPath(value) {
    const path = String(value !== null && value !== undefined ? value : "").trim().replace(/\\/g, "/");
    if (!path) return "";
    return normalizeJsonAssetPath(path, "base RigLogic path");
}
function resolveMetaHumanFlag(value) {
    if (value !== undefined && typeof value !== "boolean") {
        throw new Error("MetaHuman template flag must be a boolean.");
    }
    return value !== false;
}
function normalizeOptionalUETemplateName(value) {
    if (value !== undefined && typeof value !== "string") {
        throw new Error("MetaHuman UE template name must be a string.");
    }
    const name = String(value !== null && value !== undefined ? value : "").trim();
    if (name && !/^[A-Za-z0-9_]+$/.test(name)) {
        throw new Error("MetaHuman UE template name must contain only letters, digits and underscores.");
    }
    return name;
}
function isRecord$1(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

const signed = (source, target, scale = 1)=>({
        source,
        target,
        scale,
        range: "signed"
    });
const unit = (source, target, scale = 1)=>({
        source,
        target,
        scale,
        range: "unit"
    });
const MH6_ARKIT_MAPPINGS = [
    unit("browDownLeft", "CTRL_L_brow_down.ty"),
    unit("browDownRight", "CTRL_R_brow_down.ty"),
    unit("browInnerUp", "CTRL_L_brow_raiseIn.ty"),
    unit("browInnerUp", "CTRL_R_brow_raiseIn.ty"),
    unit("browOuterUpLeft", "CTRL_L_brow_raiseOut.ty"),
    unit("browOuterUpRight", "CTRL_R_brow_raiseOut.ty"),
    unit("cheekPuff", "CTRL_L_mouth_suckBlow.ty"),
    unit("cheekPuff", "CTRL_R_mouth_suckBlow.ty"),
    unit("cheekSquintLeft", "CTRL_L_eye_cheekRaise.ty"),
    unit("cheekSquintRight", "CTRL_R_eye_cheekRaise.ty"),
    signed("eyeBlinkLeft", "CTRL_L_eye_blink.ty"),
    signed("eyeBlinkRight", "CTRL_R_eye_blink.ty"),
    signed("eyeWideLeft", "CTRL_L_eye_blink.ty", -1),
    signed("eyeWideRight", "CTRL_R_eye_blink.ty", -1),
    signed("eyeLookUpLeft", "CTRL_L_eye.ty"),
    signed("eyeLookUpRight", "CTRL_R_eye.ty"),
    signed("eyeLookDownLeft", "CTRL_L_eye.ty", -1),
    signed("eyeLookDownRight", "CTRL_R_eye.ty", -1),
    signed("eyeLookInLeft", "CTRL_L_eye.tx"),
    signed("eyeLookInRight", "CTRL_R_eye.tx", -1),
    signed("eyeLookOutLeft", "CTRL_L_eye.tx", -1),
    signed("eyeLookOutRight", "CTRL_R_eye.tx"),
    unit("eyeSquintLeft", "CTRL_L_eye_squintInner.ty"),
    unit("eyeSquintRight", "CTRL_R_eye_squintInner.ty"),
    signed("jawForward", "CTRL_C_jaw_fwdBack.ty", -1),
    signed("jawLeft", "CTRL_C_jaw.tx", -1),
    unit("jawOpen", "CTRL_C_jaw.ty"),
    signed("jawRight", "CTRL_C_jaw.tx"),
    unit("mouthClose", "CTRL_L_mouth_lipsTogetherU.ty"),
    unit("mouthClose", "CTRL_R_mouth_lipsTogetherU.ty"),
    unit("mouthClose", "CTRL_L_mouth_lipsTogetherD.ty"),
    unit("mouthClose", "CTRL_R_mouth_lipsTogetherD.ty"),
    signed("mouthLeft", "CTRL_C_mouth.tx"),
    signed("mouthRight", "CTRL_C_mouth.tx", -1),
    unit("mouthDimpleLeft", "CTRL_L_mouth_dimple.ty"),
    unit("mouthDimpleRight", "CTRL_R_mouth_dimple.ty"),
    unit("mouthFrownLeft", "CTRL_L_mouth_cornerDepress.ty"),
    unit("mouthFrownRight", "CTRL_R_mouth_cornerDepress.ty"),
    unit("mouthFunnel", "CTRL_L_mouth_funnelU.ty"),
    unit("mouthFunnel", "CTRL_R_mouth_funnelU.ty"),
    unit("mouthFunnel", "CTRL_L_mouth_funnelD.ty"),
    unit("mouthFunnel", "CTRL_R_mouth_funnelD.ty"),
    unit("mouthLowerDownLeft", "CTRL_L_mouth_lowerLipDepress.ty"),
    unit("mouthLowerDownRight", "CTRL_R_mouth_lowerLipDepress.ty"),
    unit("mouthPressLeft", "CTRL_L_mouth_pressU.ty"),
    unit("mouthPressLeft", "CTRL_L_mouth_pressD.ty"),
    unit("mouthPressRight", "CTRL_R_mouth_pressU.ty"),
    unit("mouthPressRight", "CTRL_R_mouth_pressD.ty"),
    unit("mouthPucker", "CTRL_L_mouth_purseU.ty"),
    unit("mouthPucker", "CTRL_R_mouth_purseU.ty"),
    unit("mouthPucker", "CTRL_L_mouth_purseD.ty"),
    unit("mouthPucker", "CTRL_R_mouth_purseD.ty"),
    unit("mouthRollUpper", "CTRL_L_mouth_lipsRollU.ty"),
    unit("mouthRollUpper", "CTRL_R_mouth_lipsRollU.ty"),
    unit("mouthRollLower", "CTRL_L_mouth_lipsRollD.ty"),
    unit("mouthRollLower", "CTRL_R_mouth_lipsRollD.ty"),
    unit("mouthShrugUpper", "CTRL_L_mouth_upperLipRaise.ty"),
    unit("mouthShrugUpper", "CTRL_R_mouth_upperLipRaise.ty"),
    unit("mouthShrugLower", "CTRL_L_mouth_lowerLipDepress.ty"),
    unit("mouthShrugLower", "CTRL_R_mouth_lowerLipDepress.ty"),
    unit("mouthSmileLeft", "CTRL_L_mouth_cornerPull.ty"),
    unit("mouthSmileRight", "CTRL_R_mouth_cornerPull.ty"),
    unit("mouthStretchLeft", "CTRL_L_mouth_stretch.ty"),
    unit("mouthStretchRight", "CTRL_R_mouth_stretch.ty"),
    unit("mouthUpperUpLeft", "CTRL_L_mouth_upperLipRaise.ty"),
    unit("mouthUpperUpRight", "CTRL_R_mouth_upperLipRaise.ty"),
    unit("noseSneerLeft", "CTRL_L_nose_wrinkleUpper.ty"),
    unit("noseSneerRight", "CTRL_R_nose_wrinkleUpper.ty"),
    signed("tongueOut", "CTRL_C_tongue_inOut.ty", -1)
];
function clampMappedValue(value, range) {
    return range === "unit" ? Math.max(0, Math.min(1, value)) : Math.max(-1, Math.min(1, value));
}
function arkitBlendShapeSamplesToWeights(samples) {
    const weights = {};
    for (const sample of samples !== null && samples !== undefined ? samples : []){
        var _ref, _ref1;
        const name = String((_ref = sample === null || sample === undefined ? undefined : sample.categoryName) !== null && _ref !== undefined ? _ref : "").trim();
        const value = Number((_ref1 = sample === null || sample === undefined ? undefined : sample.score) !== null && _ref1 !== undefined ? _ref1 : 0);
        if (name && Number.isFinite(value)) {
            weights[name] = Math.max(0, Math.min(1, value));
        }
    }
    return weights;
}
function mapArkitWeightsToMetaHumanGui(weights) {
    const result = {};
    for (const mapping of MH6_ARKIT_MAPPINGS){
        var _weights_mapping_source, _result_mapping_target;
        const sourceValue = Number((_weights_mapping_source = weights[mapping.source]) !== null && _weights_mapping_source !== undefined ? _weights_mapping_source : 0);
        if (!Number.isFinite(sourceValue) || Math.abs(sourceValue) <= 1e-6) {
            continue;
        }
        result[mapping.target] = clampMappedValue(((_result_mapping_target = result[mapping.target]) !== null && _result_mapping_target !== undefined ? _result_mapping_target : 0) + sourceValue * mapping.scale, mapping.range);
    }
    return result;
}
function getMetaHumanArkitMappingCount() {
    return MH6_ARKIT_MAPPINGS.length;
}

function _define_property$4(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
function _object_spread$2(target) {
    for(var i = 1; i < arguments.length; i++){
        var source = arguments[i] != null ? arguments[i] : {};
        var ownKeys = Object.keys(source);
        if (typeof Object.getOwnPropertySymbols === "function") {
            ownKeys = ownKeys.concat(Object.getOwnPropertySymbols(source).filter(function(sym) {
                return Object.getOwnPropertyDescriptor(source, sym).enumerable;
            }));
        }
        ownKeys.forEach(function(key) {
            _define_property$4(target, key, source[key]);
        });
    }
    return target;
}
function ownKeys$1(object, enumerableOnly) {
    var keys = Object.keys(object);
    if (Object.getOwnPropertySymbols) {
        var symbols = Object.getOwnPropertySymbols(object);
        keys.push.apply(keys, symbols);
    }
    return keys;
}
function _object_spread_props$1(target, source) {
    source = source != null ? source : {};
    if (Object.getOwnPropertyDescriptors) {
        Object.defineProperties(target, Object.getOwnPropertyDescriptors(source));
    } else {
        ownKeys$1(Object(source)).forEach(function(key) {
            Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(source, key));
        });
    }
    return target;
}
function isRecord(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
}
function asArray(value) {
    return Array.isArray(value) ? value : [];
}
function asFiniteNumber(value, fallback = 0) {
    return Number.isFinite(value) ? Number(value) : fallback;
}
function asStringArray$1(value) {
    return asArray(value).map((item)=>String(item !== null && item !== undefined ? item : "").trim()).filter((item)=>!!item);
}
function asIntegerArray(value) {
    return asArray(value).map((item)=>Math.trunc(asFiniteNumber(item, Number.NaN))).filter((item)=>Number.isFinite(item));
}
function asVec2(value, fallback) {
    if (!Array.isArray(value) || value.length < 2) {
        return fallback;
    }
    return [
        asFiniteNumber(value[0], fallback[0]),
        asFiniteNumber(value[1], fallback[1])
    ];
}
function asFrame(value) {
    if (!isRecord(value)) {
        return null;
    }
    const min = asVec2(value.min, [
        0,
        0
    ]);
    const max = asVec2(value.max, [
        0,
        0
    ]);
    return {
        min: [
            Math.min(min[0], max[0]),
            Math.min(min[1], max[1])
        ],
        max: [
            Math.max(min[0], max[0]),
            Math.max(min[1], max[1])
        ]
    };
}
function asColor(value) {
    const raw = asArray(value);
    const r = Math.max(0, Math.min(1, asFiniteNumber(raw[0], 1)));
    const g = Math.max(0, Math.min(1, asFiniteNumber(raw[1], 0.85)));
    const b = Math.max(0, Math.min(1, asFiniteNumber(raw[2], 0.25)));
    const a = Math.max(0.2, Math.min(1, asFiniteNumber(raw[3], 1)));
    return [
        r,
        g,
        b,
        a
    ];
}
function humanizeControlName(name) {
    return name.replace(/^CTRL_/, "").replace(/^FRM_/, "").replace(/^GRP_/, "").replace(/_/g, " ").trim();
}
function getBoundaryEdges(faceCounts, faceConnects) {
    const edgeCounts = new Map();
    let offset = 0;
    for (const faceCount of faceCounts){
        if (faceCount < 2 || offset + faceCount > faceConnects.length) {
            offset += Math.max(faceCount, 0);
            continue;
        }
        const indices = faceConnects.slice(offset, offset + faceCount);
        offset += faceCount;
        if (faceCount === 2) {
            const edge = [
                indices[0],
                indices[1]
            ];
            const key = edge[0] <= edge[1] ? `${edge[0]}:${edge[1]}` : `${edge[1]}:${edge[0]}`;
            edgeCounts.set(key, {
                edge,
                count: 1
            });
            continue;
        }
        for(let i = 0; i < indices.length; i++){
            const a = indices[i];
            const b = indices[(i + 1) % indices.length];
            const key = a <= b ? `${a}:${b}` : `${b}:${a}`;
            const existing = edgeCounts.get(key);
            if (existing) {
                existing.count += 1;
            } else {
                edgeCounts.set(key, {
                    edge: [
                        a,
                        b
                    ],
                    count: 1
                });
            }
        }
    }
    return Array.from(edgeCounts.values()).filter((item)=>item.count === 1).map((item)=>item.edge);
}
function parseShape(value) {
    if (!isRecord(value)) {
        return null;
    }
    const vertices = asArray(value.vertices).map((item)=>asVec2(item, [
            0,
            0
        ])).filter((item)=>Number.isFinite(item[0]) && Number.isFinite(item[1]));
    const faceCounts = asIntegerArray(value.face_counts).filter((item)=>item > 0);
    const faceConnects = asIntegerArray(value.face_connects);
    if (vertices.length === 0 || faceCounts.length === 0 || faceConnects.length === 0) {
        return null;
    }
    const maxIndex = vertices.length - 1;
    const clampedFaceConnects = faceConnects.map((item)=>Math.max(0, Math.min(maxIndex, item)));
    return {
        vertices,
        faceCounts,
        faceConnects: clampedFaceConnects,
        boundaryEdges: getBoundaryEdges(faceCounts, clampedFaceConnects)
    };
}
function parseShapes(value) {
    if (!isRecord(value)) {
        return {};
    }
    const result = {};
    for (const [name, shapeValue] of Object.entries(value)){
        const shape = parseShape(shapeValue);
        if (shape) {
            result[name] = shape;
        }
    }
    return result;
}
function parseRenderable(value) {
    var _value_name, _value_parent, _value_shape;
    if (!isRecord(value)) {
        return null;
    }
    const name = String((_value_name = value.name) !== null && _value_name !== undefined ? _value_name : "").trim();
    if (!name) {
        return null;
    }
    return {
        name,
        parent: String((_value_parent = value.parent) !== null && _value_parent !== undefined ? _value_parent : "").trim(),
        position: asVec2(value.position, [
            0,
            0
        ]),
        zOrder: asFiniteNumber(value.z_order, 0),
        rotation: asFiniteNumber(value.rotation, 0),
        scale: asVec2(value.scale, [
            1,
            1
        ]),
        visible: value.visible !== false,
        color: asColor(value.color),
        frame: asFrame(value.frame),
        shape: String((_value_shape = value.shape) !== null && _value_shape !== undefined ? _value_shape : "").trim()
    };
}
function parseAxisDestination(value) {
    var _value_target;
    if (!isRecord(value)) {
        return null;
    }
    const target = String((_value_target = value.target) !== null && _value_target !== undefined ? _value_target : "").trim();
    if (!target) {
        return null;
    }
    return {
        target,
        dstMin: asFiniteNumber(value.dst_min, 0),
        dstMax: asFiniteNumber(value.dst_max, 0)
    };
}
function parseMirrorLink(value) {
    var _value_source, _value_target, _value_channel;
    if (!isRecord(value)) {
        return null;
    }
    const source = String((_value_source = value.source) !== null && _value_source !== undefined ? _value_source : "").trim();
    const target = String((_value_target = value.target) !== null && _value_target !== undefined ? _value_target : "").trim();
    const channel = String((_value_channel = value.channel) !== null && _value_channel !== undefined ? _value_channel : "").trim();
    if (!source || !target || !channel) {
        return null;
    }
    return {
        source,
        target,
        channel
    };
}
function parseAxis(value) {
    var _value_axis;
    if (!isRecord(value)) {
        return null;
    }
    const axis = String((_value_axis = value.axis) !== null && _value_axis !== undefined ? _value_axis : "").trim();
    if (!axis) {
        return null;
    }
    return {
        axis,
        srcMin: asFiniteNumber(value.src_min, 0),
        srcMax: asFiniteNumber(value.src_max, 0),
        hasDownstream: value.has_downstream === true,
        destinations: asArray(value.destinations).map((item)=>parseAxisDestination(item)).filter((item)=>!!item)
    };
}
function parseControl(value) {
    var _value_side, _value_region;
    if (!isRecord(value)) {
        return null;
    }
    const renderable = parseRenderable(value);
    if (!renderable) {
        return null;
    }
    return _object_spread_props$1(_object_spread$2({}, renderable), {
        label: humanizeControlName(renderable.name),
        side: String((_value_side = value.side) !== null && _value_side !== undefined ? _value_side : "").trim() || undefined,
        region: String((_value_region = value.region) !== null && _value_region !== undefined ? _value_region : "").trim() || undefined,
        locked: asStringArray$1(value.locked),
        axes: asArray(value.axes).map((item)=>parseAxis(item)).filter((item)=>!!item)
    });
}
function computeExtents(controls, explicitExtents) {
    if (explicitExtents) {
        return explicitExtents;
    }
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const control of controls){
        const frame = control.frame;
        if (frame) {
            minX = Math.min(minX, frame.min[0]);
            minY = Math.min(minY, frame.min[1]);
            maxX = Math.max(maxX, frame.max[0]);
            maxY = Math.max(maxY, frame.max[1]);
        } else {
            minX = Math.min(minX, control.position[0] - 0.2);
            minY = Math.min(minY, control.position[1] - 0.2);
            maxX = Math.max(maxX, control.position[0] + 0.2);
            maxY = Math.max(maxY, control.position[1] + 0.2);
        }
    }
    if (!Number.isFinite(minX)) {
        return null;
    }
    return {
        min: [
            minX,
            minY
        ],
        max: [
            maxX,
            maxY
        ]
    };
}
function summarizeSection(controls, groups, decorations, helpers) {
    let mappedAxes = 0;
    const sampleControls = [];
    for (const control of controls){
        mappedAxes += control.axes.length;
        if (sampleControls.length < 12) {
            sampleControls.push(control.name);
        }
    }
    return {
        controls: controls.length,
        groups: groups.length,
        decorations: decorations.length,
        helpers: helpers.length,
        mappedAxes,
        sampleControls
    };
}
function parseSection(name, value) {
    if (!isRecord(value)) {
        return null;
    }
    const rawControls = asArray(value.controls);
    const rawGroups = asArray(value.groups);
    const rawDecorations = asArray(value.decorations);
    const rawHelpers = asArray(value.helpers);
    const mirrorLinks = asArray(value.mirror_links).map((item)=>parseMirrorLink(item)).filter((item)=>!!item);
    const shapes = parseShapes(value.shapes);
    const controls = rawControls.map((item)=>parseControl(item)).filter((item)=>!!item);
    const decorations = rawDecorations.map((item)=>parseRenderable(item)).filter((item)=>!!item);
    if (controls.length === 0 && rawGroups.length === 0 && rawDecorations.length === 0 && rawHelpers.length === 0) {
        return null;
    }
    controls.sort((left, right)=>left.zOrder - right.zOrder);
    decorations.sort((left, right)=>left.zOrder - right.zOrder);
    return {
        name,
        controls,
        decorations,
        shapes,
        mirrorLinks,
        summary: summarizeSection(controls, rawGroups, rawDecorations, rawHelpers),
        extents: computeExtents([
            ...decorations,
            ...controls
        ], asFrame(value.extents))
    };
}
function getFaceboardSections(faceboard) {
    if (!faceboard) {
        return [];
    }
    return [
        faceboard.gui,
        faceboard.analog
    ].filter((section)=>!!section);
}
function findFaceboardControlAxis(faceboard, controlName, axisName) {
    for (const section of getFaceboardSections(faceboard)){
        var _ref;
        const control = section.controls.find((item)=>item.name === controlName);
        const axis = (_ref = control === null || control === undefined ? undefined : control.axes.find((item)=>item.axis === axisName)) !== null && _ref !== undefined ? _ref : null;
        if (axis) {
            return axis;
        }
    }
    return null;
}
function getFaceboardMirrorLinks(faceboard) {
    return getFaceboardSections(faceboard).flatMap((section)=>section.mirrorLinks);
}
function resolveFaceboardControlAxisValue(faceboard, controlValues, controlName, axisName, visited = new Set()) {
    var _ref;
    var _controlValues_controlName;
    const key = `${controlName}.${axisName}`;
    if (visited.has(key)) {
        var _ref1;
        var _controlValues_controlName1;
        return Number((_ref1 = (_controlValues_controlName1 = controlValues[controlName]) === null || _controlValues_controlName1 === undefined ? undefined : _controlValues_controlName1[axisName]) !== null && _ref1 !== undefined ? _ref1 : 0);
    }
    const incomingMirrorLink = getFaceboardMirrorLinks(faceboard).find((link)=>link.target === controlName && link.channel === axisName);
    if (incomingMirrorLink) {
        visited.add(key);
        const mirroredValue = resolveFaceboardControlAxisValue(faceboard, controlValues, incomingMirrorLink.source, incomingMirrorLink.channel, visited);
        visited.delete(key);
        const axis = findFaceboardControlAxis(faceboard, controlName, axisName);
        if (!axis) {
            return mirroredValue;
        }
        return Math.max(axis.srcMin, Math.min(axis.srcMax, mirroredValue));
    }
    const axis = findFaceboardControlAxis(faceboard, controlName, axisName);
    const rawValue = Number((_ref = (_controlValues_controlName = controlValues[controlName]) === null || _controlValues_controlName === undefined ? undefined : _controlValues_controlName[axisName]) !== null && _ref !== undefined ? _ref : 0);
    if (!axis) {
        return rawValue;
    }
    return Math.max(axis.srcMin, Math.min(axis.srcMax, rawValue));
}
function parseFaceboard(text) {
    var _raw_rig_def, _raw_version;
    const raw = JSON.parse(text);
    if (!isRecord(raw)) {
        throw new Error("Faceboard JSON root must be an object.");
    }
    return {
        rigDef: String((_raw_rig_def = raw.rig_def) !== null && _raw_rig_def !== undefined ? _raw_rig_def : "").trim() || "Unknown",
        version: String((_raw_version = raw.version) !== null && _raw_version !== undefined ? _raw_version : "").trim() || "Unversioned",
        gui: parseSection("gui", raw.gui),
        analog: parseSection("analog", raw.analog)
    };
}
function parseFaceboardSummary(text) {
    var _ref, _ref1;
    var _faceboard_gui, _faceboard_analog;
    const faceboard = parseFaceboard(text);
    return {
        rigDef: faceboard.rigDef,
        version: faceboard.version,
        gui: (_ref = (_faceboard_gui = faceboard.gui) === null || _faceboard_gui === undefined ? undefined : _faceboard_gui.summary) !== null && _ref !== undefined ? _ref : null,
        analog: (_ref1 = (_faceboard_analog = faceboard.analog) === null || _faceboard_analog === undefined ? undefined : _faceboard_analog.summary) !== null && _ref1 !== undefined ? _ref1 : null
    };
}

function asyncGeneratorStep(gen, resolve, reject, _next, _throw, key, arg) {
    try {
        var info = gen[key](arg);
        var value = info.value;
    } catch (error) {
        reject(error);
        return;
    }
    if (info.done) {
        resolve(value);
    } else {
        Promise.resolve(value).then(_next, _throw);
    }
}
function _async_to_generator(fn) {
    return function() {
        var self = this, args = arguments;
        return new Promise(function(resolve, reject) {
            var gen = fn.apply(self, args);
            function _next(value) {
                asyncGeneratorStep(gen, resolve, reject, _next, _throw, "next", value);
            }
            function _throw(err) {
                asyncGeneratorStep(gen, resolve, reject, _next, _throw, "throw", err);
            }
            _next(undefined);
        });
    };
}
function _define_property$3(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
const FBX_CONTROL_UNITS_PER_ENGINE_UNIT = 100;
class FaceboardAnimationPreviewSource {
    static load(path) {
        return _async_to_generator(function*() {
            const scene = new Scene();
            try {
                const loadedModel = resolveLoadedModel((yield getEngine().resourceManager.fetchModel(path, scene, {
                    mimeType: "model/fbx"
                })));
                if (!loadedModel) {
                    throw new Error(`Failed to load FaceBoard animation source: ${path}`);
                }
                const source = new FaceboardAnimationPreviewSource(scene, loadedModel.root, loadedModel.animationSet);
                if (source.clipNames.length === 0) {
                    throw new Error(`FaceBoard animation source contains no animation clips: ${path}`);
                }
                return source;
            } catch (error) {
                scene.dispose();
                throw error;
            }
        })();
    }
    get clipNames() {
        return this._animationSet.getAnimationNames();
    }
    getClipInfo(faceboard, clipName) {
        const clip = this.getClip(clipName);
        if (!clip) {
            return null;
        }
        const controls = collectFaceboardControls(faceboard);
        const animatedNodes = new Set(Array.from(clip.tracks.keys()).filter((target)=>target instanceof SceneNode));
        let matchedControlCount = 0;
        let animatedControlCount = 0;
        for (const control of controls){
            const node = this.findControlNode(control.name);
            if (!node) {
                continue;
            }
            matchedControlCount++;
            if (animatedNodes.has(node)) {
                animatedControlCount++;
            }
        }
        return {
            name: clipName,
            duration: clip.timeDuration,
            matchedControlCount,
            totalControlCount: controls.length,
            animatedControlCount
        };
    }
    sample(faceboard, clipName, time) {
        this.assertAvailable();
        const clip = this.getClip(clipName);
        if (!clip) {
            throw new Error(`FaceBoard animation clip not found: ${clipName}`);
        }
        applyAnimationClipAtTime(clip, time);
        const controls = collectFaceboardControls(faceboard);
        const controlValues = {};
        let matchedControlCount = 0;
        for (const control of controls){
            const axisValues = Object.fromEntries(control.axes.map((axis)=>[
                    axis.axis,
                    0
                ]));
            const node = this.findControlNode(control.name);
            const rest = node ? this._restPositions.get(node) : null;
            if (node && rest) {
                matchedControlCount++;
                axisValues["translate.x"] = (node.position.x - rest.x) * FBX_CONTROL_UNITS_PER_ENGINE_UNIT;
                axisValues["translate.y"] = (node.position.y - rest.y) * FBX_CONTROL_UNITS_PER_ENGINE_UNIT;
                axisValues["translate.z"] = (node.position.z - rest.z) * FBX_CONTROL_UNITS_PER_ENGINE_UNIT;
            }
            controlValues[control.name] = axisValues;
        }
        return {
            controlValues,
            matchedControlCount,
            totalControlCount: controls.length
        };
    }
    dispose() {
        if (this._disposed) {
            return;
        }
        this._disposed = true;
        this._scene.dispose();
        this._nodesByName.clear();
        this._restPositions.clear();
    }
    getClip(name) {
        this.assertAvailable();
        return this._animationSet.getAnimationClip(name);
    }
    findControlNode(name) {
        for (const key of buildNodeNameKeys(name)){
            const node = this._nodesByName.get(key);
            if (node) {
                return node;
            }
        }
        return null;
    }
    assertAvailable() {
        if (this._disposed) {
            throw new Error("FaceBoard animation source has been disposed.");
        }
    }
    constructor(scene, root, animationSet){
        _define_property$3(this, "_scene", undefined);
        _define_property$3(this, "_animationSet", undefined);
        _define_property$3(this, "_nodesByName", undefined);
        _define_property$3(this, "_restPositions", undefined);
        _define_property$3(this, "_disposed", undefined);
        this._scene = scene;
        this._animationSet = animationSet;
        this._nodesByName = new Map();
        this._restPositions = new Map();
        this._disposed = false;
        for (const node of collectSceneNodes(root)){
            for (const key of buildNodeNameKeys(node.name)){
                if (!this._nodesByName.has(key)) {
                    this._nodesByName.set(key, node);
                }
            }
            this._restPositions.set(node, {
                x: node.position.x,
                y: node.position.y,
                z: node.position.z
            });
        }
    }
}
function resolveLoadedModel(value) {
    if (value instanceof SceneNode) {
        return {
            root: value,
            animationSet: value.animationSet
        };
    }
    if (!value || typeof value !== "object") {
        return null;
    }
    const model = value;
    if (!(model.group instanceof SceneNode) || !model.animationSet) {
        return null;
    }
    return {
        root: model.group,
        animationSet: model.animationSet
    };
}
function applyAnimationClipAtTime(clip, time) {
    const duration = Math.max(0, clip.timeDuration);
    const clampedTime = duration > 0 ? Math.max(0, Math.min(duration, Number(time) || 0)) : 0;
    for (const [target, tracks] of clip.tracks){
        for (const track of tracks){
            const trackDuration = Math.max(0, track.getDuration());
            const trackTime = duration > 0 ? clampedTime / duration * trackDuration : 0;
            track.applyState(target, track.calculateState(target, trackTime));
        }
    }
}
function collectSceneNodes(root) {
    const result = [];
    const pending = [
        root
    ];
    while(pending.length > 0){
        const node = pending.pop();
        result.push(node);
        for (const child of node.children){
            if (child instanceof SceneNode) {
                pending.push(child);
            }
        }
    }
    return result;
}
function collectFaceboardControls(faceboard) {
    return [
        faceboard.gui,
        faceboard.analog
    ].filter((section)=>!!section).flatMap((section)=>section.controls);
}
function buildNodeNameKeys(value) {
    var _name_split_filter_pop;
    const name = String(value !== null && value !== undefined ? value : "").trim();
    const leaf = (_name_split_filter_pop = name.split(/[|:]/).filter(Boolean).pop()) !== null && _name_split_filter_pop !== undefined ? _name_split_filter_pop : name;
    return Array.from(new Set([
        normalizeNodeName(name),
        normalizeNodeName(leaf)
    ])).filter(Boolean);
}
function normalizeNodeName(value) {
    return value.replace(/[^a-z0-9]/gi, "").toLowerCase();
}

function collectGuiControlValues(faceboard, controlValues) {
    const result = {};
    if (!faceboard) {
        return result;
    }
    for (const section of [
        faceboard.gui,
        faceboard.analog
    ]){
        if (!section) {
            continue;
        }
        for (const control of section.controls){
            for (const axis of control.axes){
                const sourceValue = resolveFaceboardControlAxisValue(faceboard, controlValues, control.name, axis.axis);
                accumulateAxisDestinations(result, axis, sourceValue);
            }
        }
    }
    return result;
}
function accumulateAxisDestinations(out, axis, sourceValue) {
    const span = axis.srcMax - axis.srcMin;
    const normalized = Math.abs(span) > 1e-6 ? (sourceValue - axis.srcMin) / span : 0;
    for (const destination of axis.destinations){
        var _out_targetName;
        if (!destination.target) {
            continue;
        }
        const targetName = normalizeGuiControlTargetName(destination.target);
        const nextValue = destination.dstMin + normalized * (destination.dstMax - destination.dstMin);
        out[targetName] = Number((_out_targetName = out[targetName]) !== null && _out_targetName !== undefined ? _out_targetName : 0) + nextValue;
    }
}
function normalizeGuiControlTargetName(target) {
    const trimmed = String(target !== null && target !== undefined ? target : "").trim();
    if (!trimmed) {
        return "";
    }
    const replacements = [
        [
            ".translateX",
            ".tx"
        ],
        [
            ".translateY",
            ".ty"
        ],
        [
            ".translateZ",
            ".tz"
        ],
        [
            ".rotateX",
            ".rx"
        ],
        [
            ".rotateY",
            ".ry"
        ],
        [
            ".rotateZ",
            ".rz"
        ],
        [
            ".scaleX",
            ".sx"
        ],
        [
            ".scaleY",
            ".sy"
        ],
        [
            ".scaleZ",
            ".sz"
        ],
        [
            ".visibility",
            ".v"
        ]
    ];
    for (const [sourceSuffix, targetSuffix] of replacements){
        if (trimmed.endsWith(sourceSuffix)) {
            return `${trimmed.slice(0, -sourceSuffix.length)}${targetSuffix}`;
        }
    }
    return trimmed;
}

function _define_property$2(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
function _object_spread$1(target) {
    for(var i = 1; i < arguments.length; i++){
        var source = arguments[i] != null ? arguments[i] : {};
        var ownKeys = Object.keys(source);
        if (typeof Object.getOwnPropertySymbols === "function") {
            ownKeys = ownKeys.concat(Object.getOwnPropertySymbols(source).filter(function(sym) {
                return Object.getOwnPropertyDescriptor(source, sym).enumerable;
            }));
        }
        ownKeys.forEach(function(key) {
            _define_property$2(target, key, source[key]);
        });
    }
    return target;
}
function ownKeys(object, enumerableOnly) {
    var keys = Object.keys(object);
    if (Object.getOwnPropertySymbols) {
        var symbols = Object.getOwnPropertySymbols(object);
        keys.push.apply(keys, symbols);
    }
    return keys;
}
function _object_spread_props(target, source) {
    source = source != null ? source : {};
    if (Object.getOwnPropertyDescriptors) {
        Object.defineProperties(target, Object.getOwnPropertyDescriptors(source));
    } else {
        ownKeys(Object(source)).forEach(function(key) {
            Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(source, key));
        });
    }
    return target;
}
const JOINT_CHANNEL_NAMES$1 = [
    "tx",
    "ty",
    "tz",
    "rx",
    "ry",
    "rz",
    "sx",
    "sy",
    "sz"
];
function parseMetaHumanSculptState(text) {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object") {
        throw new Error("MetaHuman sculpt state is not a JSON object.");
    }
    if (value.format !== "com.0yao.metahuman.sculpt-state" || value.version !== 1) {
        throw new Error("Unsupported MetaHuman sculpt state format or version.");
    }
    return {
        format: value.format,
        version: value.version,
        rigDef: requireString(value.rigDef, "sculpt state rigDef"),
        profileId: requireString(value.profileId, "sculpt state profileId"),
        profileVersion: requirePositiveInteger(value.profileVersion, "sculpt state profileVersion"),
        symmetry: value.symmetry !== false,
        values: asNumberRecord(value.values)
    };
}
function parseMetaHumanSculptProfile(text) {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object") {
        throw new Error("MetaHuman sculpt profile is not a JSON object.");
    }
    if (value.format !== "com.0yao.metahuman.sculpt-profile" || value.version !== 1) {
        throw new Error("Unsupported MetaHuman sculpt profile format or version.");
    }
    const sourceParameters = Array.isArray(value.parameters) ? value.parameters.map((parameter)=>parseSculptParameter(parameter)) : [];
    const parameters = sourceParameters.flatMap((parameter)=>parameter.supportsAsymmetry ? [
            parameter,
            createAsymmetryParameter(parameter, "left"),
            createAsymmetryParameter(parameter, "right")
        ] : [
            parameter
        ]);
    const transformTargets = Array.isArray(value.transformTargets) ? value.transformTargets.map((target, index)=>parseSculptTransformTarget(target, index)) : [];
    const profileVersion = requirePositiveInteger(value.profileVersion, "sculpt profile version");
    const minimumCompatibleProfileVersion = value.minimumCompatibleProfileVersion == null ? Math.max(1, profileVersion - 1) : requirePositiveInteger(value.minimumCompatibleProfileVersion, "sculpt profile minimumCompatibleProfileVersion");
    if (minimumCompatibleProfileVersion > profileVersion) {
        throw new Error("MetaHuman sculpt profile minimumCompatibleProfileVersion exceeds profileVersion.");
    }
    const ids = new Set();
    for (const parameter of parameters){
        if (ids.has(parameter.id)) {
            throw new Error(`Duplicate MetaHuman sculpt parameter ${parameter.id}.`);
        }
        ids.add(parameter.id);
    }
    const targetIds = new Set();
    const jointNames = new Set();
    for (const target of transformTargets){
        if (targetIds.has(target.id)) {
            throw new Error(`Duplicate MetaHuman sculpt transform target ${target.id}.`);
        }
        targetIds.add(target.id);
        for (const joint of target.joints){
            if (jointNames.has(joint.name)) {
                throw new Error(`Duplicate MetaHuman sculpt transform joint ${joint.name}.`);
            }
            jointNames.add(joint.name);
        }
        for (const parameterId of [
            target.rotation.x,
            target.rotation.y,
            target.rotation.z,
            target.scale.x,
            target.scale.y,
            target.scale.z
        ]){
            if (!ids.has(parameterId)) {
                throw new Error(`MetaHuman sculpt transform target ${target.id} references unknown parameter ${parameterId}.`);
            }
        }
    }
    return {
        format: value.format,
        version: value.version,
        id: requireString(value.id, "sculpt profile id"),
        profileVersion,
        minimumCompatibleProfileVersion,
        rigDef: requireString(value.rigDef, "sculpt profile rigDef"),
        parameters,
        transformTargets
    };
}
function parseSculptTransformTarget(value, index) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error(`MetaHuman sculpt transform target ${index} is invalid.`);
    }
    const target = value;
    const joints = Array.isArray(target.joints) ? target.joints.map((joint, jointIndex)=>{
        if (!joint || typeof joint !== "object" || Array.isArray(joint)) {
            throw new Error(`MetaHuman sculpt transform target ${index} joint ${jointIndex} is invalid.`);
        }
        const value = joint;
        const rotationSigns = value.rotationSigns;
        if (!Array.isArray(rotationSigns) || rotationSigns.length !== 3) {
            throw new Error(`MetaHuman sculpt transform target ${index} joint ${jointIndex} has invalid rotationSigns.`);
        }
        const normalizedRotationSigns = rotationSigns.map(Number);
        if (!normalizedRotationSigns.every(Number.isFinite)) {
            throw new Error(`MetaHuman sculpt transform target ${index} joint ${jointIndex} has non-finite rotationSigns.`);
        }
        return {
            name: requireString(value.name, `sculpt transform target ${index} joint ${jointIndex} name`),
            rotationSigns: normalizedRotationSigns
        };
    }) : [];
    const parseParameterRefs = (property, label)=>{
        if (!property || typeof property !== "object" || Array.isArray(property)) {
            throw new Error(`MetaHuman ${label} is invalid.`);
        }
        const refs = property;
        return {
            x: requireString(refs.x, `${label}.x`),
            y: requireString(refs.y, `${label}.y`),
            z: requireString(refs.z, `${label}.z`)
        };
    };
    return {
        id: requireString(target.id, `sculpt transform target ${index} id`),
        joints,
        rotation: parseParameterRefs(target.rotation, `sculpt transform target ${index} rotation`),
        scale: parseParameterRefs(target.scale, `sculpt transform target ${index} scale`)
    };
}
function parseMetaHumanIdentityAsset(text) {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object") {
        throw new Error("MetaHuman identity asset is not a JSON object.");
    }
    if (value.format !== "com.0yao.metahuman.identity" || value.version !== 1) {
        throw new Error("Unsupported MetaHuman identity asset format or version.");
    }
    return {
        format: value.format,
        version: value.version,
        rigDef: requireString(value.rigDef, "identity rigDef"),
        baseRigLogicPath: requireString(value.baseRigLogicPath, "identity baseRigLogicPath"),
        profileId: requireString(value.profileId, "identity profileId"),
        profileVersion: requirePositiveInteger(value.profileVersion, "identity profileVersion"),
        sculptValues: asNumberRecord(value.sculptValues),
        neutralGuiControlOffsets: asNumberRecord(value.neutralGuiControlOffsets),
        neutralJointOffsets: asIdentityJointTranslations(value.neutralJointOffsets),
        neutralJointRotationOffsets: asIdentityJointRotations(value.neutralJointRotationOffsets),
        neutralJointScaleMultipliers: asIdentityJointScales(value.neutralJointScaleMultipliers),
        jointBehaviorScales: asJointBehaviorScaleRecord(value.jointBehaviorScales)
    };
}
function createDefaultMetaHumanSculptState(profile) {
    return {
        format: "com.0yao.metahuman.sculpt-state",
        version: 1,
        rigDef: profile.rigDef,
        profileId: profile.id,
        profileVersion: profile.profileVersion,
        symmetry: true,
        values: Object.fromEntries(profile.parameters.map((parameter)=>[
                parameter.id,
                0
            ]))
    };
}
function normalizeMetaHumanSculptState(profile, state) {
    assertCompatibleProfileState(profile, state);
    const values = {};
    for (const parameter of profile.parameters){
        var _state_values_parameter_id;
        values[parameter.id] = clamp(Number((_state_values_parameter_id = state.values[parameter.id]) !== null && _state_values_parameter_id !== undefined ? _state_values_parameter_id : 0), parameter.min, parameter.max);
    }
    return _object_spread_props(_object_spread$1({}, state), {
        profileVersion: profile.profileVersion,
        values
    });
}
function deriveMetaHumanIdentity(baseRigLogic, baseRigLogicPath, profile, state) {
    const compiled = compileIdentityCalibration(baseRigLogic, baseRigLogicPath, profile, state);
    const rigLogic = cloneMutableRigLogicData(baseRigLogic);
    if (rigLogic.neutralJoints) {
        rigLogic.neutralJoints.values = compiled.neutralValues;
    }
    applyCompiledJointBehaviorScales(rigLogic, compiled.identity.jointBehaviorScales);
    return {
        identity: compiled.identity,
        rigLogic
    };
}
function compileMetaHumanIdentity(baseRigLogic, baseRigLogicPath, profile, state) {
    return compileIdentityCalibration(baseRigLogic, baseRigLogicPath, profile, state).identity;
}
function applyMetaHumanIdentityToFrame(frame, identity) {
    const jointChannels = Object.fromEntries(Object.entries(frame.jointChannels).map(([jointName, channels])=>{
        var _identity_jointBehaviorScales_jointName;
        const channelScales = (_identity_jointBehaviorScales_jointName = identity.jointBehaviorScales[jointName]) !== null && _identity_jointBehaviorScales_jointName !== undefined ? _identity_jointBehaviorScales_jointName : {};
        return [
            jointName,
            Object.fromEntries(Object.entries(channels).map(([channel, value])=>{
                var _channelScales_channel;
                return [
                    channel,
                    Number(value) * Number((_channelScales_channel = channelScales[channel]) !== null && _channelScales_channel !== undefined ? _channelScales_channel : 1)
                ];
            }))
        ];
    }));
    return _object_spread_props(_object_spread$1({}, frame), {
        jointChannels
    });
}
function applyMetaHumanIdentityToGuiControls(guiControls, identity) {
    var _identity_neutralGuiControlOffsets;
    const result = _object_spread$1({}, guiControls);
    for (const [control, offset] of Object.entries((_identity_neutralGuiControlOffsets = identity.neutralGuiControlOffsets) !== null && _identity_neutralGuiControlOffsets !== undefined ? _identity_neutralGuiControlOffsets : {})){
        var _result_control;
        result[control] = clamp(Number((_result_control = result[control]) !== null && _result_control !== undefined ? _result_control : 0) + Number(offset), -1, 1);
    }
    return result;
}
function compileIdentityCalibration(baseRigLogic, baseRigLogicPath, profile, state) {
    var _ref, _ref1;
    var _baseRigLogic_neutralJoints, _calibrationRigLogic_neutralJoints;
    const normalizedState = normalizeMetaHumanSculptState(profile, state);
    if (baseRigLogic.rigDef !== profile.rigDef) {
        throw new Error(`MetaHuman rig mismatch: riglogic ${baseRigLogic.rigDef}, profile ${profile.rigDef}.`);
    }
    const calibrationRigLogic = _object_spread_props(_object_spread$1({}, baseRigLogic), {
        neutralJoints: baseRigLogic.neutralJoints ? {
            values: [
                ...baseRigLogic.neutralJoints.values
            ]
        } : undefined,
        joints: baseRigLogic.joints ? _object_spread_props(_object_spread$1({}, baseRigLogic.joints), {
            groups: []
        }) : undefined
    });
    const baseNeutralValues = (_ref = (_baseRigLogic_neutralJoints = baseRigLogic.neutralJoints) === null || _baseRigLogic_neutralJoints === undefined ? undefined : _baseRigLogic_neutralJoints.values) !== null && _ref !== undefined ? _ref : [];
    const derivedNeutralValues = (_ref1 = (_calibrationRigLogic_neutralJoints = calibrationRigLogic.neutralJoints) === null || _calibrationRigLogic_neutralJoints === undefined ? undefined : _calibrationRigLogic_neutralJoints.values) !== null && _ref1 !== undefined ? _ref1 : [];
    const neutralJointOffsets = {};
    const neutralJointRotationOffsets = {};
    const neutralJointScaleMultipliers = {};
    const neutralGuiControlOffsets = {};
    const jointBehaviorScales = {};
    for (const parameter of profile.parameters){
        var _normalizedState_values_parameter_id;
        if (normalizedState.symmetry && parameter.asymmetrySide) {
            continue;
        }
        const parameterValue = (_normalizedState_values_parameter_id = normalizedState.values[parameter.id]) !== null && _normalizedState_values_parameter_id !== undefined ? _normalizedState_values_parameter_id : 0;
        if (Math.abs(parameterValue) <= 1e-8) {
            continue;
        }
        applyNeutralGuiControlOffsetRules(calibrationRigLogic, parameter.neutralGuiControlOffsets, parameterValue, neutralGuiControlOffsets);
        applyNeutralPositionScaleRules(calibrationRigLogic, parameter.neutralPositionScales, parameterValue);
        applyNeutralScaleMultiplierRules(calibrationRigLogic, parameter.neutralScaleMultipliers, parameterValue, neutralJointScaleMultipliers);
        applyNeutralPositionOffsetRules(calibrationRigLogic, parameter.neutralPositionOffsets, parameterValue);
        applyNeutralRotationOffsetRules(calibrationRigLogic, parameter.neutralRotationOffsets, parameterValue);
        applyJointBehaviorScaleRules(calibrationRigLogic, parameter.jointBehaviorScales, parameterValue, jointBehaviorScales);
    }
    for(let jointIndex = 0; jointIndex < calibrationRigLogic.jointNames.length; jointIndex++){
        var _derivedNeutralValues_offset, _baseNeutralValues_offset, _derivedNeutralValues_, _baseNeutralValues_, _derivedNeutralValues_1, _baseNeutralValues_1, _derivedNeutralValues_2, _baseNeutralValues_2, _derivedNeutralValues_3, _baseNeutralValues_3, _derivedNeutralValues_4, _baseNeutralValues_4;
        const offset = jointIndex * JOINT_CHANNEL_NAMES$1.length;
        const delta = [
            Number((_derivedNeutralValues_offset = derivedNeutralValues[offset]) !== null && _derivedNeutralValues_offset !== undefined ? _derivedNeutralValues_offset : 0) - Number((_baseNeutralValues_offset = baseNeutralValues[offset]) !== null && _baseNeutralValues_offset !== undefined ? _baseNeutralValues_offset : 0),
            Number((_derivedNeutralValues_ = derivedNeutralValues[offset + 1]) !== null && _derivedNeutralValues_ !== undefined ? _derivedNeutralValues_ : 0) - Number((_baseNeutralValues_ = baseNeutralValues[offset + 1]) !== null && _baseNeutralValues_ !== undefined ? _baseNeutralValues_ : 0),
            Number((_derivedNeutralValues_1 = derivedNeutralValues[offset + 2]) !== null && _derivedNeutralValues_1 !== undefined ? _derivedNeutralValues_1 : 0) - Number((_baseNeutralValues_1 = baseNeutralValues[offset + 2]) !== null && _baseNeutralValues_1 !== undefined ? _baseNeutralValues_1 : 0)
        ];
        if (delta.some((component)=>Math.abs(component) > 1e-8)) {
            neutralJointOffsets[calibrationRigLogic.jointNames[jointIndex]] = delta;
        }
        const rotationDelta = [
            Number((_derivedNeutralValues_2 = derivedNeutralValues[offset + 3]) !== null && _derivedNeutralValues_2 !== undefined ? _derivedNeutralValues_2 : 0) - Number((_baseNeutralValues_2 = baseNeutralValues[offset + 3]) !== null && _baseNeutralValues_2 !== undefined ? _baseNeutralValues_2 : 0),
            Number((_derivedNeutralValues_3 = derivedNeutralValues[offset + 4]) !== null && _derivedNeutralValues_3 !== undefined ? _derivedNeutralValues_3 : 0) - Number((_baseNeutralValues_3 = baseNeutralValues[offset + 4]) !== null && _baseNeutralValues_3 !== undefined ? _baseNeutralValues_3 : 0),
            Number((_derivedNeutralValues_4 = derivedNeutralValues[offset + 5]) !== null && _derivedNeutralValues_4 !== undefined ? _derivedNeutralValues_4 : 0) - Number((_baseNeutralValues_4 = baseNeutralValues[offset + 5]) !== null && _baseNeutralValues_4 !== undefined ? _baseNeutralValues_4 : 0)
        ];
        if (rotationDelta.some((component)=>Math.abs(component) > 1e-8)) {
            neutralJointRotationOffsets[calibrationRigLogic.jointNames[jointIndex]] = rotationDelta;
        }
    }
    return {
        neutralValues: derivedNeutralValues,
        identity: {
            format: "com.0yao.metahuman.identity",
            version: 1,
            rigDef: profile.rigDef,
            baseRigLogicPath: String(baseRigLogicPath !== null && baseRigLogicPath !== undefined ? baseRigLogicPath : "").trim(),
            profileId: profile.id,
            profileVersion: profile.profileVersion,
            sculptValues: normalizedState.values,
            neutralGuiControlOffsets,
            neutralJointOffsets,
            neutralJointRotationOffsets,
            neutralJointScaleMultipliers,
            jointBehaviorScales
        }
    };
}
function applyCompiledJointBehaviorScales(rigLogic, appliedScales) {
    if (!rigLogic.joints) {
        return;
    }
    const rowScales = new Map();
    for (const [jointName, channelScales] of Object.entries(appliedScales)){
        const jointIndex = rigLogic.jointNames.indexOf(jointName);
        if (jointIndex < 0) {
            continue;
        }
        for (const [channel, scale] of Object.entries(channelScales)){
            const channelIndex = JOINT_CHANNEL_NAMES$1.indexOf(channel);
            if (channelIndex >= 0) {
                rowScales.set(jointIndex * JOINT_CHANNEL_NAMES$1.length + channelIndex, Number(scale));
            }
        }
    }
    scaleJointBehaviorRows(rigLogic, rowScales);
}
function applyNeutralPositionScaleRules(rigLogic, rules, parameterValue) {
    var _rigLogic_neutralJoints;
    const neutralValues = (_rigLogic_neutralJoints = rigLogic.neutralJoints) === null || _rigLogic_neutralJoints === undefined ? undefined : _rigLogic_neutralJoints.values;
    if (!neutralValues) {
        return;
    }
    for (const rule of rules){
        const pattern = compilePattern(rule.jointPattern);
        for(let jointIndex = 0; jointIndex < rigLogic.jointNames.length; jointIndex++){
            const jointName = rigLogic.jointNames[jointIndex];
            if (!pattern.test(jointName)) {
                continue;
            }
            pattern.lastIndex = 0;
            const pivotName = jointName.replace(pattern, rule.pivotJointTemplate);
            pattern.lastIndex = 0;
            const pivotIndex = rigLogic.jointNames.indexOf(pivotName);
            if (pivotIndex < 0) {
                throw new Error(`MetaHuman sculpt pivot joint ${pivotName} was not found.`);
            }
            const jointOffset = jointIndex * JOINT_CHANNEL_NAMES$1.length;
            const pivotOffset = pivotIndex * JOINT_CHANNEL_NAMES$1.length;
            for(let axis = 0; axis < 3; axis++){
                var _neutralValues_, _neutralValues_1;
                const scale = Math.max(0.05, 1 + parameterValue * rule.scalePerUnit[axis]);
                const pivot = Number((_neutralValues_ = neutralValues[pivotOffset + axis]) !== null && _neutralValues_ !== undefined ? _neutralValues_ : 0);
                const position = Number((_neutralValues_1 = neutralValues[jointOffset + axis]) !== null && _neutralValues_1 !== undefined ? _neutralValues_1 : 0);
                neutralValues[jointOffset + axis] = pivot + (position - pivot) * scale;
            }
        }
    }
}
function applyNeutralScaleMultiplierRules(rigLogic, rules, parameterValue, appliedMultipliers) {
    var _rigLogic_neutralJoints;
    const neutralValues = (_rigLogic_neutralJoints = rigLogic.neutralJoints) === null || _rigLogic_neutralJoints === undefined ? undefined : _rigLogic_neutralJoints.values;
    if (!neutralValues) {
        return;
    }
    for (const rule of rules){
        const pattern = compilePattern(rule.jointPattern);
        for(let jointIndex = 0; jointIndex < rigLogic.jointNames.length; jointIndex++){
            var _appliedMultipliers_jointName;
            const jointName = rigLogic.jointNames[jointIndex];
            if (!pattern.test(jointName)) {
                continue;
            }
            pattern.lastIndex = 0;
            const jointOffset = jointIndex * JOINT_CHANNEL_NAMES$1.length + 6;
            const multipliers = (_appliedMultipliers_jointName = appliedMultipliers[jointName]) !== null && _appliedMultipliers_jointName !== undefined ? _appliedMultipliers_jointName : [
                1,
                1,
                1
            ];
            for(let axis = 0; axis < 3; axis++){
                var _neutralValues_;
                const multiplier = Math.max(0.05, 1 + parameterValue * rule.scalePerUnit[axis]);
                neutralValues[jointOffset + axis] = Number((_neutralValues_ = neutralValues[jointOffset + axis]) !== null && _neutralValues_ !== undefined ? _neutralValues_ : 1) * multiplier;
                multipliers[axis] *= multiplier;
            }
            appliedMultipliers[jointName] = multipliers;
        }
    }
}
function applyNeutralGuiControlOffsetRules(rigLogic, rules, parameterValue, appliedOffsets) {
    for (const rule of rules){
        var _appliedOffsets_rule_control;
        if (!rigLogic.guiControls.includes(rule.control)) {
            throw new Error(`MetaHuman sculpt GUI control ${rule.control} was not found.`);
        }
        appliedOffsets[rule.control] = Number((_appliedOffsets_rule_control = appliedOffsets[rule.control]) !== null && _appliedOffsets_rule_control !== undefined ? _appliedOffsets_rule_control : 0) + parameterValue * rule.valuePerUnit;
    }
}
function applyNeutralPositionOffsetRules(rigLogic, rules, parameterValue) {
    var _rigLogic_neutralJoints;
    const neutralValues = (_rigLogic_neutralJoints = rigLogic.neutralJoints) === null || _rigLogic_neutralJoints === undefined ? undefined : _rigLogic_neutralJoints.values;
    if (!neutralValues) {
        return;
    }
    for (const rule of rules){
        const pattern = compilePattern(rule.jointPattern);
        for(let jointIndex = 0; jointIndex < rigLogic.jointNames.length; jointIndex++){
            const jointName = rigLogic.jointNames[jointIndex];
            if (!pattern.test(jointName)) {
                continue;
            }
            pattern.lastIndex = 0;
            const jointOffset = jointIndex * JOINT_CHANNEL_NAMES$1.length;
            for(let axis = 0; axis < 3; axis++){
                var _neutralValues_;
                neutralValues[jointOffset + axis] = Number((_neutralValues_ = neutralValues[jointOffset + axis]) !== null && _neutralValues_ !== undefined ? _neutralValues_ : 0) + parameterValue * rule.offsetPerUnit[axis];
            }
        }
    }
}
function applyNeutralRotationOffsetRules(rigLogic, rules, parameterValue) {
    var _rigLogic_neutralJoints;
    const neutralValues = (_rigLogic_neutralJoints = rigLogic.neutralJoints) === null || _rigLogic_neutralJoints === undefined ? undefined : _rigLogic_neutralJoints.values;
    if (!neutralValues) {
        return;
    }
    for (const rule of rules){
        const pattern = compilePattern(rule.jointPattern);
        for(let jointIndex = 0; jointIndex < rigLogic.jointNames.length; jointIndex++){
            const jointName = rigLogic.jointNames[jointIndex];
            if (!pattern.test(jointName)) {
                continue;
            }
            pattern.lastIndex = 0;
            const jointOffset = jointIndex * JOINT_CHANNEL_NAMES$1.length + 3;
            for(let axis = 0; axis < 3; axis++){
                var _neutralValues_;
                neutralValues[jointOffset + axis] = Number((_neutralValues_ = neutralValues[jointOffset + axis]) !== null && _neutralValues_ !== undefined ? _neutralValues_ : 0) + parameterValue * rule.offsetPerUnit[axis];
            }
        }
    }
}
function applyJointBehaviorScaleRules(rigLogic, rules, parameterValue, appliedScales) {
    if (!rigLogic.joints) {
        return;
    }
    const rowScales = new Map();
    for (const rule of rules){
        const pattern = compilePattern(rule.jointPattern);
        const scale = Math.max(0.05, 1 + parameterValue * rule.scalePerUnit);
        for(let jointIndex = 0; jointIndex < rigLogic.jointNames.length; jointIndex++){
            var _appliedScales, _jointName, _;
            const jointName = rigLogic.jointNames[jointIndex];
            if (!pattern.test(jointName)) {
                continue;
            }
            pattern.lastIndex = 0;
            const jointScales = (_ = (_appliedScales = appliedScales)[_jointName = jointName]) !== null && _ !== undefined ? _ : _appliedScales[_jointName] = {};
            for (const channel of rule.channels){
                var _rowScales_get, _jointScales_channel;
                const channelIndex = JOINT_CHANNEL_NAMES$1.indexOf(channel);
                if (channelIndex < 0) {
                    continue;
                }
                const rowIndex = jointIndex * JOINT_CHANNEL_NAMES$1.length + channelIndex;
                rowScales.set(rowIndex, Number((_rowScales_get = rowScales.get(rowIndex)) !== null && _rowScales_get !== undefined ? _rowScales_get : 1) * scale);
                jointScales[channel] = Number((_jointScales_channel = jointScales[channel]) !== null && _jointScales_channel !== undefined ? _jointScales_channel : 1) * scale;
            }
        }
    }
    scaleJointBehaviorRows(rigLogic, rowScales);
}
function scaleJointBehaviorRows(rigLogic, rowScales) {
    var _ref;
    var _rigLogic_joints;
    for (const group of (_ref = (_rigLogic_joints = rigLogic.joints) === null || _rigLogic_joints === undefined ? undefined : _rigLogic_joints.groups) !== null && _ref !== undefined ? _ref : []){
        const inputCount = group.inputIndices.length;
        for(let outputOffset = 0; outputOffset < group.outputIndices.length; outputOffset++){
            const scale = rowScales.get(group.outputIndices[outputOffset]);
            if (scale === undefined) {
                continue;
            }
            const valueOffset = outputOffset * inputCount;
            for(let inputOffset = 0; inputOffset < inputCount; inputOffset++){
                var _group_values_valueIndex;
                const valueIndex = valueOffset + inputOffset;
                group.values[valueIndex] = Number((_group_values_valueIndex = group.values[valueIndex]) !== null && _group_values_valueIndex !== undefined ? _group_values_valueIndex : 0) * scale;
            }
        }
    }
}
function cloneMutableRigLogicData(asset) {
    return _object_spread_props(_object_spread$1({}, asset), {
        neutralJoints: asset.neutralJoints ? {
            values: [
                ...asset.neutralJoints.values
            ]
        } : undefined,
        joints: asset.joints ? _object_spread_props(_object_spread$1({}, asset.joints), {
            variableAttributeIndicesByLOD: asset.joints.variableAttributeIndicesByLOD.map((items)=>[
                    ...items
                ]),
            groups: asset.joints.groups.map((group)=>_object_spread_props(_object_spread$1({}, group), {
                    lodBounds: [
                        ...group.lodBounds
                    ],
                    inputIndices: [
                        ...group.inputIndices
                    ],
                    outputIndices: [
                        ...group.outputIndices
                    ],
                    values: [
                        ...group.values
                    ],
                    jointIndices: [
                        ...group.jointIndices
                    ]
                }))
        }) : undefined
    });
}
function parseSculptParameter(value) {
    const parameter = value !== null && value !== undefined ? value : {};
    const min = requireFiniteNumber(parameter.min, "sculpt parameter min");
    const max = requireFiniteNumber(parameter.max, "sculpt parameter max");
    if (min > max) {
        throw new Error("MetaHuman sculpt parameter min exceeds max.");
    }
    return _object_spread_props(_object_spread$1({
        id: requireString(parameter.id, "sculpt parameter id"),
        min,
        max
    }, parameter.supportsAsymmetry === true ? {
        supportsAsymmetry: true
    } : {}, parameter.asymmetrySide === undefined ? {} : {
        asymmetrySide: requireSculptAsymmetrySide(parameter.asymmetrySide)
    }), {
        neutralPositionOffsets: Array.isArray(parameter.neutralPositionOffsets) ? parameter.neutralPositionOffsets.map((rule)=>parseNeutralPositionOffsetRule(rule)) : [],
        neutralRotationOffsets: Array.isArray(parameter.neutralRotationOffsets) ? parameter.neutralRotationOffsets.map((rule)=>parseNeutralRotationOffsetRule(rule)) : [],
        neutralPositionScales: Array.isArray(parameter.neutralPositionScales) ? parameter.neutralPositionScales.map((rule)=>parseNeutralPositionScaleRule(rule)) : [],
        neutralScaleMultipliers: Array.isArray(parameter.neutralScaleMultipliers) ? parameter.neutralScaleMultipliers.map((rule)=>parseNeutralScaleMultiplierRule(rule)) : [],
        jointBehaviorScales: Array.isArray(parameter.jointBehaviorScales) ? parameter.jointBehaviorScales.map((rule)=>parseJointBehaviorScaleRule(rule)) : [],
        neutralGuiControlOffsets: Array.isArray(parameter.neutralGuiControlOffsets) ? parameter.neutralGuiControlOffsets.map((rule)=>parseNeutralGuiControlOffsetRule(rule)) : []
    });
}
function createAsymmetryParameter(parameter, side) {
    const jointPrefix = side === "left" ? "FACIAL_L_" : "FACIAL_R_";
    const controlPrefix = side === "left" ? "CTRL_L_" : "CTRL_R_";
    const specializeRules = (rules)=>rules.map((rule)=>_object_spread_props(_object_spread$1({}, rule), {
                jointPattern: `(?=^${jointPrefix})${rule.jointPattern}`
            }));
    return _object_spread_props(_object_spread$1({}, parameter), {
        id: `${parameter.id}.${side}`,
        asymmetrySide: side,
        neutralPositionOffsets: specializeRules(parameter.neutralPositionOffsets),
        neutralRotationOffsets: specializeRules(parameter.neutralRotationOffsets),
        neutralPositionScales: specializeRules(parameter.neutralPositionScales),
        neutralScaleMultipliers: specializeRules(parameter.neutralScaleMultipliers),
        jointBehaviorScales: specializeRules(parameter.jointBehaviorScales),
        neutralGuiControlOffsets: parameter.neutralGuiControlOffsets.filter((rule)=>rule.control.startsWith(controlPrefix))
    });
}
function parseNeutralGuiControlOffsetRule(value) {
    const rule = value !== null && value !== undefined ? value : {};
    return {
        control: requireString(rule.control, "neutral GUI control"),
        valuePerUnit: requireFiniteNumber(rule.valuePerUnit, "neutral GUI valuePerUnit")
    };
}
function parseNeutralPositionOffsetRule(value) {
    const rule = value !== null && value !== undefined ? value : {};
    const offsetPerUnit = Array.isArray(rule.offsetPerUnit) ? rule.offsetPerUnit : [];
    if (offsetPerUnit.length !== 3 || offsetPerUnit.some((item)=>!Number.isFinite(Number(item)))) {
        throw new Error("MetaHuman neutral position offset must contain three finite values.");
    }
    return {
        jointPattern: requirePattern(rule.jointPattern, "neutral position jointPattern"),
        offsetPerUnit: offsetPerUnit.map(Number)
    };
}
function parseNeutralRotationOffsetRule(value) {
    const rule = value !== null && value !== undefined ? value : {};
    const offsetPerUnit = Array.isArray(rule.offsetPerUnit) ? rule.offsetPerUnit : [];
    if (offsetPerUnit.length !== 3 || offsetPerUnit.some((item)=>!Number.isFinite(Number(item)))) {
        throw new Error("MetaHuman neutral rotation offset must contain three finite values.");
    }
    return {
        jointPattern: requirePattern(rule.jointPattern, "neutral rotation jointPattern"),
        offsetPerUnit: offsetPerUnit.map(Number)
    };
}
function parseNeutralPositionScaleRule(value) {
    const rule = value !== null && value !== undefined ? value : {};
    const scalePerUnit = Array.isArray(rule.scalePerUnit) ? rule.scalePerUnit : [];
    if (scalePerUnit.length !== 3 || scalePerUnit.some((item)=>!Number.isFinite(Number(item)))) {
        throw new Error("MetaHuman neutral position scale must contain three finite values.");
    }
    return {
        jointPattern: requirePattern(rule.jointPattern, "neutral position jointPattern"),
        pivotJointTemplate: requireString(rule.pivotJointTemplate, "neutral position pivotJointTemplate"),
        scalePerUnit: scalePerUnit.map(Number)
    };
}
function parseNeutralScaleMultiplierRule(value) {
    const rule = value !== null && value !== undefined ? value : {};
    const scalePerUnit = Array.isArray(rule.scalePerUnit) ? rule.scalePerUnit : [];
    if (scalePerUnit.length !== 3 || scalePerUnit.some((item)=>!Number.isFinite(Number(item)))) {
        throw new Error("MetaHuman neutral scale multiplier must contain three finite values.");
    }
    return {
        jointPattern: requirePattern(rule.jointPattern, "neutral scale jointPattern"),
        scalePerUnit: scalePerUnit.map(Number)
    };
}
function parseJointBehaviorScaleRule(value) {
    const rule = value !== null && value !== undefined ? value : {};
    const channels = Array.isArray(rule.channels) ? rule.channels.filter((channel)=>JOINT_CHANNEL_NAMES$1.includes(channel)) : [];
    if (channels.length === 0) {
        throw new Error("MetaHuman joint behavior scale requires at least one channel.");
    }
    return {
        jointPattern: requirePattern(rule.jointPattern, "joint behavior jointPattern"),
        channels,
        scalePerUnit: requireFiniteNumber(rule.scalePerUnit, "joint behavior scalePerUnit")
    };
}
function assertCompatibleProfileState(profile, state) {
    if (profile.rigDef !== state.rigDef || profile.id !== state.profileId || state.profileVersion < profile.minimumCompatibleProfileVersion || state.profileVersion > profile.profileVersion) {
        throw new Error("MetaHuman sculpt state is incompatible with the selected profile.");
    }
}
function compilePattern(value) {
    return new RegExp(value);
}
function requirePattern(value, label) {
    const pattern = requireString(value, label);
    return pattern;
}
function requireString(value, label) {
    const result = String(value !== null && value !== undefined ? value : "").trim();
    if (!result) {
        throw new Error(`MetaHuman ${label} is required.`);
    }
    return result;
}
function requireSculptAsymmetrySide(value) {
    if (value !== "left" && value !== "right") {
        throw new Error("MetaHuman sculpt parameter asymmetrySide must be left or right.");
    }
    return value;
}
function requireFiniteNumber(value, label) {
    const result = Number(value);
    if (!Number.isFinite(result)) {
        throw new Error(`MetaHuman ${label} must be finite.`);
    }
    return result;
}
function requirePositiveInteger(value, label) {
    const result = Number(value);
    if (!Number.isInteger(result) || result < 1) {
        throw new Error(`MetaHuman ${label} must be a positive integer.`);
    }
    return result;
}
function asNumberRecord(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return {};
    }
    return Object.fromEntries(Object.entries(value).map(([key, item])=>[
            String(key),
            Number(item)
        ]).filter(([, item])=>Number.isFinite(item)));
}
function asIdentityJointTranslations(value) {
    const result = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return result;
    }
    for (const [jointName, translation] of Object.entries(value)){
        if (!Array.isArray(translation) || translation.length !== 3) {
            throw new Error(`MetaHuman identity joint ${jointName} has an invalid translation.`);
        }
        const normalized = translation.map(Number);
        if (!normalized.every(Number.isFinite)) {
            throw new Error(`MetaHuman identity joint ${jointName} has a non-finite translation.`);
        }
        result[jointName] = normalized;
    }
    return result;
}
function asIdentityJointRotations(value) {
    const result = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return result;
    }
    for (const [jointName, rotation] of Object.entries(value)){
        if (!Array.isArray(rotation) || rotation.length !== 3) {
            throw new Error(`MetaHuman identity joint ${jointName} has an invalid rotation.`);
        }
        const normalized = rotation.map(Number);
        if (!normalized.every(Number.isFinite)) {
            throw new Error(`MetaHuman identity joint ${jointName} has a non-finite rotation.`);
        }
        result[jointName] = normalized;
    }
    return result;
}
function asIdentityJointScales(value) {
    const result = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return result;
    }
    for (const [jointName, scale] of Object.entries(value)){
        if (!Array.isArray(scale) || scale.length !== 3) {
            throw new Error(`MetaHuman identity joint ${jointName} has an invalid scale multiplier.`);
        }
        const normalized = scale.map(Number);
        if (!normalized.every((component)=>Number.isFinite(component) && component > 0)) {
            throw new Error(`MetaHuman identity joint ${jointName} has a non-positive scale multiplier.`);
        }
        result[jointName] = normalized;
    }
    return result;
}
function asJointBehaviorScaleRecord(value) {
    const result = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return result;
    }
    for (const [jointName, scales] of Object.entries(value)){
        if (!scales || typeof scales !== "object" || Array.isArray(scales)) {
            throw new Error(`MetaHuman identity joint ${jointName} has invalid behavior scales.`);
        }
        const normalized = {};
        for (const [channel, scale] of Object.entries(scales)){
            if (!JOINT_CHANNEL_NAMES$1.includes(channel)) {
                throw new Error(`MetaHuman identity joint ${jointName} has unknown channel ${channel}.`);
            }
            normalized[channel] = requireFiniteNumber(scale, `identity behavior scale ${jointName}.${channel}`);
        }
        result[jointName] = normalized;
    }
    return result;
}
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, Number.isFinite(value) ? value : 0));
}

function _define_property$1(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
function _object_spread(target) {
    for(var i = 1; i < arguments.length; i++){
        var source = arguments[i] != null ? arguments[i] : {};
        var ownKeys = Object.keys(source);
        if (typeof Object.getOwnPropertySymbols === "function") {
            ownKeys = ownKeys.concat(Object.getOwnPropertySymbols(source).filter(function(sym) {
                return Object.getOwnPropertyDescriptor(source, sym).enumerable;
            }));
        }
        ownKeys.forEach(function(key) {
            _define_property$1(target, key, source[key]);
        });
    }
    return target;
}
function parseRigLogicAsset(text) {
    var _value_rigDef;
    var _value_guiToRaw, _value_guiToRaw1, _value_guiToRaw2, _value_guiToRaw3, _value_guiToRaw4, _value_guiToRaw5;
    const value = JSON.parse(text);
    if (!value || typeof value !== "object") {
        throw new Error("MetaHuman riglogic asset is not a JSON object.");
    }
    if (value.format !== "com.0yao.metahuman.riglogic") {
        throw new Error(`Unsupported riglogic asset format ${JSON.stringify(value.format)}.`);
    }
    if (value.version !== 1) {
        throw new Error(`Unsupported riglogic asset version ${value.version}.`);
    }
    return {
        format: value.format,
        version: value.version,
        rigDef: String((_value_rigDef = value.rigDef) !== null && _value_rigDef !== undefined ? _value_rigDef : "").trim(),
        guiControls: asStringArray(value.guiControls),
        rawControls: asStringArray(value.rawControls),
        psdCount: asNonNegativeInteger(value.psdCount),
        jointNames: asStringArray(value.jointNames),
        jointRotation: asJointRotationMetadata(value.jointRotation),
        neutralJoints: value.neutralJoints ? {
            values: asNumberArray(value.neutralJoints.values)
        } : undefined,
        blendShapeChannelNames: asStringArray(value.blendShapeChannelNames),
        animatedMapNames: asStringArray(value.animatedMapNames),
        guiToRaw: {
            inputIndices: asNumberArray((_value_guiToRaw = value.guiToRaw) === null || _value_guiToRaw === undefined ? undefined : _value_guiToRaw.inputIndices),
            outputIndices: asNumberArray((_value_guiToRaw1 = value.guiToRaw) === null || _value_guiToRaw1 === undefined ? undefined : _value_guiToRaw1.outputIndices),
            fromValues: asNumberArray((_value_guiToRaw2 = value.guiToRaw) === null || _value_guiToRaw2 === undefined ? undefined : _value_guiToRaw2.fromValues),
            toValues: asNumberArray((_value_guiToRaw3 = value.guiToRaw) === null || _value_guiToRaw3 === undefined ? undefined : _value_guiToRaw3.toValues),
            slopeValues: asNumberArray((_value_guiToRaw4 = value.guiToRaw) === null || _value_guiToRaw4 === undefined ? undefined : _value_guiToRaw4.slopeValues),
            cutValues: asNumberArray((_value_guiToRaw5 = value.guiToRaw) === null || _value_guiToRaw5 === undefined ? undefined : _value_guiToRaw5.cutValues)
        },
        psd: value.psd ? {
            rowIndices: asNumberArray(value.psd.rowIndices),
            columnIndices: asNumberArray(value.psd.columnIndices),
            values: asNumberArray(value.psd.values)
        } : undefined,
        joints: value.joints ? {
            rowCount: asNonNegativeInteger(value.joints.rowCount),
            columnCount: asNonNegativeInteger(value.joints.columnCount),
            variableAttributeIndicesByLOD: asNestedNumberArray(value.joints.variableAttributeIndicesByLOD),
            groups: asJointGroupArray(value.joints.groups)
        } : undefined,
        blendShapes: value.blendShapes ? {
            lodBounds: asNumberArray(value.blendShapes.lodBounds),
            inputIndices: asNumberArray(value.blendShapes.inputIndices),
            outputIndices: asNumberArray(value.blendShapes.outputIndices)
        } : undefined,
        animatedMaps: value.animatedMaps ? {
            lodBounds: asNumberArray(value.animatedMaps.lodBounds),
            inputIndices: asNumberArray(value.animatedMaps.inputIndices),
            outputIndices: asNumberArray(value.animatedMaps.outputIndices),
            fromValues: asNumberArray(value.animatedMaps.fromValues),
            toValues: asNumberArray(value.animatedMaps.toValues),
            slopeValues: asNumberArray(value.animatedMaps.slopeValues),
            cutValues: asNumberArray(value.animatedMaps.cutValues)
        } : undefined,
        rbf: value.rbf ? {
            lodSolverIndicesByLOD: asNestedNumberArray(value.rbf.lodSolverIndicesByLOD),
            poseControlNames: asStringArray(value.rbf.poseControlNames),
            poses: asRbfPoseArray(value.rbf.poses),
            solvers: asRbfSolverArray(value.rbf.solvers)
        } : undefined,
        metadata: value.metadata ? {
            dbComplexity: toOptionalString(value.metadata.dbComplexity),
            sourceDnaPath: toOptionalString(value.metadata.sourceDnaPath),
            exportedAt: toOptionalString(value.metadata.exportedAt),
            notes: asStringArray(value.metadata.notes)
        } : undefined
    };
}
function solveMetaHumanFrame(asset, guiControlValues, lod = 0) {
    var _ref;
    var _asset_rbf;
    if (!asset) {
        return {
            guiControls: guiControlValues,
            rawControls: {},
            rbfPoseControls: {},
            psdValues: {},
            blendShapeChannels: {},
            animatedMaps: {},
            jointRows: {},
            jointChannels: {},
            warnings: [],
            coverage: {
                rawControlsResolved: 0,
                rawControlsTotal: 0,
                rbfPoseControlsResolved: 0,
                rbfPoseControlsTotal: 0,
                psdResolved: 0,
                psdTotal: 0,
                blendShapesResolved: 0,
                blendShapesTotal: 0,
                jointRowsResolved: 0,
                jointRowsTotal: 0,
                jointsResolved: 0,
                jointsTotal: 0,
                animatedMapsResolved: 0,
                animatedMapsTotal: 0
            }
        };
    }
    const warnings = [];
    const { values: resolvedGuiControlValues, usedCenteredEyeFallback } = applyGuiControlFallbacks(asset, guiControlValues);
    if (usedCenteredEyeFallback) {
        warnings.push("CTRL_C_eye is approximated by mirroring into CTRL_L_eye and CTRL_R_eye because the dedicated eye-aim rig path is not implemented in-editor yet.");
    }
    const guiVector = buildGuiVector(asset, resolvedGuiControlValues);
    const rawVector = solveRawControls(asset, guiVector);
    const requiredInputCount = getRequiredInputCount(asset);
    const fullInputVector = buildInitialInputVector(rawVector, requiredInputCount);
    const rbfPoseControlVector = solveRbfPoseControls(asset, rawVector, fullInputVector, lod, warnings);
    const knownInputCount = asset.rawControls.length + asset.psdCount + ((_ref = (_asset_rbf = asset.rbf) === null || _asset_rbf === undefined ? undefined : _asset_rbf.poseControlNames.length) !== null && _ref !== undefined ? _ref : 0);
    if (requiredInputCount > knownInputCount) {
        warnings.push(`RigLogic references ${requiredInputCount - knownInputCount} additional input slot(s) beyond exported raw, PSD, and RBF pose controls. These slots are currently initialized to 0.`);
    }
    const { psdVector, fullInputVector: solvedInputVector } = solvePsdVector(asset, fullInputVector);
    const blendShapeChannels = solveBlendShapeChannels(asset, solvedInputVector, lod);
    const animatedMaps = solveAnimatedMaps(asset, solvedInputVector, lod);
    const jointRowVector = solveJointRows(asset, solvedInputVector, lod);
    const jointChannels = solveJointChannels(asset, jointRowVector, solvedInputVector, lod);
    const activeJointRowIndices = getActiveJointRowIndices(asset, lod);
    return {
        guiControls: resolvedGuiControlValues,
        rawControls: Object.fromEntries(asset.rawControls.map((name, index)=>{
            var _rawVector_index;
            return [
                name,
                (_rawVector_index = rawVector[index]) !== null && _rawVector_index !== undefined ? _rawVector_index : 0
            ];
        })),
        rbfPoseControls: Object.fromEntries(rbfPoseControlVector.map((value, index)=>{
            var _ref;
            var _asset_rbf;
            return [
                (_ref = (_asset_rbf = asset.rbf) === null || _asset_rbf === undefined ? undefined : _asset_rbf.poseControlNames[index]) !== null && _ref !== undefined ? _ref : "",
                value
            ];
        }).filter(([name, value])=>!!name && Math.abs(value) > 1e-6)),
        psdValues: Object.fromEntries(psdVector.map((value, index)=>[
                asset.rawControls.length + index,
                value
            ]).filter(([, value])=>Math.abs(value) > 1e-6)),
        blendShapeChannels,
        animatedMaps,
        jointRows: Object.fromEntries(jointRowVector.map((value, index)=>[
                index,
                value
            ]).filter(([, value])=>Math.abs(value) > 1e-6)),
        jointChannels,
        warnings,
        coverage: {
            rawControlsResolved: rawVector.filter((value)=>Math.abs(value) > 1e-6).length,
            rawControlsTotal: rawVector.length,
            rbfPoseControlsResolved: rbfPoseControlVector.filter((value)=>Math.abs(value) > 1e-6).length,
            rbfPoseControlsTotal: rbfPoseControlVector.length,
            psdResolved: psdVector.filter((value)=>Math.abs(value) > 1e-6).length,
            psdTotal: psdVector.length,
            blendShapesResolved: Object.keys(blendShapeChannels).length,
            blendShapesTotal: asset.blendShapeChannelNames.length,
            jointRowsResolved: activeJointRowIndices.filter((index)=>{
                var _jointRowVector_index;
                return Math.abs((_jointRowVector_index = jointRowVector[index]) !== null && _jointRowVector_index !== undefined ? _jointRowVector_index : 0) > 1e-6;
            }).length,
            jointRowsTotal: activeJointRowIndices.length,
            jointsResolved: Object.keys(jointChannels).length,
            jointsTotal: asset.jointNames.length,
            animatedMapsResolved: Object.keys(animatedMaps).length,
            animatedMapsTotal: asset.animatedMapNames.length
        }
    };
}
function listTopBlendShapeChannels(frame, minValue = 0.01, limit = 12) {
    if (!frame) {
        return [];
    }
    return Object.entries(frame.blendShapeChannels).filter(([, value])=>Math.abs(value) >= minValue).sort((left, right)=>Math.abs(right[1]) - Math.abs(left[1])).slice(0, limit).map(([name, value])=>`${name} ${value.toFixed(3)}`);
}
function applyGuiControlFallbacks(asset, guiControlValues) {
    const values = _object_spread({}, guiControlValues);
    let usedCenteredEyeFallback = false;
    const hasCenteredEyeX = asset.guiControls.includes("CTRL_C_eye.tx");
    const hasCenteredEyeY = asset.guiControls.includes("CTRL_C_eye.ty");
    const hasLeftEyeX = asset.guiControls.includes("CTRL_L_eye.tx");
    const hasRightEyeX = asset.guiControls.includes("CTRL_R_eye.tx");
    const hasLeftEyeY = asset.guiControls.includes("CTRL_L_eye.ty");
    const hasRightEyeY = asset.guiControls.includes("CTRL_R_eye.ty");
    if (!hasCenteredEyeX) {
        var _guiControlValues_CTRL_C_eyetx;
        const centeredEyeX = Number((_guiControlValues_CTRL_C_eyetx = guiControlValues["CTRL_C_eye.tx"]) !== null && _guiControlValues_CTRL_C_eyetx !== undefined ? _guiControlValues_CTRL_C_eyetx : 0);
        if (Math.abs(centeredEyeX) > 1e-6 && (hasLeftEyeX || hasRightEyeX)) {
            if (hasLeftEyeX) {
                mirrorCenteredEyeValue(values, "CTRL_L_eye.tx", centeredEyeX);
            }
            if (hasRightEyeX) {
                mirrorCenteredEyeValue(values, "CTRL_R_eye.tx", centeredEyeX);
            }
            usedCenteredEyeFallback = true;
        }
    }
    if (!hasCenteredEyeY) {
        var _guiControlValues_CTRL_C_eyety;
        const centeredEyeY = Number((_guiControlValues_CTRL_C_eyety = guiControlValues["CTRL_C_eye.ty"]) !== null && _guiControlValues_CTRL_C_eyety !== undefined ? _guiControlValues_CTRL_C_eyety : 0);
        if (Math.abs(centeredEyeY) > 1e-6 && (hasLeftEyeY || hasRightEyeY)) {
            if (hasLeftEyeY) {
                mirrorCenteredEyeValue(values, "CTRL_L_eye.ty", centeredEyeY);
            }
            if (hasRightEyeY) {
                mirrorCenteredEyeValue(values, "CTRL_R_eye.ty", centeredEyeY);
            }
            usedCenteredEyeFallback = true;
        }
    }
    return {
        values,
        usedCenteredEyeFallback
    };
}
function mirrorCenteredEyeValue(out, targetName, sourceValue) {
    var _out_targetName;
    const nextValue = Number((_out_targetName = out[targetName]) !== null && _out_targetName !== undefined ? _out_targetName : 0) + sourceValue;
    out[targetName] = clampGuiControlValue(nextValue, -1, 1);
}
function clampGuiControlValue(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function listTopRbfPoseControls(frame, minValue = 0.01, limit = 12) {
    if (!frame) {
        return [];
    }
    return Object.entries(frame.rbfPoseControls).filter(([, value])=>Math.abs(value) >= minValue).sort((left, right)=>Math.abs(right[1]) - Math.abs(left[1])).slice(0, limit).map(([name, value])=>`${name} ${value.toFixed(3)}`);
}
function getActiveLodCount(lodBounds, lod) {
    if (lodBounds.length === 0) {
        return 0;
    }
    const clampedLod = Math.max(0, Math.min(lod, lodBounds.length - 1));
    return Math.max(0, Math.trunc(lodBounds[clampedLod]));
}
function buildGuiVector(asset, guiControlValues) {
    return asset.guiControls.map((name)=>{
        var _guiControlValues_name;
        return Number((_guiControlValues_name = guiControlValues[name]) !== null && _guiControlValues_name !== undefined ? _guiControlValues_name : 0);
    });
}
function solveRawControls(asset, guiVector) {
    const rawVector = new Array(asset.rawControls.length).fill(0);
    const guiToRawCount = Math.min(asset.guiToRaw.inputIndices.length, asset.guiToRaw.outputIndices.length, asset.guiToRaw.fromValues.length, asset.guiToRaw.toValues.length, asset.guiToRaw.slopeValues.length, asset.guiToRaw.cutValues.length);
    for(let i = 0; i < guiToRawCount; i++){
        const inputIndex = asset.guiToRaw.inputIndices[i];
        const outputIndex = asset.guiToRaw.outputIndices[i];
        if (inputIndex < 0 || inputIndex >= guiVector.length || outputIndex < 0 || outputIndex >= rawVector.length) {
            continue;
        }
        const inputValue = guiVector[inputIndex];
        const fromValue = asset.guiToRaw.fromValues[i];
        const toValue = asset.guiToRaw.toValues[i];
        const minValue = Math.min(fromValue, toValue);
        const maxValue = Math.max(fromValue, toValue);
        if (inputValue < minValue || inputValue > maxValue) {
            continue;
        }
        rawVector[outputIndex] += inputValue * asset.guiToRaw.slopeValues[i] + asset.guiToRaw.cutValues[i];
    }
    return rawVector;
}
function getRequiredInputCount(asset) {
    var _ref, _ref1;
    var _asset_psd, _asset_psd1, _asset_blendShapes, _asset_animatedMaps, _asset_rbf, _asset_joints;
    let maxIndex = asset.rawControls.length + asset.psdCount - 1;
    maxIndex = Math.max(maxIndex, getMaxValue((_asset_psd = asset.psd) === null || _asset_psd === undefined ? undefined : _asset_psd.rowIndices));
    maxIndex = Math.max(maxIndex, getMaxValue((_asset_psd1 = asset.psd) === null || _asset_psd1 === undefined ? undefined : _asset_psd1.columnIndices));
    maxIndex = Math.max(maxIndex, getMaxValue((_asset_blendShapes = asset.blendShapes) === null || _asset_blendShapes === undefined ? undefined : _asset_blendShapes.inputIndices));
    maxIndex = Math.max(maxIndex, getMaxValue((_asset_animatedMaps = asset.animatedMaps) === null || _asset_animatedMaps === undefined ? undefined : _asset_animatedMaps.inputIndices));
    for (const pose of (_ref = (_asset_rbf = asset.rbf) === null || _asset_rbf === undefined ? undefined : _asset_rbf.poses) !== null && _ref !== undefined ? _ref : []){
        maxIndex = Math.max(maxIndex, getMaxValue(pose.inputControlIndices));
        maxIndex = Math.max(maxIndex, getMaxValue(pose.outputControlIndices));
    }
    for (const group of (_ref1 = (_asset_joints = asset.joints) === null || _asset_joints === undefined ? undefined : _asset_joints.groups) !== null && _ref1 !== undefined ? _ref1 : []){
        maxIndex = Math.max(maxIndex, getMaxValue(group.inputIndices));
    }
    return Math.max(0, maxIndex + 1);
}
function buildInitialInputVector(rawVector, requiredInputCount) {
    const fullInputVector = new Array(requiredInputCount).fill(0);
    for(let i = 0; i < rawVector.length && i < fullInputVector.length; i++){
        var _rawVector_i;
        fullInputVector[i] = (_rawVector_i = rawVector[i]) !== null && _rawVector_i !== undefined ? _rawVector_i : 0;
    }
    return fullInputVector;
}
function solvePsdVector(asset, fullInputVector) {
    const psdVector = new Array(asset.psdCount).fill(0);
    if (!asset.psd || asset.psd.values.length === 0 || asset.psdCount === 0) {
        return {
            psdVector,
            fullInputVector
        };
    }
    const rowTable = buildPsdRowTable(asset.psd);
    const sortedRows = Array.from(rowTable.keys()).sort((left, right)=>left - right);
    const rawCount = asset.rawControls.length;
    const psdEnd = rawCount + asset.psdCount;
    for (const rowIndex of sortedRows){
        var _rowTable_get;
        const terms = (_rowTable_get = rowTable.get(rowIndex)) !== null && _rowTable_get !== undefined ? _rowTable_get : [];
        if (rowIndex < 0 || rowIndex >= fullInputVector.length) {
            continue;
        }
        let value = 1;
        for (const term of terms){
            var _fullInputVector_term_columnIndex;
            if (term.columnIndex < 0 || term.columnIndex >= fullInputVector.length) {
                value = 0;
                break;
            }
            value *= ((_fullInputVector_term_columnIndex = fullInputVector[term.columnIndex]) !== null && _fullInputVector_term_columnIndex !== undefined ? _fullInputVector_term_columnIndex : 0) * term.value;
            if (Math.abs(value) <= 1e-12) {
                value = 0;
                break;
            }
        }
        fullInputVector[rowIndex] = value;
        if (rowIndex >= rawCount && rowIndex < psdEnd) {
            psdVector[rowIndex - rawCount] = value;
        }
    }
    return {
        psdVector,
        fullInputVector
    };
}
function solveRbfPoseControls(asset, rawVector, fullInputVector, lod, warnings) {
    var _ref;
    var _asset_rbf;
    const poseControlCount = (_ref = (_asset_rbf = asset.rbf) === null || _asset_rbf === undefined ? undefined : _asset_rbf.poseControlNames.length) !== null && _ref !== undefined ? _ref : 0;
    const poseControlValues = new Array(poseControlCount).fill(0);
    if (!asset.rbf || asset.rbf.solvers.length === 0 || asset.rbf.poses.length === 0) {
        return poseControlValues;
    }
    for (const solverIndex of getActiveRbfSolverIndices(asset, lod)){
        const solver = asset.rbf.solvers[solverIndex];
        if (!solver) {
            continue;
        }
        const poseWeights = solveRbfSolverWeights(asset, solver, rawVector, warnings);
        for (const [poseIndex, poseWeight] of poseWeights){
            const pose = asset.rbf.poses[poseIndex];
            if (!pose || Math.abs(poseWeight) <= 1e-6) {
                continue;
            }
            let gatedWeight = poseWeight;
            for (const inputIndex of pose.inputControlIndices){
                var _fullInputVector_inputIndex;
                if (inputIndex < 0 || inputIndex >= fullInputVector.length) {
                    gatedWeight = 0;
                    break;
                }
                gatedWeight *= (_fullInputVector_inputIndex = fullInputVector[inputIndex]) !== null && _fullInputVector_inputIndex !== undefined ? _fullInputVector_inputIndex : 0;
                if (Math.abs(gatedWeight) <= 1e-12) {
                    gatedWeight = 0;
                    break;
                }
            }
            if (Math.abs(gatedWeight) <= 1e-6) {
                continue;
            }
            const pairCount = Math.min(pose.outputControlIndices.length, pose.outputControlWeights.length);
            for(let i = 0; i < pairCount; i++){
                var _pose_outputControlWeights_i;
                const outputIndex = pose.outputControlIndices[i];
                const value = gatedWeight * ((_pose_outputControlWeights_i = pose.outputControlWeights[i]) !== null && _pose_outputControlWeights_i !== undefined ? _pose_outputControlWeights_i : 0);
                if (outputIndex >= 0 && outputIndex < fullInputVector.length) {
                    fullInputVector[outputIndex] += value;
                }
                const poseControlOffset = outputIndex - (asset.rawControls.length + asset.psdCount);
                if (poseControlOffset >= 0 && poseControlOffset < poseControlValues.length) {
                    poseControlValues[poseControlOffset] += value;
                }
            }
        }
    }
    return poseControlValues;
}
function getActiveRbfSolverIndices(asset, lod) {
    var _ref, _ref1;
    var _asset_rbf, _asset_rbf1;
    const explicit = (_ref = (_asset_rbf = asset.rbf) === null || _asset_rbf === undefined ? undefined : _asset_rbf.lodSolverIndicesByLOD[lod]) !== null && _ref !== undefined ? _ref : [];
    if (explicit.length > 0) {
        return explicit.filter((index)=>{
            var _ref;
            var _asset_rbf;
            return index >= 0 && index < ((_ref = (_asset_rbf = asset.rbf) === null || _asset_rbf === undefined ? undefined : _asset_rbf.solvers.length) !== null && _ref !== undefined ? _ref : 0);
        });
    }
    return Array.from({
        length: (_ref1 = (_asset_rbf1 = asset.rbf) === null || _asset_rbf1 === undefined ? undefined : _asset_rbf1.solvers.length) !== null && _ref1 !== undefined ? _ref1 : 0
    }, (_, index)=>index);
}
function solveRbfSolverWeights(asset, solver, rawVector, warnings) {
    const poseWeights = new Map();
    if (solver.rawControlIndices.length === 0 || solver.poseIndices.length === 0) {
        return poseWeights;
    }
    if (!isQuaternionDistanceMethod(solver.distanceMethod)) {
        warnings.push(`RBF solver ${solver.name || "<unnamed>"} uses unsupported distance method ${solver.distanceMethod}; pose controls are skipped.`);
        return poseWeights;
    }
    if (solver.rawControlIndices.length % 4 !== 0) {
        warnings.push(`RBF solver ${solver.name || "<unnamed>"} uses quaternion distance but has ${solver.rawControlIndices.length} raw control channels.`);
        return poseWeights;
    }
    const centers = getRbfPoseCenters(solver);
    const activationMatrix = getRbfActivationMatrix(solver, centers);
    const currentValues = solver.rawControlIndices.map((index, offset)=>{
        var _rawVector_index;
        return (_rawVector_index = rawVector[index]) !== null && _rawVector_index !== undefined ? _rawVector_index : offset % 4 === 3 ? 1 : 0;
    });
    const kernelVector = centers.map((center)=>evaluateRbfKernel(solver.functionType, computeQuaternionPoseDistanceFromValues(currentValues, center), solver.radius));
    const solvedWeights = solveLinearSystem(activationMatrix, kernelVector);
    if (!solvedWeights) {
        warnings.push(`RBF solver ${solver.name || "<unnamed>"} produced a singular interpolation system; pose controls are skipped.`);
        return poseWeights;
    }
    for(let poseOffset = 0; poseOffset < solver.poseIndices.length; poseOffset++){
        var _solvedWeights_poseOffset, _ref, _ref1;
        var _asset_rbf, _asset_rbf_poses_poseIndex, _asset_rbf1;
        const poseIndex = solver.poseIndices[poseOffset];
        const weight = (_solvedWeights_poseOffset = solvedWeights[poseOffset]) !== null && _solvedWeights_poseOffset !== undefined ? _solvedWeights_poseOffset : 0;
        if (poseIndex < 0 || poseIndex >= ((_ref = (_asset_rbf = asset.rbf) === null || _asset_rbf === undefined ? undefined : _asset_rbf.poses.length) !== null && _ref !== undefined ? _ref : 0) || !Number.isFinite(weight) || weight <= solver.weightThreshold) {
            continue;
        }
        const poseScale = Math.max(0, (_ref1 = (_asset_rbf1 = asset.rbf) === null || _asset_rbf1 === undefined ? undefined : (_asset_rbf_poses_poseIndex = _asset_rbf1.poses[poseIndex]) === null || _asset_rbf_poses_poseIndex === undefined ? undefined : _asset_rbf_poses_poseIndex.scale) !== null && _ref1 !== undefined ? _ref1 : 1);
        poseWeights.set(poseIndex, weight * poseScale);
    }
    return poseWeights;
}
function isQuaternionDistanceMethod(distanceMethod) {
    return distanceMethod === RBF_DISTANCE_METHOD_QUATERNION || distanceMethod === RBF_DISTANCE_METHOD_SWING_ANGLE || distanceMethod === RBF_DISTANCE_METHOD_TWIST_ANGLE;
}
function computeQuaternionPoseDistanceFromValues(currentValues, poseValues) {
    let squaredDistance = 0;
    for(let i = 0; i < currentValues.length; i += 4){
        var _currentValues_i, _currentValues_, _currentValues_1, _currentValues_2, _poseValues_i, _poseValues_, _poseValues_1, _poseValues_2;
        const currentQuat = normalizeQuaternion([
            (_currentValues_i = currentValues[i]) !== null && _currentValues_i !== undefined ? _currentValues_i : 0,
            (_currentValues_ = currentValues[i + 1]) !== null && _currentValues_ !== undefined ? _currentValues_ : 0,
            (_currentValues_1 = currentValues[i + 2]) !== null && _currentValues_1 !== undefined ? _currentValues_1 : 0,
            (_currentValues_2 = currentValues[i + 3]) !== null && _currentValues_2 !== undefined ? _currentValues_2 : 1
        ]);
        const poseQuat = normalizeQuaternion([
            (_poseValues_i = poseValues[i]) !== null && _poseValues_i !== undefined ? _poseValues_i : 0,
            (_poseValues_ = poseValues[i + 1]) !== null && _poseValues_ !== undefined ? _poseValues_ : 0,
            (_poseValues_1 = poseValues[i + 2]) !== null && _poseValues_1 !== undefined ? _poseValues_1 : 0,
            (_poseValues_2 = poseValues[i + 3]) !== null && _poseValues_2 !== undefined ? _poseValues_2 : 1
        ]);
        const dot = currentQuat[0] * poseQuat[0] + currentQuat[1] * poseQuat[1] + currentQuat[2] * poseQuat[2] + currentQuat[3] * poseQuat[3];
        const clampedDot = Math.max(-1, Math.min(1, Math.abs(dot)));
        const angleDegrees = 2 * Math.acos(clampedDot) * 180 / Math.PI;
        squaredDistance += angleDegrees * angleDegrees;
    }
    return Math.sqrt(squaredDistance);
}
function getRbfPoseCenters(solver) {
    const cached = rbfPoseCentersCache.get(solver);
    if (cached) {
        return cached;
    }
    const poseStride = solver.rawControlIndices.length;
    const centers = solver.poseIndices.map((_, poseOffset)=>solver.rawControlValues.slice(poseOffset * poseStride, (poseOffset + 1) * poseStride));
    rbfPoseCentersCache.set(solver, centers);
    return centers;
}
function getRbfActivationMatrix(solver, centers) {
    const cached = rbfActivationMatrixCache.get(solver);
    if (cached) {
        return cached;
    }
    const matrix = centers.map((rowCenter)=>centers.map((columnCenter)=>evaluateRbfKernel(solver.functionType, computeQuaternionPoseDistanceFromValues(rowCenter, columnCenter), solver.radius)));
    rbfActivationMatrixCache.set(solver, matrix);
    return matrix;
}
function solveLinearSystem(matrix, vector) {
    const size = matrix.length;
    if (size === 0 || vector.length !== size) {
        return null;
    }
    const augmented = matrix.map((row, rowIndex)=>{
        var _vector_rowIndex;
        return row.slice().concat((_vector_rowIndex = vector[rowIndex]) !== null && _vector_rowIndex !== undefined ? _vector_rowIndex : 0);
    });
    for(let pivotColumn = 0; pivotColumn < size; pivotColumn++){
        let pivotRow = pivotColumn;
        for(let rowIndex = pivotColumn + 1; rowIndex < size; rowIndex++){
            if (Math.abs(augmented[rowIndex][pivotColumn]) > Math.abs(augmented[pivotRow][pivotColumn])) {
                pivotRow = rowIndex;
            }
        }
        if (Math.abs(augmented[pivotRow][pivotColumn]) <= 1e-10) {
            return null;
        }
        if (pivotRow !== pivotColumn) {
            const tmp = augmented[pivotColumn];
            augmented[pivotColumn] = augmented[pivotRow];
            augmented[pivotRow] = tmp;
        }
        const pivotValue = augmented[pivotColumn][pivotColumn];
        for(let columnIndex = pivotColumn; columnIndex <= size; columnIndex++){
            augmented[pivotColumn][columnIndex] /= pivotValue;
        }
        for(let rowIndex = 0; rowIndex < size; rowIndex++){
            if (rowIndex === pivotColumn) {
                continue;
            }
            const factor = augmented[rowIndex][pivotColumn];
            if (Math.abs(factor) <= 1e-12) {
                continue;
            }
            for(let columnIndex = pivotColumn; columnIndex <= size; columnIndex++){
                augmented[rowIndex][columnIndex] -= factor * augmented[pivotColumn][columnIndex];
            }
        }
    }
    return augmented.map((row)=>{
        var _row_size;
        return (_row_size = row[size]) !== null && _row_size !== undefined ? _row_size : 0;
    });
}
function normalizeQuaternion(values) {
    const length = Math.hypot(values[0], values[1], values[2], values[3]);
    if (!Number.isFinite(length) || length <= 1e-8) {
        return [
            0,
            0,
            0,
            1
        ];
    }
    return [
        values[0] / length,
        values[1] / length,
        values[2] / length,
        values[3] / length
    ];
}
function evaluateRbfKernel(functionType, distance, radius) {
    const normalizedDistance = Math.max(0, distance) / Math.max(radius, 1e-6);
    switch(functionType){
        case RBF_FUNCTION_EXPONENTIAL:
            return Math.exp(-normalizedDistance);
        case RBF_FUNCTION_LINEAR:
            return Math.max(0, 1 - normalizedDistance);
        case RBF_FUNCTION_CUBIC:
            {
                const base = Math.max(0, 1 - normalizedDistance);
                return base * base * base;
            }
        case RBF_FUNCTION_QUINTIC:
            {
                const base = Math.max(0, 1 - normalizedDistance);
                return base * base * base * base * base;
            }
        case RBF_FUNCTION_GAUSSIAN:
        default:
            return Math.exp(-(normalizedDistance * normalizedDistance));
    }
}
function buildPsdRowTable(psd) {
    const pairCount = Math.min(psd.rowIndices.length, psd.columnIndices.length, psd.values.length);
    const rowTable = new Map();
    for(let i = 0; i < pairCount; i++){
        var _rowTable_get;
        const rowIndex = psd.rowIndices[i];
        if (!rowTable.has(rowIndex)) {
            rowTable.set(rowIndex, []);
        }
        (_rowTable_get = rowTable.get(rowIndex)) === null || _rowTable_get === undefined ? undefined : _rowTable_get.push({
            columnIndex: psd.columnIndices[i],
            value: psd.values[i]
        });
    }
    return rowTable;
}
function solveBlendShapeChannels(asset, inputVector, lod) {
    const blendShapeChannels = {};
    if (!asset.blendShapes) {
        return blendShapeChannels;
    }
    const activeCount = getActiveLodCount(asset.blendShapes.lodBounds, lod);
    const pairCount = Math.min(activeCount, asset.blendShapes.inputIndices.length, asset.blendShapes.outputIndices.length);
    for(let i = 0; i < pairCount; i++){
        var _inputVector_inputIndex;
        const inputIndex = asset.blendShapes.inputIndices[i];
        const outputIndex = asset.blendShapes.outputIndices[i];
        const channelName = asset.blendShapeChannelNames[outputIndex];
        if (!channelName || inputIndex < 0 || inputIndex >= inputVector.length) {
            continue;
        }
        blendShapeChannels[channelName] = (_inputVector_inputIndex = inputVector[inputIndex]) !== null && _inputVector_inputIndex !== undefined ? _inputVector_inputIndex : 0;
    }
    return blendShapeChannels;
}
function solveAnimatedMaps(asset, inputVector, lod) {
    const animatedMaps = {};
    if (!asset.animatedMaps) {
        return animatedMaps;
    }
    const activeCount = getActiveLodCount(asset.animatedMaps.lodBounds, lod);
    const pairCount = Math.min(activeCount, asset.animatedMaps.inputIndices.length, asset.animatedMaps.outputIndices.length, asset.animatedMaps.fromValues.length, asset.animatedMaps.toValues.length, asset.animatedMaps.slopeValues.length, asset.animatedMaps.cutValues.length);
    for(let i = 0; i < pairCount; i++){
        var _inputVector_inputIndex;
        const inputIndex = asset.animatedMaps.inputIndices[i];
        const outputIndex = asset.animatedMaps.outputIndices[i];
        const mapName = asset.animatedMapNames[outputIndex];
        if (!mapName || inputIndex < 0 || inputIndex >= inputVector.length) {
            continue;
        }
        const inputValue = (_inputVector_inputIndex = inputVector[inputIndex]) !== null && _inputVector_inputIndex !== undefined ? _inputVector_inputIndex : 0;
        const fromValue = asset.animatedMaps.fromValues[i];
        const toValue = asset.animatedMaps.toValues[i];
        const minValue = Math.min(fromValue, toValue);
        const maxValue = Math.max(fromValue, toValue);
        if (inputValue < minValue || inputValue > maxValue) {
            continue;
        }
        animatedMaps[mapName] = inputValue * asset.animatedMaps.slopeValues[i] + asset.animatedMaps.cutValues[i];
    }
    return animatedMaps;
}
function solveJointRows(asset, inputVector, lod) {
    var _ref;
    var _asset_joints;
    const jointRows = new Array((_ref = (_asset_joints = asset.joints) === null || _asset_joints === undefined ? undefined : _asset_joints.rowCount) !== null && _ref !== undefined ? _ref : 0).fill(0);
    if (!asset.joints) {
        return jointRows;
    }
    for (const group of asset.joints.groups){
        const inputCount = group.inputIndices.length;
        const activeOutputCount = Math.min(getActiveLodCount(group.lodBounds, lod), group.outputIndices.length);
        if (inputCount === 0 || activeOutputCount === 0) {
            continue;
        }
        for(let outputOffset = 0; outputOffset < activeOutputCount; outputOffset++){
            const rowIndex = group.outputIndices[outputOffset];
            if (rowIndex < 0 || rowIndex >= jointRows.length) {
                continue;
            }
            let sum = 0;
            const matrixOffset = outputOffset * inputCount;
            for(let inputOffset = 0; inputOffset < inputCount; inputOffset++){
                var _inputVector_inputIndex;
                const inputIndex = group.inputIndices[inputOffset];
                const valueIndex = matrixOffset + inputOffset;
                if (inputIndex < 0 || inputIndex >= inputVector.length || valueIndex < 0 || valueIndex >= group.values.length) {
                    continue;
                }
                sum += ((_inputVector_inputIndex = inputVector[inputIndex]) !== null && _inputVector_inputIndex !== undefined ? _inputVector_inputIndex : 0) * group.values[valueIndex];
            }
            jointRows[rowIndex] += sum;
        }
    }
    return jointRows;
}
function solveJointChannels(asset, jointRows, inputVector, lod) {
    return decodeLinearJointChannels(asset, jointRows, lod);
}
function decodeLinearJointChannels(asset, jointRows, lod) {
    const jointChannels = {};
    const activeRowIndices = getActiveJointRowIndices(asset, lod);
    const channelNames = JOINT_CHANNEL_NAMES;
    for (const rowIndex of activeRowIndices){
        var _jointRows_rowIndex;
        const value = (_jointRows_rowIndex = jointRows[rowIndex]) !== null && _jointRows_rowIndex !== undefined ? _jointRows_rowIndex : 0;
        if (Math.abs(value) <= 1e-6) {
            continue;
        }
        const jointIndex = Math.floor(rowIndex / channelNames.length);
        const channelIndex = rowIndex % channelNames.length;
        const jointName = asset.jointNames[jointIndex];
        const channelName = channelNames[channelIndex];
        if (!jointName || !channelName) {
            continue;
        }
        if (!jointChannels[jointName]) {
            jointChannels[jointName] = {};
        }
        jointChannels[jointName][channelName] = value;
    }
    return jointChannels;
}
function getActiveJointRowIndices(asset, lod) {
    var _ref, _ref1;
    var _asset_joints, _asset_joints1;
    const explicit = (_ref = (_asset_joints = asset.joints) === null || _asset_joints === undefined ? undefined : _asset_joints.variableAttributeIndicesByLOD[lod]) !== null && _ref !== undefined ? _ref : [];
    if (explicit.length > 0) {
        return explicit.filter((index)=>{
            var _ref;
            var _asset_joints;
            return index >= 0 && index < ((_ref = (_asset_joints = asset.joints) === null || _asset_joints === undefined ? undefined : _asset_joints.rowCount) !== null && _ref !== undefined ? _ref : 0);
        });
    }
    return Array.from({
        length: (_ref1 = (_asset_joints1 = asset.joints) === null || _asset_joints1 === undefined ? undefined : _asset_joints1.rowCount) !== null && _ref1 !== undefined ? _ref1 : 0
    }, (_, index)=>index);
}
function getMaxValue(values) {
    if (!values || values.length === 0) {
        return -1;
    }
    let maxValue = -1;
    for (const value of values){
        if (Number.isFinite(value) && value > maxValue) {
            maxValue = value;
        }
    }
    return maxValue;
}
const JOINT_CHANNEL_NAMES = [
    "tx",
    "ty",
    "tz",
    "rx",
    "ry",
    "rz",
    "sx",
    "sy",
    "sz"
];
const RBF_FUNCTION_GAUSSIAN = 0;
const RBF_FUNCTION_EXPONENTIAL = 1;
const RBF_FUNCTION_LINEAR = 2;
const RBF_FUNCTION_CUBIC = 3;
const RBF_FUNCTION_QUINTIC = 4;
const RBF_DISTANCE_METHOD_QUATERNION = 1;
const RBF_DISTANCE_METHOD_SWING_ANGLE = 2;
const RBF_DISTANCE_METHOD_TWIST_ANGLE = 3;
const rbfPoseCentersCache = new WeakMap();
const rbfActivationMatrixCache = new WeakMap();
function asStringArray(value) {
    return Array.isArray(value) ? value.map((item)=>String(item !== null && item !== undefined ? item : "").trim()).filter((item)=>!!item) : [];
}
function asNumberArray(value) {
    return Array.isArray(value) ? value.map((item)=>Number(item)).filter((item)=>Number.isFinite(item)) : [];
}
function asNestedNumberArray(value) {
    return Array.isArray(value) ? value.map((item)=>asNumberArray(item)) : [];
}
function asRbfPoseArray(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value.map((item)=>{
        var _pose_name, _pose_scale;
        const pose = item !== null && item !== undefined ? item : {};
        return {
            name: String((_pose_name = pose.name) !== null && _pose_name !== undefined ? _pose_name : "").trim(),
            scale: Number((_pose_scale = pose.scale) !== null && _pose_scale !== undefined ? _pose_scale : 1),
            inputControlIndices: asNumberArray(pose.inputControlIndices),
            outputControlIndices: asNumberArray(pose.outputControlIndices),
            outputControlWeights: asNumberArray(pose.outputControlWeights)
        };
    });
}
function asRbfSolverArray(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value.map((item)=>{
        var _solver_name, _solver_radius, _solver_weightThreshold, _solver_solverType, _solver_automaticRadius, _solver_distanceMethod, _solver_normalizeMethod, _solver_functionType, _solver_twistAxis;
        const solver = item !== null && item !== undefined ? item : {};
        return {
            name: String((_solver_name = solver.name) !== null && _solver_name !== undefined ? _solver_name : "").trim(),
            rawControlIndices: asNumberArray(solver.rawControlIndices),
            poseIndices: asNumberArray(solver.poseIndices),
            rawControlValues: asNumberArray(solver.rawControlValues),
            radius: Number((_solver_radius = solver.radius) !== null && _solver_radius !== undefined ? _solver_radius : 0),
            weightThreshold: Number((_solver_weightThreshold = solver.weightThreshold) !== null && _solver_weightThreshold !== undefined ? _solver_weightThreshold : 0),
            solverType: Number((_solver_solverType = solver.solverType) !== null && _solver_solverType !== undefined ? _solver_solverType : 0),
            automaticRadius: Number((_solver_automaticRadius = solver.automaticRadius) !== null && _solver_automaticRadius !== undefined ? _solver_automaticRadius : 0),
            distanceMethod: Number((_solver_distanceMethod = solver.distanceMethod) !== null && _solver_distanceMethod !== undefined ? _solver_distanceMethod : 0),
            normalizeMethod: Number((_solver_normalizeMethod = solver.normalizeMethod) !== null && _solver_normalizeMethod !== undefined ? _solver_normalizeMethod : 0),
            functionType: Number((_solver_functionType = solver.functionType) !== null && _solver_functionType !== undefined ? _solver_functionType : 0),
            twistAxis: Number((_solver_twistAxis = solver.twistAxis) !== null && _solver_twistAxis !== undefined ? _solver_twistAxis : 0)
        };
    });
}
function asNonNegativeInteger(value) {
    const result = Math.trunc(Number(value) || 0);
    return Number.isFinite(result) ? Math.max(0, result) : 0;
}
function toOptionalString(value) {
    const result = String(value !== null && value !== undefined ? value : "").trim();
    return result || undefined;
}
function asJointGroupArray(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value.map((item)=>{
        const group = item !== null && item !== undefined ? item : {};
        return {
            lodBounds: asNumberArray(group.lodBounds),
            inputIndices: asNumberArray(group.inputIndices),
            outputIndices: asNumberArray(group.outputIndices),
            values: asNumberArray(group.values),
            jointIndices: asNumberArray(group.jointIndices)
        };
    });
}
function asJointRotationMetadata(value) {
    if (!value || typeof value !== "object") {
        return undefined;
    }
    const objectValue = value;
    const sequence = asJointRotationSequence(objectValue.sequence);
    const signs = asJointRotationSigns(objectValue.signs);
    const unit = asJointRotationUnit(objectValue.unit);
    if (!sequence || !signs || !unit) {
        return undefined;
    }
    return {
        sequence,
        signs,
        unit
    };
}
function asJointRotationSequence(value) {
    const normalized = String(value !== null && value !== undefined ? value : "").trim().toUpperCase();
    switch(normalized){
        case "XYZ":
        case "XZY":
        case "YXZ":
        case "YZX":
        case "ZXY":
        case "ZYX":
            return normalized;
        default:
            return undefined;
    }
}
function asJointRotationSigns(value) {
    if (!Array.isArray(value) || value.length < 3) {
        return undefined;
    }
    const signs = value.slice(0, 3).map((entry)=>{
        const numeric = Number(entry);
        return numeric < 0 ? -1 : 1;
    });
    return [
        signs[0],
        signs[1],
        signs[2]
    ];
}
function asJointRotationUnit(value) {
    const normalized = String(value !== null && value !== undefined ? value : "").trim().toLowerCase();
    switch(normalized){
        case "degrees":
        case "radians":
            return normalized;
        default:
            return undefined;
    }
}

function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
const DEFAULT_JOINT_ROTATION_METADATA = {
    sequence: "XYZ",
    signs: [
        1,
        1,
        1
    ],
    unit: "degrees"
};
class MetaHumanSceneBinding {
    setTarget(node) {
        if (this._targetNode === node) {
            return;
        }
        this.reset();
        this._targetNode = node;
        this._targetLabel = formatNodeLabel(node);
        this.rebuild();
    }
    setBlendShapeChannels(channelNames) {
        this.reset();
        this._blendShapeChannelNames = normalizeDistinctNames(channelNames);
        this.rebuild();
    }
    setJointNames(jointNames) {
        this.reset();
        this._jointNames = normalizeDistinctNames(jointNames);
        this.rebuild();
    }
    setJointNeutralValues(values) {
        this.reset();
        this._jointNeutralValues = Array.isArray(values) ? values.map((value)=>Number(value)).filter((value)=>Number.isFinite(value)) : [];
        this.rebuild();
    }
    setJointRotationMetadata(metadata) {
        this.reset();
        this._jointRotationMetadata = cloneJointRotationMetadata(metadata);
        this.rebuild();
    }
    setIdentityJointTranslations(translations) {
        this.reset();
        this._identityJointTranslations = normalizeIdentityJointTranslations(translations);
        for (const state of this._jointBindingStates.values()){
            state.lastAppliedChannels = null;
        }
    }
    setIdentityJointRotations(rotations, neutralValuesIncludeIdentityRotations = false) {
        this.reset();
        this._identityJointRotations = normalizeIdentityJointRotations(rotations);
        this._neutralValuesIncludeIdentityRotations = !!neutralValuesIncludeIdentityRotations;
        for (const state of this._jointBindingStates.values()){
            state.lastAppliedChannels = null;
        }
    }
    setIdentityJointScales(scales) {
        this.reset();
        this._identityJointScales = normalizeIdentityJointScales(scales);
        for (const state of this._jointBindingStates.values()){
            state.lastAppliedChannels = null;
        }
    }
    setUseBindPoseAsBase(value) {
        const normalized = !!value;
        if (this._useBindPoseAsBase === normalized) {
            return;
        }
        this.reset();
        this._useBindPoseAsBase = normalized;
        this.rebuild();
    }
    configureRigLogic(channelNames, jointNames, metadata, neutralValues) {
        this.reset();
        this._blendShapeChannelNames = normalizeDistinctNames(channelNames);
        this._jointNames = normalizeDistinctNames(jointNames);
        this._jointRotationMetadata = cloneJointRotationMetadata(metadata);
        this._jointNeutralValues = Array.isArray(neutralValues) ? neutralValues.map((value)=>Number(value)).filter((value)=>Number.isFinite(value)) : [];
        this.rebuild();
    }
    apply(frame) {
        if (!this._targetNode) {
            return;
        }
        for (const binding of this._bindings){
            var _ref;
            const weight = Number((_ref = frame === null || frame === undefined ? undefined : frame.blendShapeChannels[binding.sourceName]) !== null && _ref !== undefined ? _ref : 0);
            if (weightsEqual(this._appliedBlendShapeWeights.get(binding), weight)) {
                continue;
            }
            if (binding.targetKind === "morphTargetGroup") {
                binding.targetNode.setMorphTargetGroupWeight(binding.targetName, weight);
            } else if (binding.targetNode.isMesh() && Number.isInteger(binding.targetIndex) && binding.targetIndex >= 0) {
                binding.targetNode.setMorphWeightByIndex(binding.targetIndex, weight);
            }
            this._appliedBlendShapeWeights.set(binding, weight);
        }
        for (const binding of this._jointBindings){
            var _this__jointBindingStates_get;
            applyJointBinding(binding.targetNode, (_this__jointBindingStates_get = this._jointBindingStates.get(binding.targetNode)) !== null && _this__jointBindingStates_get !== undefined ? _this__jointBindingStates_get : null, frame === null || frame === undefined ? undefined : frame.jointChannels[binding.sourceName], this._identityJointTranslations[binding.sourceName], this._identityJointRotations[binding.sourceName], this._identityJointScales[binding.sourceName], this._neutralValuesIncludeIdentityRotations, this._jointRotationMetadata);
        }
    }
    invalidateAppliedState() {
        this._appliedBlendShapeWeights = new WeakMap();
        for (const state of this._jointBindingStates.values()){
            state.lastAppliedChannels = null;
            state.lastAppliedIdentityTranslation = null;
            state.lastAppliedIdentityRotation = null;
            state.lastAppliedIdentityScale = null;
        }
    }
    reset() {
        if (!this._targetNode) {
            return;
        }
        for (const binding of this._bindings){
            if (weightsEqual(this._appliedBlendShapeWeights.get(binding), 0)) {
                continue;
            }
            if (binding.targetKind === "morphTargetGroup") {
                binding.targetNode.setMorphTargetGroupWeight(binding.targetName, 0);
            } else if (binding.targetNode.isMesh() && Number.isInteger(binding.targetIndex) && binding.targetIndex >= 0) {
                binding.targetNode.setMorphWeightByIndex(binding.targetIndex, 0);
            }
            this._appliedBlendShapeWeights.set(binding, 0);
        }
        for (const [node, state] of this._jointBindingStates){
            restoreJointBinding(node, state);
        }
    }
    getInfo() {
        return {
            targetNode: this._targetNode,
            targetLabel: this._targetLabel,
            availableMorphTargetNames: [
                ...this._availableMorphTargetNames
            ],
            availableMorphTargetGroupNames: [
                ...this._availableMorphTargetGroupNames
            ],
            availableJointNames: [
                ...this._availableJointNames
            ],
            bindings: [
                ...this._bindings
            ],
            jointBindings: [
                ...this._jointBindings
            ],
            unmatchedChannels: [
                ...this._unmatchedChannels
            ],
            unmatchedJointNames: [
                ...this._unmatchedJointNames
            ]
        };
    }
    rebuild() {
        var _this__targetNode_getPrefabNode, _ref;
        var _bindingHost_collectMorphTargetGroupNames;
        this._bindings = [];
        this._jointBindings = [];
        this._unmatchedChannels = [];
        this._unmatchedJointNames = [];
        this._availableMorphTargetNames = [];
        this._availableMorphTargetGroupNames = [];
        this._availableJointNames = [];
        this._jointBindingStates.clear();
        this._jointBindPoses.clear();
        this._appliedBlendShapeWeights = new WeakMap();
        if (!this._targetNode || this._blendShapeChannelNames.length === 0 && this._jointNames.length === 0) {
            return;
        }
        const bindingRoot = (_this__targetNode_getPrefabNode = this._targetNode.getPrefabNode()) !== null && _this__targetNode_getPrefabNode !== undefined ? _this__targetNode_getPrefabNode : this._targetNode;
        const subtreeNodes = collectSceneSubtree(bindingRoot);
        const activeSkinBindings = collectActiveSkinBindings(subtreeNodes);
        const jointNodes = uniqueSceneNodes([
            ...subtreeNodes,
            ...activeSkinBindings.flatMap((binding)=>binding.joints)
        ]);
        this._jointBindPoses = this._useBindPoseAsBase ? buildJointBindPoseLookup(subtreeNodes, activeSkinBindings) : new Map();
        const morphTargetCandidates = [];
        const morphTargetGroupCandidates = [];
        const jointCandidates = [];
        for (const node of subtreeNodes){
            if (node.isMesh()) {
                for(let targetIndex = 0; targetIndex < node.getNumMorphTargets(); targetIndex++){
                    var _node_getMorphTargetName;
                    const name = String((_node_getMorphTargetName = node.getMorphTargetName(targetIndex)) !== null && _node_getMorphTargetName !== undefined ? _node_getMorphTargetName : "").trim();
                    if (!name) {
                        continue;
                    }
                    morphTargetCandidates.push({
                        name,
                        targetName: name,
                        targetNode: node,
                        targetIndex
                    });
                }
            }
        }
        for (const node of jointNodes){
            var _node_name;
            const jointName = String((_node_name = node.name) !== null && _node_name !== undefined ? _node_name : "").trim();
            if (jointName) {
                jointCandidates.push({
                    name: jointName,
                    targetNode: node
                });
            }
        }
        const bindingHost = asMorphTargetHost(bindingRoot);
        for (const name of normalizeDistinctNames((_ref = bindingHost === null || bindingHost === undefined ? undefined : (_bindingHost_collectMorphTargetGroupNames = bindingHost.collectMorphTargetGroupNames) === null || _bindingHost_collectMorphTargetGroupNames === undefined ? undefined : _bindingHost_collectMorphTargetGroupNames.call(bindingHost)) !== null && _ref !== undefined ? _ref : [])){
            morphTargetGroupCandidates.push({
                name,
                targetName: name,
                targetNode: bindingRoot
            });
        }
        this._availableMorphTargetNames = uniqueStrings(morphTargetCandidates.map((candidate)=>candidate.targetName));
        this._availableMorphTargetGroupNames = uniqueStrings(morphTargetGroupCandidates.map((candidate)=>candidate.targetName));
        this._availableJointNames = uniqueStrings(jointCandidates.map((candidate)=>candidate.name));
        const morphTargetLookup = buildNameLookup(morphTargetCandidates, (item)=>item.name);
        const morphTargetGroupLookup = buildNameLookup(morphTargetGroupCandidates, (item)=>item.name);
        const jointLookup = buildNameLookup(jointCandidates, (item)=>item.name);
        for (const sourceName of this._blendShapeChannelNames){
            const matchedMorphTarget = matchName(sourceName, morphTargetLookup);
            if (matchedMorphTarget) {
                this._bindings.push({
                    sourceName,
                    targetName: matchedMorphTarget.targetName,
                    targetKind: "morphTarget",
                    targetNode: matchedMorphTarget.targetNode,
                    targetIndex: matchedMorphTarget.targetIndex
                });
                continue;
            }
            const matchedGroup = matchName(sourceName, morphTargetGroupLookup);
            if (matchedGroup) {
                this._bindings.push({
                    sourceName,
                    targetName: matchedGroup.targetName,
                    targetKind: "morphTargetGroup",
                    targetNode: matchedGroup.targetNode
                });
                continue;
            }
            this._unmatchedChannels.push(sourceName);
        }
        for (const sourceName of this._jointNames){
            const matchedJoint = matchName(sourceName, jointLookup);
            if (matchedJoint) {
                this._jointBindings.push({
                    sourceName,
                    targetName: matchedJoint.name,
                    targetNode: matchedJoint.targetNode
                });
                continue;
            }
            this._unmatchedJointNames.push(sourceName);
        }
        const translationScale = estimateJointTranslationScale(this._jointBindings, this._jointBindPoses, this._jointNeutralValues, this._jointNames);
        for(let bindingIndex = 0; bindingIndex < this._jointBindings.length; bindingIndex++){
            var _this__jointBindPoses_get;
            const binding = this._jointBindings[bindingIndex];
            if (this._jointBindingStates.has(binding.targetNode)) {
                continue;
            }
            this._jointBindingStates.set(binding.targetNode, captureJointBindingState(binding.targetNode, (_this__jointBindPoses_get = this._jointBindPoses.get(binding.targetNode)) !== null && _this__jointBindPoses_get !== undefined ? _this__jointBindPoses_get : null, readNeutralJointChannels(this._jointNeutralValues, this._jointNames, binding.sourceName), this._jointRotationMetadata, translationScale, this._useBindPoseAsBase));
            prepareJointNodeForPreview(binding.targetNode);
        }
    }
    constructor(){
        _define_property(this, "_targetNode", undefined);
        _define_property(this, "_targetLabel", undefined);
        _define_property(this, "_blendShapeChannelNames", undefined);
        _define_property(this, "_jointNames", undefined);
        _define_property(this, "_bindings", undefined);
        _define_property(this, "_jointBindings", undefined);
        _define_property(this, "_unmatchedChannels", undefined);
        _define_property(this, "_unmatchedJointNames", undefined);
        _define_property(this, "_availableMorphTargetNames", undefined);
        _define_property(this, "_availableMorphTargetGroupNames", undefined);
        _define_property(this, "_availableJointNames", undefined);
        _define_property(this, "_jointBindingStates", undefined);
        _define_property(this, "_jointBindPoses", undefined);
        _define_property(this, "_jointNeutralValues", undefined);
        _define_property(this, "_jointRotationMetadata", undefined);
        _define_property(this, "_identityJointTranslations", undefined);
        _define_property(this, "_identityJointRotations", undefined);
        _define_property(this, "_identityJointScales", undefined);
        _define_property(this, "_neutralValuesIncludeIdentityRotations", undefined);
        _define_property(this, "_useBindPoseAsBase", undefined);
        _define_property(this, "_appliedBlendShapeWeights", undefined);
        this._targetNode = null;
        this._targetLabel = "No target selected";
        this._blendShapeChannelNames = [];
        this._jointNames = [];
        this._bindings = [];
        this._jointBindings = [];
        this._unmatchedChannels = [];
        this._unmatchedJointNames = [];
        this._availableMorphTargetNames = [];
        this._availableMorphTargetGroupNames = [];
        this._availableJointNames = [];
        this._jointBindingStates = new Map();
        this._jointBindPoses = new Map();
        this._jointNeutralValues = [];
        this._jointRotationMetadata = cloneJointRotationMetadata();
        this._identityJointTranslations = {};
        this._identityJointRotations = {};
        this._identityJointScales = {};
        this._neutralValuesIncludeIdentityRotations = false;
        this._useBindPoseAsBase = false;
        this._appliedBlendShapeWeights = new WeakMap();
    }
}
function normalizeDistinctNames(names) {
    return uniqueStrings(names.map((name)=>String(name !== null && name !== undefined ? name : "").trim()).filter((name)=>!!name));
}
function uniqueStrings(values) {
    return Array.from(new Set(values));
}
function buildNameLookup(items, getName) {
    const lookup = new Map();
    for (const item of items){
        for (const key of buildNameKeys(getName(item))){
            if (!lookup.has(key)) {
                lookup.set(key, item);
            }
        }
    }
    return lookup;
}
function matchName(name, lookup) {
    for (const key of buildNameKeys(name)){
        const match = lookup.get(key);
        if (match) {
            return match;
        }
    }
    return null;
}
function buildNameKeys(name) {
    var _trimmed_split_filter_pop;
    const trimmed = String(name !== null && name !== undefined ? name : "").trim();
    const leafName = (_trimmed_split_filter_pop = trimmed.split(/[|:]/).filter((part)=>!!part).pop()) !== null && _trimmed_split_filter_pop !== undefined ? _trimmed_split_filter_pop : trimmed;
    const keys = new Set();
    addNameVariants(keys, trimmed);
    if (leafName !== trimmed) {
        addNameVariants(keys, leafName);
    }
    return Array.from(keys).filter((key)=>!!key);
}
function addNameVariants(keys, value) {
    const normalized = normalizeName(value);
    if (normalized) {
        keys.add(normalized);
    }
    if (value.endsWith("Left")) {
        keys.add(normalizeName(`${value.slice(0, -4)}L`));
    }
    if (value.endsWith("Right")) {
        keys.add(normalizeName(`${value.slice(0, -5)}R`));
    }
    if (value.endsWith("_l")) {
        keys.add(normalizeName(`${value.slice(0, -2)}Left`));
    }
    if (value.endsWith("_r")) {
        keys.add(normalizeName(`${value.slice(0, -2)}Right`));
    }
}
function normalizeName(value) {
    return value.replace(/[^a-z0-9]/gi, "").toLowerCase();
}
function asMorphTargetHost(node) {
    const host = node;
    return typeof host.collectMorphTargetGroupNames === "function" || typeof host.setMorphTargetGroupWeight === "function" ? host : null;
}
function collectSceneSubtree(root) {
    const result = [];
    const visit = (node)=>{
        var _node_children;
        result.push(node);
        for (const child of (_node_children = node.children) !== null && _node_children !== undefined ? _node_children : []){
            if (child instanceof SceneNode) {
                visit(child);
            }
        }
    };
    visit(root);
    return result;
}
function collectActiveSkinBindings(subtreeNodes) {
    const bindings = new Set();
    for (const node of subtreeNodes){
        var _mesh_skinBindingName, _ref;
        var _mesh_findSkinBindingById;
        if (!node.isMesh()) {
            continue;
        }
        const mesh = node;
        const bindingId = String((_mesh_skinBindingName = mesh.skinBindingName) !== null && _mesh_skinBindingName !== undefined ? _mesh_skinBindingName : "").trim();
        const binding = bindingId ? (_ref = (_mesh_findSkinBindingById = mesh.findSkinBindingById) === null || _mesh_findSkinBindingById === undefined ? undefined : _mesh_findSkinBindingById.call(mesh, bindingId)) !== null && _ref !== undefined ? _ref : null : null;
        if (binding) {
            bindings.add(binding);
        }
    }
    return Array.from(bindings);
}
function uniqueSceneNodes(nodes) {
    return Array.from(new Set(nodes));
}
function buildJointBindPoseLookup(subtreeNodes, activeSkinBindings) {
    const bindPoses = new Map();
    const rigs = new Set(activeSkinBindings.map((binding)=>binding.rig));
    for (const node of subtreeNodes){
        var _animationSet_rigs;
        const animationSet = node.animationSet;
        const rigRefs = (_animationSet_rigs = animationSet.rigs) !== null && _animationSet_rigs !== undefined ? _animationSet_rigs : [];
        for (const rigRef of rigRefs){
            var _ref;
            var _rigRef_get;
            const rig = (_ref = (_rigRef_get = rigRef.get) === null || _rigRef_get === undefined ? undefined : _rigRef_get.call(rigRef)) !== null && _ref !== undefined ? _ref : null;
            if (rig) {
                rigs.add(rig);
            }
        }
    }
    for (const rig of rigs){
        for (const joint of rig.joints){
            if (bindPoses.has(joint)) {
                continue;
            }
            const bindPose = rig.getBindPoseForJoint(joint);
            if (!bindPose) {
                continue;
            }
            bindPoses.set(joint, {
                position: bindPose.position.clone(),
                rotation: bindPose.rotation.clone(),
                scale: bindPose.scale.clone()
            });
        }
    }
    return bindPoses;
}
function captureJointBindingState(node, bindPose, neutralChannels, jointRotationMetadata, translationScale, useBindPoseAsBase) {
    const access = createTransformAccess(node);
    const position = access.getLocalPosition().clone();
    const rotation = access.getLocalRotation().clone();
    const scale = access.getLocalScale().clone();
    const basePosition = useBindPoseAsBase && bindPose ? bindPose.position.clone() : position.clone();
    const baseRotation = useBindPoseAsBase && bindPose ? bindPose.rotation.clone() : rotation.clone();
    const baseScale = useBindPoseAsBase && bindPose ? bindPose.scale.clone() : scale.clone();
    const neutralPosition = buildNeutralPosition(position, bindPose, neutralChannels);
    const sceneNeutralRotation = buildSceneNeutralRotation(rotation, bindPose);
    const dnaNeutralRotation = buildDnaNeutralRotation(sceneNeutralRotation, neutralChannels, jointRotationMetadata);
    const neutralEulerRotation = buildNeutralEulerRotation(neutralChannels);
    const neutralScale = buildNeutralScale(scale, bindPose, neutralChannels);
    const neutralToSceneRotation = Quaternion.multiply(sceneNeutralRotation, Quaternion.inverse(dnaNeutralRotation)).inplaceNormalize();
    return {
        position,
        rotation,
        scale,
        basePosition,
        baseRotation,
        baseScale,
        neutralPosition,
        sceneNeutralRotation,
        dnaNeutralRotation,
        neutralEulerRotation,
        neutralScale,
        translationScale,
        neutralToSceneRotation,
        sceneToNeutralRotation: Quaternion.inverse(neutralToSceneRotation).inplaceNormalize(),
        jointTypeT: node.jointTypeT,
        jointTypeR: node.jointTypeR,
        jointTypeS: node.jointTypeS,
        lastAppliedChannels: null,
        lastAppliedIdentityTranslation: null,
        lastAppliedIdentityRotation: null,
        lastAppliedIdentityScale: null
    };
}
function prepareJointNodeForPreview(node) {
    node.jointTypeT = "animated";
    node.jointTypeR = "animated";
    node.jointTypeS = "animated";
}
function restoreJointBinding(node, state) {
    const access = createTransformAccess(node);
    access.setLocalPosition(state.position.clone());
    access.setLocalRotation(state.rotation.clone());
    access.setLocalScale(state.scale.clone());
    node.jointTypeT = state.jointTypeT;
    node.jointTypeR = state.jointTypeR;
    node.jointTypeS = state.jointTypeS;
    state.lastAppliedChannels = null;
    state.lastAppliedIdentityTranslation = null;
    state.lastAppliedIdentityRotation = null;
    state.lastAppliedIdentityScale = null;
}
function applyJointBinding(node, state, channels, identityTranslation, identityRotation, identityScale, neutralValuesIncludeIdentityRotations, jointRotationMetadata) {
    var _ref, _ref1, _ref2, _ref3, _ref4, _ref5, _ref6, _ref7, _ref8, _ref9, _ref10, _ref11;
    if (!state) {
        return;
    }
    if (jointChannelsEqual(state.lastAppliedChannels, channels) && identityTranslationsEqual(state.lastAppliedIdentityTranslation, identityTranslation) && identityRotationsEqual(state.lastAppliedIdentityRotation, identityRotation) && identityScalesEqual(state.lastAppliedIdentityScale, identityScale)) {
        return;
    }
    const access = createTransformAccess(node);
    const rotationContext = buildIdentityRotationContext(state, identityRotation, neutralValuesIncludeIdentityRotations, jointRotationMetadata);
    const nextPosition = state.basePosition.clone();
    const localDeltaPosition = new Vector3((Number((_ref = identityTranslation === null || identityTranslation === undefined ? undefined : identityTranslation[0]) !== null && _ref !== undefined ? _ref : 0) + Number((_ref1 = channels === null || channels === undefined ? undefined : channels.tx) !== null && _ref1 !== undefined ? _ref1 : 0)) * state.translationScale, (Number((_ref2 = identityTranslation === null || identityTranslation === undefined ? undefined : identityTranslation[1]) !== null && _ref2 !== undefined ? _ref2 : 0) + Number((_ref3 = channels === null || channels === undefined ? undefined : channels.ty) !== null && _ref3 !== undefined ? _ref3 : 0)) * state.translationScale, (Number((_ref4 = identityTranslation === null || identityTranslation === undefined ? undefined : identityTranslation[2]) !== null && _ref4 !== undefined ? _ref4 : 0) + Number((_ref5 = channels === null || channels === undefined ? undefined : channels.tz) !== null && _ref5 !== undefined ? _ref5 : 0)) * state.translationScale);
    const sceneDeltaPosition = rotationContext.neutralToSceneRotation.transform(localDeltaPosition);
    nextPosition.x += sceneDeltaPosition.x;
    nextPosition.y += sceneDeltaPosition.y;
    nextPosition.z += sceneDeltaPosition.z;
    const nextRotation = buildAppliedJointRotation(state, channels, identityRotation, rotationContext, jointRotationMetadata);
    const nextScale = state.baseScale.clone();
    nextScale.x = nextScale.x * Number((_ref6 = identityScale === null || identityScale === undefined ? undefined : identityScale[0]) !== null && _ref6 !== undefined ? _ref6 : 1) + Number((_ref7 = channels === null || channels === undefined ? undefined : channels.sx) !== null && _ref7 !== undefined ? _ref7 : 0);
    nextScale.y = nextScale.y * Number((_ref8 = identityScale === null || identityScale === undefined ? undefined : identityScale[1]) !== null && _ref8 !== undefined ? _ref8 : 1) + Number((_ref9 = channels === null || channels === undefined ? undefined : channels.sy) !== null && _ref9 !== undefined ? _ref9 : 0);
    nextScale.z = nextScale.z * Number((_ref10 = identityScale === null || identityScale === undefined ? undefined : identityScale[2]) !== null && _ref10 !== undefined ? _ref10 : 1) + Number((_ref11 = channels === null || channels === undefined ? undefined : channels.sz) !== null && _ref11 !== undefined ? _ref11 : 0);
    access.setLocalPosition(nextPosition);
    access.setLocalRotation(nextRotation);
    access.setLocalScale(nextScale);
    state.lastAppliedChannels = cloneJointChannels(channels);
    state.lastAppliedIdentityTranslation = cloneIdentityTranslation(identityTranslation);
    state.lastAppliedIdentityRotation = cloneIdentityRotation(identityRotation);
    state.lastAppliedIdentityScale = cloneIdentityScale(identityScale);
}
function normalizeIdentityJointTranslations(value) {
    const result = {};
    for (const [jointName, translation] of Object.entries(value !== null && value !== undefined ? value : {})){
        if (!Array.isArray(translation) || translation.length !== 3) {
            continue;
        }
        const normalized = translation.map(Number);
        if (normalized.every(Number.isFinite)) {
            result[String(jointName)] = normalized;
        }
    }
    return result;
}
function normalizeIdentityJointRotations(value) {
    const result = {};
    for (const [jointName, rotation] of Object.entries(value !== null && value !== undefined ? value : {})){
        if (!Array.isArray(rotation) || rotation.length !== 3) {
            continue;
        }
        const normalized = rotation.map(Number);
        if (normalized.every(Number.isFinite)) {
            result[String(jointName)] = normalized;
        }
    }
    return result;
}
function normalizeIdentityJointScales(value) {
    const result = {};
    for (const [jointName, scale] of Object.entries(value !== null && value !== undefined ? value : {})){
        if (!Array.isArray(scale) || scale.length !== 3) {
            continue;
        }
        const normalized = scale.map(Number);
        if (normalized.every((component)=>Number.isFinite(component) && component > 0)) {
            result[String(jointName)] = normalized;
        }
    }
    return result;
}
function cloneIdentityTranslation(value) {
    return value ? [
        value[0],
        value[1],
        value[2]
    ] : null;
}
function cloneIdentityRotation(value) {
    return cloneIdentityTranslation(value);
}
function cloneIdentityScale(value) {
    return cloneIdentityTranslation(value);
}
function identityTranslationsEqual(left, right, epsilon = 1e-6) {
    if (!left && !right) {
        return true;
    }
    if (!left || !right) {
        return false;
    }
    return left.every((value, index)=>Math.abs(value - right[index]) <= epsilon);
}
function identityRotationsEqual(left, right, epsilon = 1e-6) {
    return identityTranslationsEqual(left, right, epsilon);
}
function identityScalesEqual(left, right, epsilon = 1e-6) {
    return identityTranslationsEqual(left, right, epsilon);
}
function weightsEqual(left, right, epsilon = 1e-6) {
    return left !== undefined && Math.abs(left - right) <= epsilon;
}
function cloneJointChannels(channels) {
    if (!channels) {
        return null;
    }
    const cloned = {};
    for (const [key, value] of Object.entries(channels)){
        const numeric = Number(value);
        if (Number.isFinite(numeric)) {
            cloned[key] = numeric;
        }
    }
    return Object.keys(cloned).length > 0 ? cloned : null;
}
function jointChannelsEqual(left, right, epsilon = 1e-6) {
    const normalizedRight = cloneJointChannels(right);
    if (!left && !normalizedRight) {
        return true;
    }
    if (!left || !normalizedRight) {
        return false;
    }
    const keys = new Set([
        ...Object.keys(left),
        ...Object.keys(normalizedRight)
    ]);
    for (const key of keys){
        var _left_key, _normalizedRight_key;
        const l = Number((_left_key = left[key]) !== null && _left_key !== undefined ? _left_key : 0);
        const r = Number((_normalizedRight_key = normalizedRight[key]) !== null && _normalizedRight_key !== undefined ? _normalizedRight_key : 0);
        if (Math.abs(l - r) > epsilon) {
            return false;
        }
    }
    return true;
}
function cloneJointRotationMetadata(metadata = undefined) {
    var _ref, _ref1, _ref2, _ref3, _ref4;
    var _metadata_signs, _metadata_signs1, _metadata_signs2;
    return {
        sequence: (_ref = metadata === null || metadata === undefined ? undefined : metadata.sequence) !== null && _ref !== undefined ? _ref : DEFAULT_JOINT_ROTATION_METADATA.sequence,
        signs: [
            (_ref1 = metadata === null || metadata === undefined ? undefined : (_metadata_signs = metadata.signs) === null || _metadata_signs === undefined ? undefined : _metadata_signs[0]) !== null && _ref1 !== undefined ? _ref1 : DEFAULT_JOINT_ROTATION_METADATA.signs[0],
            (_ref2 = metadata === null || metadata === undefined ? undefined : (_metadata_signs1 = metadata.signs) === null || _metadata_signs1 === undefined ? undefined : _metadata_signs1[1]) !== null && _ref2 !== undefined ? _ref2 : DEFAULT_JOINT_ROTATION_METADATA.signs[1],
            (_ref3 = metadata === null || metadata === undefined ? undefined : (_metadata_signs2 = metadata.signs) === null || _metadata_signs2 === undefined ? undefined : _metadata_signs2[2]) !== null && _ref3 !== undefined ? _ref3 : DEFAULT_JOINT_ROTATION_METADATA.signs[2]
        ],
        unit: (_ref4 = metadata === null || metadata === undefined ? undefined : metadata.unit) !== null && _ref4 !== undefined ? _ref4 : DEFAULT_JOINT_ROTATION_METADATA.unit
    };
}
function isFiniteJointQuaternion(channels) {
    return Number.isFinite(Number(channels === null || channels === undefined ? undefined : channels.qx)) && Number.isFinite(Number(channels === null || channels === undefined ? undefined : channels.qy)) && Number.isFinite(Number(channels === null || channels === undefined ? undefined : channels.qz)) && Number.isFinite(Number(channels === null || channels === undefined ? undefined : channels.qw));
}
function buildMetaHumanQuaternionFromEuler(x, y, z, metadata) {
    const signX = metadata.signs[0] < 0 ? -1 : 1;
    const signY = metadata.signs[1] < 0 ? -1 : 1;
    const signZ = metadata.signs[2] < 0 ? -1 : 1;
    // Use Zephyr's intrinsic Euler conversion so runtime application matches
    // the engine's tested rotation-order semantics.
    return Quaternion.fromEulerAngle(toRadians(x, metadata.unit) * signX, toRadians(y, metadata.unit) * signY, toRadians(z, metadata.unit) * signZ, metadata.sequence).inplaceNormalize();
}
function degreesToRadians(value) {
    return (Number.isFinite(value) ? value : 0) * (Math.PI / 180);
}
function toRadians(value, unit) {
    const numeric = Number.isFinite(value) ? value : 0;
    return unit === "radians" ? numeric : degreesToRadians(numeric);
}
function readNeutralJointChannels(values, jointNames, sourceName) {
    var _values_baseIndex, _values_, _values_1, _values_2, _values_3, _values_4, _values_5, _values_6, _values_7;
    const jointIndex = jointNames.indexOf(sourceName);
    if (jointIndex < 0) {
        return null;
    }
    const baseIndex = jointIndex * 9;
    if (baseIndex + 8 >= values.length) {
        return null;
    }
    return {
        tx: Number((_values_baseIndex = values[baseIndex]) !== null && _values_baseIndex !== undefined ? _values_baseIndex : 0),
        ty: Number((_values_ = values[baseIndex + 1]) !== null && _values_ !== undefined ? _values_ : 0),
        tz: Number((_values_1 = values[baseIndex + 2]) !== null && _values_1 !== undefined ? _values_1 : 0),
        rx: Number((_values_2 = values[baseIndex + 3]) !== null && _values_2 !== undefined ? _values_2 : 0),
        ry: Number((_values_3 = values[baseIndex + 4]) !== null && _values_3 !== undefined ? _values_3 : 0),
        rz: Number((_values_4 = values[baseIndex + 5]) !== null && _values_4 !== undefined ? _values_4 : 0),
        sx: Number((_values_5 = values[baseIndex + 6]) !== null && _values_5 !== undefined ? _values_5 : 1),
        sy: Number((_values_6 = values[baseIndex + 7]) !== null && _values_6 !== undefined ? _values_6 : 1),
        sz: Number((_values_7 = values[baseIndex + 8]) !== null && _values_7 !== undefined ? _values_7 : 1)
    };
}
function estimateJointTranslationScale(bindings, bindPoses, neutralValues, jointNames) {
    const candidates = [];
    for (const binding of bindings){
        var _bindPoses_get, _ref;
        const neutralChannels = readNeutralJointChannels(neutralValues, jointNames, binding.sourceName);
        if (!neutralChannels) {
            continue;
        }
        const bindPose = (_bindPoses_get = bindPoses.get(binding.targetNode)) !== null && _bindPoses_get !== undefined ? _bindPoses_get : null;
        const position = (_ref = bindPose === null || bindPose === undefined ? undefined : bindPose.position) !== null && _ref !== undefined ? _ref : createTransformAccess(binding.targetNode).getLocalPosition();
        const componentScale = estimateTranslationScaleFromComponents(position, neutralChannels);
        if (componentScale != null) {
            candidates.push(componentScale);
        }
    }
    if (candidates.length === 0) {
        return 1;
    }
    candidates.sort((left, right)=>left - right);
    const middle = Math.floor(candidates.length / 2);
    return candidates.length % 2 === 0 ? (candidates[middle - 1] + candidates[middle]) * 0.5 : candidates[middle];
}
function estimateTranslationScaleFromComponents(position, neutralChannels) {
    var _neutralChannels_tx, _neutralChannels_ty, _neutralChannels_tz;
    const ratios = [];
    const pairs = [
        [
            Math.abs(position.x),
            Math.abs(Number((_neutralChannels_tx = neutralChannels.tx) !== null && _neutralChannels_tx !== undefined ? _neutralChannels_tx : 0))
        ],
        [
            Math.abs(position.y),
            Math.abs(Number((_neutralChannels_ty = neutralChannels.ty) !== null && _neutralChannels_ty !== undefined ? _neutralChannels_ty : 0))
        ],
        [
            Math.abs(position.z),
            Math.abs(Number((_neutralChannels_tz = neutralChannels.tz) !== null && _neutralChannels_tz !== undefined ? _neutralChannels_tz : 0))
        ]
    ];
    for (const [sceneValue, neutralValue] of pairs){
        if (sceneValue <= 1e-6 || neutralValue <= 1e-6) {
            continue;
        }
        const ratio = sceneValue / neutralValue;
        if (Number.isFinite(ratio) && ratio > 1e-6) {
            ratios.push(ratio);
        }
    }
    if (ratios.length === 0) {
        return null;
    }
    ratios.sort((left, right)=>left - right);
    const middle = Math.floor(ratios.length / 2);
    return ratios.length % 2 === 0 ? (ratios[middle - 1] + ratios[middle]) * 0.5 : ratios[middle];
}
function buildNeutralPosition(fallback, bindPose, neutralChannels) {
    var _neutralChannels_tx, _neutralChannels_ty, _neutralChannels_tz;
    if (bindPose) {
        return bindPose.position.clone();
    }
    if (!neutralChannels) {
        return fallback.clone();
    }
    return new Vector3(Number((_neutralChannels_tx = neutralChannels.tx) !== null && _neutralChannels_tx !== undefined ? _neutralChannels_tx : fallback.x), Number((_neutralChannels_ty = neutralChannels.ty) !== null && _neutralChannels_ty !== undefined ? _neutralChannels_ty : fallback.y), Number((_neutralChannels_tz = neutralChannels.tz) !== null && _neutralChannels_tz !== undefined ? _neutralChannels_tz : fallback.z));
}
function buildNeutralRotation(fallback, neutralChannels, jointRotationMetadata) {
    var _neutralChannels_rx, _neutralChannels_ry, _neutralChannels_rz;
    if (!neutralChannels) {
        return fallback.clone();
    }
    return buildMetaHumanQuaternionFromEuler(Number((_neutralChannels_rx = neutralChannels.rx) !== null && _neutralChannels_rx !== undefined ? _neutralChannels_rx : 0), Number((_neutralChannels_ry = neutralChannels.ry) !== null && _neutralChannels_ry !== undefined ? _neutralChannels_ry : 0), Number((_neutralChannels_rz = neutralChannels.rz) !== null && _neutralChannels_rz !== undefined ? _neutralChannels_rz : 0), jointRotationMetadata);
}
function buildSceneNeutralRotation(fallback, bindPose) {
    var _ref;
    return (_ref = bindPose === null || bindPose === undefined ? undefined : bindPose.rotation.clone()) !== null && _ref !== undefined ? _ref : fallback.clone();
}
function buildDnaNeutralRotation(fallback, neutralChannels, jointRotationMetadata) {
    return buildNeutralRotation(fallback, neutralChannels, jointRotationMetadata);
}
function buildNeutralEulerRotation(neutralChannels) {
    var _neutralChannels_rx, _neutralChannels_ry, _neutralChannels_rz;
    if (!neutralChannels) {
        return null;
    }
    return new Vector3(Number((_neutralChannels_rx = neutralChannels.rx) !== null && _neutralChannels_rx !== undefined ? _neutralChannels_rx : 0), Number((_neutralChannels_ry = neutralChannels.ry) !== null && _neutralChannels_ry !== undefined ? _neutralChannels_ry : 0), Number((_neutralChannels_rz = neutralChannels.rz) !== null && _neutralChannels_rz !== undefined ? _neutralChannels_rz : 0));
}
function buildAppliedJointRotation(state, channels, identityRotation, context, jointRotationMetadata) {
    var _ref, _ref1, _ref2;
    if (isFiniteJointQuaternion(channels)) {
        var _ref3, _ref4, _ref5, _ref6;
        const deltaRotation = new Quaternion(Number((_ref3 = channels === null || channels === undefined ? undefined : channels.qx) !== null && _ref3 !== undefined ? _ref3 : 0), Number((_ref4 = channels === null || channels === undefined ? undefined : channels.qy) !== null && _ref4 !== undefined ? _ref4 : 0), Number((_ref5 = channels === null || channels === undefined ? undefined : channels.qz) !== null && _ref5 !== undefined ? _ref5 : 0), Number((_ref6 = channels === null || channels === undefined ? undefined : channels.qw) !== null && _ref6 !== undefined ? _ref6 : 1)).inplaceNormalize();
        const sceneDeltaRotation = Quaternion.multiply(Quaternion.multiply(context.neutralToSceneRotation, deltaRotation), context.sceneToNeutralRotation).inplaceNormalize();
        return Quaternion.multiply(sceneDeltaRotation, context.identityNeutralRotation).inplaceNormalize();
    }
    if (state.neutralEulerRotation) {
        var _ref7, _ref8, _ref9, _ref10, _ref11, _ref12;
        const identityAdjustedRotation = buildMetaHumanQuaternionFromEuler(context.baseNeutralEulerRotation.x + Number((_ref7 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[0]) !== null && _ref7 !== undefined ? _ref7 : 0) + Number((_ref8 = channels === null || channels === undefined ? undefined : channels.rx) !== null && _ref8 !== undefined ? _ref8 : 0), context.baseNeutralEulerRotation.y + Number((_ref9 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[1]) !== null && _ref9 !== undefined ? _ref9 : 0) + Number((_ref10 = channels === null || channels === undefined ? undefined : channels.ry) !== null && _ref10 !== undefined ? _ref10 : 0), context.baseNeutralEulerRotation.z + Number((_ref11 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[2]) !== null && _ref11 !== undefined ? _ref11 : 0) + Number((_ref12 = channels === null || channels === undefined ? undefined : channels.rz) !== null && _ref12 !== undefined ? _ref12 : 0), jointRotationMetadata);
        return Quaternion.multiply(context.neutralToSceneRotation, identityAdjustedRotation).inplaceNormalize();
    }
    const deltaRotation = buildMetaHumanQuaternionFromEuler(Number((_ref = channels === null || channels === undefined ? undefined : channels.rx) !== null && _ref !== undefined ? _ref : 0), Number((_ref1 = channels === null || channels === undefined ? undefined : channels.ry) !== null && _ref1 !== undefined ? _ref1 : 0), Number((_ref2 = channels === null || channels === undefined ? undefined : channels.rz) !== null && _ref2 !== undefined ? _ref2 : 0), jointRotationMetadata);
    const sceneDeltaRotation = Quaternion.multiply(Quaternion.multiply(context.neutralToSceneRotation, deltaRotation), context.sceneToNeutralRotation).inplaceNormalize();
    return Quaternion.multiply(sceneDeltaRotation, context.identityNeutralRotation).inplaceNormalize();
}
function buildIdentityRotationContext(state, identityRotation, neutralValuesIncludeIdentityRotations, jointRotationMetadata) {
    if (state.neutralEulerRotation) {
        var _ref, _ref1, _ref2, _ref3, _ref4, _ref5;
        const includedScale = neutralValuesIncludeIdentityRotations ? 1 : 0;
        const baseNeutralEulerRotation = new Vector3(state.neutralEulerRotation.x - Number((_ref = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[0]) !== null && _ref !== undefined ? _ref : 0) * includedScale, state.neutralEulerRotation.y - Number((_ref1 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[1]) !== null && _ref1 !== undefined ? _ref1 : 0) * includedScale, state.neutralEulerRotation.z - Number((_ref2 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[2]) !== null && _ref2 !== undefined ? _ref2 : 0) * includedScale);
        const baseNeutralRotation = buildMetaHumanQuaternionFromEuler(baseNeutralEulerRotation.x, baseNeutralEulerRotation.y, baseNeutralEulerRotation.z, jointRotationMetadata);
        const neutralToSceneRotation = Quaternion.multiply(state.sceneNeutralRotation, Quaternion.inverse(baseNeutralRotation)).inplaceNormalize();
        const identityNeutralRotation = buildMetaHumanQuaternionFromEuler(baseNeutralEulerRotation.x + Number((_ref3 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[0]) !== null && _ref3 !== undefined ? _ref3 : 0), baseNeutralEulerRotation.y + Number((_ref4 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[1]) !== null && _ref4 !== undefined ? _ref4 : 0), baseNeutralEulerRotation.z + Number((_ref5 = identityRotation === null || identityRotation === undefined ? undefined : identityRotation[2]) !== null && _ref5 !== undefined ? _ref5 : 0), jointRotationMetadata);
        return {
            baseNeutralEulerRotation,
            neutralToSceneRotation,
            sceneToNeutralRotation: Quaternion.inverse(neutralToSceneRotation).inplaceNormalize(),
            identityNeutralRotation: Quaternion.multiply(neutralToSceneRotation, identityNeutralRotation).inplaceNormalize()
        };
    }
    if (!identityRotation) {
        return {
            baseNeutralEulerRotation: null,
            neutralToSceneRotation: state.neutralToSceneRotation,
            sceneToNeutralRotation: state.sceneToNeutralRotation,
            identityNeutralRotation: state.baseRotation.clone()
        };
    }
    const identityDeltaRotation = buildMetaHumanQuaternionFromEuler(identityRotation[0], identityRotation[1], identityRotation[2], jointRotationMetadata);
    const sceneDeltaRotation = Quaternion.multiply(Quaternion.multiply(state.neutralToSceneRotation, identityDeltaRotation), state.sceneToNeutralRotation).inplaceNormalize();
    return {
        baseNeutralEulerRotation: null,
        neutralToSceneRotation: state.neutralToSceneRotation,
        sceneToNeutralRotation: state.sceneToNeutralRotation,
        identityNeutralRotation: Quaternion.multiply(sceneDeltaRotation, state.baseRotation).inplaceNormalize()
    };
}
function buildNeutralScale(fallback, bindPose, neutralChannels) {
    var _neutralChannels_sx, _neutralChannels_sy, _neutralChannels_sz;
    if (bindPose) {
        return bindPose.scale.clone();
    }
    if (!neutralChannels) {
        return fallback.clone();
    }
    return new Vector3(Number((_neutralChannels_sx = neutralChannels.sx) !== null && _neutralChannels_sx !== undefined ? _neutralChannels_sx : fallback.x), Number((_neutralChannels_sy = neutralChannels.sy) !== null && _neutralChannels_sy !== undefined ? _neutralChannels_sy : fallback.y), Number((_neutralChannels_sz = neutralChannels.sz) !== null && _neutralChannels_sz !== undefined ? _neutralChannels_sz : fallback.z));
}
function formatNodeLabel(node) {
    var _node_name, _node_persistentId;
    if (!node) {
        return "No target selected";
    }
    const name = String((_node_name = node.name) !== null && _node_name !== undefined ? _node_name : "").trim() || "Unnamed";
    const id = String((_node_persistentId = node.persistentId) !== null && _node_persistentId !== undefined ? _node_persistentId : "").trim().slice(0, 8);
    return id ? `${name}#${id}` : name;
}

var metaHumanSculptProfileMh6Text = "{\n  \"format\": \"com.0yao.metahuman.sculpt-profile\",\n  \"version\": 1,\n  \"id\": \"mh6-constrained-v28\",\n  \"profileVersion\": 31,\n  \"minimumCompatibleProfileVersion\": 28,\n  \"rigDef\": \"MH.6\",\n  \"parameters\": [\n    {\n      \"id\": \"eye.spacing\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_(?:Eye|EyeCornerInner|EyeCornerOuter|EyelidLowerA|EyelidLowerB|EyelidUpperA|EyelidUpperB|EyelidUpperFurrow|EyesackLower|EyesackUpper|EyesackUpper4)$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_(?:Eye|EyeCornerInner|EyeCornerOuter|EyelidLowerA|EyelidLowerB|EyelidUpperA|EyelidUpperB|EyelidUpperFurrow|EyesackLower|EyesackUpper|EyesackUpper4)$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.tilt\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_(?:Eye|EyeCornerInner|EyeCornerOuter|EyelidLowerA|EyelidLowerB|EyelidUpperA|EyelidUpperB|EyelidUpperFurrow|EyesackLower|EyesackUpper|EyesackUpper4)$\",\n          \"offsetPerUnit\": [0, 0, -10]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_(?:Eye|EyeCornerInner|EyeCornerOuter|EyelidLowerA|EyelidLowerB|EyelidUpperA|EyelidUpperB|EyelidUpperFurrow|EyesackLower|EyesackUpper|EyesackUpper4)$\",\n          \"offsetPerUnit\": [0, 0, 10]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_eye_eyelidU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_eye_eyelidU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"eye.lowerLid\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_eye_eyelidD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_eye_eyelidD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"eye.upperLid.a1.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA1$\",\n          \"offsetPerUnit\": [0.25, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA1$\",\n          \"offsetPerUnit\": [-0.25, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a1.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidUpperA1$\",\n          \"offsetPerUnit\": [0, 0.25, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a1.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidUpperA1$\",\n          \"offsetPerUnit\": [0, 0, 0.25]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a2.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA2$\",\n          \"offsetPerUnit\": [0.25, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA2$\",\n          \"offsetPerUnit\": [-0.25, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a2.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidUpperA2$\",\n          \"offsetPerUnit\": [0, 0.25, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a2.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidUpperA2$\",\n          \"offsetPerUnit\": [0, 0, 0.25]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a3.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA3$\",\n          \"offsetPerUnit\": [0.25, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA3$\",\n          \"offsetPerUnit\": [-0.25, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a3.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidUpperA3$\",\n          \"offsetPerUnit\": [0, 0.25, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.upperLid.a3.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidUpperA3$\",\n          \"offsetPerUnit\": [0, 0, 0.25]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a1.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA1$\",\n          \"offsetPerUnit\": [0.25, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA1$\",\n          \"offsetPerUnit\": [-0.25, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a1.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerA1$\",\n          \"offsetPerUnit\": [0, 0.25, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a1.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerA1$\",\n          \"offsetPerUnit\": [0, 0, 0.25]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a2.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA2$\",\n          \"offsetPerUnit\": [0.25, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA2$\",\n          \"offsetPerUnit\": [-0.25, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a2.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerA2$\",\n          \"offsetPerUnit\": [0, 0.25, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a2.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerA2$\",\n          \"offsetPerUnit\": [0, 0, 0.25]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a3.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA3$\",\n          \"offsetPerUnit\": [0.25, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA3$\",\n          \"offsetPerUnit\": [-0.25, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a3.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerA3$\",\n          \"offsetPerUnit\": [0, 0.25, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.a3.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerA3$\",\n          \"offsetPerUnit\": [0, 0, 0.25]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.1.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper1$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper1$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.1.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyesackUpper1$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.1.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyesackUpper1$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.2.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper2$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper2$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.2.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyesackUpper2$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.2.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyesackUpper2$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.3.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper3$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper3$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.3.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyesackUpper3$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyesackUpper.3.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyesackUpper3$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b1.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB1$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB1$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b1.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerB1$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b1.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerB1$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b2.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB2$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB2$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b2.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerB2$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b2.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerB2$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b3.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB3$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB3$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b3.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerB3$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.lowerLid.b3.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyelidLowerB3$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyeCorner.outer.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerOuter$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerOuter$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyeCorner.outer.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyeCornerOuter$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyeCorner.outer.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyeCornerOuter$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyeCorner.inner.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerInner$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerInner$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyeCorner.inner.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyeCornerInner$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.eyeCorner.inner.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_EyeCornerInner$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"nose.nostril.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Nostril$\",\n          \"offsetPerUnit\": [0.5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Nostril$\",\n          \"offsetPerUnit\": [-0.5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"nose.nostril.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Nostril$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"nose.nostril.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Nostril$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"nose.tip.y\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"nose.tip.z\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"nose.lower.y\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"nose.lower.z\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"ear.primary.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear$\",\n          \"offsetPerUnit\": [-1, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"ear.primary.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Ear$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"ear.primary.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Ear$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"ear.secondary.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear2$\",\n          \"offsetPerUnit\": [5, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear2$\",\n          \"offsetPerUnit\": [-5, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"ear.secondary.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Ear2$\",\n          \"offsetPerUnit\": [0, 10, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"ear.secondary.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Ear2$\",\n          \"offsetPerUnit\": [0, 0, 10]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.y\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.z\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.y\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"offsetPerUnit\": [0, 0.5, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.z\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"offsetPerUnit\": [0, 0, 0.5]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.rotation.x\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.rotation.y\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.rotation.z\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.rotation.x\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.rotation.y\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.rotation.z\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.scale.x\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"scalePerUnit\": [1, 0, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.scale.y\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"scalePerUnit\": [0, 1, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.upper.scale.z\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethUpper$\",\n          \"scalePerUnit\": [0, 0, 1]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.scale.x\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"scalePerUnit\": [1, 0, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.scale.y\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"scalePerUnit\": [0, 1, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"teeth.lower.scale.z\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_TeethLower$\",\n          \"scalePerUnit\": [0, 0, 1]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.size.x\",\n      \"min\": -0.5,\n      \"max\": 0.5,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [\n        {\n          \"jointPattern\": \"^FACIAL_([LR])_(?:Eye|EyeCornerInner|EyeCornerOuter|EyelidLowerA|EyelidLowerB|EyelidUpperA|EyelidUpperB|EyelidUpperFurrow|EyesackLower|EyesackUpper|EyesackUpper4)$\",\n          \"pivotJointTemplate\": \"FACIAL_$1_Eye\",\n          \"scalePerUnit\": [1, 0, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.size.y\",\n      \"min\": -0.5,\n      \"max\": 0.5,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [\n        {\n          \"jointPattern\": \"^FACIAL_([LR])_(?:Eye|EyeCornerInner|EyeCornerOuter|EyelidLowerA|EyelidLowerB|EyelidUpperA|EyelidUpperB|EyelidUpperFurrow|EyesackLower|EyesackUpper|EyesackUpper4)$\",\n          \"pivotJointTemplate\": \"FACIAL_$1_Eye\",\n          \"scalePerUnit\": [0, 1, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.globe.position.x\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Eye$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Eye$\",\n          \"offsetPerUnit\": [-1, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.globe.position.y\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Eye$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.globe.position.z\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Eye$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.globe.rotation.x\",\n      \"min\": -30,\n      \"max\": 30,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Eye$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.globe.rotation.y\",\n      \"min\": -30,\n      \"max\": 30,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Eye$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Eye$\",\n          \"offsetPerUnit\": [0, -1, 0]\n        }\n      ],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"eye.globe.scale\",\n      \"min\": -0.2,\n      \"max\": 0.2,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Eye$\",\n          \"scalePerUnit\": [1, 1, 1]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"mouth.corner.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_corner.tx\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_corner.tx\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.corner.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_corner.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_corner.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.corner.sharpness.upper\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_cornerSharpnessU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_cornerSharpnessU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.corner.sharpness.lower\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_cornerSharpnessD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_cornerSharpnessD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.thickness.inward.upper\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_thicknessInwardU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_thicknessInwardU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.thickness.upper\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_thicknessU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_thicknessU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.thickness.inward.lower\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_thicknessInwardD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_thicknessInwardD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.thickness.lower\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_thicknessD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_thicknessD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.lip.upper.projection\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_pushPullU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_pushPullU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.lip.lower.projection\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_pushPullD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_pushPullD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.lip.upper.roll\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_lipsRollU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_lipsRollU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.lip.lower.roll\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_lipsRollD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_lipsRollD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.size.x\",\n      \"min\": -0.3,\n      \"max\": 0.3,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_(?:MouthUpper|LowerLipRotation)$\",\n          \"scalePerUnit\": [1, 0, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"mouth.position.y\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_C_mouth.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"forehead.inner.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadIn$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadIn$\",\n          \"offsetPerUnit\": [-1, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.inner.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_ForeheadIn$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.inner.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_ForeheadIn$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.middle.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadMid$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadMid$\",\n          \"offsetPerUnit\": [-1, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.middle.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_ForeheadMid$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.middle.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_ForeheadMid$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.outer.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadOut$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadOut$\",\n          \"offsetPerUnit\": [-1, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.outer.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_ForeheadOut$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"forehead.outer.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_ForeheadOut$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"chin.width\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [\n        {\n          \"jointPattern\": \"^FACIAL_(?:[LR]_ChinSide|[LRC]_Chin[123]?|[LR]_12IPV_ChinS[1-4]|[LRC]_12IPV_Chin(?:[1-9]|1[0-4]))$\",\n          \"pivotJointTemplate\": \"FACIAL_C_Chin\",\n          \"scalePerUnit\": [0.3493, 0, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"chin.length\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_(?:[LR]_ChinSide|[LRC]_Chin[123]?|[LR]_12IPV_ChinS[1-4]|[LRC]_12IPV_Chin(?:[1-9]|1[0-4]))$\",\n          \"offsetPerUnit\": [0, -0.7628, 0.6467]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"chin.projection\",\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_(?:[LR]_ChinSide|[LRC]_Chin[123]?|[LR]_12IPV_ChinS[1-4]|[LRC]_12IPV_Chin(?:[1-9]|1[0-4]))$\",\n          \"offsetPerUnit\": [0, 0.6467, 0.7628]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"chin.side.height\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_(?:ChinSide|12IPV_ChinS[1-4])$\",\n          \"offsetPerUnit\": [0, 0.77, -0.638]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"chin.side.projection\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_(?:ChinSide|12IPV_ChinS[1-4])$\",\n          \"offsetPerUnit\": [0, 0.638, 0.77]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"jaw.width\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Jawline$\",\n          \"pivotJointTemplate\": \"FACIAL_C_Jawline\",\n          \"scalePerUnit\": [0.2353, 0, 0]\n        }\n      ],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"jaw.height\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Jawline$\",\n          \"offsetPerUnit\": [0, 0.7628, -0.6467]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"jaw.projection\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_Jawline$\",\n          \"offsetPerUnit\": [0, 0.6467, 0.7628]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"cheek.width\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_(?:CheekInner|CheekLower)$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_(?:CheekInner|CheekLower)$\",\n          \"offsetPerUnit\": [-1, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"cheek.height\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_(?:CheekInner|CheekLower)$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"cheek.fullness\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_CheekInner$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_CheekLower$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"cheekbone.width\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_(?:CheekOuter4?|12IPV_CheekOuter[1-4])$\",\n          \"offsetPerUnit\": [1, 0, 0]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_(?:CheekOuter4?|12IPV_CheekOuter[1-4])$\",\n          \"offsetPerUnit\": [-1, 0, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"cheekbone.height\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_(?:CheekOuter4?|12IPV_CheekOuter[1-4])$\",\n          \"offsetPerUnit\": [0, 1, 0]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"cheekbone.projection\",\n      \"supportsAsymmetry\": true,\n      \"min\": -1,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_[LR]_(?:CheekOuter4?|12IPV_CheekOuter[1-4])$\",\n          \"offsetPerUnit\": [0, 0, 1]\n        }\n      ],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": []\n    },\n    {\n      \"id\": \"mouth.sticky.lips\",\n      \"min\": 0,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_lipSticky.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_lipSticky.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.sticky.outer.upper\",\n      \"min\": 0,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_stickyOuterU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_stickyOuterU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.sticky.outer.lower\",\n      \"min\": 0,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_stickyOuterD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_stickyOuterD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.sticky.inner.upper\",\n      \"min\": 0,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_stickyInnerU.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_stickyInnerU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.sticky.inner.lower\",\n      \"min\": 0,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_L_mouth_stickyInnerD.ty\",\n          \"valuePerUnit\": 1\n        },\n        {\n          \"control\": \"CTRL_R_mouth_stickyInnerD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.sticky.center.upper\",\n      \"min\": 0,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_C_mouth_stickyU.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"mouth.sticky.center.lower\",\n      \"min\": 0,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [\n        {\n          \"control\": \"CTRL_C_mouth_stickyD.ty\",\n          \"valuePerUnit\": 1\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.chin.rotation.x\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_Chin$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.chin.rotation.y\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_Chin$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.chin.rotation.z\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_Chin$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.chin.scale.x\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_Chin$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.chin.scale.y\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_Chin$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.chin.scale.z\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_Chin$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.chin-side.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ChinSide$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ChinSide$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.chin-side.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ChinSide$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ChinSide$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.chin-side.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ChinSide$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ChinSide$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.chin-side.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ChinSide$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ChinSide$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.chin-side.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ChinSide$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ChinSide$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.chin-side.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ChinSide$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ChinSide$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.jawline.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Jawline$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Jawline$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.jawline.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Jawline$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Jawline$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.jawline.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Jawline$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Jawline$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.jawline.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Jawline$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Jawline$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.jawline.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Jawline$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Jawline$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.jawline.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Jawline$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Jawline$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.cheek-lower.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekLower$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekLower$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.cheek-lower.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekLower$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekLower$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.cheek-lower.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekLower$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekLower$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.cheek-lower.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekLower$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekLower$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.cheek-lower.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekLower$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekLower$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.cheek-lower.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekLower$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekLower$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.cheek-outer.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.cheek-outer.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.cheek-outer.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.cheek-outer.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.cheek-outer.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.cheek-outer.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_CheekOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_CheekOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-in.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadIn$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadIn$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-in.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadIn$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadIn$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-in.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadIn$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadIn$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-in.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadIn$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadIn$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-in.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadIn$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadIn$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-in.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadIn$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadIn$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-mid.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadMid$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadMid$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-mid.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadMid$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadMid$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-mid.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadMid$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadMid$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-mid.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadMid$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadMid$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-mid.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadMid$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadMid$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-mid.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadMid$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadMid$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-out.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadOut$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadOut$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-out.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadOut$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadOut$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-out.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadOut$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadOut$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.forehead-out.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadOut$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadOut$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-out.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadOut$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadOut$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.forehead-out.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_ForeheadOut$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_ForeheadOut$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nostril.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Nostril$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Nostril$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nostril.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Nostril$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Nostril$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nostril.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Nostril$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Nostril$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nostril.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Nostril$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Nostril$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nostril.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Nostril$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Nostril$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nostril.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Nostril$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Nostril$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nose-tip.rotation.x\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nose-tip.rotation.y\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nose-tip.rotation.z\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nose-tip.scale.x\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nose-tip.scale.y\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nose-tip.scale.z\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseTip$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nose-lower.rotation.x\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nose-lower.rotation.y\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nose-lower.rotation.z\",\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.nose-lower.scale.x\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nose-lower.scale.y\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.nose-lower.scale.z\",\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_C_NoseLower$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.ear.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.ear.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.ear.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.ear.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.ear.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.ear.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.ear-2.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.ear-2.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear2$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear2$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.ear-2.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.ear-2.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.ear-2.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.ear-2.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_Ear2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_Ear2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a1.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a1.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA1$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA1$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a1.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a1.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a1.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a1.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a2.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a2.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA2$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA2$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a2.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a2.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a2.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a2.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a3.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a3.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA3$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA3$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a3.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a3.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a3.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-upper-a3.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidUpperA3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidUpperA3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a1.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a1.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA1$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA1$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a1.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a1.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a1.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a1.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a2.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a2.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA2$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA2$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a2.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a2.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a2.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a2.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a3.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a3.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA3$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA3$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a3.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a3.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a3.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-a3.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerA3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerA3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-1.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-1.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper1$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper1$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-1.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-1.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-1.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-1.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-2.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-2.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper2$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper2$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-2.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-2.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-2.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-2.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-3.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-3.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper3$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper3$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-3.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyesack-upper-3.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-3.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyesack-upper-3.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyesackUpper3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyesackUpper3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b1.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB1$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b1.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB1$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB1$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b1.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB1$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b1.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB1$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b1.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB1$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b1.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB1$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b2.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB2$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b2.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB2$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB2$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b2.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB2$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b2.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB2$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b2.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB2$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b2.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB2$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b3.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB3$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b3.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB3$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB3$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b3.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB3$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b3.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB3$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b3.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB3$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eyelid-lower-b3.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyelidLowerB3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyelidLowerB3$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eye-corner-outer.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eye-corner-outer.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eye-corner-outer.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eye-corner-outer.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eye-corner-outer.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eye-corner-outer.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eye-corner-inner.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerInner$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerInner$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eye-corner-inner.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerInner$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerInner$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eye-corner-inner.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerInner$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerInner$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.eye-corner-inner.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerInner$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerInner$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eye-corner-inner.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerInner$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerInner$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.eye-corner-inner.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_EyeCornerInner$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_EyeCornerInner$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-corner.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipCorner$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipCorner$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-corner.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipCorner$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipCorner$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-corner.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipCorner$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipCorner$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-corner.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipCorner$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipCorner$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-corner.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipCorner$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipCorner$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-corner.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipCorner$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipCorner$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-upper-outer.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-upper-outer.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-upper-outer.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-upper-outer.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-upper-outer.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-upper-outer.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-lower-outer.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerOuter$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-lower-outer.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-lower-outer.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerOuter$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-lower-outer.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerOuter$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-lower-outer.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-lower-outer.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerOuter$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.12ipv-lip-upper21.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipUpper21$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipUpper21$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.12ipv-lip-upper21.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipUpper21$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipUpper21$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.12ipv-lip-upper21.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipUpper21$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipUpper21$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.12ipv-lip-upper21.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipUpper21$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipUpper21$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.12ipv-lip-upper21.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipUpper21$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipUpper21$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.12ipv-lip-upper21.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipUpper21$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipUpper21$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-upper-skin.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperSkin$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperSkin$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-upper-skin.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-upper-skin.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-upper-skin.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperSkin$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperSkin$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-upper-skin.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperSkin$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperSkin$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-upper-skin.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipUpperSkin$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipUpperSkin$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.12ipv-lip-lower23.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipLower23$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipLower23$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.12ipv-lip-lower23.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipLower23$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipLower23$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.12ipv-lip-lower23.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipLower23$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipLower23$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.12ipv-lip-lower23.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipLower23$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipLower23$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.12ipv-lip-lower23.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipLower23$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipLower23$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.12ipv-lip-lower23.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_12IPV_LipLower23$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_12IPV_LipLower23$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-lower-skin.rotation.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerSkin$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerSkin$\",\n          \"offsetPerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-lower-skin.rotation.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            -1,\n            0\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-lower-skin.rotation.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -45,\n      \"max\": 45,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerSkin$\",\n          \"offsetPerUnit\": [\n            0,\n            0,\n            -1\n          ]\n        }\n      ],\n      \"neutralScaleMultipliers\": []\n    },\n    {\n      \"id\": \"handle.lip-lower-skin.scale.x\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerSkin$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerSkin$\",\n          \"scalePerUnit\": [\n            1,\n            0,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-lower-skin.scale.y\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerSkin$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerSkin$\",\n          \"scalePerUnit\": [\n            0,\n            1,\n            0\n          ]\n        }\n      ]\n    },\n    {\n      \"id\": \"handle.lip-lower-skin.scale.z\",\n      \"supportsAsymmetry\": true,\n      \"min\": -0.75,\n      \"max\": 1,\n      \"neutralPositionOffsets\": [],\n      \"neutralPositionScales\": [],\n      \"jointBehaviorScales\": [],\n      \"neutralGuiControlOffsets\": [],\n      \"neutralRotationOffsets\": [],\n      \"neutralScaleMultipliers\": [\n        {\n          \"jointPattern\": \"^FACIAL_L_LipLowerSkin$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        },\n        {\n          \"jointPattern\": \"^FACIAL_R_LipLowerSkin$\",\n          \"scalePerUnit\": [\n            0,\n            0,\n            1\n          ]\n        }\n      ]\n    }\n  ],\n  \"transformTargets\": [\n    {\n      \"id\": \"chin\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_C_Chin\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.chin.rotation.x\",\n        \"y\": \"handle.chin.rotation.y\",\n        \"z\": \"handle.chin.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.chin.scale.x\",\n        \"y\": \"handle.chin.scale.y\",\n        \"z\": \"handle.chin.scale.z\"\n      }\n    },\n    {\n      \"id\": \"chin-side\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_ChinSide\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_ChinSide\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.chin-side.rotation.x\",\n        \"y\": \"handle.chin-side.rotation.y\",\n        \"z\": \"handle.chin-side.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.chin-side.scale.x\",\n        \"y\": \"handle.chin-side.scale.y\",\n        \"z\": \"handle.chin-side.scale.z\"\n      }\n    },\n    {\n      \"id\": \"jawline\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_Jawline\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_Jawline\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.jawline.rotation.x\",\n        \"y\": \"handle.jawline.rotation.y\",\n        \"z\": \"handle.jawline.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.jawline.scale.x\",\n        \"y\": \"handle.jawline.scale.y\",\n        \"z\": \"handle.jawline.scale.z\"\n      }\n    },\n    {\n      \"id\": \"cheek-lower\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_CheekLower\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_CheekLower\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.cheek-lower.rotation.x\",\n        \"y\": \"handle.cheek-lower.rotation.y\",\n        \"z\": \"handle.cheek-lower.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.cheek-lower.scale.x\",\n        \"y\": \"handle.cheek-lower.scale.y\",\n        \"z\": \"handle.cheek-lower.scale.z\"\n      }\n    },\n    {\n      \"id\": \"cheek-outer\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_CheekOuter\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_CheekOuter\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.cheek-outer.rotation.x\",\n        \"y\": \"handle.cheek-outer.rotation.y\",\n        \"z\": \"handle.cheek-outer.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.cheek-outer.scale.x\",\n        \"y\": \"handle.cheek-outer.scale.y\",\n        \"z\": \"handle.cheek-outer.scale.z\"\n      }\n    },\n    {\n      \"id\": \"forehead-in\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_ForeheadIn\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_ForeheadIn\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.forehead-in.rotation.x\",\n        \"y\": \"handle.forehead-in.rotation.y\",\n        \"z\": \"handle.forehead-in.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.forehead-in.scale.x\",\n        \"y\": \"handle.forehead-in.scale.y\",\n        \"z\": \"handle.forehead-in.scale.z\"\n      }\n    },\n    {\n      \"id\": \"forehead-mid\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_ForeheadMid\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_ForeheadMid\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.forehead-mid.rotation.x\",\n        \"y\": \"handle.forehead-mid.rotation.y\",\n        \"z\": \"handle.forehead-mid.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.forehead-mid.scale.x\",\n        \"y\": \"handle.forehead-mid.scale.y\",\n        \"z\": \"handle.forehead-mid.scale.z\"\n      }\n    },\n    {\n      \"id\": \"forehead-out\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_ForeheadOut\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_ForeheadOut\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.forehead-out.rotation.x\",\n        \"y\": \"handle.forehead-out.rotation.y\",\n        \"z\": \"handle.forehead-out.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.forehead-out.scale.x\",\n        \"y\": \"handle.forehead-out.scale.y\",\n        \"z\": \"handle.forehead-out.scale.z\"\n      }\n    },\n    {\n      \"id\": \"nostril\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_Nostril\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_Nostril\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.nostril.rotation.x\",\n        \"y\": \"handle.nostril.rotation.y\",\n        \"z\": \"handle.nostril.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.nostril.scale.x\",\n        \"y\": \"handle.nostril.scale.y\",\n        \"z\": \"handle.nostril.scale.z\"\n      }\n    },\n    {\n      \"id\": \"nose-tip\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_C_NoseTip\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.nose-tip.rotation.x\",\n        \"y\": \"handle.nose-tip.rotation.y\",\n        \"z\": \"handle.nose-tip.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.nose-tip.scale.x\",\n        \"y\": \"handle.nose-tip.scale.y\",\n        \"z\": \"handle.nose-tip.scale.z\"\n      }\n    },\n    {\n      \"id\": \"nose-lower\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_C_NoseLower\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.nose-lower.rotation.x\",\n        \"y\": \"handle.nose-lower.rotation.y\",\n        \"z\": \"handle.nose-lower.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.nose-lower.scale.x\",\n        \"y\": \"handle.nose-lower.scale.y\",\n        \"z\": \"handle.nose-lower.scale.z\"\n      }\n    },\n    {\n      \"id\": \"ear\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_Ear\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_Ear\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.ear.rotation.x\",\n        \"y\": \"handle.ear.rotation.y\",\n        \"z\": \"handle.ear.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.ear.scale.x\",\n        \"y\": \"handle.ear.scale.y\",\n        \"z\": \"handle.ear.scale.z\"\n      }\n    },\n    {\n      \"id\": \"ear-2\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_Ear2\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_Ear2\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.ear-2.rotation.x\",\n        \"y\": \"handle.ear-2.rotation.y\",\n        \"z\": \"handle.ear-2.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.ear-2.scale.x\",\n        \"y\": \"handle.ear-2.scale.y\",\n        \"z\": \"handle.ear-2.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-upper-a1\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidUpperA1\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidUpperA1\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-upper-a1.rotation.x\",\n        \"y\": \"handle.eyelid-upper-a1.rotation.y\",\n        \"z\": \"handle.eyelid-upper-a1.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-upper-a1.scale.x\",\n        \"y\": \"handle.eyelid-upper-a1.scale.y\",\n        \"z\": \"handle.eyelid-upper-a1.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-upper-a2\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidUpperA2\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidUpperA2\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-upper-a2.rotation.x\",\n        \"y\": \"handle.eyelid-upper-a2.rotation.y\",\n        \"z\": \"handle.eyelid-upper-a2.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-upper-a2.scale.x\",\n        \"y\": \"handle.eyelid-upper-a2.scale.y\",\n        \"z\": \"handle.eyelid-upper-a2.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-upper-a3\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidUpperA3\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidUpperA3\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-upper-a3.rotation.x\",\n        \"y\": \"handle.eyelid-upper-a3.rotation.y\",\n        \"z\": \"handle.eyelid-upper-a3.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-upper-a3.scale.x\",\n        \"y\": \"handle.eyelid-upper-a3.scale.y\",\n        \"z\": \"handle.eyelid-upper-a3.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-lower-a1\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidLowerA1\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidLowerA1\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-lower-a1.rotation.x\",\n        \"y\": \"handle.eyelid-lower-a1.rotation.y\",\n        \"z\": \"handle.eyelid-lower-a1.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-lower-a1.scale.x\",\n        \"y\": \"handle.eyelid-lower-a1.scale.y\",\n        \"z\": \"handle.eyelid-lower-a1.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-lower-a2\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidLowerA2\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidLowerA2\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-lower-a2.rotation.x\",\n        \"y\": \"handle.eyelid-lower-a2.rotation.y\",\n        \"z\": \"handle.eyelid-lower-a2.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-lower-a2.scale.x\",\n        \"y\": \"handle.eyelid-lower-a2.scale.y\",\n        \"z\": \"handle.eyelid-lower-a2.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-lower-a3\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidLowerA3\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidLowerA3\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-lower-a3.rotation.x\",\n        \"y\": \"handle.eyelid-lower-a3.rotation.y\",\n        \"z\": \"handle.eyelid-lower-a3.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-lower-a3.scale.x\",\n        \"y\": \"handle.eyelid-lower-a3.scale.y\",\n        \"z\": \"handle.eyelid-lower-a3.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyesack-upper-1\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyesackUpper1\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyesackUpper1\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyesack-upper-1.rotation.x\",\n        \"y\": \"handle.eyesack-upper-1.rotation.y\",\n        \"z\": \"handle.eyesack-upper-1.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyesack-upper-1.scale.x\",\n        \"y\": \"handle.eyesack-upper-1.scale.y\",\n        \"z\": \"handle.eyesack-upper-1.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyesack-upper-2\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyesackUpper2\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyesackUpper2\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyesack-upper-2.rotation.x\",\n        \"y\": \"handle.eyesack-upper-2.rotation.y\",\n        \"z\": \"handle.eyesack-upper-2.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyesack-upper-2.scale.x\",\n        \"y\": \"handle.eyesack-upper-2.scale.y\",\n        \"z\": \"handle.eyesack-upper-2.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyesack-upper-3\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyesackUpper3\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyesackUpper3\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyesack-upper-3.rotation.x\",\n        \"y\": \"handle.eyesack-upper-3.rotation.y\",\n        \"z\": \"handle.eyesack-upper-3.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyesack-upper-3.scale.x\",\n        \"y\": \"handle.eyesack-upper-3.scale.y\",\n        \"z\": \"handle.eyesack-upper-3.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-lower-b1\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidLowerB1\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidLowerB1\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-lower-b1.rotation.x\",\n        \"y\": \"handle.eyelid-lower-b1.rotation.y\",\n        \"z\": \"handle.eyelid-lower-b1.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-lower-b1.scale.x\",\n        \"y\": \"handle.eyelid-lower-b1.scale.y\",\n        \"z\": \"handle.eyelid-lower-b1.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-lower-b2\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidLowerB2\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidLowerB2\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-lower-b2.rotation.x\",\n        \"y\": \"handle.eyelid-lower-b2.rotation.y\",\n        \"z\": \"handle.eyelid-lower-b2.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-lower-b2.scale.x\",\n        \"y\": \"handle.eyelid-lower-b2.scale.y\",\n        \"z\": \"handle.eyelid-lower-b2.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eyelid-lower-b3\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyelidLowerB3\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyelidLowerB3\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eyelid-lower-b3.rotation.x\",\n        \"y\": \"handle.eyelid-lower-b3.rotation.y\",\n        \"z\": \"handle.eyelid-lower-b3.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eyelid-lower-b3.scale.x\",\n        \"y\": \"handle.eyelid-lower-b3.scale.y\",\n        \"z\": \"handle.eyelid-lower-b3.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eye-corner-outer\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyeCornerOuter\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyeCornerOuter\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eye-corner-outer.rotation.x\",\n        \"y\": \"handle.eye-corner-outer.rotation.y\",\n        \"z\": \"handle.eye-corner-outer.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eye-corner-outer.scale.x\",\n        \"y\": \"handle.eye-corner-outer.scale.y\",\n        \"z\": \"handle.eye-corner-outer.scale.z\"\n      }\n    },\n    {\n      \"id\": \"eye-corner-inner\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_EyeCornerInner\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_EyeCornerInner\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.eye-corner-inner.rotation.x\",\n        \"y\": \"handle.eye-corner-inner.rotation.y\",\n        \"z\": \"handle.eye-corner-inner.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.eye-corner-inner.scale.x\",\n        \"y\": \"handle.eye-corner-inner.scale.y\",\n        \"z\": \"handle.eye-corner-inner.scale.z\"\n      }\n    },\n    {\n      \"id\": \"lip-corner\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_LipCorner\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_LipCorner\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.lip-corner.rotation.x\",\n        \"y\": \"handle.lip-corner.rotation.y\",\n        \"z\": \"handle.lip-corner.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.lip-corner.scale.x\",\n        \"y\": \"handle.lip-corner.scale.y\",\n        \"z\": \"handle.lip-corner.scale.z\"\n      }\n    },\n    {\n      \"id\": \"lip-upper-outer\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_LipUpperOuter\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_LipUpperOuter\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.lip-upper-outer.rotation.x\",\n        \"y\": \"handle.lip-upper-outer.rotation.y\",\n        \"z\": \"handle.lip-upper-outer.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.lip-upper-outer.scale.x\",\n        \"y\": \"handle.lip-upper-outer.scale.y\",\n        \"z\": \"handle.lip-upper-outer.scale.z\"\n      }\n    },\n    {\n      \"id\": \"lip-lower-outer\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_LipLowerOuter\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_LipLowerOuter\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.lip-lower-outer.rotation.x\",\n        \"y\": \"handle.lip-lower-outer.rotation.y\",\n        \"z\": \"handle.lip-lower-outer.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.lip-lower-outer.scale.x\",\n        \"y\": \"handle.lip-lower-outer.scale.y\",\n        \"z\": \"handle.lip-lower-outer.scale.z\"\n      }\n    },\n    {\n      \"id\": \"12ipv-lip-upper21\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_12IPV_LipUpper21\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_12IPV_LipUpper21\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.12ipv-lip-upper21.rotation.x\",\n        \"y\": \"handle.12ipv-lip-upper21.rotation.y\",\n        \"z\": \"handle.12ipv-lip-upper21.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.12ipv-lip-upper21.scale.x\",\n        \"y\": \"handle.12ipv-lip-upper21.scale.y\",\n        \"z\": \"handle.12ipv-lip-upper21.scale.z\"\n      }\n    },\n    {\n      \"id\": \"lip-upper-skin\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_LipUpperSkin\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_LipUpperSkin\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.lip-upper-skin.rotation.x\",\n        \"y\": \"handle.lip-upper-skin.rotation.y\",\n        \"z\": \"handle.lip-upper-skin.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.lip-upper-skin.scale.x\",\n        \"y\": \"handle.lip-upper-skin.scale.y\",\n        \"z\": \"handle.lip-upper-skin.scale.z\"\n      }\n    },\n    {\n      \"id\": \"12ipv-lip-lower23\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_12IPV_LipLower23\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_12IPV_LipLower23\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.12ipv-lip-lower23.rotation.x\",\n        \"y\": \"handle.12ipv-lip-lower23.rotation.y\",\n        \"z\": \"handle.12ipv-lip-lower23.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.12ipv-lip-lower23.scale.x\",\n        \"y\": \"handle.12ipv-lip-lower23.scale.y\",\n        \"z\": \"handle.12ipv-lip-lower23.scale.z\"\n      }\n    },\n    {\n      \"id\": \"lip-lower-skin\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_L_LipLowerSkin\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        },\n        {\n          \"name\": \"FACIAL_R_LipLowerSkin\",\n          \"rotationSigns\": [\n            1,\n            -1,\n            -1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"handle.lip-lower-skin.rotation.x\",\n        \"y\": \"handle.lip-lower-skin.rotation.y\",\n        \"z\": \"handle.lip-lower-skin.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"handle.lip-lower-skin.scale.x\",\n        \"y\": \"handle.lip-lower-skin.scale.y\",\n        \"z\": \"handle.lip-lower-skin.scale.z\"\n      }\n    },\n    {\n      \"id\": \"teeth-upper\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_C_TeethUpper\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"teeth.upper.rotation.x\",\n        \"y\": \"teeth.upper.rotation.y\",\n        \"z\": \"teeth.upper.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"teeth.upper.scale.x\",\n        \"y\": \"teeth.upper.scale.y\",\n        \"z\": \"teeth.upper.scale.z\"\n      }\n    },\n    {\n      \"id\": \"teeth-lower\",\n      \"joints\": [\n        {\n          \"name\": \"FACIAL_C_TeethLower\",\n          \"rotationSigns\": [\n            1,\n            1,\n            1\n          ]\n        }\n      ],\n      \"rotation\": {\n        \"x\": \"teeth.lower.rotation.x\",\n        \"y\": \"teeth.lower.rotation.y\",\n        \"z\": \"teeth.lower.rotation.z\"\n      },\n      \"scale\": {\n        \"x\": \"teeth.lower.scale.x\",\n        \"y\": \"teeth.lower.scale.y\",\n        \"z\": \"teeth.lower.scale.z\"\n      }\n    }\n  ]\n}\n";

const profiles = [
    parseMetaHumanSculptProfile(metaHumanSculptProfileMh6Text)
];
const profileByRigDef = new Map();
for (const profile of profiles){
    if (profileByRigDef.has(profile.rigDef)) {
        throw new Error(`Duplicate built-in MetaHuman sculpt profile for ${profile.rigDef}.`);
    }
    profileByRigDef.set(profile.rigDef, profile);
}
function getMetaHumanSculptProfileForRig(rigDef) {
    const normalizedRigDef = String(rigDef !== null && rigDef !== undefined ? rigDef : "").trim();
    const profile = profileByRigDef.get(normalizedRigDef);
    if (!profile) {
        throw new Error(`No built-in MetaHuman sculpt profile for ${normalizedRigDef || "<empty>"}.`);
    }
    return profile;
}

export { FaceboardAnimationPreviewSource, METAHUMAN_HEAD_AUTHORING_METADATA_KEY, METAHUMAN_HEAD_AUTHORING_METADATA_VERSION, MetaHumanSceneBinding, UE_TEMPLATE_AUTHORING_METADATA_KEY, UE_TEMPLATE_AUTHORING_METADATA_VERSION, applyMetaHumanIdentityToFrame, applyMetaHumanIdentityToGuiControls, arkitBlendShapeSamplesToWeights, clearMetaHumanHeadAuthoringConfig, clearUECharacterTemplateAuthoringConfig, collectGuiControlValues, compileMetaHumanIdentity, createDefaultMetaHumanSculptState, deriveMetaHumanIdentity, findFaceboardControlAxis, getFaceboardMirrorLinks, getMetaHumanArkitMappingCount, getMetaHumanHeadAuthoringConfig, getMetaHumanSculptProfileForRig, getUECharacterTemplateAuthoringConfig, hasMetaHumanHeadAuthoringMetadata, hasUECharacterTemplateAuthoringMetadata, listTopBlendShapeChannels, listTopRbfPoseControls, mapArkitWeightsToMetaHumanGui, normalizeMetaHumanHeadAuthoringConfig, normalizeMetaHumanSculptState, normalizeUECharacterTemplateAuthoringConfig, parseFaceboard, parseFaceboardSummary, parseMetaHumanIdentityAsset, parseMetaHumanSculptProfile, parseMetaHumanSculptState, parseRigLogicAsset, resolveFaceboardControlAxisValue, setMetaHumanHeadAuthoringConfig, setUECharacterTemplateAuthoringConfig, solveMetaHumanFrame };
