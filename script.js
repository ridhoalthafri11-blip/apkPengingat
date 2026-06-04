/* ============================================
   TaskFlow - Premium Todo List Application
   ============================================ */

// --- DOM Elements ---
const taskForm = document.getElementById('taskForm');
const taskName = document.getElementById('taskName');
const taskDate = document.getElementById('taskDate');
const taskTime = document.getElementById('taskTime');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const filterSelect = document.getElementById('filterSelect');
const toastContainer = document.getElementById('toastContainer');

const statTotal = document.getElementById('statTotal');
const statPending = document.getElementById('statPending');
const statCompleted = document.getElementById('statCompleted');
const statCancelled = document.getElementById('statCancelled');

// --- State ---
let tasks = [];
let currentFilter = 'all';
let searchQuery = '';

// --- Load from localStorage ---
function loadTasks() {
  const stored = localStorage.getItem('taskflow_tasks');
  if (stored) {
    try {
      tasks = JSON.parse(stored);
    } catch {
      tasks = [];
    }
  }
}

// --- Save to localStorage ---
function saveTasks() {
  localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

// --- Format Date ---
function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatTime(timeStr) {
  if (!timeStr) return '--:--';
  const [h, m] = timeStr.split(':');
  return `${h}:${m}`;
}

function getNow() {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${h}:${m}`;
}

// --- Set today's date as min for deadline ---
function setMinDate() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  taskDate.setAttribute('min', `${y}-${m}-${d}`);
}

// --- Default values for form ---
function setDefaultFormValues() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  taskDate.value = `${y}-${m}-${d}`;
  taskTime.value = '23:59';
}

// --- Toast Notification ---
function showToast(message, type) {
  const toast = document.createElement('div');
  toast.className = 'toast' + (type ? ` toast-${type}` : '');
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 300);
  }, 2500);
}

// --- Add Task ---
function addTask(name, deadlineDate, deadlineTime) {
  const task = {
    id: Date.now() + Math.random(),
    name: name.trim(),
    createdAt: getNow(),
    deadlineDate: formatDate(deadlineDate),
    deadlineTime: formatTime(deadlineTime),
    deadlineRaw: deadlineDate,
    status: 'pending'
  };
  tasks.unshift(task);
  saveTasks();
  render();
  showToast('Tugas berhasil ditambahkan');
}

// --- Delete Task ---
function deleteTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const confirmed = confirm('Yakin ingin menghapus tugas ini?');
  if (!confirmed) return;

  const card = document.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.classList.add('removing');
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      render();
      showToast('Tugas berhasil dihapus');
    }, 350);
  } else {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
    showToast('Tugas berhasil dihapus');
  }
}

// --- Complete Task ---
function completeTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.status = 'completed';
  saveTasks();
  render();
  showToast('Tugas selesai!');
}

// --- Cancel Task ---
function cancelTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.status = 'cancelled';
  saveTasks();
  render();
  showToast('Tugas dibatalkan');
}

// --- Render Tasks ---
function render() {
  const filtered = getFilteredTasks();
  renderTaskList(filtered);
  updateStats();
  toggleEmptyState(filtered.length === 0);
}

function getFilteredTasks() {
  let result = [...tasks];

  if (currentFilter !== 'all') {
    result = result.filter(t => t.status === currentFilter);
  }

  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    result = result.filter(t => t.name.toLowerCase().includes(q));
  }

  return result;
}

function renderTaskList(filtered) {
  taskList.innerHTML = '';

  filtered.forEach((task, index) => {
    const card = document.createElement('div');
    card.className = `task-card ${task.status}`;
    card.setAttribute('data-id', task.id);
    card.style.animationDelay = `${index * 0.05}s`;

    const statusLabel = task.status === 'pending' ? 'Pending'
      : task.status === 'completed' ? 'Selesai'
      : 'Dibatalkan';

    const badgeClass = task.status === 'pending' ? 'badge-pending'
      : task.status === 'completed' ? 'badge-completed'
      : 'badge-cancelled';

    const checkMark = task.status === 'completed' ? '<span class="task-check">&#10004;</span>' : '';
    const canAct = task.status === 'pending';

    card.innerHTML =
      `<div class="task-header">
        <div class="task-title">
          <span class="task-title-icon">&#128204;</span>
          ${checkMark}
          <span class="task-title-text">${escapeHtml(task.name)}</span>
        </div>
        <span class="task-badge ${badgeClass}">${statusLabel}</span>
      </div>
      <div class="task-body">
        <div class="task-meta">
          <strong>Dibuat</strong>
          ${task.createdAt}
        </div>
        <div class="task-meta">
          <strong>Deadline</strong>
          ${task.deadlineDate} ${task.deadlineTime}
        </div>
      </div>
      <div class="task-actions">
        ${canAct
          ? `<button class="btn btn-sm btn-success" onclick="completeTask(${task.id})">Selesai</button>
             <button class="btn btn-sm btn-warning" onclick="cancelTask(${task.id})">Cancel</button>`
          : ''
        }
        <button class="btn btn-sm btn-danger" onclick="deleteTask(${task.id})">Hapus</button>
      </div>`;

    taskList.appendChild(card);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// --- Update Statistics ---
function updateStats() {
  const total = tasks.length;
  const pending = tasks.filter(t => t.status === 'pending').length;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const cancelled = tasks.filter(t => t.status === 'cancelled').length;

  animateNumber(statTotal, total);
  animateNumber(statPending, pending);
  animateNumber(statCompleted, completed);
  animateNumber(statCancelled, cancelled);
}

function animateNumber(el, target) {
  const current = parseInt(el.textContent) || 0;
  if (current === target) return;

  const diff = target - current;
  const step = diff > 0 ? 1 : -1;
  const duration = 250;
  const interval = Math.max(Math.floor(duration / Math.abs(diff)), 8);

  let count = current;
  const timer = setInterval(() => {
    count += step;
    el.textContent = count;
    if (count === target) clearInterval(timer);
  }, interval);
}

// --- Toggle Empty State ---
function toggleEmptyState(isEmpty) {
  emptyState.style.display = isEmpty ? 'flex' : 'none';
  taskList.style.display = isEmpty ? 'none' : 'flex';
}

// --- Event: Form Submit ---
taskForm.addEventListener('submit', function(e) {
  e.preventDefault();

  const name = taskName.value.trim();
  const date = taskDate.value;
  const time = taskTime.value;

  if (!name) {
    taskName.focus();
    return;
  }

  if (!date) {
    taskDate.focus();
    return;
  }

  if (!time) {
    taskTime.focus();
    return;
  }

  addTask(name, date, time);
  taskForm.reset();
  setDefaultFormValues();
  taskName.focus();
});

// --- Event: Search ---
searchInput.addEventListener('input', function() {
  searchQuery = this.value;
  render();
});

// --- Event: Filter ---
filterSelect.addEventListener('change', function() {
  currentFilter = this.value;
  render();
});

// --- Keyboard shortcut: Escape to clear search ---
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape' && document.activeElement === searchInput) {
    searchInput.value = '';
    searchQuery = '';
    render();
    searchInput.blur();
  }
});

// --- Init ---
loadTasks();
setMinDate();
setDefaultFormValues();
render();
