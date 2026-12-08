# Cloudflare Workers AI starter

- Use Node.js 22 or later. Run npm test after changing the worker.
- Run npm run demo for a local loopback server with a mock AI binding.
- Keep POST /api/chat authorized before inference. Preserve the input byte limit and output token cap.
- Keep GET /health free of model calls, credentials and user information.
- Keep provider errors generic and leave prompt text out of logs.
- Use a fake AI.run binding in tests. Keep production credentials in Worker secrets.
- Before proposing a deployment, report the tests run and explain what changes the deployment would publish.
