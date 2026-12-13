# Data model

Patchwork Garden stores one object under the `patchwork-garden-v1` local-storage key. The `schemaVersion` field is checked during restore so a random JSON file is not mistaken for a garden backup.

```js
{
  schemaVersion: 1,
  preferences: { gardenName: "Sunday Garden", unit: "metric" },
  beds: [{
    id: "bed-herbs", name: "Kitchen herbs", rows: 3, cols: 4,
    cells: [{ plantId: "basil", plantedAt: "2026-04-10" }, null]
  }],
  tasks: [{ id, title, type, dueDate, bedId, plantId, notes, done }],
  harvests: [{ id, plantId, amount, unit, harvestedAt, notes }],
  inventory: [{ plantId, packets, reorderAt }]
}
```

Dates use the browser's local calendar in `YYYY-MM-DD` format. A bed has `rows * cols` cells, with `null` representing an empty square. Plant metadata is bundled in `src/catalog.js`; records store a plant id so descriptive catalogue details are not copied into every planting.

The JSON backup contains the full state object. Restoring it replaces the current state after user confirmation. This is a single-user browser app: it does not synchronize between devices or merge simultaneous edits.

