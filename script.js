// ============================================================
//  FLOWA — script.js
// ============================================================

// ===== STATE =====
let state = {
  tasks: [],
  lists: [
    { id: 'personal', name: 'Personal', color: '#ff6b6b' },
    { id: 'work',     name: 'Work',     color: '#6b9eff' },
    { id: 'list1',    name: 'List 1',   color: '#f0c93a' }
  ],
  tags: [
    { id: 'tag1', name: 'Tag 1', bg: '#c8e6c9', text: '#2e7d32' },
    { id: 'tag2', name: 'Tag 2', bg: '#fce4ec', text: '#c62828' }
  ],
  stickies: [],
  currentView: 'today',
  selectedTaskId: null,
  searchQuery: ''
};

// ===== CONSTANTS =====
const LIST_COLORS  = ['#ff6b6b','#6b9eff','#f0c93a','#6bce8a','#b06bff','#ff9f6b','#6bd4ce','#f06292'];
const TAG_COLORS   = [
  { bg: '#c8e6c9', text: '#2e7d32' },
  { bg: '#fce4ec', text: '#c62828' },
  { bg: '#e3f2fd', text: '#1565c0' },
  { bg: '#fff9c4', text: '#f57f17' },
  { bg: '#f3e5f5', text: '#6a1b9a' },
  { bg: '#e0f7fa', text: '#00695c' }
];
const STICKY_COLORS = ['#fff9c4','#f3e5f5','#e0f7fa','#fce4ec','#e8f5e9','#fff3e0'];

let selListColor = LIST_COLORS[0];
let selTagColor  = 0;

// ===== INIT =====
function init() {
  loadFromStorage();
  if (!state.tasks.length) seedData();
  renderAll();

  // Close modals on backdrop click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });
}

// ===== SEED DATA =====
function seedData() {
  const today    = todayStr();
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  state.tasks = [
    { id: uid(), name: 'Research content ideas',            desc: '',                                  list: 'work',     dueDate: today,    tags: [],        subtasks: [],                                                                        completed: false, createdAt: Date.now()   },
    { id: uid(), name: 'Create a database of guest authors',desc: 'Compile authors and contact details',list: 'work',     dueDate: today,    tags: [],        subtasks: [],                                                                        completed: false, createdAt: Date.now()+1 },
    { id: uid(), name: "Renew driver's license",            desc: '',                                  list: 'personal', dueDate: today,    tags: ['tag1'],  subtasks: [{ id: uid(), name: 'Book appointment', done: false }, { id: uid(), name: 'Gather documents', done: true }], completed: false, createdAt: Date.now()+2 },
    { id: uid(), name: 'Consult accountant',                desc: '',                                  list: 'personal', dueDate: today,    tags: [],        subtasks: [{ id: uid(), name: 'Prepare receipts', done: false }],                    completed: false, createdAt: Date.now()+3 },
    { id: uid(), name: 'Print business card',               desc: '',                                  list: 'personal', dueDate: today,    tags: [],        subtasks: [],                                                                        completed: false, createdAt: Date.now()+4 },
    { id: uid(), name: 'Team sync meeting',                 desc: 'Weekly standup',                    list: 'work',     dueDate: tomorrow, tags: ['tag2'],  subtasks: [],                                                                        completed: false, createdAt: Date.now()+5 }
  ];

  state.stickies = [
    { id: uid(), text: 'Call dentist on Monday',              color: '#fff9c4' },
    { id: uid(), text: 'Buy groceries: milk, eggs, bread',    color: '#f3e5f5' },
    { id: uid(), text: 'Read chapter 5 of the design book',   color: '#e0f7fa' }
  ];

  saveToStorage();
}

// ===== STORAGE =====
function saveToStorage() {
  try { localStorage.setItem('flowa_state', JSON.stringify(state)); } catch(e) {}
}
function loadFromStorage() {
  try {
    const s = localStorage.getItem('flowa_state');
    if (s) state = { ...state, ...JSON.parse(s) };
  } catch(e) {}
}

// ===== HELPERS =====
function uid()      { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function todayStr() { return new Date().toISOString().split('T')[0]; }

function escHtml(s) {
  return (s || '')
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;');
}

function formatDate(d) {
  if (!d) return '';
  const dt    = new Date(d + 'T00:00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff  = Math.round((dt - today) / 86400000);
  if (diff === 0)  return 'Today';
  if (diff === 1)  return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function getListName(id)  { return state.lists.find(l => l.id === id)?.name  || ''; }
function getListColor(id) { return state.lists.find(l => l.id === id)?.color || '#ccc'; }
function getTag(id)       { return state.tags.find(t => t.id === id); }

// ===== FILTER TASKS =====
function getTasksForView() {
  const today = todayStr();
  let tasks   = state.tasks;

  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    return tasks.filter(t =>
      t.name.toLowerCase().includes(q) || (t.desc || '').toLowerCase().includes(q)
    );
  }

  if (state.currentView === 'today')    return tasks.filter(t => t.dueDate === today || !t.dueDate);
  if (state.currentView === 'upcoming') return tasks.filter(t => t.dueDate && t.dueDate > today);
  if (state.currentView.startsWith('list_')) {
    const lid = state.currentView.replace('list_', '');
    return tasks.filter(t => t.list === lid);
  }
  if (state.currentView.startsWith('tag_')) {
    const tid = state.currentView.replace('tag_', '');
    return tasks.filter(t => t.tags?.includes(tid));
  }
  return tasks;
}

// ============================================================
//  RENDER
// ============================================================

function renderAll() {
  renderSidebar();
  renderMain();
  renderDetail();
}

// ----- SIDEBAR -----
function renderSidebar() {
  const today = todayStr();
  document.getElementById('upcomingCount').textContent = state.tasks.filter(t => t.dueDate && t.dueDate > today).length;
  document.getElementById('todayCount').textContent    = state.tasks.filter(t => t.dueDate === today || !t.dueDate).length;
  document.getElementById('stickyCount').textContent   = state.stickies.length;

  // Lists nav
  document.getElementById('listsNav').innerHTML = state.lists.map(list => {
    const count  = state.tasks.filter(t => t.list === list.id).length;
    const active = state.currentView === 'list_' + list.id;
    return `<div class="nav-item ${active ? 'active' : ''}" onclick="setView('list_${list.id}')">
      <span class="list-dot" style="background:${list.color}"></span>
      <span class="nav-label">${escHtml(list.name)}</span>
      <span class="nav-count">${count}</span>
    </div>`;
  }).join('');

  // Tags nav
  document.getElementById('tagsNav').innerHTML =
    state.tags.map(tag =>
      `<span class="tag-pill" style="background:${tag.bg};color:${tag.text}" onclick="setView('tag_${tag.id}')">${escHtml(tag.name)}</span>`
    ).join('') +
    `<button class="add-tag-btn" onclick="openAddTagModal()">+ Add Tag</button>`;

  // Active highlight
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  if (state.currentView === 'today') document.getElementById('nav-today')?.classList.add('active');
}

// ----- MAIN -----
function renderMain() {
  const tasks = getTasksForView();

  const titleMap = { today: 'Today', upcoming: 'Upcoming', calendar: 'Calendar', sticky: 'Sticky Wall' };
  let title = titleMap[state.currentView] || '';
  if (state.currentView.startsWith('list_')) title = getListName(state.currentView.replace('list_', ''));
  if (state.currentView.startsWith('tag_'))  title = getTag(state.currentView.replace('tag_', ''))?.name || 'Tag';
  if (state.searchQuery) title = 'Search';

  document.getElementById('mainTitle').textContent = title;
  document.getElementById('mainBadge').textContent  = tasks.length;

  const addBtn  = document.getElementById('addTaskBtn');
  const taskList = document.getElementById('taskList');

  // Sticky Wall view
  if (state.currentView === 'sticky') {
    addBtn.style.display = 'none';
    renderStickyWall(taskList);
    return;
  }
  addBtn.style.display = 'flex';

  // Empty state
  if (!tasks.length) {
    taskList.innerHTML = `<div class="no-tasks">
      <div class="no-tasks-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
      </div>
      <p>No tasks here.<br>Add one to get started!</p>
    </div>`;
    return;
  }

  // Task list
  taskList.innerHTML = tasks.map((task, i) => {
    const list = state.lists.find(l => l.id === task.list);
    let metaHtml = '';

    if (task.dueDate) {
      metaHtml += `<span class="task-meta-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8"  y1="2" x2="8"  y2="6"/>
          <line x1="3"  y1="10" x2="21" y2="10"/>
        </svg>
        ${formatDate(task.dueDate)}
      </span>`;
    }
    if (task.subtasks?.length) {
      metaHtml += `<span class="task-meta-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="9 11 12 14 22 4"/>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
        ${task.subtasks.length} Subtasks
      </span>`;
    }
    if (list) {
      metaHtml += `<span class="task-meta-item">
        <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${list.color}"></span>
        ${escHtml(list.name)}
      </span>`;
    }
    task.tags?.forEach(tid => {
      const tag = getTag(tid);
      if (tag) metaHtml += `<span class="task-tag" style="background:${tag.bg};color:${tag.text}">${escHtml(tag.name)}</span>`;
    });

    return `<div class="task-item ${task.id === state.selectedTaskId ? 'selected' : ''} ${task.completed ? 'completed' : ''}"
      onclick="selectTask('${task.id}')" style="animation-delay:${i * 0.04}s">
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleTask(event,'${task.id}')">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </div>
      <div class="task-content">
        <div class="task-name">${escHtml(task.name)}</div>
        ${metaHtml ? `<div class="task-meta">${metaHtml}</div>` : ''}
      </div>
      <svg class="task-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </div>`;
  }).join('');
}

// ----- STICKY WALL -----
function renderStickyWall(container) {
  container.innerHTML = `<div class="sticky-wall">
    ${state.stickies.map(s => `
      <div class="sticky-note" style="background:${s.color}">
        <button class="sticky-note-del" onclick="deleteSticky('${s.id}')">✕</button>
        <textarea oninput="updateSticky('${s.id}', this.value)">${escHtml(s.text)}</textarea>
      </div>`).join('')}
    <button class="add-sticky-btn" onclick="addSticky()">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <line x1="12" y1="5" x2="12" y2="19"/>
        <line x1="5"  y1="12" x2="19" y2="12"/>
      </svg>
      Add Note
    </button>
  </div>`;
}

// ----- DETAIL PANEL -----
function renderDetail() {
  const emptyDetail   = document.getElementById('emptyDetail');
  const detailContent = document.getElementById('detailContent');
  const task = state.tasks.find(t => t.id === state.selectedTaskId);

  if (!task) {
    emptyDetail.style.display   = 'flex';
    detailContent.style.display = 'none';
    return;
  }

  emptyDetail.style.display   = 'none';
  detailContent.style.display = 'flex';

  document.getElementById('detailTitle').value = task.name;
  document.getElementById('detailDesc').value  = task.desc   || '';
  document.getElementById('detailDate').value  = task.dueDate || '';

  document.getElementById('detailList').innerHTML = state.lists.map(l =>
    `<option value="${l.id}" ${task.list === l.id ? 'selected' : ''}>${escHtml(l.name)}</option>`
  ).join('');

  document.getElementById('detailTags').innerHTML =
    state.tags.map(tag => {
      const active = task.tags?.includes(tag.id);
      return `<span class="tag-pill"
        style="background:${active ? tag.bg : '#f0f2f0'};color:${active ? tag.text : '#999'};border:1.5px solid ${active ? tag.bg : '#ddd'};cursor:pointer"
        onclick="toggleTag('${tag.id}')">${escHtml(tag.name)}</span>`;
    }).join('') +
    `<button class="add-tag-btn" onclick="openAddTagModal()">+ Tag</button>`;

  document.getElementById('subtasksList').innerHTML = (task.subtasks || []).map(s => `
    <div class="subtask-item">
      <div class="subtask-check ${s.done ? 'checked' : ''}" onclick="toggleSubtask('${s.id}')">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </div>
      <input class="subtask-name ${s.done ? 'done' : ''}" value="${escHtml(s.name)}"
        oninput="updateSubtaskName('${s.id}', this.value)" placeholder="Subtask…">
      <button class="subtask-del" onclick="deleteSubtask('${s.id}')">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="18" y1="6"  x2="6"  y2="18"/>
          <line x1="6"  y1="6"  x2="18" y2="18"/>
        </svg>
      </button>
    </div>`).join('');
}

// ============================================================
//  ACTIONS — Navigation
// ============================================================

function setView(view) {
  state.currentView   = view;
  state.selectedTaskId = null;
  state.searchQuery    = '';
  document.getElementById('searchInput').value = '';
  renderAll();
}

function handleSearch(q) {
  state.searchQuery  = q.trim();
  state.currentView  = state.searchQuery ? 'search' : 'today';
  renderMain();
}

// ============================================================
//  ACTIONS — Tasks
// ============================================================

function selectTask(id) {
  state.selectedTaskId = id;
  renderMain();
  renderDetail();
}

function toggleTask(e, id) {
  e.stopPropagation();
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveToStorage();
  renderMain();
  showToast(task.completed ? 'Task completed! 🎉' : 'Task reopened', task.completed ? 'success' : 'default');
}

function deleteTask() {
  if (!state.selectedTaskId) return;
  state.tasks = state.tasks.filter(t => t.id !== state.selectedTaskId);
  state.selectedTaskId = null;
  saveToStorage();
  renderAll();
  showToast('Task deleted', 'default');
}

function saveTask() {
  if (!state.selectedTaskId) return;
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  if (!task) return;
  task.name    = document.getElementById('detailTitle').value.trim() || task.name;
  task.desc    = document.getElementById('detailDesc').value;
  task.dueDate = document.getElementById('detailDate').value;
  task.list    = document.getElementById('detailList').value;
  saveToStorage();
  renderMain();
  showToast('Changes saved ✓', 'success');
}

function updateTaskField(field, value) {
  if (!state.selectedTaskId) return;
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  if (task) { task[field] = value; saveToStorage(); }
}

function toggleTag(tagId) {
  if (!state.selectedTaskId) return;
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  if (!task) return;
  if (!task.tags) task.tags = [];
  const idx = task.tags.indexOf(tagId);
  if (idx > -1) task.tags.splice(idx, 1);
  else          task.tags.push(tagId);
  saveToStorage();
  renderDetail();
  renderMain();
}

// ============================================================
//  ACTIONS — Subtasks
// ============================================================

function addSubtask() {
  if (!state.selectedTaskId) return;
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  if (!task) return;
  if (!task.subtasks) task.subtasks = [];
  task.subtasks.push({ id: uid(), name: '', done: false });
  saveToStorage();
  renderDetail();
  setTimeout(() => {
    const inputs = document.querySelectorAll('.subtask-name');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }, 50);
}

function toggleSubtask(sid) {
  if (!state.selectedTaskId) return;
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  const sub  = task?.subtasks?.find(s => s.id === sid);
  if (sub) { sub.done = !sub.done; saveToStorage(); renderDetail(); renderMain(); }
}

function updateSubtaskName(sid, val) {
  if (!state.selectedTaskId) return;
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  const sub  = task?.subtasks?.find(s => s.id === sid);
  if (sub) { sub.name = val; saveToStorage(); }
}

function deleteSubtask(sid) {
  if (!state.selectedTaskId) return;
  const task = state.tasks.find(t => t.id === state.selectedTaskId);
  if (!task) return;
  task.subtasks = task.subtasks.filter(s => s.id !== sid);
  saveToStorage();
  renderDetail();
}

// ============================================================
//  ACTIONS — Inline Add Task
// ============================================================

function showInlineAdd() {
  if (document.getElementById('inlineAddRow')) return;
  const row = document.createElement('div');
  row.className = 'inline-add-row';
  row.id        = 'inlineAddRow';
  row.innerHTML = `
    <div class="task-checkbox" style="border-color:#b5c9b8"></div>
    <input class="inline-add-input" id="inlineAddInput" placeholder="Task name…" maxlength="200"
      onkeydown="handleInlineKey(event)">
    <button class="inline-confirm-btn" onclick="confirmInlineAdd()">Add</button>
    <button class="inline-cancel-btn"  onclick="cancelInlineAdd()">Cancel</button>
  `;
  const tl = document.getElementById('taskList');
  tl.insertBefore(row, tl.firstChild);
  document.getElementById('inlineAddInput').focus();
}

function handleInlineKey(e) {
  if (e.key === 'Enter')  confirmInlineAdd();
  if (e.key === 'Escape') cancelInlineAdd();
}

function confirmInlineAdd() {
  const val = document.getElementById('inlineAddInput')?.value?.trim();
  if (!val) { cancelInlineAdd(); return; }
  const defaultList = state.currentView.startsWith('list_')
    ? state.currentView.replace('list_', '')
    : (state.lists[0]?.id || 'personal');
  const task = {
    id: uid(), name: val, desc: '', list: defaultList,
    dueDate: todayStr(), tags: [], subtasks: [],
    completed: false, createdAt: Date.now()
  };
  state.tasks.push(task);
  saveToStorage();
  cancelInlineAdd();
  renderAll();
  selectTask(task.id);
  showToast('Task added!', 'success');
}

function cancelInlineAdd() {
  document.getElementById('inlineAddRow')?.remove();
}

// ============================================================
//  ACTIONS — Lists Modal
// ============================================================

function openAddListModal() {
  selListColor = LIST_COLORS[0];
  document.getElementById('newListName').value = '';
  document.getElementById('listColorPicker').innerHTML = LIST_COLORS.map((c, i) =>
    `<div class="color-dot-btn ${i === 0 ? 'selected' : ''}" style="background:${c}"
      onclick="selectListColor(this,'${c}')"></div>`
  ).join('');
  document.getElementById('addListModal').classList.add('open');
  setTimeout(() => document.getElementById('newListName').focus(), 100);
}

function selectListColor(el, color) {
  selListColor = color;
  document.querySelectorAll('#listColorPicker .color-dot-btn').forEach(d => d.classList.remove('selected'));
  el.classList.add('selected');
}

function confirmAddList() {
  const name = document.getElementById('newListName').value.trim();
  if (!name) return;
  state.lists.push({ id: 'list_' + uid(), name, color: selListColor });
  saveToStorage();
  closeModal('addListModal');
  renderAll();
  showToast('List created!', 'success');
}

// ============================================================
//  ACTIONS — Tags Modal
// ============================================================

function openAddTagModal() {
  selTagColor = 0;
  document.getElementById('newTagName').value = '';
  document.getElementById('tagColorPicker').innerHTML = TAG_COLORS.map((c, i) =>
    `<div class="color-dot-btn ${i === 0 ? 'selected' : ''}" style="background:${c.bg};border-color:${c.text}"
      onclick="selectTagColor(this,${i})"></div>`
  ).join('');
  document.getElementById('addTagModal').classList.add('open');
  setTimeout(() => document.getElementById('newTagName').focus(), 100);
}

function selectTagColor(el, idx) {
  selTagColor = idx;
  document.querySelectorAll('#tagColorPicker .color-dot-btn').forEach(d => d.classList.remove('selected'));
  el.classList.add('selected');
}

function confirmAddTag() {
  const name  = document.getElementById('newTagName').value.trim();
  if (!name) return;
  const color = TAG_COLORS[selTagColor];
  state.tags.push({ id: 'tag_' + uid(), name, bg: color.bg, text: color.text });
  saveToStorage();
  closeModal('addTagModal');
  renderAll();
  showToast('Tag created!', 'success');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// ============================================================
//  ACTIONS — Sticky Notes
// ============================================================

function addSticky() {
  state.stickies.push({
    id: uid(),
    text: '',
    color: STICKY_COLORS[state.stickies.length % STICKY_COLORS.length]
  });
  saveToStorage();
  renderMain();
}

function deleteSticky(id) {
  state.stickies = state.stickies.filter(s => s.id !== id);
  saveToStorage();
  renderMain();
}

function updateSticky(id, val) {
  const s = state.stickies.find(s => s.id === id);
  if (s) { s.text = val; saveToStorage(); }
}

// ============================================================
//  UI — Toast
// ============================================================

function showToast(msg, type = 'default') {
  const container = document.getElementById('toastContainer');
  const toast     = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

// ============================================================
//  START
// ============================================================
init();
