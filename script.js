// =====================================================
// 나의 플래너 - script.js
// =====================================================


// ===== 1. 공통 도구 =====

// 📆 날짜 → "2026-12-04" 글자로
function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// 📆 "2026-12-04" → "12월 4일 (금)"
function formatDateKorean(key) {
  const parts = key.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return (date.getMonth() + 1) + "월 " + date.getDate() + "일 (" + days[date.getDay()] + ")";
}

// 💾 서랍에서 꺼내기 / 넣기
function load(name, emptyValue) {
  return JSON.parse(localStorage.getItem(name)) || emptyValue;
}

function save(name, value) {
  localStorage.setItem(name, JSON.stringify(value));
}


// ===== 2. 장부 (모든 페이지가 같이 보는 데이터) =====

let tasks = load("tasks", []);                 // 할 일
let events = load("events", []);               // 일정 (시간 있는 약속)
let routines = load("routines", []);           // 루틴 목록
let routineChecks = load("routineChecks", {}); // 루틴 출석부
let memos = load("memos", []);                 // 메모
let journals = load("journals", {});           // 일기 { "2026-12-05": {...}, ... }

// 🔄 장부가 바뀌면: 저장하고 → 모든 칠판 다시 그리기
//    (이 함수 덕분에 달력에서 고쳐도 투두에, 투두에서 고쳐도 달력에 바로 반영돼요)
function refreshAll() {
  save("tasks", tasks);
  save("events", events);
  save("routines", routines);
  save("routineChecks", routineChecks);
  save("memos", memos);
  save("journals", journals);

  renderTodos();
  renderRoutines();
  renderMemos();
  renderJournalHistory();
  renderCalendarItems();
  renderDayPanel();
}


// ===== 3. 할 일 / 일정 다루는 기능 (여러 페이지에서 같이 써요) =====

function addTask(title, date) {
  tasks.push({ id: Date.now(), title: title, done: false, date: date });
  refreshAll();
}

function toggleTask(id) {
  tasks.forEach(function (task) {
    if (task.id === id) task.done = !task.done;
  });
  refreshAll();
}

function deleteTask(id) {
  tasks = tasks.filter(function (task) { return task.id !== id; });
  refreshAll();
}

function addEvent(date, time, title) {
  events.push({ id: Date.now(), date: date, time: time, title: title });
  refreshAll();
}

function deleteEvent(id) {
  events = events.filter(function (ev) { return ev.id !== id; });
  refreshAll();
}

// 특정 날짜의 일정 (시간순 정렬, 시간 없는 "종일"이 맨 위)
function getEventsOn(dateKey) {
  return events
    .filter(function (ev) { return ev.date === dateKey; })
    .sort(function (a, b) { return a.time.localeCompare(b.time); });
}

// 특정 날짜의 할 일
function getTasksOn(dateKey) {
  return tasks.filter(function (task) { return task.date === dateKey; });
}

// 특정 날짜의 메모
function getMemosOn(dateKey) {
  return memos.filter(function (memo) { return memo.date === dateKey; });
}

function addMemo(content, date) {
  memos.push({ id: Date.now(), content: content, date: date, createdAt: Date.now() });
  refreshAll();
}

function deleteMemo(id) {
  memos = memos.filter(function (memo) { return memo.id !== id; });
  refreshAll();
}


// ===== 4. 메뉴로 페이지 바꾸기 =====

const buttons = document.querySelectorAll("nav button");

function showPage(pageName) {
  document.querySelectorAll(".page").forEach(function (page) {
    page.classList.remove("active");
  });
  buttons.forEach(function (button) {
    button.classList.remove("active");
  });
  document.getElementById(pageName).classList.add("active");
  document.querySelector('nav button[data-page="' + pageName + '"]').classList.add("active");
}

buttons.forEach(function (button) {
  button.addEventListener("click", function () {
    showPage(button.dataset.page);
  });
});


// ===== 5. 투두 페이지 - 할 일 =====

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoList = document.getElementById("todo-list");

function renderTodos() {
  todoList.innerHTML = "";

  tasks.forEach(function (task) {
    const li = document.createElement("li");
    if (task.done) li.classList.add("done");

    const handle = document.createElement("span");
    handle.textContent = "⠿";
    handle.className = "drag-handle";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", function () {
      toggleTask(task.id);
    });

    const span = document.createElement("span");
    span.textContent = task.title;

    li.appendChild(handle);
    li.appendChild(checkbox);
    li.appendChild(span);

    // 날짜가 있는 할 일이면 날짜 표시 (예: 12/4)
    if (task.date) {
      const parts = task.date.split("-");
      const badge = document.createElement("span");
      badge.className = "date-badge";
      badge.textContent = Number(parts[1]) + "/" + Number(parts[2]);
      li.appendChild(badge);
    }

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "삭제";
    deleteButton.className = "delete-button";
    deleteButton.addEventListener("click", function () {
      deleteTask(task.id);
    });
    li.appendChild(deleteButton);

    todoList.appendChild(li);
  });
}

todoForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const title = todoInput.value.trim();
  if (title === "") return;
  todoInput.value = "";
  addTask(title, null);   // 투두에서 넣은 건 날짜 없음
});

// ↕️ 드래그로 순서 바꾸기
Sortable.create(todoList, {
  handle: ".drag-handle",
  animation: 150,
  ghostClass: "drag-ghost",
  onEnd: function (event) {
    const moved = tasks.splice(event.oldIndex, 1)[0];
    tasks.splice(event.newIndex, 0, moved);
    refreshAll();
  }
});


// ===== 6. 투두 페이지 - 데일리 루틴 =====

const routineForm = document.getElementById("routine-form");
const routineInput = document.getElementById("routine-input");
const routineList = document.getElementById("routine-list");
const routineProgressText = document.getElementById("routine-progress-text");
const routineProgressBar = document.getElementById("routine-progress-bar");

function renderRoutines() {
  const todayKey = getDateKey(new Date());
  const checkedIds = routineChecks[todayKey] || [];

  routineList.innerHTML = "";

  routines.forEach(function (routine) {
    const isDone = checkedIds.includes(routine.id);

    const li = document.createElement("li");
    if (isDone) li.classList.add("done");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = isDone;
    checkbox.addEventListener("change", function () {
      toggleRoutine(routine.id);
    });

    const span = document.createElement("span");
    span.textContent = routine.title;

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "삭제";
    deleteButton.className = "delete-button";
    deleteButton.addEventListener("click", function () {
      deleteRoutine(routine.id);
    });

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(deleteButton);
    routineList.appendChild(li);
  });

  const total = routines.length;
  const doneCount = routines.filter(function (routine) {
    return checkedIds.includes(routine.id);
  }).length;
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  routineProgressText.textContent = "오늘 " + doneCount + " / " + total + " 완료 (" + percent + "%)";
  routineProgressBar.style.width = percent + "%";
}

function toggleRoutine(id) {
  const todayKey = getDateKey(new Date());
  const checkedIds = routineChecks[todayKey] || [];

  if (checkedIds.includes(id)) {
    routineChecks[todayKey] = checkedIds.filter(function (checkedId) {
      return checkedId !== id;
    });
  } else {
    checkedIds.push(id);
    routineChecks[todayKey] = checkedIds;
  }
  refreshAll();
}

function deleteRoutine(id) {
  routines = routines.filter(function (routine) { return routine.id !== id; });
  refreshAll();
}

routineForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const title = routineInput.value.trim();
  if (title === "") return;
  routines.push({ id: Date.now(), title: title });
  routineInput.value = "";
  refreshAll();
});


// ===== 7. 달력 페이지 =====

const calendarScroll = document.getElementById("calendar-scroll");
const calendarGrid = document.getElementById("calendar-grid");
const calendarTitle = document.getElementById("calendar-title");
const calendarTodayButton = document.getElementById("calendar-today-button");

// 날짜별 "내용 칸"을 빨리 찾으려고 적어 두는 주소록 { "2026-12-04": 칸, ... }
let calendarCells = {};

// 🗓️ 달력 칸 만들기 (처음 한 번만)
function renderCalendar() {
  calendarGrid.innerHTML = "";
  calendarCells = {};

  const today = new Date();
  const todayKey = getDateKey(today);

  const start = new Date(today.getFullYear(), today.getMonth() - 24, 1);
  start.setDate(start.getDate() - start.getDay());

  const end = new Date(today.getFullYear(), today.getMonth() + 25, 0);
  end.setDate(end.getDate() + (6 - end.getDay()));

  const current = new Date(start);
  while (current <= end) {
    const key = getDateKey(current);

    const cell = document.createElement("div");
    cell.className = "cal-day";
    cell.dataset.date = key;

    if (current.getMonth() % 2 === 0) cell.classList.add("even-month");
    if (current.getDay() === 0) cell.classList.add("sunday");
    if (current.getDay() === 6) cell.classList.add("saturday");
    if (key === todayKey) cell.classList.add("today");

    const label = document.createElement("div");

    if (current.getDate() === 1) {
      const monthLabel = document.createElement("span");
      monthLabel.className = "cal-month-label";
      let text = (current.getMonth() + 1) + "월";
      if (current.getMonth() === 0) text = current.getFullYear() + "년 " + text;
      monthLabel.textContent = text;
      label.appendChild(monthLabel);
    }

    const num = document.createElement("span");
    num.className = "cal-num";
    num.textContent = current.getDate();
    label.appendChild(num);

    // 일정/할 일이 표시될 내용 칸
    const items = document.createElement("div");
    items.className = "cal-items";

    cell.appendChild(label);
    cell.appendChild(items);
    calendarGrid.appendChild(cell);

    calendarCells[key] = items;

    // 칸을 누르면 그 날짜 창 열기
    cell.addEventListener("click", function () {
      openDayPanel(key);
    });

    current.setDate(current.getDate() + 1);
  }
}

// 🖍️ 달력 칸 안에 일정/할 일 표시하기 (장부가 바뀔 때마다)
function renderCalendarItems() {
  // 모든 칸 비우기
  Object.values(calendarCells).forEach(function (items) {
    items.innerHTML = "";
  });

  Object.keys(calendarCells).forEach(function (key) {
    const dayEvents = getEventsOn(key);
    const dayTasks = getTasksOn(key);
    const dayMemos = getMemosOn(key);
    const hasDiary = hasJournal(key);
    if (dayEvents.length === 0 && dayTasks.length === 0 && dayMemos.length === 0 && !hasDiary) return;

    const items = calendarCells[key];
    const chips = [];

    dayEvents.forEach(function (ev) {
      const chip = document.createElement("div");
      chip.className = "cal-chip event";
      chip.textContent = (ev.time ? ev.time + " " : "") + ev.title;
      chips.push(chip);
    });

    dayTasks.forEach(function (task) {
      const chip = document.createElement("div");
      chip.className = "cal-chip task";
      if (task.done) chip.classList.add("done");
      chip.textContent = (task.done ? "✓ " : "□ ") + task.title;
      chips.push(chip);
    });

    if (dayMemos.length > 0) {
      const chip = document.createElement("div");
      chip.className = "cal-chip memo";
      chip.textContent = "📝 메모 " + dayMemos.length;
      chips.push(chip);
    }

    if (hasDiary) {
      const chip = document.createElement("div");
      chip.className = "cal-chip journal";
      chip.textContent = "📔 " + (journals[key].mood || "") + " 일기";
      chips.push(chip);
    }

    // 칸이 작으니까 3개까지만 보여 주고 나머지는 "+N"
    chips.slice(0, 3).forEach(function (chip) {
      items.appendChild(chip);
    });
    if (chips.length > 3) {
      const more = document.createElement("div");
      more.className = "cal-more";
      more.textContent = "+" + (chips.length - 3);
      items.appendChild(more);
    }
  });
}

function updateCalendarTitle() {
  const firstCell = calendarGrid.firstElementChild;
  if (!firstCell) return;
  const rowHeight = firstCell.offsetHeight;
  const row = Math.floor(calendarScroll.scrollTop / rowHeight) + 2;
  const cell = calendarGrid.children[row * 7];
  if (!cell) return;
  const parts = cell.dataset.date.split("-");
  calendarTitle.textContent = "📅 " + parts[0] + "년 " + Number(parts[1]) + "월";
}

function scrollToToday() {
  const todayCell = calendarGrid.querySelector(".today");
  if (!todayCell) return;
  calendarScroll.scrollTop = todayCell.offsetTop - todayCell.offsetHeight;
  updateCalendarTitle();
}

calendarScroll.addEventListener("scroll", updateCalendarTitle);
calendarTodayButton.addEventListener("click", scrollToToday);
document.querySelector('nav button[data-page="calendar"]').addEventListener("click", scrollToToday);


// ===== 8. 날짜 창 (달력에서 날짜를 누르면 열리는 창) =====

const dayPanel = document.getElementById("day-panel");
const dayPanelTitle = document.getElementById("day-panel-title");
const dayPanelClose = document.getElementById("day-panel-close");
const dayEventList = document.getElementById("day-event-list");
const dayEventForm = document.getElementById("day-event-form");
const dayEventTime = document.getElementById("day-event-time");
const dayEventTitle = document.getElementById("day-event-title");
const dayTaskList = document.getElementById("day-task-list");
const dayTaskForm = document.getElementById("day-task-form");
const dayTaskTitle = document.getElementById("day-task-title");
const dayMemoList = document.getElementById("day-memo-list");
const dayMemoForm = document.getElementById("day-memo-form");
const dayMemoContent = document.getElementById("day-memo-content");
const dayJournalButton = document.getElementById("day-journal-button");

let selectedDate = null;   // 지금 열려 있는 날짜 (닫혀 있으면 null)

function openDayPanel(key) {
  selectedDate = key;
  dayPanel.classList.remove("hidden");
  renderDayPanel();
}

function closeDayPanel() {
  selectedDate = null;
  dayPanel.classList.add("hidden");
}

// "아직 없어요" 줄 만들기
function makeEmptyLine(text) {
  const li = document.createElement("li");
  li.className = "empty";
  li.textContent = text;
  return li;
}

function renderDayPanel() {
  if (!selectedDate) return;

  dayPanelTitle.textContent = formatDateKorean(selectedDate);

  // 🕐 일정 목록
  dayEventList.innerHTML = "";
  const dayEvents = getEventsOn(selectedDate);
  if (dayEvents.length === 0) dayEventList.appendChild(makeEmptyLine("일정이 없어요"));

  dayEvents.forEach(function (ev) {
    const li = document.createElement("li");

    const time = document.createElement("span");
    time.className = "event-time";
    time.textContent = ev.time || "종일";

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = ev.title;

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "삭제";
    deleteButton.className = "delete-button";
    deleteButton.addEventListener("click", function () {
      deleteEvent(ev.id);
    });

    li.appendChild(time);
    li.appendChild(title);
    li.appendChild(deleteButton);
    dayEventList.appendChild(li);
  });

  // ✅ 할 일 목록
  dayTaskList.innerHTML = "";
  const dayTasks = getTasksOn(selectedDate);
  if (dayTasks.length === 0) dayTaskList.appendChild(makeEmptyLine("할 일이 없어요"));

  dayTasks.forEach(function (task) {
    const li = document.createElement("li");
    if (task.done) li.classList.add("done");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", function () {
      toggleTask(task.id);
    });

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = task.title;

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "삭제";
    deleteButton.className = "delete-button";
    deleteButton.addEventListener("click", function () {
      deleteTask(task.id);
    });

    li.appendChild(checkbox);
    li.appendChild(title);
    li.appendChild(deleteButton);
    dayTaskList.appendChild(li);
  });

  // 📝 메모 목록
  dayMemoList.innerHTML = "";
  const dayMemos = getMemosOn(selectedDate);
  if (dayMemos.length === 0) dayMemoList.appendChild(makeEmptyLine("메모가 없어요"));

  dayMemos.forEach(function (memo) {
    const li = document.createElement("li");

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = memo.content;

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "삭제";
    deleteButton.className = "delete-button";
    deleteButton.addEventListener("click", function () {
      deleteMemo(memo.id);
    });

    li.appendChild(title);
    li.appendChild(deleteButton);
    dayMemoList.appendChild(li);
  });
}

// 일정 추가
dayEventForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const title = dayEventTitle.value.trim();
  if (title === "") return;
  addEvent(selectedDate, dayEventTime.value, title);   // 시간 비우면 "종일"
  dayEventTitle.value = "";
  dayEventTime.value = "";
});

// 할 일 추가 (이 날짜로)
dayTaskForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const title = dayTaskTitle.value.trim();
  if (title === "") return;
  addTask(title, selectedDate);
  dayTaskTitle.value = "";
});

// 메모 추가 (이 날짜로)
dayMemoForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const content = dayMemoContent.value.trim();
  if (content === "") return;
  addMemo(content, selectedDate);
  dayMemoContent.value = "";
});

// "이 날의 일기 쓰기" → 일기 페이지로 이동
dayJournalButton.addEventListener("click", function () {
  const key = selectedDate;
  closeDayPanel();
  openJournal(key);
});

// 닫기: ✕ 버튼 / 바깥 어두운 곳 클릭 / Esc 키
dayPanelClose.addEventListener("click", closeDayPanel);
dayPanel.addEventListener("click", function (event) {
  if (event.target === dayPanel) closeDayPanel();
});
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeDayPanel();
});


// ===== 9. 메모 페이지 =====

const memoForm = document.getElementById("memo-form");
const memoContent = document.getElementById("memo-content");
const memoDate = document.getElementById("memo-date");
const memoSubmit = document.getElementById("memo-submit");
const memoCancel = document.getElementById("memo-cancel");
const memoList = document.getElementById("memo-list");
const memoFilterButtons = document.querySelectorAll(".memo-filters button");

let memoFilter = "all";     // 지금 보는 필터: all(전체) / dated(날짜 메모) / undated(상시 메모)
let editingMemoId = null;   // 지금 고치고 있는 메모 번호 (없으면 null)

function renderMemos() {
  memoList.innerHTML = "";

  // 필터에 맞는 메모만 고르기
  const shown = memos.filter(function (memo) {
    if (memoFilter === "dated") return memo.date;
    if (memoFilter === "undated") return !memo.date;
    return true;
  });

  // 최근에 쓴 메모가 위로
  shown.sort(function (a, b) { return b.createdAt - a.createdAt; });

  if (shown.length === 0) {
    const empty = document.createElement("p");
    empty.className = "memo-empty";
    empty.textContent = "아직 메모가 없어요.";
    memoList.appendChild(empty);
    return;
  }

  shown.forEach(function (memo) {
    const card = document.createElement("div");
    card.className = "memo-card";
    if (!memo.date) card.classList.add("undated");

    // 위쪽: 날짜 표시
    const top = document.createElement("div");
    top.className = "memo-card-top";
    const badge = document.createElement("span");
    badge.className = "memo-badge";
    badge.textContent = memo.date ? "📅 " + formatDateKorean(memo.date) : "📌 상시";
    top.appendChild(badge);

    // 가운데: 메모 내용
    const text = document.createElement("p");
    text.className = "memo-card-text";
    text.textContent = memo.content;

    // 아래쪽: 수정 / 삭제 버튼
    const actions = document.createElement("div");
    actions.className = "memo-card-actions";

    const editButton = document.createElement("button");
    editButton.textContent = "수정";
    editButton.className = "edit-button";
    editButton.addEventListener("click", function () {
      startEditMemo(memo.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "삭제";
    deleteButton.className = "delete-button";
    deleteButton.addEventListener("click", function () {
      if (editingMemoId === memo.id) stopEditMemo();
      deleteMemo(memo.id);
    });

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    card.appendChild(top);
    card.appendChild(text);
    card.appendChild(actions);
    memoList.appendChild(card);
  });
}

// ✏️ 수정 시작: 메모 내용을 쓰는 칸에 불러오기
function startEditMemo(id) {
  const memo = memos.find(function (m) { return m.id === id; });
  if (!memo) return;

  editingMemoId = id;
  memoContent.value = memo.content;
  memoDate.value = memo.date || "";
  memoSubmit.textContent = "수정 완료";
  memoCancel.classList.remove("hidden");
  memoForm.classList.add("editing");
  memoContent.focus();
  memoForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

// 수정 끝: 쓰는 칸을 원래대로
function stopEditMemo() {
  editingMemoId = null;
  memoContent.value = "";
  memoDate.value = "";
  memoSubmit.textContent = "저장";
  memoCancel.classList.add("hidden");
  memoForm.classList.remove("editing");
}

// 저장 (새로 쓰기 또는 수정 완료)
memoForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const content = memoContent.value.trim();
  if (content === "") return;
  const date = memoDate.value || null;   // 날짜 비우면 상시 메모

  if (editingMemoId) {
    memos.forEach(function (memo) {
      if (memo.id === editingMemoId) {
        memo.content = content;
        memo.date = date;
      }
    });
    stopEditMemo();
    refreshAll();
  } else {
    memoContent.value = "";
    memoDate.value = "";
    addMemo(content, date);
  }
});

memoCancel.addEventListener("click", stopEditMemo);

// 필터 버튼 누르기
memoFilterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    memoFilter = button.dataset.filter;
    memoFilterButtons.forEach(function (b) { b.classList.remove("active"); });
    button.classList.add("active");
    renderMemos();
  });
});


// ===== 10. 일기 페이지 =====

const journalDateInput = document.getElementById("journal-date");
const journalPrev = document.getElementById("journal-prev");
const journalNext = document.getElementById("journal-next");
const journalTodayButton = document.getElementById("journal-today");
const journalTabs = document.querySelectorAll(".journal-tabs button");
const journalDiaryPanel = document.getElementById("journal-diary");
const journalGratitudePanel = document.getElementById("journal-gratitude");
const moodButtons = document.querySelectorAll("#mood-buttons button");
const journalDiaryText = document.getElementById("journal-diary-text");
const gratitudeInputs = document.querySelectorAll(".gratitude-input");
const journalGratitudeNote = document.getElementById("journal-gratitude-note");
const journalSaveButton = document.getElementById("journal-save");
const journalSaved = document.getElementById("journal-saved");
const journalHistory = document.getElementById("journal-history");

let journalDate = getDateKey(new Date());   // 지금 보고 있는 날짜
let selectedMood = "";                       // 고른 기분

// 그 날짜에 일기가 있는지 (일기, 기분, 감사일기 중 하나라도 있으면 true)
function hasJournal(key) {
  const entry = journals[key];
  if (!entry) return false;
  return entry.diary !== "" || entry.mood !== "" || entry.gratitudeNote !== "" ||
    entry.gratitude.some(function (g) { return g !== ""; });
}

// 📂 장부에서 그 날짜 일기를 꺼내 쓰는 칸에 채우기
function loadJournalForm() {
  const entry = journals[journalDate] || { diary: "", mood: "", gratitude: ["", "", ""], gratitudeNote: "" };

  journalDateInput.value = journalDate;
  journalDiaryText.value = entry.diary;
  gratitudeInputs.forEach(function (input, i) {
    input.value = entry.gratitude[i] || "";
  });
  journalGratitudeNote.value = entry.gratitudeNote;
  selectedMood = entry.mood;
  renderMoodButtons();
  journalSaved.textContent = "";
  renderJournalHistory();
}

// 💾 쓰는 칸의 내용을 장부에 저장하기
function saveJournal() {
  journals[journalDate] = {
    diary: journalDiaryText.value.trim(),
    mood: selectedMood,
    gratitude: Array.from(gratitudeInputs).map(function (input) { return input.value.trim(); }),
    gratitudeNote: journalGratitudeNote.value.trim()
  };

  // 아무것도 안 썼으면 장부에서 지우기
  if (!hasJournal(journalDate)) delete journals[journalDate];

  refreshAll();
}

// 다른 날짜로 이동 (이동하기 전에 지금 쓴 건 자동 저장)
function goToJournalDate(key) {
  saveJournal();
  journalDate = key;
  loadJournalForm();
}

// 달력 날짜 창에서 "일기 쓰기"를 눌렀을 때
function openJournal(key) {
  goToJournalDate(key);
  showPage("journal");
}

// 하루 앞 / 뒤로
function shiftJournalDate(days) {
  const parts = journalDate.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + days);
  goToJournalDate(getDateKey(date));
}

// 😊 기분 버튼 표시
function renderMoodButtons() {
  moodButtons.forEach(function (button) {
    button.classList.toggle("selected", button.dataset.mood === selectedMood);
  });
}

// 📚 지난 기록 목록 그리기
function renderJournalHistory() {
  journalHistory.innerHTML = "";

  // 일기가 있는 날짜들, 최근 날짜가 위로
  const keys = Object.keys(journals).filter(hasJournal).sort().reverse();

  if (keys.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "아직 쓴 일기가 없어요.";
    journalHistory.appendChild(li);
    return;
  }

  keys.forEach(function (key) {
    const entry = journals[key];
    const li = document.createElement("li");
    if (key === journalDate) li.classList.add("current");

    const date = document.createElement("span");
    date.className = "history-date";
    date.textContent = formatDateKorean(key) + " " + entry.mood;

    // 미리보기: 일기 첫 부분, 없으면 감사일기 첫 줄
    const gratitudeCount = entry.gratitude.filter(function (g) { return g !== ""; }).length;
    let text = entry.diary || entry.gratitude.find(function (g) { return g !== ""; }) || entry.gratitudeNote;
    if (gratitudeCount > 0) text = "🙏" + gratitudeCount + " · " + text;

    const preview = document.createElement("span");
    preview.className = "history-preview";
    preview.textContent = text;

    li.appendChild(date);
    li.appendChild(preview);
    li.addEventListener("click", function () {
      goToJournalDate(key);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    journalHistory.appendChild(li);
  });
}

// 기분 버튼 누르기 (같은 걸 다시 누르면 취소)
moodButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    selectedMood = selectedMood === button.dataset.mood ? "" : button.dataset.mood;
    renderMoodButtons();
  });
});

// 일기 / 감사일기 탭 바꾸기
journalTabs.forEach(function (tab) {
  tab.addEventListener("click", function () {
    journalTabs.forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");
    const isDiary = tab.dataset.mode === "diary";
    journalDiaryPanel.classList.toggle("hidden", !isDiary);
    journalGratitudePanel.classList.toggle("hidden", isDiary);
  });
});

// 저장 버튼
journalSaveButton.addEventListener("click", function () {
  saveJournal();
  journalSaved.textContent = "저장했어요 ✓";
});

// 날짜 바꾸기
journalPrev.addEventListener("click", function () { shiftJournalDate(-1); });
journalNext.addEventListener("click", function () { shiftJournalDate(1); });
journalTodayButton.addEventListener("click", function () { goToJournalDate(getDateKey(new Date())); });
journalDateInput.addEventListener("change", function () {
  if (journalDateInput.value) goToJournalDate(journalDateInput.value);
});


// ===== 11. 시작! =====

showPage("today");
renderCalendar();
loadJournalForm();
refreshAll();


// ===== 12. 타임블록 페이지 (4-5에서 맨 아래에 추가) =====

// 🎨 활동 카테고리와 색깔
const TB_CATEGORIES = [
  { id: "work",  name: "업무", color: "#4f8cff" },
  { id: "study", name: "공부", color: "#9b6bff" },
  { id: "exercise", name: "운동", color: "#34c759" },
  { id: "rest",  name: "휴식", color: "#ffb020" },
  { id: "meal",  name: "식사", color: "#ff7a59" },
  { id: "move",  name: "이동", color: "#8e8e93" },
  { id: "etc",   name: "기타", color: "#c7a17a" }
];

// 📒 장부: { "2026-12-05": { plan: [48칸], actual: [48칸] } }
//    하루를 30분씩 48칸으로 나눠요 (0번 = 00:00~00:30, 1번 = 00:30~01:00, ...)
let timeblocks = load("timeblocks", {});

// 🏗️ 타임블록 페이지 화면 만들기 (HTML 파일을 안 고치고, 여기서 직접 채워 넣어요)
document.getElementById("timeblock").innerHTML = `
  <h2>⏰ 타임블록</h2>

  <div class="tb-top">
    <button type="button" id="tb-prev" class="journal-nav">‹</button>
    <input id="tb-date" type="date" class="tb-date">
    <button type="button" id="tb-next" class="journal-nav">›</button>
    <button type="button" id="tb-today" class="cal-today-button">오늘</button>
    <span class="tb-spacer"></span>
    <button type="button" id="tb-copy" class="tb-small-button">계획 → 실제 복사</button>
    <button type="button" id="tb-clear" class="tb-small-button">이 날 비우기</button>
  </div>

  <div id="tb-palette" class="tb-palette"></div>
  <p class="tb-help">색을 고른 뒤, 칸을 누르거나 위아래로 끌어서 칠해요. 🧽 지우개로 지울 수 있어요.</p>

  <div class="tb-head">
    <span></span>
    <span>📝 계획</span>
    <span>✅ 실제</span>
  </div>
  <div id="tb-scroll" class="tb-scroll">
    <div id="tb-grid"></div>
  </div>

  <div class="tb-summary">
    <h3 class="sub-title">📊 시간 배분 <small>(흐린 막대 = 계획, 진한 막대 = 실제)</small></h3>
    <div id="tb-summary"></div>
  </div>
`;

// 화면에서 필요한 것들 찾아 두기
const tbDateInput = document.getElementById("tb-date");
const tbPalette = document.getElementById("tb-palette");
const tbScroll = document.getElementById("tb-scroll");
const tbGrid = document.getElementById("tb-grid");
const tbSummary = document.getElementById("tb-summary");

let tbDate = getDateKey(new Date());   // 지금 보고 있는 날짜
let tbBrush = "work";                   // 지금 고른 붓 (카테고리 id, 또는 "erase")
let tbPainting = false;                 // 마우스를 누른 채 칠하는 중인지
let tbCells = { plan: [], actual: [] }; // 칸들을 빨리 찾으려고 적어 두는 목록

// 카테고리 id → 색깔 (없으면 빈칸 색)
function tbColor(categoryId) {
  const category = TB_CATEGORIES.find(function (c) { return c.id === categoryId; });
  return category ? category.color : "#f3f3f5";
}

// 그 날짜의 기록 꺼내기 (없으면 빈 48칸 두 줄 만들기)
function tbGetDay(key) {
  if (!timeblocks[key]) {
    timeblocks[key] = { plan: new Array(48).fill(null), actual: new Array(48).fill(null) };
  }
  return timeblocks[key];
}

// 💾 저장 (아무것도 안 칠한 날은 지워서 서랍을 깨끗하게)
function tbSave() {
  Object.keys(timeblocks).forEach(function (key) {
    const day = timeblocks[key];
    const empty = day.plan.every(function (v) { return v === null; }) &&
                  day.actual.every(function (v) { return v === null; });
    if (empty) delete timeblocks[key];
  });
  save("timeblocks", timeblocks);
}

// 🎨 붓 버튼들 그리기
function tbRenderPalette() {
  tbPalette.innerHTML = "";

  const brushes = TB_CATEGORIES.concat([{ id: "erase", name: "🧽 지우개", color: null }]);

  brushes.forEach(function (brush) {
    const button = document.createElement("button");
    button.type = "button";
    if (brush.id === tbBrush) button.classList.add("selected");

    if (brush.color) {
      const swatch = document.createElement("span");
      swatch.className = "tb-swatch";
      swatch.style.backgroundColor = brush.color;
      button.appendChild(swatch);
    }
    button.appendChild(document.createTextNode(brush.name));

    button.addEventListener("click", function () {
      tbBrush = brush.id;
      tbRenderPalette();
    });
    tbPalette.appendChild(button);
  });
}

// 🗓️ 시간표 그리기 (날짜가 바뀔 때마다)
function tbRenderGrid() {
  tbDateInput.value = tbDate;
  tbGrid.innerHTML = "";
  tbCells = { plan: [], actual: [] };

  const day = timeblocks[tbDate] || { plan: [], actual: [] };

  for (let slot = 0; slot < 48; slot++) {
    const row = document.createElement("div");
    row.className = "tb-row";
    if (slot % 2 === 0) row.classList.add("hour");

    // 왼쪽 시간 글자 (정각에만 "07:00"처럼)
    const time = document.createElement("span");
    time.className = "tb-time";
    if (slot % 2 === 0) time.textContent = String(slot / 2).padStart(2, "0") + ":00";
    row.appendChild(time);

    // 계획 칸, 실제 칸
    ["plan", "actual"].forEach(function (column) {
      const cell = document.createElement("div");
      cell.className = "tb-cell";
      cell.dataset.column = column;
      cell.dataset.slot = slot;
      cell.style.backgroundColor = tbColor(day[column][slot]);
      row.appendChild(cell);
      tbCells[column][slot] = cell;
    });

    tbGrid.appendChild(row);
  }

  tbRenderSummary();
}

// 🖌️ 칸 하나 칠하기
function tbPaint(column, slot) {
  const day = tbGetDay(tbDate);
  const value = tbBrush === "erase" ? null : tbBrush;
  if (day[column][slot] === value) return;   // 이미 같은 색이면 그냥 넘어가기

  day[column][slot] = value;
  tbCells[column][slot].style.backgroundColor = tbColor(value);
  tbRenderSummary();
}

// 📊 요약 (카테고리별 계획 시간 vs 실제 시간)
function tbRenderSummary() {
  tbSummary.innerHTML = "";
  const day = timeblocks[tbDate] || { plan: [], actual: [] };

  // 30분 칸 개수 세기
  function countSlots(list, id) {
    return list.filter(function (v) { return v === id; }).length;
  }

  let anything = false;

  TB_CATEGORIES.forEach(function (category) {
    const planHours = countSlots(day.plan, category.id) / 2;
    const actualHours = countSlots(day.actual, category.id) / 2;
    if (planHours === 0 && actualHours === 0) return;
    anything = true;

    const row = document.createElement("div");
    row.className = "tb-summary-row";

    // 이름
    const name = document.createElement("span");
    name.className = "tb-summary-name";
    const swatch = document.createElement("span");
    swatch.className = "tb-swatch";
    swatch.style.backgroundColor = category.color;
    name.appendChild(swatch);
    name.appendChild(document.createTextNode(category.name));

    // 막대 두 개 (하루 24시간 = 100%)
    const bars = document.createElement("div");
    bars.className = "tb-bars";
    const planBar = document.createElement("div");
    planBar.className = "tb-bar plan";
    planBar.style.width = (planHours / 24 * 100) + "%";
    planBar.style.backgroundColor = category.color;
    const actualBar = document.createElement("div");
    actualBar.className = "tb-bar actual";
    actualBar.style.width = (actualHours / 24 * 100) + "%";
    actualBar.style.backgroundColor = category.color;
    bars.appendChild(planBar);
    bars.appendChild(actualBar);

    // 시간 글자
    const hours = document.createElement("span");
    hours.className = "tb-summary-hours";
    hours.textContent = "계획 " + planHours + "h · 실제 " + actualHours + "h";

    row.appendChild(name);
    row.appendChild(bars);
    row.appendChild(hours);
    tbSummary.appendChild(row);
  });

  if (!anything) {
    tbSummary.innerHTML = '<p class="tb-summary-empty">아직 칠한 시간이 없어요.</p>';
  }
}

// 다른 날짜로 이동
function tbGoTo(key) {
  tbSave();
  tbDate = key;
  tbRenderGrid();
}

function tbShift(days) {
  const parts = tbDate.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + days);
  tbGoTo(getDateKey(date));
}

// 아침 7시가 보이게 스크롤
function tbScrollToMorning() {
  const firstRow = tbGrid.firstElementChild;
  if (!firstRow) return;
  tbScroll.scrollTop = (firstRow.offsetHeight + 2) * 14;   // 7시 = 14번째 칸
}

// 🖱️ 칠하기: 누르면 시작 → 끌면 계속 칠하기 → 떼면 저장
tbGrid.addEventListener("pointerdown", function (event) {
  const cell = event.target.closest(".tb-cell");
  if (!cell) return;
  event.preventDefault();
  tbPainting = true;
  tbPaint(cell.dataset.column, Number(cell.dataset.slot));
});

document.addEventListener("pointermove", function (event) {
  if (!tbPainting) return;
  // 손가락/마우스 아래에 있는 칸 찾기 (휴대폰 터치에서도 작동하게)
  const element = document.elementFromPoint(event.clientX, event.clientY);
  const cell = element ? element.closest(".tb-cell") : null;
  if (cell) tbPaint(cell.dataset.column, Number(cell.dataset.slot));
});

document.addEventListener("pointerup", function () {
  if (!tbPainting) return;
  tbPainting = false;
  tbSave();
});

// 버튼들
document.getElementById("tb-prev").addEventListener("click", function () { tbShift(-1); });
document.getElementById("tb-next").addEventListener("click", function () { tbShift(1); });
document.getElementById("tb-today").addEventListener("click", function () { tbGoTo(getDateKey(new Date())); });
tbDateInput.addEventListener("change", function () {
  if (tbDateInput.value) tbGoTo(tbDateInput.value);
});

// 계획을 실제 칸에 그대로 복사 (계획대로 했을 때 편하게)
document.getElementById("tb-copy").addEventListener("click", function () {
  const day = tbGetDay(tbDate);
  day.actual = day.plan.slice();
  tbSave();
  tbRenderGrid();
});

// 이 날 전부 지우기
document.getElementById("tb-clear").addEventListener("click", function () {
  delete timeblocks[tbDate];
  tbSave();
  tbRenderGrid();
});

// 메뉴에서 "타임블록"을 누르면 아침 7시로 스크롤
document.querySelector('nav button[data-page="timeblock"]').addEventListener("click", tbScrollToMorning);

// 📂 처음 열 때 그리기
tbRenderPalette();
tbRenderGrid();


// ===== 13. 투데이 페이지 (4-6에서 맨 아래에 추가) =====

// 🏗️ 투데이 페이지 화면 만들기 (HTML 파일은 그대로, 여기서 채워 넣어요)
document.getElementById("today").innerHTML = `
  <p id="td-hello" class="td-hello"></p>
  <h2 id="td-date" class="td-date"></h2>
  <div id="td-stats" class="td-stats"></div>

  <div class="td-grid">
    <!-- ✅ 오늘 할 일 -->
    <div class="td-card">
      <h3>✅ 오늘 할 일 <small id="td-task-count"></small></h3>
      <ul id="td-tasks" class="td-list"></ul>
      <form id="td-quick-form" class="td-quick">
        <input id="td-quick-input" type="text" placeholder="오늘 할 일 빠르게 추가" autocomplete="off">
        <button type="submit">추가</button>
      </form>
    </div>

    <!-- 🔁 오늘의 루틴 -->
    <div class="td-card">
      <h3>🔁 오늘의 루틴 <small id="td-routine-count"></small></h3>
      <div class="progress"><div id="td-routine-bar" class="progress-bar"></div></div>
      <ul id="td-routines" class="td-list"></ul>
    </div>

    <!-- 🕐 오늘 일정 -->
    <div class="td-card">
      <h3>🕐 오늘 일정</h3>
      <ul id="td-events" class="td-list"></ul>
    </div>

    <!-- 🌙 내일 미리보기 -->
    <div class="td-card">
      <h3>🌙 내일 미리보기 <small id="td-tomorrow-date"></small></h3>
      <ul id="td-tomorrow" class="td-list"></ul>
    </div>

    <!-- 📅 이번 주 -->
    <div class="td-card wide">
      <h3>📅 이번 주 일정 <small>날짜를 누르면 자세히 볼 수 있어요</small></h3>
      <div id="td-week" class="td-week"></div>
    </div>

    <!-- 📔 오늘의 기록 -->
    <div class="td-card wide">
      <h3>📔 오늘의 기록</h3>
      <div id="td-records"></div>
    </div>
  </div>
`;

// 날짜 계산 도우미: "2026-12-05"에서 며칠 더하기/빼기
function addDaysToKey(key, days) {
  const parts = key.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + days);
  return getDateKey(date);
}

// 목록 한 줄 만들기 도우미
function tdLine(className) {
  const li = document.createElement("li");
  if (className) li.className = className;
  return li;
}

function tdText(text) {
  const span = document.createElement("span");
  span.className = "td-text";
  span.textContent = text;
  return span;
}

function tdTag(text, kind) {
  const span = document.createElement("span");
  span.className = "td-tag " + (kind || "");
  span.textContent = text;
  return span;
}

function tdEmpty(list, text) {
  const li = tdLine("empty");
  li.textContent = text;
  list.appendChild(li);
}

// 할 일 한 줄 (체크박스 포함)
function tdTaskLine(task, tag, tagKind) {
  const li = tdLine(task.done ? "done" : "");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.addEventListener("change", function () {
    toggleTask(task.id);   // 투두 / 달력과 같은 기능을 써서 모두 같이 바뀌어요
  });

  li.appendChild(checkbox);
  li.appendChild(tdText(task.title));
  if (tag) li.appendChild(tdTag(tag, tagKind));
  return li;
}

// 일정 한 줄
function tdEventLine(ev) {
  const li = tdLine();
  const time = document.createElement("span");
  time.className = "td-time";
  time.textContent = ev.time || "종일";
  li.appendChild(time);
  li.appendChild(tdText(ev.title));
  return li;
}

// ☀️ 투데이 화면 전체 그리기
function renderToday() {
  const now = new Date();
  const todayKey = getDateKey(now);
  const tomorrowKey = addDaysToKey(todayKey, 1);
  const days = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

  // 👋 인사 + 날짜
  const hour = now.getHours();
  let hello = "좋은 밤이에요 🌙";
  if (hour >= 5 && hour < 12) hello = "좋은 아침이에요 ☀️";
  else if (hour >= 12 && hour < 18) hello = "좋은 오후예요 🌤️";
  else if (hour >= 18 && hour < 23) hello = "편안한 저녁이에요 🌆";
  document.getElementById("td-hello").textContent = hello;
  document.getElementById("td-date").textContent =
    now.getFullYear() + "년 " + (now.getMonth() + 1) + "월 " + now.getDate() + "일 " + days[now.getDay()];

  // ✅ 오늘 할 일 = ① 밀린 일 + ② 오늘 날짜 할 일 + ③ 날짜 없는 할 일 중 우선순위 TOP 3
  const overdue = tasks.filter(function (t) { return t.date && t.date < todayKey && !t.done; });
  const todayTasks = getTasksOn(todayKey);
  const topTasks = tasks.filter(function (t) { return !t.date && !t.done; }).slice(0, 3);

  const taskList = document.getElementById("td-tasks");
  taskList.innerHTML = "";

  overdue.forEach(function (t) {
    const parts = t.date.split("-");
    taskList.appendChild(tdTaskLine(t, "밀림 " + Number(parts[1]) + "/" + Number(parts[2]), "overdue"));
  });
  todayTasks.forEach(function (t) {
    taskList.appendChild(tdTaskLine(t, "오늘"));
  });
  topTasks.forEach(function (t, i) {
    taskList.appendChild(tdTaskLine(t, "우선순위 " + (i + 1), "top"));
  });
  if (overdue.length + todayTasks.length + topTasks.length === 0) {
    tdEmpty(taskList, "오늘 할 일이 없어요. 아래에서 추가해 보세요!");
  }

  const doneToday = todayTasks.filter(function (t) { return t.done; }).length;
  document.getElementById("td-task-count").textContent =
    todayTasks.length > 0 ? "오늘 날짜 " + doneToday + " / " + todayTasks.length + " 완료" : "";

  // 🔁 오늘의 루틴
  const checkedIds = routineChecks[todayKey] || [];
  const routineList = document.getElementById("td-routines");
  routineList.innerHTML = "";

  routines.forEach(function (routine) {
    const isDone = checkedIds.includes(routine.id);
    const li = tdLine(isDone ? "done" : "");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = isDone;
    checkbox.addEventListener("change", function () {
      toggleRoutine(routine.id);
    });
    li.appendChild(checkbox);
    li.appendChild(tdText(routine.title));
    routineList.appendChild(li);
  });
  if (routines.length === 0) tdEmpty(routineList, "투두 페이지에서 루틴을 추가해 보세요.");

  const routineDone = routines.filter(function (r) { return checkedIds.includes(r.id); }).length;
  const routinePercent = routines.length === 0 ? 0 : Math.round(routineDone / routines.length * 100);
  document.getElementById("td-routine-count").textContent = routineDone + " / " + routines.length + " (" + routinePercent + "%)";
  document.getElementById("td-routine-bar").style.width = routinePercent + "%";

  // 🕐 오늘 일정
  const eventList = document.getElementById("td-events");
  eventList.innerHTML = "";
  const todayEvents = getEventsOn(todayKey);
  todayEvents.forEach(function (ev) { eventList.appendChild(tdEventLine(ev)); });
  if (todayEvents.length === 0) tdEmpty(eventList, "오늘은 일정이 없어요.");

  // 🌙 내일 미리보기
  document.getElementById("td-tomorrow-date").textContent = formatDateKorean(tomorrowKey);
  const tomorrowList = document.getElementById("td-tomorrow");
  tomorrowList.innerHTML = "";
  const tomorrowEvents = getEventsOn(tomorrowKey);
  const tomorrowTasks = getTasksOn(tomorrowKey);

  if (tomorrowEvents.length > 0) {
    const label = document.createElement("li");
    label.className = "td-section-label";
    label.textContent = "일정";
    tomorrowList.appendChild(label);
    tomorrowEvents.forEach(function (ev) { tomorrowList.appendChild(tdEventLine(ev)); });
  }
  if (tomorrowTasks.length > 0) {
    const label = document.createElement("li");
    label.className = "td-section-label";
    label.textContent = "할 일";
    tomorrowList.appendChild(label);
    tomorrowTasks.forEach(function (t) { tomorrowList.appendChild(tdTaskLine(t)); });
  }
  if (tomorrowEvents.length + tomorrowTasks.length === 0) tdEmpty(tomorrowList, "내일은 아직 비어 있어요.");

  // 📅 이번 주 (일요일 ~ 토요일, 달력과 같은 순서)
  const week = document.getElementById("td-week");
  week.innerHTML = "";
  const sundayKey = addDaysToKey(todayKey, -now.getDay());
  const shortDays = ["일", "월", "화", "수", "목", "금", "토"];

  for (let i = 0; i < 7; i++) {
    const key = addDaysToKey(sundayKey, i);
    const parts = key.split("-");

    const box = document.createElement("div");
    box.className = "td-day";
    if (key === todayKey) box.classList.add("is-today");

    const name = document.createElement("div");
    name.className = "td-day-name";
    name.textContent = shortDays[i] + " " + Number(parts[1]) + "/" + Number(parts[2]);
    box.appendChild(name);

    getEventsOn(key).forEach(function (ev) {
      const item = document.createElement("div");
      item.className = "td-day-item";
      item.textContent = (ev.time ? ev.time + " " : "") + ev.title;
      box.appendChild(item);
    });
    getTasksOn(key).forEach(function (t) {
      const item = document.createElement("div");
      item.className = "td-day-item task";
      item.textContent = (t.done ? "✓ " : "□ ") + t.title;
      box.appendChild(item);
    });

    // 누르면 달력의 날짜 창 열기
    box.addEventListener("click", function () {
      openDayPanel(key);
    });
    week.appendChild(box);
  }

  // 📔 오늘의 기록 (일기 / 메모 / 타임블록)
  const records = document.getElementById("td-records");
  records.innerHTML = "";

  function recordRow(label, buttonText, onClick) {
    const row = document.createElement("div");
    row.className = "td-record-row";
    const text = document.createElement("span");
    text.textContent = label;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "td-link";
    button.textContent = buttonText;
    button.addEventListener("click", onClick);
    row.appendChild(text);
    row.appendChild(button);
    records.appendChild(row);
  }

  const wroteDiary = hasJournal(todayKey);
  recordRow(
    wroteDiary ? "📔 오늘 일기를 썼어요 " + (journals[todayKey].mood || "") : "📔 아직 오늘 일기를 안 썼어요",
    wroteDiary ? "보러 가기 →" : "쓰러 가기 →",
    function () { openJournal(todayKey); }
  );

  const todayMemos = getMemosOn(todayKey).length;
  recordRow("📝 오늘 날짜 메모 " + todayMemos + "개", "메모 열기 →", function () { showPage("memo"); });

  const tb = timeblocks[todayKey];
  const planned = tb ? tb.plan.filter(function (v) { return v; }).length / 2 : 0;
  const actual = tb ? tb.actual.filter(function (v) { return v; }).length / 2 : 0;
  recordRow("⏰ 타임블록 계획 " + planned + "시간 · 실제 " + actual + "시간", "타임블록 열기 →", function () {
    tbGoTo(todayKey);
    showPage("timeblock");
    tbScrollToMorning();
  });

  // 📊 맨 위 숫자 요약
  const stats = document.getElementById("td-stats");
  stats.innerHTML = "";
  [
    "할 일 <b>" + (overdue.length + todayTasks.filter(function (t) { return !t.done; }).length) + "</b>개 남음",
    "일정 <b>" + todayEvents.length + "</b>개",
    "루틴 <b>" + routinePercent + "%</b>",
    "이번 주 일정 <b>" + (function () {
      let count = 0;
      for (let i = 0; i < 7; i++) count += getEventsOn(addDaysToKey(sundayKey, i)).length;
      return count;
    })() + "</b>개"
  ].forEach(function (html) {
    const chip = document.createElement("span");
    chip.className = "td-stat";
    chip.innerHTML = html;
    stats.appendChild(chip);
  });
}

// ⚡ 오늘 할 일 빠르게 추가 (오늘 날짜로)
document.getElementById("td-quick-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const input = document.getElementById("td-quick-input");
  const title = input.value.trim();
  if (title === "") return;
  input.value = "";
  addTask(title, getDateKey(new Date()));
});

// 🔗 연결하기: 장부가 바뀔 때마다(refreshAll) 투데이도 같이 다시 그리기
//    기존 refreshAll을 "원래 일 + 투데이 그리기"로 감싸요.
//    (이렇게 하면 위쪽 코드를 고치지 않고 맨 아래에서 연결할 수 있어요)
const originalRefreshAll = refreshAll;
refreshAll = function () {
  originalRefreshAll();
  renderToday();
};

// 메뉴에서 "투데이"를 누를 때도 최신으로 다시 그리기 (타임블록, 시간 인사 등)
document.querySelector('nav button[data-page="today"]').addEventListener("click", renderToday);

// 📂 처음 열 때 그리기
renderToday();


// ===== 14. 1단계 마무리 (맨 아래에 추가) =====

// 📱 휴대폰 화면 맞춤 설정
//    (휴대폰 브라우저에게 "화면 너비에 맞춰서 보여 줘"라고 알려 주는 표시예요)
const viewportMeta = document.createElement("meta");
viewportMeta.name = "viewport";
viewportMeta.content = "width=device-width, initial-scale=1";
document.head.appendChild(viewportMeta);

// 🗓️ 브라우저 탭에 작은 아이콘(📅) 달기
const favicon = document.createElement("link");
favicon.rel = "icon";
favicon.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>📅</text></svg>";
document.head.appendChild(favicon);


// 💾 백업 / 불러오기

// 서랍에 넣어 둔 장부들의 이름
const BACKUP_KEYS = ["tasks", "events", "routines", "routineChecks", "memos", "journals", "timeblocks"];

// ⚙️ 메뉴 오른쪽 끝에 설정 버튼 달기
const settingsButton = document.createElement("button");
settingsButton.type = "button";
settingsButton.className = "settings-button";
settingsButton.textContent = "⚙️";
settingsButton.title = "설정 / 백업";
document.querySelector("nav").appendChild(settingsButton);

// 설정 창 만들기 (날짜 창과 같은 모양을 써요)
const settingsPanel = document.createElement("div");
settingsPanel.className = "modal hidden";
settingsPanel.innerHTML = `
  <div class="modal-box">
    <div class="modal-header">
      <h3>⚙️ 설정</h3>
      <button type="button" class="modal-close" id="settings-close">✕</button>
    </div>

    <div class="settings-section">
      <h4>💾 백업하기</h4>
      <p>지금까지의 모든 기록을 파일 하나로 내려받아요. 가끔 백업해 두면 브라우저 기록이 지워져도 되살릴 수 있어요.</p>
      <div class="settings-buttons">
        <button type="button" id="backup-export" class="primary">백업 파일 내려받기</button>
      </div>
    </div>

    <div class="settings-section">
      <h4>📂 불러오기</h4>
      <p>백업 파일을 고르면 그 시점의 기록으로 <b>바뀌어요.</b> (지금 기록은 사라지니 먼저 백업해 두세요.)</p>
      <div class="settings-buttons">
        <label>
          백업 파일 고르기
          <input type="file" id="backup-import" accept=".json,application/json" hidden>
        </label>
      </div>
    </div>

    <div class="settings-section">
      <h4>🗑️ 모두 지우기</h4>
      <p>모든 기록을 지우고 처음 상태로 돌아가요. 되돌릴 수 없어요.</p>
      <div class="settings-buttons">
        <button type="button" id="backup-reset" class="danger">모든 기록 지우기</button>
      </div>
    </div>

    <p id="settings-message" class="settings-message"></p>
  </div>
`;
document.body.appendChild(settingsPanel);

const settingsMessage = document.getElementById("settings-message");

function openSettings() {
  settingsMessage.textContent = "";
  settingsPanel.classList.remove("hidden");
}

function closeSettings() {
  settingsPanel.classList.add("hidden");
}

settingsButton.addEventListener("click", openSettings);
document.getElementById("settings-close").addEventListener("click", closeSettings);
settingsPanel.addEventListener("click", function (event) {
  if (event.target === settingsPanel) closeSettings();
});
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeSettings();
});

// ⬇️ 백업 파일 내려받기
document.getElementById("backup-export").addEventListener("click", function () {
  // 서랍 속 장부들을 하나로 모으기
  const backup = { app: "my-planner", savedAt: new Date().toISOString(), data: {} };
  BACKUP_KEYS.forEach(function (key) {
    backup.data[key] = load(key, null);
  });

  // 글자로 포장해서 파일로 만들기
  const text = JSON.stringify(backup, null, 2);
  const file = new Blob([text], { type: "application/json" });

  // 보이지 않는 링크를 만들어 눌러서 내려받기
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "my-planner-backup-" + getDateKey(new Date()) + ".json";
  link.click();
  URL.revokeObjectURL(link.href);

  settingsMessage.textContent = "백업 파일을 내려받았어요 ✓ (보통 '다운로드' 폴더에 있어요)";
});

// ⬆️ 백업 파일 불러오기
document.getElementById("backup-import").addEventListener("change", function (event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function () {
    try {
      const backup = JSON.parse(reader.result);
      if (backup.app !== "my-planner" || !backup.data) {
        settingsMessage.textContent = "⚠️ 이 플래너의 백업 파일이 아니에요.";
        return;
      }

      const ok = confirm("백업 파일의 기록으로 바꿀까요? 지금 기록은 사라져요.");
      if (!ok) return;

      // 서랍에 장부 다시 넣기
      BACKUP_KEYS.forEach(function (key) {
        if (backup.data[key] === null || backup.data[key] === undefined) {
          localStorage.removeItem(key);
        } else {
          save(key, backup.data[key]);
        }
      });

      // 새로 불러온 장부로 처음부터 다시 그리기
      location.reload();
    } catch (error) {
      settingsMessage.textContent = "⚠️ 파일을 읽을 수 없어요. 백업 파일이 맞는지 확인해 주세요.";
    }
  };
  reader.readAsText(file);
  event.target.value = "";   // 같은 파일을 다시 골라도 작동하게
});

// 🗑️ 모든 기록 지우기
document.getElementById("backup-reset").addEventListener("click", function () {
  const ok = confirm("정말 모든 기록을 지울까요? 되돌릴 수 없어요.");
  if (!ok) return;
  BACKUP_KEYS.forEach(function (key) {
    localStorage.removeItem(key);
  });
  location.reload();
});


// 🌙 자정이 지나면 "오늘"을 자동으로 바꾸기
//    (앱을 켜 둔 채 날짜가 바뀌면, 다음에 화면을 볼 때 새로 그려요)
let lastSeenDay = getDateKey(new Date());

function refreshIfNewDay() {
  const nowDay = getDateKey(new Date());
  if (nowDay === lastSeenDay) return;
  lastSeenDay = nowDay;
  renderCalendar();   // 달력의 "오늘" 동그라미 옮기기
  refreshAll();       // 투두 루틴, 투데이 등 모두 새로 그리기
}

document.addEventListener("visibilitychange", refreshIfNewDay);   // 다른 탭에 갔다가 돌아왔을 때
window.addEventListener("focus", refreshIfNewDay);                // 창을 다시 눌렀을 때
setInterval(refreshIfNewDay, 60 * 1000);                          // 켜 둔 채로 있을 때도 1분마다 확인


// ===== 15. 로그인 (2-4에서 맨 아래에 추가) =====

// 🔑 2-3에서 메모한 값 두 개를 따옴표 "" 안에 붙여넣어 주세요
const SUPABASE_URL = "https://dqtwbswxwzpdtfwwyvnm.supabase.co";
const SUPABASE_KEY = "sb_publishable_dLswQIzQCMGLmx8uEJ7DmA_Lkz8wAot";

let sbClient = null;      // Supabase와 대화하는 도구 (준비되면 채워져요)
let currentUser = null;   // 지금 로그인한 사람 (없으면 null)

// 🏗️ 로그인 화면 만들기 (처음엔 "불러오는 중"으로 앱을 가려 둬요)
const loginScreen = document.createElement("div");
loginScreen.className = "login-screen";
loginScreen.innerHTML = `
  <div class="login-card">
    <div id="login-loading" class="login-loading">불러오는 중...</div>

    <form id="login-form" class="hidden">
      <h1>📅 나의 플래너</h1>
      <p class="login-sub">로그인하고 시작해요</p>

      <label for="login-email">이메일</label>
      <input id="login-email" type="email" autocomplete="username" required>

      <label for="login-password">비밀번호</label>
      <input id="login-password" type="password" autocomplete="current-password" required>

      <button type="submit" id="login-button">로그인</button>
      <p id="login-message" class="login-message"></p>
    </form>
  </div>
`;
document.body.appendChild(loginScreen);

const loginLoading = document.getElementById("login-loading");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginButton = document.getElementById("login-button");
const loginMessage = document.getElementById("login-message");

// 로그인 화면 보이기 / 숨기기
function showLoginForm(message) {
  loginScreen.classList.remove("hidden");
  loginLoading.classList.add("hidden");
  loginForm.classList.remove("hidden");
  loginMessage.textContent = message || "";
}

function hideLoginScreen() {
  loginScreen.classList.add("hidden");
}

// 문제가 생겼을 때 (로그인 화면에 안내 문구만 띄우기)
function showLoginProblem(message) {
  loginScreen.classList.remove("hidden");
  loginForm.classList.add("hidden");
  loginLoading.classList.remove("hidden");
  loginLoading.textContent = message;
}

// 👤 로그인 상태가 바뀌면 화면 맞추기
function applyUser(user) {
  currentUser = user;
  updateAccountSection();
  if (user) {
    hideLoginScreen();
  } else {
    showLoginForm();
  }
}

// ⚙️ 설정 창에 "내 계정" 칸 추가 (로그인한 이메일 + 로그아웃 버튼)
const accountSection = document.createElement("div");
accountSection.className = "settings-section";
accountSection.innerHTML = `
  <h4>👤 내 계정</h4>
  <p>로그인: <span id="account-email" class="account-email">-</span></p>
  <div class="settings-buttons">
    <button type="button" id="logout-button">로그아웃</button>
  </div>
`;
const settingsBox = settingsPanel.querySelector(".modal-box");
settingsBox.insertBefore(accountSection, settingsBox.querySelector(".settings-section"));

function updateAccountSection() {
  document.getElementById("account-email").textContent = currentUser ? currentUser.email : "-";
}

// 🚪 로그아웃
document.getElementById("logout-button").addEventListener("click", async function () {
  if (!sbClient) return;
  await sbClient.auth.signOut();
  closeSettings();
});

// 🔐 로그인 버튼
loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!sbClient) return;

  loginButton.disabled = true;
  loginButton.textContent = "확인 중...";
  loginMessage.textContent = "";

  const result = await sbClient.auth.signInWithPassword({
    email: loginEmail.value.trim(),
    password: loginPassword.value
  });

  loginButton.disabled = false;
  loginButton.textContent = "로그인";

  if (result.error) {
    const text = result.error.message || "";
    if (text.includes("Invalid login credentials")) {
      loginMessage.textContent = "이메일 또는 비밀번호가 맞지 않아요.";
    } else if (text.includes("Email not confirmed")) {
      loginMessage.textContent = "이메일 인증이 안 된 계정이에요. Supabase에서 계정을 다시 만들 때 'Auto Confirm User'를 체크해 주세요.";
    } else {
      loginMessage.textContent = "로그인하지 못했어요: " + text;
    }
    return;
  }

  loginPassword.value = "";
  // 성공하면 아래 onAuthStateChange가 알아서 화면을 바꿔 줘요
});

// 🧱 Supabase 도구(라이브러리)를 인터넷에서 불러와서 준비하기
//    (HTML을 고치지 않으려고, 여기서 직접 불러와요)
function startSupabase() {
  // URL이나 키를 아직 안 넣었으면 안내하기
  if (SUPABASE_URL.includes("여기에") || SUPABASE_KEY.includes("여기에")) {
    showLoginProblem("⚠️ script.js 맨 아래 '15. 로그인' 부분에 Project URL과 Publishable key를 넣어 주세요.");
    return;
  }

  const libraryScript = document.createElement("script");
  libraryScript.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

  libraryScript.onload = async function () {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // 로그인 / 로그아웃이 일어날 때마다 화면 맞추기
    sbClient.auth.onAuthStateChange(function (event, session) {
      applyUser(session ? session.user : null);
    });

    // 이미 로그인한 적이 있으면 그대로 들어가기 (매번 로그인 안 해도 돼요)
    const result = await sbClient.auth.getSession();
    applyUser(result.data.session ? result.data.session.user : null);
  };

  libraryScript.onerror = function () {
    showLoginProblem("⚠️ 로그인 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.");
  };

  document.head.appendChild(libraryScript);
}

startSupabase();


// ===== 16. 서버 저장 / 동기화 (2-5에서 맨 아래에 추가) =====
//
//  📦 이렇게 동작해요
//   - 기록은 지금처럼 브라우저 서랍(localStorage)에도 저장해요. (빠르고, 인터넷이 끊겨도 써져요)
//   - 그리고 바뀐 장부는 1초 뒤에 Supabase 사물함에도 올려요.
//   - 로그인할 때, 그리고 앱으로 다시 돌아올 때 사물함에서 최신 기록을 받아와요.
//   - 그래서 컴퓨터에서 쓴 기록이 아이폰에도 보여요.

const SYNC_TABLE = "planner_data";
const SYNC_PENDING_KEY = "syncPending";   // 아직 사물함에 못 올린 장부 이름들 (새로고침해도 기억)

let syncedUserId = null;   // 동기화를 마친 사람의 ID
let syncPaused = false;    // 받아온 기록을 화면에 적용하는 동안은 "올리기"를 잠깐 멈춰요
let syncBusy = false;      // 지금 받아오는 중인지
let uploadTimer = null;
let retryTimer = null;

// ☁️ 메뉴 오른쪽에 저장 상태 표시 달기
const syncStatus = document.createElement("span");
syncStatus.className = "sync-status";
document.querySelector("nav").insertBefore(syncStatus, settingsButton);

function setSyncStatus(text, isError) {
  syncStatus.textContent = text;
  syncStatus.classList.toggle("error", !!isError);
}

// 📝 아직 못 올린 장부 목록 (서랍에 기억해 둬서, 새로고침하거나 인터넷이 끊겨도 나중에 올려요)
function getPending() {
  return load(SYNC_PENDING_KEY, []);
}

function setPending(list) {
  localStorage.setItem(SYNC_PENDING_KEY, JSON.stringify(list));
}

// 🔗 연결하기: 서랍에 저장(save)할 때마다 "사물함에도 올릴 목록"에 넣기
//    (위쪽 코드는 그대로 두고, save 기능을 감싸요)
const originalSave = save;
save = function (name, value) {
  const before = localStorage.getItem(name);
  originalSave(name, value);
  if (syncPaused || !BACKUP_KEYS.includes(name)) return;
  if (localStorage.getItem(name) === before) return;   // 내용이 그대로면 올리지 않기 (다른 기기 기록을 덮어쓰지 않게)

  const pending = getPending();
  if (!pending.includes(name)) {
    pending.push(name);
    setPending(pending);
  }
  scheduleUpload();
};

// ⏱️ 1초 기다렸다가 한꺼번에 올리기 (글자 하나 바꿀 때마다 올리지 않게)
function scheduleUpload() {
  if (!currentUser) return;
  setSyncStatus("⏳ 저장 중...");
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(uploadPending, 1000);
}

// ⬆️ 못 올린 장부들을 사물함에 올리기
async function uploadPending() {
  if (!sbClient || !currentUser) return false;
  const pending = getPending();
  if (pending.length === 0) {
    setSyncStatus("☁️ 저장됨");
    return true;
  }

  const now = new Date().toISOString();
  const rows = pending.map(function (key) {
    return {
      user_id: currentUser.id,
      key: key,
      value: JSON.parse(localStorage.getItem(key)),   // 서랍에 있는 내용 그대로
      updated_at: now
    };
  });

  const result = await sbClient.from(SYNC_TABLE).upsert(rows, { onConflict: "user_id,key" });

  if (result.error) {
    // 실패하면 (예: 인터넷 끊김) 10초 뒤에 다시 시도
    setSyncStatus("⚠️ 저장 실패 · 다시 시도할게요", true);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(uploadPending, 10000);
    return false;
  }

  // 올리는 동안 또 바뀐 게 없으면 목록 비우기
  const stillPending = getPending().filter(function (key) { return !pending.includes(key); });
  setPending(stillPending);
  if (stillPending.length > 0) {
    scheduleUpload();
  } else {
    setSyncStatus("☁️ 저장됨");
  }
  return true;
}

// 📥 사물함에서 받아온 기록을 서랍과 화면에 적용하기
function applyServerRows(rows) {
  syncPaused = true;

  // 사물함에 있는 장부는 서랍에 넣고, 없는 장부는 서랍에서도 지우기
  const serverKeys = rows.map(function (row) { return row.key; });
  rows.forEach(function (row) {
    if (BACKUP_KEYS.includes(row.key)) originalSave(row.key, row.value);
  });
  BACKUP_KEYS.forEach(function (key) {
    if (!serverKeys.includes(key)) localStorage.removeItem(key);
  });

  // 장부를 서랍에서 다시 꺼내서
  tasks = load("tasks", []);
  events = load("events", []);
  routines = load("routines", []);
  routineChecks = load("routineChecks", {});
  memos = load("memos", []);
  journals = load("journals", {});
  timeblocks = load("timeblocks", {});

  // 모든 화면 다시 그리기
  refreshAll();
  tbRenderGrid();
  loadJournalForm();

  syncPaused = false;
}

// 일기를 쓰다가 저장 안 한 내용이 있는지 (있으면 받아오기를 잠깐 미뤄요)
function journalHasUnsavedChanges() {
  const entry = journals[journalDate] || { diary: "", mood: "", gratitude: ["", "", ""], gratitudeNote: "" };
  const typedGratitude = Array.from(gratitudeInputs).map(function (input) { return input.value.trim(); });
  return journalDiaryText.value.trim() !== entry.diary ||
    selectedMood !== entry.mood ||
    journalGratitudeNote.value.trim() !== entry.gratitudeNote ||
    typedGratitude.some(function (g, i) { return g !== (entry.gratitude[i] || ""); });
}

// 🔄 동기화: ① 못 올린 것 먼저 올리고 → ② 사물함에서 최신 기록 받아오기
async function syncNow(isFirstTime) {
  if (!sbClient || !currentUser || syncBusy) return;
  if (!isFirstTime && journalHasUnsavedChanges()) return;   // 일기 쓰는 중이면 다음에

  syncBusy = true;
  setSyncStatus("🔄 불러오는 중...");

  // ① 이 기기에서 아직 못 올린 게 있으면 먼저 올리기
  const uploaded = await uploadPending();
  if (!uploaded) {
    syncBusy = false;
    return;
  }

  // ② 사물함에서 내 기록 전부 받아오기 (RLS 덕분에 내 것만 와요)
  const result = await sbClient.from(SYNC_TABLE).select("key, value");
  if (result.error) {
    setSyncStatus("⚠️ 불러오기 실패", true);
    syncBusy = false;
    return;
  }

  const rows = result.data || [];

  if (rows.length === 0 && isFirstTime) {
    // 🆕 사물함이 비어 있으면 = 처음 쓰는 거예요 → 이 기기의 기록을 사물함으로 옮기기
    const localKeys = BACKUP_KEYS.filter(function (key) { return localStorage.getItem(key) !== null; });
    setPending(localKeys);
    await uploadPending();
  } else {
    applyServerRows(rows);
    setSyncStatus("☁️ 저장됨");
  }

  syncBusy = false;
}

// 👤 로그인 / 로그아웃할 때
async function onUserChanged(user) {
  if (user && user.id !== syncedUserId) {
    // 로그인했어요 → 동기화 시작
    syncedUserId = user.id;
    await syncNow(true);
  } else if (!user && syncedUserId) {
    // 로그아웃했어요 → 다음 사람이 내 기록을 못 보게 이 기기의 서랍 비우기
    //   (기록은 사물함에 안전하게 있어요. 다시 로그인하면 돌아와요)
    syncedUserId = null;
    BACKUP_KEYS.forEach(function (key) { localStorage.removeItem(key); });
    localStorage.removeItem(SYNC_PENDING_KEY);
    location.reload();
  }
}

// 🔗 연결하기: 로그인 상태가 바뀔 때(applyUser)마다 동기화도 같이
const originalApplyUser = applyUser;
applyUser = function (user) {
  originalApplyUser(user);
  onUserChanged(user);
};

// 🚪 로그아웃 전에 못 올린 기록이 있으면 먼저 올리기
const oldLogoutButton = document.getElementById("logout-button");
const newLogoutButton = oldLogoutButton.cloneNode(true);   // 예전 동작을 떼어 내고 새로 달기
oldLogoutButton.replaceWith(newLogoutButton);
newLogoutButton.addEventListener("click", async function () {
  if (!sbClient) return;
  const uploaded = await uploadPending();
  if (!uploaded) {
    const ok = confirm("아직 서버에 저장 못 한 기록이 있어요. 그래도 로그아웃할까요? (이 기기의 저장 안 된 기록은 사라져요)");
    if (!ok) return;
  }
  closeSettings();
  await sbClient.auth.signOut();
});

// 🗑️ "모든 기록 지우기"는 이제 사물함 기록도 같이 지워요
const oldResetButton = document.getElementById("backup-reset");
const newResetButton = oldResetButton.cloneNode(true);
oldResetButton.replaceWith(newResetButton);
newResetButton.closest(".settings-section").querySelector("p").textContent =
  "이 계정의 모든 기록을 지우고 처음 상태로 돌아가요. 서버에 저장된 기록도 지워져서 되돌릴 수 없어요.";
newResetButton.addEventListener("click", async function () {
  const ok = confirm("정말 모든 기록을 지울까요? 컴퓨터와 아이폰 모두에서 사라지고, 되돌릴 수 없어요.");
  if (!ok) return;

  if (sbClient && currentUser) {
    const result = await sbClient.from(SYNC_TABLE).delete().eq("user_id", currentUser.id);
    if (result.error) {
      settingsMessage.textContent = "⚠️ 서버 기록을 지우지 못했어요. 인터넷 연결을 확인해 주세요.";
      return;
    }
  }
  BACKUP_KEYS.forEach(function (key) { localStorage.removeItem(key); });
  localStorage.removeItem(SYNC_PENDING_KEY);
  location.reload();
});

// 📱 다른 앱이나 탭에 갔다가 돌아오면 최신 기록 받아오기 (다른 기기에서 바꾼 내용 반영)
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible") syncNow(false);
});

// 켜 둔 채로 있을 때도 2분마다 한 번씩 받아오기
setInterval(function () {
  if (document.visibilityState === "visible") syncNow(false);
}, 2 * 60 * 1000);

// 인터넷이 다시 연결되면 못 올린 것 올리기
window.addEventListener("online", uploadPending);


// ===== 17. 인터넷 연결 안내 띠 (맨 아래에 추가) =====

// 🏗️ 메뉴 바로 아래에 안내 띠 만들기 (평소엔 숨겨 둬요)
const netBanner = document.createElement("div");
netBanner.className = "net-banner hidden";
document.querySelector("nav").after(netBanner);

// 메뉴 높이만큼 아래에 붙어 있게 (스크롤해도 메뉴 밑에 계속 보여요)
function placeNetBanner() {
  netBanner.style.top = document.querySelector("nav").offsetHeight + "px";
}
placeNetBanner();
window.addEventListener("resize", placeNetBanner);

let netBannerKind = null;   // 지금 보이는 안내: "offline" / "error" / "ok" / null
let netBannerTimer = null;

function showNetBanner(kind, text) {
  clearTimeout(netBannerTimer);
  netBannerKind = kind;
  netBanner.className = "net-banner " + kind;
  netBanner.textContent = text;
  placeNetBanner();
}

function hideNetBanner() {
  clearTimeout(netBannerTimer);
  netBannerKind = null;
  netBanner.className = "net-banner hidden";
}

// 🔎 지금 상황에 맞는 안내 고르기
function updateNetBanner() {
  if (!navigator.onLine) {
    showNetBanner("offline", "📴 인터넷이 끊겼어요. 지금 쓰는 기록은 이 기기에 보관했다가, 연결되면 자동으로 저장할게요.");
  } else if (syncStatus.classList.contains("error")) {
    showNetBanner("error", "⚠️ 서버에 저장하지 못했어요. 잠시 후 자동으로 다시 시도할게요.");
  } else if (netBannerKind === "offline" || netBannerKind === "error") {
    if (syncStatus.textContent.includes("저장됨")) {
      // 문제가 해결됐으면 초록 안내를 3초 보여 주고 숨기기
      showNetBanner("ok", "✅ 다시 연결됐어요. 기록을 모두 저장했어요.");
      netBannerTimer = setTimeout(hideNetBanner, 3000);
    }
  }
}

// 🔗 연결하기: 저장 상태 표시가 바뀔 때마다 안내 띠도 같이 맞추기
const originalSetSyncStatus = setSyncStatus;
setSyncStatus = function (text, isError) {
  originalSetSyncStatus(text, isError);
  updateNetBanner();
};

// 인터넷이 끊기거나 다시 연결될 때
window.addEventListener("offline", updateNetBanner);
window.addEventListener("online", updateNetBanner);

// 처음 열 때도 한 번 확인
updateNetBanner();


// ===== 18. 홈 화면 앱 + 오프라인으로 열기 (2-6에서 맨 아래에 추가) =====

// 📱 "앱처럼" 보이게 하는 표시들을 <head>에 달기
//    (HTML 파일을 안 고치려고, 여기서 직접 달아요)
function addToHead(tag, attributes) {
  const element = document.createElement(tag);
  Object.keys(attributes).forEach(function (name) {
    element.setAttribute(name, attributes[name]);
  });
  document.head.appendChild(element);
}

addToHead("link", { rel: "manifest", href: "manifest.json" });                    // 앱 이름, 아이콘 정보
addToHead("link", { rel: "apple-touch-icon", href: "apple-touch-icon.png" });     // 아이폰 홈 화면 아이콘
addToHead("meta", { name: "apple-mobile-web-app-capable", content: "yes" });      // 주소창 없이 열기
addToHead("meta", { name: "mobile-web-app-capable", content: "yes" });
addToHead("meta", { name: "apple-mobile-web-app-title", content: "플래너" });      // 홈 화면 아이콘 아래 이름
addToHead("meta", { name: "apple-mobile-web-app-status-bar-style", content: "default" });
addToHead("meta", { name: "theme-color", content: "#ffffff" });

// 아이폰 맨 위(노치) 영역까지 화면 쓰기
viewportMeta.content = "width=device-width, initial-scale=1, viewport-fit=cover";


// 🧰 서비스 워커 등록 (인터넷 없이도 앱이 열리게 해 주는 도우미)
//    내 컴퓨터에서 파일로 열 때(file://)는 작동하지 않아요. 인터넷 주소에서만 켜져요.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(function () {
    // 등록이 안 돼도 앱은 평소처럼 작동해요
  });
}


// 📴 인터넷 없이 열었을 때: 로그인 화면 대신 이 기기에 있는 기록으로 바로 쓰기
//    (로그아웃하면 기기의 기록을 비우니, 남의 기록이 보일 일은 없어요)
function hasLocalRecords() {
  return BACKUP_KEYS.some(function (key) { return localStorage.getItem(key) !== null; });
}

function useOfflineMode() {
  hideLoginScreen();
  updateNetBanner();
}

// 로그인 정보를 확인 못 했을 때(오프라인), 기록이 있으면 로그인 화면 건너뛰기
const applyUserBeforeOffline = applyUser;
applyUser = function (user) {
  if (!user && !navigator.onLine && hasLocalRecords()) {
    useOfflineMode();
    return;
  }
  applyUserBeforeOffline(user);
};

// 로그인 도구를 못 불러왔을 때(오프라인)도 마찬가지
const showLoginProblemBeforeOffline = showLoginProblem;
showLoginProblem = function (message) {
  if (!navigator.onLine && hasLocalRecords()) {
    useOfflineMode();
    return;
  }
  showLoginProblemBeforeOffline(message);
};

// 인터넷이 다시 연결되면, 로그인 확인하고 동기화 다시 시작
window.addEventListener("online", async function () {
  if (currentUser) return;
  if (!sbClient) {
    location.reload();   // 로그인 도구부터 다시 불러오기
    return;
  }
  const result = await sbClient.auth.getSession();
  applyUser(result.data.session ? result.data.session.user : null);
});


// ⚙️ 설정 창에 "홈 화면에 추가하는 방법" 안내 넣기
const installSection = document.createElement("div");
installSection.className = "settings-section";
installSection.innerHTML = `
  <h4>📱 아이폰 홈 화면에 추가하기</h4>
  <ol class="install-steps">
    <li>아이폰 <b>Safari</b>로 플래너 주소를 열어요.</li>
    <li>아래쪽 <b>공유 버튼</b>(네모에 위쪽 화살표 ⬆️)을 눌러요.</li>
    <li><b>홈 화면에 추가</b>를 누르고, 오른쪽 위 <b>추가</b>를 눌러요.</li>
  </ol>
`;
settingsBox.insertBefore(installSection, settingsBox.querySelector("#settings-message"));


// ===== 19. 아이폰 캘린더 연결 (3-2에서 맨 아래에 추가) =====

const ICLOUD_FUNCTION = "icloud-calendar";   // Supabase에 만든 심부름꾼 이름

// 🧑‍💼 심부름꾼에게 부탁하기 (성공하면 결과, 실패하면 이유를 알려 줘요)
async function callIcloud(body) {
  if (!sbClient || !currentUser) throw new Error("먼저 로그인해 주세요.");
  if (!navigator.onLine) throw new Error("인터넷에 연결되어 있지 않아요.");

  const result = await sbClient.functions.invoke(ICLOUD_FUNCTION, {
    body: Object.assign({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone }, body)
  });

  if (result.error) {
    let message = result.error.message || "알 수 없는 문제";
    try {
      const detail = await result.error.context.json();   // 심부름꾼이 보낸 한국어 안내
      if (detail && detail.error) message = detail.error;
    } catch (error) {
      // 안내를 못 읽으면 기본 문구 그대로
    }
    if (message.includes("Failed to send") || message.includes("404")) {
      message = "심부름꾼을 찾지 못했어요. Supabase에서 이름이 '" + ICLOUD_FUNCTION + "'인지, 배포(Deploy)했는지 확인해 주세요.";
    }
    throw new Error(message);
  }
  return result.data;
}

// ⚙️ 설정 창에 "아이폰 캘린더" 칸 추가
const icloudSection = document.createElement("div");
icloudSection.className = "settings-section";
icloudSection.innerHTML = `
  <h4>🍎 아이폰 캘린더</h4>
  <p>Supabase 심부름꾼이 내 아이폰 캘린더에 잘 연결되는지 확인해요.</p>
  <div class="settings-buttons">
    <button type="button" id="icloud-test-button">연결 확인</button>
  </div>
  <div id="icloud-result" class="icloud-result"></div>
`;
settingsBox.insertBefore(icloudSection, accountSection.nextSibling);

const icloudTestButton = document.getElementById("icloud-test-button");
const icloudResult = document.getElementById("icloud-result");

icloudTestButton.addEventListener("click", async function () {
  icloudTestButton.disabled = true;
  icloudTestButton.textContent = "확인 중...";
  icloudResult.className = "icloud-result";
  icloudResult.textContent = "아이폰 캘린더에 연결하는 중이에요. (몇 초 걸릴 수 있어요)";

  try {
    const data = await callIcloud({ action: "calendars" });
    const calendars = data.calendars || [];

    icloudResult.innerHTML = "";
    const title = document.createElement("div");
    title.textContent = "✅ 연결됐어요! 아이폰 캘린더 " + calendars.length + "개를 찾았어요.";
    icloudResult.appendChild(title);

    const list = document.createElement("ul");
    list.className = "icloud-calendar-list";
    calendars.forEach(function (calendar) {
      const li = document.createElement("li");
      const dot = document.createElement("span");
      dot.className = "icloud-dot";
      dot.style.backgroundColor = calendar.color;
      li.appendChild(dot);
      li.appendChild(document.createTextNode(calendar.name));
      list.appendChild(li);
    });
    icloudResult.appendChild(list);
  } catch (error) {
    icloudResult.className = "icloud-result error";
    icloudResult.textContent = "⚠️ " + error.message;
  }

  icloudTestButton.disabled = false;
  icloudTestButton.textContent = "연결 확인";
});


// ===== 20. 아이폰 일정을 달력에 보여 주기 (3-3에서 맨 아래에 추가) =====
//
//  📦 이렇게 동작해요
//   - 심부름꾼에게 "지난달 ~ 3달 뒤" 아이폰 일정을 받아와요.
//   - 받아온 일정은 이 기기에만 잠깐 보관해요. (서버 장부에는 넣지 않아요)
//   - 달력, 날짜 창, 투데이 화면에 🍎 표시와 함께 보여 줘요.

const APPLE_CACHE_KEY = "appleEventsCache";
const APPLE_SHOW_KEY = "showAppleEvents";
const APPLE_REFRESH_GAP = 5 * 60 * 1000;   // 5분 안에는 다시 받지 않기

let appleCache = null;      // { fetchedAt, events: [...] }
let appleLoading = false;

try {
  appleCache = JSON.parse(localStorage.getItem(APPLE_CACHE_KEY));
} catch (error) {
  appleCache = null;
}

function appleEnabled() {
  return localStorage.getItem(APPLE_SHOW_KEY) !== "off";
}

// 그 날짜에 걸쳐 있는 아이폰 일정 (여러 날짜에 걸친 일정도 포함)
function getAppleEventsOn(dateKey) {
  if (!appleEnabled() || !appleCache || !appleCache.events) return [];
  return appleCache.events
    .filter(function (ev) { return ev.date <= dateKey && dateKey <= ev.endDate; })
    .map(function (ev) {
      return {
        id: "apple:" + ev.id,
        apple: true,
        date: dateKey,
        time: ev.date === dateKey ? ev.time : "",   // 이어지는 날은 "종일"처럼
        title: "🍎 " + ev.title,
        calendarName: ev.calendarName,
        calendarColor: ev.calendarColor
      };
    });
}

// 🔗 연결하기: "그 날짜의 일정" 목록에 아이폰 일정도 섞기
//    (그래서 달력, 날짜 창, 투데이, 이번 주가 모두 자동으로 아이폰 일정을 보여 줘요)
const getEventsOnBeforeApple = getEventsOn;
getEventsOn = function (dateKey) {
  return getEventsOnBeforeApple(dateKey)
    .concat(getAppleEventsOn(dateKey))
    .sort(function (a, b) { return a.time.localeCompare(b.time); });
};

// 🗑️ 아이폰 일정은 플래너에서 지울 수 없어요 (3-4에서 가능해져요)
const deleteEventBeforeApple = deleteEvent;
deleteEvent = function (id) {
  if (String(id).startsWith("apple:")) return;
  deleteEventBeforeApple(id);
};

// 🎨 달력 칸: 아이폰 일정에 캘린더 색 입히기
const renderCalendarItemsBeforeApple = renderCalendarItems;
renderCalendarItems = function () {
  renderCalendarItemsBeforeApple();
  if (!appleEnabled()) return;

  Object.keys(calendarCells).forEach(function (key) {
    const dayEvents = getEventsOn(key);
    if (!dayEvents.some(function (ev) { return ev.apple; })) return;

    // 칸 안의 앞쪽 표시들이 일정 순서와 같아요
    const chips = calendarCells[key].querySelectorAll(".cal-chip.event");
    dayEvents.forEach(function (ev, i) {
      if (!ev.apple || !chips[i]) return;
      chips[i].classList.add("apple");
      chips[i].style.borderLeftColor = ev.calendarColor;
      chips[i].title = ev.calendarName;
    });
  });
};

// 📅 날짜 창: 아이폰 일정에는 "삭제" 대신 캘린더 이름 표시
const renderDayPanelBeforeApple = renderDayPanel;
renderDayPanel = function () {
  renderDayPanelBeforeApple();
  if (!selectedDate) return;

  const dayEvents = getEventsOn(selectedDate);
  const rows = dayEventList.querySelectorAll("li:not(.empty)");
  dayEvents.forEach(function (ev, i) {
    if (!ev.apple || !rows[i]) return;
    const deleteButton = rows[i].querySelector(".delete-button");
    if (deleteButton) deleteButton.remove();
    const tag = document.createElement("span");
    tag.className = "apple-tag";
    const dot = document.createElement("span");
    dot.className = "icloud-dot";
    dot.style.backgroundColor = ev.calendarColor;
    tag.appendChild(dot);
    tag.appendChild(document.createTextNode(ev.calendarName));
    rows[i].appendChild(tag);
  });
};

// 모든 화면에 아이폰 일정 다시 그리기
function redrawAppleEverywhere() {
  renderCalendarItems();
  renderDayPanel();
  renderToday();
}

// 📥 심부름꾼에게 아이폰 일정 받아오기
async function loadAppleEvents(force) {
  if (!appleEnabled() || !currentUser || !navigator.onLine || appleLoading) return;
  if (!force && appleCache && Date.now() - appleCache.fetchedAt < APPLE_REFRESH_GAP) return;

  appleLoading = true;
  setAppleStatus("🍎 아이폰 일정 불러오는 중...");
  appleRefreshButton.disabled = true;

  // 받아올 기간: 지난달 1일 ~ 3달 뒤 마지막 날
  const now = new Date();
  const start = getDateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const end = getDateKey(new Date(now.getFullYear(), now.getMonth() + 4, 0));

  try {
    const data = await callIcloud({ action: "events", start: start, end: end });
    appleCache = { fetchedAt: Date.now(), events: data.events || [] };
    localStorage.setItem(APPLE_CACHE_KEY, JSON.stringify(appleCache));
    setAppleStatus("🍎 " + appleCache.events.length + "개 · " + new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) + " 업데이트");
    redrawAppleEverywhere();
  } catch (error) {
    setAppleStatus("⚠️ 아이폰 일정을 못 불러왔어요: " + error.message);
  }

  appleLoading = false;
  appleRefreshButton.disabled = false;
}

// 🍎 달력 제목 옆에 "새로고침" 버튼 달기
const appleRefreshButton = document.createElement("button");
appleRefreshButton.type = "button";
appleRefreshButton.className = "apple-refresh-button";
appleRefreshButton.textContent = "🍎 새로고침";
appleRefreshButton.title = "아이폰 일정 다시 불러오기";
const calHeaderButtons = document.createElement("div");
calHeaderButtons.className = "cal-header-buttons";
calendarTodayButton.replaceWith(calHeaderButtons);
calHeaderButtons.appendChild(appleRefreshButton);
calHeaderButtons.appendChild(calendarTodayButton);
appleRefreshButton.addEventListener("click", function () { loadAppleEvents(true); });

// ⚙️ 설정 창의 "아이폰 캘린더" 칸에 스위치와 상태 추가
const appleToggleLabel = document.createElement("label");
appleToggleLabel.className = "apple-toggle";
appleToggleLabel.innerHTML = '<input type="checkbox" id="apple-show-toggle"> 달력에 아이폰 일정 보여 주기';
icloudSection.insertBefore(appleToggleLabel, icloudResult);

const appleStatus = document.createElement("p");
appleStatus.className = "apple-status";
icloudSection.insertBefore(appleStatus, icloudResult);

function setAppleStatus(text) {
  appleStatus.textContent = text;
}

const appleShowToggle = document.getElementById("apple-show-toggle");
appleShowToggle.checked = appleEnabled();
appleRefreshButton.classList.toggle("hidden", !appleEnabled());
appleShowToggle.addEventListener("change", function () {
  localStorage.setItem(APPLE_SHOW_KEY, appleShowToggle.checked ? "on" : "off");
  appleRefreshButton.classList.toggle("hidden", !appleShowToggle.checked);
  redrawAppleEverywhere();
  if (appleShowToggle.checked) loadAppleEvents(true);
});

if (appleCache && appleCache.events) {
  setAppleStatus("🍎 " + appleCache.events.length + "개 · " + new Date(appleCache.fetchedAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) + " 업데이트");
}

// 🔗 연결하기: 로그인하면 아이폰 일정 받아오기 / 로그아웃하면 이 기기에서 지우기
const onUserChangedBeforeApple = onUserChanged;
onUserChanged = async function (user) {
  if (!user && syncedUserId) {
    localStorage.removeItem(APPLE_CACHE_KEY);
  }
  await onUserChangedBeforeApple(user);
  if (user) loadAppleEvents(false);
};

// 앱으로 돌아오면 (5분 넘었으면) 다시 받아오기
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible") loadAppleEvents(false);
});

// 📂 처음 열 때: 보관해 둔 아이폰 일정으로 바로 그리기
redrawAppleEverywhere();


// ===== 21. 아이폰 캘린더에 일정 넣고 지우기 (3-4에서 맨 아래에 추가) =====
//
//  🛡️ 안전장치
//   - 일정은 기본으로 "플래너에만" 저장해요. 아이폰 캘린더는 직접 골랐을 때만 저장돼요.
//   - 아이폰 일정을 지울 때는 한 번 더 물어봐요.
//   - 반복 일정은 플래너에서 지울 수 없어요. (모든 회차가 사라질 수 있어서)

const APPLE_CALENDARS_KEY = "appleCalendarsCache";
const APPLE_TARGET_KEY = "appleTargetCalendar";

let appleCalendars = null;   // [{ url, name, color }]
try {
  appleCalendars = JSON.parse(localStorage.getItem(APPLE_CALENDARS_KEY));
} catch (error) {
  appleCalendars = null;
}

// 📚 아이폰 캘린더 목록 받아오기 (처음 한 번, 또는 새로고침할 때)
async function loadAppleCalendars() {
  if (!appleEnabled() || !currentUser || !navigator.onLine) return;
  try {
    const data = await callIcloud({ action: "calendars" });
    appleCalendars = data.calendars || [];
    localStorage.setItem(APPLE_CALENDARS_KEY, JSON.stringify(appleCalendars));
    fillAppleTargetOptions();
  } catch (error) {
    // 목록을 못 받아와도 "플래너에만"은 계속 쓸 수 있어요
  }
}

// 🏗️ 날짜 창의 일정 입력칸 위에 "저장할 곳" 고르는 칸 달기
const appleTargetRow = document.createElement("div");
appleTargetRow.className = "apple-target-row";
appleTargetRow.innerHTML = '<span>저장할 곳</span><select id="apple-target-select"></select>';
dayEventForm.parentNode.insertBefore(appleTargetRow, dayEventForm);
const appleTargetSelect = document.getElementById("apple-target-select");

const applePanelStatus = document.createElement("p");
applePanelStatus.className = "apple-panel-status";
dayEventForm.parentNode.insertBefore(applePanelStatus, dayEventForm.nextSibling);

function setApplePanelStatus(text, isError) {
  applePanelStatus.textContent = text;
  applePanelStatus.classList.toggle("error", !!isError);
}

// 고를 수 있는 곳: 📅 플래너에만 + 🍎 내 아이폰 캘린더들
function fillAppleTargetOptions() {
  const remembered = localStorage.getItem(APPLE_TARGET_KEY) || "planner";
  appleTargetSelect.innerHTML = "";

  const plannerOption = document.createElement("option");
  plannerOption.value = "planner";
  plannerOption.textContent = "📅 플래너에만";
  appleTargetSelect.appendChild(plannerOption);

  if (appleEnabled() && appleCalendars) {
    appleCalendars.forEach(function (calendar) {
      const option = document.createElement("option");
      option.value = calendar.url;
      option.textContent = "🍎 아이폰 · " + calendar.name;
      appleTargetSelect.appendChild(option);
    });
  }

  const exists = Array.from(appleTargetSelect.options).some(function (o) { return o.value === remembered; });
  appleTargetSelect.value = exists ? remembered : "planner";
  appleTargetRow.classList.toggle("hidden", appleTargetSelect.options.length <= 1);
}

appleTargetSelect.addEventListener("change", function () {
  localStorage.setItem(APPLE_TARGET_KEY, appleTargetSelect.value);
});

// ➕ 아이폰 캘린더에 일정 넣기
async function createAppleEvent(date, time, title) {
  const calendar = (appleCalendars || []).find(function (c) { return c.url === appleTargetSelect.value; });
  const calendarName = calendar ? calendar.name : "아이폰";
  setApplePanelStatus("🍎 아이폰 '" + calendarName + "' 캘린더에 저장하는 중...");

  try {
    await callIcloud({ action: "create", calendarUrl: appleTargetSelect.value, date: date, time: time, title: title });
    setApplePanelStatus("✅ 아이폰 '" + calendarName + "' 캘린더에 저장했어요." + (time ? " (1시간짜리 일정이에요)" : ""));
    await loadAppleEvents(true);   // 달력에 바로 보이게 다시 받아오기
  } catch (error) {
    setApplePanelStatus("⚠️ 저장하지 못했어요: " + error.message, true);
    // 쓴 내용을 다시 칸에 돌려놓기 (다시 시도할 수 있게)
    dayEventTitle.value = title;
    dayEventTime.value = time;
  }
}

// 🔗 연결하기: 날짜 창에서 일정을 추가할 때, "저장할 곳"이 아이폰이면 아이폰 캘린더로
const addEventBeforeAppleWrite = addEvent;
addEvent = function (date, time, title) {
  if (selectedDate && appleTargetSelect.value !== "planner") {
    createAppleEvent(date, time, title);
    return;
  }
  addEventBeforeAppleWrite(date, time, title);
};

// 아이폰 일정에 "주소(href)"와 "반복인지" 정보 붙이기 (지울 때 필요해요)
const getAppleEventsOnBeforeWrite = getAppleEventsOn;
getAppleEventsOn = function (dateKey) {
  return getAppleEventsOnBeforeWrite(dateKey).map(function (ev) {
    const raw = appleCache.events.find(function (r) { return "apple:" + r.id === ev.id; });
    ev.href = raw ? raw.href : "";
    ev.repeating = raw ? !!raw.repeating : false;
    ev.plainTitle = raw ? raw.title : ev.title;
    return ev;
  });
};

// 🗑️ 아이폰 일정 지우기
async function deleteAppleEvent(ev) {
  const ok = confirm("아이폰 캘린더에서 '" + ev.plainTitle + "' 일정을 지울까요?\n아이폰에서도 사라지고, 되돌릴 수 없어요.");
  if (!ok) return;

  setApplePanelStatus("🍎 아이폰 캘린더에서 지우는 중...");
  try {
    await callIcloud({ action: "delete", href: ev.href });
    setApplePanelStatus("✅ 아이폰 캘린더에서 지웠어요.");
    await loadAppleEvents(true);
  } catch (error) {
    setApplePanelStatus("⚠️ 지우지 못했어요: " + error.message, true);
  }
}

// 📅 날짜 창: 아이폰 일정에 "삭제" 버튼 (반복 일정은 "반복" 표시만)
const renderDayPanelBeforeAppleWrite = renderDayPanel;
renderDayPanel = function () {
  renderDayPanelBeforeAppleWrite();
  if (!selectedDate) return;

  const dayEvents = getEventsOn(selectedDate);
  const rows = dayEventList.querySelectorAll("li:not(.empty)");
  dayEvents.forEach(function (ev, i) {
    if (!ev.apple || !rows[i]) return;

    if (ev.repeating) {
      const repeatTag = document.createElement("span");
      repeatTag.className = "apple-repeat-tag";
      repeatTag.textContent = "🔁 반복";
      repeatTag.title = "반복 일정은 아이폰 캘린더 앱에서 지워 주세요";
      rows[i].appendChild(repeatTag);
    } else if (ev.href) {
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "삭제";
      deleteButton.className = "delete-button";
      deleteButton.addEventListener("click", function () {
        deleteAppleEvent(ev);
      });
      rows[i].appendChild(deleteButton);
    }
  });
};

// 날짜 창을 열 때마다 "저장할 곳" 목록 맞추기 (없으면 받아오기)
const openDayPanelBeforeAppleWrite = openDayPanel;
openDayPanel = function (key) {
  setApplePanelStatus("");
  fillAppleTargetOptions();
  openDayPanelBeforeAppleWrite(key);
  if (!appleCalendars) loadAppleCalendars();
};

// 🍎 새로고침을 누르면 캘린더 목록도 같이 새로
appleRefreshButton.addEventListener("click", loadAppleCalendars);

// 아이폰 일정 보여 주기를 끄면 "저장할 곳"도 플래너만
appleShowToggle.addEventListener("change", function () {
  fillAppleTargetOptions();
  if (appleShowToggle.checked && !appleCalendars) loadAppleCalendars();
});

// 로그아웃하면 캘린더 목록도 이 기기에서 지우기
const onUserChangedBeforeAppleWrite = onUserChanged;
onUserChanged = async function (user) {
  if (!user && syncedUserId) {
    localStorage.removeItem(APPLE_CALENDARS_KEY);
    localStorage.removeItem(APPLE_TARGET_KEY);
  }
  await onUserChangedBeforeAppleWrite(user);
  if (user && !appleCalendars) loadAppleCalendars();
};

// 📂 처음 열 때
fillAppleTargetOptions();


// ===== 22. 3-4 보완: "저장할 곳"이 항상 보이고, 못 불러오면 이유 알려 주기 =====

// "저장할 곳" 칸은 아이폰 일정 보여 주기가 켜져 있으면 항상 보여요
const fillAppleTargetOptionsBeforeFix = fillAppleTargetOptions;
fillAppleTargetOptions = function () {
  fillAppleTargetOptionsBeforeFix();
  appleTargetRow.classList.toggle("hidden", !appleEnabled());
};

// 아이폰 캘린더 목록을 받아오면서, 안 되면 날짜 창에 이유를 보여 줘요
loadAppleCalendars = async function () {
  if (!appleEnabled()) return;
  if (!currentUser) {
    setApplePanelStatus("로그인한 뒤에 아이폰 캘린더를 고를 수 있어요.");
    return;
  }
  if (!navigator.onLine) {
    setApplePanelStatus("인터넷이 연결되면 아이폰 캘린더를 고를 수 있어요.");
    return;
  }

  setApplePanelStatus("🍎 아이폰 캘린더 목록을 불러오는 중...");
  try {
    const data = await callIcloud({ action: "calendars" });
    appleCalendars = data.calendars || [];
    localStorage.setItem(APPLE_CALENDARS_KEY, JSON.stringify(appleCalendars));
    fillAppleTargetOptions();
    setApplePanelStatus(appleCalendars.length > 0 ? "" : "⚠️ 일정을 넣을 수 있는 아이폰 캘린더를 찾지 못했어요.", appleCalendars.length === 0);
  } catch (error) {
    setApplePanelStatus("⚠️ 아이폰 캘린더 목록을 못 불러왔어요: " + error.message, true);
  }
};

// 🍎 새로고침 버튼도 새 방식으로
appleRefreshButton.addEventListener("click", function () {
  if (selectedDate) loadAppleCalendars();
});

// 📂 지금 바로 한 번 맞추기
fillAppleTargetOptions();


// ===== 23. 아이폰 일정 고치기 + 끝나는 시간 (맨 아래에 추가) =====

// ⏰ 아이폰에 새로 넣을 때 "끝나는 시간" 칸 (아이폰 캘린더를 골랐을 때만 보여요)
const appleNewEndLabel = document.createElement("label");
appleNewEndLabel.className = "apple-end-label";
appleNewEndLabel.innerHTML = '끝 <input type="time" id="apple-new-end">';
appleTargetRow.appendChild(appleNewEndLabel);
const appleNewEnd = document.getElementById("apple-new-end");

function updateAppleEndVisibility() {
  appleNewEndLabel.classList.toggle("hidden", appleTargetSelect.value === "planner");
}
appleTargetSelect.addEventListener("change", updateAppleEndVisibility);

const fillAppleTargetOptionsBeforeEnd = fillAppleTargetOptions;
fillAppleTargetOptions = function () {
  fillAppleTargetOptionsBeforeEnd();
  updateAppleEndVisibility();
};

// ➕ 아이폰 캘린더에 넣기 (이제 끝나는 시간도 같이 보내요)
createAppleEvent = async function (date, time, title) {
  const endTime = time ? appleNewEnd.value : "";
  const calendar = (appleCalendars || []).find(function (c) { return c.url === appleTargetSelect.value; });
  const calendarName = calendar ? calendar.name : "아이폰";
  setApplePanelStatus("🍎 아이폰 '" + calendarName + "' 캘린더에 저장하는 중...");

  try {
    await callIcloud({ action: "create", calendarUrl: appleTargetSelect.value, date: date, time: time, endTime: endTime, title: title });
    let when = "";
    if (time) when = endTime ? " (" + time + " ~ " + endTime + ")" : " (끝나는 시간을 비워서 1시간짜리로 넣었어요)";
    setApplePanelStatus("✅ 아이폰 '" + calendarName + "' 캘린더에 저장했어요." + when);
    appleNewEnd.value = "";
    await loadAppleEvents(true);
  } catch (error) {
    setApplePanelStatus("⚠️ 저장하지 못했어요: " + error.message, true);
    dayEventTitle.value = title;   // 다시 시도할 수 있게 쓴 내용 돌려놓기
    dayEventTime.value = time;
  }
};

// 아이폰 일정에 원래 정보(raw)를 붙여 두기 (고칠 때 필요해요)
const getAppleEventsOnBeforeEdit = getAppleEventsOn;
getAppleEventsOn = function (dateKey) {
  return getAppleEventsOnBeforeEdit(dateKey).map(function (ev) {
    ev.raw = appleCache.events.find(function (r) { return "apple:" + r.id === ev.id; }) || null;
    return ev;
  });
};

// 날짜 사이가 며칠인지
function daysBetween(fromKey, toKey) {
  const a = fromKey.split("-").map(Number);
  const b = toKey.split("-").map(Number);
  return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
}

// 🏗️ 날짜 창에 "고치기 상자" 만들기 (평소엔 숨겨 둬요)
const appleEditBox = document.createElement("div");
appleEditBox.className = "apple-edit-box hidden";
appleEditBox.innerHTML = `
  <div class="apple-edit-head">✏️ 아이폰 일정 고치기 <small id="apple-edit-calendar"></small></div>
  <input type="text" id="apple-edit-title" placeholder="제목" autocomplete="off">
  <div class="apple-edit-row">
    <input type="date" id="apple-edit-date">
    <input type="time" id="apple-edit-start">
    <span>~</span>
    <input type="time" id="apple-edit-end">
  </div>
  <p class="apple-edit-hint">시작 시간을 비우면 하루 종일 일정이 돼요. 끝나는 시간을 비우면 1시간짜리가 돼요.</p>
  <div class="apple-edit-actions">
    <button type="button" id="apple-edit-cancel">취소</button>
    <button type="button" id="apple-edit-save" class="primary">저장</button>
  </div>
`;
appleTargetRow.parentNode.insertBefore(appleEditBox, appleTargetRow);

const appleEditCalendar = document.getElementById("apple-edit-calendar");
const appleEditTitle = document.getElementById("apple-edit-title");
const appleEditDate = document.getElementById("apple-edit-date");
const appleEditStart = document.getElementById("apple-edit-start");
const appleEditEnd = document.getElementById("apple-edit-end");
const appleEditSave = document.getElementById("apple-edit-save");

let appleEditing = null;   // 지금 고치고 있는 아이폰 일정 (원래 정보)

function openAppleEdit(raw) {
  appleEditing = raw;
  appleEditCalendar.textContent = "· " + raw.calendarName;
  appleEditTitle.value = raw.title;
  appleEditDate.value = raw.date;
  appleEditStart.value = raw.time || "";
  appleEditEnd.value = raw.time && raw.endDate === raw.date ? raw.endTime || "" : "";
  appleEditBox.classList.remove("hidden");
  setApplePanelStatus("");
  appleEditTitle.focus();
  appleEditBox.scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeAppleEdit() {
  appleEditing = null;
  appleEditBox.classList.add("hidden");
}

document.getElementById("apple-edit-cancel").addEventListener("click", closeAppleEdit);

// 💾 고친 내용 저장
appleEditSave.addEventListener("click", async function () {
  if (!appleEditing) return;
  const raw = appleEditing;
  const title = appleEditTitle.value.trim();
  const date = appleEditDate.value;
  const time = appleEditStart.value;
  const endTime = time ? appleEditEnd.value : "";

  if (!title) {
    setApplePanelStatus("⚠️ 제목을 써 주세요.", true);
    return;
  }
  if (!date) {
    setApplePanelStatus("⚠️ 날짜를 골라 주세요.", true);
    return;
  }

  // 여러 날짜에 걸친 종일 일정은, 기간 길이를 그대로 유지해요
  let endDate = "";
  if (!time) {
    const span = raw.allDay ? Math.max(0, daysBetween(raw.date, raw.endDate)) : 0;
    const end = new Date(date + "T00:00:00");
    end.setDate(end.getDate() + span);
    endDate = getDateKey(end);
  }

  const ok = confirm("아이폰 캘린더의 '" + raw.title + "' 일정을 이렇게 바꿀까요?\n아이폰에서도 바뀌어요.");
  if (!ok) return;

  appleEditSave.disabled = true;
  setApplePanelStatus("🍎 아이폰 캘린더의 일정을 고치는 중...");
  try {
    await callIcloud({ action: "update", href: raw.href, title: title, date: date, time: time, endTime: endTime, endDate: endDate });
    closeAppleEdit();
    setApplePanelStatus("✅ 아이폰 캘린더의 일정을 고쳤어요." + (date !== raw.date ? " (" + formatDateKorean(date) + "로 옮겼어요)" : ""));
    await loadAppleEvents(true);
  } catch (error) {
    setApplePanelStatus("⚠️ 고치지 못했어요: " + error.message, true);
  }
  appleEditSave.disabled = false;
});

// 📅 날짜 창: 아이폰 일정에 "수정" 버튼 달기 (반복 일정은 빼고)
const renderDayPanelBeforeAppleEdit = renderDayPanel;
renderDayPanel = function () {
  renderDayPanelBeforeAppleEdit();
  if (!selectedDate) return;

  const dayEvents = getEventsOn(selectedDate);
  const rows = dayEventList.querySelectorAll("li:not(.empty)");
  dayEvents.forEach(function (ev, i) {
    if (!ev.apple || !rows[i] || ev.repeating || !ev.raw || !ev.href) return;
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "수정";
    editButton.className = "apple-edit-button";
    editButton.addEventListener("click", function () {
      openAppleEdit(ev.raw);
    });
    const deleteButton = rows[i].querySelector(".delete-button");
    rows[i].insertBefore(editButton, deleteButton);
  });
};

// 날짜 창을 새로 열면 고치기 상자는 닫아 두기
const openDayPanelBeforeAppleEdit = openDayPanel;
openDayPanel = function (key) {
  closeAppleEdit();
  appleNewEnd.value = "";
  openDayPanelBeforeAppleEdit(key);
};

// 📂 처음 열 때
updateAppleEndVisibility();