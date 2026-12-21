"use strict";

const STORAGE_KEY = "expense-tracker:v1";
const CATEGORIES = ["Food", "Transport", "Study", "Rent", "Entertainment", "Other"];

// Each expense: { id, title, paise, category, date }
// Money is stored as whole paise (integers) so that 0.1 + 0.2 style rounding errors never happen.
let expenses = loadExpenses();
let activeFilter = "All";

const form = document.getElementById("expense-form");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categorySelect = document.getElementById("category");
const dateInput = document.getElementById("date");
const errorBox = document.getElementById("form-error");
const filterSelect = document.getElementById("filter");
const listEl = document.getElementById("expense-list");
const emptyEl = document.getElementById("empty");
const breakdownEl = document.getElementById("breakdown");
const totalLabel = document.getElementById("total-label");
const totalAmount = document.getElementById("total-amount");
const exportButton = document.getElementById("export");

/* ---------- Storage ---------- */
function loadExpenses() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveExpenses() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // Storage can be full or blocked (private mode); the app still works for this session.
  }
}

/* ---------- Helpers ---------- */
function formatINR(paise) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
}

function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function fillSelect(select, options) {
  options.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    select.appendChild(option);
  });
}

/* ---------- Actions ---------- */
function addExpense(event) {
  event.preventDefault();
  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);
  const date = dateInput.value;

  if (!title) return showError("Enter what the expense was for.");
  if (!Number.isFinite(amount) || amount <= 0) return showError("Enter an amount greater than 0.");
  if (!date) return showError("Pick the date of the expense.");

  expenses.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    title,
    paise: Math.round(amount * 100),
    category: categorySelect.value,
    date,
  });
  saveExpenses();
  showError("");
  titleInput.value = "";
  amountInput.value = "";
  titleInput.focus();
  render();
}

function removeExpense(id) {
  expenses = expenses.filter((expense) => expense.id !== id);
  saveExpenses();
  render();
}

function showError(message) {
  errorBox.textContent = message;
}

/* ---------- Rendering (user text is always set with textContent, never innerHTML) ---------- */
function render() {
  const visible = expenses
    .filter((expense) => activeFilter === "All" || expense.category === activeFilter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  renderList(visible);
  renderTotal(visible);
  renderBreakdown();
}

function renderList(visible) {
  listEl.replaceChildren();
  visible.forEach((expense) => {
    const item = document.createElement("li");

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = expense.title;

    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = `${expense.category}, ${expense.date}`;

    const cost = document.createElement("span");
    cost.className = "cost";
    cost.textContent = formatINR(expense.paise);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", `Delete ${expense.title}`);
    remove.addEventListener("click", () => removeExpense(expense.id));

    item.append(title, meta, cost, remove);
    listEl.appendChild(item);
  });

  if (visible.length === 0) {
    emptyEl.hidden = false;
    emptyEl.textContent = expenses.length === 0
      ? "No expenses yet. Add your first one using the form."
      : `No expenses in ${activeFilter}. Choose another category or add one.`;
  } else {
    emptyEl.hidden = true;
  }
}

function renderTotal(visible) {
  const sum = visible.reduce((total, expense) => total + expense.paise, 0);
  totalLabel.textContent = activeFilter === "All" ? "Total spent" : `Total spent on ${activeFilter}`;
  totalAmount.textContent = formatINR(sum);
}

function renderBreakdown() {
  breakdownEl.replaceChildren();
  const totals = CATEGORIES
    .map((name) => ({
      name,
      paise: expenses.filter((e) => e.category === name).reduce((sum, e) => sum + e.paise, 0),
    }))
    .filter((entry) => entry.paise > 0)
    .sort((a, b) => b.paise - a.paise);

  const largest = totals.length ? totals[0].paise : 1;
  totals.forEach((entry) => {
    const item = document.createElement("li");

    const row = document.createElement("div");
    row.className = "row";
    const name = document.createElement("span");
    name.textContent = entry.name;
    const amount = document.createElement("span");
    amount.className = "amount";
    amount.textContent = formatINR(entry.paise);
    row.append(name, amount);

    const bar = document.createElement("div");
    bar.className = "bar";
    const fill = document.createElement("span");
    fill.style.width = `${(entry.paise / largest) * 100}%`;
    bar.appendChild(fill);

    item.append(row, bar);
    breakdownEl.appendChild(item);
  });
}

/* ---------- CSV export ---------- */
function csvCell(value) {
  let text = String(value);
  // A leading = + - @ can be run as a formula when the file is opened in Excel; neutralise it.
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV() {
  const rows = [["Date", "Title", "Category", "Amount (INR)"]];
  expenses.forEach((e) => rows.push([e.date, e.title, e.category, (e.paise / 100).toFixed(2)]));
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");

  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "expenses.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/* ---------- Start up ---------- */
fillSelect(categorySelect, CATEGORIES);
fillSelect(filterSelect, ["All", ...CATEGORIES]);
dateInput.value = todayISO();

form.addEventListener("submit", addExpense);
filterSelect.addEventListener("change", () => {
  activeFilter = filterSelect.value;
  render();
});
exportButton.addEventListener("click", exportCSV);

render();
