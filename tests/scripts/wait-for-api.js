// Aguarda o endpoint /actuator/health da Midas API responder UP.
// Uso: node ./scripts/wait-for-api.js
// Util em CI antes de disparar `npm test`.

const http = require('node:http');

const url = process.env.MIDAS_API_BASE_URL || 'http://localhost:8080';
const healthUrl = `${url}/actuator/health`;
const timeoutMs = parseInt(process.env.MIDAS_WAIT_TIMEOUT_MS || '90000', 10);
const intervalMs = 2000;

function check() {
  return new Promise((resolve) => {
    const req = http.get(healthUrl, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve(res.statusCode === 200 && json.status === 'UP');
        } catch {
          resolve(false);
        }
      });
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

(async () => {
  const start = Date.now();
  process.stdout.write(`Aguardando Midas API em ${healthUrl} `);
  while (Date.now() - start < timeoutMs) {
    if (await check()) {
      process.stdout.write(` OK (${((Date.now() - start) / 1000).toFixed(1)}s)\n`);
      process.exit(0);
    }
    process.stdout.write('.');
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  process.stdout.write(` TIMEOUT apos ${timeoutMs}ms\n`);
  process.exit(1);
})();
