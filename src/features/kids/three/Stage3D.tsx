/**
 * The shared 3D stage: renderer, lighting, shadows and post-processing for every Kids Zone scene.
 *
 * - PBR lighting: an image-based environment (RoomEnvironment through PMREM) for reflections,
 *   a warm sun with soft shadow maps, and a sky/ground hemisphere fill.
 * - Post-processing: depth of field (BokehPass) that focuses on whatever the scene says matters,
 *   bloom (UnrealBloomPass) so emissive materials glow, then tone mapping (OutputPass).
 * - Safety: if WebGL fails, or frames are slow for the first couple of seconds, it calls
 *   onFallback so the game swaps back to its 2D view (and the device is remembered as slow).
 * - The canvas is decorative for screen readers: each game keeps its own text description and
 *   accessible controls around it.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isForced3D, markSlow, prefersReducedMotion } from './capability';
import { godRaysPass, gradePass, ZIM_GOLDEN, type Grade } from './passes';
import { WIND } from './foliage';

export interface StageContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  sun: THREE.DirectionalLight;
  /** Fit the sun's shadow camera around a box so shadows stay sharp. */
  fitShadow: (box: THREE.Box3) => void;
  reducedMotion: boolean;
  /** Turn a screen point (CSS pixels inside the canvas) into a ray for picking. */
  raycast: (clientX: number, clientY: number, objects: THREE.Object3D[]) => THREE.Intersection | null;
}

export interface SceneHandle<P> {
  /** Called every frame with the latest props, the frame time and the total time (seconds). */
  update?: (props: P, dt: number, t: number) => void;
  /** World point the depth of field should keep sharp. */
  focus?: () => THREE.Vector3 | null;
  /** Where the light shafts come from (world space). Defaults to far along the sun's direction. */
  lightSource?: () => THREE.Vector3;
  dispose?: () => void;
}

export interface Stage3DProps<P> {
  setup: (ctx: StageContext) => SceneHandle<P>;
  props: P;
  className?: string;
  /** Sky colour behind everything. */
  background?: string;
  fog?: { color: string; near: number; far: number };
  dof?: { aperture: number; maxblur: number } | false;
  bloom?: { strength: number; radius: number; threshold: number } | false;
  exposure?: number;
  /** Screen-space volumetric light shafts from the sun. */
  godRays?: { strength: number; threshold: number } | false;
  /** Colour grade applied after tone mapping. */
  grade?: Grade | false;
  onFallback?: (reason: string) => void;
  onPointer?: (e: PointerEvent, ctx: StageContext) => void;
}

export function Stage3D<P>({ setup, props, className, background = '#cfe8f2', fog, dof = { aperture: 0.00025, maxblur: 0.006 }, bloom = { strength: 0.7, radius: 0.5, threshold: 0.92 }, exposure = 1.05, godRays = false, grade = ZIM_GOLDEN, onFallback, onPointer }: Stage3DProps<P>) {
  const host = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const pointerRef = useRef(onPointer);
  pointerRef.current = onPointer;
  const fallbackRef = useRef(onFallback);
  fallbackRef.current = onFallback;

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      // Software-only rendering counts as "no 3D" for real users; ?view=3d (tests) allows it.
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !isForced3D() });
    } catch (e) {
      fallbackRef.current?.(`WebGL could not start: ${(e as Error).message}`);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(background);
    if (fog) scene.fog = new THREE.Fog(fog.color, fog.near, fog.far);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.4;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 600);
    const hemi = new THREE.HemisphereLight('#dff3ff', '#6b5a3a', 0.55);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff1d6', 2.6);
    sun.position.set(18, 30, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 4;
    scene.add(sun, sun.target);

    const fitShadow = (box: THREE.Box3) => {
      const c = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3()).length() / 2;
      sun.target.position.copy(c);
      sun.position.copy(c).add(new THREE.Vector3(0.45, 0.8, 0.35).normalize().multiplyScalar(size * 2));
      const cam = sun.shadow.camera;
      cam.left = cam.bottom = -size; cam.right = cam.top = size; cam.near = 0.1; cam.far = size * 4;
      cam.updateProjectionMatrix();
    };

    const ray = new THREE.Raycaster();
    const ctx: StageContext = {
      scene, camera, renderer, sun, fitShadow, reducedMotion: prefersReducedMotion(),
      raycast: (x, y, objects) => {
        const r = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
        return ray.intersectObjects(objects, true)[0] ?? null;
      },
    };

    let handle: SceneHandle<P>;
    try {
      handle = setup(ctx);
    } catch (e) {
      renderer.dispose(); el.removeChild(renderer.domElement);
      fallbackRef.current?.(`3D scene failed: ${(e as Error).message}`);
      return;
    }

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bokeh = dof ? new BokehPass(scene, camera, { focus: 20, aperture: dof.aperture, maxblur: dof.maxblur }) : null;
    if (bokeh) composer.addPass(bokeh);
    const rays = godRays ? godRaysPass() : null;
    if (rays) { rays.uniforms.strength!.value = godRays ? godRays.strength : 0; rays.uniforms.threshold!.value = godRays ? godRays.threshold : 1; composer.addPass(rays); }
    const bloomPass = bloom ? new UnrealBloomPass(new THREE.Vector2(256, 256), bloom.strength, bloom.radius, bloom.threshold) : null;
    if (bloomPass) composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    const gradeP = grade ? gradePass(grade) : null;
    if (gradeP) composer.addPass(gradeP);

    const resize = () => {
      const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const onDown = (e: PointerEvent) => pointerRef.current?.(e, ctx);
    renderer.domElement.addEventListener('pointerdown', onDown);

    // Pause when the canvas is off screen or the tab is hidden, so phones don't burn battery.
    let visible = true;
    const io = new IntersectionObserver(([en]) => { visible = !!en?.isIntersecting; }, { rootMargin: '100px' });
    io.observe(el);

    const lost = (e: Event) => { e.preventDefault(); fallbackRef.current?.('The graphics card reset.'); };
    renderer.domElement.addEventListener('webglcontextlost', lost);

    const clock = new THREE.Timer();
    const focusPoint = new THREE.Vector3(), sunFar = new THREE.Vector3(), sunNdc = new THREE.Vector3();
    let frames = 0, slowFrames = 0, raf = 0, stopped = false;
    const watchSlow = !isForced3D();
    const loop = (now: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(loop);
      clock.update(now);
      if (!visible || document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      WIND.time.value = clock.getElapsed();
      handle.update?.(propsRef.current, dt, clock.getElapsed());
      if (bokeh) {
        const f = handle.focus?.();
        if (f) (bokeh.uniforms as unknown as { focus: { value: number } }).focus.value = camera.position.distanceTo(focusPoint.copy(f));
      }
      if (rays) {
        // Project the light source to the screen; fade the shafts out when it's behind the camera or far off screen.
        const src = handle.lightSource?.() ?? sunFar.copy(sun.position).sub(sun.target.position).normalize().multiplyScalar(400).add(camera.position);
        const ndc = sunNdc.copy(src).project(camera);
        rays.uniforms.sun!.value.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5);
        const off = Math.max(Math.abs(ndc.x), Math.abs(ndc.y));
        rays.uniforms.visible!.value = ndc.z > 1 ? 0 : THREE.MathUtils.clamp(1.6 - off * 0.6, 0, 1);
      }
      if (gradeP) gradeP.uniforms.time!.value = (gradeP.uniforms.time!.value + dt) % 100;
      composer.render(dt);
      // Frame check: after a short warm-up, if most frames take over 45 ms (under ~22 fps), give up.
      frames++;
      if (watchSlow && frames > 20 && frames <= 110) {
        if (dt > 0.045) slowFrames++;
        if (frames === 110 && slowFrames > 60) { markSlow(); fallbackRef.current?.('3D was too slow on this device.'); }
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      handle.dispose?.();
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry?.dispose(); });
      envRT.dispose(); pmrem.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
    // The scene is built once per mount; props flow in through propsRef every frame.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={host} className={className} />;
}

/** Smoothly move a number toward a target: frame-rate independent easing. */
export const damp = (current: number, target: number, lambda: number, dt: number) => current + (target - current) * (1 - Math.exp(-lambda * dt));
