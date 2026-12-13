# Patchwork Garden

**A small-space garden planner that keeps the whole growing season in one place.** Plan raised beds, discover useful plant neighbours, stay ahead of care work, track harvests, and keep seed packets organised.

Patchwork Garden is a no-build, local-first web app made with plain HTML, CSS, and JavaScript. It runs in a browser, uses demo data on first launch, and keeps changes on the device with `localStorage`. It does not need an account, API key, framework, or external service.

## What you can do

- **See the season at a glance:** active beds, growing plants, open care tasks, recent harvests, and garden notes.
- **Plan beds visually:** add beds with different dimensions, place plants in individual cells, and edit or clear a cell.
- **Browse a plant library:** search and filter a curated starter catalogue by growing type.
- **Check plant neighbours:** get a heads-up when a bed contains combinations marked as poor companions in the bundled reference data.
- **Keep a care rhythm:** create watering, feeding, pruning, and other tasks; complete them or move them to tomorrow.
- **Record harvests:** log what you picked and when, then review the season's harvest history.
- **Manage seed stock:** adjust packet counts and see which varieties are running low.
- **Take your data with you:** download a JSON backup or restore a previously exported backup.
- **Use it on a phone or laptop:** layouts adapt to narrow screens, and key controls have keyboard focus states.

## Run it

The app uses JavaScript modules, so open it through a local web server instead of double-clicking `index.html`.

```bash
cd patchwork-garden
python -m http.server 8000
```

Then visit <http://localhost:8000>.

No install step is required. Any recent browser with support for ES modules, `localStorage`, and file downloads can run it.

## First steps

1. Open **Garden beds** and select a bed tile.
2. Click an empty square and choose a plant.
3. Add a care reminder from the **Care calendar**.
4. Log a pick in **Harvest log** when something is ready.
5. Use **Seed bank** to update your packet counts.
6. Choose **Export backup** before changing devices or clearing browser data.

The starter garden is sample content. Choose **Reset demo data** in the page footer to restore it.

## Project layout

```text
patchwork-garden/
├── index.html
├── styles.css
├── src/
│   ├── catalog.js    # Plant reference catalogue and neighbour guidance
│   ├── engine.js     # Dates, summaries, and garden insight calculations
│   ├── main.js       # App navigation, views, modals, and interactions
│   └── storage.js    # Demo state, validation, local persistence, backups
├── docs/
│   ├── data-model.md
│   └── project-notes.md
└── LICENSE
```

## Data and privacy

All garden records stay in this browser profile. The application makes no network requests. Clearing site data or using another browser removes or separates that browser's saved garden. Export a backup to move it elsewhere. Restoring a backup replaces the current garden after a confirmation step.

The bundled plant information is a lightweight planning aid, not a location-specific growing calendar. Frost dates, varieties, soil, climate, and local gardening guidance differ. Adjust dates and care plans for your own garden.

## Design notes

- Plain JavaScript modules with small boundaries between reference data, calculations, persistence, and UI.
- One versioned JSON state makes backup and restore straightforward.
- Rendered user-provided text is escaped before it is inserted into HTML.
- Companion guidance is a transparent lookup rule, not a machine-learning prediction.
- The demo seed data is generated relative to the current date so the dashboard remains useful when opened later.

## License

MIT. See [LICENSE](LICENSE).

