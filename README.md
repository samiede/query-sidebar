# Query Sidebar

Display configurable Dataview queries in a sidebar view.

## Features

- Display multiple Dataview queries in a dedicated sidebar view
- Configure queries through settings interface
- Enable/disable individual queries
- Support for TASK, LIST, TABLE, and JavaScript queries
- Automatic refresh when settings change
- Persistent sidebar view across sessions

## Requirements

- Obsidian v0.15.0 or higher
- [Dataview plugin](https://github.com/blacksmithgu/obsidian-dataview) installed and enabled

## Installation

### From the community plugins directory

1. Open Settings → Community plugins → Browse
2. Search for "Query Sidebar"
3. Install and enable it

### Manual Installation (no coding needed)

1. Go to the [latest release](https://github.com/samiede/query-sidebar/releases/latest) and download `query-sidebar-<version>.zip` (under **Assets**).
2. Double-click the zip to unzip it. You'll get a folder called `query-sidebar`.
3. In Obsidian, open Settings → Community plugins and click the folder icon next to "Installed plugins". This opens your vault's `plugins` folder.
   - If you don't see a `plugins` folder, turn on Community plugins first, or create one.
   - On a Mac, the `.obsidian` folder is hidden. Press `Cmd + Shift + .` in Finder to show hidden files.
4. Move the `query-sidebar` folder into that `plugins` folder.
5. Restart Obsidian, then open Settings → Community plugins and switch on **Query Sidebar**.

Query Sidebar also needs the **Dataview** plugin (and optionally **Tasks**) installed and enabled.

### Development Installation

1. Clone this repository into your vault's `.obsidian/plugins/` directory:
   ```bash
   cd /path/to/vault/.obsidian/plugins
   git clone https://github.com/samiede/query-sidebar.git
   cd query-sidebar
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the plugin:
   ```bash
   npm run dev
   ```

4. Reload Obsidian and enable the plugin

## Usage

### Opening the Sidebar

- Click the list icon in the left ribbon
- Use the command palette: "Query Sidebar: Open sidebar"
- The sidebar will appear in the right sidebar area

### Configuring Queries

1. Open Settings → Query Sidebar
2. Add a new query or edit existing ones
3. For each query, provide:
   - **Name**: Display name for the query
   - **Query**: Dataview query string (see examples below)
   - **Enable/Disable**: Toggle to show/hide the query

### Query Examples

**Incomplete Tasks:**
```
TASK
WHERE !completed
```

**Tasks Due Today:**
```
TASK
WHERE !completed AND due = date(today)
```

**Files from a Folder:**
```
LIST
FROM "Projects"
```

**Table of Recent Files:**
```
TABLE file.ctime as "Created", file.mtime as "Modified"
FROM ""
SORT file.mtime DESC
LIMIT 10
```

**JavaScript Query:**
```js
dv.taskList(dv.pages().file.tasks.where(t => !t.completed))
```

## Development

### Build Commands

- `npm run dev` - Start development mode with watch
- `npm run build` - Build for production
- `npm run lint` - Run ESLint

### Project Structure

```
query-sidebar/
├── main.ts                    # Main plugin entry
├── src/
│   ├── TaskSidebarView.ts    # Custom view implementation
│   ├── settings.ts           # Settings tab
│   └── types.ts              # TypeScript definitions
├── styles.css                # Plugin styles
├── manifest.json             # Plugin metadata
└── package.json              # Dependencies
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

## Support

If you encounter any issues or have feature requests, please [open an issue](https://github.com/samiede/query-sidebar/issues).
