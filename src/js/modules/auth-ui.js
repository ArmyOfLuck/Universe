(function () {
  'use strict';

  var UI = {};

  UI.injectModal = function () {
    if (document.getElementById('auth-modal')) return;
    var div = document.createElement('div');
    div.id = 'auth-modal';
    div.className = 'fixed inset-0 z-50 flex items-center justify-center hidden';
    div.style.background = 'rgba(0,0,0,0.6)';
    div.style.backdropFilter = 'blur(4px)';
    div.innerHTML =
      '<div class="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-8 relative" style="max-height:90vh;overflow-y:auto;">'
      + '<button id="auth-close" class="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100" style="color:#666;">'
      + '<i data-lucide="x" class="w-5 h-5"></i></button>'
      + '<div id="auth-title" class="font-display text-2xl font-bold mb-1" style="color:#A51C30;">Welcome</div>'
      + '<p id="auth-subtitle" class="text-sm mb-6" style="color:#888;">Sign in to save your progress</p>'
      + '<form id="auth-form" onsubmit="return false;">'
      + '<div id="auth-fields">'
      + '<div class="mb-4" id="auth-name-field" style="display:none;">'
      + '<label class="block text-xs font-medium mb-1.5" style="color:#555;">Display Name</label>'
      + '<input type="text" id="auth-name" class="w-full px-4 py-3 rounded-xl border text-sm" style="border-color:#E5E7EB;background:#F9FAFB;" placeholder="Your name">'
      + '</div>'
      + '<div class="mb-4">'
      + '<label class="block text-xs font-medium mb-1.5" style="color:#555;">Email</label>'
      + '<input type="email" id="auth-email" class="w-full px-4 py-3 rounded-xl border text-sm" style="border-color:#E5E7EB;background:#F9FAFB;" placeholder="you@example.com">'
      + '</div>'
      + '<div class="mb-4">'
      + '<label class="block text-xs font-medium mb-1.5" style="color:#555;">Password</label>'
      + '<input type="password" id="auth-password" class="w-full px-4 py-3 rounded-xl border text-sm" style="border-color:#E5E7EB;background:#F9FAFB;" placeholder="Min 6 characters">'
      + '</div>'
      + '</div>'
      + '<div id="auth-error" class="text-xs mb-3 hidden" style="color:#FF3A3A;"></div>'
      + '<button type="submit" id="auth-submit" class="w-full py-3 rounded-xl text-white font-semibold text-sm transition-all hover:shadow-lg flex items-center justify-center gap-2" style="background:#A51C30;">'
      + '<i data-lucide="log-in" class="w-4 h-4"></i> <span id="auth-submit-text">Sign In</span></button>'
      + '</form>'
      + '<div class="mt-4 text-center">'
      + '<button id="auth-toggle" class="text-xs font-medium hover:underline" style="color:#A51C30;">Don\'t have an account? Sign up</button>'
      + '</div>'
      + '</div>';
    document.body.appendChild(div);
  };

  var isSignup = false;

  UI.show = function () {
    UI.injectModal();
    var modal = document.getElementById('auth-modal');
    modal.classList.remove('hidden');
    isSignup = false;
    UI._updateForm();
    lucide.createIcons();
  };

  UI.hide = function () {
    var modal = document.getElementById('auth-modal');
    if (modal) modal.classList.add('hidden');
  };

  UI._updateForm = function () {
    document.getElementById('auth-title').textContent = isSignup ? 'Create Account' : 'Welcome';
    document.getElementById('auth-subtitle').textContent = isSignup ? 'Sign up to start learning' : 'Sign in to continue learning';
    document.getElementById('auth-name-field').style.display = isSignup ? 'block' : 'none';
    document.getElementById('auth-submit-text').textContent = isSignup ? 'Sign Up' : 'Sign In';
    document.getElementById('auth-toggle').textContent = isSignup ? 'Already have an account? Sign in' : 'Don\'t have an account? Sign up';
    document.getElementById('auth-error').classList.add('hidden');
    lucide.createIcons();
  };

  UI._showError = function (msg) {
    var el = document.getElementById('auth-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  };

  UI._clearError = function () {
    document.getElementById('auth-error').classList.add('hidden');
  };

  function setupListeners() {
    UI.injectModal();
    var modal = document.getElementById('auth-modal');

    document.getElementById('auth-close').addEventListener('click', UI.hide);
    document.getElementById('auth-toggle').addEventListener('click', function () {
      isSignup = !isSignup;
      UI._updateForm();
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) UI.hide();
    });

    document.getElementById('auth-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      UI._clearError();
      var btn = document.getElementById('auth-submit');
      btn.disabled = true;
      btn.innerHTML = '<span class="animate-spin">◌</span> Processing...';

      var email = document.getElementById('auth-email').value.trim();
      var password = document.getElementById('auth-password').value;

      if (!email || !password) {
        UI._showError('Please fill in all fields');
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="log-in" class="w-4 h-4"></i> <span>' + (isSignup ? 'Sign Up' : 'Sign In') + '</span>';
        return;
      }

      var result;
      if (isSignup) {
        var name = document.getElementById('auth-name').value.trim() || email.split('@')[0];
        if (password.length < 6) {
          UI._showError('Password must be at least 6 characters');
          btn.disabled = false;
          btn.innerHTML = '<i data-lucide="log-in" class="w-4 h-4"></i> <span>Sign Up</span>';
          return;
        }
        result = await AUTH.signup(name, email, password);
      } else {
        result = await AUTH.login(email, password);
      }

      if (result.ok) {
        UI.hide();
        if (window.UIkit && window.UIkit.showToast) {
          window.UIkit.showToast('success', 'Logged in as ' + (result.user.display_name || result.user.username));
        }
        if (modal._callback) {
          modal._callback(result.user);
          delete modal._callback;
        }
        var evt = new CustomEvent('auth-change', { detail: { user: result.user } });
        document.dispatchEvent(evt);
      } else {
        UI._showError(result.error);
      }

      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="log-in" class="w-4 h-4"></i> <span>' + (isSignup ? 'Sign Up' : 'Sign In') + '</span>';
      lucide.createIcons();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') UI.hide();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupListeners);
  } else {
    setupListeners();
  }

  window.AuthUI = UI;
})();
