# Product and implementation notes

## Product goal

Make the recurring work of a compact food garden visible without turning gardening into a spreadsheet. The default page gives a useful seasonal snapshot; the individual screens support planning and record keeping.

## Main flows

1. **Plan:** create a bed, choose its dimensions, and plant a crop into a cell.
2. **Care:** add a dated task, complete it, or move it one day forward.
3. **Learn:** review companion notes attached to the selected bed.
4. **Harvest:** record a quantity and date, then keep the history for later.
5. **Maintain:** change seed packet counts and export a complete backup.

## Trade-offs

- The first version is intentionally local-only. Sync and accounts would add backend and security requirements.
- Companion guidance is a small, visible rule set and should be treated as a prompt to research, not a guarantee.
- Tasks are date-based; the app does not send push notifications while it is closed.
- The project uses no charting or component library so the code stays inspectable for a beginner portfolio.

## Next improvements

- Add user-defined plant varieties and crop rotation history.
- Add printable bed plans and seasonal task lists.
- Add optional climate zone profiles and configurable frost dates.
- Add browser notifications behind an explicit opt-in.
- Add automated accessibility and interaction coverage.

