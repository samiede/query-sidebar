# Installation Guide

## Quick Start

### 1. Install to Obsidian Vault

Copy the plugin to your vault's plugins directory:

```bash
# Navigate to your Obsidian vault
cd /path/to/your/vault

# Create the plugin directory
mkdir -p .obsidian/plugins/query-sidebar

# Copy the necessary files
cp /Users/samiede/Code/ObsidianTaskSidebar/main.js .obsidian/plugins/query-sidebar/
cp /Users/samiede/Code/ObsidianTaskSidebar/manifest.json .obsidian/plugins/query-sidebar/
cp /Users/samiede/Code/ObsidianTaskSidebar/styles.css .obsidian/plugins/query-sidebar/
```

Or create a symbolic link for development:

```bash
ln -s /Users/samiede/Code/ObsidianTaskSidebar /path/to/your/vault/.obsidian/plugins/query-sidebar
```

### 2. Enable the Plugin

1. Open Obsidian
2. Go to Settings → Community Plugins
3. Disable Safe Mode (if enabled)
4. Click "Browse" or refresh the plugin list
5. Find "Task Sidebar" and enable it

### 3. Verify Installation

1. You should see a list-checks icon (✓) in the left ribbon
2. Click the icon to open the Task Sidebar
3. The sidebar will appear on the right side

## Prerequisites

**Required:**
- Obsidian v0.15.0 or higher
- [Dataview plugin](https://github.com/blacksmithgu/obsidian-dataview) installed and enabled

**To install Dataview:**
1. Go to Settings → Community Plugins → Browse
2. Search for "Dataview"
3. Install and enable it

## First Time Setup

### Default Query

The plugin comes with a default example query that shows incomplete tasks:

```
TASK
WHERE !completed
GROUP BY file.link
```

### Adding Your First Custom Query

1. Open Settings → Task Sidebar
2. Click "Add New Query"
3. Enter a name (e.g., "Today's Tasks")
4. Enter your Dataview query:
   ```
   TASK
   WHERE !completed AND due = date(today)
   ```
5. Click outside the text area to save
6. The sidebar will automatically refresh

## Development Mode

For plugin development with auto-reload:

```bash
cd /Users/samiede/Code/ObsidianTaskSidebar

# Start watch mode
npm run dev

# In another terminal, watch the output file
ls -lh main.js

# After making changes, reload Obsidian with Ctrl+R (Cmd+R on Mac)
```

## Troubleshooting

### Plugin Doesn't Appear

1. Check that all three files (main.js, manifest.json, styles.css) are in the correct directory
2. Reload Obsidian (Ctrl+R or Cmd+R)
3. Make sure Community Plugins are enabled

### Queries Not Working

1. Verify Dataview plugin is installed and enabled
2. Check Settings → Dataview to ensure it's active
3. Try a simple query first:
   ```
   LIST
   FROM ""
   ```

### Sidebar Not Opening

1. Use Command Palette (Ctrl+P or Cmd+P)
2. Search for "Open Task Sidebar"
3. Or try clicking the ribbon icon again

### Empty Results

1. Make sure you have notes with tasks (- [ ] task)
2. Check that your query syntax is correct
3. View query examples in Settings → Task Sidebar

## Uninstallation

1. Go to Settings → Community Plugins
2. Find "Task Sidebar" and click the X to uninstall
3. Or manually delete the folder:
   ```bash
   rm -rf /path/to/vault/.obsidian/plugins/query-sidebar
   ```

## Support

For issues or questions:
- Check the [README.md](README.md) for usage examples
- Review the [CLAUDE.md](CLAUDE.md) for architecture details
- Open an issue on GitHub (if published)
