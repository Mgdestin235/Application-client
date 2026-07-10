import { all, run } from '../db/index.js';

export function registerNotificationRoutes(app) {
  app.get('/api/notifications', (req, res) => {
    const items = all(
      `SELECT * FROM notifications
       WHERE user_id = ? OR (user_id IS NULL AND (role_cible IS NULL OR role_cible = ?))
       ORDER BY created_at DESC LIMIT 30`,
      [req.user.id, req.user.role_code]
    );
    res.json({ items });
  });

  app.post('/api/notifications/marquer-lues', (req, res) => {
    run(
      `UPDATE notifications SET lu = 1 WHERE (user_id = ? OR (user_id IS NULL AND (role_cible IS NULL OR role_cible = ?)))`,
      [req.user.id, req.user.role_code]
    );
    res.json({ ok: true });
  });
}
