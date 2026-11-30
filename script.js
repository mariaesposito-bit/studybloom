"use strict";

/* =========================================================
   StudyBloom - script.js
   Tudo roda no navegador; os dados ficam no localStorage.
   ========================================================= */

/* ---------- utilidades ---------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  children.forEach((child) => node.append(child));
  return node;
}

const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* sem armazenamento disponível: o site continua funcionando na sessão */
    }
  }
};

const KEYS = {
  tasks: "studybloom:tasks",
  goals: "studybloom:goals",
  notes: "studybloom:notes",
  name: "studybloom:name",
  theme: "studybloom:theme",
  focus: "studybloom:focus"
};

const pad = (n) => String(n).padStart(2, "0");
const toKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const todayKey = () => toKey(new Date());
const isDateKey = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function formatDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR");
}

function showError(id, message) {
  const box = $(id);
  box.textContent = message;
  box.hidden = false;
}

function clearError(id) {
  const box = $(id);
  box.textContent = "";
  box.hidden = true;
}

function loadList(key, isValid) {
  const data = storage.get(key, []);
  return Array.isArray(data) ? data.filter((item) => item && typeof item === "object" && isValid(item)) : [];
}

/* ---------- estado ---------- */
const state = {
  tasks: loadList(KEYS.tasks, (t) => typeof t.id === "string" && typeof t.name === "string" && typeof t.subject === "string" && isDateKey(t.date)),
  goals: loadList(KEYS.goals, (g) => typeof g.id === "string" && typeof g.text === "string"),
  notes: loadList(KEYS.notes, (n) => typeof n.id === "string" && typeof n.title === "string" && typeof n.content === "string"),
  filterStatus: "all",
  filterSubject: "all",
  calendarMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  selectedDay: todayKey()
};

const saveTasks = () => storage.set(KEYS.tasks, state.tasks);
const saveGoals = () => storage.set(KEYS.goals, state.goals);
const saveNotes = () => storage.set(KEYS.notes, state.notes);

/* ---------- tema ---------- */
function applyTheme(theme) {
  const dark = theme === "dark";
  const button = $("#theme-toggle");
  document.body.classList.toggle("dark", dark);
  button.setAttribute("aria-pressed", String(dark));
  button.textContent = dark ? "Tema escuro: ligado" : "Tema escuro: desligado";
}

$("#theme-toggle").addEventListener("click", () => {
  const next = document.body.classList.contains("dark") ? "light" : "dark";
  storage.set(KEYS.theme, next);
  applyTheme(next);
});

function initTheme() {
  const saved = storage.get(KEYS.theme, null);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}

/* ---------- nome e saudação ---------- */
function renderGreeting() {
  const name = storage.get(KEYS.name, "");
  $("#greeting").textContent = name ? `Olá, ${name}.` : "Olá, estudante.";
}

$("#name-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#student-name");
  const name = input.value.trim().replace(/\s+/g, " ");
  if (name.length < 2) {
    showError("#name-error", "Digite pelo menos 2 letras para salvar o seu nome.");
    input.focus();
    return;
  }
  clearError("#name-error");
  storage.set(KEYS.name, name);
  renderGreeting();
});

/* ---------- tarefas ---------- */
$("#task-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const nameInput = $("#task-name");
  const subjectInput = $("#task-subject");
  const dateInput = $("#task-date");
  const name = nameInput.value.trim().replace(/\s+/g, " ");
  const subject = subjectInput.value;
  const date = dateInput.value;

  if (name.length < 3) {
    showError("#task-error", "Escreva o nome da tarefa com pelo menos 3 letras.");
    nameInput.focus();
    return;
  }
  if (!subject) {
    showError("#task-error", "Escolha a matéria da tarefa.");
    subjectInput.focus();
    return;
  }
  if (!isDateKey(date)) {
    showError("#task-error", "Informe a data de entrega.");
    dateInput.focus();
    return;
  }
  const duplicate = state.tasks.some((t) => t.name.toLowerCase() === name.toLowerCase() && t.subject === subject && t.date === date);
  if (duplicate) {
    showError("#task-error", "Essa tarefa já está na lista para essa data.");
    nameInput.focus();
    return;
  }

  clearError("#task-error");
  state.tasks.push({ id: newId(), name, subject, date, done: false });
  saveTasks();
  event.target.reset();
  state.calendarMonth = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, 1);
  state.selectedDay = date;
  refreshAll();
  $("#tasks-status").textContent = `Tarefa adicionada: ${name}.`;
  nameInput.focus();
});

function visibleTasks() {
  return state.tasks
    .filter((task) => {
      if (state.filterStatus === "pending" && task.done) return false;
      if (state.filterStatus === "done" && !task.done) return false;
      if (state.filterSubject !== "all" && task.subject !== state.filterSubject) return false;
      return true;
    })
    .sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

function renderTasks(focusId) {
  const list = $("#tasks-list");
  const tasks = visibleTasks();
  const today = todayKey();
  list.replaceChildren();

  if (tasks.length === 0) {
    const message = state.tasks.length === 0
      ? "Nenhuma tarefa ainda. Preencha o formulário acima para anotar a primeira."
      : "Nenhuma tarefa com esses filtros. Troque a situação ou a matéria para ver outras.";
    list.append(el("li", { className: "empty", textContent: message }));
    return;
  }

  tasks.forEach((task) => {
    const checkId = `task-${task.id}`;
    const check = el("input", { type: "checkbox", id: checkId, checked: task.done });
    check.addEventListener("change", () => {
      task.done = check.checked;
      saveTasks();
      refreshAll(checkId);
      $("#tasks-status").textContent = task.done ? `Concluída: ${task.name}.` : `Reaberta: ${task.name}.`;
    });

    const name = el("span", { className: "task-name", textContent: task.name });
    if (!task.done && task.date < today) name.append(el("span", { className: "badge badge-late", textContent: "atrasada" }));
    if (!task.done && task.date === today) name.append(el("span", { className: "badge badge-today", textContent: "entrega hoje" }));
    const meta = el("span", { className: "task-meta", textContent: `${task.subject}, entrega em ${formatDate(task.date)}` });
    const label = el("label", { className: "task-label", htmlFor: checkId }, [name, meta]);

    const remove = el("button", { type: "button", className: "btn-text", textContent: "Excluir" });
    remove.setAttribute("aria-label", `Excluir a tarefa ${task.name}`);
    remove.addEventListener("click", () => {
      state.tasks = state.tasks.filter((item) => item.id !== task.id);
      saveTasks();
      refreshAll();
      $("#tasks-status").textContent = `Tarefa excluída: ${task.name}.`;
    });

    list.append(el("li", { className: task.done ? "task is-done" : "task" }, [check, label, remove]));
  });

  if (focusId) {
    const target = document.getElementById(focusId);
    if (target) target.focus();
  }
}

$$("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    state.filterStatus = button.dataset.filter;
    $$("[data-filter]").forEach((chip) => chip.setAttribute("aria-pressed", String(chip === button)));
    renderTasks();
  });
});

$("#filter-subject").addEventListener("change", (event) => {
  state.filterSubject = event.target.value;
  renderTasks();
});

$("#clear-done").addEventListener("click", () => {
  const before = state.tasks.length;
  state.tasks = state.tasks.filter((task) => !task.done);
  const removed = before - state.tasks.length;
  if (removed === 0) {
    $("#tasks-status").textContent = "Não há tarefas concluídas para limpar.";
    return;
  }
  saveTasks();
  refreshAll();
  $("#tasks-status").textContent = `${plural(removed, "tarefa concluída removida", "tarefas concluídas removidas")}.`;
});

/* ---------- resumo e matérias ---------- */
function renderSummary() {
  const today = todayKey();
  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.done).length;
  const pending = total - done;
  const late = state.tasks.filter((t) => !t.done && t.date < today).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  let text;
  if (total === 0) text = "Você ainda não cadastrou tarefas. Comece anotando a primeira da semana.";
  else if (pending === 0) text = `Tudo concluído: ${plural(total, "tarefa feita", "tarefas feitas")}. Aproveite para descansar.`;
  else {
    text = `Você concluiu ${done} de ${total} tarefas.`;
    if (late > 0) text += ` ${plural(late, "está atrasada", "estão atrasadas")}.`;
  }

  $("#summary-text").textContent = text;
  $("#pending-tasks").textContent = pending;
  $("#completed-tasks").textContent = done;
  $("#late-tasks").textContent = late;
  const bar = $("#progress-bar");
  bar.value = percent;
  bar.textContent = `${percent}%`;
}

function renderSubjects() {
  $$("[data-subject]").forEach((card) => {
    const subject = card.dataset.subject;
    const open = state.tasks.filter((t) => t.subject === subject && !t.done).sort((a, b) => a.date.localeCompare(b.date));
    const count = $('[data-role="count"]', card);
    if (open.length === 0) count.textContent = "Nenhuma tarefa pendente";
    else count.textContent = `${plural(open.length, "tarefa pendente", "tarefas pendentes")}, a próxima vence em ${formatDate(open[0].date)}`;
  });
}

$$("[data-subject-link]").forEach((link) => {
  link.addEventListener("click", () => {
    state.filterSubject = link.dataset.subjectLink;
    $("#filter-subject").value = state.filterSubject;
    renderTasks();
  });
});

/* ---------- calendário ---------- */
function renderCalendar() {
  const year = state.calendarMonth.getFullYear();
  const month = state.calendarMonth.getMonth();
  const grid = $("#calendar-grid");
  const today = todayKey();
  const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(state.calendarMonth);
  $("#calendar-month").textContent = capitalize(monthName);
  grid.replaceChildren();

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let blank = 0; blank < firstWeekday; blank++) {
    const empty = el("span");
    empty.setAttribute("aria-hidden", "true");
    grid.append(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${pad(month + 1)}-${pad(day)}`;
    const count = state.tasks.filter((t) => t.date === key).length;
    const button = el("button", { type: "button", className: "calendar-day", textContent: String(day) });
    button.dataset.date = key;
    if (key === today) button.classList.add("today");
    if (count > 0) {
      button.classList.add("has-task");
      button.dataset.count = String(count);
    }
    button.setAttribute("aria-pressed", String(key === state.selectedDay));
    button.setAttribute("aria-label", `${day} de ${monthName.split(" ")[0]}${count ? `, ${plural(count, "tarefa", "tarefas")}` : ""}`);
    button.addEventListener("click", () => {
      state.selectedDay = key;
      $$(".calendar-day", grid).forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      renderDayDetails();
    });
    grid.append(button);
  }
  renderDayDetails();
}

function renderDayDetails() {
  const box = $("#day-details");
  const key = state.selectedDay;
  const dayTasks = state.tasks.filter((t) => t.date === key);
  box.replaceChildren(el("h3", { textContent: `Dia ${formatDate(key)}` }));

  if (dayTasks.length === 0) {
    box.append(el("p", { className: "empty", textContent: "Nenhuma tarefa nesse dia. Dia livre para adiantar a matéria." }));
    return;
  }
  const list = el("ul");
  dayTasks.forEach((task) => {
    list.append(el("li", {}, [
      el("strong", { textContent: task.name }),
      el("span", { className: "muted", textContent: ` ${task.subject}${task.done ? ", concluída" : ""}` })
    ]));
  });
  box.append(list);
}

function moveMonth(step) {
  state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() + step, 1);
  renderCalendar();
}
$("#previous-month").addEventListener("click", () => moveMonth(-1));
$("#next-month").addEventListener("click", () => moveMonth(1));
$("#calendar-today").addEventListener("click", () => {
  const now = new Date();
  state.calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  state.selectedDay = todayKey();
  renderCalendar();
});

/* ---------- cronômetro de foco ---------- */
const MODES = {
  focus: { seconds: 25 * 60, ready: "Pronto para começar um período de foco.", running: "Foco em andamento. Uma coisa de cada vez.", done: "Período de foco concluído. Que tal uma pausa de 5 minutos?" },
  break: { seconds: 5 * 60, ready: "Pronto para a pausa. Levante, beba água, respire.", running: "Pausa em andamento. Descanse os olhos.", done: "Pausa concluída. Pronto para outro foco?" }
};

const timer = { mode: "focus", remaining: MODES.focus.seconds, endAt: 0, interval: null };

function formatClock(totalSeconds) {
  return `${pad(Math.floor(totalSeconds / 60))}:${pad(totalSeconds % 60)}`;
}

function renderTimer() {
  const total = MODES[timer.mode].seconds;
  const running = timer.interval !== null;
  $("#pomodoro-display").textContent = formatClock(timer.remaining);
  const bar = $("#pomodoro-progress");
  bar.value = Math.round(((total - timer.remaining) / total) * 100);
  bar.textContent = `${bar.value}%`;
  $("#pomodoro-start").disabled = running;
  $("#pomodoro-pause").disabled = !running;
}

function stopTimer() {
  if (timer.interval !== null) clearInterval(timer.interval);
  timer.interval = null;
}

function getFocusCount() {
  const saved = storage.get(KEYS.focus, null);
  return saved && saved.date === todayKey() && Number.isInteger(saved.count) ? saved.count : 0;
}

function renderFocusCount() {
  $("#focus-count").textContent = getFocusCount();
}

function tick() {
  timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
  if (timer.remaining === 0) {
    stopTimer();
    if (timer.mode === "focus") {
      storage.set(KEYS.focus, { date: todayKey(), count: getFocusCount() + 1 });
      renderFocusCount();
    }
    $("#pomodoro-status").textContent = MODES[timer.mode].done;
  }
  renderTimer();
}

$("#pomodoro-start").addEventListener("click", () => {
  if (timer.interval !== null) return;
  if (timer.remaining <= 0) timer.remaining = MODES[timer.mode].seconds;
  timer.endAt = Date.now() + timer.remaining * 1000;
  timer.interval = setInterval(tick, 250);
  $("#pomodoro-status").textContent = MODES[timer.mode].running;
  renderTimer();
});

$("#pomodoro-pause").addEventListener("click", () => {
  if (timer.interval === null) return;
  timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
  stopTimer();
  $("#pomodoro-status").textContent = "Cronômetro pausado. Continue quando quiser.";
  renderTimer();
});

function resetTimer(mode) {
  stopTimer();
  timer.mode = mode;
  timer.remaining = MODES[mode].seconds;
  $("#pomodoro-status").textContent = MODES[mode].ready;
  renderTimer();
}

$("#pomodoro-reset").addEventListener("click", () => resetTimer(timer.mode));

$$("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    $$("[data-mode]").forEach((chip) => chip.setAttribute("aria-pressed", String(chip === button)));
    resetTimer(button.dataset.mode);
  });
});

/* ---------- metas da semana ---------- */
$("#goal-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#goal-name");
  const text = input.value.trim().replace(/\s+/g, " ");
  if (text.length < 3) {
    showError("#goal-error", "Escreva a meta com pelo menos 3 letras.");
    input.focus();
    return;
  }
  if (state.goals.some((g) => g.text.toLowerCase() === text.toLowerCase())) {
    showError("#goal-error", "Você já tem essa meta na lista.");
    input.focus();
    return;
  }
  clearError("#goal-error");
  state.goals.push({ id: newId(), text, done: false });
  saveGoals();
  input.value = "";
  renderGoals();
  $("#goals-status").textContent = `Meta adicionada: ${text}.`;
  input.focus();
});

function renderGoals(focusId) {
  const list = $("#goals-list");
  list.replaceChildren();
  const done = state.goals.filter((g) => g.done).length;
  $("#goals-status").textContent = state.goals.length ? `${done} de ${plural(state.goals.length, "meta feita", "metas feitas")}.` : "";

  if (state.goals.length === 0) {
    list.append(el("li", { className: "empty", textContent: "Nenhuma meta por enquanto. Que tal definir a primeira?" }));
    return;
  }

  state.goals.forEach((goal) => {
    const checkId = `goal-${goal.id}`;
    const check = el("input", { type: "checkbox", id: checkId, checked: goal.done });
    check.addEventListener("change", () => {
      goal.done = check.checked;
      saveGoals();
      renderGoals(checkId);
    });
    const label = el("label", { htmlFor: checkId, textContent: goal.text });
    const remove = el("button", { type: "button", className: "btn-text", textContent: "Excluir" });
    remove.setAttribute("aria-label", `Excluir a meta ${goal.text}`);
    remove.addEventListener("click", () => {
      state.goals = state.goals.filter((item) => item.id !== goal.id);
      saveGoals();
      renderGoals();
      $("#goals-status").textContent = `Meta excluída: ${goal.text}.`;
    });
    list.append(el("li", { className: goal.done ? "goal is-done" : "goal" }, [check, label, remove]));
  });

  if (focusId) {
    const target = document.getElementById(focusId);
    if (target) target.focus();
  }
}

/* ---------- anotações ---------- */
$("#notes-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const titleInput = $("#note-title");
  const contentInput = $("#note-content");
  const title = titleInput.value.trim().replace(/\s+/g, " ");
  const content = contentInput.value.trim();

  if (title.length < 2) {
    showError("#notes-error", "Dê um título à anotação, com pelo menos 2 letras.");
    titleInput.focus();
    return;
  }
  if (content.length < 2) {
    showError("#notes-error", "Escreva o texto da anotação.");
    contentInput.focus();
    return;
  }
  clearError("#notes-error");
  state.notes.unshift({ id: newId(), title, content, date: todayKey() });
  saveNotes();
  event.target.reset();
  renderNotes();
  $("#notes-status").textContent = `Anotação salva: ${title}.`;
  titleInput.focus();
});

function renderNotes() {
  const list = $("#notes-list");
  list.replaceChildren();
  if (state.notes.length === 0) {
    list.append(el("li", { className: "empty", textContent: "Suas anotações aparecem aqui, como post-its na parede." }));
    return;
  }
  state.notes.forEach((note, index) => {
    const remove = el("button", { type: "button", className: "btn-text", textContent: "Excluir" });
    remove.setAttribute("aria-label", `Excluir a anotação ${note.title}`);
    remove.addEventListener("click", () => {
      state.notes = state.notes.filter((item) => item.id !== note.id);
      saveNotes();
      renderNotes();
      $("#notes-status").textContent = `Anotação excluída: ${note.title}.`;
    });
    const when = isDateKey(note.date) ? `Criada em ${formatDate(note.date)}` : "";
    list.append(el("li", { className: `postit postit-${index % 4}` }, [
      el("h4", { textContent: note.title }),
      el("p", { textContent: note.content }),
      el("small", { textContent: when }),
      remove
    ]));
  });
}

/* ---------- navegação: marca a seção atual ---------- */
function setCurrentLink(id) {
  $$(".site-nav a").forEach((link) => {
    if (link.getAttribute("href") === `#${id}`) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
}

function initNavigation() {
  const ids = $$(".site-nav a").map((link) => link.getAttribute("href").slice(1));
  $$(".site-nav a").forEach((link) => {
    link.addEventListener("click", () => setCurrentLink(link.getAttribute("href").slice(1)));
  });
  setCurrentLink(ids[0]);
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setCurrentLink(entry.target.id);
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  ids.forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

/* ---------- inicialização ---------- */
function refreshAll(focusId) {
  renderTasks(focusId);
  renderSummary();
  renderSubjects();
  renderCalendar();
}

function init() {
  initTheme();
  renderGreeting();
  $("#today-label").textContent = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  $$(".field input, .field select, .field textarea, .inline-row input").forEach((field) => {
    field.addEventListener("input", () => {
      const form = field.closest("form");
      const error = form && $(".form-error", form);
      if (error) {
        error.textContent = "";
        error.hidden = true;
      }
    });
  });
  refreshAll();
  renderGoals();
  renderNotes();
  renderFocusCount();
  renderTimer();
  initNavigation();
}

init();
