/**
 * Procedural geometry: every model is built from code (lathes, displaced spheres, extrusions),
 * so the 3D Kids Zone ships no model files. Materials are physically based (metalness/roughness),
 * with emissive parts that the bloom pass turns into a soft glow.
 */
import * as THREE from 'three';
import { bark as barkTex, brushed, drystone, granite, makeNoise, weave, wood } from './textures';

const noise = makeNoise(42);

/** Pushes vertices in and out along their normals with noise: rocks, canopies, terrain bumps. */
export function displace(geo: THREE.BufferGeometry, amount: number, scale: number, seed = 0) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = noise.fbm(v.x * scale + seed * 13.1 + 100, v.y * scale + v.z * scale * 0.7 + seed * 7.7 + 100, 3, 4096);
    v.addScaledVector(v.clone().normalize(), (n - 0.5) * amount);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Rolling ground: a plane lifted by fractal noise, flattened where `flat(x, z)` returns 0. */
export function terrain(w: number, d: number, segs: number, height: number, flat?: (x: number, z: number) => number) {
  const geo = new THREE.PlaneGeometry(w, d, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const k = flat ? flat(x, z) : 1;
    pos.setY(i, (noise.fbm(x * 0.04 + 50, z * 0.04 + 50, 4, 4096) - 0.45) * height * k);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sample the same height as terrain() at (x, z), to stand objects on it. */
export const terrainHeight = (x: number, z: number, height: number, k = 1) => (noise.fbm(x * 0.04 + 50, z * 0.04 + 50, 4, 4096) - 0.45) * height * k;

const mats = new Map<string, THREE.Material>();
const mat = <T extends THREE.Material>(key: string, make: () => T): T => (mats.get(key) as T) ?? (mats.set(key, make()), mats.get(key) as T);

export const M = {
  bark: () => mat('bark', () => { const t = barkTex(); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: t.roughnessMap, roughness: 1 }); }),
  leaves: () => mat('leaves', () => new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: 0.85, flatShading: true })),
  leavesDry: () => mat('leavesDry', () => new THREE.MeshStandardMaterial({ color: '#b5873a', roughness: 0.85, flatShading: true })),
  granite: () => mat('granite', () => { const t = granite(); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1 }); }),
  stone: () => mat('stone', () => { const t = drystone(); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughness: 0.92 }); }),
  wood: () => mat('wood', () => { const t = wood(); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1 }); }),
  weave: () => mat('weave', () => { const t = weave(); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughness: 0.8, side: THREE.DoubleSide }); }),
  steel: () => mat('steel', () => { const t = brushed(); return new THREE.MeshStandardMaterial({ color: '#c9d1da', map: t.map, roughnessMap: t.roughnessMap, normalMap: t.normalMap, metalness: 0.9, roughness: 1 }); }),
  redSteel: () => mat('redSteel', () => { const t = brushed(); return new THREE.MeshStandardMaterial({ color: '#d0453a', roughnessMap: t.roughnessMap, metalness: 0.6, roughness: 0.5 }); }),
  navy: () => mat('navy', () => new THREE.MeshStandardMaterial({ color: '#142b52', metalness: 0.3, roughness: 0.45 })),
  gold: () => mat('gold', () => new THREE.MeshStandardMaterial({ color: '#f2b705', metalness: 1, roughness: 0.28 })),
  sunGlow: () => mat('sunGlow', () => new THREE.MeshStandardMaterial({ color: '#ffcc4d', emissive: '#ffb21e', emissiveIntensity: 2.4, roughness: 0.4 })),
  tealGlow: () => mat('tealGlow', () => new THREE.MeshStandardMaterial({ color: '#3fe0d0', emissive: '#29d3c4', emissiveIntensity: 3, roughness: 0.3, toneMapped: false })),
  eye: () => mat('eye', () => new THREE.MeshStandardMaterial({ color: '#bff8ff', emissive: '#7ff3ff', emissiveIntensity: 4, toneMapped: false })),
  mango: () => mat('mango', () => new THREE.MeshPhysicalMaterial({ color: '#f7a731', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color('#ffd27a') })),
  leaf: () => mat('leaf', () => new THREE.MeshStandardMaterial({ color: '#3f8a33', roughness: 0.6, side: THREE.DoubleSide })),
  water: () => mat('water', () => new THREE.MeshPhysicalMaterial({ color: '#2f78b8', roughness: 0.08, metalness: 0, transmission: 0.15, thickness: 2, clearcoat: 1, clearcoatRoughness: 0.05 })),
  paint: (c: string) => mat(`paint:${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2 })),
  rubber: () => mat('rubber', () => new THREE.MeshStandardMaterial({ color: '#1d1f24', roughness: 0.9 })),
  glass: () => mat('glass', () => new THREE.MeshPhysicalMaterial({ color: '#9fd8f0', roughness: 0.05, transmission: 0.6, thickness: 0.2, metalness: 0 })),
};

const shadow = <T extends THREE.Object3D>(o: T, cast = true, receive = true): T => { o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = cast; c.receiveShadow = receive; } }); return o; };

/** A baobab: a fat lathed trunk, stubby branches and clumpy canopy. */
export function baobab(seed = 0, scale = 1) {
  const g = new THREE.Group();
  const prof = [0, 1.25, 1.35, 1.2, 1.05, 0.95, 0.9, 0.95, 1.05].map((r, i) => new THREE.Vector2(r * scale, (i / 8) * 4.2 * scale));
  prof[0] = new THREE.Vector2(0.01, 0);
  const trunk = new THREE.Mesh(displace(new THREE.LatheGeometry(prof, 14), 0.25 * scale, 0.8, seed), M.bark());
  g.add(trunk);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.28 * scale, 1.6 * scale, 6), M.bark());
    br.position.set(Math.cos(a) * 0.7 * scale, 4.6 * scale, Math.sin(a) * 0.7 * scale);
    br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
    g.add(br);
    const leaf = new THREE.Mesh(displace(new THREE.IcosahedronGeometry(0.75 * scale, 1), 0.5 * scale, 1.5, seed + i), M.leaves());
    leaf.position.set(Math.cos(a) * 1.35 * scale, 5.25 * scale, Math.sin(a) * 1.35 * scale);
    g.add(leaf);
  }
  return shadow(g);
}

/** A msasa tree: slim trunk and a wide, flat canopy (one mesh each so it instances well). */
export function msasaGeometry() {
  const trunk = new THREE.CylinderGeometry(0.08, 0.14, 1.6, 6).translate(0, 0.8, 0);
  const crown = displace(new THREE.SphereGeometry(1, 10, 6), 0.35, 1.8, 3).scale(1.3, 0.55, 1.3).translate(0, 1.9, 0);
  return { trunk, crown };
}

/** A granite boulder. */
export const boulderGeometry = (seed = 0, detail = 2) => displace(new THREE.IcosahedronGeometry(1, detail), 0.45, 1.2, seed);

/** The Matobo "balancing rocks": three boulders stacked on each other. */
export function balancingRocks(seed = 0) {
  const g = new THREE.Group();
  const sizes = [[1.6, 1.1, 1.4], [1.1, 0.9, 1.0], [0.8, 0.75, 0.8]] as const;
  let y = 0;
  sizes.forEach(([sx, sy, sz], i) => {
    const m = new THREE.Mesh(boulderGeometry(seed + i * 3), M.granite());
    m.scale.set(sx, sy, sz);
    y += sy * (i === 0 ? 1 : 1.6);
    m.position.set((i % 2 ? 0.2 : -0.1), y, 0);
    m.rotation.set(seed + i, seed * 2 + i, 0);
    g.add(m);
  });
  return shadow(g);
}

/** A Great Zimbabwe-style conical tower, lathed, with the chevron dry-stone texture. */
export function conicalTower() {
  const pts = [new THREE.Vector2(0.01, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(1.5, 2), new THREE.Vector2(1.25, 4), new THREE.Vector2(0.95, 5.4), new THREE.Vector2(0.7, 5.6), new THREE.Vector2(0.01, 5.6)];
  return shadow(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), M.stone()));
}

/** Zuva, the little sun robot: a gold body, a navy face with glowing eyes, and a halo of emissive rays. */
export function zuvaRobot() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 40, 28), M.gold());
  g.add(body);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2.4), M.navy());
  face.rotation.x = Math.PI / 2;
  face.position.z = 0.42;
  g.add(face);
  for (const x of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), M.eye());
    eye.position.set(x, 0.08, 0.98);
    g.add(eye);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24, Math.PI), M.eye());
  smile.position.set(0, -0.12, 0.98);
  smile.rotation.z = Math.PI;
  g.add(smile);
  // Rays as one instanced mesh: 12 copies of one cone, a single draw call.
  const rays = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.42, 10), M.sunGlow(), 12);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    p.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, -0.1);
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2);
    rays.setMatrixAt(i, m4.compose(p, q, s));
  }
  rays.name = 'rays';
  g.add(rays);
  return shadow(g, true, false);
}

/** A mango with a leaf. */
export function mango(r = 0.5) {
  const g = new THREE.Group();
  const fruit = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), M.mango());
  fruit.scale.set(1, 1.18, 0.92);
  g.add(fruit);
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(r * 0.25, r * 0.9, 3, 1).rotateZ(Math.PI / 2.4).translate(r * 0.3, r * 1.15, 0), M.leaf());
  g.add(leaf);
  return shadow(g);
}

/** A woven basket (a lathe with the weave texture and a wooden rim). */
export function basket(width: number) {
  const r = width / 2;
  const pts = [new THREE.Vector2(0.01, 0), new THREE.Vector2(r * 0.7, 0), new THREE.Vector2(r * 0.95, r * 0.55), new THREE.Vector2(r, r * 0.8)];
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), M.weave()));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.06, 8, 40).rotateX(Math.PI / 2).translate(0, r * 0.8, 0), M.wood());
  g.add(rim);
  return shadow(g);
}

/** A wooden catapult. Its arm is a child named "arm" that you rotate to the launch angle. */
export function catapult() {
  const g = new THREE.Group();
  const beam = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.wood()); m.position.set(x, y, z); g.add(m); return m; };
  beam(2.2, 0.22, 0.22, 0, 0.11, 0.6); beam(2.2, 0.22, 0.22, 0, 0.11, -0.6);
  beam(0.22, 1.4, 0.22, 0, 0.8, 0.6); beam(0.22, 1.4, 0.22, 0, 0.8, -0.6);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 12).rotateX(Math.PI / 2), M.steel());
  axle.position.y = 1.45; g.add(axle);
  for (const x of [-0.85, 0.85]) for (const z of [-0.72, 0.72]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20).rotateX(Math.PI / 2), M.wood());
    wheel.position.set(x, 0.32, z); g.add(wheel);
  }
  const arm = new THREE.Group();
  arm.name = 'arm';
  arm.position.y = 1.45;
  const stick = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.18), M.wood());
  stick.position.x = 1.0;
  arm.add(stick);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.weave());
  cup.position.set(2.15, 0.12, 0);
  cup.rotation.x = Math.PI;
  arm.add(cup);
  g.add(arm);
  return shadow(g);
}

/** A small yellow delivery truck. */
export function truck() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.9), M.paint('#f7c35c'));
  box.position.set(-0.2, 0.75, 0); g.add(box);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.62, 0.86), M.paint('#2f6fb2'));
  cab.position.set(0.85, 0.66, 0); g.add(cab);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.7), M.glass());
  win.position.set(1.16, 0.78, 0); g.add(win);
  for (const x of [-0.6, 0.8]) for (const z of [-0.45, 0.45]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 18).rotateX(Math.PI / 2), M.rubber());
    w.position.set(x, 0.24, z); g.add(w);
  }
  for (const z of [-0.3, 0.3]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), M.eye());
    lamp.position.set(1.17, 0.5, z); g.add(lamp);
  }
  return shadow(g);
}

/** Many copies of one geometry in a single draw call (GPU instancing), with per-copy colour. */
export function instanced(geo: THREE.BufferGeometry, material: THREE.Material, transforms: { p: THREE.Vector3; s: number; r?: number; tint?: THREE.Color }[]) {
  const mesh = new THREE.InstancedMesh(geo, material, transforms.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3();
  transforms.forEach((t, i) => {
    q.setFromAxisAngle(up, t.r ?? 0);
    mesh.setMatrixAt(i, m4.compose(t.p, q, s.setScalar(t.s)));
    if (t.tint) mesh.setColorAt(i, t.tint);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
