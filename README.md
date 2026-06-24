# Pluto Storyteller

A private, offline desktop storyboard app for shot-by-shot visual planning. Create scenes and panels, sketch rough frames, add camera and dialogue notes, preview the flow, and export to PDF, PNG, JSON, or ZIP.

Built with Electron, React, and Konva. All project data is stored locally on your machine — no account or cloud required.

## Features

### Project & scene management
- Dashboard with recent projects and templates
- Create projects with title, description, and aspect ratio (16:9, 9:16, 1:1, 4:3, custom)
- Organize work into scenes with drag-and-drop reordering
- Duplicate and delete projects, scenes, and panels

### Panel grid editor
- Responsive grid view with configurable column count
- Panel thumbnails with duration badges
- Drag-and-drop panel reordering within and across scenes
- Properties sidebar: shot type, camera angle, duration, action, dialogue, notes
- Debounced auto-save for text fields

### Drawing editor
- Vector canvas powered by Konva (pencil, brush, eraser, shapes, arrows, text, images)
- **Brush textures:** Pencil, Smooth, Marker, Chalk, Ink
- **Color palettes:** preset swatches, grayscale row, custom color picker
- **Layers:** add, duplicate, delete, reorder, rename, lock, hide/show, opacity
- **Layer transform:** move, scale, and rotate an entire layer
- **Zoom & pan:** toolbar controls, Ctrl/Cmd + scroll, Hand tool, hold Space to pan
- **Reference panel:** floating window for reference images (drag, resize, zoom)
- Undo / redo with autosave of drawing JSON and flattened panel images

### Views & preview
- **Grid** — main storyboard layout
- **Draw** — full-screen panel sketch editor
- **Timeline** — chronological strip grouped by scene with total runtime
- **Preview** — fullscreen slideshow with autoplay (Space from grid view)

### Export
- **PDF** — storyboard document with panel images and metadata
- **PNG** — grid capture
- **JSON** — portable project data
- **ZIP** — project bundle with images

## Tech stack

| Layer | Technology |
|-------|------------|
| Desktop shell | Electron 31 |
| Build | electron-vite, Vite 5 |
| UI | React 18, TypeScript, Tailwind CSS |
| State | Zustand |
| Canvas | Konva, react-konva |
| Database | better-sqlite3 (SQLite) |
| Media | On-disk PNG files + custom `media://` protocol |
| Export | jsPDF, html-to-image, JSZip |
| DnD | @dnd-kit |

## Getting started

### Prerequisites
- Node.js 18+
- npm

### Install

```bash
npm install
```

### Development

```bash
npm run dev
```

### Type check

```bash
npm run typecheck
```

### Production build

```bash
npm run build
npm start
```

### Package installers

```bash
npm run dist        # current platform
npm run dist:mac    # macOS (.dmg)
npm run dist:win    # Windows (NSIS)
npm run dist:linux  # Linux (AppImage)
```

Built artifacts are written to `dist/`.

## Keyboard shortcuts

### Editor (grid view)
| Shortcut | Action |
|----------|--------|
| `Space` | Open preview |
| `Cmd/Ctrl + E` | Open export dialog |
| `Cmd/Ctrl + D` | Duplicate selected panel |
| `Delete` / `Backspace` | Delete selected panel |
| `←` / `→` | Select previous / next panel |

### Drawing screen
| Shortcut | Action |
|----------|--------|
| `V` | Select |
| `H` / `Space` (hold) | Pan |
| `P` | Pencil |
| `B` | Brush |
| `E` | Eraser |
| `L` | Line |
| `R` | Rectangle |
| `O` / `C` | Circle |
| `A` | Arrow |
| `T` | Text |
| `I` | Image |
| `Cmd/Ctrl + Z` | Undo |
| `Cmd/Ctrl + Shift + Z` or `Cmd/Ctrl + Y` | Redo |
| `Delete` / `Backspace` | Delete selected element |
| `Esc` | Deselect / exit layer transform |
| `[` / `]` | Decrease / increase brush size |
| `Cmd/Ctrl +` / `Cmd/Ctrl -` | Zoom in / out |
| `Cmd/Ctrl + 0` | Reset view |

Shortcuts are ignored while typing in input fields.

## Data storage

All data stays on your machine:

| Data | Location |
|------|----------|
| SQLite database | `{userData}/storyteller.db` |
| Panel images & thumbnails | `{userData}/media/` |
| Reference images (per project) | Browser `localStorage` |

On macOS, `userData` is typically:

```
~/Library/Application Support/pluto-storyteller/
```

Panel drawings are stored as JSON in SQLite; flattened PNGs are saved alongside for thumbnails and export.

## Project structure

```
src/
├── main/           # Electron main process (DB, IPC, export, file storage)
├── preload/        # Secure context bridge (window.api)
├── renderer/       # React UI
│   └── src/
│       ├── components/
│       │   ├── dashboard/     # Project list & creation
│       │   ├── editor/        # Grid, sidebar, properties
│       │   ├── panel-editor/  # Konva drawing canvas
│       │   ├── timeline/      # Timeline view
│       │   ├── preview/       # Slideshow preview
│       │   └── export/        # Export dialog
│       ├── store/             # Zustand app state
│       └── lib/               # Utilities & selectors
└── shared/         # Types, constants, IPC channel names
```

## Architecture notes

- **Main / renderer split:** SQLite and filesystem access run in the main process; the renderer talks to them through typed IPC via `window.api`.
- **Hybrid storage:** Metadata in SQLite, binary assets (panel PNGs) on disk, referenced by filename.
- **`media://` protocol:** Serves local images to the renderer without exposing raw file paths. Filenames use the URL path (not host) to preserve case-sensitive `nanoid` IDs.

## License

MIT — see [package.json](./package.json).
