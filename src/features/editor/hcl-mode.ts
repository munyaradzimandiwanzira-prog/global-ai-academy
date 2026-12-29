/**
 * A small CodeMirror stream mode for HCL / Terraform: comments, strings with ${} interpolation,
 * heredocs, block keywords, booleans, numbers, attribute names and references like var.x / module.y.
 */
import type { StreamParser } from '@codemirror/language';

interface State { inString: boolean; interp: number; heredoc: string | null; inBlockComment: boolean }

const BLOCKS = new Set(['resource', 'data', 'variable', 'output', 'locals', 'module', 'provider', 'terraform', 'backend', 'required_providers', 'lifecycle', 'dynamic', 'content', 'moved', 'import', 'removed', 'check', 'assert', 'run', 'validation', 'precondition', 'postcondition', 'ephemeral', 'cloud']);
const KEYWORDS = new Set(['for', 'in', 'if', 'for_each', 'count', 'depends_on', 'source', 'version']);
const ROOTS = new Set(['var', 'local', 'module', 'data', 'each', 'count', 'path', 'self', 'terraform']);

export const hcl: StreamParser<State> = {
  name: 'hcl',
  startState: () => ({ inString: false, interp: 0, heredoc: null, inBlockComment: false }),
  token(stream, state) {
    if (state.heredoc) {
      if (stream.sol() && stream.match(new RegExp(`^\\s*${state.heredoc}\\s*$`))) { state.heredoc = null; return 'string'; }
      stream.skipToEnd();
      return 'string';
    }
    if (state.inBlockComment) {
      if (stream.match(/^.*?\*\//)) state.inBlockComment = false; else stream.skipToEnd();
      return 'comment';
    }
    if (state.inString && state.interp === 0) {
      if (stream.match('${')) { state.interp = 1; return 'meta'; }
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '\\') { stream.next(); continue; }
        if (ch === '"') { state.inString = false; return 'string'; }
        if (ch === '$' && stream.peek() === '{') { stream.backUp(1); return 'string'; }
      }
      return 'string';
    }
    if (stream.eatSpace()) return null;
    if (state.interp > 0) {
      if (stream.eat('{')) { state.interp++; return null; }
      if (stream.eat('}')) { state.interp--; return state.interp === 0 ? 'meta' : null; }
    }
    if (stream.match('#') || stream.match('//')) { stream.skipToEnd(); return 'comment'; }
    if (stream.match('/*')) { state.inBlockComment = !stream.match(/^.*?\*\//); if (state.inBlockComment) stream.skipToEnd(); return 'comment'; }
    const hd = stream.match(/^<<-?([A-Z_]+)/) as RegExpMatchArray | null;
    if (hd) { state.heredoc = hd[1]!; return 'string'; }
    if (stream.eat('"')) { state.inString = true; return 'string'; }
    if (stream.match(/^-?\d+(\.\d+)?([eE][+-]?\d+)?/)) return 'number';
    if (stream.match(/^(true|false|null)\b/)) return 'atom';
    const word = stream.match(/^[A-Za-z_][\w-]*/) as RegExpMatchArray | null;
    if (word) {
      const w = word[0];
      if (stream.match(/^\s*=(?!=)/, false)) return 'propertyName';
      if (stream.peek() === '(') return 'variableName.function';
      if (ROOTS.has(w) && stream.peek() === '.') return 'variableName.special';
      if (BLOCKS.has(w) && stream.sol() === false && /^\s*$/.test(stream.string.slice(0, stream.start))) return 'keyword';
      if (KEYWORDS.has(w)) return 'keyword';
      if (/^(string|number|bool|list|map|set|object|tuple|any|optional)$/.test(w)) return 'typeName';
      return 'variableName';
    }
    stream.next();
    return null;
  },
  languageData: { commentTokens: { line: '#', block: { open: '/*', close: '*/' } } },
};
