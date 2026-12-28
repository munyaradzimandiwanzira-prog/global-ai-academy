/**
 * Bridge Builder in 3D: two steel trusses and a road deck across a river, with the truck test.
 * Rigidity, cost and stars stay in engines/bridge.ts. Joints are picked by tapping the 3D view,
 * and the game also renders a list of real buttons for keyboard and screen-reader users.
 */
import { useRef } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Beam, BridgeLevel, Node } from '../games/engines/bridge';
import { Stage3D, damp, type StageContext } from './Stage3D';
import { M, boulderGeometry, instanced, msasaGeometry, terrain, truck } from './models';
import { grass, makeNoise, soil } from './textures';

export interface BridgeProps { L: BridgeLevel; levelKey: number; nodes: Node[]; beams: Beam[]; sel: number | null; wobbly: number[]; state: 'build' | 'driving' | 'sag' }

const DEPTH = 1.8; // distance between the two trusses
const beamKey = (b: Beam) => [b.a, b.b].sort((p, q) => p - q).join('-');

function build(ctx: StageContext, first: BridgeProps) {
  const { scene, camera } = ctx;
  const { L } = first;
  const rnd = makeNoise(first.levelKey + 9);
  scene.background = new THREE.Color('#bfe3f2');
  scene.fog = new THREE.Fog('#cfe8ef', 30, 90);

  // River banks: two soil cliffs topped with grass, and a valley floor.
  const s = soil(), g = grass();
  const soilMat = new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughness: 0.95 });
  const grassMat = new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, roughnessMap: g.roughnessMap, roughness: 1 });
  for (const side of [-1, 1]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 16), soilMat);
    bank.position.set(side < 0 ? -7 : L.gap + 7, -2.5, 0);
    bank.receiveShadow = bank.castShadow = true;
    scene.add(bank);
    const top = new THREE.Mesh(new THREE.BoxGeometry(14, 0.08, 16), grassMat);
    top.position.set(bank.position.x, 0.02, 0); // just above the cliff top, so the two faces don't flicker
    top.receiveShadow = true;
    scene.add(top);
  }
  const floor = new THREE.Mesh(terrain(L.gap + 30, 40, 60, 1.2), grassMat);
  floor.position.set(L.gap / 2, -5, 0);
  floor.receiveShadow = true;
  scene.add(floor);
  // The river, with gentle moving waves.
  const waterGeo = new THREE.PlaneGeometry(L.gap, 40, 40, 60).rotateX(-Math.PI / 2);
  // Planar reflection: a mirror under the river shows the bridge upside down, and the moving
  // wave mesh on top (mostly see-through) breaks it up like real water.
  const mirror = new Reflector(new THREE.PlaneGeometry(L.gap, 40), { color: new THREE.Color('#6f9cc4'), textureWidth: 1024, textureHeight: 1024, clipBias: 0.003 });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(L.gap / 2, -3.62, 0);
  scene.add(mirror);
  const water = new THREE.Mesh(waterGeo, new THREE.MeshPhysicalMaterial({ color: '#2f78b8', roughness: 0.15, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false }));
  water.position.set(L.gap / 2, -3.6, 0);
  water.receiveShadow = true;
  scene.add(water);
  const waterBase = (waterGeo.attributes.position as THREE.BufferAttribute).array.slice();

  if (L.pier) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.4, 20), M.stone());
    pier.position.set(L.gap / 2, -1.5 - 1.2, 0);
    pier.castShadow = pier.receiveShadow = true;
    scene.add(pier);
  }
  // Boulders by the water and trees on both banks: instanced.
  scene.add(instanced(boulderGeometry(5, 1), M.granite(), Array.from({ length: 18 }, (_, i) => ({ p: new THREE.Vector3(rnd.value(i, 1) < 0.5 ? -0.3 - rnd.value(2, i) * 2 : L.gap + 0.3 + rnd.value(2, i) * 2, -3.4, -6 + rnd.value(i, 3) * 12), s: 0.25 + rnd.value(i, i) * 0.5, r: i }))));
  const { trunk, crown } = msasaGeometry();
  const trees = Array.from({ length: 50 }, (_, i) => {
    const left = i % 2 === 0;
    return { p: new THREE.Vector3(left ? -2 - rnd.value(i, 5) * 11 : L.gap + 2 + rnd.value(i, 5) * 11, 0, -3 - rnd.value(5, i) * 9), s: 0.9 + rnd.value(i, 8) * 0.9, r: i };
  });
  scene.add(instanced(trunk, M.bark(), trees));
  scene.add(instanced(crown, M.leaves(), trees));

  // Joints: a sphere per node on the front truss (these are what you tap), mirrored at the back.
  const jointGeo = new THREE.SphereGeometry(0.17, 24, 16);
  const joints = first.nodes.map((n) => {
    const mat = new THREE.MeshStandardMaterial({ color: '#e9eef3', roughness: 0.6, metalness: 0.1, transparent: true });
    const m = new THREE.Mesh(jointGeo, mat);
    m.position.set(n.x, n.y, DEPTH / 2);
    m.userData.id = n.id;
    m.castShadow = true;
    scene.add(m);
    const back = new THREE.Mesh(jointGeo, mat);
    back.position.set(n.x, n.y, -DEPTH / 2);
    scene.add(back);
    // A larger invisible sphere makes joints easy to tap with a finger.
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.id = n.id;
    m.add(hit);
    return { m, back, mat, y: n.y };
  });

  // Beams: rebuilt when the set of beams changes, repositioned every frame (for the sag animation).
  const beamGroup = new THREE.Group();
  scene.add(beamGroup);
  const unit = new THREE.CylinderGeometry(1, 1, 1, 12);
  const deckGeo = new THREE.BoxGeometry(1, 0.12, DEPTH + 0.3);
  let shown = '';
  let beamMeshes: { b: Beam; front: THREE.Mesh; back: THREE.Mesh; deck?: THREE.Mesh }[] = [];
  const nodeById = new Map(first.nodes.map((n) => [n.id, n]));

  const place = (mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b);
    mesh.position.copy(mid);
    mesh.scale.set(r, len, r);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  };

  const lorry = truck();
  lorry.visible = false;
  scene.add(lorry);
  let driveT = 0;

  ctx.fitShadow(new THREE.Box3(new THREE.Vector3(-4, -5, -6), new THREE.Vector3(L.gap + 4, 4, 6)));
  camera.fov = 34;
  camera.position.set(L.gap / 2 + 0.6, 2.4, L.gap * 0.95 + 5);
  camera.lookAt(L.gap / 2, 0.3, 0);
  const focus = new THREE.Vector3(L.gap / 2, 0.6, DEPTH / 2);
  const A = new THREE.Vector3(), B = new THREE.Vector3();

  return {
    pickables: joints.map((j) => j.m),
    update: (p: BridgeProps, dt: number, time: number) => {
      // Joints sag when the bridge fails, and spring back afterwards.
      p.nodes.forEach((n, i) => {
        const j = joints[i]!;
        const sag = p.state === 'sag' && !n.anchor ? (18 + (n.y === 0 ? 10 : 0)) / 60 : 0;
        j.y = damp(j.y, n.y - sag, 7, dt);
        j.m.position.y = j.back.position.y = j.y;
        const isSel = p.sel === n.id, isWob = p.wobbly.includes(n.id);
        // Joints no beam uses yet are small and faint, so the bridge itself stands out.
        const used = n.anchor || isSel || p.beams.some((b) => b.a === n.id || b.b === n.id);
        j.mat.opacity = used ? 1 : 0.5;
        j.mat.color.set(isSel ? '#f7c35c' : n.anchor ? '#142b52' : isWob ? '#e2553e' : used ? '#e9eef3' : '#aab6c2');
        j.mat.emissive.set(isSel ? '#f2a400' : isWob ? '#ff3b20' : '#000000');
        j.mat.emissiveIntensity = isSel ? 1.1 : isWob ? 0.8 + Math.sin(time * 10) * 0.7 : 0;
        const sc = (n.anchor ? 1.25 : used ? 1 : 0.7) * (isWob ? 1 + Math.abs(Math.sin(time * 5)) * 0.35 : isSel ? 1.25 : 1);
        j.m.scale.setScalar(sc); j.back.scale.setScalar(sc);
      });

      const key = p.beams.map(beamKey).sort().join('|');
      if (key !== shown) {
        shown = key;
        beamGroup.clear();
        beamMeshes = p.beams.map((b) => {
          const na = nodeById.get(b.a)!, nb = nodeById.get(b.b)!;
          const road = !!(na.deck && nb.deck);
          const mat = road ? M.navy() : M.redSteel();
          const front = new THREE.Mesh(unit, mat), back = new THREE.Mesh(unit, mat);
          front.castShadow = back.castShadow = true;
          beamGroup.add(front, back);
          let deck: THREE.Mesh | undefined;
          if (road) { deck = new THREE.Mesh(deckGeo, M.paint('#3a3d44')); deck.castShadow = deck.receiveShadow = true; beamGroup.add(deck); }
          return { b, front, back, deck };
        });
      }
      for (const bm of beamMeshes) {
        const ia = p.nodes.findIndex((n) => n.id === bm.b.a), ib = p.nodes.findIndex((n) => n.id === bm.b.b);
        const ya = joints[ia]!.y, yb = joints[ib]!.y;
        const na = p.nodes[ia]!, nb = p.nodes[ib]!;
        const r = bm.deck ? 0.09 : 0.065;
        A.set(na.x, ya, DEPTH / 2); B.set(nb.x, yb, DEPTH / 2); place(bm.front, A, B, r);
        A.z = B.z = -DEPTH / 2; place(bm.back, A, B, r);
        if (bm.deck) {
          bm.deck.position.set((na.x + nb.x) / 2, (ya + yb) / 2 + 0.05, 0);
          bm.deck.scale.set(Math.abs(nb.x - na.x) + 0.02, 1, 1);
          bm.deck.rotation.z = Math.atan((yb - ya) / (nb.x - na.x || 1)); // same tilt whichever end the beam started from
        }
      }

      // The truck drives across in two seconds when the test starts.
      if (p.state === 'driving') {
        driveT = Math.min(1, driveT + dt / 2);
        const e = driveT < 0.5 ? 2 * driveT * driveT : 1 - Math.pow(-2 * driveT + 2, 2) / 2;
        lorry.visible = true;
        lorry.position.set(-2.2 + e * (L.gap + 4.4), 0.12, 0);
        lorry.children.forEach((c) => { if ((c as THREE.Mesh).geometry?.type === 'CylinderGeometry') c.rotation.z = -e * 30; });
        focus.set(lorry.position.x, 0.6, 0);
      } else {
        driveT = 0;
        lorry.visible = false;
        focus.set(L.gap / 2, 0.6, DEPTH / 2);
      }

      // Waves on the river.
      const wp = waterGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < wp.count; i++) {
        const x = waterBase[i * 3]!, z = waterBase[i * 3 + 2]!;
        wp.setY(i, Math.sin(x * 1.3 + time * 1.6) * 0.04 + Math.cos(z * 0.9 + time * 1.1) * 0.05);
      }
      wp.needsUpdate = true;
      waterGeo.computeVertexNormals();
    },
    focus: () => focus,
  };
}

export default function Bridge3D({ props, onTapNode, onFallback }: { props: BridgeProps; onTapNode: (id: number) => void; onFallback: (r: string) => void }) {
  // The joints to pick from live in a ref: the scene is built once, but this component re-renders.
  const pick = useRef<THREE.Object3D[]>([]);
  return (
    <Stage3D
      key={props.levelKey}
      className="aspect-[16/9] w-full cursor-pointer"
      setup={(ctx) => { const h = build(ctx, props); pick.current = h.pickables; return h; }}
      props={props}
      dof={{ aperture: 0.00025, maxblur: 0.004 }}
      bloom={{ strength: 0.55, radius: 0.4, threshold: 0.97 }}
      onFallback={onFallback}
      onPointer={(e, ctx) => {
        const hit = ctx.raycast(e.clientX, e.clientY, pick.current);
        let o: THREE.Object3D | null = hit?.object ?? null;
        while (o && o.userData.id === undefined) o = o.parent;
        if (o) onTapNode(o.userData.id as number);
      }}
    />
  );
}
