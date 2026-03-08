const STORAGE_KEY = 'linklist';
const DEFAULT_DATA = { name: '', links: [] };

const nameInput = document.getElementById('nameInput');
const searchInput = document.getElementById('searchInput');
const linksList = document.getElementById('linksList');
const addForm = document.getElementById('addForm');
const labelInput = document.getElementById('labelInput');
const urlInput = document.getElementById('urlInput');
const cancelBtn = document.getElementById('cancelBtn');
const saveBtn = document.getElementById('saveBtn');
const addBtn = document.getElementById('addBtn');
const toast = document.getElementById('toast');

let currentLinks = [];

function load() {
  chrome.storage.local.get(STORAGE_KEY, (result) => {
    const data = result[STORAGE_KEY] || DEFAULT_DATA;
    nameInput.value = data.name || '';
    currentLinks = data.links || [];
    applySearch();
  });
}

function save(data) {
  chrome.storage.local.set({ [STORAGE_KEY]: data }, load);
}

function getData(cb) {
  chrome.storage.local.get(STORAGE_KEY, (result) => {
    const data = result[STORAGE_KEY] || { ...DEFAULT_DATA };
    if (!data.links) data.links = [];
    cb(data);
  });
}

function applySearch() {
  const query = (searchInput.value || '').toLowerCase().trim();
  
  if (!query) {
    renderLinks(currentLinks);
    return;
  }
  
  const filtered = currentLinks.filter(l => {
    const matchLabel = l.label ? String(l.label).toLowerCase().includes(query) : false;
    const matchUrl = l.url ? String(l.url).toLowerCase().includes(query) : false;
    return matchLabel || matchUrl;
  });
  
  renderLinks(filtered);
}

function renderLinks(links) {
  linksList.innerHTML = '';

  if (links.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    
    if (searchInput.value.trim() && currentLinks.length > 0) {
      emptyState.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <span>No links found matching "${searchInput.value}"</span>
      `;
    } else {
      emptyState.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
        </svg>
        <span>No links added yet</span>
      `;
    }
    linksList.appendChild(emptyState);
    return;
  }

  links.forEach((link) => {
    const row = document.createElement('div');
    row.className = 'link-row';

    const labelEl = document.createElement('span');
    labelEl.className = 'label';
    labelEl.textContent = link.label || 'Untitled';
    labelEl.title = link.url || '';

    const urlEl = document.createElement('span');
    urlEl.className = 'url';
    urlEl.textContent = link.url || '';
    urlEl.title = link.url || '';

    const actions = document.createElement('div');
    actions.className = 'link-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'icon-btn';
    copyBtn.title = 'Copy link';
    copyBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>`;
    copyBtn.addEventListener('click', () => copyLink(link.url, copyBtn));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'icon-btn delete-btn';
    deleteBtn.title = 'Delete';
    deleteBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      <line x1="10" y1="11" x2="10" y2="17"></line>
      <line x1="14" y1="11" x2="14" y2="17"></line>
    </svg>`;
    deleteBtn.addEventListener('click', () => deleteLink(link.id));

    actions.appendChild(copyBtn);
    actions.appendChild(deleteBtn);

    row.appendChild(labelEl);
    row.appendChild(urlEl);
    row.appendChild(actions);
    linksList.appendChild(row);
  });
}

async function copyLink(url, btn) {
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    btn.classList.add('copied');
    showToast();
    setTimeout(() => btn.classList.remove('copied'), 1500);
  } catch (err) {
    console.error('Copy failed:', err);
  }
}

function showToast() {
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), 1500);
}

function deleteLink(id) {
  getData((data) => {
    data.links = data.links.filter((l) => l.id !== id);
    save(data);
  });
}

function showAddForm() {
  addForm.classList.remove('hidden');
  addBtn.classList.add('hidden');
  labelInput.value = '';
  urlInput.value = '';
  labelInput.focus();
}

function hideAddForm() {
  addForm.classList.add('hidden');
  addBtn.classList.remove('hidden');
}

function addLink() {
  const label = labelInput.value.trim();
  const url = urlInput.value.trim();
  if (!url) {
    urlInput.focus();
    return;
  }

  getData((data) => {
    let fallbackLabel = 'Link';
    try { fallbackLabel = new URL(url).hostname; } catch (_) {}
    data.links.push({
      id: crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}`,
      label: label || fallbackLabel,
      url,
    });
    save(data);
    hideAddForm();
    
    // Clear search when adding new link to ensure it's visible
    if (searchInput.value) {
      searchInput.value = '';
    }
  });
}

nameInput.addEventListener('blur', () => {
  getData((data) => {
    data.name = nameInput.value.trim();
    save(data);
  });
});

searchInput.addEventListener('input', applySearch);

searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const query = searchInput.value.toLowerCase().trim();
    if (!query) return;
    
    // If there is at least one result, copy the first one when hitting Enter
    const firstCopyBtn = linksList.querySelector('.link-row .icon-btn');
    if (firstCopyBtn) {
      firstCopyBtn.click();
    }
  }
});

addBtn.addEventListener('click', showAddForm);

cancelBtn.addEventListener('click', hideAddForm);

saveBtn.addEventListener('click', addLink);

addForm.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addLink();
  if (e.key === 'Escape') hideAddForm();
});

load();