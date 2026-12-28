/**
 * Robo Maze in 3D: Zuva the sun robot follows the child's program across a board on the savanna.
 * The maze rules stay in maze-engine.ts; this draws the board, the robot and the mango.
 */
import * as THREE from 'three';
import type { MazeLevel } from '../games/maze-engine';
import { Stage3D, damp, type StageContext } from './Stage3D';
import { M, boulderGeometry, instanced, mango, msasaGeometry, terrain, zuvaRobot } from './models';
import { grass, makeNoise, soil } from './textures';

export interface MazeProps { level: MazeLevel; levelKey: number; robot: { r: number; c: number; rot: number; crashed?: boolean }; won: boolean }

function build(ctx: StageContext, first: MazeProps) {
  const { scene, camera } = ctx;
  const rows = first.level.rows;
  const R = rows.length, C = Math.max(...rows.map((r) => r.length));
  const rnd = makeNoise(first.levelKey + 1);
  const cx = (C - 1) / 2, cz = (R - 1) / 2;
  const at = (r: number, c: number) => new THREE.Vector3(c - cx, 0, r - cz);

  scene.background = new THREE.Color('#bfe3f2');
  scene.fog = new THREE.Fog('#cfe8ef', 18, 60);

  // Savanna ground around a raised board.
  const g = grass();
  const ground = new THREE.Mesh(terrain(80, 80, 90, 3, (x, z) => Math.min(1, Math.max(0, Math.hypot(x, z) - Math.max(R, C)) / 6)), new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, roughnessMap: g.roughnessMap, roughness: 1 }));
  ground.position.y = -0.36;
  ground.receiveShadow = true;
  scene.add(ground);
  const s = soil();
  const board = new THREE.Mesh(new THREE.BoxGeometry(C + 0.6, 0.4, R + 0.6), new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughness: 0.95, color: '#c98e5f' }));
  board.position.y = -0.2;
  board.receiveShadow = board.castShadow = true;
  scene.add(board);

  // Path tiles and obstacles, each kind as one instanced mesh.
  const path: { p: THREE.Vector3; s: number; tint?: THREE.Color }[] = [];
  const rocks: { p: THREE.Vector3; s: number; r: number }[] = [];
  const trees: { p: THREE.Vector3; s: number; r: number }[] = [];
  rows.forEach((row, r) => row.split('').forEach((ch, c) => {
    const p = at(r, c);
    if (ch === '#') ((r + c) % 3 === 0 ? trees : rocks).push({ p: p.clone().setY(ch === '#' && (r + c) % 3 === 0 ? 0 : 0.28), s: (r + c) % 3 === 0 ? 0.55 : 0.36 + rnd.value(r, c) * 0.08, r: r * 3 + c });
    else path.push({ p: p.clone().setY(0.02), s: 1, tint: new THREE.Color().setHSL(0.1, 0.45, 0.72 + rnd.value(c, r) * 0.06) });
  }));
  const tile = new THREE.BoxGeometry(0.9, 0.08, 0.9);
  scene.add(instanced(tile, new THREE.MeshStandardMaterial({ roughness: 0.8, map: s.map }), path));
  if (rocks.length) scene.add(instanced(boulderGeometry(4, 2), M.granite(), rocks));
  if (trees.length) {
    const { trunk, crown } = msasaGeometry();
    scene.add(instanced(trunk, M.bark(), trees));
    scene.add(instanced(crown, M.leaves(), trees));
  }
  // A ring of trees around the board (one more instanced batch).
  const { trunk: t2, crown: c2 } = msasaGeometry();
  const ringTrees = Array.from({ length: 70 }, (_, i) => {
    const a = (i / 70) * Math.PI * 2 + rnd.value(i, 1);
    const d = Math.max(R, C) * 0.9 + 3 + rnd.value(1, i) * 14;
    return { p: new THREE.Vector3(Math.cos(a) * d, -0.36, Math.sin(a) * d), s: 0.9 + rnd.value(i, i) * 1.1, r: i };
  });
  scene.add(instanced(t2, M.bark(), ringTrees));
  scene.add(instanced(c2, M.leaves(), ringTrees));

  // The goal: a mango on a glowing ring.
  let goal = new THREE.Vector3();
  rows.forEach((row, r) => { const c = row.indexOf('G'); if (c >= 0) goal = at(r, c); });
  const fruit = mango(0.26);
  fruit.position.copy(goal).setY(0.45);
  scene.add(fruit);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 40).rotateX(Math.PI / 2), M.tealGlow());
  halo.position.copy(goal).setY(0.08);
  scene.add(halo);

  // Zuva the robot.
  const bot = zuvaRobot();
  bot.scale.setScalar(0.36);
  scene.add(bot);
  const rays = bot.getObjectByName('rays')!;
  const pos = at(first.robot.r, first.robot.c);
  let heading = Math.PI - THREE.MathUtils.degToRad(first.robot.rot);
  bot.position.copy(pos).setY(0.42);

  ctx.fitShadow(new THREE.Box3(new THREE.Vector3(-C / 2 - 2, -1, -R / 2 - 2), new THREE.Vector3(C / 2 + 2, 2, R / 2 + 2)));

  // Camera: high and in front, far enough to fit the board.
  const span = Math.max(C, R * 1.3);
  camera.position.set(0, span * 0.8 + 2.2, span * 0.5 + 1.9);
  camera.lookAt(0, -0.1, 0.25);
  let wonT = 0;

  return {
    update: (p: MazeProps, dt: number, time: number) => {
      const target = at(p.robot.r, p.robot.c);
      bot.position.x = damp(bot.position.x, target.x, 9, dt);
      bot.position.z = damp(bot.position.z, target.z, 9, dt);
      const want = Math.PI - THREE.MathUtils.degToRad(p.robot.rot);
      heading = damp(heading, want, 10, dt);
      bot.rotation.y = heading;
      bot.position.y = 0.42 + (ctx.reducedMotion ? 0 : Math.sin(time * 4) * 0.035);
      if (p.robot.crashed) bot.position.x += Math.sin(time * 60) * 0.03;
      rays.rotation.z += dt * (p.won ? 6 : 1.2);
      halo.rotation.z = time;
      if (p.won) {
        wonT += dt;
        const k = Math.max(0, 1 - wonT * 1.6);
        fruit.scale.setScalar(1 + wonT * 2 > 1.5 ? k : 1 + wonT * 2);
        (halo.material as THREE.MeshStandardMaterial).emissiveIntensity = 3 + Math.sin(time * 14) * 2;
      } else {
        wonT = 0;
        fruit.scale.setScalar(1);
        fruit.position.y = 0.45 + (ctx.reducedMotion ? 0 : Math.sin(time * 2.5) * 0.05);
        fruit.rotation.y = time * 0.8;
      }
    },
    focus: () => bot.position,
  };
}

export default function RoboMaze3D({ props, onFallback, label }: { props: MazeProps; onFallback: (r: string) => void; label: string }) {
  return (
    <div role="img" aria-label={label} className="w-full">
      <Stage3D
        key={props.levelKey}
        className="aspect-[4/3] w-full"
        setup={(ctx) => build(ctx, props)}
        props={props}
        dof={{ aperture: 0.0006, maxblur: 0.005 }}
        bloom={{ strength: 0.55, radius: 0.4, threshold: 0.95 }}
        onFallback={onFallback}
      />
    </div>
  );
}
