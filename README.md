# Tandem

A focused product workspace built from the original QuickSell Kanban application. Group work by status, assignee or priority; edit tasks, plan dates, and understand the work without leaving the board.

[Open Tandem](https://tandem-pranjhi.vercel.app)

![Tandem board in light mode](docs/screenshots/board-light.jpg)

<details>
<summary>Dark theme, mobile and tablet</summary>

![Tandem board in dark mode](docs/screenshots/board-dark.jpg)
<img src="docs/screenshots/board-mobile.jpg" width="390" alt="Tandem board on a mobile viewport" />


![Tandem on an 820px tablet viewport](docs/screenshots/board-tablet.jpg)

</details>

These are real browser captures with the original API tickets. The board intentionally scrolls horizontally; columns never wrap into multiple rows.

## Workspace

- Overview, My tasks, Board, Timeline, and Analytics views.
- Collapsible sidebar, workspace naming, team ownership perspective, theme controls, and an activity inbox.
- Ctrl/Cmd + K command palette with task search, view navigation and keyboard shortcuts.
- Status, assignee and priority grouping; title, priority and custom ordering; intersecting search, priority, assignee and tag filters.
- Pointer and keyboard drag-and-drop using dnd-kit, highlighted drop targets, empty columns, column collapse, and a board minimap.
- Quick task creation and a detail panel with editable title, description, status, priority, owner, due date, tags, blocker flag, subtasks, comments, and activity.
- Focus mode limits work to the selected team member. This is a viewing perspective, not authentication.
- Project pulse, relative workload heatmap, recorded completion trends, date-based timeline and activity replay use actual workspace data.
- Accessible labels, focus-contained dialogs, reduced-motion handling, and responsive desktop/mobile layouts.

## Data and limitations

The existing [QuickSell assignment API](https://api.quicksell.co/v1/internal/frontend-assignment) is read-only and contains sample tasks and team members. Tandem preserves that integration. No fabricated deadlines, completion metrics, comments or historical movements are added.

**This is a local workspace demonstration, not a multi-user backend.** Edits overlay refreshed API records and persist in browser localStorage alongside created tasks, deletions, comments, preferences and up to 200 activity events. Nothing is written back to the API. Other devices and users will not see local changes. Clearing browser storage removes them; do not use this app as the sole record for important work. When storage is unavailable, an explicit session-only warning appears. A failed API request can show previously saved records and offers Retry.

Timeline entries require due dates. Completion trends count local transitions into Done, including re-completion after reopening. Workload intensity is relative task count, not an estimate of hours or capacity. The activity replay plays recorded events; it does not reconstruct a historical server snapshot.

## Assistant: explicitly demo mode

The assistant has **no connected AI provider**. `src/workspace/Assistant.js` is an asynchronous service adapter with transparent deterministic rules for summaries, recorded blockers, keyword-based priority suggestions, reviewable task drafts and generic checklists. Every output is labelled as a rule-based demo. Suggestions require an explicit Apply/Add action.

For real LLM integration, replace the adapter with calls to an authenticated server endpoint; keep provider keys on the server, validate structured outputs, define data-sharing rules, and retain confirmation before task changes.

## Run locally

Node.js 22 recommended.

```sh
cd quickshell/kanban-board
npm ci --legacy-peer-deps
npm start
```

The app opens at `http://localhost:3000`.

```sh
npm run lint
CI=true npm test -- --watchAll=false --runInBand
CI=true npm run build
```

The production bundle is in `build/`. The repository workflow runs lint, tests and build. The Create React App toolchain retains known legacy dependency/audit warnings; a separate toolchain migration and dependency review are needed before treating it as a production service.

## Architecture

| Module | Responsibility |
| --- | --- |
| `src/workspace/Workspace.jsx` | Workspace layout, navigation, filters, preferences and command palette |
| `useWorkspace.js` | Abortable API loading, validation, local overlays, mutations and activity |
| `model.js` | Pure grouping, filtering, metrics, overdue checks and drop-property mapping |
| `Board.jsx` | Sortable cards, droppable columns, collapse controls and minimap |
| `TaskDetail.jsx` | Creation, editable properties, draft-safe closing, subtasks and comments |
| `Views.jsx` | Overview, task list, timeline, workload, analytics and replay |
| `UI.jsx` | Avatars, status/priority icons, progress and accessible modal surfaces |
| `Assistant.js` | Replaceable, rule-based demo service |
| `src/App.css` | Light/dark tokens, layout, responsive states and reduced motion |

## Deploy to Vercel

Import this repository and set **Root Directory** to `quickshell/kanban-board`. The checked-in `vercel.json` sets Create React App, `npm ci --legacy-peer-deps`, `npm run build`, `build/` output and SPA fallback routing. No API keys are required.

The initial deployment was published using the personal Vercel account. Automatic GitHub deployments require connecting GitHub to Vercel; this connection is distinct from Codex's GitHub plugin.
