import { CATALOG, GROUPS, getCompanionNames, getPlant } from "./catalog.js";
import { companionWarnings, formatDate, gardenStats, gardenSuggestions, orderedTasks, parseDate, relativeDay, weekDays } from "./engine.js";
import { dateKey, makeId, shiftDate, Store } from "./storage.js";

const app = document.querySelector("#app");
const modalRoot = document.querySelector("#modal-root");
const toastRegion = document.querySelector("#toast-region");
const backupInput = document.querySelector("#backup-input");
let state = Store.load();
let activeView = "overview";
let selectedBedId = state.beds[0]?.id ?? null;
let activeGroup = "All plants";
let plantSearch = "";
let toastTimer;

const navigation = [
  { id: "overview", icon: "⌂", label: "Overview" },
  { id: "beds", icon: "▦", label: "Garden beds" },
  { id: "plants", icon: "✿", label: "Plant library" },
  { id: "care", icon: "◷", label: "Care calendar" },
  { id: "harvests", icon: "✦", label: "Harvest log" },
  { id: "seeds", icon: "◈", label: "Seed bank" }
];
const pageNames = {
  overview: ["Overview", "A little structure for a season of good things."],
  beds: ["Garden beds", "See what is growing, square by square."],
  plants: ["Plant library", "Find a good fit for the space you have."],
  care: ["Care calendar", "A gentle rhythm for the work that keeps plants thriving."],
  harvests: ["Harvest log", "Keep the small wins from getting away."],
  seeds: ["Seed bank", "Know what is ready to sow and what is running low."],
  settings: ["Garden settings", "Your garden data stays in this browser."]
};

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function currentBed() {
  return state.beds.find(bed => bed.id === selectedBedId) ?? state.beds[0] ?? null;
}

function persist() {
  if (!Store.save(state)) toast("Browser storage is full. Export a backup and remove older records.", "error");
}

function toast(message, tone = "success") {
  clearTimeout(toastTimer);
  toastRegion.innerHTML = `<div class="toast toast-${esc(tone)}"><span>${tone === "error" ? "!" : "✓"}</span>${esc(message)}</div>`;
  toastTimer = setTimeout(() => { toastRegion.innerHTML = ""; }, 3600);
}

function render() {
  const [title, subtitle] = pageNames[activeView] ?? pageNames.overview;
  const stats = gardenStats(state);
  const navMarkup = navigation.map(item => `
    <button class="nav-item ${activeView === item.id ? "is-active" : ""}" data-route="${item.id}" aria-current="${activeView === item.id ? "page" : "false"}">
      <span class="nav-icon" aria-hidden="true">${item.icon}</span><span>${item.label}</span>
      ${item.id === "care" && stats.openTasks ? `<span class="nav-count">${stats.openTasks}</span>` : ""}
    </button>`).join("");
  app.innerHTML = `
    <aside class="sidebar" id="sidebar">
      <a class="brand" href="#overview" data-route="overview" aria-label="Patchwork Garden home">
        <span class="brand-mark">✿</span><span class="brand-copy"><strong>patchwork</strong><small>GARDEN JOURNAL</small></span>
      </a>
      <div class="sidebar-label">YOUR GARDEN</div>
      <nav class="primary-nav" aria-label="Main navigation">${navMarkup}</nav>
      <div class="sidebar-spacer"></div>
      <div class="sidebar-season"><div class="season-icon">☼</div><div><strong>Growing season</strong><span>${new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date())}</span></div><span class="season-dot"></span></div>
      <button class="nav-item settings-link ${activeView === "settings" ? "is-active" : ""}" data-route="settings"><span class="nav-icon" aria-hidden="true">⚙</span><span>Settings & backup</span></button>
      <div class="sidebar-user"><span class="avatar">${esc((state.preferences.gardenName || "G").trim().slice(0, 1).toUpperCase())}</span><span><strong>${esc(state.preferences.gardenName || "My garden")}</strong><small>Personal garden</small></span><button class="icon-button subtle" aria-label="Open settings" data-route="settings">···</button></div>
    </aside>
    <main class="main-panel">
      <header class="topbar">
        <button class="mobile-menu icon-button" aria-label="Open menu" data-action="toggle-menu">☰</button>
        <div class="breadcrumb"><span>My garden</span><span class="crumb-divider">/</span><strong>${esc(title)}</strong></div>
        <div class="topbar-actions">
          <label class="search-box"><span aria-hidden="true">⌕</span><input id="global-search" type="search" placeholder="Search plants…" value="${esc(plantSearch)}" aria-label="Search plants"><kbd>⌘ K</kbd></label>
          <button class="icon-button top-icon" aria-label="Settings and backup" title="Settings & backup" data-route="settings">↗</button>
          <button class="button button-primary button-small" data-action="quick-add"><span aria-hidden="true">＋</span> Quick add</button>
        </div>
      </header>
      <section class="page-content">
        <div class="page-heading"><div><p class="eyebrow">${activeView === "overview" ? "A GARDEN THAT GROWS WITH YOU" : "PATCHWORK · GARDEN JOURNAL"}</p><h1>${esc(title)}</h1><p class="page-subtitle">${esc(subtitle)}</p></div>${activeView === "beds" ? `<button class="button button-primary" data-action="new-bed"><span>＋</span> Add a bed</button>` : ""}</div>
        ${renderPage()}
        <footer class="page-footer"><span>Made for slow mornings and growing things.</span><button class="text-button" data-route="settings">Your data stays on this device <span aria-hidden="true">↗</span></button></footer>
      </section>
    </main>`;
}

function renderPage() {
  switch (activeView) {
    case "beds": return renderBeds();
    case "plants": return renderPlants();
    case "care": return renderCare();
    case "harvests": return renderHarvests();
    case "seeds": return renderSeeds();
    case "settings": return renderSettings();
    default: return renderOverview();
  }
}

function renderOverview() {
  const stats = gardenStats(state);
  const due = orderedTasks(state.tasks.filter(task => !task.done)).slice(0, 4);
  const latest = [...state.harvests].sort((a, b) => b.harvestedAt.localeCompare(a.harvestedAt)).slice(0, 3);
  const suggestions = gardenSuggestions(state);
  const featuredBed = currentBed();
  return `
    <section class="welcome-banner">
      <div class="welcome-copy"><span class="welcome-kicker"><span class="live-dot"></span> YOUR GARDEN, IN SEASON</span><h2>Make room for<br><em>good things.</em></h2><p>A little tending today can turn into something wonderful later.</p><button class="button button-light" data-route="beds">Explore your beds <span>→</span></button></div>
      <div class="welcome-art" aria-hidden="true"><div class="sun-disc"></div><div class="art-hill hill-back"></div><div class="art-hill hill-front"></div><span class="art-flower flower-one">✿</span><span class="art-flower flower-two">✿</span><span class="art-leaf leaf-one">❧</span><span class="art-leaf leaf-two">❧</span><div class="art-note"><strong>${stats.plantCount} little starts</strong><span>and counting</span></div></div>
      <div class="banner-stamp"><span>GROW</span><strong>✿</strong><span>GENTLY</span></div>
    </section>
    <section class="stats-grid" aria-label="Garden summary">
      ${statCard("▦", stats.bedCount, "Active beds", "bed-count", "green")}
      ${statCard("✿", stats.plantCount, "Plants growing", "plants-count", "coral")}
      ${statCard("◷", stats.openTasks, "Care tasks open", "care-count", "amber")}
      ${statCard("✦", stats.harvestCount, "Harvest notes", "harvest-count", "blue")}
    </section>
    <div class="dashboard-grid">
      <section class="panel beds-panel"><div class="panel-heading"><div><p class="eyebrow">A LITTLE OVERVIEW</p><h2>Growing spaces</h2></div><button class="text-button" data-route="beds">All beds <span>→</span></button></div>
        <div class="mini-bed-list">${state.beds.slice(0, 3).map(bed => miniBed(bed)).join("")}${state.beds.length === 0 ? emptyState("▦", "Start with a bed", "Add a growing space to begin your plan.", "Add a bed", "new-bed") : ""}</div>
      </section>
      <section class="panel tasks-panel"><div class="panel-heading"><div><p class="eyebrow">UP NEXT</p><h2>Care rhythm</h2></div><button class="text-button" data-route="care">View calendar <span>→</span></button></div>
        ${due.length ? `<div class="task-list compact-list">${due.map(taskRow).join("")}</div>` : emptyState("◷", "Nothing due", "Your next garden task will show up here.", "Add a task", "new-task")}
      </section>
      <section class="panel insight-panel"><div class="panel-heading"><div><p class="eyebrow">GARDEN NOTES</p><h2>Worth a look</h2></div><span class="panel-spark">✧</span></div><div class="suggestion-list">${suggestions.map(suggestion => `<article class="suggestion suggestion-${esc(suggestion.tone)}"><span class="suggestion-icon">${esc(suggestion.icon)}</span><div><strong>${esc(suggestion.title)}</strong><p>${esc(suggestion.body)}</p></div></article>`).join("")}</div></section>
      <section class="panel harvest-panel"><div class="panel-heading"><div><p class="eyebrow">LITTLE WINS</p><h2>Recent harvests</h2></div><button class="text-button" data-route="harvests">Harvest log <span>→</span></button></div>
        ${latest.length ? `<div class="harvest-mini-list">${latest.map(item => { const plant = getPlant(item.plantId); return `<article class="harvest-mini"><span class="plant-emoji emoji-soft">${plant?.emoji ?? "✦"}</span><div><strong>${esc(plant?.name ?? "Unknown plant")}</strong><small>${formatDate(item.harvestedAt)}</small></div><span class="harvest-amount">${esc(item.amount)} ${esc(item.unit)}</span></article>`; }).join("")}</div>` : emptyState("✦", "Your first pick is waiting", "Record what you harvest as the season unfolds.", "Log a harvest", "new-harvest")}
      </section>
    </div>`;
}

function statCard(icon, value, label, id, tone) {
  return `<article class="stat-card"><span class="stat-icon tone-${tone}">${icon}</span><div><strong id="${id}">${esc(value)}</strong><span>${esc(label)}</span></div><span class="stat-corner" aria-hidden="true">↗</span></article>`;
}

function miniBed(bed) {
  const planted = bed.cells.filter(Boolean).length;
  return `<button class="mini-bed" data-action="select-bed" data-bed-id="${esc(bed.id)}"><div class="mini-bed-copy"><span class="bed-thumbnail" aria-hidden="true">${bed.cells.slice(0, 9).map(cell => `<i>${cell ? getPlant(cell.plantId)?.emoji ?? "•" : ""}</i>`).join("")}</span><span><strong>${esc(bed.name)}</strong><small>${planted} plants · ${bed.rows} × ${bed.cols} spaces</small></span></div><span class="arrow-round">↗</span></button>`;
}

function renderBeds() {
  const bed = currentBed();
  if (!state.beds.length) return `<section class="panel empty-large">${emptyState("▦", "Your first bed is a blank canvas", "Add a bed, then place plants in the cells.", "Add a bed", "new-bed")}</section>`;
  const warnings = companionWarnings(bed);
  const planted = bed.cells.filter(Boolean).length;
  const cells = bed.cells.map((cell, index) => {
    const plant = cell ? getPlant(cell.plantId) : null;
    const age = cell?.plantedAt ? Math.max(0, Math.floor((parseDate(dateKey()) - parseDate(cell.plantedAt)) / 86_400_000)) : 0;
    const progress = plant ? Math.min(100, Math.round(age / plant.days * 100)) : 0;
    return `<button class="bed-cell ${plant ? "has-plant" : "is-empty"}" data-cell-index="${index}" data-bed-id="${esc(bed.id)}" aria-label="${plant ? `${esc(plant.name)}, bed square ${index + 1}` : `Plant in empty square ${index + 1}`}" title="${plant ? `${esc(plant.name)} · planted ${formatDate(cell.plantedAt)}` : "Add a plant"}">
      <span class="cell-number">${String(index + 1).padStart(2, "0")}</span>${plant ? `<span class="cell-emoji">${plant.emoji}</span><strong>${esc(plant.name)}</strong><span class="cell-progress"><i style="width:${progress}%"></i></span>` : `<span class="empty-plus">＋</span><small>plant here</small>`}
    </button>`;
  }).join("");
  return `<div class="beds-layout"><section class="panel bed-planner"><div class="bed-tabs" role="tablist" aria-label="Choose a bed">${state.beds.map(item => `<button class="bed-tab ${item.id === bed.id ? "is-selected" : ""}" data-action="select-bed" data-bed-id="${esc(item.id)}" role="tab" aria-selected="${item.id === bed.id}"><span class="bed-tab-icon">▦</span><span>${esc(item.name)}</span><small>${item.cells.filter(Boolean).length} plants</small></button>`).join("")}</div>
      <div class="bed-detail-head"><div><p class="eyebrow">YOUR GROWING SPACE</p><h2>${esc(bed.name)}</h2><p>${bed.rows} rows · ${bed.cols} columns · ${planted} of ${bed.cells.length} spaces planted</p></div><button class="button button-outline button-small" data-action="new-bed">＋ New bed</button></div>
      <div class="bed-canvas-wrap"><div class="bed-axis bed-axis-top">${Array.from({ length: bed.cols }, (_, i) => `<span>${String.fromCharCode(65 + i)}</span>`).join("")}</div><div class="bed-grid" style="--bed-cols:${bed.cols}">${cells}</div><div class="bed-legend"><span><i class="legend-planted"></i> Growing</span><span><i class="legend-empty"></i> Open spot</span><small>Tap any square to plan or edit</small></div></div>
      ${warnings.length ? `<aside class="companion-alert"><span class="alert-icon">✳</span><div><strong>Companion note</strong><p>${warnings.slice(0, 2).map(item => `${esc(item.first)} and ${esc(item.second)} are listed as poor neighbours in the starter guide.`).join(" ")}</p></div></aside>` : `<aside class="companion-positive"><span>✧</span><p>Room to grow, room to learn. Add a few plants to see neighbour notes here.</p></aside>`}
      </section><aside class="bed-side"><section class="panel bed-summary"><p class="eyebrow">BED SNAPSHOT</p><div class="bed-summary-number"><strong>${planted}</strong><span>plants growing</span></div><div class="summary-meter"><i style="width:${Math.round(planted / bed.cells.length * 100)}%"></i></div><div class="summary-pair"><span>Capacity</span><strong>${bed.cells.length} spots</strong></div><div class="summary-pair"><span>Open spaces</span><strong>${bed.cells.length - planted}</strong></div></section><section class="panel bed-crops"><p class="eyebrow">IN THIS BED</p><h3>Growing here</h3>${[...new Set(bed.cells.filter(Boolean).map(cell => cell.plantId))].map(id => { const plant = getPlant(id); const count = bed.cells.filter(cell => cell?.plantId === id).length; return `<div class="crop-line"><span>${plant?.emoji ?? "✿"}</span><strong>${esc(plant?.name ?? id)}</strong><small>× ${count}</small></div>`; }).join("") || `<p class="muted-copy">A clean slate for your next planting.</p>`}<button class="text-button full-width" data-route="plants">Browse plant library <span>→</span></button></section></aside></div>`;
}

function renderPlants() {
  const filtered = CATALOG.filter(plant => (activeGroup === "All plants" || plant.group === activeGroup) && `${plant.name} ${plant.group} ${plant.family}`.toLowerCase().includes(plantSearch.toLowerCase()));
  return `<div class="library-toolbar"><div class="filter-pills" role="group" aria-label="Filter plants">${GROUPS.map(group => `<button class="filter-pill ${activeGroup === group ? "is-selected" : ""}" data-action="filter-group" data-group="${esc(group)}">${esc(group)}${group === "All plants" ? `<span>${CATALOG.length}</span>` : ""}</button>`).join("")}</div><span class="result-count" id="plant-result-count">${filtered.length} plants to explore</span></div>
    <div class="plant-grid" id="plant-grid">${filtered.map(plantCard).join("") || `<div class="panel empty-results">${emptyState("⌕", "No plants found", "Try another name or choose a different filter.", "Clear search", "clear-search")}</div>`}</div>
    <aside class="reference-note"><span class="note-icon">i</span><p><strong>A note on the guide:</strong> companion tips are simple starter references. Variety, climate, soil, spacing, and local experience all matter.</p></aside>`;
}

function plantCard(plant) {
  const alreadyGrowing = state.beds.reduce((sum, bed) => sum + bed.cells.filter(cell => cell?.plantId === plant.id).length, 0);
  const companions = getCompanionNames(plant).slice(0, 3);
  return `<article class="plant-card"><div class="plant-card-top"><span class="plant-illustration plant-${esc(plant.id)}">${plant.emoji}</span><span class="group-tag">${esc(plant.group)}</span></div><div class="plant-card-body"><div class="plant-title-line"><h3>${esc(plant.name)}</h3>${alreadyGrowing ? `<span class="growing-pill">${alreadyGrowing} growing</span>` : ""}</div><p>${esc(plant.blurb)}</p><div class="plant-facts"><span><i>☼</i>${esc(plant.light)}</span><span><i>◷</i>${plant.days} days</span><span><i>↟</i>${esc(plant.spacing)}</span></div><div class="companion-tags">${companions.map(name => `<span>${esc(name)}</span>`).join("")}${plant.avoids.length ? `<span class="avoid-tag">Avoid: ${plant.avoids.map(id => getPlant(id)?.name ?? id).join(", ")}</span>` : ""}</div><button class="button button-outline full-width" data-action="add-plant" data-plant-id="${esc(plant.id)}">＋ Add to a bed</button></div></article>`;
}

function renderCare() {
  const days = weekDays();
  const open = orderedTasks(state.tasks.filter(task => !task.done));
  const overdue = open.filter(task => task.dueDate < dateKey());
  return `<div class="calendar-toolbar"><div><span class="calendar-month">${new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date())}</span><p>Monday to Sunday · your garden week</p></div><button class="button button-primary" data-action="new-task">＋ Add a care task</button></div>
    ${overdue.length ? `<section class="overdue-strip"><span>◷</span><strong>${overdue.length} overdue ${overdue.length === 1 ? "task" : "tasks"}</strong><span>Move a task if the timing no longer works.</span></section>` : ""}
    <section class="week-grid">${days.map(day => { const tasks = orderedTasks(state.tasks.filter(task => task.dueDate === day.key)); const isToday = day.key === dateKey(); return `<article class="day-column ${isToday ? "is-today" : ""}"><div class="day-heading"><span>${day.label}</span><strong>${day.date.getDate()}</strong>${isToday ? `<small>Today</small>` : ""}</div><div class="day-tasks">${tasks.map(task => `<button class="calendar-task ${task.done ? "is-done" : ""}" data-action="task-detail" data-task-id="${esc(task.id)}"><span class="task-type-mark type-${esc(task.type.toLowerCase().replace(/[^a-z]/g, ""))}">${task.done ? "✓" : task.type === "Watering" ? "滴" : task.type === "Harvest" ? "✦" : "•"}</span><strong>${esc(task.title)}</strong><small>${esc(task.type)}</small></button>`).join("") || `<div class="day-empty">A little breathing room</div>`}</div></article>`; }).join("")}</section>
    <section class="panel all-tasks-panel"><div class="panel-heading"><div><p class="eyebrow">YOUR TASK LIST</p><h2>Open garden work</h2></div><span class="small-count">${open.length} open</span></div>${open.length ? `<div class="task-list">${orderedTasks(open).map(taskRow).join("")}</div>` : emptyState("✓", "All caught up", "Add a gentle reminder for your next garden visit.", "Add a task", "new-task")}</section>`;
}

function taskRow(task) {
  const plant = getPlant(task.plantId);
  const bed = state.beds.find(item => item.id === task.bedId);
  const overdue = task.dueDate < dateKey();
  return `<article class="task-row ${overdue ? "is-overdue" : ""}"><button class="check-button" data-action="complete-task" data-task-id="${esc(task.id)}" aria-label="Mark ${esc(task.title)} complete">${task.done ? "✓" : ""}</button><span class="task-type-icon">${task.type === "Watering" ? "⌁" : task.type === "Harvest" ? "✦" : task.type === "Feeding" ? "✧" : "·"}</span><div class="task-copy"><strong>${esc(task.title)}</strong><small>${esc(task.type)}${plant ? ` · ${plant.emoji} ${esc(plant.name)}` : ""}${bed ? ` · ${esc(bed.name)}` : ""}</small></div><span class="task-when ${overdue ? "when-overdue" : ""}">${esc(relativeDay(task.dueDate))}</span><button class="icon-button task-more" data-action="postpone-task" data-task-id="${esc(task.id)}" aria-label="Move ${esc(task.title)} to tomorrow" title="Move to tomorrow">↗</button></article>`;
}

function renderHarvests() {
  const total = state.harvests.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const list = [...state.harvests].sort((a, b) => b.harvestedAt.localeCompare(a.harvestedAt));
  const grouped = new Map();
  for (const item of list) grouped.set(item.harvestedAt, [...(grouped.get(item.harvestedAt) ?? []), item]);
  return `<section class="harvest-hero"><div><p class="eyebrow">A SEASON IN SMALL MOMENTS</p><h2>Good things, <em>gathered.</em></h2><p>Keep a note of what your garden gives back.</p></div><div class="harvest-total"><span>Recorded picks</span><strong>${state.harvests.length}</strong><small>${total.toLocaleString()} total units logged</small></div><button class="button button-primary" data-action="new-harvest">＋ Log a harvest</button></section>
    <section class="timeline-list">${[...grouped.entries()].map(([date, entries]) => `<div class="timeline-day"><div class="timeline-date"><span class="timeline-dot"></span><strong>${esc(formatDate(date, { weekday: "short", month: "short", day: "numeric" }))}</strong></div><div class="timeline-cards">${entries.map(item => { const plant = getPlant(item.plantId); return `<article class="harvest-entry"><span class="plant-emoji emoji-soft">${plant?.emoji ?? "✦"}</span><div class="harvest-entry-main"><strong>${esc(plant?.name ?? "Unknown plant")}</strong><small>${esc(item.notes || plant?.harvest || "A garden pick.")}</small></div><div class="harvest-entry-quantity"><strong>${esc(item.amount)}</strong><span>${esc(item.unit)}</span></div></article>`; }).join("")}</div></div>`).join("")}${list.length ? "" : `<div class="panel empty-large">${emptyState("✦", "The harvest page is waiting", "Your first pick can be a handful of herbs or one ripe tomato.", "Log a harvest", "new-harvest")}</div>`}</section>`;
}

function renderSeeds() {
  const rows = state.inventory.map(item => ({ ...item, plant: getPlant(item.plantId) })).filter(item => item.plant).sort((a, b) => a.plant.name.localeCompare(b.plant.name));
  const low = rows.filter(item => item.packets <= item.reorderAt).length;
  return `<section class="inventory-banner"><div class="inventory-mark">◈</div><div><p class="eyebrow">SEEDS ON HAND</p><h2>A tiny bank for <em>big seasons.</em></h2><p>Track packets so a favourite variety never catches you by surprise.</p></div><div class="inventory-count"><strong>${rows.reduce((sum, item) => sum + item.packets, 0)}</strong><span>packets in the drawer</span></div></section>
    <section class="inventory-toolbar"><div><h2>Seed inventory</h2><p>${low ? `${low} ${low === 1 ? "variety needs" : "varieties need"} a restock` : "Everything has a comfortable buffer"}</p></div><button class="button button-primary" data-action="new-seed">＋ Add a variety</button></section>
    <section class="panel inventory-table-wrap"><table class="inventory-table"><thead><tr><th>VARIETY</th><th>TYPE</th><th>PACKETS</th><th>STATUS</th><th>ADJUST</th></tr></thead><tbody>${rows.map(item => { const lowStock = item.packets <= item.reorderAt; return `<tr><td><div class="inventory-variety"><span class="plant-emoji">${item.plant.emoji}</span><strong>${esc(item.plant.name)}</strong></div></td><td><span class="group-tag">${esc(item.plant.group)}</span></td><td><strong class="packet-count">${item.packets}</strong></td><td><span class="stock-status ${lowStock ? "stock-low" : "stock-good"}"><i></i>${lowStock ? item.packets === 0 ? "Out of stock" : "Running low" : "In stock"}</span></td><td><div class="stepper"><button aria-label="Use one ${esc(item.plant.name)} packet" data-action="adjust-seed" data-plant-id="${item.plant.id}" data-delta="-1">−</button><button aria-label="Add one ${esc(item.plant.name)} packet" data-action="adjust-seed" data-plant-id="${item.plant.id}" data-delta="1">＋</button></div></td></tr>`; }).join("") || `<tr><td colspan="5" class="empty-table">No seed varieties yet. Add one to start your inventory.</td></tr>`}</tbody></table></section>
    <section class="reference-note"><span class="note-icon">i</span><p>Packet counts are a simple planning aid. They do not account for seed age, germination rates, or how many plants a packet will produce.</p></section>`;
}

function renderSettings() {
  const stats = gardenStats(state);
  return `<div class="settings-grid"><section class="panel settings-card"><div class="settings-icon">⬇</div><p class="eyebrow">BACKUP & RESTORE</p><h2>Keep a copy of your garden.</h2><p>Your beds, tasks, harvest notes, and seed counts live in this browser. Export a JSON file to save a copy or move to another device.</p><div class="settings-actions"><button class="button button-primary" data-action="export-backup">↓ Export backup</button><button class="button button-outline" data-action="import-backup">↑ Restore backup</button></div></section>
    <section class="panel settings-card garden-name-card"><div class="settings-icon">✎</div><p class="eyebrow">YOUR SPACE</p><h2>${esc(state.preferences.gardenName)}</h2><p>Give your garden journal a name that feels like home.</p><button class="button button-outline" data-action="rename-garden">Edit garden name</button><div class="settings-divider"></div><div class="settings-fact"><span>Growing beds</span><strong>${stats.bedCount}</strong></div><div class="settings-fact"><span>Plants in beds</span><strong>${stats.plantCount}</strong></div><div class="settings-fact"><span>Records logged</span><strong>${state.tasks.length + state.harvests.length}</strong></div></section>
    <section class="panel settings-card local-card"><div class="settings-icon">⌂</div><p class="eyebrow">LOCAL BY DESIGN</p><h2>Private on this device.</h2><p>Patchwork Garden makes no network requests. Clearing browser storage removes the saved journal. Keep a backup if you want to preserve it.</p><span class="privacy-badge"><i></i> Browser-only storage</span></section>
    <section class="panel settings-card reset-card"><p class="eyebrow">DEMO CONTENT</p><h2>Start fresh with the sample garden.</h2><p>Reset returns the app to its original example beds, care tasks, harvests, and seed counts. Your current garden will be replaced.</p><button class="button button-danger-outline" data-action="reset-demo">Reset demo data</button></section></div>
    <section class="about-line"><span>Patchwork Garden · Version 1.0</span><a href="./docs/project-notes.md" target="_blank" rel="noreferrer">Project notes ↗</a></section>`;
}

function emptyState(icon, title, body, buttonLabel, action) {
  return `<div class="empty-state"><span class="empty-icon">${icon}</span><h3>${esc(title)}</h3><p>${esc(body)}</p><button class="button button-outline button-small" data-action="${esc(action)}">${esc(buttonLabel)}</button></div>`;
}

function optionsForPlants(selected = "") {
  return CATALOG.map(plant => `<option value="${plant.id}" ${plant.id === selected ? "selected" : ""}>${plant.emoji} ${esc(plant.name)}</option>`).join("");
}

function optionsForBeds(selected = "") {
  return state.beds.map(bed => `<option value="${esc(bed.id)}" ${bed.id === selected ? "selected" : ""}>${esc(bed.name)}</option>`).join("");
}

function field(label, content, hint = "") {
  return `<label class="form-field"><span>${esc(label)}</span>${content}${hint ? `<small>${esc(hint)}</small>` : ""}</label>`;
}

function openModal(kind, context = {}) {
  const titles = { plant: context.cellIndex === undefined ? "Add a plant to your bed" : "Plan this square", task: "Add a care task", bed: "Create a growing space", harvest: "Log a harvest", seed: "Add seed variety", rename: "Name your garden", taskDetail: "Garden task" };
  let body = "";
  if (kind === "plant") {
    body = `${field("Plant", `<select name="plantId" required>${optionsForPlants(context.plantId)}</select>`)}${field("Growing bed", `<select name="bedId" required>${optionsForBeds(context.bedId || selectedBedId)}</select>`)}${field("Planting date", `<input type="date" name="plantedAt" value="${dateKey()}" required>`)}<input type="hidden" name="cellIndex" value="${context.cellIndex ?? ""}"><input type="hidden" name="existingBedId" value="${esc(context.bedId ?? "")}">`;
  } else if (kind === "task") {
    body = `${field("What needs doing?", `<input name="title" maxlength="80" placeholder="e.g. Water the herb pots" required>`)}<div class="form-row">${field("Task type", `<select name="type"><option>Watering</option><option>Feeding</option><option>Pruning</option><option>Sowing</option><option>Harvest</option><option>Thinning</option><option>Other</option></select>`)}${field("Due date", `<input type="date" name="dueDate" value="${dateKey()}" required>`)}</div>${state.beds.length ? field("Growing bed", `<select name="bedId"><option value="">No specific bed</option>${optionsForBeds(selectedBedId)}</select>`) : ""}${field("A note (optional)", `<textarea name="notes" rows="2" maxlength="300" placeholder="Anything helpful to remember?"></textarea>`)}<p class="form-hint">Tasks are saved in this browser. They do not send notifications while the app is closed.</p>`;
  } else if (kind === "bed") {
    body = `${field("Bed name", `<input name="name" maxlength="40" placeholder="e.g. Balcony planters" required>`)}<div class="form-row">${field("Rows", `<input type="number" name="rows" min="1" max="6" value="3" required>`)}${field("Columns", `<input type="number" name="cols" min="1" max="8" value="4" required>`)}</div><p class="form-hint">Choose 1–6 rows and 1–8 columns. You can place one plant in each square.</p>`;
  } else if (kind === "harvest") {
    body = `${field("What did you pick?", `<select name="plantId" required>${optionsForPlants()}</select>`)}<div class="form-row">${field("Amount", `<input type="number" name="amount" min="0.1" step="any" value="1" required>`)}${field("Unit", `<select name="unit"><option>pieces</option><option>g</option><option>kg</option><option>leaves</option><option>bunches</option><option>cups</option></select>`)}</div>${field("Harvested on", `<input type="date" name="harvestedAt" value="${dateKey()}" required>`)}${field("A note (optional)", `<textarea name="notes" rows="2" maxlength="300" placeholder="What was it like?"></textarea>`)}`;
  } else if (kind === "seed") {
    body = `${field("Variety", `<select name="plantId" required>${optionsForPlants()}</select>`)}<div class="form-row">${field("Packets on hand", `<input type="number" name="packets" min="0" max="999" value="1" required>`)}${field("Restock reminder at", `<input type="number" name="reorderAt" min="0" max="99" value="1" required>`)}</div>`;
  } else if (kind === "rename") {
    body = `${field("Garden name", `<input name="name" maxlength="40" value="${esc(state.preferences.gardenName)}" required>`)}<p class="form-hint">This name appears in your garden sidebar.</p>`;
  } else if (kind === "taskDetail") {
    const task = state.tasks.find(item => item.id === context.taskId);
    const plant = getPlant(task?.plantId);
    body = task ? `<div class="task-detail-card"><span class="task-type-icon">${task.done ? "✓" : "◷"}</span><div><strong>${esc(task.type)}</strong><small>${esc(relativeDay(task.dueDate))} · ${esc(formatDate(task.dueDate, { weekday: "long", month: "long", day: "numeric" }))}</small></div></div><p class="detail-note">${esc(task.notes || "No note added.")}</p>${plant ? `<p class="detail-related">${plant.emoji} ${esc(plant.name)}</p>` : ""}<input type="hidden" name="taskId" value="${esc(task.id)}">` : `<p>That task is no longer in your garden.</p>`;
  }
  const cell = kind === "plant" && context.cellIndex !== undefined ? state.beds.find(item => item.id === context.bedId)?.cells[context.cellIndex] : null;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><p class="eyebrow">${kind === "task" ? "A SMALL THING, REMEMBERED" : kind === "plant" ? "MAKE A LITTLE ROOM" : "GARDEN JOURNAL"}</p><h2 id="modal-title">${esc(titles[kind] ?? "Garden")}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close dialog">×</button></div><form class="modal-form" data-kind="${esc(kind)}" data-context-bed="${esc(context.bedId ?? "")}"><div class="modal-fields">${body}</div><div class="modal-actions"><button type="button" class="button button-quiet" data-action="close-modal">Cancel</button>${cell ? `<button type="button" class="button button-danger-outline" data-action="clear-cell" data-bed-id="${esc(context.bedId)}" data-cell-index="${context.cellIndex}">Remove plant</button>` : ""}${kind === "taskDetail" ? `<button type="button" class="button button-outline" data-action="postpone-task" data-task-id="${esc(context.taskId)}">Move to tomorrow</button><button type="button" class="button button-primary" data-action="complete-task" data-task-id="${esc(context.taskId)}">Mark complete</button>` : `<button type="submit" class="button button-primary">${kind === "bed" ? "Create bed" : kind === "plant" ? "Save planting" : kind === "task" ? "Add task" : kind === "harvest" ? "Save harvest" : kind === "seed" ? "Add to seed bank" : "Save name"}</button>`}</div></form></section></div>`;
  modalRoot.querySelector("input, select, textarea")?.focus();
}

function closeModal() { modalRoot.innerHTML = ""; }

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `patchwork-garden-${dateKey()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  toast("Garden backup downloaded.");
}

function toggleTask(taskId) {
  const task = state.tasks.find(item => item.id === taskId);
  if (!task) return;
  task.done = !task.done;
  persist();
  closeModal();
  render();
  toast(task.done ? "Task marked complete." : "Task reopened.");
}

function shiftTask(taskId) {
  const task = state.tasks.find(item => item.id === taskId);
  if (!task) return;
  task.dueDate = shiftDate(1);
  persist();
  closeModal();
  render();
  toast("Task moved one day later.");
}

function handleAction(action, button) {
  const taskId = button.dataset.taskId;
  if (action === "toggle-menu") { document.querySelector("#sidebar")?.classList.toggle("sidebar-open"); return; }
  if (action === "quick-add") {
    modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal-card quick-add-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><p class="eyebrow">PICK UP WHERE YOU ARE</p><h2 id="modal-title">Add to your garden</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close dialog">×</button></div><div class="quick-add-options"><button data-action="new-task"><span>◷</span><strong>Care task</strong><small>Remember a bit of garden work</small></button><button data-action="new-bed"><span>▦</span><strong>Garden bed</strong><small>Make a new growing space</small></button><button data-action="new-harvest"><span>✦</span><strong>Harvest note</strong><small>Record a little win</small></button><button data-route="plants" data-action="browse-plants"><span>✿</span><strong>Plant</strong><small>Find a spot for something new</small></button></div></section></div>`;
    return;
  }
  if (action === "browse-plants") { closeModal(); activeView = "plants"; render(); return; }
  if (action === "new-task") { closeModal(); openModal("task"); return; }
  if (action === "new-bed") { closeModal(); openModal("bed"); return; }
  if (action === "new-harvest") { closeModal(); openModal("harvest"); return; }
  if (action === "new-seed") { closeModal(); openModal("seed"); return; }
  if (action === "rename-garden") { openModal("rename"); return; }
  if (action === "close-modal") { closeModal(); return; }
  if (action === "complete-task") { toggleTask(taskId); return; }
  if (action === "postpone-task") { shiftTask(taskId); return; }
  if (action === "task-detail") { openModal("taskDetail", { taskId }); return; }
  if (action === "new-task-from-empty") { openModal("task"); return; }
  if (action === "select-bed") {
    selectedBedId = button.dataset.bedId;
    if (activeView !== "beds") activeView = "beds";
    render();
    return;
  }
  if (action === "filter-group") { activeGroup = button.dataset.group; render(); return; }
  if (action === "clear-search") { plantSearch = ""; const search = document.querySelector("#global-search"); if (search) search.value = ""; render(); return; }
  if (action === "add-plant") { openModal("plant", { plantId: button.dataset.plantId, bedId: selectedBedId }); return; }
  if (action === "clear-cell") {
    const bed = state.beds.find(item => item.id === button.dataset.bedId);
    if (bed) bed.cells[Number(button.dataset.cellIndex)] = null;
    persist(); closeModal(); render(); toast("Plant removed from that square."); return;
  }
  if (action === "adjust-seed") {
    const item = state.inventory.find(row => row.plantId === button.dataset.plantId);
    if (item) item.packets = Math.max(0, item.packets + Number(button.dataset.delta));
    persist(); render(); return;
  }
  if (action === "export-backup") { exportBackup(); return; }
  if (action === "import-backup") { backupInput.click(); return; }
  if (action === "reset-demo") {
    if (window.confirm("Reset this garden to the original sample? Your current beds, tasks, harvests, and seed counts will be replaced.")) {
      state = Store.reset(); selectedBedId = state.beds[0]?.id ?? null; persist(); render(); toast("Sample garden restored.");
    }
    return;
  }
  if (action === "backdrop-close" && button.classList.contains("modal-backdrop")) closeModal();
}

function handleSubmit(event) {
  const form = event.target.closest("form[data-kind]");
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form);
  const kind = form.dataset.kind;
  if (kind === "bed") {
    const rows = Math.max(1, Math.min(6, Number(data.get("rows"))));
    const cols = Math.max(1, Math.min(8, Number(data.get("cols"))));
    const newBed = { id: makeId("bed"), name: String(data.get("name")).trim(), rows, cols, cells: Array(rows * cols).fill(null), createdAt: dateKey() };
    state.beds.push(newBed); selectedBedId = newBed.id; activeView = "beds";
    persist(); closeModal(); render(); toast("Your new growing space is ready."); return;
  }
  if (kind === "plant") {
    const bed = state.beds.find(item => item.id === String(data.get("bedId")));
    const requestedCell = data.get("cellIndex");
    if (!bed) { toast("Choose a growing bed first.", "error"); return; }
    const emptyCell = bed.cells.findIndex(cell => !cell);
    const cellIndex = requestedCell === "" ? emptyCell : Number(requestedCell);
    if (cellIndex < 0 || cellIndex >= bed.cells.length) { toast("This bed has no open squares yet.", "error"); return; }
    bed.cells[cellIndex] = { plantId: String(data.get("plantId")), plantedAt: String(data.get("plantedAt")) };
    selectedBedId = bed.id; activeView = "beds"; persist(); closeModal(); render(); toast("Planting saved to your bed."); return;
  }
  if (kind === "task") {
    state.tasks.push({ id: makeId("task"), title: String(data.get("title")).trim(), type: String(data.get("type")), dueDate: String(data.get("dueDate")), bedId: String(data.get("bedId") || ""), plantId: "", notes: String(data.get("notes") || "").trim(), done: false, createdAt: dateKey() });
    activeView = "care"; persist(); closeModal(); render(); toast("Care task added to your calendar."); return;
  }
  if (kind === "harvest") {
    state.harvests.push({ id: makeId("harvest"), plantId: String(data.get("plantId")), amount: Number(data.get("amount")), unit: String(data.get("unit")), harvestedAt: String(data.get("harvestedAt")), notes: String(data.get("notes") || "").trim() });
    activeView = "harvests"; persist(); closeModal(); render(); toast("Harvest added to your journal."); return;
  }
  if (kind === "seed") {
    const plantId = String(data.get("plantId"));
    const existing = state.inventory.find(item => item.plantId === plantId);
    const packets = Number(data.get("packets"));
    const reorderAt = Number(data.get("reorderAt"));
    if (existing) { existing.packets += packets; existing.reorderAt = reorderAt; }
    else state.inventory.push({ plantId, packets, reorderAt });
    activeView = "seeds"; persist(); closeModal(); render(); toast("Seed stock updated."); return;
  }
  if (kind === "rename") {
    state.preferences.gardenName = String(data.get("name")).trim() || "My garden";
    persist(); closeModal(); render(); toast("Garden name saved.");
  }
}

app.addEventListener("click", event => {
  const routeButton = event.target.closest("[data-route]");
  const actionButton = event.target.closest("[data-action]");
  if (routeButton) {
    const route = routeButton.dataset.route;
    if (navigation.some(item => item.id === route) || route === "settings" || route === "overview") {
      activeView = route;
      document.querySelector("#sidebar")?.classList.remove("sidebar-open");
      render();
      return;
    }
  }
  if (actionButton) { handleAction(actionButton.dataset.action, actionButton); return; }
  const cellButton = event.target.closest("[data-cell-index]");
  if (cellButton) openModal("plant", { bedId: cellButton.dataset.bedId, cellIndex: Number(cellButton.dataset.cellIndex), plantId: state.beds.find(item => item.id === cellButton.dataset.bedId)?.cells[Number(cellButton.dataset.cellIndex)]?.plantId });
});

app.addEventListener("submit", handleSubmit);
modalRoot.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (button?.dataset.action === "backdrop-close" && event.target !== button) return;
  if (button) handleAction(button.dataset.action, button);
});
modalRoot.addEventListener("submit", handleSubmit);

app.addEventListener("input", event => {
  if (event.target.id === "global-search") {
    plantSearch = event.target.value;
    if (activeView === "plants") {
      const filtered = CATALOG.filter(plant => (activeGroup === "All plants" || plant.group === activeGroup) && `${plant.name} ${plant.group} ${plant.family}`.toLowerCase().includes(plantSearch.toLowerCase()));
      const grid = document.querySelector("#plant-grid");
      const count = document.querySelector("#plant-result-count");
      if (grid) grid.innerHTML = filtered.map(plantCard).join("") || `<div class="panel empty-results">${emptyState("⌕", "No plants found", "Try another name or choose a different filter.", "Clear search", "clear-search")}</div>`;
      if (count) count.textContent = `${filtered.length} plants to explore`;
    }
  }
});

app.addEventListener("keydown", event => {
  if (event.key === "Enter" && event.target.id === "global-search" && event.target.value.trim()) {
    plantSearch = event.target.value.trim(); activeGroup = "All plants"; activeView = "plants"; render(); document.querySelector("#global-search")?.focus();
  }
});

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault(); document.querySelector("#global-search")?.focus();
  }
  if (event.key === "Escape" && modalRoot.innerHTML) closeModal();
});

backupInput.addEventListener("change", async () => {
  const file = backupInput.files?.[0];
  if (!file) return;
  try {
    const backup = Store.parseBackup(await file.text());
    if (window.confirm("Restore this backup? It will replace the garden currently saved in this browser.")) {
      state = backup; selectedBedId = state.beds[0]?.id ?? null; persist(); render(); toast("Garden backup restored.");
    }
  } catch (error) {
    toast(error instanceof Error ? error.message : "Could not read this backup.", "error");
  } finally {
    backupInput.value = "";
  }
});

render();

