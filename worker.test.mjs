import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './worker.mjs';

const origin = 'https://worker.example';
const token = 'fixture-token';
const makeEnv = (run = async () => ({ response: 'A test answer' })) => ({
  WORKER_ACCESS_TOKEN: token, AI: { run },
});
function chat(body, headers = {}, env = makeEnv()) {
  return worker.fetch(new Request(origin + '/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token, ...headers },
    body,
    duplex: 'half',
  }), env);
}

test('health works without binding and unknown routes return 404', async () => {
  assert.deepEqual(await (await worker.fetch(new Request(origin + '/health'), {})).json(), { ok: true });
  assert.equal((await worker.fetch(new Request(origin), {})).status, 404);
  const method = await worker.fetch(new Request(origin + '/api/chat'), {});
  assert.equal(method.status, 405);
  assert.equal(method.headers.get('allow'), 'POST');
});

test('requires a configured binding and rejects invalid authorization before inference', async () => {
  let calls = 0;
  const env = makeEnv(async () => { calls++; });
  assert.equal((await chat('invalid', {}, {})).status, 503);
  assert.equal((await chat('invalid', { authorization: 'Bearer wrong' }, env)).status, 401);
  assert.equal((await chat('invalid', { authorization: '' }, env)).status, 401);
  assert.equal(calls, 0);
});

test('rejects invalid media type, malformed JSON and bad prompts', async () => {
  assert.equal((await chat('{}', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await chat('{"prompt":')).status, 400);
  assert.equal((await chat('{"prompt":"  "}')).status, 400);
  assert.equal((await chat(JSON.stringify({ prompt: 'a'.repeat(4001) }))).status, 400);
});

test('caps streamed body size before inference', async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(9000));
      controller.enqueue(new Uint8Array(9000));
      controller.close();
    },
  });
  assert.equal((await chat(stream)).status, 413);
});

test('forwards bounded Unicode chat input and returns a normalized body', async () => {
  let seen;
  const env = makeEnv(async (model, options) => {
    seen = { model, options };
    return { response: 'বাংলা উত্তর', internal: 'irrelevant' };
  });
  env.AI_MODEL = '@cf/example/test';
  const response = await chat(JSON.stringify({ prompt: '  বাংলা  ' }), {}, env);
  assert.deepEqual(await response.json(), { answer: 'বাংলা উত্তর' });
  assert.deepEqual(seen, { model: env.AI_MODEL, options: {
    messages: [{ role: 'user', content: 'বাংলা' }], max_tokens: 256, stream: false,
  } });
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('upstream errors exclude provider details', async () => {
  const response = await chat('{"prompt":"hello"}', {}, makeEnv(async () => {
    throw Error('private provider detail');
  }));
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: 'ai_unavailable' });
  assert.equal((await chat('{"prompt":"hello"}', {}, makeEnv(async () => ({})))).status, 502);
});
