import { get } from '../db/index.js';
import { layout } from './render.js';

export function renderPage(req, res, { title, active, content }) {
  const notifRow = get(
    `SELECT COUNT(*) AS n FROM notifications
     WHERE lu = 0 AND (user_id = ? OR (user_id IS NULL AND (role_cible IS NULL OR role_cible = ?)))`,
    [req.user.id, req.user.role_code]
  );
  const theme = req.cookies.theme === 'dark' ? 'dark' : 'light';
  res.sendHtml(layout({ title, user: req.user, active, content, notifCount: notifRow ? notifRow.n : 0, theme }));
}

export function flash(res, msg) {
  // Utilitaire simple: on encode le message dans un paramètre de redirection.
  return encodeURIComponent(msg);
}
