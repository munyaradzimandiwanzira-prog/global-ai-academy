/**
 * The 3D Kids Zone entrance: scroll to fly with Zuva along a red-earth road across a Zimbabwean
 * landscape: a Great Zimbabwe-style tower, the Matobo balancing rocks, baobabs, a msasa woodland
 * (GPU-instanced), kopjes and glowing stops for the games. Scrolling drives the camera along the
 * road; depth of field keeps Zuva sharp; emissive markers and Zuva's rays glow through bloom.
 * With reduced motion, the camera stays still and the page scrolls normally.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { meadow, mossyGranite, woodland } from './foliage';
import { Stage3D, damp, type StageContext } from './Stage3D';
import { M, baobab, balancingRocks, boulderGeometry, conicalTower, instanced, terrain, terrainHeight, zuvaRobot } from './models';
import { grass, makeNoise, soil } from './textures';
import { prefersReducedMotion } from './capability';

interface WorldProps { progress: { current: number } }
const HEIGHT = 9;

function build(ctx: StageContext) {
  const { scene, camera } = ctx;
  const rnd = makeNoise(77);

  // A road that winds away from the camera. The terrain is flattened along it.
  const road = new THREE.CatmullRomCurve3([
    [0, 0, 30], [6, 0, 12], [-4, 0, -6], [8, 0, -26], [-6, 0, -46], [4, 0, -68], [0, 0, -92],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.4);
  const samples = road.getSpacedPoints(400);
  const distToRoad = (x: number, z: number) => { let d = Infinity; for (let i = 0; i < samples.length; i += 4) { const p = samples[i]!; d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; };
  // A small dam beside the road: the ground is flattened round it so the water sits level.
  const POND = new THREE.Vector3(-11, 0, -14), POND_R = 6.5;
  const flat = (x: number, z: number) => THREE.MathUtils.smoothstep(Math.min(distToRoad(x, z), Math.hypot(x - POND.x, z - POND.z) - POND_R + 3), 3, 12);

  scene.background = new THREE.Color('#f3c99a');
  scene.fog = new THREE.Fog('#e9c9a2', 70, 230);
  ctx.sun.color.set('#ffdcae');
  ctx.sun.intensity = 2.8;

  // A gradient sky dome (a tiny procedural shader) and a glowing sun low on the horizon.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#5fa8d8') }, mid: { value: new THREE.Color('#f6c98f') }, bottom: { value: new THREE.Color('#e9a46b') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.45, h)) : mix(mid, bottom, smoothstep(0.0, -0.2, h)); gl_FragColor = vec4(c, 1.0); }',
  }));
  scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(3), fog: false, toneMapped: false }));
  sunDisc.position.set(-60, 26, -220);
  scene.add(sunDisc);

  // Land and road.
  const g = grass(), s = soil();
  // terrain() works in the mesh's own coordinates; the mesh sits 30 units back, so shift z to world space.
  const land = new THREE.Mesh(terrain(260, 260, 200, HEIGHT, (x, z) => flat(x, z - 30)), new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, roughnessMap: g.roughnessMap, roughness: 1 }));
  land.position.z = -30;
  land.receiveShadow = true;
  scene.add(land);
  // The road is a flat ribbon following the curve (normals straight up, so it shades evenly).
  const ribbon = road.getSpacedPoints(300);
  const rv: number[] = [], ruv: number[] = [], ri: number[] = [];
  ribbon.forEach((pt, i) => {
    const tg = road.getTangentAt(i / 300), side = new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(2.4);
    rv.push(pt.x - side.x, 0, pt.z - side.z, pt.x + side.x, 0, pt.z + side.z);
    ruv.push(0, i / 6, 1, i / 6);
    if (i) { const a = (i - 1) * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
  roadGeo.setIndex(ri);
  roadGeo.computeVertexNormals();
  // Just after rain: a clearcoat gives the red earth a wet sheen that catches the sky and the sun.
  const roadMesh = new THREE.Mesh(roadGeo, new THREE.MeshPhysicalMaterial({ map: s.map, normalMap: s.normalMap, roughness: 0.6, color: '#c27a4c', clearcoat: 0.8, clearcoatRoughness: 0.12 }));
  roadMesh.position.y = 0.06;
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);
  const groundY = (x: number, z: number) => terrainHeight(x, z + 30, HEIGHT, flat(x, z));

  // Planar reflection: the dam is a real mirror of the scene (rendered from below the water),
  // tinted brown-green like Zimbabwean dam water, with a granite rim.
  const pond = new Reflector(new THREE.CircleGeometry(POND_R, 64), { color: new THREE.Color('#7f9a8c'), textureWidth: 1024, textureHeight: 1024, clipBias: 0.003 });
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(POND.x, groundY(POND.x, POND.z) + 0.12, POND.z);
  scene.add(pond);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(POND_R, 0.35, 8, 64).rotateX(Math.PI / 2), mossyGranite());
  rim.position.copy(pond.position);
  rim.receiveShadow = true;
  scene.add(rim);

  // A msasa woodland: hundreds of trees, two instanced draw calls, autumn reds mixed in (msasa leaves turn red in spring).
    const trees: { p: THREE.Vector3; s: number; r: number; tint: THREE.Color }[] = [];
  for (let i = 0; i < 900 && trees.length < 520; i++) {
    const x = (rnd.value(i * 1.31, 4) - 0.5) * 220, z = 30 - rnd.value(7, i * 1.77) * 190;
    if (distToRoad(x, z) < 6) continue;
    const red = rnd.value(i, 21) > 0.82;
    trees.push({ p: new THREE.Vector3(x, groundY(x, z) - 0.1, z), s: 1.1 + rnd.value(i, 13) * 1.8, r: i, tint: new THREE.Color().setHSL(red ? 0.01 + rnd.value(i, 3) * 0.04 : 0.25 + rnd.value(3, i) * 0.07, red ? 0.68 : 0.55, red ? 0.36 : 0.22 + rnd.value(i, 5) * 0.1) });
  }
  scene.add(woodland(trees));

  // A meadow of swaying grass along the roadside (thousands of instances, no shadows).
  const tufts: { p: THREE.Vector3; s: number; r: number; tint: THREE.Color }[] = [];
  for (let i = 0; i < 9000 && tufts.length < 4200; i++) {
    const x = (rnd.value(i * 0.71, 41) - 0.5) * 70, z = 32 - rnd.value(43, i * 0.93) * 125;
    const d = distToRoad(x, z);
    if (d < 2.8 || d > 16) continue;
    tufts.push({ p: new THREE.Vector3(x, groundY(x, z), z), s: 0.9 + rnd.value(i, 47) * 1.1, r: i, tint: new THREE.Color().setHSL(0.2 + rnd.value(i, 53) * 0.08, 0.55, 0.2 + rnd.value(53, i) * 0.12) });
  }
  scene.add(meadow(tufts));

  // Kopjes: piles of granite boulders on the hills (instanced).
  const kopje: { p: THREE.Vector3; s: number; r: number }[] = [];
  for (let k = 0; k < 14; k++) {
    const x = (rnd.value(k, 31) - 0.5) * 200, z = 10 - rnd.value(31, k) * 170;
    if (distToRoad(x, z) < 12) continue;
    for (let j = 0; j < 7; j++) kopje.push({ p: new THREE.Vector3(x + (rnd.value(k, j) - 0.5) * 6, groundY(x, z) + rnd.value(j, k) * 2.5, z + (rnd.value(j, k * 2) - 0.5) * 6), s: 1 + rnd.value(k * j, 2) * 2.2, r: j });
  }
  scene.add(instanced(boulderGeometry(9, 1), mossyGranite(), kopje));

  // Landmarks beside the road.
  const landmarks: [THREE.Object3D, number, number, number][] = [
    [conicalTower(), 9.5, -4, 1.1],
    [balancingRocks(2), -9, -28, 1.3],
    [baobab(1, 1.2), 11, -40, 1],
    [baobab(4, 1.5), -10, 4, 1],
    [balancingRocks(5), 11, -62, 1],
  ];
  landmarks.forEach(([o, x, z, sc]) => { o.position.set(x, groundY(x, z), z); o.scale.multiplyScalar(sc); scene.add(o); });
  // A dry-stone wall curving round the tower, like the Great Enclosure.
  const wall = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.55, 6, 48, Math.PI * 1.3).rotateX(Math.PI / 2).scale(1, 1, 1), M.stone());
  wall.position.set(9.5, groundY(9.5, -4) + 0.5, -4);
  wall.scale.y = 2.2;
  wall.castShadow = wall.receiveShadow = true;
  scene.add(wall);

  // Glowing stops along the road: one per part of the journey.
  const stopMat = M.tealGlow();
  const stops = [0.14, 0.3, 0.46, 0.62, 0.78, 0.92].map((t) => {
    const p = road.getPointAt(t);
    const side = road.getTangentAt(t).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(3.4);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.2, 16).translate(0, 1.1, 0), M.navy());
    pillar.position.copy(p).add(side);
    pillar.castShadow = true;
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), stopMat);
    orb.position.copy(pillar.position).add(new THREE.Vector3(0, 2.7, 0));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 8, 40), stopMat);
    ring.position.copy(orb.position);
    scene.add(pillar, orb, ring);
    return { orb, ring };
  });

  // Zuva flies ahead of the camera along the road.
  const zuva = zuvaRobot();
  zuva.scale.setScalar(0.6);
  scene.add(zuva);
  const rays = zuva.getObjectByName('rays')!;

  ctx.fitShadow(new THREE.Box3(new THREE.Vector3(-30, -5, -100), new THREE.Vector3(30, 15, 35)));
  ctx.sun.shadow.mapSize.set(2048, 2048);

  let t = 0;
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {
    update: (p: WorldProps, dt: number, time: number) => {
      // Tall, narrow screens (phones) need a wider lens to see the landscape around Zuva.
      const fov = camera.aspect < 0.8 ? 66 : camera.aspect < 1.2 ? 52 : 40;
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      const target = ctx.reducedMotion ? 0.2 : THREE.MathUtils.clamp(p.progress.current, 0, 1);
      t = damp(t, target, 4, dt);
      const u = 0.02 + t * 0.84;
      const zp = road.getPointAt(Math.min(0.99, u + 0.075));
      const tangent = road.getTangentAt(Math.min(0.99, u + 0.075));
      zuva.position.copy(zp).add(new THREE.Vector3(0, 2.6 + Math.sin(time * 2) * (ctx.reducedMotion ? 0 : 0.25), 0));
      zuva.rotation.y = Math.atan2(-tangent.x, -tangent.z) + Math.PI;
      rays.rotation.z += dt * 0.8;
      // Camera: behind and above Zuva, swinging a little to the side as the road bends.
      const cp = road.getPointAt(u);
      const side = road.getTangentAt(u).cross(up).normalize();
      camPos.copy(cp).add(new THREE.Vector3(0, 5.6 - t * 1.2, 0)).addScaledVector(side, Math.sin(u * Math.PI * 3) * 2.2);
      camera.position.lerp(camPos, 1 - Math.exp(-6 * dt));
      look.lerp(zuva.position, 1 - Math.exp(-8 * dt));
      camera.lookAt(look);
      stops.forEach((s, i) => { s.ring.rotation.x = time * 0.9 + i; s.ring.rotation.y = time * 0.6; s.orb.position.y += Math.sin(time * 2 + i) * 0.002; });
    },
    focus: () => zuva.position,
    lightSource: () => sunDisc.position,
  };
}

/**
 * The tall section the scroll animation lives in. The canvas sticks to the top of the screen
 * while the section scrolls past, and `children` (the welcome text) sit on top of it.
 */
export default function KidsWorld3D({ children, onFallback }: { children: ReactNode; onFallback: (r: string) => void }) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const still = prefersReducedMotion();
  useEffect(() => {
    if (still) return;
    const onScroll = () => {
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      progress.current = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [still]);

  return (
    <section ref={section} className={still ? 'relative' : 'relative h-[220vh]'} aria-label="Kids Zone">
      <div className={still ? 'relative h-[78vh] min-h-[520px]' : 'sticky top-0 h-screen min-h-[520px]'}>
        <Stage3D className="absolute inset-0" setup={(ctx) => build(ctx)} props={{ progress }} dof={{ aperture: 0.00009, maxblur: 0.0045 }} bloom={{ strength: 0.55, radius: 0.5, threshold: 0.92 }} exposure={0.95} godRays={{ strength: 0.5, threshold: 0.7 }} onFallback={onFallback} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#D6EBE8]" aria-hidden="true" />
        <div className="relative h-full">{children}</div>
      </div>
    </section>
  );
}
