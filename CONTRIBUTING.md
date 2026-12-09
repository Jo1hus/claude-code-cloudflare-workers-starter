# Contributing

Open an issue first if a change alters the API contract or deployment behavior. For a focused fix, a pull request with reproduction steps and a test is welcome.

1. Use Node.js 22 or later.
2. Run npm test before and after making changes.
3. Use npm run demo to check the local mock HTTP server if visible behavior changes.
4. Describe the problem, fix, limitations, and tests in your pull request. Disclose meaningful AI assistance and review every change you submit.

Keep the demo loopback-only. Preserve authentication before inference, request size limits, and the generic provider error responses.
