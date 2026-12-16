import type { IncomingMessage, ServerResponse } from 'node:http';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(
    JSON.stringify({
      status: 'online',
      engine: 'VEXORA Cloud Posture Endpoint v2.4',
      mode: 'non-invasive',
    })
  );
}
