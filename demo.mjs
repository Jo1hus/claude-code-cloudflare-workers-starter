import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import worker from './worker.mjs';

const port = Number(process.env.PORT || 8787);
const host = '127.0.0.1';
const origin = 'http://' + host + ':' + port;
const env = {
  WORKER_ACCESS_TOKEN: 'local-demo-token',
  AI: { async run(_model, { messages }) {
    return { response: 'Mock response for: ' + messages[0].content };
  } },
};

createServer(async (incoming, outgoing) => {
  try {
    const canReadBody = !['GET', 'HEAD'].includes(incoming.method);
    const request = new Request(new URL(incoming.url, origin), {
      method: incoming.method,
      headers: incoming.headers,
      ...(canReadBody ? { body: Readable.toWeb(incoming), duplex: 'half' } : {}),
    });
    const response = await worker.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(await response.text());
  } catch {
    outgoing.writeHead(500, { 'content-type': 'application/json' });
    outgoing.end('{"error":"local_demo_failure"}');
  }
}).listen(port, host, () => console.log('Local mock demo at ' + origin));
