/**
 * Layered materials, better trees, and wind.
 *
 * Layered materials: a base PBR material with a second layer (moss, lichen, dust) blended on top
 * in the shader, where surfaces face up and where noise says so: like moss growing on the tops of
 * boulders and lichen on bark. Each layer has its own colour and roughness.
 *
 * Wind: a vertex-shader sway shared by every tree and grass blade. Movement grows with height above
 * the ground (trunks stay planted), each instance has its own phase, and slow gusts roll across the
 * landscape as a travelling wave. The same sway is applied to the shadow pass so shadows move too.
 */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { displace } from './models';
import { leaves as leafTex, makeNoise } from './textures';

/** One clock for all the wind in a scene, advanced by Stage3D every frame. */
export const WIND = { time: { value: 0 }, strength: { value: 1 } };

const NOISE_GLSL = `
float lhash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float lnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(lhash(i + vec3(0,0,0)), lhash(i + vec3(1,0,0)), f.x), mix(lhash(i + vec3(0,1,0)), lhash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(lhash(i + vec3(0,0,1)), lhash(i + vec3(1,0,1)), f.x), mix(lhash(i + vec3(0,1,1)), lhash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// ── Wind ─────────────────────────────────────────────────────────────────────────

const WIND_GLSL = `
uniform float uWindTime; uniform float uWindStrength; uniform float uSway; uniform float uSwayHeight;
vec3 windOffset(vec3 local, vec3 world) {
  float h = clamp(local.y / uSwayHeight, 0.0, 1.5);
  float bend = h * h;                                            // the base stays planted
  float gust = 0.55 + 0.45 * sin(world.x * 0.045 - uWindTime * 0.9 + sin(world.z * 0.03) * 2.0); // waves rolling across the land
  float phase = world.x * 0.37 + world.z * 0.23;
  float sway = sin(uWindTime * 1.7 + phase) * 0.6 + sin(uWindTime * 3.1 + phase * 1.7) * 0.25;
  float flutter = sin(uWindTime * 9.0 + local.x * 6.0 + local.z * 5.0 + phase) * 0.08 * h;  // leaves shiver
  return vec3(sway * gust + flutter, 0.0, (sway * 0.35 + flutter) * gust) * bend * uSway * uWindStrength;
}`;

/** Adds wind sway to a material (and returns a matching depth material so shadows sway too). */
export function addWind<T extends THREE.Material>(material: T, sway: number, swayHeight: number): { material: T; depth: THREE.MeshDepthMaterial } {
  const patch = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uWindTime = WIND.time;
    shader.uniforms.uWindStrength = WIND.strength;
    shader.uniforms.uSway = { value: sway };
    shader.uniforms.uSwayHeight = { value: swayHeight };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WIND_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 wWorld = vec3(0.0);
        #ifdef USE_INSTANCING
          wWorld = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          wWorld = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        transformed += windOffset(position, wWorld);`);
  };
  material.onBeforeCompile = patch;
  material.customProgramCacheKey = () => `wind-${sway}-${swayHeight}`;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = patch;
  depth.customProgramCacheKey = () => `wind-depth-${sway}-${swayHeight}`;
  return { material, depth };
}

// ── Layered materials ────────────────────────────────────────────────────────────

export interface Layer {
  color: THREE.ColorRepresentation;
  roughness: number;
  /** How much of the surface the layer covers, 0..1. */
  coverage: number;
  /** 0: anywhere; 1: only on surfaces facing straight up (moss on top of rocks). */
  upBias: number;
  /** Size of the patches, in world units. */
  scale: number;
}

/**
 * A two-layer PBR material: `base` underneath, `layer` blended on top by a mask made of
 * "faces up" and world-space noise. Works with instancing; the mask follows world position.
 */
export function layered(base: THREE.MeshStandardMaterial, layer: Layer, key: string) {
  const m = base.clone();
  const prior = base.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    prior?.call(base, shader, renderer);
    shader.uniforms.uLayerColor = { value: new THREE.Color(layer.color) };
    shader.uniforms.uLayerRough = { value: layer.roughness };
    shader.uniforms.uLayerCover = { value: layer.coverage };
    shader.uniforms.uLayerUp = { value: layer.upBias };
    shader.uniforms.uLayerScale = { value: 1 / layer.scale };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLWorld; varying vec3 vLNormal;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 lw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lw = instanceMatrix * lw;
        #endif
        vLWorld = (modelMatrix * lw).xyz;
        vLNormal = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLWorld; varying vec3 vLNormal;\nuniform vec3 uLayerColor; uniform float uLayerRough; uniform float uLayerCover; uniform float uLayerUp; uniform float uLayerScale;\n${NOISE_GLSL}\nfloat layerMask(){
          float n = lnoise(vLWorld * uLayerScale) * 0.6 + lnoise(vLWorld * uLayerScale * 3.1) * 0.3 + lnoise(vLWorld * uLayerScale * 9.0) * 0.1;
          float up = mix(1.0, smoothstep(0.15, 0.85, vLNormal.y), uLayerUp);
          return smoothstep(1.0 - uLayerCover, 1.0 - uLayerCover + 0.18, n * up + up * 0.15 * uLayerUp);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n        float lm = layerMask();\n        diffuseColor.rgb = mix(diffuseColor.rgb, uLayerColor * (0.75 + 0.5 * lnoise(vLWorld * uLayerScale * 14.0)), lm);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n        roughnessFactor = mix(roughnessFactor, uLayerRough, lm);`);
  };
  m.customProgramCacheKey = () => `layered-${key}`;
  return m;
}

// ── Trees ────────────────────────────────────────────────────────────────────────

const rnd = makeNoise(91);

/** Paints a geometry with vertex colours: darker inside and underneath, sunlit on top (cheap ambient occlusion). */
function shadeCanopy(geo: THREE.BufferGeometry, centre: THREE.Vector3, radius: number, seed: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const outward = Math.min(1, v.distanceTo(centre) / radius);
    const top = nor.getY(i) * 0.5 + 0.5;
    const speck = rnd.value(v.x * 9 + seed, v.z * 9 + v.y * 4);
    const k = 0.45 + 0.35 * outward + 0.25 * top + (speck - 0.5) * 0.25;
    col.set([k, k, k * 0.95], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/**
 * A msasa tree, much more detailed than before: a trunk that forks into three limbs, and a canopy
 * made of several leafy lobes (each a displaced, flattened sphere) with baked light and shade.
 * Returned as two merged geometries so a whole woodland is still two instanced draw calls.
 */
export function msasaTree(seed = 1) {
  const limbs: THREE.BufferGeometry[] = [];
  const trunk = displace(new THREE.CylinderGeometry(0.075, 0.15, 1.2, 8, 4).translate(0, 0.6, 0), 0.03, 6, seed);
  limbs.push(trunk);
  const lobes: THREE.BufferGeometry[] = [];
  const crownCentre = new THREE.Vector3(0, 2.05, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + seed;
    const tip = new THREE.Vector3(Math.cos(a) * 0.62, 1.95, Math.sin(a) * 0.62);
    const base = new THREE.Vector3(0, 1.15, 0);
    const len = tip.distanceTo(base);
    const limb = new THREE.CylinderGeometry(0.035, 0.07, len, 6);
    limb.translate(0, len / 2, 0);
    limb.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(base).normalize()));
    limb.translate(base.x, base.y, base.z);
    limbs.push(limb);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 1.7;
    const r = i === 0 ? 0 : 0.55 + rnd.value(i, seed) * 0.3;
    const lobe = displace(new THREE.IcosahedronGeometry(0.55 + rnd.value(seed, i) * 0.25, 2), 0.28, 3.2, seed + i);
    lobe.scale(1.15, 0.6, 1.15);
    lobe.translate(Math.cos(a) * r, 2.05 + (i === 0 ? 0.18 : rnd.value(i * 2, seed) * 0.2), Math.sin(a) * r);
    lobes.push(lobe.index ? lobe.toNonIndexed() : lobe);
  }
  // Weld the lobes' shared vertices so the canopy shades smoothly instead of in flat facets.
  const merged = mergeVertices(mergeGeometries(lobes)!, 1e-3);
  merged.computeVertexNormals();
  const crown = shadeCanopy(merged, crownCentre, 1.3, seed);
  const wood = mergeGeometries(limbs.map((g) => (g.index ? g.toNonIndexed() : g)))!;
  return { trunk: wood, crown };
}

/** Grass tufts: a few crossed blades in one geometry, for thousands of instances that sway. */
export function grassTuft() {
  const blades: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const h = 0.35 + rnd.value(i, 3) * 0.3;
    const b = new THREE.PlaneGeometry(0.05, h, 1, 3).translate(0, h / 2, 0);
    const pos = b.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) { const y = pos.getY(v) / h; pos.setX(v, pos.getX(v) * (1 - y * 0.9)); pos.setZ(v, y * y * 0.12); }
    b.rotateY((i / 5) * Math.PI + rnd.value(3, i));
    b.translate((rnd.value(i, 9) - 0.5) * 0.12, 0, (rnd.value(9, i) - 0.5) * 0.12);
    blades.push(b);
  }
  const g = mergeGeometries(blades)!;
  g.computeVertexNormals();
  return g;
}

/** Instanced foliage that sways: sets the matching depth material so shadows move with the leaves. */
export function windyInstanced(geo: THREE.BufferGeometry, material: THREE.MeshStandardMaterial, transforms: { p: THREE.Vector3; s: number; r?: number; tint?: THREE.Color }[], sway: number, swayHeight: number, castShadow = true) {
  const { material: m, depth } = addWind(material, sway, swayHeight);
  const mesh = new THREE.InstancedMesh(geo, m, transforms.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3();
  transforms.forEach((t, i) => {
    q.setFromAxisAngle(up, t.r ?? 0);
    mesh.setMatrixAt(i, m4.compose(t.p, q, sc.setScalar(t.s)));
    if (t.tint) mesh.setColorAt(i, t.tint);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.customDepthMaterial = depth;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

// ── Ready-made pieces for the scenes ────────────────────────────────────────────

import { M } from './models';

/** Granite with moss on its upward faces and in patches: a two-layer material. */
let moss: THREE.MeshStandardMaterial | null = null;
export const mossyGranite = () => (moss ??= layered(M.granite() as THREE.MeshStandardMaterial, { color: '#5e7a34', roughness: 0.95, coverage: 0.42, upBias: 0.85, scale: 1.6 }, 'moss'));

/** Bark with pale lichen layered on top. */
let lichenBark: THREE.MeshStandardMaterial | null = null;
const barkWithLichen = () => (lichenBark ??= layered(M.bark() as THREE.MeshStandardMaterial, { color: '#b9bd8c', roughness: 0.9, coverage: 0.22, upBias: 0, scale: 0.35 }, 'lichen'));

const TREE_VARIANTS = 3;
let trees: ReturnType<typeof msasaTree>[] | null = null;

/**
 * A msasa woodland: three tree shapes, each instanced, with layered bark, shaded canopies and wind.
 * `spots` can carry a tint per tree (spring reds, dry-season golds, greens).
 */
export function woodland(spots: { p: THREE.Vector3; s: number; r?: number; tint?: THREE.Color }[]) {
  trees ??= Array.from({ length: TREE_VARIANTS }, (_, i) => msasaTree(i * 3 + 1));
  const g = new THREE.Group();
  for (let v = 0; v < TREE_VARIANTS; v++) {
    const mine = spots.filter((_, i) => i % TREE_VARIANTS === v);
    if (!mine.length) continue;
    const { trunk, crown } = trees[v]!;
    g.add(windyInstanced(trunk, barkWithLichen().clone(), mine, 0.035, 2.0));
    const t = leafTex();
    const leaves = new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.6, 1.6), roughnessMap: t.roughnessMap, roughness: 1, side: THREE.DoubleSide });
    g.add(windyInstanced(crown, leaves, mine, 0.16, 2.2));
  }
  return g;
}

/** Thousands of swaying grass tufts (no shadows: they'd cost more than they add). */
export function meadow(spots: { p: THREE.Vector3; s: number; r?: number; tint?: THREE.Color }[]) {
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide });
  const m = windyInstanced(grassTuft(), mat, spots, 0.22, 0.55, false);
  return m;
}
