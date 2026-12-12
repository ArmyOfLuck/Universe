/**
 * Shared sidebar navigation — injected into every page.
 * Dark mode is handled entirely by CSS (html.dark selectors in main.css).
 * This script only: injects the sidebar, wraps content, toggles the class + icon.
 */
(function () {
  const DARK_KEY = 'site-dark-mode';

  const isInSrcPagesFolder = /[\\/]src[\\/]pages[\\/]/.test(location.pathname);
  const rootBase = isInSrcPagesFolder ? '../../' : './';
  const pageBase = isInSrcPagesFolder ? './' : 'src/pages/';
  const page = location.pathname.split('/').pop() || 'index.html';

  const links = [
    { href: `${rootBase}index.html`,       label: '[HOME]',        human: 'Dashboard',      icon: 'home'      },
    { href: `${pageBase}pdf.html`,          label: '[DOCS]',        human: 'Documents',      icon: 'library'   },
    { href: `${pageBase}math-summary.html`, label: '[MATH]',        human: 'Math Summary',   icon: 'sigma'     },
    { href: `${pageBase}math-viz.html`,     label: '[VIZ]',         human: '3D Math Visualization', icon: 'box' },
    { href: `${pageBase}vocabulary.html`,   label: '[VOCAB]',       human: 'Vocabulary',     icon: 'book-open' },
    { href: `${pageBase}pomodoro.html`,     label: '[FOCUS]',       human: 'Pomodoro',          icon: 'timer'     },
    { href: `${pageBase}personal.html`,     label: '[VAULT]',       human: 'Personal Files', icon: 'lock'      },
  ];

  const navItems = links.map(l => {
    const active = page === l.href.split('/').pop();
    return `<a href="${l.href}" class="sidebar-item${active ? ' active' : ''}" aria-label="${l.human}" title="${l.human}">
      <div class="sidebar-indicator"></div>
      <div class="sidebar-icon"><i data-lucide="${l.icon}"></i></div>
      <div class="sidebar-tooltip"><span class="tooltip-label">${l.label}</span><span class="tooltip-human">${l.human}</span></div>
    </a>`;
  }).join('');

  const sidebarHTML = `
<nav id="site-sidebar" aria-label="Main navigation">
  <a href="${rootBase}index.html" class="sidebar-logo" aria-label="Home">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
    </svg>
  </a>
  <div class="sidebar-links" id="sidebar-links">${navItems}</div>
  <div class="sidebar-bottom">
    <button id="sidebar-auth" class="sidebar-item" aria-label="Sign In" title="Sign In">
      <div class="sidebar-icon">
        <i data-lucide="user" id="sidebar-icon-user"></i>
      </div>
    </button>
    <button id="sidebar-dark-toggle" class="sidebar-item" aria-label="Toggle dark mode" title="Toggle dark mode">
      <div class="sidebar-icon">
        <i data-lucide="moon" id="sidebar-icon-moon"></i>
        <i data-lucide="sun"  id="sidebar-icon-sun" style="display:none;"></i>
      </div>
    </button>
  </div>
</nav>`;

  // ── Styles ────────────────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    html, body { height: 100%; margin: 0; }
    body { display: flex !important; overflow: hidden; }

    #site-sidebar {
      width: 68px; min-width: 68px; height: 100vh;
      display: flex; flex-direction: column; align-items: center;
      padding: 16px 0; position: sticky; top: 0; z-index: 50;
      background: linear-gradient(180deg,#0B0C12 0%,#07080D 50%,#05050A 100%);
      border-right: 1px solid #1F2030;
      flex-shrink: 0;
    }
    #site-page-content {
      flex: 1; overflow-y: auto; overflow-x: hidden;
      height: 100vh; display: flex; flex-direction: column;
    }
    .sidebar-logo {
      width:40px; height:40px; border-radius:12px;
      background:linear-gradient(135deg,#B200FF,#8A00CC);
      display:flex; align-items:center; justify-content:center;
      margin-bottom:20px; text-decoration:none; flex-shrink:0;
      transition:transform .2s, box-shadow .2s;
      box-shadow:0 0 8px rgba(178,0,255,0.25);
    }
    .sidebar-logo:hover { transform:scale(1.08); box-shadow:0 0 16px rgba(178,0,255,0.4); }
    .sidebar-links { display:flex; flex-direction:column; gap:4px; flex:1; align-items:center; }
    .sidebar-item {
      position:relative; display:flex; align-items:center; justify-content:center;
      width:44px; height:44px; border-radius:12px; text-decoration:none;
      border:none; background:transparent; cursor:pointer; padding:0;
      transition:transform .25s cubic-bezier(.34,1.56,.64,1);
    }
    .sidebar-item:hover { transform:scale(1.12); }
    .sidebar-item.active { transform:scale(1.08); }
    .sidebar-icon {
      width:40px; height:40px; border-radius:11px;
      display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);
      transition:background .25s,border-color .25s,box-shadow .25s,color .25s;
      color:rgba(255,255,255,0.4);
    }
    .sidebar-icon i, .sidebar-icon svg { width:18px; height:18px; }
    .sidebar-item:hover .sidebar-icon {
      background:rgba(0,229,255,0.08); border-color:rgba(0,229,255,0.2);
      box-shadow:0 0 14px rgba(0,229,255,0.12); color:#66F0FF;
    }
    .sidebar-item.active .sidebar-icon {
      background:rgba(178,0,255,0.15); border-color:rgba(178,0,255,0.4);
      box-shadow:0 0 18px rgba(178,0,255,0.25); color:#C55AFF;
    }
    .sidebar-indicator {
      position:absolute; left:-2px; top:50%;
      transform:translateY(-50%) scaleY(0);
      width:4px; height:22px; border-radius:0 4px 4px 0;
      background:#B200FF; box-shadow:0 0 6px rgba(178,0,255,0.5);
      transition:transform .3s cubic-bezier(.34,1.56,.64,1);
    }
    .sidebar-item.active .sidebar-indicator { transform:translateY(-50%) scaleY(1); }
    .sidebar-tooltip {
      position:absolute; left:calc(100% + 14px); top:50%;
      transform:translateY(-50%) translateX(-6px);
      opacity:0; pointer-events:none; transition:opacity .18s,transform .18s;
      background:#12131C; color:#EDEDF0;
      border:1px solid #1F2030;
      padding:5px 12px; border-radius:8px; font-size:12px; font-weight:500; z-index:200;
    }
    .sidebar-tooltip .tooltip-label {
      color:#C55AFF; font-family:'JetBrains Mono',monospace; font-size:10px; letter-spacing:0.05em;
      display:block; margin-bottom:1px;
    }
    .sidebar-tooltip .tooltip-human {
      color:#A0A3B0; font-size:11px;
    }
    .sidebar-item:hover .sidebar-tooltip { opacity:1; transform:translateY(-50%) translateX(0); }
    .sidebar-bottom { display:flex; flex-direction:column; align-items:center; gap:4px; padding-top:8px; border-top:1px solid #1F2030; margin-top:8px; padding-top:12px; }

    #sidebar-dark-toggle .sidebar-icon {
      color:rgba(255,255,255,0.3);
    }
    #sidebar-dark-toggle:hover .sidebar-icon {
      color:#66F0FF;
      background:rgba(0,229,255,0.06);
      border-color:rgba(0,229,255,0.15);
      box-shadow:0 0 10px rgba(0,229,255,0.08);
    }

    @media (max-width:640px) {
      body { flex-direction:column !important; }
      #site-sidebar {
        width:100% !important; min-width:unset; height:auto;
        flex-direction:row; padding:8px 12px;
        position:fixed; bottom:0; top:auto; z-index:100; order:2;
        border-right:none; border-top:1px solid #1F2030;
      }
      #site-page-content { height:calc(100vh - 64px); order:1; padding-bottom:64px; }
      .sidebar-logo { margin-bottom:0; margin-right:8px; width:34px; height:34px; }
      .sidebar-links { flex-direction:row; flex:1; justify-content:space-around; gap:0; }
      .sidebar-bottom { flex-direction:row; padding-top:0; margin-left:4px; border-top:none; margin-top:0; }
      .sidebar-tooltip, .sidebar-indicator { display:none; }
      .sidebar-item { width:40px; height:40px; }
      .sidebar-icon { width:36px; height:36px; }
    }
  `;
  document.head.appendChild(style);

  // ── Apply dark class immediately to prevent flash ─────────────────────────
  const savedDark = localStorage.getItem(DARK_KEY) === 'true';
  if (savedDark) document.documentElement.classList.add('dark');

  // ── Wrap existing body content + inject sidebar ───────────────────────────
  const wrapper = document.createElement('div');
  wrapper.id = 'site-page-content';
  while (document.body.firstChild) wrapper.appendChild(document.body.firstChild);
  document.body.insertAdjacentHTML('afterbegin', sidebarHTML);
  document.body.appendChild(wrapper);

  // Init lucide icons for sidebar
  if (window.lucide) lucide.createIcons();
  else document.addEventListener('DOMContentLoaded', () => lucide && lucide.createIcons());

  // ── Dark mode — CSS does all the visual work, JS just toggles class + icon ─
  function applyDark(dark) {
    document.documentElement.classList.toggle('dark', dark);
    const moon = document.getElementById('sidebar-icon-moon');
    const sun  = document.getElementById('sidebar-icon-sun');
    if (moon) moon.style.display = dark ? 'none'  : 'block';
    if (sun)  sun.style.display  = dark ? 'block' : 'none';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => applyDark(savedDark));
  } else {
    applyDark(savedDark);
  }

  document.getElementById('sidebar-dark-toggle').addEventListener('click', () => {
    const isDark = document.documentElement.classList.contains('dark');
    localStorage.setItem(DARK_KEY, String(!isDark));
    applyDark(!isDark);
  });

  // ── Auth button ──────────────────────────────────────────────────────────
  function updateAuthIcon() {
    var userEl = document.getElementById('sidebar-icon-user');
    if (!userEl) return;
    var user = window.AUTH && window.AUTH.getUser();
    if (user) {
      userEl.setAttribute('data-lucide', 'user-check');
      if (window.lucide) lucide.createIcons();
    }
  }

  var authBtn = document.getElementById('sidebar-auth');
  if (authBtn) {
    authBtn.addEventListener('click', function () {
      var user = window.AUTH && window.AUTH.getUser();
      if (user) {
        if (confirm('Logout ' + (user.display_name || user.username) + '?')) {
          window.AUTH.logout();
          window.location.reload();
        }
      } else if (window.AuthUI) {
        window.AuthUI.show();
      }
    });
  }

  document.addEventListener('auth-change', updateAuthIcon);
  if (document.readyState !== 'loading') updateAuthIcon();
  else document.addEventListener('DOMContentLoaded', updateAuthIcon);
})();
