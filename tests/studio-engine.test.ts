import { describe, expect, it } from 'vitest';
import { Engine, num, bool, str } from '../src/features/studio/engine';
import { blk, newSprite, parseProject, script, serialiseProject, TEMPLATES, ws, MAX_SPRITES } from '../src/features/studio/project';

/** Runs frames at 60 fps from t (ms); returns the time after. */
const frames = (e: Engine, count: number, t = 0) => { for (let i = 1; i <= count; i++) e.step(t + i * (1000 / 60)); return t + count * (1000 / 60); };
const one = (blocks: ReturnType<typeof blk>[], char = 'zuva') => {
  const s = newSprite(char, 'Zuva', 0, 0, ws([script(blk('event_run'), blocks)]));
  const e = new Engine(() => 0.5);
  e.load([s], 'white');
  return { e, s };
};

describe('values', () => {
  it('converts like a block language for children', () => {
    expect(num('12')).toBe(12); expect(num('x')).toBe(0); expect(num(true)).toBe(1); expect(num(Infinity)).toBe(0);
    expect(str(0.1 + 0.2)).toBe('0.3'); expect(bool('false')).toBe(false); expect(bool('0')).toBe(false); expect(bool('yes')).toBe(true);
  });
});

describe('engine', () => {
  it('moves in the direction the sprite points (90 is right, 0 is up)', () => {
    const { e, s } = one([blk('motion_move', { STEPS: 50 }), blk('motion_point', { DIR: 0 }), blk('motion_move', { STEPS: 30 })]);
    e.run(); frames(e, 2);
    expect(Math.round(s.x)).toBe(50); expect(Math.round(s.y)).toBe(30);
  });
  it('repeat yields every loop, so a forever loop never freezes the page', () => {
    const { e, s } = one([blk('control_forever', {}, {}, { DO: [blk('motion_change_x', { DX: 1 })] })]);
    e.run(); frames(e, 30);
    expect(s.x).toBeGreaterThan(20); expect(s.x).toBeLessThan(40);
    expect(e.running).toBe(true);
    e.stop(); expect(e.running).toBe(false);
  });
  it('wait and glide take real time', () => {
    const { e, s } = one([blk('control_wait', { SECS: 1 }), blk('motion_glide', { SECS: 1, X: 100, Y: 0 })]);
    e.run();
    let t = frames(e, 30); expect(s.x).toBe(0);
    t = frames(e, 60, t); expect(s.x).toBeGreaterThan(20); expect(s.x).toBeLessThan(100);
    frames(e, 40, t); expect(s.x).toBe(100);
  });
  it('say for seconds shows and then clears the bubble', () => {
    const { e, s } = one([blk('looks_say_for', { TEXT: 'Mhoroi!', SECS: 0.5 })]);
    e.run(); let t = frames(e, 3);
    expect(s.bubble?.text).toBe('Mhoroi!');
    frames(e, 40, t); expect(s.bubble).toBeNull();
  });
  it('variables are shared, if/else and operators work', () => {
    const vars = [{ name: 'n', id: 'v1' }];
    const s = newSprite('zuva', 'Zuva', 0, 0, ws([script(blk('event_run'), [
      blk('variables_set', { VALUE: 3 }, { VAR: { id: 'v1' } }),
      blk('math_change', { DELTA: blk('math_arithmetic', { A: 2, B: 5 }, { OP: 'MULTIPLY' }) }, { VAR: { id: 'v1' } }),
      blk('control_if_else', { COND: blk('logic_compare', { A: blk('variables_get', {}, { VAR: { id: 'v1' } }), B: 13 }, { OP: 'EQ' }) }, {}, { DO: [blk('looks_say', { TEXT: 'yes' })], ELSE: [blk('looks_say', { TEXT: 'no' })] }),
    ])], vars));
    const e = new Engine(); e.load([s], 'white'); e.run(); frames(e, 2);
    expect(e.vars.get('n')).toBe(13); expect(s.bubble?.text).toBe('yes');
  });
  it('bounces off the edge', () => {
    const { e, s } = one([blk('motion_goto_xy', { X: 230, Y: 0 }), blk('motion_bounce')]);
    e.run(); frames(e, 2);
    expect(s.x).toBeLessThan(230); expect(s.dir).toBe(-90);
  });
  it('keys, clicks and broadcasts start their scripts', () => {
    const s = newSprite('zuva', 'Zuva', 0, 0, ws([
      script(blk('event_key', {}, { KEY: 'space' }), [blk('motion_change_y', { DY: 10 })]),
      script(blk('event_sprite_clicked'), [blk('event_broadcast', {}, { MSG: 'Go' })], 20, 200),
      script(blk('event_receive', {}, { MSG: 'go' }), [blk('looks_say', { TEXT: 'got it' })], 20, 400),
    ]));
    const e = new Engine(); e.load([s], 'white');
    e.keyDown('space'); frames(e, 2); expect(s.y).toBe(10);
    expect(e.spriteAt(5, 12)).toBe(s);
    e.clickSprite(s); frames(e, 3); expect(s.bubble?.text).toBe('got it');
  });
  it('stop all ends every script', () => {
    const { e } = one([blk('control_stop')]);
    let stopped = false; e.onStop = () => { stopped = true; };
    e.run(); frames(e, 2);
    expect(stopped).toBe(true); expect(e.running).toBe(false);
  });
  it('unknown blocks are skipped, not fatal', () => {
    const { e, s } = one([blk('some_future_block'), blk('motion_change_x', { DX: 5 })]);
    e.run(); frames(e, 2); expect(s.x).toBe(5);
  });
});

describe('starter projects', () => {
  it('"Draw a star" draws five lines and returns to the start', () => {
    const p = TEMPLATES.find((t) => t.id === 'star')!.make();
    const e = new Engine(); e.load(p.sprites, p.backdrop); e.run(); frames(e, 20);
    const lines = e.pen.filter((o) => o.kind === 'line' && Math.hypot(o.x2 - o.x1, o.y2 - o.y1) > 100);
    expect(lines).toHaveLength(5);
    expect(Math.round(p.sprites[0]!.x)).toBe(-60); expect(Math.round(p.sprites[0]!.y)).toBe(40);
  });
  it('"Catch the mangoes" is playable: arrow keys move Zuva and a catch scores', () => {
    const p = TEMPLATES.find((t) => t.id === 'catch')!.make();
    const [zuva, mango] = p.sprites;
    const e = new Engine(() => 0.5); e.load(p.sprites, p.backdrop); e.run();
    let t = frames(e, 130); // Zuva says "Catch 5 mangoes!" for 2 seconds first
    e.keyDown('ArrowRight'); t = frames(e, 10, t); e.keyUp('ArrowRight');
    expect(zuva!.x).toBeGreaterThan(40);
    const before = Number(e.vars.get('score'));
    zuva!.x = 0; mango!.x = 0; mango!.y = -130; // drop a mango on Zuva
    t = frames(e, 3, t);
    expect(Number(e.vars.get('score'))).toBe(before + 1);
    frames(e, 20, t); // the catch sound plays for a quarter beat, then the mango goes back up
    expect(mango!.y).toBeGreaterThan(100);
  });
  it('every starter project survives a save and reopen', () => {
    for (const tpl of TEMPLATES) {
      const r = parseProject(serialiseProject(tpl.make()));
      expect('project' in r && r.project.title).toBe(tpl.title);
    }
  });
});

describe('opening files', () => {
  it('refuses files that are not projects', () => {
    expect(parseProject('nope')).toEqual({ error: expect.any(String) });
    expect(parseProject(JSON.stringify({ version: 99, sprites: [] }))).toEqual({ error: expect.any(String) });
    expect(parseProject('x'.repeat(700_000))).toEqual({ error: expect.stringMatching(/too big/) });
    const many = { version: 1, title: 't', backdrop: 'white', sprites: Array.from({ length: MAX_SPRITES + 1 }, (_, i) => ({ id: `s${i}`, name: `S${i}`, character: 'zuva', x: 0, y: 0, dir: 90, size: 100, visible: true, blocks: {} })) };
    expect(parseProject(JSON.stringify(many))).toEqual({ error: expect.any(String) });
  });
  it('repairs odd values instead of failing', () => {
    const r = parseProject(JSON.stringify({ version: 1, title: 'x', backdrop: 'moon', sprites: [{ id: 'a', name: 'A', character: 'someone-else', x: 99999, y: 'up', dir: 90, size: 9000, visible: true, blocks: {} }] }));
    expect('project' in r).toBe(true);
    if ('project' in r) {
      const s = r.project.sprites[0]!;
      expect(r.project.backdrop).toBe('white'); expect(s.character).toBe('zuva'); expect(s.x).toBe(480); expect(s.y).toBe(0); expect(s.size).toBe(500);
    }
  });
});
