(function () {
  'use strict';

  const STORAGE_KEY = 'langcs_sqlite_db';

  var DB = {
    _db: null,
    _ready: false,
    _queue: [],

    async init() {
      if (this._ready) return;
      try {
        var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.11.0/sql-wasm.js';
        await this._loadScript(CDN);
        if (!window.initSqlJs) throw new Error('sql.js failed to load');
        var SQL = await window.initSqlJs({
          locateFile: function (f) { return 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.11.0/' + f; }
        });
        var saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          var buffer = new Uint8Array(JSON.parse(saved));
          this._db = new SQL.Database(buffer);
        } else {
          this._db = new SQL.Database();
        }
        this._ready = true;
        this._migrate();
        this._save();
        this._runQueue();
      } catch (e) {
        console.warn('[DB] Init failed:', e);
      }
    },

    _loadScript(src) {
      return new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    },

    _migrate() {
      this.exec('CREATE TABLE IF NOT EXISTS users ('
        + 'id INTEGER PRIMARY KEY AUTOINCREMENT,'
        + 'username TEXT UNIQUE NOT NULL,'
        + 'email TEXT UNIQUE NOT NULL,'
        + 'password_hash TEXT NOT NULL,'
        + 'display_name TEXT,'
        + 'avatar TEXT,'
        + 'role TEXT DEFAULT "user",'
        + 'created_at TEXT DEFAULT (datetime(\'now\',\'localtime\')),'
        + 'last_login TEXT'
        + ')');

      this.exec('CREATE TABLE IF NOT EXISTS sessions ('
        + 'id INTEGER PRIMARY KEY AUTOINCREMENT,'
        + 'user_id INTEGER NOT NULL,'
        + 'token TEXT UNIQUE NOT NULL,'
        + 'expires_at TEXT,'
        + 'created_at TEXT DEFAULT (datetime(\'now\',\'localtime\')),'
        + 'FOREIGN KEY (user_id) REFERENCES users(id)'
        + ')');

      this.exec('CREATE TABLE IF NOT EXISTS vocab_words ('
        + 'id INTEGER PRIMARY KEY AUTOINCREMENT,'
        + 'word TEXT NOT NULL,'
        + 'ipa TEXT DEFAULT "",'
        + 'meaning TEXT DEFAULT "",'
        + 'definition TEXT DEFAULT "",'
        + 'example TEXT DEFAULT "",'
        + 'category TEXT DEFAULT "General",'
        + 'source TEXT DEFAULT "builtin",'
        + 'created_at TEXT DEFAULT (datetime(\'now\',\'localtime\'))'
        + ')');

      this.exec('CREATE TABLE IF NOT EXISTS vocab_progress ('
        + 'id INTEGER PRIMARY KEY AUTOINCREMENT,'
        + 'user_id INTEGER NOT NULL,'
        + 'word_id INTEGER NOT NULL,'
        + 'correct INTEGER DEFAULT 0,'
        + 'wrong INTEGER DEFAULT 0,'
        + 'last_seen TEXT,'
        + 'FOREIGN KEY (user_id) REFERENCES users(id),'
        + 'FOREIGN KEY (word_id) REFERENCES vocab_words(id),'
        + 'UNIQUE(user_id, word_id)'
        + ')');

      this.exec('CREATE TABLE IF NOT EXISTS exam_scores ('
        + 'id INTEGER PRIMARY KEY AUTOINCREMENT,'
        + 'user_id INTEGER,'
        + 'combo TEXT NOT NULL,'
        + 'subject1 REAL,'
        + 'subject2 REAL,'
        + 'subject3 REAL,'
        + 'priority REAL DEFAULT 0,'
        + 'region REAL DEFAULT 0,'
        + 'total REAL,'
        + 'assessment TEXT,'
        + 'created_at TEXT DEFAULT (datetime(\'now\',\'localtime\')),'
        + 'FOREIGN KEY (user_id) REFERENCES users(id)'
        + ')');

      this.exec('CREATE TABLE IF NOT EXISTS saved_scores ('
        + 'id INTEGER PRIMARY KEY AUTOINCREMENT,'
        + 'user_id INTEGER,'
        + 'type TEXT NOT NULL,'
        + 'data_json TEXT,'
        + 'label TEXT,'
        + 'created_at TEXT DEFAULT (datetime(\'now\',\'localtime\')),'
        + 'FOREIGN KEY (user_id) REFERENCES users(id)'
        + ')');

      if (!this.queryOne('SELECT COUNT(*) as c FROM vocab_words').c) {
        this._loadBuiltinVocab();
      }
    },

    _loadBuiltinVocab() {
      var sample = [
        { word: 'example', ipa: '/ɪɡˈzæmpəl/', meaning: 'ví dụ', definition: 'A thing characteristic of its kind', category: 'General' },
        { word: 'database', ipa: '/ˈdeɪtəbeɪs/', meaning: 'cơ sở dữ liệu', definition: 'A structured set of data held in a computer', category: 'Technology' },
        { word: 'vocabulary', ipa: '/vəˈkæbjʊləri/', meaning: 'từ vựng', definition: 'The body of words used in a particular language', category: 'General' }
      ];
      var stmt = this._db.prepare('INSERT INTO vocab_words (word, ipa, meaning, definition, category) VALUES (?, ?, ?, ?, ?)');
      sample.forEach(function (w) {
        stmt.run([w.word, w.ipa, w.meaning, w.definition, w.category]);
      });
      stmt.free();
    },

    _save() {
      try {
        var data = this._db.export();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(data)));
      } catch (e) { /* skip */ }
    },

    _runQueue() {
      while (this._queue.length) {
        try { this._queue.shift()(); } catch (e) { /* skip */ }
      }
    },

    exec(sql, params) {
      if (!this._ready) {
        var self = this;
        return new Promise(function (resolve) {
          self._queue.push(function () { resolve(self.exec(sql, params)); });
        });
      }
      try {
        if (params) this._db.run(sql, params);
        else this._db.run(sql);
        this._save();
      } catch (e) {
        console.warn('[DB] exec error:', e.message);
      }
    },

    query(sql, params) {
      if (!this._ready) return [];
      try {
        var stmt = this._db.prepare(sql);
        if (params) stmt.bind(params);
        var rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      } catch (e) {
        console.warn('[DB] query error:', e.message);
        return [];
      }
    },

    queryOne(sql, params) {
      var rows = this.query(sql, params);
      return rows.length > 0 ? rows[0] : null;
    },

    insert(table, data) {
      var keys = Object.keys(data);
      var vals = keys.map(function (k) { return data[k]; });
      this.exec('INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(function () { return '?'; }).join(', ') + ')', vals);
      var row = this.queryOne('SELECT last_insert_rowid() as id');
      return row ? row.id : null;
    },

    importVocabJson(jsonArray) {
      var count = 0;
      var stmt = this._db.prepare('INSERT OR IGNORE INTO vocab_words (word, ipa, meaning, definition, example, category) VALUES (?, ?, ?, ?, ?, ?)');
      jsonArray.forEach(function (item) {
        if (item && item.word && item.word !== 'word') {
          stmt.run([item.word, item.ipa || '', item.meaning || '', item.definition || '', item.example || '', item.category || 'General']);
          count++;
        }
      });
      stmt.free();
      this._save();
      return count;
    },

    searchVocab(query) {
      var q = '%' + query + '%';
      return this.query(
        'SELECT * FROM vocab_words WHERE word LIKE ? OR meaning LIKE ? OR definition LIKE ? ORDER BY word LIMIT 50',
        [q, q, q]
      );
    },

    getCurrentUser() {
      var token = localStorage.getItem('langcs_session');
      if (!token) return null;
      return this.queryOne(
        'SELECT u.id, u.username, u.email, u.display_name, u.role FROM users u '
        + 'JOIN sessions s ON s.user_id = u.id '
        + 'WHERE s.token = ? AND (s.expires_at IS NULL OR s.expires_at > datetime(\'now\'))',
        [token]
      );
    }
  };

  window.DB = DB;

  document.addEventListener('DOMContentLoaded', function () { DB.init(); });
  window.addEventListener('beforeunload', function () { DB._save(); });
})();
