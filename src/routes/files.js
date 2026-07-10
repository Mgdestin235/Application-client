import fs from 'node:fs';
import path from 'node:path';
import { get } from '../db/index.js';

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');

const EXT_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
};

// Les fichiers téléversés sont servis derrière l'authentification (jamais en /public)
// afin que seuls les utilisateurs connectés du cabinet puissent y accéder.
export function registerFileRoutes(app) {
  app.get('/fichiers/:filename', (req, res) => {
    const filename = path.basename(req.params.filename);
    const doc = get(`SELECT * FROM documents WHERE chemin = ?`, [filename]);
    const filePath = path.join(UPLOAD_DIR, filename);
    if (!filePath.startsWith(UPLOAD_DIR) || !fs.existsSync(filePath)) {
      return res.status(404).sendHtml('<h1>404</h1><p>Fichier introuvable.</p>');
    }
    const mime = (doc && doc.type_mime) || EXT_MIME[path.extname(filename).toLowerCase()] || 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    fs.createReadStream(filePath).pipe(res);
  });
}
