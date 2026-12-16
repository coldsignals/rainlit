# The natural voice for /tts (Kokoro)

Rainlit's "Natural" voices (Settings > Messages > Voice: Heart and Michael) read /tts messages with
Kokoro, on the computer's own graphics card (WebGPU), in `public/kokoro-worker.js`. Nothing read is
sent anywhere. Only offered where the browser can use the graphics card, and not on phones.

What's here, unchanged:

| File | From | License |
| --- | --- | --- |
| `kokoro.web.js` | [kokoro-js](https://www.npmjs.com/package/kokoro-js) 1.2.1, `dist/kokoro.web.js` (bundles Transformers.js 3.5.1 and phonemizer.js, which uses eSpeak NG) | Apache-2.0 (Transformers.js: Apache-2.0; eSpeak NG: GPL-3.0, which Rainlit's AGPL-3.0 takes in) |
| `ort-wasm-simd-threaded.jsep.mjs` | [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web) 1.22.0-dev.20250409-89f8206ba4, `dist/` (the version kokoro.web.js was built with) | MIT |
| `ort-wasm-simd-threaded.jsep.wasm.gz` | the same, `dist/ort-wasm-simd-threaded.jsep.wasm`, gzipped (server.js sends it as the `.wasm`) | MIT |

The model itself (Kokoro-82M, Apache-2.0) isn't kept in the repository: `lib/kokoro.js` fetches its
files from Hugging Face (`onnx-community/Kokoro-82M-v1.0-ONNX` at revision
`1939ad2a8e416c0acfeecc08a694d14ef25f2231`) the first time a browser asks, checks each against its
SHA-256, and keeps it (in R2 when that's set up), and browsers get them from Rainlit at `/kokoro/...`.
A server without the internet can be given the files with `KOKORO_FROM` (a folder laid out the same).

Why these: on a graphics card only the full-precision model (`onnx/model.onnx`, 310 MB) reads right
and fast (about 11 times faster than it speaks, measured 2026-12-16); fp16 gave NaN, and the 8-bit
ones (88 MB) took about twice as long as they speak, as on the processor.
