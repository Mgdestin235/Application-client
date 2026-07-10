import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

// Charge .env sans dépendance externe
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

import { migrate } from './src/db/index.js';
import { createApp } from './src/lib/http.js';
import { loadSession, requireAuth } from './src/middleware/auth.js';
import { registerAuthRoutes } from './src/routes/auth.js';
import { registerDashboardRoutes } from './src/routes/dashboard.js';
import { registerClientRoutes } from './src/routes/clients.js';
import { registerDossierRoutes } from './src/routes/dossiers.js';
import { registerAudienceRoutes } from './src/routes/audiences.js';
import { registerActeRoutes } from './src/routes/actes.js';
import { registerAssistantRoutes } from './src/routes/assistant.js';
import { registerFinanceRoutes } from './src/routes/finances.js';
import { registerArchiveRoutes } from './src/routes/archives.js';
import { registerSearchRoutes } from './src/routes/search.js';
import { registerReportRoutes } from './src/routes/reports.js';
import { registerUserRoutes } from './src/routes/users.js';
import { registerNotificationRoutes } from './src/routes/notifications.js';
import { registerFileRoutes } from './src/routes/files.js';

migrate();

const app = createApp();
const publicDir = path.join(__dirname, 'public');

app.static('/css', path.join(publicDir, 'css'));
app.static('/js', path.join(publicDir, 'js'));
app.static('/icons', path.join(publicDir, 'icons'));
app.get('/manifest.webmanifest', (req, res) => res.sendFile(path.join(publicDir, 'manifest.webmanifest')));
app.get('/sw.js', (req, res) => res.sendFile(path.join(publicDir, 'sw.js')));

app.use404((req, res) => res.status(404).sendHtml('<h1>404</h1><p>Page introuvable.</p>'));

// Petits adaptateurs pour appliquer un middleware devant chaque route enregistrée
// par les modules de routes, sans dépendance à un framework externe.
function withMiddleware(...middlewares) {
  return {
    get: (p, ...handlers) => app.get(p, ...middlewares, ...handlers),
    post: (p, ...handlers) => app.post(p, ...middlewares, ...handlers),
    put: (p, ...handlers) => app.put(p, ...middlewares, ...handlers),
    delete: (p, ...handlers) => app.delete(p, ...middlewares, ...handlers),
    patch: (p, ...handlers) => app.patch(p, ...middlewares, ...handlers),
  };
}

// Routes publiques : session chargée (pour connaître/révoquer sid) mais pas d'authentification requise
registerAuthRoutes(withMiddleware(loadSession));

// Toutes les autres routes exigent une session valide
const authed = withMiddleware(loadSession, requireAuth);
registerDashboardRoutes(authed);
registerClientRoutes(authed);
registerDossierRoutes(authed);
registerAudienceRoutes(authed);
registerActeRoutes(authed);
registerAssistantRoutes(authed);
registerFinanceRoutes(authed);
registerArchiveRoutes(authed);
registerSearchRoutes(authed);
registerReportRoutes(authed);
registerUserRoutes(authed);
registerNotificationRoutes(authed);
registerFileRoutes(authed);

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`Thémis Tchad — serveur démarré sur http://0.0.0.0:${PORT}`);
});
