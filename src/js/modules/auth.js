(function () {
  'use strict';

  var AUTH = {};

  async function hashPassword(password) {
    var encoder = new TextEncoder();
    var data = encoder.encode(password + 'langcs_salt_2026');
    var hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function generateToken() {
    var arr = new Uint8Array(32);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  AUTH.signup = async function (username, email, password) {
    if (!DB._ready) await DB.init();
    var existing = DB.queryOne('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existing) return { ok: false, error: 'Username or email already taken' };
    var hash = await hashPassword(password);
    var id = DB.insert('users', { username: username, email: email, password_hash: hash, display_name: username });
    if (!id) return { ok: false, error: 'Failed to create user' };
    return { ok: true, user: { id: id, username: username, email: email } };
  };

  AUTH.login = async function (username, password) {
    if (!DB._ready) await DB.init();
    var user = DB.queryOne('SELECT * FROM users WHERE username = ? OR email = ?', [username, username]);
    if (!user) return { ok: false, error: 'User not found' };
    var hash = await hashPassword(password);
    if (user.password_hash !== hash) return { ok: false, error: 'Wrong password' };
    DB.exec('UPDATE users SET last_login = datetime(\'now\',\'localtime\') WHERE id = ?', [user.id]);
    var token = generateToken();
    DB.insert('sessions', { user_id: user.id, token: token });
    localStorage.setItem('langcs_session', token);
    return {
      ok: true,
      user: { id: user.id, username: user.username, email: user.email, display_name: user.display_name, role: user.role }
    };
  };

  AUTH.logout = function () {
    var token = localStorage.getItem('langcs_session');
    if (token) {
      DB.exec('DELETE FROM sessions WHERE token = ?', [token]);
      localStorage.removeItem('langcs_session');
    }
  };

  AUTH.getUser = function () {
    return DB.getCurrentUser();
  };

  AUTH.isLoggedIn = function () {
    return !!AUTH.getUser();
  };

  AUTH.requireAuth = function (callback) {
    var user = AUTH.getUser();
    if (user) { callback(user); return; }
    var modal = document.getElementById('auth-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal._callback = callback;
    } else {
      window.location.href = 'login.html';
    }
  };

  window.AUTH = AUTH;
})();
