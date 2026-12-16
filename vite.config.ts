import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function vexoraScannerPlugin(): Plugin {
  return {
    name: 'vexora-safe-scanner-api',
    async configureServer(server) {
      const { runSafeLocalScan, isAuthorizedLabHost } = await import('./server/scannerEngine');

      server.middlewares.use('/api/health', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            status: 'online',
            engine: 'VEXORA Safe Local Posture Engine v2.4',
            mode: 'non-invasive',
          })
        );
      });

      server.middlewares.use('/api/scan', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
          if (body.length > 32_768) {
            req.destroy();
          }
        });

        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json');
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
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), vexoraScannerPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-charts': ['recharts'],
          'vendor-pdf': ['jspdf', 'jspdf-autotable'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
  server: {
    headers: {
      'X-Content-Type-Options': 'nosniff',
    },
  },
});
