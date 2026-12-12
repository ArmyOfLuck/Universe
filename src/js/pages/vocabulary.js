// Load vocab data from all enabled sources in VOCAB_SOURCES (js/modules/vocab-sources.js)
let VOCAB = [];

async function loadVocabData() {
  try {
    const sources = (typeof VOCAB_SOURCES !== 'undefined' ? VOCAB_SOURCES : [])
      .filter(s => s.enabled !== false);

    if (!sources.length) {
      console.error('❌ No vocab sources enabled in VOCAB_SOURCES');
      return false;
    }

    const results = await Promise.allSettled(
      sources.map(s => fetch(s.path).then(r => r.json()))
    );

    const merged = [];
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') {
        const clean = r.value.filter(item => item.word && item.word !== 'word');
        console.log(`✅ Loaded "${sources[i].label}": ${clean.length} words`);
        merged.push(...clean);
      } else {
        console.warn(`⚠️ Failed to load "${sources[i].label}":`, r.reason);
      }
    });

    VOCAB = merged;
    console.log(`📚 Total vocab: ${VOCAB.length}`);
    initApp();
    return true;
  } catch (err) {
    console.error('❌ Failed to load vocab:', err);
    return false;
  }
}

async function initApp() {
  if (!VOCAB.length) {
    console.error('CRITICAL: No vocabulary data loaded!');
    document.getElementById('card-word').textContent = '⚠️ DATA NOT LOADED';
    return;
  }

  updateCategories();
  buildDeck();
  const countElement = document.getElementById('vocab-count');
  if (countElement) countElement.textContent = `Total words: ${VOCAB.length}`;
  console.log(`✓ Ready! [VOCAB:${VOCAB.length} | DECK:${deck.length} | CAT:${CATEGORIES.length}]`);
}

const CATEGORIES = ['All'];
let currentCategory = 'All';
let currentIndex = 0;
let isFlipped = false;
let shuffleMode = true;
let deck = [];
let userData = [];
let reviewedThisSession = new Set();
let savingIds = new Set();

const dataHandler = {
  onDataChanged(data) {
    userData = data;
    updateStats();
    if (currentView === 'progress') renderProgress();
  }
};

(async () => {
  if (window.dataSdk) {
    const r = await window.dataSdk.init(dataHandler);
    if (!r.isOk) console.error('Data SDK init failed');
  }
})();

function getUserData(wordId) {
  return userData.find(d => d.word_id === wordId);
}

async function markWord(known) {
  const word = deck[currentIndex];
  if (!word) return;
  const wordId = word.word.toLowerCase();
  const existing = getUserData(wordId);
  reviewedThisSession.add(wordId);

  if (savingIds.has(wordId)) return;
  savingIds.add(wordId);

  if (window.DB && DB._ready) {
    try {
      var sqlWord = DB.queryOne('SELECT id FROM vocab_words WHERE word = ?', [word.word]);
      if (sqlWord) {
        var prog = DB.queryOne('SELECT * FROM vocab_progress WHERE user_id = (SELECT id FROM users WHERE username = ?) AND word_id = ?', ['default', sqlWord.id]);
        if (known) {
          DB.exec('INSERT INTO vocab_progress (user_id, word_id, correct, last_seen) VALUES (1, ?, 1, datetime(\'now\')) ON CONFLICT(user_id, word_id) DO UPDATE SET correct = correct + 1, last_seen = datetime(\'now\')', [sqlWord.id]);
        } else {
          DB.exec('INSERT INTO vocab_progress (user_id, word_id, wrong, last_seen) VALUES (1, ?, 1, datetime(\'now\')) ON CONFLICT(user_id, word_id) DO UPDATE SET wrong = wrong + 1, last_seen = datetime(\'now\')', [sqlWord.id]);
        }
      }
    } catch (e) { /* sql fallback ok */ }
  }

  let result;
  if (window.dataSdk) {
    if (existing) {
      result = await window.dataSdk.update({ ...existing, known, last_reviewed: new Date().toISOString() });
    } else {
      if (userData.length >= 999) {
        savingIds.delete(wordId);
        return;
      }
      result = await window.dataSdk.create({ word_id: wordId, known, last_reviewed: new Date().toISOString() });
    }
  } else {
    if (existing) {
      existing.known = known;
      existing.last_reviewed = new Date().toISOString();
    } else {
      userData.push({ word_id: wordId, known, last_reviewed: new Date().toISOString() });
    }
    result = { isOk: true };
  }

  savingIds.delete(wordId);
  if (result.isOk) nextCard();
}

function buildDeck() {
  let words = currentCategory === 'All' ? [...VOCAB] : VOCAB.filter(v => v.category === currentCategory);
  if (shuffleMode) for (let i = words.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [words[i], words[j]] = [words[j], words[i]]; }
  deck = words;
  currentIndex = 0;
  reviewedThisSession.clear();
  showCard();
}

function showCard() {
  const card = document.getElementById('flashcard');
  card.classList.remove('flipped');
  isFlipped = false;
  const w = deck[currentIndex];
  if (!w) {
    console.warn('No word found at index', currentIndex, 'deck length:', deck.length);
    return;
  }
  const parsed = parseDefinition(w.definition);
  document.getElementById('card-word').textContent = w.word;
  document.getElementById('card-cat').textContent = w.category || 'General';
  document.getElementById('card-pron').textContent = w.ipa || '';
  document.getElementById('card-def').textContent = parsed.english;
  const cardVi = document.getElementById('card-vi');
  const vietnameseText = w.meaning || parsed.vietnamese || '';
  cardVi.textContent = vietnameseText ? `Vietnamese: ${vietnameseText}` : '';
  document.getElementById('card-ex').textContent = w.example ? `"${w.example}"` : '';
  updateStats();
}

function parseDefinition(definition) {
  const raw = String(definition || '').trim();
  const match = raw.match(/\bVietnamese:\s*(.+)$/i);
  if (match) {
    return {
      english: raw.slice(0, match.index).trim(),
      vietnamese: match[1].trim()
    };
  }
  return {
    english: raw,
    vietnamese: ''
  };
}


function flipCard() {
  document.getElementById('flashcard').classList.toggle('flipped');
  isFlipped = !isFlipped;
}

function nextCard() {
  currentIndex = (currentIndex + 1) % deck.length;
  showCard();
}

function updateStats() {
  const known = userData.filter(d => d.known).length;
  const unknown = userData.filter(d => !d.known).length;
  document.getElementById('stat-known').textContent = known;
  document.getElementById('stat-unknown').textContent = unknown;
  document.getElementById('stat-remaining').textContent = deck.length - reviewedThisSession.size;
  const pct = deck.length ? (reviewedThisSession.size / deck.length) * 100 : 0;
  document.getElementById('progress-bar').style.width = pct + '%';
}

function renderCategories() {
  const container = document.getElementById('cat-list');
  container.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'cat-btn px-3 py-1.5 rounded-lg text-sm font-medium';
    btn.style.cssText = cat === currentCategory ? `background:var(--primary);color:#fff;` : `background:#e5e2df;color:var(--text);`;
    btn.textContent = cat;
    btn.onclick = () => { currentCategory = cat; renderCategories(); buildDeck(); };
    container.appendChild(btn);
  });
}

let currentView = 'practice';
function setView(v) {
  currentView = v;
  document.getElementById('view-practice').classList.toggle('hidden', v !== 'practice');
  document.getElementById('view-practice').classList.toggle('flex', v === 'practice');
  document.getElementById('view-progress').classList.toggle('hidden', v !== 'progress');
  document.getElementById('view-progress').classList.toggle('flex', v === 'progress');
  document.getElementById('nav-practice').style.background = v === 'practice' ? '#e5e2df' : 'transparent';
  document.getElementById('nav-progress').style.background = v === 'progress' ? '#e5e2df' : 'transparent';
  if (v === 'progress') renderProgress();
}

function renderProgress() {
  const list = document.getElementById('progress-list');
  const empty = document.getElementById('progress-empty');
  if (!userData.length) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  const existing = new Map([...list.children].map(el => [el.dataset.id, el]));
  userData.forEach(d => {
    const vocab = VOCAB.find(v => v.word.toLowerCase() === d.word_id);
    if (!vocab) return;
    let el = existing.get(d.word_id);
    if (el) {
      el.querySelector('.pw').textContent = vocab.word;
      el.querySelector('.ps').textContent = d.known ? '✓ Known' : '✗ Unknown';
      el.querySelector('.ps').style.color = d.known ? '#22c55e' : '#A31F34';
      existing.delete(d.word_id);
    } else {
      el = document.createElement('div');
      el.dataset.id = d.word_id;
      el.className = 'flex items-center justify-between p-3 rounded-lg';
      el.style.background = 'var(--surface)';
      el.innerHTML = `<span class="pw font-medium" style="color:var(--text);">${vocab.word}</span><span class="ps text-sm font-semibold" style="color:${d.known ? '#22c55e' : '#A31F34'};">${d.known ? '✓ Known' : '✗ Unknown'}</span>`;
      list.appendChild(el);
    }
  });
  existing.forEach(el => el.remove());
}

document.getElementById('shuffle-toggle').addEventListener('change', e => {
  shuffleMode = e.target.checked;
  buildDeck();
});

function updateCategories() {
  const categories = new Set(VOCAB.map(v => {
    const cat = String(v.category || '').trim();
    return cat || 'General';
  }));
  CATEGORIES.length = 1;
  categories.forEach(cat => CATEGORIES.push(cat));
  renderCategories();
}

const defaultConfig = {
  background_color: '#f7f5f3',
  surface_color: '#ffffff',
  text_color: '#1a1a1a',
  primary_color: '#A31F34',
  secondary_color: '#8a8a8a',
  font_family: 'DM Sans',
  font_size: 16,
  app_title: 'IELTS Vocab Trainer',
  subtitle_text: 'Prepare for success'
};

function applyConfig(config) {
  const bg = config.background_color || defaultConfig.background_color;
  const sf = config.surface_color || defaultConfig.surface_color;
  const tx = config.text_color || defaultConfig.text_color;
  const pr = config.primary_color || defaultConfig.primary_color;
  const sc = config.secondary_color || defaultConfig.secondary_color;
  const ff = config.font_family || defaultConfig.font_family;
  const fs = config.font_size || defaultConfig.font_size;

  const app = document.getElementById('app');
  app.style.setProperty('--primary', pr);
  app.style.setProperty('--surface', sf);
  app.style.setProperty('--text', tx);
  app.style.setProperty('--action2', sc);
  document.body.style.background = bg;

  document.querySelectorAll('*:not(script):not(style)').forEach(el => {
    if (el.style.fontFamily !== undefined) el.style.fontFamily = `${ff}, sans-serif`;
  });

  document.getElementById('app-title').textContent = config.app_title || defaultConfig.app_title;
  document.getElementById('subtitle-text').textContent = config.subtitle_text || defaultConfig.subtitle_text;

  const base = fs;
  document.getElementById('app-title').style.fontSize = base * 1.15 + 'px';
  document.getElementById('card-word').style.fontSize = base * 1.9 + 'px';
  document.getElementById('card-def').style.fontSize = base * 1.1 + 'px';
}

if (window.elementSdk) {
  window.elementSdk.init({
    defaultConfig,
    onConfigChange: async (config) => applyConfig(config),
    mapToCapabilities: (config) => ({
      recolorables: [
        { get: () => config.background_color || defaultConfig.background_color, set: v => { config.background_color = v; window.elementSdk.setConfig({ background_color: v }); } },
        { get: () => config.surface_color || defaultConfig.surface_color, set: v => { config.surface_color = v; window.elementSdk.setConfig({ surface_color: v }); } },
        { get: () => config.text_color || defaultConfig.text_color, set: v => { config.text_color = v; window.elementSdk.setConfig({ text_color: v }); } },
        { get: () => config.primary_color || defaultConfig.primary_color, set: v => { config.primary_color = v; window.elementSdk.setConfig({ primary_color: v }); } },
        { get: () => config.secondary_color || defaultConfig.secondary_color, set: v => { config.secondary_color = v; window.elementSdk.setConfig({ secondary_color: v }); } }
      ],
      borderables: [],
      fontEditable: { get: () => config.font_family || defaultConfig.font_family, set: v => { config.font_family = v; window.elementSdk.setConfig({ font_family: v }); } },
      fontSizeable: { get: () => config.font_size || defaultConfig.font_size, set: v => { config.font_size = v; window.elementSdk.setConfig({ font_size: v }); } }
    }),
    mapToEditPanelValues: (config) => new Map([
      ['app_title', config.app_title || defaultConfig.app_title],
      ['subtitle_text', config.subtitle_text || defaultConfig.subtitle_text]
    ])
  });
}

setView('practice');
loadVocabData();
lucide.createIcons();
