
const DEFAULT_HABITS = [
  { id: 1, name: "Drink 8 glasses of water", emoji: "💧", streak: 0, completed: false },
  { id: 2, name: "Read for 20 minutes", emoji: "📚", streak: 0, completed: false },
  { id: 3, name: "Exercise for 30 minutes", emoji: "🏃", streak: 0, completed: false },
  { id: 4, name: "Meditate for 10 minutes", emoji: "🧘", streak: 0, completed: false },
  { id: 5, name: "Sleep on time", emoji: "🌙", streak: 0, completed: false }
];

const STORAGE_KEY = "habitly-habits";
const TODAY_KEY = "habitly-last-date";

let habits = loadHabits();
let activeFilter = "all";

function getDateDaysAgo(daysAgo) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getCompletedDates(habit) {
  if (!Array.isArray(habit.completionHistory)) {
    habit.completionHistory = [];
  }

  return habit.completionHistory;
}

function loadHabits() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : DEFAULT_HABITS.map(h => ({ ...h }));
  } catch {
    return DEFAULT_HABITS.map(h => ({ ...h }));
  }
}

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function calculateStreak(habit) {
  const history = getCompletedDates(habit);
  let streak = 0;
  let daysAgo = 0;

  if (!history.includes(getDateDaysAgo(0))) {
    daysAgo = 1;
  }

  while (history.includes(getDateDaysAgo(daysAgo))) {
    streak++;
    daysAgo++;
  }

  return streak;
}

function renderHabits() {
  const list = document.getElementById("habit-list");
  const empty = document.getElementById("empty-message");

  list.innerHTML = "";

  const visibleHabits = habits.filter(habit => {
    if (activeFilter === "done") return habit.completed;
    if (activeFilter === "pending") return !habit.completed;
    return true;
  });

  empty.hidden = visibleHabits.length > 0;

  if (visibleHabits.length === 0) {
    empty.textContent = habits.length === 0
      ? "No habits yet. Add your first habit!"
      : "No habits match this filter.";
  }

  visibleHabits.forEach(habit => {
    const card = document.createElement("article");
    card.className = "habit-card";

    if (habit.completed) {
      card.classList.add("is-complete");
    }

    const name = document.createElement("h3");
    name.textContent = `${habit.emoji} ${habit.name}`;

    const streak = document.createElement("p");
    streak.textContent = `🔥 Streak: ${calculateStreak(habit)} days`;

    const status = document.createElement("p");
    status.textContent = habit.completed
      ? "✅ Completed today"
      : "⏳ Not completed";

    const actions = document.createElement("div");
    actions.className = "habit-actions";

    const complete = document.createElement("button");
    complete.textContent = habit.completed ? "Undo" : "Complete";

    if (habit.completed) {
      complete.classList.add("completed");
    }

    complete.addEventListener("click", () => {
      const today = getDateDaysAgo(0);
      const history = getCompletedDates(habit);

      habit.completed = !habit.completed;

      if (habit.completed) {
        if (!history.includes(today)) {
          history.push(today);
        }
      } else {
        habit.completionHistory = history.filter(date => date !== today);
      }

      saveHabits();
      renderHabits();
    });

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.className = "delete-button";

    remove.addEventListener("click", () => {
      habits = habits.filter(h => h.id !== habit.id);
      saveHabits();
      renderHabits();
    });

    actions.append(complete, remove);
    card.append(name, streak, status, actions);
    list.appendChild(card);
  });

  updateProgress();
  renderWeeklyChart();
}

function renderWeeklyChart() {
  const chart = document.getElementById("weekly-chart");

  if (!chart) return;

  chart.innerHTML = "";

  for (let i = 6; i >= 0; i--) {
    const date = getDateDaysAgo(i);

    const count = habits.filter(habit =>
      getCompletedDates(habit).includes(date)
    ).length;

    const bar = document.createElement("div");
    bar.className = "chart-bar";

    const value = document.createElement("span");
    value.textContent = count;

    const column = document.createElement("div");
    column.className = "chart-column";
    column.style.height = `${Math.max(8, count * 20)}px`;
    column.title = `${count} habits completed`;

    const label = document.createElement("span");
    label.textContent = new Date(date + "T12:00:00")
      .toLocaleDateString("en", { weekday: "short" });

    bar.append(value, column, label);
    chart.appendChild(bar);
  }
}

function updateProgress() {
  const total = habits.length;
  const done = habits.filter(h => h.completed).length;

  document.getElementById("completed-count").textContent =
    `${done}/${total} habits`;

  const bestStreak = habits.reduce(
    (max, habit) => Math.max(max, calculateStreak(habit)),
    0
  );

  document.getElementById("best-streak").textContent =
    `${bestStreak} days`;

  const today = getDateDaysAgo(0);
  const weekStart = getDateDaysAgo(6);

  const completedThisWeek = habits.reduce((sum, habit) => {
    return sum + getCompletedDates(habit).filter(
      date => date >= weekStart && date <= today
    ).length;
  }, 0);

  const possible = total * 7;

  document.getElementById("weekly-progress").textContent =
    `${possible ? Math.round(completedThisWeek / possible * 100) : 0}%`;
}

document.getElementById("habit-form").addEventListener("submit", event => {
  event.preventDefault();

  const input = document.getElementById("habit-name");
  const name = input.value.trim();

  if (!name) return;

  habits.push({
    id: Date.now(),
    name,
    emoji: "🌱",
    streak: 0,
    completed: false,
    completionHistory: []
  });

  saveHabits();
  renderHabits();
  input.value = "";
});

function resetDailyStatus() {
  const today = new Date().toDateString();
  const lastDate = localStorage.getItem(TODAY_KEY);

  if (lastDate !== today) {
    habits.forEach(habit => {
      habit.completed = false;
    });

    localStorage.setItem(TODAY_KEY, today);
  }

  // Preserve today's completion for older saved habits.
  habits.forEach(habit => {
    const history = getCompletedDates(habit);

    if (habit.completed && !history.includes(getDateDaysAgo(0))) {
      history.push(getDateDaysAgo(0));
    }
  });

  saveHabits();
}

async function loadDailyQuote() {
  const quote = document.getElementById("daily-quote");
  const author = document.getElementById("quote-author");

  quote.textContent = "Small steps every day lead to big changes.";
  author.textContent = "— Habitly";

  try {
    const response = await fetch("https://dummyjson.com/quotes/random");

    if (!response.ok) throw new Error("Quote unavailable");

    const data = await response.json();

    if (data.quote) {
      quote.textContent = `“${data.quote}”`;
      author.textContent = `— ${data.author || "Unknown"}`;
    }
  } catch {
    // Keep the fallback quote if the API is unavailable.
  }
}

document.getElementById("current-date").textContent =
  new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    document.querySelectorAll(".filter-btn").forEach(btn => {
      btn.classList.toggle("active", btn === button);
    });

    renderHabits();
  });
});

resetDailyStatus();
renderHabits();
loadDailyQuote();
