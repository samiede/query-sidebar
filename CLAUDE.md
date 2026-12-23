# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ObsidianTaskSidebar - An Obsidian plugin that displays configurable Dataview queries in a dedicated sidebar view. Users can add multiple queries, enable/disable them individually, and view results in a persistent right sidebar panel.

## Development Commands

### Setup
```bash
npm install
```

### Build
```bash
npm run build        # Production build
npm run dev          # Development mode with watch
```

### Development
```bash
npm run dev          # Starts esbuild in watch mode
# The plugin will auto-rebuild when files change
# Reload Obsidian (Ctrl+R) to see changes
```

### Testing
```bash
# Manual testing in Obsidian:
# 1. Build the plugin (npm run dev or npm run build)
# 2. Copy/symlink to vault: .obsidian/plugins/query-sidebar/
# 3. Reload Obsidian and enable the plugin
# 4. Click the ribbon icon or use command palette
```

### Linting
```bash
npm run lint
```

## Architecture

### Plugin Structure

The plugin follows standard Obsidian plugin architecture:

1. **Main Plugin (main.ts)** - Entry point that extends `Plugin` class
   - Registers the custom view type
   - Adds ribbon icon and commands
   - Manages settings and view lifecycle
   - Activates view in right sidebar on load

2. **TaskSidebarView (src/TaskSidebarView.ts)** - Custom view extending `ItemView`
   - Renders Dataview query results
   - Integrates with Dataview API
   - Handles query execution and error display
   - Supports TASK, LIST, TABLE queries

3. **Settings (src/settings.ts)** - Settings tab extending `PluginSettingTab`
   - UI for managing queries (add/edit/delete/toggle)
   - Triggers view refresh on changes
   - Provides query examples

4. **Types (src/types.ts)** - TypeScript definitions
   - DataviewQuery interface
   - TaskSidebarSettings interface
   - DataviewApi interface
   - Default settings

### Key Files

- **main.ts** - Main plugin class with view registration and lifecycle management
- **src/TaskSidebarView.ts** - Core view implementation that renders queries
- **src/settings.ts** - Settings UI for configuring queries
- **src/types.ts** - TypeScript type definitions
- **styles.css** - CSS styling for the sidebar and settings
- **manifest.json** - Plugin metadata (id, version, description)
- **esbuild.config.mjs** - Build configuration (bundles to main.js)

### Data Flow

1. **Plugin Load**
   - `onload()` loads settings from `data.json`
   - Registers view type with workspace
   - Activates view in right sidebar

2. **View Rendering**
   - `TaskSidebarView.render()` fetches Dataview API
   - Iterates through enabled queries
   - Executes each query using `dataviewApi.executeJs()`
   - Renders results in dedicated sections

3. **Settings Changes**
   - User modifies query in settings tab
   - `saveSettings()` persists to `data.json`
   - `refreshView()` triggers re-render of all open views

4. **Query Execution**
   - Query string is wrapped for JavaScript execution
   - TASK queries → `dv.taskList()`
   - LIST queries → `dv.list()`
   - TABLE queries → `dv.table()`
   - Results rendered in container div

## Obsidian Plugin Specifics

### Dataview Integration

The plugin requires Dataview to be installed and enabled:
```typescript
const dataviewApi = this.app.plugins.plugins.dataview?.api;
```

### View Registration

Custom views must be registered in `onload()`:
```typescript
this.registerView(VIEW_TYPE_TASK_SIDEBAR, (leaf) => new TaskSidebarView(leaf, this));
```

### Sidebar Placement

Views are opened in the right sidebar:
```typescript
const rightLeaf = workspace.getRightLeaf(false);
await rightLeaf.setViewState({ type: VIEW_TYPE_TASK_SIDEBAR, active: true });
```

### Settings Persistence

Settings are automatically saved to `.obsidian/plugins/query-sidebar/data.json`:
```typescript
await this.saveData(this.settings);  // Save
this.settings = await this.loadData();  // Load
```

### Manifest Requirements

- `minAppVersion`: Minimum Obsidian version (0.15.0)
- `id`: Unique plugin identifier (query-sidebar)
- `version`: Semantic versioning (1.0.0)

### Build Output

esbuild bundles everything into a single `main.js` file that Obsidian loads. The build:
- Bundles all TypeScript files
- Externalizes Obsidian API
- Targets ES2018
- Generates sourcemaps in dev mode
