# League Companion - Project Guidelines

## Tech Stack

- **Desktop**: Electron (latest)
- **Frontend**: React 19 + TypeScript
- **Build**: electron-vite
- **Styling**: Tailwind CSS v4 + shadcn/ui

## Project Structure

```
src/
├── main/                           # Electron main process
│   ├── index.ts                    # Entry point, IPC handlers
│   └── modules/
│       ├── lcu.ts                  # League Client (league-connect) wrapper
│       └── store.ts                # Persistence (electron-store) wrapper
│
├── preload/
│   ├── index.ts                    # Exposes APIs to renderer
│   └── index.d.ts                  # TypeScript types for window.lcu
│
└── renderer/src/                   # React app
    ├── App.tsx                     # Root component, orchestrates initialization
    ├── main.tsx                    # React entry point
    │
    ├── assets/
    │   └── main.css                # Tailwind + shadcn theme (dark cyberpunk)
    │
    ├── lib/
    │   └── logger.ts               # App-wide logging system
    │
    ├── hooks/
    │   └── useAppInit.ts           # App initialization hook
    │
    ├── components/
    │   ├── LoadingScreen.tsx       # Loading/splash screen
    │   ├── layout/
    │   │   ├── AppLayout.tsx       # Main 3-panel layout
    │   │   ├── Sidebar.tsx         # Left sidebar (profile, rank)
    │   │   ├── MainHeader.tsx      # Header with tabs
    │   │   └── TerminalPanel.tsx   # Bottom terminal/log panel
    │   └── matches/
    │       ├── MatchCard.tsx       # Match row in list
    │       └── MatchDetail.tsx     # Match detail view
    │
    └── pages/
        └── Home.tsx                # Main page (matches, analytics)
```

## Key Patterns

### App Initialization

The app uses a task-based initialization system in `App.tsx`:

```tsx
const initTasks: InitTask[] = [
  {
    id: 'lcu-connect',
    name: 'Connecting to League Client...',
    run: async () => {
      logger.info('Attempting to connect...')
      const connected = await window.lcu.connect()
      if (!connected) throw new Error('Could not connect')
      logger.success('Connected to League Client')
    }
  },
  // Add more tasks as needed:
  // { id: 'load-settings', name: 'Loading...', run: async () => { ... } },
  // { id: 'optional-task', name: '...', run: async () => { ... }, optional: true },
]
```

- Tasks run sequentially
- Progress is tracked and displayed
- Failed required tasks show error + retry
- Optional tasks (with `optional: true`) don't block startup

### Logger System

The app has a centralized logging system that displays in the Terminal panel.

**Location**: `src/renderer/src/lib/logger.ts`

**Usage**:
```tsx
import { logger } from '../lib/logger'

// Log types
logger.info('Information message')      // Cyan, bullet prefix
logger.success('Success message')       // Green, checkmark prefix
logger.warning('Warning message')       // Yellow, warning prefix
logger.error('Error message')           // Red, X prefix
logger.action('User action')            // Purple, arrow prefix
```

**When to log**:
- `info` - System events, data fetching
- `success` - Successful operations (connected, saved, loaded)
- `warning` - Non-critical issues
- `error` - Failed operations
- `action` - User interactions (reviewed match, added tag, saved notes)

**Example from Home.tsx**:
```tsx
// On data fetch
logger.info('Fetching summoner data...')
logger.success(`Loaded ${summoner.gameName} with ${matches.length} matches`)

// On user action
logger.action('Marked match as reviewed')
logger.action('Added tags: fed, good-macro')
logger.success('Notes saved')
```

**Auto-logging changes with `logChanges()`**:

For tracking state changes (e.g., match updates), use `logChanges()` to auto-detect and log differences:

```tsx
import { logChanges } from '../lib/logger'

const handleUpdate = (newObj: MyType) => {
  const oldObj = items.find(i => i.id === newObj.id)
  if (oldObj) {
    logChanges(oldObj, newObj)  // Automatically logs all changes
  }
  setItems(...)
}
```

It handles:
- **Arrays**: logs added/removed items (`Added tags: fed, tilted`)
- **Booleans**: logs enabled/disabled (`Enabled reviewed`)
- **Other values**: logs updated (`Updated notes`)

### IPC Communication

Main process exposes APIs via preload script:

```
Main Process (src/main/)
    ↓ ipcMain.handle('lcu:getSummoner', ...)
Preload (src/preload/)
    ↓ window.lcu.getSummoner()
Renderer (src/renderer/)
```

To add a new IPC endpoint:

1. Add function in `src/main/modules/lcu.ts`
2. Add handler in `src/main/index.ts`: `ipcMain.handle('lcu:newMethod', ...)`
3. Expose in `src/preload/index.ts`: `newMethod: () => ipcRenderer.invoke('lcu:newMethod')`
4. Add types in `src/preload/index.d.ts`

### LCU Endpoint Reference

Reference documentation for LCU API responses is in `docs/lcu-endpoints/`:

| File | Endpoint | Description |
|------|----------|-------------|
| `summoner.json` | `/lol-summoner/v1/current-summoner` | Current player info |
| `ranked-stats.json` | `/lol-ranked/v1/current-ranked-stats` | Ranked stats |
| `match-history-list.json` | `/lol-match-history/v1/products/lol/{puuid}/matches` | Match list (basic) |
| `match-details.json` | `/lol-match-history/v1/games/{gameId}` | Full match with all 10 players |

**Lane/Role to Position Mapping** (from `timeline` object):

| Lane | Role | Position |
|------|------|----------|
| TOP | SOLO | TOP |
| JUNGLE | NONE | JUNGLE |
| MIDDLE | SOLO | MIDDLE |
| BOTTOM | DUO_CARRY | BOTTOM (ADC) |
| BOTTOM | DUO_SUPPORT | UTILITY (Support) |

**Common Queue IDs**:
- `420` - Ranked Solo/Duo
- `440` - Ranked Flex
- `400` - Normal Draft
- `450` - ARAM

### Persistence (electron-store)

Match metadata and accounts are persisted using `electron-store`.

**Location**: `src/main/modules/store.ts`

**Store Schema**:
```typescript
{
  accounts: AccountInfo[]           // Known accounts for switcher
  matchMeta: {
    [puuid: string]: {              // Per-summoner
      [gameId: number]: {
        reviewed: boolean
        tags: string[]
        notes: string
      }
    }
  }
}
```

**Storage location**: `%APPDATA%/<app-name>/config.json`

**Usage**:
```tsx
// Save match metadata
await window.store.setMatchMeta(puuid, gameId, { reviewed: true, tags: ['fed'], notes: '' })

// Load all metadata for a summoner
const savedMeta = await window.store.getAllMatchMeta(puuid)

// Account management
await window.store.addAccount({ puuid, gameName, tagLine, profileIconId })
await window.store.removeAccount(puuid)  // Also deletes their match data
const accounts = await window.store.getAccounts()
```

**Account Switcher**: The sidebar shows a dropdown of all known accounts. Current account is auto-added on connect. Clicking X removes account + all their saved match data.

### Tailwind CSS v4 Configuration

Tailwind v4 uses CSS-first configuration in `main.css`:

```css
@import "tailwindcss";

/* IMPORTANT: Tell Tailwind where to scan for classes */
@source "../../../components";
@source "../../../lib";
@source "..";

/* Theme variables for shadcn */
@theme inline {
  --color-primary: hsl(var(--primary));
  /* ... */
}
```

The `@source` directives are required because shadcn components are outside the renderer folder.

### Adding shadcn Components

```bash
npx shadcn@latest add <component-name>
```

Components are installed to `src/components/ui/`.

## UI Layout

The app uses a 3-panel layout:

```
┌─────────────┬─────────────────────────────┐
│             │  Header + Tabs              │
│   Sidebar   ├─────────────────────────────┤
│   (fixed)   │                             │
│             │     Main Content            │
│  - Profile  │     (scrollable)            │
│  - Rank     │                             │
│  - Status   │                             │
├─────────────┼─────────────────────────────┤
│             │     Terminal Panel          │
│             │     (logs, debug)           │
└─────────────┴─────────────────────────────┘
```

## Available APIs

### window.lcu

| Method | Description |
|--------|-------------|
| `connect()` | Connect to League Client (waits if not running) |
| `isConnected()` | Check connection status |
| `getSummoner()` | Get current summoner info (gameName, tagLine, level, etc.) |
| `getRankedStats()` | Get ranked stats for all queues |
| `getMatchHistory(count?)` | Get recent matches (default: 10) |
| `disconnect()` | Disconnect from client |

### window.store

| Method | Description |
|--------|-------------|
| `getAccounts()` | Get all known accounts |
| `addAccount(account)` | Add/update account in list |
| `removeAccount(puuid)` | Remove account + all their match data |
| `getMatchMeta(puuid, gameId)` | Get metadata for a specific match |
| `setMatchMeta(puuid, gameId, meta)` | Save metadata for a match |
| `getAllMatchMeta(puuid)` | Get all saved metadata for a summoner |

## Commands

```bash
npm run dev      # Start development
npm run build    # Build for production
npm run lint     # Run ESLint
```

## Future Features (TODO)

- [x] Persist match reviews/tags/notes (electron-store)
- [x] Account switcher with delete
- [ ] Settings persistence (per-account)
- [ ] Champion select detection
- [ ] Analytics tab with charts
- [ ] Player notes system
