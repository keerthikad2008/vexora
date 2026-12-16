import type { IncomingMessage, ServerResponse } from 'node:http';
import { isAuthorizedLabHost, runSafeLocalScan } from '../server/scannerEngine.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let body = '';
  for await (const chunk of req) {
    body += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
    if (body.length > 32_768) {
      res.statusCode = 413;
      res.end(JSON.stringify({ error: 'Payload too large' }));
      return;
    }
  }

  try {
    const payload = JSON.parse(body || '{}') as {
      target?: string;
      scanType?: string;
      authorized?: boolean;
    };

    if (!payload.authorized) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error: 'Explicit target authorization attestation is required before scanning.',
        })
      );
      return;
    }

    if (!payload.target) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Target URL is required.' }));
      return;
    }

    const parsed = new URL(payload.target);
    if (!isAuthorizedLabHost(parsed.hostname)) {
      res.statusCode = 403;
      res.end(
        JSON.stringify({
          error:
            'Policy block: VEXORA live checks are restricted to localhost and authorized RFC1918 / .local lab environments.',
        })
      );
      return;
    }

    const result = await runSafeLocalScan(
      payload.target,
      payload.scanType || 'Standard Web Posture'
    );
    res.statusCode = 200;
    res.end(JSON.stringify(result));
  } catch (err) {
    res.statusCode = 400;
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Invalid scan request.',
      })
    );
  }
}
