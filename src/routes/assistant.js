import { all, get, run } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDateTime, icon } from '../lib/render.js';
import { can } from '../lib/permissions.js';
import { requireCsrf } from '../middleware/auth.js';
import { askClaude, isAiConfigured } from '../lib/ai.js';

export function registerAssistantRoutes(app) {
  app.get('/assistant-ia', (req, res) => {
    if (!can(req.user.role_code, 'utiliserIA')) return res.status(403).sendHtml('403');
    const conversations = all(`SELECT * FROM ia_conversations WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`, [req.user.id]);

    const content = `
      <div class="page-header">
        <div><h1>${icon('sparkles')} Assistant IA juridique</h1><p>Aide à la rédaction, à l'analyse et à la recherche — Tchad &amp; espace OHADA</p></div>
        <form method="post" action="/assistant-ia">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          <button class="btn btn--primary" type="submit">${icon('plus')} Nouvelle conversation</button>
        </form>
      </div>
      ${
        !isAiConfigured()
          ? `<div class="error-box">L'assistant IA n'est pas encore configuré sur ce serveur (variable <code>ANTHROPIC_API_KEY</code> absente). Contactez votre administrateur système.</div>`
          : ''
      }
      <div class="grid grid--2">
        ${conversations
          .map(
            (c) => `<a class="card" href="/assistant-ia/${c.id}">
          <strong>${h(c.titre || 'Conversation sans titre')}</strong>
          <p class="muted" style="margin:6px 0 0;font-size:12.5px">${fmtDateTime(c.created_at)}</p>
        </a>`
          )
          .join('')}
        ${conversations.length === 0 ? `<div class="empty-state">${icon('sparkles')}<p>Aucune conversation pour le moment. Créez-en une pour commencer.</p></div>` : ''}
      </div>
    `;
    renderPage(req, res, { title: 'Assistant IA', active: '/assistant-ia', content });
  });

  app.post('/assistant-ia', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'utiliserIA')) return res.status(403).sendHtml('403');
    const result = run(`INSERT INTO ia_conversations (user_id, titre) VALUES (?, ?)`, [req.user.id, 'Nouvelle conversation']);
    res.redirect(`/assistant-ia/${result.lastInsertRowid}`);
  });

  app.get('/assistant-ia/:id', (req, res) => {
    if (!can(req.user.role_code, 'utiliserIA')) return res.status(403).sendHtml('403');
    const conv = get(`SELECT * FROM ia_conversations WHERE id = ? AND user_id = ?`, [req.params.id, req.user.id]);
    if (!conv) return res.status(404).sendHtml('404');
    const messages = all(`SELECT * FROM ia_messages WHERE conversation_id = ? ORDER BY created_at ASC`, [conv.id]);

    const content = `
      <div class="page-header"><div><h1>${h(conv.titre || 'Conversation')}</h1></div>
        <a class="btn btn--sm" href="/assistant-ia">Retour aux conversations</a>
      </div>
      <div class="chat-wrap">
        <div class="chat-messages" id="chat-messages">
          ${
            messages.length
              ? messages.map((m) => `<div class="chat-msg chat-msg--${m.role}">${h(m.contenu)}</div>`).join('')
              : `<div class="chat-msg chat-msg--assistant">Bonjour ${h(req.user.prenom)}, je suis l'assistant juridique de Thémis Tchad. Comment puis-je vous aider aujourd'hui ? (rédaction d'actes, résumé de dossier, recherche juridique préliminaire…)</div>`
          }
        </div>
        <form id="chat-form" data-conversation="${conv.id}" class="chat-form">
          <textarea id="chat-input" placeholder="Écrivez votre question ou votre demande…" ${isAiConfigured() ? '' : 'disabled'}></textarea>
          <button class="btn btn--primary" type="submit" ${isAiConfigured() ? '' : 'disabled'}>Envoyer</button>
        </form>
        <p class="chat-disclaimer">Les réponses de l'assistant sont des projets de travail à vérifier et valider par un avocat avant tout usage juridique.</p>
      </div>
    `;
    renderPage(req, res, { title: conv.titre || 'Conversation', active: '/assistant-ia', content });
  });

  app.post('/assistant-ia/:id/message', async (req, res) => {
    if (!can(req.user.role_code, 'utiliserIA')) return res.status(403).json({ error: 'Accès refusé' });
    const conv = get(`SELECT * FROM ia_conversations WHERE id = ? AND user_id = ?`, [req.params.id, req.user.id]);
    if (!conv) return res.status(404).json({ error: 'Conversation introuvable' });
    const userMessage = (req.body.message || '').trim();
    if (!userMessage) return res.status(400).json({ error: 'Message vide' });

    run(`INSERT INTO ia_messages (conversation_id, role, contenu) VALUES (?, 'user', ?)`, [conv.id, userMessage]);

    const history = all(`SELECT role, contenu FROM ia_messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 30`, [conv.id]);
    const messages = history.map((m) => ({ role: m.role, content: m.contenu }));

    const result = await askClaude(messages);
    if (result.error) {
      return res.json({ error: result.error });
    }
    run(`INSERT INTO ia_messages (conversation_id, role, contenu) VALUES (?, 'assistant', ?)`, [conv.id, result.text]);

    if (conv.titre === 'Nouvelle conversation') {
      const titre = userMessage.slice(0, 60);
      run(`UPDATE ia_conversations SET titre = ? WHERE id = ?`, [titre, conv.id]);
    }

    res.json({ reponse: result.text });
  });
}
