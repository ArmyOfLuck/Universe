/**
 * NEON CORTEX — Ambient Interface Effects
 * Lightweight enhancements for the cyber-AI theme.
 * Does NOT interfere with existing scripts or functionality.
 */
(function () {
  'use strict';

  // ── System Clock (monospace timestamp in document terminal headers) ──────
  function updateSystemClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    document.querySelectorAll('[data-neon-clock]').forEach(el => {
      el.textContent = `${dateStr} ${timeStr}`;
    });
  }

  // Run clock update every second
  if (document.querySelectorAll('[data-neon-clock]').length > 0) {
    updateSystemClock();
    setInterval(updateSystemClock, 1000);
  }

  // ── Toast Notification System ─────────────────────────────────────────────
  const NEON_TOAST_CONTAINER_ID = 'neon-toast-container';

  function getToastContainer() {
    let container = document.getElementById(NEON_TOAST_CONTAINER_ID);
    if (!container) {
      container = document.createElement('div');
      container.id = NEON_TOAST_CONTAINER_ID;
      container.className = 'neon-toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  /**
   * Show a neon toast notification.
   * @param {string} title - Short bold title (e.g., "SYSTEM", "UPDATE", "ERROR")
   * @param {string} body - Message content
   * @param {number} duration - Auto-dismiss in ms (0 = sticky)
   * @param {string} type - 'info' | 'success' | 'error' | 'warning'
   */
  window.neonToast = function (title, body, duration, type) {
    duration = duration || 5000;
    type = type || 'info';

    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = 'neon-toast';

    const borderColor = type === 'error' ? '#FF3A3A'
      : type === 'success' ? '#00E5FF'
      : type === 'warning' ? '#D5008F'
      : '#B200FF';

    toast.style.borderColor = borderColor;

    const icon = type === 'error' ? '⚡'
      : type === 'success' ? '✓'
      : type === 'warning' ? '◆'
      : '◈';

    toast.innerHTML = `
      <div class="toast-header">
        <span>${icon}</span>
        <span class="toast-title">[${title.toUpperCase()}]</span>
        <span style="margin-left:auto;opacity:0.5;font-size:9px;">PID:${String(Math.floor(Math.random() * 9000) + 1000)}</span>
      </div>
      <div class="toast-body">${body}</div>
    `;

    container.appendChild(toast);

    if (duration > 0) {
      setTimeout(() => {
        toast.classList.add('toast-exit');
        setTimeout(() => {
          if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 300);
      }, duration);
    }

    return toast;
  };

  // ── Document update detection (works with polling systems) ───────────────
  const origDocCount = document.getElementById('doc-count');
  if (origDocCount) {
    const observer = new MutationObserver(() => {
      const count = parseInt(origDocCount.textContent, 10);
      if (!isNaN(count) && count > 0) {
        // no-op: just a hook for future use
      }
    });
    observer.observe(origDocCount, { childList: true, characterData: true, subtree: true });
  }

  // ── Auto-detect manifest updates via document polling ────────────────────
  // Patches the global DOCUMENTS array change detection to show toasts
  const origRenderDocs = window.renderDocs;
  if (typeof origRenderDocs === 'function') {
    const patchedRender = function () {
      origRenderDocs.apply(this, arguments);
    };
    window.renderDocs = patchedRender;
  }

  // ── Ambient ping: Faint connection indicator in sidebar ──────────────────
  function addSystemPing() {
    const sidebar = document.getElementById('site-sidebar');
    if (!sidebar || document.getElementById('neon-ping')) return;

    const ping = document.createElement('div');
    ping.id = 'neon-ping';
    ping.style.cssText = `
      width: 6px; height: 6px; border-radius: 50%;
      background: #00E5FF; margin-top: 6px;
      box-shadow: 0 0 6px rgba(0,229,255,0.4);
      animation: neonPing 2s ease-in-out infinite;
      flex-shrink: 0;
    `;
    sidebar.appendChild(ping);
  }

  // Inject ping animation keyframes
  const pingStyle = document.createElement('style');
  pingStyle.textContent = `
    @keyframes neonPing {
      0%, 100% { opacity: 0.5; box-shadow: 0 0 4px rgba(0,229,255,0.2); }
      50%      { opacity: 1;   box-shadow: 0 0 10px rgba(0,229,255,0.6); }
    }
  `;
  document.head.appendChild(pingStyle);

  // ── Init on DOM ready ────────────────────────────────────────────────────
  function init() {
    addSystemPing();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
