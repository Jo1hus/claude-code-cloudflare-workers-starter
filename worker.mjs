import { createHash, timingSafeEqual } from 'node:crypto';

const maxBodyBytes = 16 * 1024;
const maxPromptLength = 4000;
const defaultModel = '@cf/meta/llama-3.2-1b-instruct';
const json = (body, status = 200, headers = {}) => Response.json(body, {
  status,
  headers: { 'cache-control': 'no-store', ...headers },
});
const error = (code, status, headers) => json({ error: code }, status, headers);

function isAuthorized(request, token) {
  const value = request.headers.get('authorization');
  if (!value?.startsWith('Bearer ')) return false;
  const digest = (text) => createHash('sha256').update(text).digest();
  return timingSafeEqual(digest(value.slice(7)), digest(token));
}

async function readJson(request) {
  const declared = request.headers.get('content-length');
  if (declared !== null && Number(declared) > maxBodyBytes) return { error: 413 };
  if (!request.body) return { error: 400 };
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let length = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBodyBytes) {
        await reader.cancel().catch(() => {});
        return { error: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    return { value: JSON.parse(text + decoder.decode()) };
  } catch {
    await reader.cancel().catch(() => {});
    return { error: 400 };
  } finally {
    reader.releaseLock();
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/health') {
      if (request.method !== 'GET') return error('method_not_allowed', 405, { allow: 'GET' });
      return json({ ok: true });
    }
    if (pathname !== '/api/chat') return error('not_found', 404);
    if (request.method !== 'POST') return error('method_not_allowed', 405, { allow: 'POST' });
    if (!env.WORKER_ACCESS_TOKEN || typeof env.AI?.run !== 'function') {
      return error('service_unconfigured', 503);
    }
    if (!isAuthorized(request, env.WORKER_ACCESS_TOKEN)) {
      return error('unauthorized', 401, { 'www-authenticate': 'Bearer' });
    }

    const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') return error('expected_json', 415);
    const result = await readJson(request);
    if (result.error === 413) return error('body_too_large', 413);
    if (result.error) return error('invalid_json', 400);
    const prompt = typeof result.value?.prompt === 'string' ? result.value.prompt.trim() : '';
    if (!prompt || prompt.length > maxPromptLength) return error('invalid_prompt', 400);

    try {
      const output = await env.AI.run(env.AI_MODEL || defaultModel, {
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 256,
        stream: false,
      });
      if (typeof output?.response !== 'string') return error('unexpected_ai_response', 502);
      return json({ answer: output.response });
    } catch {
      return error('ai_unavailable', 502);
    }
  },
};
