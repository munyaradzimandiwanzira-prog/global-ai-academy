import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_VOICE, REALTIME_TTS_MODEL, encodeMp3, isZuvaVoice, joinPcm, speakToMp3, voiceModel } from '../worker/lib/voice';
import { splitForSpeech } from '../shared/speech';

/** A stand-in for the Workers outbound WebSocket that plays the Realtime API's side of the conversation. */
class FakeSocket {
  sent: Record<string, unknown>[] = [];
  private handlers: Record<string, ((ev: { data?: unknown }) => void)[]> = {};
  constructor(private script: (ev: Record<string, unknown>, socket: FakeSocket) => void) {}
  accept() { queueMicrotask(() => this.emit('message', { type: 'session.created' })); }
  addEventListener(type: string, fn: (ev: { data?: unknown }) => void) { (this.handlers[type] ??= []).push(fn); }
  send(raw: string) { const ev = JSON.parse(raw); this.sent.push(ev); this.script(ev, this); }
  close() { this.handlers.close?.forEach((f) => f({})); }
  emit(type: string, data?: unknown) { this.handlers[type]?.forEach((f) => f({ data: data === undefined ? undefined : JSON.stringify(data) })); }
}

const pcmB64 = (samples: number) => Buffer.from(new Int16Array(Array.from({ length: samples }, (_, i) => Math.round(Math.sin(i / 8) * 8000))).buffer).toString('base64');
const okScript = (ev: Record<string, unknown>, s: FakeSocket) => {
  if (ev.type !== 'response.create') return;
  queueMicrotask(() => {
    s.emit('message', { type: 'response.output_audio.delta', delta: pcmB64(2400) });
    s.emit('message', { type: 'response.output_audio.delta', delta: pcmB64(2400) });
    s.emit('message', { type: 'response.done', response: { status: 'completed' } });
  });
};
const env = (extra: Partial<Env> = {}) => ({ OPENAI_API_KEY: 'sk-test', ...extra }) as unknown as Env;

afterEach(() => vi.unstubAllGlobals());

describe('voice: audio encoding', () => {
  it('turns PCM into a much smaller MP3', () => {
    const pcm = new Int16Array(24_000).map((_, i) => Math.round(Math.sin(i / 10) * 9000));
    const mp3 = encodeMp3(pcm);
    expect(mp3.length).toBeGreaterThan(1000);
    expect(mp3.length).toBeLessThan(pcm.byteLength / 5);
    // MPEG frame sync: 11 set bits at the start of the first frame.
    expect(mp3[0]).toBe(0xff);
    expect(mp3[1]! & 0xe0).toBe(0xe0);
  });

  it('joins chunks even when a sample is split across two of them', () => {
    const joined = joinPcm([new Uint8Array([0x01]), new Uint8Array([0x02, 0x03, 0x04])]);
    expect(Array.from(joined)).toEqual([0x0201, 0x0403]);
  });
});

describe('voice: choosing a voice and model', () => {
  it('knows the Realtime voices and defaults to marin', () => {
    expect(DEFAULT_VOICE).toBe('marin');
    expect(isZuvaVoice('cedar')).toBe(true);
    expect(isZuvaVoice('nova')).toBe(false); // not offered by the Realtime model
  });
  it('uses the Realtime model unless the retiring engine is forced', () => {
    expect(voiceModel(env())).toBe(REALTIME_TTS_MODEL);
    expect(voiceModel(env({ ESL_TTS_ENGINE: 'speech' }))).toBe('gpt-4o-mini-tts');
  });
});

describe('voice: speaking through the Realtime API', () => {
  it('asks for a verbatim reading in the chosen voice and returns MP3', async () => {
    const socket = new FakeSocket(okScript);
    const fetchMock = vi.fn(async () => ({ status: 101, webSocket: socket }));
    vi.stubGlobal('fetch', fetchMock);
    const mp3 = await speakToMp3(env(), { text: 'What is two plus two?', voice: 'cedar', style: 'Speak slowly.' });
    expect(mp3[0]).toBe(0xff);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://api.openai.com/v1/realtime?model=${REALTIME_TTS_MODEL}`);
    expect((init.headers as Record<string, string>).Upgrade).toBe('websocket');
    const update = socket.sent.find((e) => e.type === 'session.update') as { session: { output_modalities: string[]; instructions: string; audio: { output: { voice: string; format: { rate: number } } } } };
    expect(update.session.audio.output.voice).toBe('cedar');
    expect(update.session.audio.output.format.rate).toBe(24_000);
    expect(update.session.output_modalities).toEqual(['audio']);
    expect(update.session.instructions).toMatch(/word for word/);
    expect(update.session.instructions).toMatch(/Do not answer/);
    expect(update.session.instructions).toMatch(/Speak slowly\./);
    const item = socket.sent.find((e) => e.type === 'conversation.item.create') as { item: { content: { text: string }[] } };
    expect(item.item.content[0]!.text).toBe('What is two plus two?');
    expect(socket.sent.at(-1)!.type).toBe('response.create');
  });

  it('falls back to the retiring speech model before its shutdown date', async () => {
    const socket = new FakeSocket((ev, s) => { if (ev.type === 'response.create') queueMicrotask(() => s.emit('message', { type: 'error', error: { message: 'boom' } })); });
    const speech = new Uint8Array([0x49, 0x44, 0x33]);
    const fetchMock = vi.fn(async (url: string) => (url.includes('/realtime') ? { status: 101, webSocket: socket } : new Response(speech)));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const out = await speakToMp3(env(), { text: 'Hello', voice: 'marin', style: '' }, Date.parse('2026-12-10'));
    expect(Array.from(out)).toEqual([0x49, 0x44, 0x33]);
    expect(fetchMock.mock.calls[1]![0]).toMatch(/\/v1\/audio\/speech$/);
  });

  it('after the shutdown date a failure means the device voice (503), not a dead model', async () => {
    const socket = new FakeSocket((ev, s) => { if (ev.type === 'response.create') queueMicrotask(() => s.emit('message', { type: 'response.done', response: { status: 'failed' } })); });
    const fetchMock = vi.fn(async () => ({ status: 101, webSocket: socket }));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(speakToMp3(env(), { text: 'Hello', voice: 'marin', style: '' }, Date.parse('2027-01-07'))).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('voice: splitting long text for playback', () => {
  it('keeps short text whole', () => {
    expect(splitForSpeech('Hello there. How are you?')).toEqual(['Hello there. How are you?']);
  });
  it('splits at sentence ends and never exceeds the limit', () => {
    const text = Array.from({ length: 12 }, (_, i) => `This is sentence number ${i + 1}, and it has a few words in it.`).join(' ');
    const parts = splitForSpeech(text, 120);
    expect(parts.length).toBeGreaterThan(3);
    for (const p of parts) { expect(p.length).toBeLessThanOrEqual(120); expect(p).toMatch(/\.$/); }
    expect(parts.join(' ')).toBe(text);
  });
  it('breaks a very long sentence at spaces without losing words', () => {
    const text = `${'word '.repeat(150).trim()}.`;
    const parts = splitForSpeech(text, 100);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(100);
    expect(parts.join(' ')).toBe(text);
  });
});
