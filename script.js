
const THEME_KEY = "habitly-theme";
const STORAGE_KEY = "habitly-habits";
const TODAY_KEY = "habitly-last-date";

const DEFAULT_HABITS = [
  { id: 1, name: "Drink 8 glasses of water", emoji: "💧", streak: 0, completed: false },
  { id: 2, name: "Read for 20 minutes", emoji: "📚", streak: 0, completed: false },
  { id: 3, name: "Exercise for 30 minutes", emoji: "🏃", streak: 0, completed: false },
  { id: 4, name: "Meditate for 10 minutes", emoji: "🧘", streak: 0, completed: false },
  { id: 5, name: "Sleep on time", emoji: "🌙", streak: 0, completed: false }
];

const FALLBACK_QUOTES = [
  { quote: "Small steps every day lead to big changes.", author: "Habitly" },
  { quote: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier" },
  { quote: "Great things are done by a series of small things brought together.", author: "Vincent van Gogh" },
  { quote: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { quote: "The secret of getting ahead is getting started.", author: "Mark Twain" }
];

let habits = loadHabits();
let activeFilter = "all";
let previousStreaks = new Map();

// Theme settings

function applyTheme(theme, save = true) {
  document.documentElement.dataset.theme = theme;

  const button = document.getElementById("theme-toggle");

  if (button) {
    button.textContent = theme === "dark" ? "☀️" : "🌙";

    const label = theme === "dark"
      ? "Switch to light mode"
      : "Switch to dark mode";

    button.setAttribute("aria-label", label);
    button.title = label;
  }

  if (save) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Theme still works if storage is unavailable.
    }
  }
}

function initializeTheme() {
  let savedTheme = null;

  try {
    savedTheme = localStorage.getItem(THEME_KEY);
  } catch {
    // Use system preference if storage is unavailable.
  }

  const systemPrefersDark = window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const theme = savedTheme === "dark" || savedTheme === "light"
    ? savedTheme
    : systemPrefersDark ? "dark" : "light";

  applyTheme(theme, false);
}

const themeToggle = document.getElementById("theme-toggle");

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;
    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });
}

initializeTheme();

// Date helpers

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

// Storage

function loadHabits() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        return parsed.map((habit, index) => ({
          ...habit,
          id: habit.id ?? Date.now() + index,
          name: String(habit.name || "Untitled habit"),
          emoji: habit.emoji || "🌱",
          completed: Boolean(habit.completed),
          completionHistory: Array.isArray(habit.completionHistory)
            ? habit.completionHistory
            : []
        }));
      }
    }
  } catch {
    // Load default habits if saved data cannot be read.
  }

  return DEFAULT_HABITS.map(habit => ({
    ...habit,
    completionHistory: []
  }));
}

function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch {
    console.warn("Habitly could not save changes to local storage.");
  }
}

// Streak calculations

function calculateStreak(habit) {
  const history = getCompletedDates(habit);
  let streak = 0;
  let daysAgo = history.includes(getDateDaysAgo(0)) ? 0 : 1;

  while (history.includes(getDateDaysAgo(daysAgo))) {
    streak++;
    daysAgo++;
  }

  return streak;
}

// Form messages

function showFormMessage(message, type = "error") {
  const messageElement = document.getElementById("form-message");

  if (!messageElement) return;

  messageElement.textContent = message;
  messageElement.dataset.type = type;
}

function clearFormMessage() {
  const messageElement = document.getElementById("form-message");

  if (messageElement) {
    messageElement.textContent = "";
    delete messageElement.dataset.type;
  }
}

// Habit rendering

function renderHabits() {
  const list = document.getElementById("habit-list");
  const empty = document.getElementById("empty-message");

  if (!list || !empty) return;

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

    const currentStreak = calculateStreak(habit);
    const streak = document.createElement("p");
    streak.className = "streak";
    streak.textContent = `🔥 Streak: ${currentStreak} days`;

    const oldStreak = previousStreaks.get(habit.id);

    if (oldStreak !== undefined && oldStreak !== currentStreak) {
      streak.classList.add("streak-bump");
    }

    previousStreaks.set(habit.id, currentStreak);

    const status = document.createElement("p");
    status.className = "status";
    status.textContent = habit.completed
      ? "✅ Completed today"
      : "⏳ Not completed";

    const actions = document.createElement("div");
    actions.className = "habit-actions";

    const complete = document.createElement("button");
    complete.type = "button";
    complete.textContent = habit.completed ? "Undo" : "Complete";

    if (habit.completed) {
      complete.classList.add("completed");
    }

    complete.setAttribute(
      "aria-label",
      `${habit.completed ? "Undo completion for" : "Complete"} ${habit.name}`
    );

    complete.addEventListener("click", () => {
      const today = getDateDaysAgo(0);
      const history = getCompletedDates(habit);

      habit.completed = !habit.completed;

      if (habit.completed) {
        if (!history.includes(today)) {
          history.push(today);
        }

        habit.justCompleted = true;
      } else {
        habit.completionHistory = history.filter(date => date !== today);
        habit.justCompleted = false;
      }

      saveHabits();
      renderHabits();
    });

    if (habit.justCompleted) {
      complete.classList.add("button-pop");
      delete habit.justCompleted;

      complete.addEventListener("animationend", () => {
        complete.classList.remove("button-pop");
      }, { once: true });
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.className = "delete-button";
    remove.setAttribute("aria-label", `Delete ${habit.name}`);

    remove.addEventListener("click", () => {
      const confirmed = window.confirm(
        `Are you sure you want to delete "${habit.name}"?`
      );

      if (!confirmed) return;

      habits = habits.filter(item => item.id !== habit.id);
      previousStreaks.delete(habit.id);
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

// Weekly chart

function renderWeeklyChart() {
  const chart = document.getElementById("weekly-chart");
  if (!chart) return;

  chart.innerHTML = "";

  for (let i = 6; i >= 0; i--) {
    const date = getDateDaysAgo(i);
    const isToday = i === 0;

    const count = habits.filter(habit =>
      getCompletedDates(habit).includes(date)
    ).length;

    const percentage = habits.length
      ? Math.round((count / habits.length) * 100)
      : 0;

    const bar = document.createElement("div");
    bar.className = isToday ? "chart-bar today" : "chart-bar";

    const value = document.createElement("span");
    value.textContent = `${percentage}%`;

    const column = document.createElement("div");
    column.className = "chart-column";

    const height = Math.max(8, percentage * 1.2);
    column.style.setProperty("--bar-height", `${height}px`);
    column.style.setProperty("--bar-delay", `${(6 - i) * 55}ms`);
    column.title = `${percentage}% completed (${count}/${habits.length})`;

    const label = document.createElement("span");
    label.textContent = new Date(date + "T12:00:00")
      .toLocaleDateString("en-IN", { weekday: "short" });

    bar.append(value, column, label);
    chart.appendChild(bar);
  }
}

// Progress statistics

function updateProgress() {
  const total = habits.length;
  const done = habits.filter(habit => habit.completed).length;

  const completedCount = document.getElementById("completed-count");
  const bestStreakElement = document.getElementById("best-streak");
  const weeklyProgress = document.getElementById("weekly-progress");

  if (completedCount) {
    completedCount.textContent = `${done}/${total} habits`;
  }

  const bestStreak = habits.reduce(
    (max, habit) => Math.max(max, calculateStreak(habit)),
    0
  );

  if (bestStreakElement) {
    bestStreakElement.textContent = `${bestStreak} days`;
  }

  const today = getDateDaysAgo(0);
  const weekStart = getDateDaysAgo(6);

  const completedThisWeek = habits.reduce((sum, habit) => {
    return sum + getCompletedDates(habit).filter(
      date => date >= weekStart && date <= today
    ).length;
  }, 0);

  const possible = total * 7;

  if (weeklyProgress) {
    weeklyProgress.textContent =
      `${possible ? Math.round((completedThisWeek / possible) * 100) : 0}%`;
  }
}

// Add a new habit

const habitForm = document.getElementById("habit-form");

if (habitForm) {
  habitForm.addEventListener("submit", event => {
    event.preventDefault();

    const input = document.getElementById("habit-name");
    const emojiPicker = document.getElementById("habit-emoji");

    if (!input) return;

    const name = input.value.trim();
    const emoji = emojiPicker ? emojiPicker.value : "🌱";

    if (!name) {
      showFormMessage("Please enter a habit name.");
      input.focus();
      return;
    }

    const duplicate = habits.some(
      habit => habit.name.trim().toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      showFormMessage("This habit already exists. Try a different name.");
      input.focus();
      return;
    }

    habits.push({
      id: Date.now(),
      name,
      emoji,
      streak: 0,
      completed: false,
      completionHistory: []
    });

    saveHabits();
    renderHabits();

    input.value = "";
    if (emojiPicker) emojiPicker.value = "🌱";

    clearFormMessage();
    input.focus();
  });
}

const habitNameInput = document.getElementById("habit-name");

if (habitNameInput) {
  habitNameInput.addEventListener("input", clearFormMessage);
}

// Reset today's status when the date changes

function resetDailyStatus() {
  const today = new Date().toDateString();
  let lastDate = null;

  try {
    lastDate = localStorage.getItem(TODAY_KEY);
  } catch {
    // Continue without the saved date.
  }

  if (lastDate !== today) {
    habits.forEach(habit => {
      habit.completed = getCompletedDates(habit).includes(
        getDateDaysAgo(0)
      );
    });

    try {
      localStorage.setItem(TODAY_KEY, today);
    } catch {
      // Continue if storage is unavailable.
    }
  } else {
    habits.forEach(habit => {
      habit.completed = getCompletedDates(habit).includes(
        getDateDaysAgo(0)
      );
    });
  }

  saveHabits();
}

// Daily inspiration with loading state and fallbacks

function showFallbackQuote() {
  const quoteElement = document.getElementById("daily-quote");
  const authorElement = document.getElementById("quote-author");

  if (!quoteElement || !authorElement) return;

  const fallback = FALLBACK_QUOTES[
    Math.floor(Math.random() * FALLBACK_QUOTES.length)
  ];

  quoteElement.textContent = `“${fallback.quote}”`;
  authorElement.textContent = `— ${fallback.author}`;
}

async function loadDailyQuote() {
  const quoteElement = document.getElementById("daily-quote");
  const authorElement = document.getElementById("quote-author");

  if (!quoteElement || !authorElement) return;

  quoteElement.textContent = "Loading daily inspiration…";
  authorElement.textContent = "";

  try {
    const response = await fetch(
      "https://dummyjson.com/quotes/random"
    );

    if (!response.ok) {
      throw new Error("Quote unavailable");
    }

    const data = await response.json();

    if (!data.quote) {
      throw new Error("Quote not found");
    }

    quoteElement.textContent = `“${data.quote}”`;
    authorElement.textContent = `— ${data.author || "Unknown"}`;
  } catch {
    showFallbackQuote();
  }
}

// Current date

const currentDateElement = document.getElementById("current-date");

if (currentDateElement) {
  currentDateElement.textContent = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

// Habit filters

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    document.querySelectorAll(".filter-btn").forEach(filterButton => {
      const isActive = filterButton === button;

      filterButton.classList.toggle("active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });

    renderHabits();
  });
});

// Start the app

resetDailyStatus();
renderHabits();
loadDailyQuote();
