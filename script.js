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

function renderHabits() {
  const list = document.getElementById("habit-list");
  const empty = document.getElementById("empty-message");
  list.innerHTML = "";
  empty.hidden = habits.length > 0;

  habits.forEach(habit => {
    const card = document.createElement("article");
    card.className = "habit-card";

    const name = document.createElement("h3");
    name.textContent = `${habit.emoji} ${habit.name}`;

    const streak = document.createElement("p");
    streak.textContent = `🔥 Streak: ${habit.streak} days`;

    const status = document.createElement("p");
    status.textContent = habit.completed ? "✅ Completed today" : "⏳ Not completed";

    const complete = document.createElement("button");
    complete.textContent = habit.completed ? "Undo" : "Complete";
    complete.addEventListener("click", () => {
      habit.completed = !habit.completed;
      habit.streak = Math.max(0, habit.streak + (habit.completed ? 1 : -1));
      saveHabits();
      renderHabits();
    });

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      habits = habits.filter(h => h.id !== habit.id);
      saveHabits();
      renderHabits();
    });

    card.append(name, streak, status, complete, remove);
    list.appendChild(card);
  });

  updateProgress();
}

function updateProgress() {
  const total = habits.length;
  const done = habits.filter(h => h.completed).length;

  document.getElementById("completed-count").textContent = `${done}/${total} habits`;
  document.getElementById("best-streak").textContent =
    `${habits.reduce((max, h) => Math.max(max, h.streak), 0)} days`;
  document.getElementById("weekly-progress").textContent =
    `${total ? Math.round(done / total * 100) : 0}%`;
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
    completed: false
  });

  saveHabits();
  renderHabits();
  input.value = "";
});

function resetDailyStatus() {
  const today = new Date().toDateString();
  const lastDate = localStorage.getItem(TODAY_KEY);

  if (lastDate !== today) {
    habits.forEach(h => h.completed = false);
    localStorage.setItem(TODAY_KEY, today);
    saveHabits();
  }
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
    // Keep the fallback quote.
  }
}

document.getElementById("current-date").textContent =
  new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

resetDailyStatus();
saveHabits();
renderHabits();
loadDailyQuote();