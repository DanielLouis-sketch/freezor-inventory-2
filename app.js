// Freezer Inventory (matches the current HTML: name, qty, unit, search, sort, clear all)

const STORAGE_KEY = "freezer_inventory_v3";

// Add form
const addForm = document.getElementById("addForm");
const nameEl = document.getElementById("name");
const qtyEl = document.getElementById("qty");
const unitEl = document.getElementById("unit");

// Controls
const searchEl = document.getElementById("search");
const sortByEl = document.getElementById("sortBy");
const clearAllBtn = document.getElementById("clearAll");

// List
const listEl = document.getElementById("list");
const emptyEl = document.getElementById("empty");

// Safety check (if any is missing, show a clear error)
const required = { addForm, nameEl, qtyEl, unitEl, searchEl, sortByEl, clearAllBtn, listEl, emptyEl };
for (const [key, val] of Object.entries(required)) {
  if (!val) {
    console.error(`Missing element: #${key} (check your index.html ids)`, val);
  }
}

let items = loadItems();
render();

/* ---------- Storage ---------- */
function loadItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

/* ---------- Helpers ---------- */
function toNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Low stock styling classes
function stockClass(qty) {
  const q = toNumber(qty);
  if (q <= 2) return "stock-low";   // red
  if (q <= 5) return "stock-med";   // orange
  return "stock-ok";
}

function stockLabel(qty) {
  const q = toNumber(qty);
  if (q === 0) return "OUT";
  if (q <= 2) return "LOW";
  if (q <= 5) return "MED";
  return "OK";
}

/* ---------- CRUD ---------- */
function addItem(name, qty, unit) {
  items.unshift({
    id: uid(),
    name: name.trim(),
    qty: Math.max(0, toNumber(qty)),
    unit: (unit || "").trim(),
    updatedAt: Date.now(),
  });
  saveItems();
  render();
}

function deleteItem(id) {
  const it = items.find(x => x.id === id);
  if (!confirm(`Delete "${it?.name ?? "this item"}"?`)) return;
  items = items.filter(x => x.id !== id);
  saveItems();
  render();
}

function adjustQty(id, delta) {
  const it = items.find(x => x.id === id);
  if (!it) return;

  it.qty = Math.max(0, toNumber(it.qty) + delta);
  it.updatedAt = Date.now();

  saveItems();
  render();
}

/* ---------- Filter/Sort ---------- */
function getVisibleItems() {
  const q = (searchEl.value || "").trim().toLowerCase();
  let list = items;

  if (q) {
    list = list.filter(it => {
      const text = `${it.name} ${it.unit}`.toLowerCase();
      return text.includes(q);
    });
  }

  const mode = sortByEl.value;
  const copy = [...list];

  copy.sort((a, b) => {
    if (mode === "nameAsc") return a.name.localeCompare(b.name);
    if (mode === "qtyDesc") return toNumber(b.qty) - toNumber(a.qty);
    if (mode === "qtyAsc") return toNumber(a.qty) - toNumber(b.qty);
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });

  return copy;
}

/* ---------- Render ---------- */
function render() {
  const list = getVisibleItems();
  listEl.innerHTML = "";

  if (list.length === 0) {
    emptyEl.style.display = "block";
    return;
  }
  emptyEl.style.display = "none";

  for (const item of list) {
    const li = document.createElement("li");
    li.className = "item";

    const left = document.createElement("div");
    left.innerHTML = `
      <div class="itemTitle">${escapeHtml(item.name)}</div>
      <div class="itemMeta">${escapeHtml(item.unit || "")}</div>
    `;

    const qtyWrap = document.createElement("div");
    qtyWrap.style.display = "flex";
    qtyWrap.style.gap = "8px";
    qtyWrap.style.alignItems = "center";

    const badge = document.createElement("span");
    badge.className = `badge ${stockClass(item.qty)}`;
    badge.textContent = `${toNumber(item.qty)}`;

    const tag = document.createElement("span");
    tag.className = `tag ${stockClass(item.qty)}`;
    tag.textContent = stockLabel(item.qty);

    qtyWrap.append(badge, tag);

    const actions = document.createElement("div");
    actions.className = "itemActions";

    const minusBtn = document.createElement("button");
    minusBtn.type = "button"; // IMPORTANT: prevents form submit refresh
    minusBtn.className = "iconBtn";
    minusBtn.textContent = "−";
    minusBtn.title = "Deduct 1";
    minusBtn.addEventListener("click", () => adjustQty(item.id, -1));

    const plusBtn = document.createElement("button");
    plusBtn.type = "button";
    plusBtn.className = "iconBtn";
    plusBtn.textContent = "+";
    plusBtn.title = "Add 1";
    plusBtn.addEventListener("click", () => adjustQty(item.id, +1));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "iconBtn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteItem(item.id));

    actions.append(minusBtn, plusBtn, delBtn);

    li.append(left, qtyWrap, actions);
    listEl.appendChild(li);
  }
}

/* ---------- Events ---------- */
addForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = nameEl.value.trim();
  const qty = qtyEl.value;
  const unit = unitEl.value;

  if (!name) return; // do nothing if empty

  addItem(name, qty, unit);

  addForm.reset();
  nameEl.focus();
});

searchEl.addEventListener("input", render);
sortByEl.addEventListener("change", render);

clearAllBtn.addEventListener("click", () => {
  if (items.length === 0) return;
  if (!confirm("Clear all items?")) return;
  items = [];
  saveItems();
  render();
});