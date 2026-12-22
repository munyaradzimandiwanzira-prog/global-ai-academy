/**
 * Block Studio: the Kids Zone's block-coding studio. Snap blocks together to make sprites move,
 * talk, draw and play music, build games, and save projects. Blocks are Blockly (Apache-2.0);
 * the runtime (engine.ts) and the characters (the Kids Zone's own art) are ours.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Blockly from 'blockly/core';
import { ArrowLeft, MaterialIcon, Play, X } from '@/components/icons';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { defineBlocks, setSpriteNames, studioTheme, TOOLBOX } from './blocks';
import { Engine, STAGE_H, STAGE_W, type SpriteState, type WorkspaceJson } from './engine';
import { BACKDROPS, CHARACTERS } from './library';
import { blankProject, MAX_SPRITES, newSprite, parseProject, serialiseProject, TEMPLATES, type Project } from './project';
import { characterSrc, playSounds, StageRenderer } from './stage';

const STORE = 'skuru.studio.project.v1';
const KEY_NAMES: Record<string, string> = { ' ': 'space', Spacebar: 'space' };
const keyName = (e: KeyboardEvent) => KEY_NAMES[e.key] ?? (e.key.length === 1 ? e.key.toLowerCase() : e.key);
const isTyping = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || (t instanceof HTMLElement && t.isContentEditable);

function loadSaved(): Project {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) { const r = parseProject(raw); if ('project' in r) return r.project; }
  } catch { /* storage can be unavailable */ }
  return TEMPLATES[0]!.make();
}

/** Variables are shared by all sprites, so every sprite's workspace gets the full list. */
function allVariables(sprites: SpriteState[]) {
  const seen = new Map<string, { name: string; id: string }>();
  for (const s of sprites) for (const v of s.blocks.variables ?? []) if (!seen.has(v.id)) seen.set(v.id, v);
  return [...seen.values()];
}

export default function BlockStudio() {
  const engine = useMemo(() => new Engine(), []);
  const [project, setProject] = useState<Project>(loadSaved);
  const [selected, setSelected] = useState(() => project.sprites[0]!.id);
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [picker, setPicker] = useState(false);
  const [, setTick] = useState(0);
  const blocklyDiv = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const loading = useRef(false);
  const projectRef = useRef(project);
  projectRef.current = project;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const sprite = project.sprites.find((s) => s.id === selected) ?? project.sprites[0]!;

  const save = useCallback(() => {
    try { localStorage.setItem(STORE, serialiseProject(projectRef.current)); } catch { /* full or blocked */ }
  }, []);

  /** Shows one sprite's blocks in the workspace. */
  const showBlocks = useCallback((s: SpriteState) => {
    const ws = wsRef.current;
    if (!ws) return;
    loading.current = true;
    const json: WorkspaceJson = { ...s.blocks, variables: allVariables(projectRef.current.sprites) };
    try { Blockly.serialization.workspaces.load(json as object, ws); } catch { ws.clear(); }
    loading.current = false;
  }, []);

  // Blockly workspace: created once.
  useEffect(() => {
    if (!blocklyDiv.current) return;
    defineBlocks();
    setSpriteNames(() => projectRef.current.sprites.filter((s) => s.id !== selectedRef.current).map((s) => s.name));
    const ws = Blockly.inject(blocklyDiv.current, {
      toolbox: TOOLBOX, renderer: 'zelos', theme: studioTheme(), media: '/blockly-media/', sounds: false, trashcan: true,
      zoom: { controls: true, wheel: false, startScale: 0.68, maxScale: 1.6, minScale: 0.35, scaleSpeed: 1.15 },
      move: { scrollbars: true, drag: true, wheel: true }, grid: { spacing: 28, length: 2, colour: '#DFE6F0', snap: false },
    });
    wsRef.current = ws;
    showBlocks(projectRef.current.sprites.find((s) => s.id === selectedRef.current) ?? projectRef.current.sprites[0]!);
    let timer: number | undefined;
    ws.addChangeListener((e) => {
      if (loading.current || e.isUiEvent) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const s = projectRef.current.sprites.find((x) => x.id === selectedRef.current);
        if (!s) return;
        s.blocks = Blockly.serialization.workspaces.save(ws) as WorkspaceJson;
        engine.indexVariables();
        save();
      }, 250);
    });
    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    ro.observe(blocklyDiv.current);
    return () => { ro.disconnect(); window.clearTimeout(timer); ws.dispose(); wsRef.current = null; };
  }, [engine, save, showBlocks]);

  // Stage: engine + renderer + animation loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    engine.load(projectRef.current.sprites, projectRef.current.backdrop);
    engine.onStop = () => setRunning(false);
    const renderer = new StageRenderer(canvas, Math.min(2, window.devicePixelRatio || 1) * 1.5);
    let raf = 0, last = 0, wasRunning = false;
    const frame = (now: number) => {
      engine.step(now);
      renderer.draw(engine);
      playSounds(engine, mutedRef.current);
      if (engine.running !== wasRunning) { wasRunning = engine.running; setRunning(wasRunning); }
      if (now - last > 250) { last = now; setTick((t) => (t + 1) % 1e6); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    (canvas as unknown as { _renderer: StageRenderer })._renderer = renderer;
    return () => { cancelAnimationFrame(raf); engine.stop(false); };
  }, [engine]);

  // Keyboard for "when key pressed" and "key pressed?" (not while typing in a field).
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = keyName(e);
      if (engine.running && (k === 'space' || k.startsWith('Arrow'))) e.preventDefault();
      if (!e.repeat) engine.keyDown(k);
    };
    const up = (e: KeyboardEvent) => engine.keyUp(keyName(e));
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [engine]);

  // Leaving the page or hiding it stops the program and saves.
  useEffect(() => {
    const away = () => { if (document.visibilityState === 'hidden') { engine.stop(false); save(); } };
    document.addEventListener('visibilitychange', away);
    window.addEventListener('beforeunload', save);
    return () => { document.removeEventListener('visibilitychange', away); window.removeEventListener('beforeunload', save); save(); };
  }, [engine, save]);

  // ── Actions ──────────────────────────────────────────────────────────────────
  const commit = (p: Project) => { setProject({ ...p }); projectRef.current = p; save(); };
  const select = (id: string) => {
    const s = project.sprites.find((x) => x.id === id);
    if (!s || id === selected) return;
    setSelected(id); selectedRef.current = id;
    showBlocks(s);
  };
  const openProject = (p: Project, tidy = false) => {
    engine.stop(false);
    (canvasRef.current as unknown as { _renderer?: StageRenderer })?._renderer?.clearPen();
    engine.load(p.sprites, p.backdrop);
    commit(p);
    setSelected(p.sprites[0]!.id); selectedRef.current = p.sprites[0]!.id;
    if (tidy) {
      // Starter projects are laid out by Blockly itself, so scripts never overlap.
      for (const s of p.sprites) { showBlocks(s); wsRef.current?.cleanUp(); s.blocks = Blockly.serialization.workspaces.save(wsRef.current!) as WorkspaceJson; }
      save();
    }
    showBlocks(p.sprites[0]!);
  };
  const run = () => { engine.mouse.down = false; engine.run(); setRunning(true); };
  const stop = () => { engine.stop(); setRunning(false); };
  const addSprite = (char: string) => {
    if (project.sprites.length >= MAX_SPRITES) { toast.error(`A project can have up to ${MAX_SPRITES} sprites.`); return; }
    const base = CHARACTERS.find((c) => c.id === char)!.name;
    let name = base, i = 2;
    while (project.sprites.some((s) => s.name === name)) name = `${base} ${i++}`;
    const s = newSprite(char, name, Math.round(Math.random() * 200 - 100), Math.round(Math.random() * 120 - 60));
    project.sprites.push(s);
    engine.indexVariables();
    commit(project);
    setPicker(false);
    setSelected(s.id); selectedRef.current = s.id;
    showBlocks(s);
  };
  const removeSprite = (id: string) => {
    if (project.sprites.length <= 1) return;
    const s = project.sprites.find((x) => x.id === id)!;
    if ((s.blocks.blocks?.blocks?.length ?? 0) > 0 && !window.confirm(`Delete ${s.name} and its blocks?`)) return;
    project.sprites = project.sprites.filter((x) => x.id !== id);
    engine.sprites = project.sprites;
    commit(project);
    if (selected === id) { setSelected(project.sprites[0]!.id); selectedRef.current = project.sprites[0]!.id; showBlocks(project.sprites[0]!); }
  };
  const setProp = (patch: Partial<SpriteState>) => { Object.assign(sprite, patch); commit(project); };
  const setBackdrop = (b: string) => { project.backdrop = b; engine.backdrop = b; commit(project); };
  const download = () => {
    const blob = new Blob([serialiseProject(project)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(project.title || 'my-project').replace(/[^\w-]+/g, '-').toLowerCase()}.skuru.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    const r = parseProject(await file.text());
    if ('error' in r) { toast.error(r.error); return; }
    openProject(r.project);
    toast.success(`Opened “${r.project.title}”.`);
  };
  const useTemplate = (id: string) => {
    const t = TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    if (!window.confirm(`Open “${t.title}”? Your current project will be replaced. Save it to a file first if you want to keep it.`)) return;
    openProject(t.make(), true);
  };

  // Stage pointer: click a sprite to run its click scripts, or drag it to place it.
  const drag = useRef<{ s: SpriteState; dx: number; dy: number; moved: boolean; x: number; y: number } | null>(null);
  const toStage = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * STAGE_W - STAGE_W / 2, y: STAGE_H / 2 - ((e.clientY - r.top) / r.height) * STAGE_H };
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toStage(e);
    engine.mouse = { ...p, down: true };
    const s = engine.spriteAt(p.x, p.y);
    if (s) { drag.current = { s, dx: s.x - p.x, dy: s.y - p.y, moved: false, x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toStage(e);
    engine.mouse.x = p.x; engine.mouse.y = p.y;
    const d = drag.current;
    if (d && (d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4)) {
      d.moved = true;
      d.s.x = Math.round(Math.max(-STAGE_W / 2, Math.min(STAGE_W / 2, p.x + d.dx)));
      d.s.y = Math.round(Math.max(-STAGE_H / 2, Math.min(STAGE_H / 2, p.y + d.dy)));
    }
  };
  const onUp = () => {
    engine.mouse.down = false;
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) { select(d.s.id); save(); } else engine.clickSprite(d.s);
  };

  const field = 'w-full rounded-lg border border-[#D5DCE8] bg-white px-2 py-1.5 text-sm text-[#142B52] tabular';
  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col bg-[#EEF3FA] text-[#142B52]">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#D5DCE8] bg-white px-3 py-2">
        <Link to="/kids" className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#EEF3FA]" aria-label="Back to the Kids Zone"><ArrowLeft className="text-[22px]" /></Link>
        <span className="hidden font-display text-lg font-extrabold sm:inline">Block Studio</span>
        <label className="sr-only" htmlFor="studio-title">Project name</label>
        <input id="studio-title" value={project.title} maxLength={60} onChange={(e) => { project.title = e.target.value; commit(project); }}
          className="h-10 min-w-0 flex-1 rounded-lg border border-[#D5DCE8] px-3 text-[15px] font-semibold sm:max-w-xs" />
        <div className="flex items-center gap-2">
          <button type="button" onClick={run} className="flex h-11 items-center gap-1.5 rounded-full bg-[#3FAF5A] px-5 font-bold text-white shadow-sm hover:bg-[#35994D]" aria-label="Run the program">
            <Play className="text-[22px]" /> Run
          </button>
          <button type="button" onClick={stop} disabled={!running} className="flex h-11 items-center gap-1.5 rounded-full bg-[#E5484D] px-4 font-bold text-white shadow-sm hover:bg-[#CF3B40] disabled:opacity-40" aria-label="Stop the program">
            <span className="h-3.5 w-3.5 rounded-sm bg-white" aria-hidden="true" /> Stop
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#EEF3FA]" aria-label={muted ? 'Turn sound on' : 'Turn sound off'} aria-pressed={muted}>
            <MaterialIcon name={muted ? 'volume_off' : 'volume_up'} className="text-[22px]" />
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
          <label className="sr-only" htmlFor="studio-template">Start from</label>
          <select id="studio-template" value="" onChange={(e) => useTemplate(e.target.value)} className="h-10 rounded-lg border border-[#D5DCE8] bg-white px-2 font-semibold">
            <option value="">Start from…</option>
            <option value="" disabled>──────────</option>
            {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <button type="button" onClick={() => { if (window.confirm('Start a new, empty project? Save this one to a file first if you want to keep it.')) openProject(blankProject()); }} className="h-10 rounded-lg px-3 font-semibold hover:bg-[#EEF3FA]">New</button>
          <label className="flex h-10 cursor-pointer items-center rounded-lg px-3 font-semibold hover:bg-[#EEF3FA]">
            Open file<input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <button type="button" onClick={download} className="h-10 rounded-lg bg-[#142B52] px-3 font-semibold text-white hover:bg-[#0E1F3D]">Save to file</button>
        </div>
      </div>

      {/* Phones: stage, then blocks, then sprites. Wide screens: blocks on the left, stage and sprites on the right. */}
      <div className="grid flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(360px,520px)] lg:grid-rows-[auto_1fr]">
        {/* Blocks */}
        <section aria-label={`Blocks for ${sprite.name}`} className="order-2 flex min-h-[520px] flex-col overflow-hidden rounded-2xl border border-[#D5DCE8] bg-white lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <p className="flex items-center gap-2 border-b border-[#E3E9F2] px-3 py-2 text-sm">
            <img src={characterSrc(sprite.character)} alt="" className="h-7 w-7" />
            <span>Blocks for <strong>{sprite.name}</strong>. Drag blocks from the left and snap them together.</span>
          </p>
          <div ref={blocklyDiv} className="min-h-[480px] flex-1" />
        </section>

        {/* Stage */}
          <div className="order-1 min-w-0 overflow-hidden rounded-2xl border border-[#D5DCE8] bg-white p-2 lg:order-none lg:col-start-2 lg:row-start-1">
            <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
              tabIndex={0} aria-label="Stage. Press Run to start the program. Arrow keys and letters work while it runs."
              className="block aspect-[4/3] w-full touch-none rounded-xl bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#3D8BFD]" />
            <p className="mt-2 flex flex-wrap justify-between gap-2 px-1 font-mono text-[11px] text-[#5B6B84]">
              <span>{running ? 'Running' : 'Stopped'} · drag a sprite to move it, click it to run its click scripts</span>
              <span>x {Math.round(engine.mouse.x)} · y {Math.round(engine.mouse.y)}</span>
            </p>
          </div>

        {/* Sprites */}
        <div className="order-3 min-w-0 lg:order-none lg:col-start-2 lg:row-start-2">
          <div className="rounded-2xl border border-[#D5DCE8] bg-white p-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <label className="col-span-2 text-xs font-semibold">Sprite name
                <input value={sprite.name} maxLength={30} onChange={(e) => setProp({ name: e.target.value || sprite.name })} className={cn(field, 'mt-1')} />
              </label>
              {([['x', 'X'], ['y', 'Y'], ['size', 'Size %'], ['dir', 'Direction']] as const).map(([k, label]) => (
                <label key={k} className="text-xs font-semibold">{label}
                  <input type="number" value={Math.round(sprite[k])} onChange={(e) => setProp({ [k]: Number(e.target.value) || 0 } as Partial<SpriteState>)} className={cn(field, 'mt-1')} />
                </label>
              ))}
              <label className="flex items-end gap-2 text-xs font-semibold">
                <input type="checkbox" checked={sprite.visible} onChange={(e) => setProp({ visible: e.target.checked })} className="h-5 w-5 accent-[#3D8BFD]" /> Show
              </label>
              <label className="text-xs font-semibold">Backdrop
                <select value={project.backdrop} onChange={(e) => setBackdrop(e.target.value)} className={cn(field, 'mt-1')}>
                  {BACKDROPS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
            </div>

            <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6" aria-label="Sprites">
              {project.sprites.map((s) => (
                <li key={s.id} className="relative">
                  <button type="button" onClick={() => select(s.id)} aria-pressed={s.id === selected}
                    className={cn('flex w-full flex-col items-center rounded-xl border-2 p-1.5 text-[11px] font-bold', s.id === selected ? 'border-[#3D8BFD] bg-[#EAF2FF]' : 'border-transparent bg-[#F4F7FB] hover:border-[#C5D3E8]')}>
                    <img src={characterSrc(s.character)} alt="" className="h-11 w-11" />
                    <span className="w-full truncate text-center">{s.name}</span>
                  </button>
                  {project.sprites.length > 1 && s.id === selected && (
                    <button type="button" onClick={() => removeSprite(s.id)} className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-[#E5484D] text-white shadow" aria-label={`Delete ${s.name}`}><X className="text-[16px]" /></button>
                  )}
                </li>
              ))}
              {project.sprites.length < MAX_SPRITES && (
                <li>
                  <button type="button" onClick={() => setPicker((p) => !p)} aria-expanded={picker} className="flex h-full min-h-[76px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#9FB3D1] text-[11px] font-bold text-[#3D5A85] hover:bg-[#F4F7FB]">
                    <MaterialIcon name="add" className="text-[24px]" /> Add sprite
                  </button>
                </li>
              )}
            </ul>
            {picker && (
              <div className="mt-3 rounded-xl bg-[#F4F7FB] p-2">
                <p className="px-1 pb-2 text-xs font-semibold">Choose a sprite</p>
                <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
                  {CHARACTERS.map((c) => (
                    <li key={c.id}><button type="button" onClick={() => addSprite(c.id)} className="flex w-full flex-col items-center rounded-lg bg-white p-1 text-[10px] font-semibold hover:ring-2 hover:ring-[#3D8BFD]">
                      <img src={characterSrc(c.id)} alt="" className="h-9 w-9" />{c.name}
                    </button></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <p className="px-1 text-xs text-[#5B6B84]">Your project is saved in this browser as you work. Use “Save to file” to keep a copy or move it to another computer.</p>
        </div>
      </div>
    </div>
  );
}
