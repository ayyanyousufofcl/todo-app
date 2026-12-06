const STORAGE_KEY = 'caviar.tasks';

const icons = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
  remove: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14"/><path d="M10 11v6M14 11v6"/><path d="M7 7l1 12h8l1-12"/><path d="M9 7V4h6v3"/></svg>'
};

const emptyMessages = {
  all: 'No tasks yet. Add your first one above.',
  active: 'Nothing open. You are all caught up.',
  done: 'No completed tasks yet.'
};

const composer = document.getElementById('composer');
const taskInput = document.getElementById('taskInput');
const filtersNav = document.getElementById('filters');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const summary = document.getElementById('summary');
const clearDone = document.getElementById('clearDone');

let tasks = load();
let filter = 'all';
let editingId = null;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    return;
  }
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return String(Date.now()) + Math.random().toString(16).slice(2);
}

function addTask(text) {
  tasks.unshift({ id: createId(), text, done: false });
  save();
  render();
}

function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  task.done = !task.done;
  save();
  render();
}

function updateTask(id, text) {
  const task = tasks.find((item) => item.id === id);
  if (task && text) task.text = text;
  editingId = null;
  save();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((item) => item.id !== id);
  if (editingId === id) editingId = null;
  save();
  render();
}

function clearCompleted() {
  tasks = tasks.filter((item) => !item.done);
  save();
  render();
}

function visibleTasks() {
  if (filter === 'active') return tasks.filter((item) => !item.done);
  if (filter === 'done') return tasks.filter((item) => item.done);
  return tasks;
}

function createIconButton(className, label, icon, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = icon;
  button.addEventListener('click', onClick);
  return button;
}

function createEditor(task) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'edit-input';
  input.value = task.text;
  input.maxLength = 140;
  input.setAttribute('aria-label', 'Edit task');

  let settled = false;
  const finish = (action) => {
    if (settled) return;
    settled = true;
    action();
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      finish(() => updateTask(task.id, input.value.trim()));
    } else if (event.key === 'Escape') {
      finish(() => {
        editingId = null;
        render();
      });
    }
  });

  input.addEventListener('blur', () => {
    finish(() => updateTask(task.id, input.value.trim()));
  });

  return input;
}

function createItem(task) {
  const item = document.createElement('li');
  item.className = task.done ? 'item is-done' : 'item';

  const check = document.createElement('button');
  check.type = 'button';
  check.className = 'check';
  check.setAttribute('role', 'checkbox');
  check.setAttribute('aria-checked', String(task.done));
  check.setAttribute('aria-label', task.done ? 'Mark as open' : 'Mark as done');
  check.innerHTML = icons.check;
  check.addEventListener('click', () => toggleTask(task.id));
  item.appendChild(check);

  if (editingId === task.id) {
    item.appendChild(createEditor(task));
  } else {
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = task.text;
    label.addEventListener('dblclick', () => {
      editingId = task.id;
      render();
    });
    item.appendChild(label);

    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.appendChild(
      createIconButton('icon', 'Edit task', icons.edit, () => {
        editingId = task.id;
        render();
      })
    );
    actions.appendChild(
      createIconButton('icon', 'Delete task', icons.remove, () => deleteTask(task.id))
    );
    item.appendChild(actions);
  }

  return item;
}

function render() {
  const visible = visibleTasks();
  taskList.replaceChildren(...visible.map(createItem));

  const doneCount = tasks.filter((item) => item.done).length;
  const openCount = tasks.length - doneCount;

  summary.textContent = tasks.length ? openCount + ' open, ' + doneCount + ' done' : '';
  clearDone.disabled = doneCount === 0;

  emptyState.hidden = visible.length > 0;
  emptyState.textContent = emptyMessages[filter];

  filtersNav.querySelectorAll('button').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.filter === filter);
  });

  const editor = taskList.querySelector('.edit-input');
  if (editor) {
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
  }
}

composer.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  addTask(text);
  taskInput.value = '';
  taskInput.focus();
});

filtersNav.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  render();
});

clearDone.addEventListener('click', clearCompleted);

render();
