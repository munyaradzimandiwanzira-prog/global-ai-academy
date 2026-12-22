/**
 * Block Studio runtime: runs Blockly workspace JSON (what Blockly.serialization saves) on a
 * 480 x 360 stage, the way block-coding environments for children do it.
 *
 * - Scripts start from hat blocks (when Run is clicked, when this sprite is clicked, when a key
 *   is pressed, when I receive a message). Each running script is a "thread": a generator that
 *   runs until it yields, and loops and waits yield once per frame, so nothing can freeze the page.
 * - The program is interpreted from the JSON: nothing is ever turned into code and evaluated.
 * - Coordinates: (0, 0) is the centre, x grows right and y grows up; direction 90 points right
 *   and 0 points up.
 * Drawing is not done here: pen lines, stamps and sounds are queued for the renderer and audio.
 */

export const STAGE_W = 480;
export const STAGE_H = 360;
const HALF_W = STAGE_W / 2;
const HALF_H = STAGE_H / 2;
/** Beats are timed at 60 beats a minute, so one beat is one second. */
const BEAT_MS = 1000;

export interface BlockJson {
  type: string;
  id?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlockJson; shadow?: BlockJson }>;
  next?: { block?: BlockJson };
}
export interface WorkspaceJson {
  blocks?: { blocks?: BlockJson[] };
  variables?: { name: string; id: string }[];
}

export interface SpriteState {
  id: string;
  name: string;
  character: string;
  x: number;
  y: number;
  dir: number;
  size: number;
  visible: boolean;
  colorEffect: number;
  ghost: number;
  /** Half of the drawn width/height at 100% size, for touching and bouncing. */
  radius: number;
  bubble: { text: string; think: boolean } | null;
  pen: { down: boolean; color: string; size: number };
  blocks: WorkspaceJson;
}

export type PenOp =
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; color: string; size: number }
  | { kind: 'clear' }
  | { kind: 'stamp'; sprite: Omit<SpriteState, 'blocks'> };
export type SoundOp = { kind: 'note'; midi: number; ms: number } | { kind: 'drum'; drum: 'kick' | 'snare' | 'hat' | 'clap' };

interface Thread {
  sprite: SpriteState;
  hat: BlockJson;
  gen: Generator<void, void, void>;
  done: boolean;
}

export const NOTES: Record<string, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, C5: 72 };

export const num = (v: unknown): number => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const n = Number(String(v ?? '').trim());
  return Number.isFinite(n) ? n : 0;
};
export const str = (v: unknown): string => (typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v ?? ''));
export const bool = (v: unknown): boolean => (typeof v === 'string' ? v !== '' && v !== '0' && v.toLowerCase() !== 'false' : !!v);
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const wrapDir = (d: number) => { let r = ((d + 179) % 360 + 360) % 360 - 179; if (r === -179 && d > 0) r = 181; return r; };
const rad = (d: number) => (d * Math.PI) / 180;
const PEN_COLOURS: Record<string, string> = { red: '#E53935', orange: '#FB8C00', yellow: '#FDD835', green: '#43A047', teal: '#23807F', blue: '#1E88E5', purple: '#7A4FB8', pink: '#D81B60', black: '#142B52', white: '#FFFFFF', gold: '#D4A64A' };
export const penColour = (name: string) => PEN_COLOURS[name] ?? name;

export class Engine {
  sprites: SpriteState[] = [];
  backdrop = 'white';
  vars = new Map<string, unknown>();
  threads: Thread[] = [];
  keys = new Set<string>();
  mouse = { x: 0, y: 0, down: false };
  now = 0;
  timerStart = 0;
  pen: PenOp[] = [];
  sounds: SoundOp[] = [];
  /** Set by "stop all" so the UI can show the program stopped. */
  onStop?: () => void;
  private varNames = new Map<string, string>();
  private random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  load(sprites: SpriteState[], backdrop: string) {
    this.stop();
    this.sprites = sprites;
    this.backdrop = backdrop;
    this.indexVariables();
  }

  /** Variable ids → names, across every sprite (variables are shared by all sprites). */
  indexVariables() {
    this.varNames.clear();
    for (const s of this.sprites) for (const v of s.blocks.variables ?? []) this.varNames.set(v.id, v.name);
  }

  get running() { return this.threads.some((t) => !t.done); }

  // ── Events ───────────────────────────────────────────────────────────────────
  private hats(type: string, match?: (hat: BlockJson) => boolean, only?: SpriteState) {
    const out: { sprite: SpriteState; hat: BlockJson }[] = [];
    for (const sprite of only ? [only] : this.sprites) {
      for (const top of sprite.blocks.blocks?.blocks ?? []) if (top.type === type && (!match || match(top))) out.push({ sprite, hat: top });
    }
    return out;
  }

  /** Starting a script that is already running restarts it. */
  private start(list: { sprite: SpriteState; hat: BlockJson }[]) {
    for (const { sprite, hat } of list) {
      this.threads = this.threads.filter((t) => !(t.sprite === sprite && t.hat === hat));
      const thread: Thread = { sprite, hat, gen: this.script(sprite, hat.next?.block), done: false };
      this.threads.push(thread);
    }
  }

  run() {
    this.stop(false);
    this.indexVariables();
    this.timerStart = this.now;
    this.start(this.hats('event_run'));
  }

  stop(notify = true) {
    this.threads = [];
    for (const s of this.sprites) s.bubble = null;
    if (notify) this.onStop?.();
  }

  clickSprite(sprite: SpriteState) { this.start(this.hats('event_sprite_clicked', undefined, sprite)); }
  keyDown(key: string) {
    this.keys.add(key);
    this.start(this.hats('event_key', (h) => h.fields?.KEY === key || h.fields?.KEY === 'any'));
  }
  keyUp(key: string) { this.keys.delete(key); }
  broadcast(msg: string) {
    const m = msg.trim().toLowerCase();
    this.start(this.hats('event_receive', (h) => str(h.fields?.MSG).trim().toLowerCase() === m));
  }

  /** The topmost visible sprite under a stage point, or null. */
  spriteAt(x: number, y: number): SpriteState | null {
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const s = this.sprites[i]!;
      const r = (s.radius * s.size) / 100;
      if (s.visible && Math.abs(x - s.x) <= r && Math.abs(y - s.y) <= r) return s;
    }
    return null;
  }

  /** One frame: every thread runs until it yields. */
  step(now: number) {
    this.now = now;
    for (const t of [...this.threads]) {
      if (t.done || !this.threads.includes(t)) continue;
      try {
        if (t.gen.next().done) t.done = true;
      } catch (e) {
        t.done = true;
        t.sprite.bubble = { text: e instanceof StopAll ? '' : 'Oops! Something in my blocks went wrong.', think: true };
        if (e instanceof StopAll) { this.stop(); return; }
      }
    }
    this.threads = this.threads.filter((t) => !t.done);
  }

  // ── Interpreter ────────────────────────────────────────────────────────────────
  private *script(sprite: SpriteState, block: BlockJson | undefined): Generator<void, void, void> {
    let b = block;
    while (b) {
      yield* this.statement(sprite, b);
      b = b.next?.block;
    }
  }

  private input(sprite: SpriteState, b: BlockJson, name: string): unknown {
    const i = b.inputs?.[name];
    const blk = i?.block ?? i?.shadow;
    return blk ? this.value(sprite, blk) : undefined;
  }
  private field(b: BlockJson, name: string): unknown {
    return b.fields?.[name];
  }
  private varName(b: BlockJson): string {
    const f = b.fields?.VAR as { id?: string; name?: string } | string | undefined;
    if (typeof f === 'string') return this.varNames.get(f) ?? f;
    return (f?.id && this.varNames.get(f.id)) || f?.name || 'my variable';
  }

  private *wait(ms: number) {
    const end = this.now + ms;
    yield;
    while (this.now < end) yield;
  }

  private moveTo(s: SpriteState, x: number, y: number) {
    // The centre stays on the stage, so a sprite can never get lost off the edge.
    const nx = clamp(x, -HALF_W, HALF_W);
    const ny = clamp(y, -HALF_H, HALF_H);
    if (s.pen.down && (nx !== s.x || ny !== s.y)) this.pen.push({ kind: 'line', x1: s.x, y1: s.y, x2: nx, y2: ny, color: s.pen.color, size: s.pen.size });
    s.x = nx;
    s.y = ny;
  }

  private *statement(s: SpriteState, b: BlockJson): Generator<void, void, void> {
    const n = (name: string) => num(this.input(s, b, name));
    switch (b.type) {
      // Motion
      case 'motion_move': { const d = n('STEPS'); this.moveTo(s, s.x + d * Math.sin(rad(s.dir)), s.y + d * Math.cos(rad(s.dir))); break; }
      case 'motion_turn_right': s.dir = wrapDir(s.dir + n('DEGREES')); break;
      case 'motion_turn_left': s.dir = wrapDir(s.dir - n('DEGREES')); break;
      case 'motion_goto_xy': this.moveTo(s, n('X'), n('Y')); break;
      case 'motion_goto_random': this.moveTo(s, Math.round(this.random() * STAGE_W - HALF_W), Math.round(this.random() * STAGE_H - HALF_H)); break;
      case 'motion_goto_mouse': this.moveTo(s, this.mouse.x, this.mouse.y); break;
      case 'motion_glide': {
        const ms = Math.max(0, n('SECS') * 1000), x0 = s.x, y0 = s.y, x1 = n('X'), y1 = n('Y'), t0 = this.now;
        yield;
        while (this.now < t0 + ms) { const p = (this.now - t0) / ms; this.moveTo(s, x0 + (x1 - x0) * p, y0 + (y1 - y0) * p); yield; }
        this.moveTo(s, x1, y1);
        break;
      }
      case 'motion_point': s.dir = wrapDir(n('DIR')); break;
      case 'motion_change_x': this.moveTo(s, s.x + n('DX'), s.y); break;
      case 'motion_set_x': this.moveTo(s, n('X'), s.y); break;
      case 'motion_change_y': this.moveTo(s, s.x, s.y + n('DY')); break;
      case 'motion_set_y': this.moveTo(s, s.x, n('Y')); break;
      case 'motion_bounce': {
        const r = (s.radius * s.size) / 100;
        let { x, y, dir } = s;
        if (x + r > HALF_W) { x = HALF_W - r; dir = -dir; }
        if (x - r < -HALF_W) { x = -HALF_W + r; dir = -dir; }
        if (y + r > HALF_H) { y = HALF_H - r; dir = 180 - dir; }
        if (y - r < -HALF_H) { y = -HALF_H + r; dir = 180 - dir; }
        s.dir = wrapDir(dir);
        this.moveTo(s, x, y);
        break;
      }
      // Looks
      case 'looks_say': s.bubble = { text: str(this.input(s, b, 'TEXT')).slice(0, 300), think: false }; break;
      case 'looks_think': s.bubble = { text: str(this.input(s, b, 'TEXT')).slice(0, 300), think: true }; break;
      case 'looks_say_for': case 'looks_think_for': {
        const bubble = { text: str(this.input(s, b, 'TEXT')).slice(0, 300), think: b.type === 'looks_think_for' };
        s.bubble = bubble;
        yield* this.wait(n('SECS') * 1000);
        if (s.bubble === bubble) s.bubble = null;
        break;
      }
      case 'looks_change_size': s.size = clamp(s.size + n('CHANGE'), 5, 500); break;
      case 'looks_set_size': s.size = clamp(n('SIZE'), 5, 500); break;
      case 'looks_show': s.visible = true; break;
      case 'looks_hide': s.visible = false; break;
      case 'looks_change_color': s.colorEffect = (s.colorEffect + n('CHANGE')) % 200; break;
      case 'looks_set_ghost': s.ghost = clamp(n('GHOST'), 0, 100); break;
      case 'looks_clear_effects': s.colorEffect = 0; s.ghost = 0; break;
      case 'looks_backdrop': this.backdrop = str(this.field(b, 'BACKDROP')); break;
      case 'looks_front': this.sprites = [...this.sprites.filter((x) => x !== s), s]; break;
      // Sound
      case 'sound_note': {
        const ms = Math.max(0, n('BEATS')) * BEAT_MS;
        this.sounds.push({ kind: 'note', midi: NOTES[str(this.field(b, 'NOTE'))] ?? 60, ms });
        yield* this.wait(ms);
        break;
      }
      case 'sound_drum': this.sounds.push({ kind: 'drum', drum: (str(this.field(b, 'DRUM')) as 'kick') || 'kick' }); yield* this.wait(BEAT_MS / 4); break;
      // Events
      case 'event_broadcast': this.broadcast(str(this.field(b, 'MSG'))); break;
      // Control
      case 'control_wait': yield* this.wait(Math.max(0, n('SECS')) * 1000); break;
      case 'control_repeat': {
        const times = Math.min(100000, Math.max(0, Math.round(n('TIMES'))));
        for (let i = 0; i < times; i++) { yield* this.script(s, b.inputs?.DO?.block); yield; }
        break;
      }
      case 'control_forever': for (;;) { yield* this.script(s, b.inputs?.DO?.block); yield; }
      case 'control_repeat_until': while (!bool(this.input(s, b, 'COND'))) { yield* this.script(s, b.inputs?.DO?.block); yield; } break;
      case 'control_wait_until': while (!bool(this.input(s, b, 'COND'))) yield; break;
      case 'control_if': if (bool(this.input(s, b, 'COND'))) yield* this.script(s, b.inputs?.DO?.block); break;
      case 'control_if_else':
        if (bool(this.input(s, b, 'COND'))) yield* this.script(s, b.inputs?.DO?.block);
        else yield* this.script(s, b.inputs?.ELSE?.block);
        break;
      case 'control_stop': throw new StopAll();
      // Sensing
      case 'sensing_reset_timer': this.timerStart = this.now; break;
      // Variables
      case 'variables_set': this.vars.set(this.varName(b), this.input(s, b, 'VALUE') ?? 0); break;
      case 'math_change': { const k = this.varName(b); this.vars.set(k, num(this.vars.get(k)) + num(this.input(s, b, 'DELTA'))); break; }
      // Pen
      case 'pen_clear': this.pen.push({ kind: 'clear' }); break;
      case 'pen_down':
        s.pen.down = true;
        this.pen.push({ kind: 'line', x1: s.x, y1: s.y, x2: s.x + 0.01, y2: s.y, color: s.pen.color, size: s.pen.size });
        break;
      case 'pen_up': s.pen.down = false; break;
      case 'pen_color': s.pen.color = penColour(str(this.field(b, 'COLOR'))); break;
      case 'pen_size': s.pen.size = clamp(n('SIZE'), 1, 100); break;
      case 'pen_stamp': { const { blocks: _b, ...snap } = s; this.pen.push({ kind: 'stamp', sprite: { ...snap, bubble: null, pen: { ...s.pen } } }); break; }
      default: break; // unknown statements (from a newer version) are skipped
    }
  }

  private touching(s: SpriteState, what: string): boolean {
    const r = (s.radius * s.size) / 100;
    if (what === '_edge_') return Math.abs(s.x) + r >= HALF_W || Math.abs(s.y) + r >= HALF_H;
    if (what === '_mouse_') return Math.abs(this.mouse.x - s.x) <= r && Math.abs(this.mouse.y - s.y) <= r;
    const o = this.sprites.find((x) => x.name === what || x.id === what);
    if (!o || o === s || !o.visible || !s.visible) return false;
    const ro = (o.radius * o.size) / 100;
    return Math.hypot(o.x - s.x, o.y - s.y) <= (r + ro) * 0.8;
  }

  value(s: SpriteState, b: BlockJson): unknown {
    const v = (name: string) => this.input(s, b, name);
    const f = (name: string) => this.field(b, name);
    switch (b.type) {
      case 'math_number': return num(f('NUM'));
      case 'text': return str(f('TEXT'));
      case 'logic_boolean': return f('BOOL') === 'TRUE';
      case 'math_arithmetic': {
        const a = num(v('A')), c = num(v('B'));
        switch (f('OP')) { case 'ADD': return a + c; case 'MINUS': return a - c; case 'MULTIPLY': return a * c; case 'DIVIDE': return c === 0 ? (a === 0 ? 0 : a > 0 ? Infinity : -Infinity) : a / c; case 'POWER': return a ** c; default: return 0; }
      }
      case 'math_random_int': {
        const lo = Math.ceil(Math.min(num(v('FROM')), num(v('TO')))), hi = Math.floor(Math.max(num(v('FROM')), num(v('TO'))));
        return lo + Math.floor(this.random() * (hi - lo + 1));
      }
      case 'math_modulo': { const a = num(v('DIVIDEND')), d = num(v('DIVISOR')); return d === 0 ? 0 : ((a % d) + d) % d; }
      case 'math_round': { const x = num(v('NUM')); return f('OP') === 'ROUNDUP' ? Math.ceil(x) : f('OP') === 'ROUNDDOWN' ? Math.floor(x) : Math.round(x); }
      case 'logic_compare': {
        const a = v('A'), c = v('B');
        const both = !Number.isNaN(Number(a)) && !Number.isNaN(Number(c)) && str(a).trim() !== '' && str(c).trim() !== '';
        const x: number | string = both ? num(a) : str(a).toLowerCase(), y: number | string = both ? num(c) : str(c).toLowerCase();
        switch (f('OP')) { case 'EQ': return x === y; case 'NEQ': return x !== y; case 'LT': return x < y; case 'LTE': return x <= y; case 'GT': return x > y; case 'GTE': return x >= y; default: return false; }
      }
      case 'logic_operation': return f('OP') === 'OR' ? bool(v('A')) || bool(v('B')) : bool(v('A')) && bool(v('B'));
      case 'logic_negate': return !bool(v('BOOL'));
      case 'text_join': {
        const parts: string[] = [];
        for (let i = 0; i < 20; i++) if (b.inputs?.[`ADD${i}`]) parts.push(str(v(`ADD${i}`)));
        return parts.join('');
      }
      case 'variables_get': return this.vars.get(this.varName(b)) ?? 0;
      case 'motion_x': return Math.round(s.x * 100) / 100;
      case 'motion_y': return Math.round(s.y * 100) / 100;
      case 'motion_direction': return s.dir;
      case 'looks_size': return Math.round(s.size);
      case 'sensing_touching': return this.touching(s, str(f('WHAT')));
      case 'sensing_key': { const k = str(f('KEY')); return k === 'any' ? this.keys.size > 0 : this.keys.has(k); }
      case 'sensing_mouse_x': return Math.round(this.mouse.x);
      case 'sensing_mouse_y': return Math.round(this.mouse.y);
      case 'sensing_mouse_down': return this.mouse.down;
      case 'sensing_timer': return Math.round((this.now - this.timerStart) / 100) / 10;
      default: return 0;
    }
  }
}

class StopAll extends Error {}
