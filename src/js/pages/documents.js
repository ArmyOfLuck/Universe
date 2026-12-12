let DOCUMENTS = [];

let activeType = "all";
let activeSort = "newest";
let activeSubject = "all";
let activeLevel = "all";
let searchQuery = "";
let activeFolder = null; // e.g. "maths pdf/Chuyên đề" or "docx"
let expandedFolders = new Set();
let pollTimer = null;
const TREE_FILE_MAX_BYTES = 20 * 1024 * 1024;

// ── UTILS ──
function detectFileType(name) {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'xlsx' || ext === 'xls') return 'excel';
  if (ext === 'txt') return 'txt';
  if (ext === 'md') return 'md';
  return 'file';
}

function baseDocumentsPath() {
  return window.location.pathname.includes('/src/pages/') ? '../../documents' : './documents';
}

function fileIcon(type) {
  if (type === "pdf") return `<div class="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></div>`;
  if (type === "excel") return `<div class="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h18v18H3V3z"/><path d="M7 7h10M7 11h10M7 15h10"/></svg></div>`;
  if (type === "docx") return `<div class="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></div>`;
  return `<div class="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center shrink-0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6B7280" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg></div>`;
}

function typeBadgeClass(type) {
  if (type === 'pdf') return 'bg-red-50 text-red-500';
  if (type === 'excel') return 'bg-emerald-50 text-emerald-500';
  if (type === 'docx') return 'bg-blue-50 text-blue-500';
  return 'bg-gray-50 text-gray-500';
}

function buildDirectoryTree(documents) {
  const root = { type: 'folder', name: '', path: '', children: [] };
  const index = new Map();
  index.set('', root);
  documents.forEach(d => {
    const parts = d.name.split('/');
    let currentPath = '';
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i];
      const nextPath = currentPath ? `${currentPath}/${seg}` : seg;
      if (!index.has(nextPath)) {
        const folderNode = { type: 'folder', name: seg, path: nextPath, children: [] };
        const parent = index.get(currentPath);
        parent.children.push(folderNode);
        index.set(nextPath, folderNode);
      }
      currentPath = nextPath;
    }
    const fileName = parts[parts.length - 1];
    const parent = index.get(currentPath);
    parent.children.push({
      type: 'file',
      name: fileName,
      path: d.name,
      fileType: d.type || detectFileType(d.name),
      sizeBytes: Number(d.sizeBytes || 0)
    });
  });
  const sortNodes = (arr) => {
    arr.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, 'vi');
    });
    arr.forEach(n => { if (n.type === 'folder') sortNodes(n.children); });
  };
  sortNodes(root.children);
  return root;
}

// ── RENDER FOLDER TREE ──
function renderFolders() {
  const tree = document.getElementById("folder-tree");
  if (!tree) return;

  const dirTree = buildDirectoryTree(DOCUMENTS);

  if (expandedFolders.size === 0) {
    dirTree.children.forEach(ch => { if (ch.type === 'folder') expandedFolders.add(ch.path); });
  }

  tree.innerHTML = '';
  const allBtn = document.createElement('button');
  allBtn.className = `tree-item w-full text-left px-3 py-1.5 rounded-lg flex items-center gap-2 ${!activeFolder ? 'bg-crimson/10 text-crimson font-semibold' : 'text-gray-600'}`;
  allBtn.dataset.folder = '';
  allBtn.innerHTML = `<i data-lucide="home" class="w-4 h-4 shrink-0"></i><span>All</span>`;
  allBtn.addEventListener('click', () => {
    activeFolder = null;
    renderFolders();
    renderDocs();
  });
  tree.appendChild(allBtn);

  function renderTree(node, depth) {
    if (node.type === 'file') {
      if (node.sizeBytes && node.sizeBytes > TREE_FILE_MAX_BYTES) {
        return null;
      }
      const fileBtn = document.createElement('a');
      const pl = 12 + depth * 16;
      const encoded = node.path.split('/').map(p => encodeURIComponent(p)).join('/');
      const url = `${baseDocumentsPath()}/${encoded}`;
      fileBtn.href = url;
      fileBtn.download = node.name;
      fileBtn.className = `tree-item block w-full text-left py-1.5 rounded-lg text-gray-600`;
      fileBtn.style.paddingLeft = `${pl}px`;
      fileBtn.innerHTML = `<i data-lucide="file" class="w-4 h-4 shrink-0"></i><span class="truncate">${node.name}</span>`;
      return fileBtn;
    }
    const container = document.createElement('div');
    const isActive = activeFolder === node.path && node.path !== '';
    const isExpanded = expandedFolders.has(node.path);
    const pl = 12 + depth * 16;
    const btn = document.createElement('button');
    btn.className = `tree-item w-full text-left py-1.5 rounded-lg flex items-center gap-2 ${isActive ? 'bg-crimson/10 text-crimson font-semibold' : 'text-gray-600'}`;
    btn.style.paddingLeft = `${pl}px`;
    btn.dataset.folder = node.path;
    btn.innerHTML = `<i data-lucide="${isExpanded ? 'chevron-down' : 'chevron-right'}" class="w-4 h-4 shrink-0"></i><i data-lucide="folder" class="w-4 h-4 shrink-0"></i><span class="truncate">${node.name || 'Documents'}</span>`;
    btn.addEventListener('click', () => {
      if (expandedFolders.has(node.path)) expandedFolders.delete(node.path); else expandedFolders.add(node.path);
      activeFolder = node.path || null;
      renderFolders();
      renderDocs();
    });
    container.appendChild(btn);
    if (isExpanded) {
      node.children.forEach(ch => {
        const rendered = renderTree(ch, depth + 1);
        if (rendered) container.appendChild(rendered);
      });
    }
    return container;
  }

  dirTree.children.forEach(ch => tree.appendChild(renderTree(ch, 0)));
  lucide.createIcons();
}

// ── RENDER DOCUMENTS ──
function renderDocs() {
  let filtered = DOCUMENTS.filter(d => {
    if (activeSubject !== 'all' && d.subject !== activeSubject) return false;
    if (activeType !== 'all' && d.type !== activeType) return false;
    if (activeFolder && !d.name.startsWith(activeFolder + '/')) return false;
    if (searchQuery && !d.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  if (activeSort === 'name_asc') filtered.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  else if (activeSort === 'name_desc') filtered.sort((a, b) => b.name.localeCompare(a.name, 'vi'));
  else if (activeSort === 'newest') filtered.sort((a, b) => (b.lastModifiedMs || 0) - (a.lastModifiedMs || 0));
  else if (activeSort === 'oldest') filtered.sort((a, b) => (a.lastModifiedMs || 0) - (b.lastModifiedMs || 0));

  const grid = document.getElementById("doc-grid");
  const noRes = document.getElementById("no-results");
  const countEl = document.getElementById("doc-count");
  if (countEl) countEl.textContent = `${filtered.length} documents`;

  if (!filtered.length) { grid.innerHTML = ""; noRes.classList.remove("hidden"); return; }
  noRes.classList.add("hidden");

  // Always show flat list
  const shouldGroup = false;
  let html = '';

  if (shouldGroup) {
    const groups = new Map();
    filtered.forEach(d => {
      const topFolder = d.name.includes('/') ? d.name.split('/')[0] : '—';
      if (!groups.has(topFolder)) groups.set(topFolder, []);
      groups.get(topFolder).push(d);
    });
    groups.forEach((docs, folder) => {
      html += `<div class="col-span-full mt-4 mb-1">
        <h3 class="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-2">
          <i data-lucide="folder" class="w-3.5 h-3.5"></i> ${folder}
          <span class="font-normal normal-case tracking-normal">(${docs.length})</span>
        </h3>
      </div>`;
      docs.forEach(d => { html += docCard(d); });
    });
  } else {
    filtered.forEach(d => { html += docCard(d); });
  }

  grid.innerHTML = html;
  lucide.createIcons();
}

function docCard(d) {
  const fileName = d.name.split('/').pop();
  const folder = d.name.includes('/') ? d.name.substring(0, d.name.lastIndexOf('/')) : '';
  const encodedPath = d.name.split('/').map(p => encodeURIComponent(p)).join('/');
  const downloadUrl = `${baseDocumentsPath()}/${encodedPath}`;
  const sizeLabel = d.sizeBytes ? (d.sizeBytes > 1024*1024 ? `${(d.sizeBytes/1024/1024).toFixed(1)} MB` : `${Math.round(d.sizeBytes/1024)} KB`) : '';
  return `
  <div class="file-card glass rounded-2xl p-4 border border-slate-mid flex gap-3 items-start group">
    ${fileIcon(d.type)}
    <div class="flex-1 min-w-0">
      <h4 class="font-semibold text-sm text-black truncate" title="${fileName}">${fileName}</h4>
      ${folder ? `<p class="text-xs text-gray-400 truncate mt-0.5">${folder}</p>` : ''}
      <div class="flex flex-wrap gap-1.5 mt-1.5 items-center">
        <span class="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-subtle text-gray-600">${d.subject === 'maths' ? 'Mathematics' : 'Other'}</span>
        <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase ${typeBadgeClass(d.type)}">${d.type}</span>
        ${sizeLabel ? `<span class="text-[11px] text-gray-400">${sizeLabel}</span>` : ''}
      </div>
    </div>
    <a href="${downloadUrl}" download="${fileName}" class="shrink-0 w-9 h-9 rounded-xl bg-slate-subtle group-hover:bg-crimson flex items-center justify-center transition" title="Download">
      <i data-lucide="download" class="w-4 h-4 text-crimson group-hover:text-white transition"></i>
    </a>
  </div>`;
}

// ── MANIFEST LOADING ──
async function loadDocumentsManifest() {
  try {
    const res = await fetch(`${baseDocumentsPath()}/manifest.json?ts=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('manifest fetch failed');
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('manifest invalid');
    return data.map(f => ({
      name: f.name,
      type: f.type || detectFileType(f.name),
      subject: f.subject || 'other',
      sizeBytes: Number(f.sizeBytes || 0),
      lastModifiedMs: Number(f.lastModifiedMs || 0)
    }));
  } catch (err) {
    console.warn('Could not load manifest:', err);
    return DOCUMENTS;
  }
}

function documentsSignature(list) {
  return list
    .map(d => `${d.name}|${d.type}|${d.subject}|${d.sizeBytes}|${d.lastModifiedMs}`)
    .sort()
    .join('\n');
}

async function syncDocumentManifest() {
  const nodes = await loadDocumentsManifest();
  if (documentsSignature(nodes) !== documentsSignature(DOCUMENTS)) {
    DOCUMENTS = nodes;
    renderDocs();
    const lu = document.getElementById("last-updated");
    if (lu) lu.textContent = new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
}

function startDocumentPolling() {
  const start = (ms) => {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(syncDocumentManifest, ms);
  };
  syncDocumentManifest();
  start(3000);
  window.addEventListener("focus", syncDocumentManifest, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      syncDocumentManifest();
      start(3000);
    } else {
      start(15000);
    }
  });
}

// ── FILTER EVENTS ──
document.getElementById("subject-filters").addEventListener("click", e => {
  const btn = e.target.closest("[data-subject]");
  if (!btn) return;
  activeSubject = btn.dataset.subject;
  document.querySelectorAll("#subject-filters .pill-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderDocs();
});

const levelFilters = document.getElementById("level-filters");
if (levelFilters) {
  levelFilters.addEventListener("click", e => {
    const btn = e.target.closest("[data-level]");
    if (!btn) return;
    activeLevel = btn.dataset.level;
    document.querySelectorAll("#level-filters .pill-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderDocs();
  });
}

document.getElementById("type-filters").addEventListener("click", e => {
  const btn = e.target.closest("[data-type]");
  if (!btn) return;
  activeType = btn.dataset.type;
  document.querySelectorAll("#type-filters .pill-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderDocs();
});

document.getElementById("sort-select").addEventListener("change", e => {
  activeSort = e.target.value;
  renderDocs();
});

document.getElementById("search-input").addEventListener("input", e => {
  searchQuery = e.target.value;
  renderDocs();
});

window.addEventListener("scroll", () => {
  const header = document.getElementById("site-header");
  if (header) header.classList.toggle("scrolled", window.scrollY > 10);
});

const _lu = document.getElementById("last-updated");
if (_lu) _lu.textContent = new Date().toLocaleDateString("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
});

// ── INIT ──
startDocumentPolling();
lucide.createIcons();

// ── SDK GUARD ──
if (window.elementSdk) {
  const defaultConfig = {
    site_title: "Document Library",
    site_subtitle: "Download exam papers and practice from beginner to advanced levels",
    cta_text: "Explore",
    sync_message: "The question bank is updated automatically from the local system"
  };
  window.elementSdk.init({
    defaultConfig,
    onConfigChange: (config) => {
      const c = { ...defaultConfig, ...config };
      const ht = document.getElementById("hero-title"); if (ht) ht.textContent = c.site_title;
      const hs = document.getElementById("hero-subtitle"); if (hs) hs.textContent = c.site_subtitle;
      const cb = document.getElementById("cta-btn"); if (cb) cb.textContent = c.cta_text;
      const sm = document.getElementById("sync-msg"); if (sm) sm.textContent = c.sync_message;
    },
    mapToCapabilities: () => ({ recolorables: [], borderables: [] }),
    mapToEditPanelValues: (config) => new Map([
      ["site_title", config.site_title || defaultConfig.site_title],
      ["site_subtitle", config.site_subtitle || defaultConfig.site_subtitle],
    ])
  });
}
