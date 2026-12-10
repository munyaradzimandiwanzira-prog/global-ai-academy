/** Text helpers for Zuva's voice, shared by the browser and the tests. */

/** Splits text into pieces of at most `max` characters, at sentence ends where possible. */
export function splitForSpeech(text: string, max = 300): string[] {
  const sentences = text.match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [text];
  const out: string[] = [];
  let cur = '';
  const push = () => { if (cur) out.push(cur); cur = ''; };
  for (const sen of sentences) {
    if (sen.length > max) {
      push();
      // A very long sentence: break at commas, then at spaces.
      let rest = sen;
      while (rest.length > max) {
        const cut = Math.max(rest.lastIndexOf(', ', max), rest.lastIndexOf(' ', max));
        const at = cut > max * 0.4 ? cut + 1 : max;
        out.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      cur = rest;
    } else if ((cur ? cur.length + 1 : 0) + sen.length > max) {
      push();
      cur = sen;
    } else {
      cur = cur ? `${cur} ${sen}` : sen;
    }
  }
  push();
  return out;
}
