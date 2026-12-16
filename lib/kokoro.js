'use strict';

// The natural voice's files (Kokoro-82M, Apache-2.0), for browsers to read /tts messages with
// (public/kokoro-worker.js; public/vendor/kokoro/README.md). Fetched from Hugging Face the first time
// one's asked for, at a fixed revision, checked against its SHA-256, then kept (in R2, if it's set up:
// lib/blobs.js 'models'), so browsers get them from Rainlit, never from Hugging Face. One fetch at a
// time each, however many ask at once. A server without the internet (or a test) can be handed them:
// KOKORO_FROM, a folder laid out the same.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');
const blobs = require('./blobs');
const storage = require('./storage');

const REPO = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const REVISION = '1939ad2a8e416c0acfeecc08a694d14ef25f2231';
const JSON_TYPE = 'application/json';
const BINARY = 'application/octet-stream';
const FILES = {
  'config.json': { sha256: 'df34b4f930b23447cd4dc410fabfb42eb3f24e803e6c3f97d618fb359380a36f', size: 44, type: JSON_TYPE },
  'tokenizer.json': { sha256: '77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34', size: 3497, type: JSON_TYPE },
  'tokenizer_config.json': { sha256: 'be1cb066d6ef6b074b3f15e6a6dd21ac88ff3cdaedf325f0aaed686c70f75d20', size: 113, type: JSON_TYPE },
  'onnx/model.onnx': { sha256: '8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb', size: 325532232, type: BINARY },
  'voices/af_heart.bin': { sha256: 'd583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b', size: 522240, type: BINARY },
  'voices/am_michael.bin': { sha256: '1d1f21dd8da39c30705cd4c75d039d265e9bc4a2a93ed09bc9e1b1225eb95ba1', size: 522240, type: BINARY },
};
const FROM = String(process.env.KOKORO_FROM || '').trim();

// Its name among the kept files (a name, never a path).
const nameOf = (file) => `kokoro-${file.replace(/\//g, '-')}`;

const getting = new Map(); // (file -> its fetch, while it's on its way)

// The kept file's name, fetched first if it isn't kept yet. Throws if it can't be had (or isn't
// what it should be).
async function ensure(file) {
  const want = FILES[file];
  if (!want) throw new Error('not one of its files');
  const name = nameOf(file);
  if (blobs.exists('models', name)) return name;
  if (!getting.has(file)) getting.set(file, fetchFile(file, want, name).finally(() => getting.delete(file)));
  await getting.get(file);
  return name;
}

async function fetchFile(file, want, name) {
  if (!storage.diskHasRoom(want.size)) throw new Error("there's no room on the disk for it");
  let source;
  if (FROM) {
    source = fs.createReadStream(path.join(FROM, file));
  } else {
    const r = await fetch(`https://huggingface.co/${REPO}/resolve/${REVISION}/${file}`);
    if (!r.ok || !r.body) throw new Error(`Hugging Face said ${r.status}`);
    source = Readable.fromWeb(r.body);
  }
  const partial = blobs.localPath('models', `${name}.part`);
  const hash = crypto.createHash('sha256');
  let size = 0;
  const check = new Transform({
    transform(chunk, _enc, done) {
      size += chunk.length;
      hash.update(chunk);
      done(size > want.size ? new Error('bigger than it should be') : null, chunk);
    },
  });
  try {
    await pipeline(source, check, fs.createWriteStream(partial));
    if (size !== want.size || hash.digest('hex') !== want.sha256) throw new Error("it isn't the file it should be");
    fs.renameSync(partial, blobs.localPath('models', name));
  } catch (err) {
    fs.rmSync(partial, { force: true });
    console.warn(`[kokoro] Couldn't get ${file}: ${err.message}`);
    throw err;
  }
  console.log(`[kokoro] Got ${file} (${storage.size(size)}).`);
  blobs.offload('models', name, want.type); // (to R2, if it's set up: served from here meanwhile)
}

module.exports = { FILES, ensure };
