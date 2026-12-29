/**
 * Launch Lab in 3D: a wooden catapult on the savanna throws a mango at a woven basket.
 * The physics and scoring stay in engines/physics.ts; this only draws what the game already knows.
 */
import * as THREE from 'three';
import type { Point, World } from '../games/engines/physics';
import { meadow, mossyGranite, woodland } from './foliage';
import { Stage3D, damp, type StageContext } from './Stage3D';
import { M, baobab, basket, boulderGeometry, catapult, instanced, mango, terrain } from './models';
import { grass, makeNoise, moon as moonTex } from './textures';

export interface LaunchProps { world: World; size: number; angle: number; trails: Point[][]; ball: Point | null; levelKey: number }

const FIELD = 40; // scene units across the playing field, whatever the level's size in metres

function build(ctx: StageContext, first: LaunchProps) {
  const { scene, camera } = ctx;
  const k = FIELD / first.size;
  const onMoon = first.world.g < 5;
  const rnd = makeNoise(first.levelKey + 5);

  // Sky and light suit the place.
  scene.background = new THREE.Color(onMoon ? '#05070f' : '#9fd0ea');
  scene.fog = new THREE.Fog(onMoon ? '#05070f' : '#cfe8ef', 90, 260);
  ctx.sun.color.set(onMoon ? '#f4f6ff' : '#fff0d2');
  ctx.sun.intensity = onMoon ? 3.2 : 2.6;

  // Ground: flat along the throwing line, rolling behind it.
  const groundMat = (() => {
    const t = onMoon ? moonTex() : grass();
    return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1, color: onMoon ? '#d8d8dc' : '#ffffff' });
  })();
  const ground = new THREE.Mesh(terrain(200, 120, 140, onMoon ? 5 : 7, (x, z) => (Math.abs(z) < 7 && x > -10 && x < FIELD + 10 ? 0 : Math.min(1, (Math.abs(z) - 7) / 12))), groundMat);
  ground.receiveShadow = true;
  ground.position.x = FIELD / 2;
  scene.add(ground);

  if (onMoon) {
    // Stars: thousands of points in one draw call, and the Earth hanging in the sky.
    const starGeo = new THREE.BufferGeometry();
    const pts = new Float32Array(1800 * 3);
    for (let i = 0; i < 1800; i++) {
      const th = rnd.value(i * 1.7, 3) * Math.PI * 2, ph = Math.acos(rnd.value(5, i * 2.3) * 0.9);
      pts.set([Math.cos(th) * Math.sin(ph) * 300, Math.cos(ph) * 300, Math.sin(th) * Math.sin(ph) * 300 - 80], i * 3);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.2, sizeAttenuation: false })));
    const earth = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 32), new THREE.MeshStandardMaterial({ color: '#3d7fd6', emissive: '#1d4f9e', emissiveIntensity: 0.6, roughness: 0.6 }));
    earth.position.set(FIELD * 0.8, 46, -120);
    scene.add(earth);
    scene.add(instanced(boulderGeometry(7, 1), mossyGranite(), Array.from({ length: 40 }, (_, i) => ({ p: new THREE.Vector3(-30 + rnd.value(i, 1) * (FIELD + 60), 0, -12 - rnd.value(1, i) * 40), s: 0.4 + rnd.value(i, i) * 1.6, r: i }))));
  } else {
    // Savanna: an instanced msasa woodland behind the field (two meshes, hundreds of trees).
        const spots = Array.from({ length: 220 }, (_, i) => {
      const x = -40 + rnd.value(i * 1.3, 2) * (FIELD + 90), z = -10 - rnd.value(3, i * 1.9) * 55;
      return { p: new THREE.Vector3(x, 0, z), s: 1.2 + rnd.value(i, 7) * 1.6, r: i * 1.7, tint: new THREE.Color().setHSL(0.24 + rnd.value(i, 9) * 0.08, 0.45, 0.32 + rnd.value(9, i) * 0.12) };
    });
    scene.add(woodland(spots));
    // Swaying grass on either side of the throwing line.
    scene.add(meadow(Array.from({ length: 2600 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      return { p: new THREE.Vector3(-12 + rnd.value(i * 0.7, 61) * (FIELD + 26), 0, side * (4.5 + rnd.value(61, i * 0.9) * 9)), s: 1 + rnd.value(i, 67), r: i, tint: new THREE.Color().setHSL(0.22 + rnd.value(i, 71) * 0.07, 0.55, 0.2 + rnd.value(71, i) * 0.12) };
    })));
        scene.add(instanced(boulderGeometry(3, 1), mossyGranite(), Array.from({ length: 26 }, (_, i) => ({ p: new THREE.Vector3(-20 + rnd.value(i, 4) * (FIELD + 40), 0.2, -7 - rnd.value(4, i) * 6), s: 0.5 + rnd.value(i, i) * 1.2, r: i }))));
    const big = baobab(2, 1.4);
    big.position.set(FIELD + 14, 0, -16);
    scene.add(big);
  }

  // The catapult at the throwing spot.
  const cat = catapult();
  cat.scale.setScalar(1.6);
  cat.position.set(-1.9, 0, 0);
  scene.add(cat);
  const arm = cat.getObjectByName('arm')!;

  // Things in the way: baobab trees sized to the wall the physics uses.
  for (const w of first.world.walls ?? []) {
    const tree = baobab(1, (w.h * k) / 5.8);
    tree.position.set(((w.x1 + w.x2) / 2) * k, 0, 0);
    scene.add(tree);
  }

  // The target: a basket, on a hut roof when it's raised.
  const t = first.world.target;
  const tx = ((t.x1 + t.x2) / 2) * k, tw = (t.x2 - t.x1) * k;
  if (t.y > 0) {
    const hut = new THREE.Mesh(new THREE.BoxGeometry((t.x2 - t.x1 + 4) * k, t.y * k, 4), M.paint('#e9d8b4'));
    hut.position.set(tx, (t.y * k) / 2, 0);
    hut.castShadow = hut.receiveShadow = true;
    scene.add(hut);
    const roof = new THREE.Mesh(new THREE.BoxGeometry((t.x2 - t.x1 + 4.4) * k, 0.25, 4.4), M.wood());
    roof.position.set(tx, t.y * k + 0.1, 0);
    roof.castShadow = roof.receiveShadow = true;
    scene.add(roof);
  }
  const bask = basket(tw);
  bask.position.set(tx, t.y * k + (t.y > 0 ? 0.22 : 0), 0);
  scene.add(bask);
  // A glowing ring marks the target, so it's easy to see from far away.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(tw / 2 + 0.25, 0.06, 8, 48).rotateX(Math.PI / 2), M.tealGlow());
  ring.position.copy(bask.position).add(new THREE.Vector3(0, 0.05, 0));
  scene.add(ring);

  // Distance posts every 10 m (50 m on the Moon), with small glowing caps.
  const step = first.size > 100 ? 50 : 10;
  const posts = Array.from({ length: Math.floor(first.size / step) + 1 }, (_, i) => ({ p: new THREE.Vector3(i * step * k, 0, 3.2), s: 1 }));
  scene.add(instanced(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8).translate(0, 0.35, 0), M.navy(), posts));
  scene.add(instanced(new THREE.SphereGeometry(0.12, 12, 8).translate(0, 0.75, 0), M.tealGlow(), posts));

  // Wind flag.
  let flag: THREE.Mesh | null = null;
  if (first.world.wind) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 8).translate(0, 2, 0), M.steel());
    pole.position.set(FIELD * 0.55, 0, -3);
    pole.castShadow = true;
    scene.add(pole);
    const flagGeo = new THREE.PlaneGeometry(1.6, 0.9, 12, 4).translate(Math.sign(first.world.wind) * 0.8, 3.5, 0);
    flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: '#c8302b', side: THREE.DoubleSide, roughness: 0.7 }));
    flag.userData.base = (flagGeo.attributes.position as THREE.BufferAttribute).array.slice();
    flag.position.copy(pole.position);
    flag.castShadow = true;
    scene.add(flag);
  }

  // The mango, and the ghost trails of earlier throws.
  const ball = mango(0.62);
  scene.add(ball);
  const trailGroup = new THREE.Group();
  scene.add(trailGroup);
  const trailMat = (i: number, n: number) => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffe3a1', emissiveIntensity: 0.6, transparent: true, opacity: 0.2 + 0.5 * ((i + 1) / n), depthWrite: false });
  let shownTrails: Point[][] | null = null;

  ctx.fitShadow(new THREE.Box3(new THREE.Vector3(-6, 0, -12), new THREE.Vector3(FIELD + 6, Math.max(14, (first.world.walls?.[0]?.h ?? 0) * k + 4), 10)));

  // Camera: side-on, a little above, looking along the field.
  const camTarget = new THREE.Vector3(FIELD / 2, 4, 0);
  camera.fov = 36;
  camera.position.set(FIELD / 2, 7, 36);
  camera.lookAt(camTarget);
  const look = camTarget.clone();
  const ballWorld = new THREE.Vector3();
  let armAngle = first.angle;

  return {
    update: (p: LaunchProps, dt: number, time: number) => {
      // The arm swings to the chosen angle, and flicks forward while a throw is in the air.
      armAngle = damp(armAngle, p.ball ? 85 : p.angle, p.ball ? 18 : 10, dt);
      arm.rotation.z = THREE.MathUtils.degToRad(armAngle);
      if (p.ball) {
        ballWorld.set(p.ball.x * k, p.ball.y * k + 0.62, 0);
        ball.rotation.z -= dt * 8;
      } else {
        // Resting in the catapult cup.
        const a = THREE.MathUtils.degToRad(armAngle);
        ballWorld.set(-1.9 + (Math.cos(a) * 2.15 - Math.sin(a) * 0.12) * 1.6, (1.45 + Math.sin(a) * 2.15 + Math.cos(a) * 0.12) * 1.6 + 0.55, 0);
      }
      ball.position.copy(ballWorld);
      ring.rotation.y = time * 0.8;
      (ring.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2 + Math.sin(time * 3) * 0.8;

      if (p.trails !== shownTrails) {
        shownTrails = p.trails;
        trailGroup.children.forEach((c) => { const m = c as THREE.Mesh; m.geometry.dispose(); (m.material as THREE.Material).dispose(); });
        trailGroup.clear();
        p.trails.forEach((tr, i) => {
          if (tr.length < 2) return;
          const curve = new THREE.CatmullRomCurve3(tr.map((q) => new THREE.Vector3(q.x * k, q.y * k + 0.62, 0)));
          trailGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(200, tr.length * 2), 0.07, 6), trailMat(i, p.trails.length)));
        });
      }
      if (flag) {
        const pos = flag.geometry.attributes.position as THREE.BufferAttribute;
        const base = flag.userData.base as Float32Array;
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3]!;
          pos.setZ(i, Math.sin(x * 3 + time * 6) * 0.15 * Math.abs(x));
        }
        pos.needsUpdate = true;
        flag.geometry.computeVertexNormals();
      }
      // Follow the mango a little when it flies, then drift back.
      look.x = damp(look.x, p.ball ? THREE.MathUtils.clamp(ballWorld.x, 6, FIELD - 6) : FIELD / 2, 3, dt);
      look.y = damp(look.y, p.ball ? Math.max(4, ballWorld.y * 0.6) : 4, 3, dt);
      camera.position.x = damp(camera.position.x, look.x, 2.5, dt);
      if (!ctx.reducedMotion) camera.position.y = 7 + Math.sin(time * 0.3) * 0.25;
      camera.lookAt(look);
    },
    focus: () => ballWorld,
  };
}

export default function LaunchLab3D({ props, onFallback }: { props: LaunchProps; onFallback: (r: string) => void }) {
  // Remount per level: each level is its own little world.
  return (
    <Stage3D
      key={props.levelKey}
      className="aspect-[16/8] w-full"
      setup={(ctx) => build(ctx, props)}
      props={props}
      dof={{ aperture: 0.00018, maxblur: 0.005 }}
      bloom={{ strength: 0.55, radius: 0.4, threshold: 0.94 }}
      godRays={props.world.g < 5 ? false : { strength: 0.35, threshold: 0.78 }}
      onFallback={onFallback}
    />
  );
}
