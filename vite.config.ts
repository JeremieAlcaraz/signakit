import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const EXT_DIR = resolve(__dirname, 'chrome-extension');

/**
 * Aide à l'installation de l'extension (serveur de dev uniquement, macOS) :
 * ouvre chrome://extensions dans Chrome et montre le dossier dans le Finder.
 * Commandes fixes, aucune entrée utilisateur ; requêtes acceptées depuis le studio seulement.
 */
function extensionHelper(): Plugin {
  const run = (cmd: string, args: string[]) =>
    new Promise<boolean>((ok) => execFile(cmd, args, (err) => ok(!err)));

  const actions: Record<string, () => Promise<boolean>> = {
    'open-chrome': () => run('open', ['-a', 'Google Chrome', 'chrome://extensions']),
    reveal: () => run('open', ['-R', EXT_DIR]),
  };

  return {
    name: 'signakit-extension-helper',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__signakit/', async (req, res) => {
        const send = (code: number, body: object) => {
          res.statusCode = code;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        const action = (req.url ?? '').replace(/^\//, '').split('?')[0];
        if (action === 'info') return send(200, { path: EXT_DIR, mac: process.platform === 'darwin' });
        if (req.method !== 'POST' || req.headers['sec-fetch-site'] !== 'same-origin') return send(403, { ok: false });
        if (!actions[action] || process.platform !== 'darwin') return send(404, { ok: false });
        send(200, { ok: await actions[action]() });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), extensionHelper()],
});
