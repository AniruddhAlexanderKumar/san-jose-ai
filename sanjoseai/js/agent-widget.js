(function () {
  'use strict';

  const STORAGE_KEY = 'sjai-agent-history';
  const MAX_HISTORY = 10;

  function loadHistory() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistory(history) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-MAX_HISTORY)));
    } catch (e) {
      /* storage unavailable, ignore */
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function build() {
    const root = document.createElement('div');
    root.className = 'agent-root';
    root.innerHTML = `
      <button class="agent-launcher" type="button" aria-label="Open AI assistant" aria-expanded="false">
        <svg class="agent-launcher-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
        <svg class="agent-launcher-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
      <div class="agent-panel" role="dialog" aria-label="San Jose AI assistant" aria-hidden="true">
        <div class="agent-header">
          <span class="agent-header-dot" aria-hidden="true"></span>
          <div class="agent-header-text">
            <div class="agent-header-title">San Jose AI Assistant</div>
            <div class="agent-header-sub">Ask about programs, research, apps &amp; more</div>
          </div>
        </div>
        <div class="agent-messages" id="agent-messages" role="log" aria-live="polite"></div>
        <form class="agent-form" id="agent-form">
          <label for="agent-input" class="visually-hidden">Ask a question</label>
          <input class="agent-input" id="agent-input" type="text" autocomplete="off" placeholder="Ask a question…" maxlength="2000">
          <button class="agent-send" type="submit" aria-label="Send message">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(root);
    return root;
  }

  function init() {
    const root = build();
    const launcher = root.querySelector('.agent-launcher');
    const panel = root.querySelector('.agent-panel');
    const messagesEl = root.querySelector('#agent-messages');
    const form = root.querySelector('#agent-form');
    const input = root.querySelector('#agent-input');

    let history = loadHistory();
    let opened = false;
    let sending = false;

    function renderMessage(role, text) {
      const el = document.createElement('div');
      el.className = 'agent-msg ' + (role === 'user' ? 'agent-msg-user' : role === 'error' ? 'agent-msg-error' : 'agent-msg-assistant');
      el.innerHTML = escapeHtml(text);
      messagesEl.appendChild(el);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return el;
    }

    function renderTyping() {
      const el = document.createElement('div');
      el.className = 'agent-msg-typing';
      el.id = 'agent-typing';
      el.innerHTML = '<span></span><span></span><span></span>';
      messagesEl.appendChild(el);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function removeTyping() {
      const el = document.getElementById('agent-typing');
      if (el) el.remove();
    }

    if (history.length) {
      history.forEach(m => renderMessage(m.role, m.content));
    } else {
      renderMessage('assistant', "Hi! I'm the San Jose AI assistant. Ask me about our programs, research, books, apps, or how to get involved.");
    }

    function toggle(open) {
      opened = open !== undefined ? open : !opened;
      document.body.classList.toggle('agent-widget-open', opened);
      launcher.setAttribute('aria-expanded', String(opened));
      panel.setAttribute('aria-hidden', String(!opened));
      if (opened) setTimeout(() => input.focus(), 150);
    }

    launcher.addEventListener('click', () => toggle());
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && opened) toggle(false);
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const message = input.value.trim();
      if (!message || sending) return;

      renderMessage('user', message);
      history.push({ role: 'user', content: message });
      saveHistory(history);
      input.value = '';
      sending = true;
      input.disabled = true;
      renderTyping();

      try {
        const res = await fetch('/api/agent/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            message,
            history: history.slice(0, -1),
            page: { path: window.location.pathname, title: document.title },
          }),
        });
        const data = await res.json().catch(() => ({}));
        removeTyping();

        if (!res.ok) {
          renderMessage('error', data.error || 'Something went wrong. Please try again.');
        } else {
          renderMessage('assistant', data.reply);
          history.push({ role: 'assistant', content: data.reply });
          saveHistory(history);
        }
      } catch (err) {
        removeTyping();
        renderMessage('error', "Couldn't reach the assistant. Please check your connection and try again.");
      } finally {
        sending = false;
        input.disabled = false;
        input.focus();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
