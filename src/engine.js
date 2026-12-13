import { getPlant } from "./catalog.js";
import { dateKey } from "./storage.js";

export function parseDate(value) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function formatDate(value, options = { month: "short", day: "numeric" }) {
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat(undefined, options).format(date) : "No date";
}

export function relativeDay(value) {
  const target = parseDate(value);
  const today = parseDate(dateKey());
  if (!target || !today) return "No date";
  const delta = Math.round((target - today) / 86_400_000);
  if (delta < 0) return `${Math.abs(delta)}d overdue`;
  if (delta === 0) return "Today";
  if (delta === 1) return "Tomorrow";
  if (delta < 7) return `In ${delta} days`;
  return formatDate(value);
}

export function gardenStats(state) {
  const plantCount = state.beds.reduce((total, item) => total + item.cells.filter(Boolean).length, 0);
  const openTasks = state.tasks.filter(task => !task.done);
  const harvestTotal = state.harvests.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return { bedCount: state.beds.length, plantCount, openTasks: openTasks.length, harvestCount: state.harvests.length, harvestTotal };
}

export function orderedTasks(tasks) {
  return [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title));
}

export function weekDays(from = new Date()) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
  const day = start.getDay();
  start.setDate(start.getDate() - ((day + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(start);
    current.setDate(start.getDate() + index);
    return { key: dateKey(current), date: current, label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(current) };
  });
}

export function companionWarnings(bed) {
  const planted = bed.cells.map((cell, index) => cell ? { ...cell, index, plant: getPlant(cell.plantId) } : null).filter(item => item?.plant);
  const warnings = [];
  for (let i = 0; i < planted.length; i += 1) {
    for (let j = i + 1; j < planted.length; j += 1) {
      const left = planted[i].plant;
      const right = planted[j].plant;
      if (left.avoids.includes(right.id) || right.avoids.includes(left.id)) {
        warnings.push({ first: left.name, second: right.name, firstCell: planted[i].index + 1, secondCell: planted[j].index + 1 });
      }
    }
  }
  return warnings;
}

export function gardenSuggestions(state) {
  const suggestions = [];
  const open = orderedTasks(state.tasks.filter(task => !task.done));
  const overdue = open.filter(task => task.dueDate < dateKey());
  if (overdue.length) suggestions.push({ icon: "◷", tone: "amber", title: `${overdue.length} care ${overdue.length === 1 ? "task needs" : "tasks need"} a look`, body: `Start with “${overdue[0].title}” and update its date if plans changed.` });
  const low = state.inventory.filter(item => item.packets <= item.reorderAt);
  if (low.length) suggestions.push({ icon: "↗", tone: "green", title: `${low.length} seed ${low.length === 1 ? "variety is" : "varieties are"} running low`, body: `${getPlant(low[0].plantId)?.name ?? "A seed packet"} is on the reorder list.` });
  const flagged = state.beds.map(bed => ({ bed, count: companionWarnings(bed).length })).filter(item => item.count);
  if (flagged.length) suggestions.push({ icon: "✳", tone: "rose", title: "Review a plant pairing", body: `${flagged[0].bed.name} has a companion note to review.` });
  if (!suggestions.length) suggestions.push({ icon: "✦", tone: "green", title: "Your garden is in a good rhythm", body: "Add a care task or record a harvest to keep your season notes current." });
  return suggestions.slice(0, 3);
}

