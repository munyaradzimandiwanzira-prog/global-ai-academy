/**
 * Block Studio projects: the saved shape, checks on files that are opened, and the starter
 * projects. A project is plain JSON (sprites + Blockly workspace JSON), so it can be saved in
 * the browser and downloaded or opened as a file.
 */
import { z } from 'zod';
import { STAGE_H, STAGE_W, type BlockJson, type SpriteState, type WorkspaceJson } from './engine';
import { BACKDROPS, CHARACTERS, character } from './library';

export const PROJECT_VERSION = 1;
export const MAX_SPRITES = 12;
export const MAX_PROJECT_BYTES = 600_000;

export interface Project {
  version: number;
  title: string;
  backdrop: string;
  sprites: SpriteState[];
}

const spriteSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(30),
  character: z.string().refine((c) => CHARACTERS.some((x) => x.id === c)).catch('zuva'),
  x: z.coerce.number().finite().catch(0).transform((n) => Math.max(-STAGE_W, Math.min(STAGE_W, n))),
  y: z.coerce.number().finite().catch(0).transform((n) => Math.max(-STAGE_H, Math.min(STAGE_H, n))),
  dir: z.coerce.number().finite().catch(90),
  size: z.coerce.number().finite().catch(100).transform((n) => Math.max(5, Math.min(500, n))),
  visible: z.boolean().catch(true),
  blocks: z.object({ blocks: z.object({ blocks: z.array(z.unknown()).max(500) }).partial().optional(), variables: z.array(z.object({ name: z.string().max(60), id: z.string().max(60) })).max(200).optional() }).passthrough().catch({}),
});
const projectSchema = z.object({
  version: z.literal(PROJECT_VERSION),
  title: z.string().trim().max(60).catch('My project'),
  backdrop: z.string().refine((b) => BACKDROPS.some((x) => x.id === b)).catch('white'),
  sprites: z.array(spriteSchema).min(1).max(MAX_SPRITES),
});

export const newSprite = (char: string, name: string, x = 0, y = 0, blocks: WorkspaceJson = {}, id = `s${Math.random().toString(36).slice(2, 9)}`): SpriteState => ({
  id, name, character: char, x, y, dir: 90, size: 100, visible: true, colorEffect: 0, ghost: 0,
  radius: character(char).radius, bubble: null, pen: { down: false, color: '#23807F', size: 3 }, blocks,
});

/** Turns an opened file into a project, or explains why it can't. */
export function parseProject(text: string): { project: Project } | { error: string } {
  if (text.length > MAX_PROJECT_BYTES) return { error: 'That file is too big for Block Studio.' };
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { error: 'That file is not a Block Studio project.' }; }
  const r = projectSchema.safeParse(raw);
  if (!r.success) return { error: 'That file is not a Block Studio project, or it is from a newer version.' };
  const p = r.data;
  return {
    project: {
      version: PROJECT_VERSION, title: p.title || 'My project', backdrop: p.backdrop,
      sprites: p.sprites.map((s) => ({ ...newSprite(s.character, s.name, s.x, s.y, s.blocks as WorkspaceJson, s.id), dir: s.dir, size: s.size, visible: s.visible })),
    },
  };
}

/** What is saved: sprite settings and blocks, never what a program is doing right now. */
export function serialiseProject(p: Project): string {
  return JSON.stringify({
    version: PROJECT_VERSION, title: p.title, backdrop: p.backdrop,
    sprites: p.sprites.map(({ id, name, character: c, x, y, dir, size, visible, blocks }) => ({ id, name, character: c, x: Math.round(x), y: Math.round(y), dir, size, visible, blocks })),
  });
}

// ── Building block JSON (for the starter projects and the tests) ────────────────
let n = 0;
const id = () => `b${++n}`;
type In = number | string | BlockJson;
const val = (v: In) => (typeof v === 'object' ? { block: v } : { shadow: typeof v === 'number' ? { type: 'math_number', id: id(), fields: { NUM: v } } : { type: 'text', id: id(), fields: { TEXT: v } } });
export const blk = (type: string, inputs: Record<string, In> = {}, fields: Record<string, unknown> = {}, statements: Record<string, BlockJson[]> = {}): BlockJson => ({
  type, id: id(), ...(Object.keys(fields).length ? { fields } : {}),
  inputs: { ...Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, val(v)])), ...Object.fromEntries(Object.entries(statements).map(([k, list]) => [k, { block: chain(list)! }])) },
});
/** Links statements into a stack: each one's next is the following block. */
export function chain(list: BlockJson[]): BlockJson | undefined {
  for (let i = list.length - 2; i >= 0; i--) list[i]!.next = { block: list[i + 1]! };
  return list[0];
}
export const script = (hat: BlockJson, body: BlockJson[], x = 20, y = 20) => ({ ...hat, x, y, next: body.length ? { block: chain(body)! } : undefined });
export const ws = (scripts: BlockJson[], variables: { name: string; id: string }[] = []): WorkspaceJson => ({ blocks: { languageVersion: 0, blocks: scripts } as WorkspaceJson['blocks'], variables });

// ── Starter projects ───────────────────────────────────────────────────────────
export interface Template { id: string; title: string; text: string; make: () => Project }

export const TEMPLATES: Template[] = [
  {
    id: 'hello', title: 'Zuva says hello', text: 'Say something, then dance in a circle.',
    make: () => ({
      version: PROJECT_VERSION, title: 'Zuva says hello', backdrop: 'savanna',
      sprites: [newSprite('zuva', 'Zuva', 0, -40, ws([script(blk('event_run'), [
        blk('looks_say_for', { TEXT: 'Mhoroi! I am Zuva.', SECS: 2 }),
        blk('control_repeat', { TIMES: 24 }, {}, { DO: [blk('motion_move', { STEPS: 10 }), blk('motion_turn_right', { DEGREES: 15 })] }),
        blk('looks_say_for', { TEXT: 'Your turn: change my blocks!', SECS: 3 }),
      ])]))],
    }),
  },
  {
    id: 'star', title: 'Draw a star', text: 'Use the pen and a loop to draw a star.',
    make: () => ({
      version: PROJECT_VERSION, title: 'Draw a star', backdrop: 'grid',
      sprites: [newSprite('turtle', 'Tortoise', -60, 40, ws([script(blk('event_run'), [
        blk('pen_clear'), blk('motion_goto_xy', { X: -60, Y: 40 }), blk('motion_point', { DIR: 90 }), blk('pen_color', {}, { COLOR: 'red' }), blk('pen_size', { SIZE: 4 }), blk('pen_down'),
        blk('control_repeat', { TIMES: 5 }, {}, { DO: [blk('motion_move', { STEPS: 150 }), blk('motion_turn_right', { DEGREES: 144 })] }),
        blk('pen_up'), blk('looks_say_for', { TEXT: '5 turns of 144 degrees!', SECS: 3 }),
      ])]))],
    }),
  },
  {
    id: 'catch', title: 'Catch the mangoes', text: 'A game: move with the arrow keys and catch falling mangoes.',
    make: () => {
      const score = { name: 'score', id: 'var-score' };
      const zuva = newSprite('zuva', 'Zuva', 0, -140, ws([
        script(blk('event_run'), [
          blk('variables_set', { VALUE: 0 }, { VAR: { id: score.id } }), blk('motion_goto_xy', { X: 0, Y: -140 }), blk('looks_say_for', { TEXT: 'Catch 5 mangoes!', SECS: 2 }),
          blk('control_forever', {}, {}, { DO: [
            blk('control_if', { COND: blk('sensing_key', {}, { KEY: 'ArrowLeft' }) }, {}, { DO: [blk('motion_change_x', { DX: -8 })] }),
            blk('control_if', { COND: blk('sensing_key', {}, { KEY: 'ArrowRight' }) }, {}, { DO: [blk('motion_change_x', { DX: 8 })] }),
          ] }),
        ], 20, 20),
        script(blk('event_receive', {}, { MSG: 'win' }), [blk('looks_say_for', { TEXT: 'I did it! Shinga!', SECS: 3 }), blk('control_stop')], 20, 420),
      ], [score]));
      zuva.size = 70;
      const mango = newSprite('mango', 'Mango', 0, 170, ws([script(blk('event_run'), [
        blk('looks_set_size', { SIZE: 60 }), blk('motion_goto_xy', { X: 0, Y: 170 }),
        blk('control_forever', {}, {}, { DO: [
          blk('motion_change_y', { DY: -5 }),
          blk('control_if', { COND: blk('sensing_touching', {}, { WHAT: 'Zuva' }) }, {}, { DO: [
            blk('math_change', { DELTA: 1 }, { VAR: { id: score.id } }), blk('sound_note', { BEATS: 0.25 }, { NOTE: 'G' }),
            blk('motion_goto_xy', { X: blk('math_random_int', { FROM: -200, TO: 200 }), Y: 170 }),
            blk('control_if', { COND: blk('logic_compare', { A: blk('variables_get', {}, { VAR: { id: score.id } }), B: 5 }, { OP: 'EQ' }) }, {}, { DO: [blk('event_broadcast', {}, { MSG: 'win' })] }),
          ] }),
          blk('control_if', { COND: blk('logic_compare', { A: blk('motion_y'), B: -170 }, { OP: 'LT' }) }, {}, { DO: [blk('motion_goto_xy', { X: blk('math_random_int', { FROM: -200, TO: 200 }), Y: 170 })] }),
        ] }),
      ])], [score]));
      mango.size = 60;
      return { version: PROJECT_VERSION, title: 'Catch the mangoes', backdrop: 'sky', sprites: [zuva, mango] };
    },
  },
];

export const blankProject = (): Project => ({ version: PROJECT_VERSION, title: 'My project', backdrop: 'white', sprites: [newSprite('zuva', 'Zuva')] });
