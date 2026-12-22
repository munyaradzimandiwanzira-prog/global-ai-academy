/**
 * Block Studio blocks for Blockly: the categories children know from block-coding tools
 * (Events, Motion, Looks, Sound, Control, Sensing, Operators, Variables, Pen), each with its
 * own colour. The runtime that executes them is engine.ts.
 */
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as En from 'blockly/msg/en';
import { BACKDROPS } from './library';

Blockly.setLocale(En as unknown as { [key: string]: string });

export const COLOURS = {
  events: '#F2B705', motion: '#3D8BFD', looks: '#8E5CF7', sound: '#C452C4', control: '#F5A623',
  sensing: '#33A7CF', operators: '#3FAF5A', variables: '#F07D1A', pen: '#0FA57A',
} as const;

/** Sprite names for the "touching" menu; the studio page keeps this up to date. */
let spriteNames: () => string[] = () => [];
export const setSpriteNames = (fn: () => string[]) => { spriteNames = fn; };

const num = (name: string, value = 10) => ({ type: 'input_value', name, check: ['Number', 'String'] , _shadow: value });
const KEYS: [string, string][] = [['space', 'space'], ['up arrow', 'ArrowUp'], ['down arrow', 'ArrowDown'], ['left arrow', 'ArrowLeft'], ['right arrow', 'ArrowRight'], ['any', 'any'],
  ...'abcdefghijklmnopqrstuvwxyz0123456789'.split('').map((k): [string, string] => [k, k])];

type Def = Record<string, unknown> & { type: string };
const stmt = (type: string, message0: string, args0: unknown[], colour: string, extra: Partial<Def> = {}): Def =>
  ({ type, message0, args0: args0.map((a) => { const { _shadow, ...rest } = a as Record<string, unknown>; return rest; }), previousStatement: null, nextStatement: null, colour, ...extra });
const hat = (type: string, message0: string, args0: unknown[] = []): Def => ({ type, message0, args0, nextStatement: null, colour: COLOURS.events });
const reporter = (type: string, message0: string, colour: string, output: string | null = 'Number', args0: unknown[] = []): Def => ({ type, message0, args0, output, colour });

const DEFS: Def[] = [
  // Events
  hat('event_run', 'when Run is clicked'),
  hat('event_sprite_clicked', 'when this sprite is clicked'),
  hat('event_key', 'when %1 key pressed', [{ type: 'field_dropdown', name: 'KEY', options: KEYS }]),
  hat('event_receive', 'when I receive %1', [{ type: 'field_input', name: 'MSG', text: 'go' }]),
  stmt('event_broadcast', 'broadcast %1', [{ type: 'field_input', name: 'MSG', text: 'go' }], COLOURS.events),
  // Motion
  stmt('motion_move', 'move %1 steps', [num('STEPS')], COLOURS.motion),
  stmt('motion_turn_right', 'turn right %1 degrees', [num('DEGREES')], COLOURS.motion),
  stmt('motion_turn_left', 'turn left %1 degrees', [num('DEGREES')], COLOURS.motion),
  stmt('motion_goto_xy', 'go to x: %1 y: %2', [num('X'), num('Y')], COLOURS.motion, { inputsInline: true }),
  stmt('motion_goto_random', 'go to a random place', [], COLOURS.motion),
  stmt('motion_goto_mouse', 'go to the mouse pointer', [], COLOURS.motion),
  stmt('motion_glide', 'glide %1 secs to x: %2 y: %3', [num('SECS'), num('X'), num('Y')], COLOURS.motion, { inputsInline: true }),
  stmt('motion_point', 'point in direction %1', [num('DIR')], COLOURS.motion),
  stmt('motion_change_x', 'change x by %1', [num('DX')], COLOURS.motion),
  stmt('motion_set_x', 'set x to %1', [num('X')], COLOURS.motion),
  stmt('motion_change_y', 'change y by %1', [num('DY')], COLOURS.motion),
  stmt('motion_set_y', 'set y to %1', [num('Y')], COLOURS.motion),
  stmt('motion_bounce', 'if on edge, bounce', [], COLOURS.motion),
  reporter('motion_x', 'x position', COLOURS.motion),
  reporter('motion_y', 'y position', COLOURS.motion),
  reporter('motion_direction', 'direction', COLOURS.motion),
  // Looks
  stmt('looks_say_for', 'say %1 for %2 seconds', [{ type: 'input_value', name: 'TEXT' }, num('SECS')], COLOURS.looks, { inputsInline: true }),
  stmt('looks_say', 'say %1', [{ type: 'input_value', name: 'TEXT' }], COLOURS.looks),
  stmt('looks_think_for', 'think %1 for %2 seconds', [{ type: 'input_value', name: 'TEXT' }, num('SECS')], COLOURS.looks, { inputsInline: true }),
  stmt('looks_think', 'think %1', [{ type: 'input_value', name: 'TEXT' }], COLOURS.looks),
  stmt('looks_change_size', 'change size by %1', [num('CHANGE')], COLOURS.looks),
  stmt('looks_set_size', 'set size to %1 %%', [num('SIZE')], COLOURS.looks),
  stmt('looks_show', 'show', [], COLOURS.looks),
  stmt('looks_hide', 'hide', [], COLOURS.looks),
  stmt('looks_change_color', 'change colour effect by %1', [num('CHANGE')], COLOURS.looks),
  stmt('looks_set_ghost', 'set see-through to %1 %%', [num('GHOST')], COLOURS.looks),
  stmt('looks_clear_effects', 'clear effects', [], COLOURS.looks),
  stmt('looks_backdrop', 'switch backdrop to %1', [{ type: 'field_dropdown', name: 'BACKDROP', options: BACKDROPS.map((b) => [b.name, b.id]) }], COLOURS.looks),
  stmt('looks_front', 'go to the front', [], COLOURS.looks),
  reporter('looks_size', 'size', COLOURS.looks),
  // Sound
  stmt('sound_note', 'play note %1 for %2 beats', [{ type: 'field_dropdown', name: 'NOTE', options: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C5'].map((n) => [n === 'C5' ? 'high C' : n, n]) }, num('BEATS')], COLOURS.sound, { inputsInline: true }),
  stmt('sound_drum', 'play drum %1', [{ type: 'field_dropdown', name: 'DRUM', options: [['kick', 'kick'], ['snare', 'snare'], ['hi-hat', 'hat'], ['clap', 'clap']] }], COLOURS.sound),
  // Control
  stmt('control_wait', 'wait %1 seconds', [num('SECS')], COLOURS.control),
  stmt('control_repeat', 'repeat %1 %2 %3', [num('TIMES'), { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], COLOURS.control),
  { type: 'control_forever', message0: 'forever %1 %2', args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, colour: COLOURS.control },
  stmt('control_if', 'if %1 then %2 %3', [{ type: 'input_value', name: 'COND', check: 'Boolean' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], COLOURS.control),
  { type: 'control_if_else', message0: 'if %1 then %2 %3', args0: [{ type: 'input_value', name: 'COND', check: 'Boolean' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }],
    message1: 'else %1', args1: [{ type: 'input_statement', name: 'ELSE' }], previousStatement: null, nextStatement: null, colour: COLOURS.control },
  stmt('control_wait_until', 'wait until %1', [{ type: 'input_value', name: 'COND', check: 'Boolean' }], COLOURS.control),
  stmt('control_repeat_until', 'repeat until %1 %2 %3', [{ type: 'input_value', name: 'COND', check: 'Boolean' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], COLOURS.control),
  { type: 'control_stop', message0: 'stop all', previousStatement: null, colour: COLOURS.control },
  // Sensing
  reporter('sensing_key', 'key %1 pressed?', COLOURS.sensing, 'Boolean', [{ type: 'field_dropdown', name: 'KEY', options: KEYS }]),
  reporter('sensing_mouse_x', 'mouse x', COLOURS.sensing),
  reporter('sensing_mouse_y', 'mouse y', COLOURS.sensing),
  reporter('sensing_mouse_down', 'mouse down?', COLOURS.sensing, 'Boolean'),
  reporter('sensing_timer', 'timer', COLOURS.sensing),
  stmt('sensing_reset_timer', 'reset timer', [], COLOURS.sensing),
  // Pen
  stmt('pen_clear', 'erase all', [], COLOURS.pen),
  stmt('pen_down', 'pen down', [], COLOURS.pen),
  stmt('pen_up', 'pen up', [], COLOURS.pen),
  stmt('pen_color', 'set pen colour to %1', [{ type: 'field_dropdown', name: 'COLOR', options: ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'black', 'white', 'gold'].map((c) => [c, c]) }], COLOURS.pen),
  stmt('pen_size', 'set pen size to %1', [num('SIZE', 3)], COLOURS.pen),
  stmt('pen_stamp', 'stamp', [], COLOURS.pen),
];

/** "touching (edge / mouse pointer / another sprite)?" needs a menu that follows the project. */
Blockly.Blocks['sensing_touching'] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField('touching')
      .appendField(new Blockly.FieldDropdown(() => {
        const opts: [string, string][] = [['edge', '_edge_'], ['mouse pointer', '_mouse_']];
        for (const n of spriteNames()) opts.push([n, n]);
        return opts;
      }), 'WHAT')
      .appendField('?');
    this.setOutput(true, 'Boolean');
    this.setColour(COLOURS.sensing);
  },
};

let defined = false;
export function defineBlocks() {
  if (defined) return;
  defined = true;
  Blockly.common.defineBlocksWithJsonArray(DEFS);
}

// ── Toolbox ───────────────────────────────────────────────────────────────────
const sh = (n: number | string) => ({ shadow: { type: typeof n === 'number' ? 'math_number' : 'text', fields: typeof n === 'number' ? { NUM: n } : { TEXT: n } } });
const b = (type: string, inputs?: Record<string, number | string>, fields?: Record<string, unknown>) => ({
  kind: 'block', type,
  ...(inputs ? { inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, sh(v)])) } : {}),
  ...(fields ? { fields } : {}),
});

export const TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    { kind: 'category', name: 'Events', colour: COLOURS.events, contents: [b('event_run'), b('event_sprite_clicked'), b('event_key'), b('event_receive'), b('event_broadcast')] },
    { kind: 'category', name: 'Motion', colour: COLOURS.motion, contents: [
      b('motion_move', { STEPS: 10 }), b('motion_turn_right', { DEGREES: 15 }), b('motion_turn_left', { DEGREES: 15 }), b('motion_goto_xy', { X: 0, Y: 0 }),
      b('motion_goto_random'), b('motion_goto_mouse'), b('motion_glide', { SECS: 1, X: 100, Y: 0 }), b('motion_point', { DIR: 90 }),
      b('motion_change_x', { DX: 10 }), b('motion_set_x', { X: 0 }), b('motion_change_y', { DY: 10 }), b('motion_set_y', { Y: 0 }), b('motion_bounce'),
      b('motion_x'), b('motion_y'), b('motion_direction')] },
    { kind: 'category', name: 'Looks', colour: COLOURS.looks, contents: [
      b('looks_say_for', { TEXT: 'Mhoroi!', SECS: 2 }), b('looks_say', { TEXT: 'Hello!' }), b('looks_think_for', { TEXT: 'Hmm…', SECS: 2 }), b('looks_think', { TEXT: 'Hmm…' }),
      b('looks_change_size', { CHANGE: 10 }), b('looks_set_size', { SIZE: 100 }), b('looks_show'), b('looks_hide'),
      b('looks_change_color', { CHANGE: 25 }), b('looks_set_ghost', { GHOST: 50 }), b('looks_clear_effects'), b('looks_backdrop'), b('looks_front'), b('looks_size')] },
    { kind: 'category', name: 'Sound', colour: COLOURS.sound, contents: [b('sound_note', { BEATS: 0.5 }), b('sound_drum')] },
    { kind: 'category', name: 'Control', colour: COLOURS.control, contents: [
      b('control_wait', { SECS: 1 }), b('control_repeat', { TIMES: 10 }), b('control_forever'), b('control_if'), b('control_if_else'),
      b('control_wait_until'), b('control_repeat_until'), b('control_stop')] },
    { kind: 'category', name: 'Sensing', colour: COLOURS.sensing, contents: [
      b('sensing_touching'), b('sensing_key'), b('sensing_mouse_x'), b('sensing_mouse_y'), b('sensing_mouse_down'), b('sensing_timer'), b('sensing_reset_timer')] },
    { kind: 'category', name: 'Operators', colour: COLOURS.operators, contents: [
      { kind: 'block', type: 'math_arithmetic', fields: { OP: 'ADD' }, inputs: { A: sh(1), B: sh(1) } },
      { kind: 'block', type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: sh(5), B: sh(2) } },
      { kind: 'block', type: 'math_arithmetic', fields: { OP: 'MULTIPLY' }, inputs: { A: sh(3), B: sh(4) } },
      { kind: 'block', type: 'math_arithmetic', fields: { OP: 'DIVIDE' }, inputs: { A: sh(10), B: sh(2) } },
      { kind: 'block', type: 'math_random_int', inputs: { FROM: sh(1), TO: sh(10) } },
      { kind: 'block', type: 'logic_compare', fields: { OP: 'GT' }, inputs: { A: sh(50), B: sh(10) } },
      { kind: 'block', type: 'logic_compare', fields: { OP: 'LT' }, inputs: { A: sh(1), B: sh(50) } },
      { kind: 'block', type: 'logic_compare', fields: { OP: 'EQ' }, inputs: { A: sh(50), B: sh(50) } },
      { kind: 'block', type: 'logic_operation', fields: { OP: 'AND' } }, { kind: 'block', type: 'logic_operation', fields: { OP: 'OR' } },
      { kind: 'block', type: 'logic_negate' },
      { kind: 'block', type: 'text_join', extraState: { itemCount: 2 }, inputs: { ADD0: sh('mango '), ADD1: sh('tree') } },
      { kind: 'block', type: 'math_modulo', inputs: { DIVIDEND: sh(7), DIVISOR: sh(3) } },
      { kind: 'block', type: 'math_round', fields: { OP: 'ROUND' }, inputs: { NUM: sh(3.6) } },
      { kind: 'block', type: 'math_number' }, { kind: 'block', type: 'text' }] },
    { kind: 'category', name: 'Variables', colour: COLOURS.variables, custom: 'VARIABLE' },
    { kind: 'category', name: 'Pen', colour: COLOURS.pen, contents: [b('pen_clear'), b('pen_down'), b('pen_up'), b('pen_color'), b('pen_size', { SIZE: 3 }), b('pen_stamp')] },
  ],
};

export function studioTheme() {
  return Blockly.Theme.defineTheme('skuru-studio', {
    name: 'skuru-studio',
    base: Blockly.Themes.Zelos,
    startHats: true,
    blockStyles: {
      logic_blocks: { colourPrimary: COLOURS.operators, colourSecondary: '#2E8A47', colourTertiary: '#24703A' },
      math_blocks: { colourPrimary: COLOURS.operators, colourSecondary: '#2E8A47', colourTertiary: '#24703A' },
      text_blocks: { colourPrimary: COLOURS.operators, colourSecondary: '#2E8A47', colourTertiary: '#24703A' },
      variable_blocks: { colourPrimary: COLOURS.variables, colourSecondary: '#C9640F', colourTertiary: '#A8520B' },
    },
    categoryStyles: {},
    componentStyles: { workspaceBackgroundColour: '#F7F9FC', toolboxBackgroundColour: '#FFFFFF', flyoutBackgroundColour: '#EEF2F8', flyoutOpacity: 1, scrollbarColour: '#C5CEDB' },
    fontStyle: { family: 'Manrope Variable, system-ui, sans-serif', weight: '700', size: 12 },
  });
}
