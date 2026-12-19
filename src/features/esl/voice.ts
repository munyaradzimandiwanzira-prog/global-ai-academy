import { useCallback, useEffect, useRef, useState } from 'react';
import type { Accent, EslTier } from '@shared/esl';
import { splitForSpeech } from '@shared/speech';
import { storage } from '@/lib/utils';

/**
 * Zuva's voice, everywhere on the site. Uses the server voice (OpenAI, accent- and voice-aware,
 * cached for everyone, so the second child to hear "apple" costs nothing). Long text is split into
 * sentences that play one after another, with the next one fetched while the current one plays.
 * The device's own voice is only a fallback: offline, the daily voice budget used up, or a clip
 * that fails.
 */
export type Pace = 'word' | EslTier;
const muted = storage<boolean>('gaa:esl:muted:v1', false);
const clips = new Map<string, string>();
let current: HTMLAudioElement | null = null;
/** Turned off only when the server says today's voice budget is used up; a single failure doesn't. */
let serverVoice = true;
/** Bumps on every new say() or stop, so a long reply stops as soon as something else speaks. */
let generation = 0;

/** The voices learners can choose for Zuva (all OpenAI voices; marin and cedar sound the most natural). */
export const ZUVA_VOICES = [
  { id: 'marin', label: 'Marin', note: 'Recommended · warm and natural' },
  { id: 'cedar', label: 'Cedar', note: 'Recommended · calm and natural' },
  { id: 'coral', label: 'Coral', note: 'Bright and friendly' },
  { id: 'sage', label: 'Sage', note: 'Gentle and clear' },
  { id: 'ballad', label: 'Ballad', note: 'Soft and expressive' },
  { id: 'ash', label: 'Ash', note: 'Clear and steady' },
  { id: 'verse', label: 'Verse', note: 'Lively' },
  { id: 'alloy', label: 'Alloy', note: 'Neutral' },
  { id: 'echo', label: 'Echo', note: 'Even and measured' },
  { id: 'shimmer', label: 'Shimmer', note: 'Light and upbeat' },
] as const;
export type ZuvaVoiceId = (typeof ZUVA_VOICES)[number]['id'];
const voicePref = storage<ZuvaVoiceId>('gaa:zuva:voice:v1', 'marin');
const accentPref = storage<Accent>('gaa:zuva:accent:v1', 'gb');
export const getZuvaVoice = (): ZuvaVoiceId => (ZUVA_VOICES.some((v) => v.id === voicePref.get()) ? voicePref.get() : 'marin');
export const setZuvaVoice = (v: ZuvaVoiceId) => { voicePref.set(v); clips.clear(); };
/** The accent Zuva uses outside the English course (the course has its own accent setting). */
export const getZuvaAccent = (): Accent => (accentPref.get() === 'us' ? 'us' : 'gb');
export const setZuvaAccent = (a: Accent) => accentPref.set(a);


export const isMuted = () => muted.get();
export function setMuted(v: boolean) { muted.set(v); if (v) stopSpeaking(); }

export function stopSpeaking() {
  generation++;
  current?.pause();
  current = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

export type VoiceLang = 'en' | 'pt-MZ' | 'zh-CN';

function browserSay(text: string, accent: Accent, pace: Pace, voiceLang: VoiceLang = 'en'): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    // Devices rarely have a Mozambican voice; European Portuguese is the closest standard.
    const lang = voiceLang === 'pt-MZ' ? 'pt-PT' : voiceLang === 'zh-CN' ? 'zh-CN' : accent === 'us' ? 'en-US' : 'en-GB';
    u.lang = lang;
    u.rate = pace === 'early' || pace === 'word' ? 0.8 : pace === 'primary' ? 0.92 : 1;
    u.pitch = pace === 'early' ? 1.2 : 1.05;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang === lang && /female|samantha|serena|libby|sonia|jenny|aria|google/i.test(x.name)) ?? voices.find((x) => x.lang === lang) ?? voices.find((x) => x.lang.startsWith(voiceLang === 'pt-MZ' ? 'pt' : voiceLang === 'zh-CN' ? 'zh' : 'en'));
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  });
}

/** Fetches (or reuses) the clip for one piece of text. Resolves to an object URL, or null if the server voice can't. */
async function clipFor(text: string, accent: Accent, pace: Pace, lang: VoiceLang, voice: ZuvaVoiceId): Promise<string | null> {
  const key = `${voice}|${lang}|${accent}|${pace}|${text}`;
  const hit = clips.get(key);
  if (hit) return hit;
  try {
    const res = await fetch('/api/esl/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, accent, pace, lang, voice }) });
    if (!res.ok) {
      // Today's voice budget used up (or this visitor's limit): use the device voice for the rest of the visit.
      if (res.status === 429) serverVoice = false;
      return null;
    }
    const url = URL.createObjectURL(await res.blob());
    clips.set(key, url);
    return url;
  } catch {
    return null;
  }
}

function play(url: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const a = new Audio(url);
    current = a;
    a.onended = () => resolve(true);
    a.onerror = () => resolve(false);
    a.play().catch(() => resolve(false));
  });
}

/** Say something in Zuva's voice. Resolves when it has finished (or straight away when muted). */
export async function say(text: string, accent: Accent, pace: Pace = 'primary', lang: VoiceLang = 'en'): Promise<void> {
  const clean = text.replace(/<[^>]+>/g, ' ').replace(/[*_#`>]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean || muted.get()) return;
  stopSpeaking();
  const mine = generation;
  if (!serverVoice || (typeof navigator !== 'undefined' && !navigator.onLine)) return browserSay(clean, accent, pace, lang);
  const voice = getZuvaVoice();
  const parts = splitForSpeech(clean);
  let next = clipFor(parts[0]!, accent, pace, lang, voice);
  for (let i = 0; i < parts.length; i++) {
    const url = await next;
    if (mine !== generation) return; // something else started speaking, or it was stopped
    // Fetch the next piece while this one plays, so there's no gap between sentences.
    if (i + 1 < parts.length) next = clipFor(parts[i + 1]!, accent, pace, lang, voice);
    const ok = url ? await play(url) : false;
    if (mine !== generation) return;
    // A piece that won't play: the device reads the rest, so nothing is skipped.
    if (!ok) return browserSay(parts.slice(i).join(' '), accent, pace, lang);
  }
}

/** Plays a short sample of a voice (for the voice picker). */
export async function previewVoice(voice: ZuvaVoiceId, accent: Accent): Promise<void> {
  stopSpeaking();
  const mine = generation;
  const url = await clipFor('Hi! I’m Zuva. Let’s learn something new together.', accent, 'secondary', 'en', voice);
  if (mine !== generation) return;
  if (!url || !(await play(url))) await browserSay('Hi! I’m Zuva. Let’s learn something new together.', accent, 'secondary', 'en');
}

export function useMutedEsl() {
  const [m, setM] = useState(muted.get);
  const toggle = useCallback(() => setM((x) => { setMuted(!x); return !x; }), []);
  return { muted: m, toggle };
}

// ── Microphone ───────────────────────────────────────────────────────────

export const micSupported = () => typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
}

export type MicState = 'idle' | 'asking' | 'listening' | 'checking';

/**
 * Record a short answer (up to `maxMs`), stopping early after a moment of quiet once the learner
 * has spoken, so small children don't have to press stop. Audio goes to the server once to be
 * transcribed and is not stored.
 */
export function useMic(maxMs = 5000) {
  const [state, setState] = useState<MicState>('idle');
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef<() => void>(() => {});
  useEffect(() => () => stopRef.current(), []);

  const record = useCallback(async (): Promise<Blob | null> => {
    setError(null);
    if (!micSupported()) { setError('This device can’t use the microphone here.'); return null; }
    setState('asking');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setState('idle');
      setError('Please allow the microphone so Zuva can hear you (or ask a grown-up to help).');
      return null;
    }
    stopSpeaking();
    const mime = pickMime();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);
    let spoke = false, quietSince = 0, raf = 0;
    const started = Date.now();
    return new Promise<Blob | null>((resolve) => {
      const finish = () => { if (rec.state === 'recording') rec.stop(); };
      stopRef.current = finish;
      const loop = () => {
        analyser.getByteTimeDomainData(buf);
        let peak = 0;
        for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
        const l = Math.min(1, peak / 64);
        setLevel(l);
        if (l > 0.12) { spoke = true; quietSince = 0; } else if (spoke && !quietSince) quietSince = Date.now();
        const elapsed = Date.now() - started;
        if (elapsed > maxMs || (spoke && quietSince && Date.now() - quietSince > 900 && elapsed > 700)) return finish();
        raf = requestAnimationFrame(loop);
      };
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
        setLevel(0);
        setState('checking');
        resolve(chunks.length && spoke ? new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }) : null);
        if (!spoke) { setState('idle'); setError('I didn’t hear anything. Try again a bit louder!'); }
      };
      rec.start();
      setState('listening');
      raf = requestAnimationFrame(loop);
    });
  }, [maxMs]);

  return { state, setState, level, error, setError, record, stop: () => stopRef.current() };
}

export interface HearResult { heard: string; ok: boolean; score: number; close: boolean }

export async function hear(blob: Blob, target: string, tier: EslTier, context: string[]): Promise<HearResult> {
  const fd = new FormData();
  fd.append('audio', blob, blob.type.includes('mp4') ? 'speech.m4a' : 'speech.webm');
  fd.append('target', target);
  fd.append('tier', tier);
  fd.append('context', context.slice(0, 20).join(', '));
  const res = await fetch('/api/esl/hear', { method: 'POST', credentials: 'same-origin', body: fd });
  const data = (await res.json().catch(() => null)) as (HearResult & { error?: { message: string } }) | null;
  if (!res.ok || !data) throw new Error(data?.error?.message ?? 'Zuva couldn’t hear that. Try again.');
  return data;
}

/** Rough test for a Portuguese passage (accented letters or common function words). */
const PT_HINT = /[ãõçâêôáéíóú]|\b(não|você|tu|em português|para|também|muito|está|estás|isto|porque|significa|palavra|quando|depois|fazer|podes)\b/i;

/**
 * Read a reply that mixes English with Portuguese explanations: each part in its own voice.
 * Portuguese is usually in brackets or on its own line (the persona asks Zuva to do that).
 */
export async function sayMixed(text: string, accent: Accent, pace: Pace, support: 'off' | 'pt-MZ'): Promise<void> {
  if (support !== 'pt-MZ') return say(text, accent, pace);
  const parts = text.split(/(\([^)]{3,}\)|\n+)/).map((p) => p.replace(/^\(|\)$/g, '').trim()).filter(Boolean);
  for (const p of parts) {
    if (muted.get()) return;
    await say(p, accent, pace, PT_HINT.test(p) ? 'pt-MZ' : 'en');
  }
}
