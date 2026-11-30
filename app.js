const STORAGE_KEY = "budget-calculator-items-v1";
const CURRENCY_KEY = "budget-calculator-currency-v1";

const form = document.querySelector("#budget-form");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const typeInput = document.querySelector("#type");
const currencyInput = document.querySelector("#currency");
const itemsList = document.querySelector("#items-list");
const emptyState = document.querySelector("#empty-state");
const clearButton = document.querySelector("#clear-button");
const formMessage = document.querySelector("#form-message");

let items = loadItems();

function loadItems() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((item) =>
      item && typeof item.id === "string" && typeof item.description === "string" &&
      Number.isFinite(item.amount) && item.amount > 0 &&
      (item.type === "income" || item.type === "expense")
    );
  } catch {
    return [];
  }
}

function saveItems() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    formMessage.textContent = "Your browser could not save this budget on this device.";
  }
}

function formatMoney(value) {
  const currency = currencyInput.value;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "JPY" ? 0 : 2
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function render() {
  const income = items.reduce((total, item) => total + (item.type === "income" ? item.amount : 0), 0);
  const expenses = items.reduce((total, item) => total + (item.type === "expense" ? item.amount : 0), 0);
  document.querySelector("#income-total").textContent = formatMoney(income);
  document.querySelector("#expense-total").textContent = formatMoney(expenses);
  document.querySelector("#balance-total").textContent = formatMoney(income - expenses);

  itemsList.replaceChildren();
  for (const item of items) {
    const row = makeElement("li", "budget-item");
    const details = makeElement("div", "item-description", item.description);
    details.append(makeElement("span", "item-type", item.type === "income" ? "Income" : "Expense"));

    const actions = makeElement("div", "item-actions");
    const amount = makeElement("span", `item-amount ${item.type}`, `${item.type === "income" ? "+" : "−"}${formatMoney(item.amount)}`);
    const remove = makeElement("button", "delete-button", "Remove");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${item.description}`);
    remove.addEventListener("click", () => {
      items = items.filter((entry) => entry.id !== item.id);
      saveItems();
      render();
    });
    actions.append(amount, remove);
    row.append(details, actions);
    itemsList.append(row);
  }

  const hasItems = items.length > 0;
  emptyState.hidden = hasItems;
  clearButton.hidden = !hasItems;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";
  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  if (!description) {
    formMessage.textContent = "Enter a description for this item.";
    descriptionInput.focus();
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
    formMessage.textContent = "Enter an amount greater than 0 and no more than 100,000,000.";
    amountInput.focus();
    return;
  }

  items.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, description, amount: Math.round(amount * 100) / 100, type: typeInput.value });
  saveItems();
  render();
  form.reset();
  descriptionInput.focus();
});

currencyInput.addEventListener("change", () => {
  try { localStorage.setItem(CURRENCY_KEY, currencyInput.value); } catch { /* Currency still works for this page view. */ }
  render();
});

clearButton.addEventListener("click", () => {
  items = [];
  saveItems();
  render();
  descriptionInput.focus();
});

try {
  const savedCurrency = localStorage.getItem(CURRENCY_KEY);
  if (savedCurrency && [...currencyInput.options].some((option) => option.value === savedCurrency)) {
    currencyInput.value = savedCurrency;
  }
} catch { /* Use the default currency when storage is unavailable. */ }

render();
