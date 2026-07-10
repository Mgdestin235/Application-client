// Interactions côté client — vanilla JS, sans dépendance.
(function () {
  'use strict';

  function setCookie(name, value, days) {
    const d = new Date();
    d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${value}; expires=${d.toUTCString()}; path=/; SameSite=Lax`;
  }

  // ---------- Thème clair / sombre ----------
  const themeBtn = document.getElementById('btn-theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const root = document.documentElement;
      const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      setCookie('theme', next, 365);
    });
  }

  // ---------- Menu latéral mobile ----------
  const sidebar = document.getElementById('sidebar');
  const toggleSidebarBtn = document.getElementById('btn-toggle-sidebar');
  if (toggleSidebarBtn && sidebar) {
    toggleSidebarBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
    document.addEventListener('click', (e) => {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== toggleSidebarBtn) {
        sidebar.classList.remove('open');
      }
    });
  }

  // ---------- Notifications ----------
  const notifBtn = document.getElementById('btn-notif');
  const notifPanel = document.getElementById('notif-panel');
  const notifList = document.getElementById('notif-list');

  function timeAgo(iso) {
    const diffMs = Date.now() - new Date(iso.replace(' ', 'T') + 'Z').getTime();
    const min = Math.floor(diffMs / 60000);
    if (min < 1) return "à l'instant";
    if (min < 60) return `il y a ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `il y a ${h} h`;
    const d = Math.floor(h / 24);
    return `il y a ${d} j`;
  }

  async function loadNotifications() {
    if (!notifList) return;
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      if (!data.items || data.items.length === 0) {
        notifList.innerHTML = '<div class="notif-empty">Aucune notification.</div>';
        return;
      }
      notifList.innerHTML = data.items
        .map(
          (n) => `
        <a href="${n.lien || '#'}" class="notif-item ${n.lu ? '' : 'notif-item--unread'}" data-id="${n.id}">
          <strong>${n.titre}</strong>
          <div>${n.message || ''}</div>
          <time>${timeAgo(n.created_at)}</time>
        </a>`
        )
        .join('');
    } catch (e) {
      notifList.innerHTML = '<div class="notif-empty">Impossible de charger les notifications.</div>';
    }
  }

  if (notifBtn && notifPanel) {
    notifBtn.addEventListener('click', () => {
      const willOpen = notifPanel.hidden;
      notifPanel.hidden = !willOpen;
      if (willOpen) {
        loadNotifications();
        fetch('/api/notifications/marquer-lues', { method: 'POST' }).then(() => {
          const dot = notifBtn.querySelector('.notif-dot');
          if (dot) dot.remove();
        });
      }
    });
    document.addEventListener('click', (e) => {
      if (!notifPanel.hidden && !notifPanel.contains(e.target) && e.target !== notifBtn && !notifBtn.contains(e.target)) {
        notifPanel.hidden = true;
      }
    });
  }

  // ---------- Toasts ----------
  window.showToast = function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast toast--${type || 'success'}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  };

  // ---------- Confirmation de suppression ----------
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      if (!confirm(form.getAttribute('data-confirm'))) e.preventDefault();
    });
  });

  // ---------- Assistant IA : chat ----------
  const chatForm = document.getElementById('chat-form');
  if (chatForm) {
    const messagesEl = document.getElementById('chat-messages');
    const input = document.getElementById('chat-input');
    const convId = chatForm.dataset.conversation;

    function appendMessage(role, text) {
      const div = document.createElement('div');
      div.className = `chat-msg chat-msg--${role}`;
      div.textContent = text;
      messagesEl.appendChild(div);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return div;
    }

    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      appendMessage('user', text);
      const assistantEl = appendMessage('assistant', 'Rédaction en cours…');
      const submitBtn = chatForm.querySelector('button[type=submit]');
      submitBtn.disabled = true;
      try {
        const res = await fetch(`/assistant-ia/${convId}/message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text }),
        });
        const data = await res.json();
        if (data.error) {
          assistantEl.textContent = data.error;
        } else {
          assistantEl.textContent = data.reponse;
        }
      } catch (err) {
        assistantEl.textContent = "Erreur de connexion à l'assistant IA.";
      } finally {
        submitBtn.disabled = false;
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
    });
  }

  // ---------- Enregistrement du Service Worker (PWA) ----------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
})();
