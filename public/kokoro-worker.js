// The natural voice for /tts (public/app.js: kokoro...): Kokoro (82M, Apache-2.0) through kokoro-js
// (public/vendor/kokoro), reading on this computer's graphics card (WebGPU), out of the page's way.
// Its files come from Rainlit (/kokoro/...: lib/kokoro.js, which fetched them from Hugging Face once),
// never from Hugging Face itself. One message at a time, a sentence at a time (each played as it's
// ready); one asked to stop isn't read on.
//   { type: 'load' }                     -> { type: 'progress', loaded, total }..., { type: 'ready' } (or 'failed')
//   { type: 'say', id, text, voice }     -> { type: 'said', id, audio, rate } a sentence at a time, then 'done' (or 'error')
//   { type: 'cancel', before }           -> those asked for before `before` aren't read on
import { KokoroTTS, TextSplitterStream, env } from '/vendor/kokoro/kokoro.web.js';

env.wasmPaths = '/vendor/kokoro/';
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const HUB = `https://huggingface.co/${MODEL}/resolve/main/`;
// (What it'd ask Hugging Face for, asked of Rainlit instead.)
const hubFetch = self.fetch.bind(self);
self.fetch = (input, init) => {
  const url = String(typeof input === 'string' ? input : (input && input.url) || '');
  return hubFetch(url.startsWith(HUB) ? `/kokoro/${url.slice(HUB.length)}` : input, init);
};

let loading = null;
function load() {
  if (!loading) {
    loading = (async () => {
      const tts = await KokoroTTS.from_pretrained(MODEL, {
        dtype: 'fp32', // (on a graphics card, the one that reads right: fp16 gave NaN; 8-bit was slow)
        device: 'webgpu',
        progress_callback: (p) => {
          if (p && p.status === 'progress' && /model\.onnx$/.test(p.file || '')) postMessage({ type: 'progress', loaded: p.loaded || 0, total: p.total || 0 });
        },
      });
      // (Its first reading sets up what it runs on the card, a couple of seconds: now, not on a message.)
      await tts.generate('Hi.', { voice: 'af_heart' });
      return tts;
    })();
    loading.catch(() => { loading = null; });
  }
  return loading;
}

const why = (err) => String((err && err.message) || err || 'it stopped').slice(0, 200);
let cancelBefore = 0;

async function say(m) {
  if (m.id < cancelBefore) return postMessage({ type: 'done', id: m.id });
  try {
    const tts = await load();
    const text = new TextSplitterStream();
    text.push(String(m.text || ''));
    text.close();
    for await (const { audio } of tts.stream(text, { voice: m.voice })) {
      if (m.id < cancelBefore) break;
      const data = audio.audio;
      // (Not sound (a card it reads wrong on): said so, for the device's own voice to read it.)
      for (let i = 0; i < data.length; i += 64) if (Number.isNaN(data[i])) throw new Error('not sound');
      postMessage({ type: 'said', id: m.id, audio: data, rate: audio.sampling_rate }, [data.buffer]);
    }
    postMessage({ type: 'done', id: m.id });
  } catch (err) {
    postMessage({ type: 'error', id: m.id, why: why(err) });
  }
}

let queue = Promise.resolve();
self.onmessage = (e) => {
  const m = e.data || {};
  if (m.type === 'cancel') {
    cancelBefore = Math.max(cancelBefore, Number(m.before) || 0);
    return;
  }
  if (m.type === 'load') {
    load().then(() => postMessage({ type: 'ready' }), (err) => postMessage({ type: 'failed', why: why(err) }));
    return;
  }
  if (m.type === 'say') queue = queue.then(() => say(m));
};
