# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**log-lottery** is a hybrid desktop/web lottery application built with Vue 3, TypeScript, and Tauri. It features an interactive 3D lottery sphere using Three.js where participant names float and can be selected for draws. The application supports complete customization of participants, prizes, themes, background images, and music.

## Development Commands

```bash
# Install dependencies (requires pnpm >=10.x and Node.js >=22.x)
pnpm install

# Development server (runs on localhost:6719)
pnpm dev

# Tauri desktop app development (requires Rust environment)
pnpm tauri dev

# Production build
pnpm build

# Alternative build modes
pnpm build:pre     # Build with bundle analyzer
pnpm build:file    # Build for static file hosting (uses hash history)

# Tauri desktop build
pnpm tauri build

# Testing
pnpm test          # Run Vitest tests
pnpm test:ui       # Run Vitest with UI

# Linting
pnpm lint          # Check code with ESLint
pnpm lint:fix      # Fix ESLint issues automatically

# Version management
pnpm update-version  # Bump version number
```

## Architecture

### Dual-Platform Support
The application runs identically as:
- **Web app**: Deployed with base path `/log-lottery/` (GitHub Pages compatible)
- **Tauri desktop app**: Windows wrapper (Rust-based) for offline use

Build mode affects routing and base path:
- `file` mode or Tauri: Uses `createWebHashHistory()` and relative base path `./`
- Default: Uses `createWebHistory()` with base path `/log-lottery/`

### Directory Structure

```
src/
├── views/           # Main pages (Home, Config, Demo)
│   ├── Home/        # Lottery interface with 3D sphere
│   ├── Config/      # Admin settings (Person, Prize, Global, Readme)
│   └── Demo/        # Testing environment
├── components/      # Reusable UI components
│   └── ui/          # Shadcn-vue base components (auto-imported)
├── layout/          # Page layouts with sidebar navigation
├── composables/     # Vue 3 composition functions (business logic layer)
├── store/           # Pinia stores (personConfig, prizeConfig, globalConfig, system)
├── utils/
│   └── dexie/       # IndexedDB wrapper via Dexie.js
├── locales/         # i18n files (zhCn, en)
├── router/          # Vue Router with nested routes
└── types/           # TypeScript interfaces (IPersonConfig, IPrizeConfig, etc.)
```

### Key Architectural Patterns

1. **Configuration-Driven Design**: Nearly all aspects are user-configurable through Pinia stores that persist to IndexedDB
2. **3D + 2D Hybrid**: Core lottery uses Three.js sphere (`/views/Home`), while config UI uses standard Vue components
3. **useViewModel Pattern**: Business logic in composables returns reactive state and actions for components
4. **Auto-Import Setup**:
   - Vue APIs, VueRouter, VueUse, store functions are auto-imported
   - Components in `/components/ui/` are auto-registered
   - Icons from `@iconify` are available as `Icon{name}`

### State Management (Pinia Stores)

| Store | Purpose | Key Types |
|-------|---------|-----------|
| `globalConfig` | Theme, music, images, UI settings | `IMusic`, `IImage` |
| `personConfig` | Participant management | `IPersonConfig` |
| `prizeConfig` | Prize configuration | `IPrizeConfig`, `Separate` |
| `system` | System-level state | - |

All stores use `pinia-plugin-persist` to save to IndexedDB automatically.

### Data Persistence

- **Primary**: IndexedDB via Dexie.js (`src/utils/dexie/`)
- **Fallback**: LocalForage for older browsers
- User-uploaded images and music are stored as Blobs in IndexedDB

### Nested Routing

The router uses deeply nested routes for the Config section:
- `/log-lottery/config` → Config layout
  - `/log-lottery/config/person` → Person management
    - `/log-lottery/config/person/all` → All participants
    - `/log-lottery/config/person/already` → Winners list
  - `/log-lottery/config/prize` → Prize configuration
  - `/log-lottery/config/global` → Global settings (face, image, music)

## Important Development Notes

### Build Configuration (vite.config.ts)

- **Minification**: Uses `terser` for web builds, `esbuild` for Tauri
- **Code Splitting**: Vendor chunks split by package in `node_modules`
- **Legacy Support**: `file` mode includes `@vitejs/plugin-legacy` for older browsers
- **Console Removal**: Production builds strip `console.log` via terser
- **Compression**: Gzip compression enabled for assets >10KB

### 3D Sphere (Three.js)

- Version locked at `three@0.166.0` (see package.json)
- Uses `three-css3d` for CSS3DRenderer in sphere visualization
- Tween.js and GSAP handle animations

### Internationalization

- Uses `vue-i18n` with locale files in `src/locales/`
- Supports Chinese (zhCn) and English (en)
- Browser language detection defaults to `browserLanguage`

### Git Workflow

- **main**: Production branch (documentation, formatting PRs ok)
- **release**: Current live version
- **dev**: Feature development PR target
- Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages

### Excel Import/Export

- Uses `xlsx` library for participant list management
- Template download available in Person Configuration UI
