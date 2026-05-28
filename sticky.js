const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'tasks.json');
const MAX_LEVEL = 2;

const $taskList = document.getElementById('taskList');
const $stickyDate = document.getElementById('stickyDate');
const $taskStats = document.getElementById('taskStats');
const $btnAddTask = document.getElementById('btnAddTask');

const today = new Date();
$stickyDate.textContent = today.getFullYear() + '/' +
  String(today.getMonth() + 1).padStart(2, '0') + '/' +
  String(today.getDate()).padStart(2, '0');

// ---- data ----
let tasks = [];

function defaultTasks() {
  return [
    { text: '完成首页开发', level: 0, done: false },
    { text: '修复登录 bug', level: 1, done: false },
    { text: '写周报', level: 2, done: false }
  ];
}

function loadTasks() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      if (data.date === today.toDateString() && data.tasks && data.tasks.length > 0) {
        tasks = data.tasks;
        return;
      }
    }
  } catch (_) { /* ignore */ }
  tasks = defaultTasks();
}

function saveTasks() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify({
      date: today.toDateString(),
      tasks: tasks.map(t => ({ text: t.text, level: t.level, done: t.done }))
    }, null, 2), 'utf-8');
  } catch (_) { /* ignore */ }
  updateStats();
}

function updateStats() {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  $taskStats.textContent = total > 0 ? '完成 ' + done + ' / ' + total : '';
}

function addTaskAfter(index, level) {
  const newTask = { text: '', level: level, done: false };
  const insertAt = index >= 0 ? index + 1 : tasks.length;
  tasks.splice(insertAt, 0, newTask);
  render();
  saveTasks();
  const newRow = $taskList.children[insertAt];
  if (newRow) {
    const txt = newRow.querySelector('.task-text');
    if (txt) txt.focus();
  }
}

// ---- render ----
function createRow(task, index) {
  const row = document.createElement('div');
  row.className = 'task-row level-' + task.level;
  if (task.done) row.classList.add('done');
  row.dataset.index = index;

  // indent/outdent tools
  const tools = document.createElement('span');
  tools.className = 'indent-tools';

  const btnOut = document.createElement('button');
  btnOut.className = 'indent-btn';
  btnOut.textContent = '←';
  btnOut.title = '减少缩进 (Shift+Tab)';
  btnOut.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (task.level > 0) {
      task.level--;
      render();
      saveTasks();
      refocusRow(index);
    }
  });

  const btnIn = document.createElement('button');
  btnIn.className = 'indent-btn';
  btnIn.textContent = '→';
  btnIn.title = '增加缩进 (Tab)';
  btnIn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (task.level < MAX_LEVEL) {
      task.level++;
      render();
      saveTasks();
      refocusRow(index);
    }
  });

  tools.appendChild(btnOut);
  tools.appendChild(btnIn);

  // checkbox
  const checkbox = document.createElement('span');
  checkbox.className = 'checkbox';
  checkbox.addEventListener('click', (e) => {
    e.stopPropagation();
    task.done = !task.done;
    row.classList.toggle('done', task.done);
    saveTasks();
  });

  // text
  const text = document.createElement('span');
  text.className = 'task-text';
  text.contentEditable = 'true';
  text.textContent = task.text;

  text.addEventListener('input', () => {
    task.text = text.textContent;
    saveTasks();
  });

  text.addEventListener('focus', () => {
    // remove focus from all other rows
    document.querySelectorAll('.task-row.focused').forEach(r => r.classList.remove('focused'));
    row.classList.add('focused');
  });

  text.addEventListener('blur', () => {
    setTimeout(() => {
      if (!row.contains(document.activeElement)) {
        row.classList.remove('focused');
      }
    }, 100);
    if (!text.textContent.trim() && tasks.length > 1) {
      tasks.splice(index, 1);
      render();
      saveTasks();
    }
  });

  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTaskAfter(index, task.level);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        if (task.level > 0) { task.level--; }
      } else {
        if (task.level < MAX_LEVEL) { task.level++; }
      }
      render();
      saveTasks();
      refocusRow(index);
    } else if (e.key === 'Backspace' && !text.textContent.trim() && tasks.length > 1) {
      e.preventDefault();
      const focusIdx = Math.min(index, tasks.length - 2);
      tasks.splice(index, 1);
      render();
      saveTasks();
      refocusRow(focusIdx);
    } else if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault();
      refocusRow(index - 1);
    } else if (e.key === 'ArrowDown' && index < tasks.length - 1) {
      e.preventDefault();
      refocusRow(index + 1);
    }
  });

  row.appendChild(tools);
  row.appendChild(checkbox);
  row.appendChild(text);
  return row;
}

function refocusRow(index) {
  const row = $taskList.children[index];
  if (row) {
    const txt = row.querySelector('.task-text');
    if (txt) { txt.focus(); placeCaretEnd(txt); }
  }
}

function placeCaretEnd(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

function render() {
  $taskList.innerHTML = '';
  tasks.forEach((task, i) => {
    $taskList.appendChild(createRow(task, i));
  });
  updateStats();
}

// ---- add task button ----
$btnAddTask.addEventListener('click', () => {
  addTaskAfter(tasks.length - 1, 0);
});

// click on list empty area to add
$taskList.addEventListener('click', (e) => {
  if (e.target === $taskList) {
    addTaskAfter(tasks.length - 1, 0);
  }
});

// ---- init ----
loadTasks();
render();
