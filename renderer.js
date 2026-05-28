const { Notification, ipcRenderer } = require('electron');

// ---- state ----
const DURATIONS = { work: 25 * 60, shortBreak: 5 * 60, longBreak: 15 * 60 };
const CIRCUMFERENCE = 2 * Math.PI * 90; // ~565.48

let mode = 'work';
let totalSeconds = DURATIONS.work;
let remaining = totalSeconds;
let timerId = null;
let todayCount = 0;
let sessionCount = 0;

// ---- DOM ----
const $timer = document.getElementById('timer');
const $timerLabel = document.getElementById('timerLabel');
const $btnStart = document.getElementById('btnStart');
const $btnPause = document.getElementById('btnPause');
const $btnReset = document.getElementById('btnReset');
const $btnSticky = document.getElementById('btnSticky');
const $todayCount = document.getElementById('todayCount');
const $sessionCount = document.getElementById('sessionCount');
const $ring = document.querySelector('.ring-progress');
const $modeBtns = document.querySelectorAll('.mode-btn');

// ---- helpers ----
function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
}

function updateDisplay() {
  $timer.textContent = formatTime(remaining);
  const progress = remaining / totalSeconds;
  $ring.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress);
}

const LABELS = { work: '专注', shortBreak: '短休', longBreak: '长休' };

function setMode(newMode) {
  mode = newMode;
  totalSeconds = DURATIONS[mode];
  remaining = totalSeconds;
  stopTimer();
  updateDisplay();
  updateButtons();
  $timerLabel.textContent = LABELS[mode];

  $modeBtns.forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });

  document.body.classList.toggle('break', mode !== 'work');
}

function updateButtons() {
  if (timerId) {
    $btnStart.style.display = 'none';
    $btnPause.style.display = '';
  } else {
    $btnStart.style.display = '';
    $btnPause.style.display = 'none';
  }
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  document.body.classList.remove('running');
  updateButtons();
}

function notify(title, body) {
  const n = new Notification({ title, body, silent: false });
  n.show();
}

// ---- tick ----
function tick() {
  remaining--;
  updateDisplay();

  if (remaining <= 0) {
    finishTimer();
  }
}

function startTimer() {
  if (timerId) return;
  if (remaining <= 0) remaining = totalSeconds;

  timerId = setInterval(tick, 1000);
  document.body.classList.add('running');
  updateButtons();
}

function pauseTimer() {
  stopTimer();
}

function resetTimer() {
  stopTimer();
  remaining = totalSeconds;
  updateDisplay();
}

function finishTimer() {
  stopTimer();
  remaining = 0;
  updateDisplay();

  if (mode === 'work') {
    todayCount++;
    sessionCount++;
    $todayCount.textContent = todayCount;
    $sessionCount.textContent = sessionCount;
    notify('🍅 时间到！', '一个番茄已完成，休息一下吧～');

    if (sessionCount >= 4) {
      setMode('longBreak');
      sessionCount = 0;
      $sessionCount.textContent = sessionCount;
    } else {
      setMode('shortBreak');
    }
  } else {
    notify('休息结束', '休息时间结束，开始下一个番茄吧！');
    setMode('work');
  }
}

// ---- events ----
$btnStart.addEventListener('click', startTimer);
$btnPause.addEventListener('click', pauseTimer);
$btnReset.addEventListener('click', resetTimer);

$modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    setMode(btn.dataset.mode);
  });
});

// sticky note toggle
$btnSticky.addEventListener('click', () => {
  ipcRenderer.send('toggle-sticky');
});

// keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    timerId ? pauseTimer() : startTimer();
  } else if (e.code === 'KeyR') {
    resetTimer();
  } else if (e.code === 'KeyT') {
    ipcRenderer.send('toggle-sticky');
  }
});

// ---- init ----
setMode('work');
