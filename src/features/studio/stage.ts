/**
 * Draws the Block Studio stage on a canvas: backdrop, pen layer, sprites (rotated, sized,
 * coloured, see-through) and speech bubbles. Sprite art is the Kids Zone's own SVG art,
 * turned into images once.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BugArt, BulbArt, ComputerArt, ElephantArt, GiraffeArt, LineBotArt, LionArt, MangoArt, RhinoArt, RobotArt, SnakeArt, SunArt, TreeTile, TrophyArt, TurtleArt,
} from '@/features/kids/KidsArt';
import { STAGE_H, STAGE_W, type Engine, type PenOp, type SpriteState } from './engine';

const ART: Record<string, React.FC<{ size?: number }>> = {
  zuva: RobotArt, lion: LionArt, turtle: TurtleArt, elephant: ElephantArt, giraffe: GiraffeArt, rhino: RhinoArt, mango: MangoArt,
  bug: BugArt, snake: SnakeArt, sun: SunArt, bulb: BulbArt, trophy: TrophyArt, linebot: LineBotArt, computer: ComputerArt, tree: TreeTile,
};
const images = new Map<string, HTMLImageElement>();
export function characterImage(id: string): HTMLImageElement {
  let img = images.get(id);
  if (!img) {
    const svg = renderToStaticMarkup(createElement(ART[id] ?? RobotArt, { size: 192 })).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    images.set(id, img);
  }
  return img;
}
export const characterSrc = (id: string) => characterImage(id).src;

function drawBackdrop(ctx: CanvasRenderingContext2D, id: string) {
  const W = STAGE_W, H = STAGE_H;
  const grad = (stops: [number, string][], x0 = 0, y0 = 0, x1 = 0, y1 = H) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; };
  switch (id) {
    case 'grid': {
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 20) { ctx.strokeStyle = x % 100 === 40 ? '#C9D6E8' : '#EDF2F8'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 20) { ctx.strokeStyle = '#EDF2F8'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = '#8FA6C4'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
      ctx.fillStyle = '#6B7F99'; ctx.font = '600 10px "IBM Plex Mono", monospace';
      for (let x = -200; x <= 200; x += 100) if (x) ctx.fillText(String(x), W / 2 + x + 3, H / 2 + 12);
      for (let y = -100; y <= 100; y += 100) if (y) ctx.fillText(String(y), W / 2 + 4, H / 2 - y - 3);
      ctx.fillText('x', W - 12, H / 2 - 6); ctx.fillText('y', W / 2 + 6, 12);
      break;
    }
    case 'sky': {
      ctx.fillStyle = grad([[0, '#5FB4F2'], [1, '#D8F0FF']]); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFD25E'; ctx.beginPath(); ctx.arc(400, 60, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (const [x, y, s] of [[90, 70, 1], [250, 110, 0.8], [360, 160, 0.6]] as const) { ctx.beginPath(); ctx.arc(x, y, 22 * s, 0, 7); ctx.arc(x + 26 * s, y - 10 * s, 26 * s, 0, 7); ctx.arc(x + 54 * s, y, 20 * s, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#7BC96F'; ctx.fillRect(0, H - 40, W, 40);
      break;
    }
    case 'savanna': {
      ctx.fillStyle = grad([[0, '#FF9E5E'], [0.55, '#FFD58A'], [1, '#FFE9B8']]); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFF4C2'; ctx.beginPath(); ctx.arc(W / 2, H - 90, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C98A3C'; ctx.fillRect(0, H - 70, W, 70);
      ctx.fillStyle = '#5B3A1E';
      for (const [x, s] of [[70, 1], [400, 0.8]] as const) {
        ctx.fillRect(x - 3 * s, H - 70 - 60 * s, 6 * s, 60 * s);
        ctx.beginPath(); ctx.ellipse(x, H - 70 - 62 * s, 46 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'night': {
      ctx.fillStyle = grad([[0, '#0B1430'], [1, '#22335E']]); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 70; i++) { const x = (i * 97) % W, y = (i * 53) % (H - 60), r = (i % 3) * 0.5 + 0.6; ctx.globalAlpha = 0.5 + (i % 5) / 10; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#F5F0E6'; ctx.beginPath(); ctx.arc(390, 70, 26, 0, 7); ctx.fill();
      ctx.fillStyle = '#0B1430'; ctx.beginPath(); ctx.arc(402, 62, 24, 0, 7); ctx.fill();
      break;
    }
    case 'stone': {
      ctx.fillStyle = '#E9DDC7'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#C9B48F'; ctx.lineWidth = 2;
      for (let row = 0; row < H / 24; row++) for (let c = -1; c < W / 48 + 1; c++) ctx.strokeRect(c * 48 + (row % 2) * 24, row * 24, 48, 24);
      ctx.strokeStyle = '#8C6D3F'; ctx.lineWidth = 4; ctx.beginPath();
      for (let x = 0; x <= W; x += 24) ctx.lineTo(x, 60 + ((x / 24) % 2 ? 14 : 0));
      ctx.stroke();
      break;
    }
    case 'lake': {
      ctx.fillStyle = grad([[0, '#9ED8F5'], [0.5, '#E6F6FF'], [0.5, '#3E8FC2'], [1, '#1F5F8B']]); ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) { const y = H / 2 + 20 + i * 18; ctx.beginPath(); ctx.moveTo(40 + (i * 37) % 120, y); ctx.lineTo(120 + (i * 37) % 120, y); ctx.stroke(); }
      break;
    }
    default: ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  }
}

function drawSprite(ctx: CanvasRenderingContext2D, s: Omit<SpriteState, 'blocks'>) {
  if (!s.visible) return;
  const img = characterImage(s.character);
  if (!img.complete) return;
  const size = (96 * s.size) / 100;
  ctx.save();
  ctx.translate(STAGE_W / 2 + s.x, STAGE_H / 2 - s.y);
  ctx.rotate(((s.dir - 90) * Math.PI) / 180);
  ctx.globalAlpha = 1 - s.ghost / 100;
  if (s.colorEffect) ctx.filter = `hue-rotate(${(s.colorEffect / 200) * 360}deg)`;
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(/\s+/), lines: string[] = [];
  let cur = '';
  for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines.slice(0, 6);
}

function drawBubble(ctx: CanvasRenderingContext2D, s: SpriteState) {
  if (!s.bubble?.text || !s.visible) return;
  ctx.font = '700 13px "Manrope Variable", system-ui, sans-serif';
  const lines = wrapText(ctx, s.bubble.text, 150);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20, h = lines.length * 17 + 14;
  const r = (s.radius * s.size) / 100;
  let x = STAGE_W / 2 + s.x + r * 0.4, y = STAGE_H / 2 - s.y - r - h - 10;
  x = Math.min(STAGE_W - w - 4, Math.max(4, x)); y = Math.max(4, y);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#142B52'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  if (s.bubble.think) {
    for (const [dx, dy, rr] of [[14, h + 6, 4], [8, h + 14, 2.5]] as const) { ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, 7); ctx.fill(); ctx.stroke(); }
  } else {
    ctx.beginPath(); ctx.moveTo(x + 14, y + h - 1); ctx.lineTo(x + 8, y + h + 10); ctx.lineTo(x + 26, y + h - 1); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x + 14, y + h - 3, 11, 4);
  }
  ctx.fillStyle = '#142B52';
  lines.forEach((l, i) => ctx.fillText(l, x + 10, y + 21 + i * 17));
}

/** Holds the pen layer between frames and draws one frame of the stage. */
export class StageRenderer {
  private pen: HTMLCanvasElement;
  private penCtx: CanvasRenderingContext2D;
  constructor(private canvas: HTMLCanvasElement, private scale = 2) {
    canvas.width = STAGE_W * scale; canvas.height = STAGE_H * scale;
    this.pen = document.createElement('canvas');
    this.pen.width = STAGE_W * scale; this.pen.height = STAGE_H * scale;
    this.penCtx = this.pen.getContext('2d')!;
    this.penCtx.scale(scale, scale);
  }
  clearPen() { this.penCtx.clearRect(0, 0, STAGE_W, STAGE_H); }
  private applyPen(ops: PenOp[]) {
    const c = this.penCtx;
    for (const op of ops) {
      if (op.kind === 'clear') this.clearPen();
      else if (op.kind === 'stamp') drawSprite(c, op.sprite);
      else { c.strokeStyle = op.color; c.lineWidth = op.size; c.lineCap = 'round'; c.beginPath(); c.moveTo(STAGE_W / 2 + op.x1, STAGE_H / 2 - op.y1); c.lineTo(STAGE_W / 2 + op.x2, STAGE_H / 2 - op.y2); c.stroke(); }
    }
  }
  draw(engine: Engine) {
    if (engine.pen.length) { this.applyPen(engine.pen); engine.pen.length = 0; }
    const ctx = this.canvas.getContext('2d')!;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    drawBackdrop(ctx, engine.backdrop);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.pen, 0, 0);
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    for (const s of engine.sprites) drawSprite(ctx, s);
    for (const s of engine.sprites) drawBubble(ctx, s);
  }
}

// ── Sound ──────────────────────────────────────────────────────────────────────
let audio: AudioContext | null = null;
export function playSounds(engine: Engine, muted: boolean) {
  const ops = engine.sounds.splice(0);
  if (muted || !ops.length || typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  const a = audio, t = a.currentTime;
  for (const op of ops) {
    const g = a.createGain(); g.connect(a.destination);
    if (op.kind === 'note') {
      const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((op.midi - 69) / 12);
      const d = Math.max(0.05, op.ms / 1000);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); o.start(t); o.stop(t + d + 0.05);
    } else {
      const len = op.drum === 'kick' ? 0.3 : 0.15;
      if (op.drum === 'kick') {
        const o = a.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + len);
        g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); o.start(t); o.stop(t + len);
      } else {
        const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate), data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        const src = a.createBufferSource(); src.buffer = buf;
        const f = a.createBiquadFilter(); f.type = op.drum === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = op.drum === 'hat' ? 7000 : op.drum === 'clap' ? 1500 : 1800;
        g.gain.setValueAtTime(op.drum === 'hat' ? 0.15 : 0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        src.connect(f); f.connect(g); src.start(t);
      }
    }
  }
}
