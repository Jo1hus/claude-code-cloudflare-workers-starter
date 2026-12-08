# Claude Code + Cloudflare Workers AI Starter

Build a small AI API with project instructions for Claude Code, a local mock server, and a Cloudflare Workers AI binding for deployment. The mock and tests run with Node.js alone.

| Feature | Location |
| --- | --- |
| Authenticated text generation | POST /api/chat |
| Lightweight liveness check | GET /health |
| Claude Code project instructions | [CLAUDE.md](CLAUDE.md) |
| Worker configuration and model | [wrangler.jsonc](wrangler.jsonc) |
| Error and request limits tests | [worker.test.mjs](worker.test.mjs) |

## Try it locally

Use Node.js 22 or newer.

~~~sh
git clone https://github.com/Jo1hus/claude-code-cloudflare-workers-starter.git
cd claude-code-cloudflare-workers-starter
npm test
npm run demo
~~~

Open a second terminal:

~~~sh
curl http://127.0.0.1:8787/health
curl http://127.0.0.1:8787/api/chat \
  -H 'Authorization: Bearer local-demo-token' \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"Explain Wi-Fi in one sentence."}'
~~~

The demo responds with an echo, prefixed by "Mock response for:". It listens only on loopback. A Cloudflare account, a model download, and provider credentials are unnecessary for this local demo.

~~~mermaid
flowchart LR
    Client["App or curl"] --> Worker["Worker endpoint"]
    Worker --> Check["Authorization and validation"]
    Check --> Binding["Workers AI binding"]
    Binding --> Answer["JSON answer"]
~~~

## Deploy to your Cloudflare account

1. Choose a Worker name in wrangler.jsonc and sign in to your own account using Wrangler.
2. Run npx wrangler@4 deploy. The health endpoint works immediately. The chat route returns 503 until the access secret is present.
3. Run npx wrangler@4 secret put WORKER_ACCESS_TOKEN. Paste a high-entropy value you generated locally, such as the output of openssl rand -hex 32.
4. Send the same POST request to your Worker URL with your access token. Keep that shared token server-side or in your own terminal.
5. Check your Workers AI usage and current quota in your account before making the API available to others. For a public app, integrate user authentication and rate limits on your backend.

The request body supports one plain-text prompt up to 4,000 JavaScript string units, with a 16 KiB body cap. The model outputs up to 256 tokens per request. The example uses a single shared secret. It includes neither per-user accounts nor a request-rate limiter. The test suite exercises the Worker handler with a fake AI binding. A real deployment requires your own Cloudflare account and has not been exercised in these tests.

## Work with Claude Code

Open this folder in Claude Code. A practical first task is “Add integration coverage for the error response from a malformed UTF-8 request, then run npm test.” The project guidance describes the invariants that should survive changes.

[Cloudflare Workers AI bindings](https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/) · [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [MIT license](LICENSE)
