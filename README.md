# Kanso

A calm, editorial kanban board demo. Frontend only, no backend — everything lives in your browser's `localStorage`.

Built to feel good as much as look good: drag cards and lanes around, get confetti when something ships, and hear soft synthesized sounds along the way.

![Kanso in motion — open a card, drag it to Shipped, switch to dark mode](docs/screenshots/demo.gif)

## Screenshots

![Kanso board in light mode](docs/screenshots/board-light.webp)

| Dark mode | Card drawer |
| --- | --- |
| ![Kanso board in dark mode](docs/screenshots/board-dark.webp) | ![Card detail drawer](docs/screenshots/card-drawer.webp) |

<img src="docs/screenshots/mobile-board.webp" alt="Kanso on a phone" width="300" />

## Features

- **Warm editorial design** — Manrope + Instrument Serif, paper-toned surfaces, and light/dark themes with an animated circular View Transition. The theme is painted before first render, so there is no flash.
- **Drag and drop** — reorder cards within a lane, move cards between lanes, drop into empty lanes, drag whole lanes by the grip handle, and press `Esc` mid-drag to cancel. Touch long-press and keyboard drag are supported too.
- **Shipping celebration** — dropping a card into the done lane (`Shipped`) fires confetti at the card and shows a "Shipped it!" toast.
- **Card drawer** — edit title, description, label, priority, lane, due date, assignees, checklist, and comments.
- **Fast entry** — inline quick-add composer per lane and a full "New task" sheet.
- **Search and filters** — filter by label or priority and search across tasks, labels, and people.
- **Forgiving** — deleting a card or section, or resetting the demo, can be undone from a toast.
- **Sound** — pick up, drop, cancel, and celebrate cues synthesized with the Web Audio API; toggle in the top bar.
- **Persistence** — board, theme, and sound preferences are saved to `localStorage`.
- **Responsive** — the board scrolls horizontally on small screens and the drawer becomes full-screen.

## Stack

- [Vite](https://vite.dev/) + [React 19](https://react.dev/) + TypeScript
- [@dnd-kit](https://dndkit.com/) for drag and drop
- [lucide-react](https://lucide.dev/) for icons
- Fontsource self-hosted Manrope Variable and Instrument Serif
- oxlint for linting

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint |

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `N` | Open the new task sheet |
| `/` or `Ctrl/Cmd + K` | Focus search |
| `Ctrl/Cmd + Enter` | Create the task from the new task sheet |
| `Esc` | Close the drawer / composer / cancel a drag |

## Project structure

```
src/
  App.tsx            App shell, state, and all board operations
  components/        TopBar, Hero, FilterBar, Board, Column, Card, CardDrawer,
                     AddSection, Confetti, Toasts, and small presentational pieces
  data/seed.ts       Seed board: "Product launch" with sample columns, cards, labels, people
  data/covers.ts     Cover image metadata
  hooks/             useClickOutside, useCountUp, usePresence
  lib/               board helpers, dates, ids, sound synthesis, storage
  styles.css         Design tokens and all component styles
  types.ts           Board, column, card, label, and person types
```

## Storage keys

| Key | Contents |
| --- | --- |
| `kanso.board.v1` | Columns, cards, labels, and people |
| `kanso.theme.v1` | `light` or `dark` |
| `kanso.sound.v1` | `on` or `off` |

Clearing these keys (or "Reset demo" in the board menu) restores the seed board.
