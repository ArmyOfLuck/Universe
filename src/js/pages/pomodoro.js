// Quote System
const quotes = [
  "Stay focused. You got this.",
  "Small steps every day.",
  "Discipline beats motivation.",
  "Study now, relax later.",
  "Make today count.",
  "Progress, not perfection.",
  "Don't quit too early.",
  "One task at a time."
];

function getRandomQuote() {
  const index = Math.floor(Math.random() * quotes.length);
  return quotes[index];
}

const MODES = { pomodoro: { time: 25*60, label: 'FOCUS TIME' }, short: { time: 5*60, label: 'SHORT BREAK' }, long: { time: 15*60, label: 'LONG BREAK' } };
let currentMode = 'pomodoro';
let totalTime = MODES.pomodoro.time;
let timeLeft = totalTime;
let timerInterval = null;
let running = false;
let tasks = [];
const CIRCUMFERENCE = 2 * Math.PI * 100;

const defaultConfig = {
  app_title: '🍅 Pomodoro Timer',
  task_placeholder: 'What are you studying?',
  quote_enabled: 'true',
  background_color: '#fef5f5',
  surface_color: '#ffffff',
  text_color: '#8b3a3a',
  primary_action_color: '#c41e3a',
  secondary_action_color: '#8b3a3a',
  font_family: 'Nunito',
  font_size: 16
};

function applyConfig(config) {
  const c = { ...defaultConfig, ...config };
  const font = c.font_family || defaultConfig.font_family;
  const base = c.font_size || defaultConfig.font_size;

  document.getElementById('app-title').textContent = c.app_title;
  document.getElementById('app-title').style.color = c.primary_action_color;
  document.getElementById('app-title').style.fontFamily = `${font}, sans-serif`;
  document.getElementById('app-title').style.fontSize = `${base * 1.5}px`;

  document.getElementById('quote-text').style.color = c.secondary_action_color;
  document.getElementById('quote-text').style.fontFamily = `${font}, sans-serif`;
  document.getElementById('quote-text').style.fontSize = `${base * 0.85}px`;

  document.getElementById('task-input').placeholder = c.task_placeholder;
  document.getElementById('task-input').style.fontFamily = `${font}, sans-serif`;
  document.getElementById('task-input').style.color = c.text_color;
  document.getElementById('task-input').style.background = c.surface_color;

  document.getElementById('timer-display').style.color = c.text_color;
  document.getElementById('timer-display').style.fontFamily = `${font}, sans-serif`;
  document.getElementById('timer-display').style.fontSize = `${base * 3}px`;

  document.getElementById('mode-label').style.color = c.secondary_action_color;
  document.getElementById('mode-label').style.fontFamily = `${font}, sans-serif`;

  document.getElementById('progress-ring').style.stroke = c.primary_action_color;
  document.body.style.background = `linear-gradient(135deg, ${c.background_color} 0%, #fff9f9 100%)`;

  document.getElementById('btn-start').style.background = c.primary_action_color;
  document.getElementById('tab-pomodoro').style.background = currentMode === 'pomodoro' ? c.primary_action_color : c.surface_color;

  document.querySelectorAll('.task-text').forEach(el => {
    el.style.fontFamily = `${font}, sans-serif`;
    el.style.color = c.text_color;
    el.style.fontSize = `${base * 0.875}px`;
  });
  document.querySelectorAll('.task-card').forEach(el => {
    el.style.background = c.surface_color;
  });
}

window.elementSdk.init({
  defaultConfig,
  onConfigChange: async (config) => applyConfig(config),
  mapToCapabilities: (config) => ({
    recolorables: [
      { get: () => config.background_color || defaultConfig.background_color, set: v => { config.background_color = v; window.elementSdk.setConfig({ background_color: v }); } },
      { get: () => config.surface_color || defaultConfig.surface_color, set: v => { config.surface_color = v; window.elementSdk.setConfig({ surface_color: v }); } },
      { get: () => config.text_color || defaultConfig.text_color, set: v => { config.text_color = v; window.elementSdk.setConfig({ text_color: v }); } },
      { get: () => config.primary_action_color || defaultConfig.primary_action_color, set: v => { config.primary_action_color = v; window.elementSdk.setConfig({ primary_action_color: v }); } },
      { get: () => config.secondary_action_color || defaultConfig.secondary_action_color, set: v => { config.secondary_action_color = v; window.elementSdk.setConfig({ secondary_action_color: v }); } }
    ],
    borderables: [],
    fontEditable: { get: () => config.font_family || defaultConfig.font_family, set: v => { config.font_family = v; window.elementSdk.setConfig({ font_family: v }); } },
    fontSizeable: { get: () => config.font_size || defaultConfig.font_size, set: v => { config.font_size = v; window.elementSdk.setConfig({ font_size: v }); } }
  }),
  mapToEditPanelValues: (config) => new Map([
    ['app_title', config.app_title || defaultConfig.app_title],
    ['task_placeholder', config.task_placeholder || defaultConfig.task_placeholder],
    ['quote_enabled', config.quote_enabled || defaultConfig.quote_enabled]
  ])
});

const dataHandler = {
  onDataChanged(data) {
    tasks = data;
    renderTasks();
  }
};

(async () => {
  const r = await window.dataSdk.init(dataHandler);
  if (!r.isOk) console.error('Data SDK init failed');
})();

function updateDisplay() {
  const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const s = (timeLeft % 60).toString().padStart(2, '0');
  document.getElementById('timer-display').textContent = `${m}:${s}`;
  const offset = CIRCUMFERENCE * (1 - timeLeft / totalTime);
  document.getElementById('progress-ring').style.strokeDashoffset = offset;
  const container = document.getElementById('timer-container');
  if (running) container.classList.add('timer-pulse');
  else container.classList.remove('timer-pulse');
}

function startTimer() {
  if (running) return;
  running = true;
  timerInterval = setInterval(() => {
    if (timeLeft > 0) { timeLeft--; updateDisplay(); }
    else { pauseTimer(); playDing(); }
  }, 1000);
  updateDisplay();
}

function pauseTimer() {
  running = false;
  clearInterval(timerInterval);
  timerInterval = null;
  updateDisplay();
}

function resetTimer() {
  pauseTimer();
  timeLeft = totalTime;
  updateDisplay();
}

function setMode(mode) {
  pauseTimer();
  currentMode = mode;
  totalTime = MODES[mode].time;
  timeLeft = totalTime;
  document.getElementById('mode-label').textContent = MODES[mode].label;
  const cfg = window.elementSdk.config || defaultConfig;
  ['pomodoro','short','long'].forEach(m => {
    const tab = document.getElementById(`tab-${m}`);
    if (m === mode) { tab.style.background = cfg.primary_action_color || defaultConfig.primary_action_color; tab.style.color = '#fff'; tab.style.border = 'none'; }
    else { tab.style.background = cfg.surface_color || defaultConfig.surface_color; tab.style.color = cfg.secondary_action_color || defaultConfig.secondary_action_color; tab.style.border = '2px solid #f0cccc'; }
  });
  updateDisplay();
}

function playDing() {
  try {
    const audio = new Audio('../assets/audio/sound.ogg');
    audio.volume = 0.8;
    audio.currentTime = 0;
    audio.play().catch(() => {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 830;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    });
  } catch(e) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 830;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch (innerError) {
    }
  }
}

function playTaskComplete() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 600 + (i * 150);
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.2, now + (i * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.001, now + (i * 0.15) + 0.15);
      osc.start(now + (i * 0.15));
      osc.stop(now + (i * 0.15) + 0.15);
    }
  } catch(e) {}
}

function showToast(id, ms = 1500) { const el = document.getElementById(id); el.classList.remove('hidden'); setTimeout(() => el.classList.add('hidden'), ms); }

async function addTask(e) {
  e.preventDefault();
  const input = document.getElementById('task-input');
  const text = input.value.trim();
  if (!text) return;
  if (tasks.length >= 999) { document.getElementById('limit-warning').classList.remove('hidden'); return; }
  document.getElementById('limit-warning').classList.add('hidden');
  input.disabled = true;
  showToast('loading-toast', 1200);
  const result = await window.dataSdk.create({ text, completed: false, created_at: new Date().toISOString() });
  input.disabled = false;
  if (result.isOk) { input.value = ''; }
  else { showToast('error-toast'); }
}

async function toggleTask(task) {
  const updated = { ...task, completed: !task.completed };
  const result = await window.dataSdk.update(updated);
  if (!result.isOk) showToast('error-toast');
  else if (!task.completed) playTaskComplete();
}

async function deleteTask(task) {
  const result = await window.dataSdk.delete(task);
  if (!result.isOk) showToast('error-toast');
}

function renderTasks() {
  const container = document.getElementById('task-list');
  const cfg = window.elementSdk.config || defaultConfig;
  const existingMap = new Map([...container.children].map(el => [el.dataset.id, el]));
  const newIds = new Set(tasks.map(t => t.__backendId));
  existingMap.forEach((el, id) => { if (!newIds.has(id)) el.remove(); });

  tasks.forEach(task => {
    const id = task.__backendId;
    let el = existingMap.get(id);
    if (!el) {
      el = document.createElement('div');
      el.dataset.id = id;
      el.className = 'task-item task-card flex items-center gap-3 px-4 py-3 rounded-xl shadow-sm';
      el.style.background = cfg.surface_color || defaultConfig.surface_color;
      el.innerHTML = `
        <button class="check-btn flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all" style="border-color:${cfg.secondary_action_color || defaultConfig.secondary_action_color}"></button>
        <span class="task-text flex-1 text-sm font-600" style="color:${cfg.text_color || defaultConfig.text_color};font-family:${cfg.font_family || defaultConfig.font_family},sans-serif;"></span>
        <button class="del-btn p-1 rounded-lg hover:bg-red-50 transition-all" style="color:#ccc;"><i data-lucide="x" style="width:14px;height:14px;"></i></button>
      `;
      el.querySelector('.check-btn').onclick = () => toggleTask(task);
      el.querySelector('.del-btn').onclick = () => deleteTask(task);
      container.appendChild(el);
      lucide.createIcons();
    }
    const span = el.querySelector('.task-text');
    span.textContent = task.text;
    span.style.textDecoration = task.completed ? 'line-through' : 'none';
    span.style.opacity = task.completed ? '0.5' : '1';
    const checkBtn = el.querySelector('.check-btn');
    const sc = cfg.secondary_action_color || defaultConfig.secondary_action_color;
    checkBtn.style.borderColor = sc;
    checkBtn.style.background = task.completed ? sc : 'transparent';
    checkBtn.innerHTML = task.completed ? '<i data-lucide="check" style="width:12px;height:12px;color:#fff;"></i>' : '';
    if (task.completed) lucide.createIcons();
    checkBtn.onclick = () => toggleTask(task);
    el.querySelector('.del-btn').onclick = () => deleteTask(task);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("quote-text").textContent = getRandomQuote();
});

updateDisplay();
lucide.createIcons();
