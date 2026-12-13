const STORAGE_KEY = "patchwork-garden-v1";

export function makeId(prefix = "item") {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  return `${prefix}-${random}`;
}

export function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDate(days, from = new Date()) {
  const copy = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
  copy.setDate(copy.getDate() + days);
  return dateKey(copy);
}

const bed = (id, name, rows, cols, placements) => {
  const cells = Array.from({ length: rows * cols }, () => null);
  for (const [index, plantId, daysAgo] of placements) {
    cells[index] = { plantId, plantedAt: shiftDate(-daysAgo) };
  }
  return { id, name, rows, cols, cells, createdAt: shiftDate(-110) };
};

export function createDemoState() {
  return {
    schemaVersion: 1,
    preferences: { gardenName: "Sunday Garden", unit: "metric" },
    beds: [
      bed("bed-sun", "The sunny patch", 3, 4, [[0, "tomato", 42], [1, "basil", 22], [3, "marigold", 32], [5, "pepper", 28], [7, "basil", 18], [9, "tomato", 42], [10, "marigold", 30]]),
      bed("bed-greens", "Greens & roots", 3, 4, [[0, "lettuce", 19], [2, "carrot", 35], [4, "radish", 8], [5, "lettuce", 19], [8, "carrot", 35], [10, "onion", 26]]),
      bed("bed-trellis", "Trellis corner", 2, 5, [[0, "pea", 35], [1, "pea", 35], [4, "dill", 20], [5, "cucumber", 20], [7, "marigold", 32]])
    ],
    tasks: [
      { id: "task-water", title: "Water the sunny patch", type: "Watering", dueDate: shiftDate(0), bedId: "bed-sun", plantId: "tomato", notes: "Check the top few centimetres first.", done: false, createdAt: shiftDate(-2) },
      { id: "task-feed", title: "Feed the peppers", type: "Feeding", dueDate: shiftDate(1), bedId: "bed-sun", plantId: "pepper", notes: "Use a gentle, balanced feed.", done: false, createdAt: shiftDate(-4) },
      { id: "task-thin", title: "Thin the carrot row", type: "Thinning", dueDate: shiftDate(-1), bedId: "bed-greens", plantId: "carrot", notes: "Leave room for roots to size up.", done: false, createdAt: shiftDate(-3) },
      { id: "task-pick", title: "Pick the snap peas", type: "Harvest", dueDate: shiftDate(2), bedId: "bed-trellis", plantId: "pea", notes: "Check the vines from top to bottom.", done: false, createdAt: shiftDate(-1) },
      { id: "task-prune", title: "Pinch tomato side shoots", type: "Pruning", dueDate: shiftDate(3), bedId: "bed-sun", plantId: "tomato", notes: "Only for varieties that benefit from pruning.", done: false, createdAt: shiftDate(-1) },
      { id: "task-sow", title: "Sow another lettuce row", type: "Sowing", dueDate: shiftDate(5), bedId: "bed-greens", plantId: "lettuce", notes: "Succession sow for a longer harvest.", done: true, createdAt: shiftDate(-10) }
    ],
    harvests: [
      { id: "harvest-radish", plantId: "radish", amount: 6, unit: "pieces", harvestedAt: shiftDate(-1), notes: "First little bunch." },
      { id: "harvest-lettuce", plantId: "lettuce", amount: 180, unit: "g", harvestedAt: shiftDate(-3), notes: "Outer leaves for lunch." },
      { id: "harvest-basil", plantId: "basil", amount: 24, unit: "leaves", harvestedAt: shiftDate(-5), notes: "A quick kitchen pick." }
    ],
    inventory: [
      { plantId: "tomato", packets: 2, reorderAt: 1 },
      { plantId: "basil", packets: 1, reorderAt: 1 },
      { plantId: "carrot", packets: 0, reorderAt: 1 },
      { plantId: "lettuce", packets: 3, reorderAt: 1 },
      { plantId: "radish", packets: 1, reorderAt: 1 },
      { plantId: "bean", packets: 2, reorderAt: 1 },
      { plantId: "pepper", packets: 1, reorderAt: 1 },
      { plantId: "marigold", packets: 1, reorderAt: 1 },
      { plantId: "pea", packets: 0, reorderAt: 1 }
    ]
  };
}

function isValidState(value) {
  return Boolean(value && value.schemaVersion === 1 && value.preferences &&
    Array.isArray(value.beds) && Array.isArray(value.tasks) &&
    Array.isArray(value.harvests) && Array.isArray(value.inventory) &&
    value.beds.every(item => Number.isInteger(item.rows) && Number.isInteger(item.cols) && Array.isArray(item.cells)));
}

export const Store = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDemoState();
      const parsed = JSON.parse(raw);
      return isValidState(parsed) ? parsed : createDemoState();
    } catch {
      return createDemoState();
    }
  },
  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },
  parseBackup(text) {
    const parsed = JSON.parse(text);
    if (!isValidState(parsed)) throw new Error("This file is not a Patchwork Garden backup.");
    return parsed;
  },
  reset() {
    localStorage.removeItem(STORAGE_KEY);
    return createDemoState();
  }
};

