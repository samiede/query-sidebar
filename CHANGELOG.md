# Changelog

All notable changes to the Query Sidebar plugin will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.4]

### Fixed
- README uses the Query Sidebar name and current command name throughout

## [1.0.3]

### Fixed
- Address community review: do not detach leaves on unload, raise minAppVersion to 1.7.2, replace inline styles and innerHTML, use setHeading, simplify command names, tighten types

## [1.0.2]

### Fixed
- Removed `!important` and `clip-path` from styles to satisfy the CSS lint

## [1.0.1]

### Fixed
- Manifest description now ends with punctuation
- README title matches the manifest name

## [1.0.0] - Initial Release

### Features
- Display Dataview and Tasks plugin queries in a dedicated right sidebar view
- Support for multiple configurable queries
- Individual enable/disable toggle for each query
- Collapsible query sections with persistent state
- Interactive task checkboxes that update source files when clicked
- Support for both Dataview queries (TASK, LIST, TABLE) and Tasks plugin queries
- Automatic query type detection with manual override support (`tasks:` or `dataview:` prefix)
- Customizable ribbon icon
- Settings UI for managing queries (add, edit, delete, reorder)
- Query examples in settings for easy setup

### Technical Details
- Uses Obsidian's MarkdownRenderer for proper plugin integration
- Leverages Dataview API and Tasks plugin rendering
- Persistent settings stored in `.obsidian/plugins/query-sidebar/data.json`
- Real-time file modification for task completion toggling
- Automatic view refresh after task updates

## [Unreleased]

### Fixed - 2026-02-05
- Fixed critical bug where only the first task checkbox was clickable
  - Issue was caused by incorrect TypeScript type annotation in `makeTasksInteractive` method
  - `querySelectorAll` returns `NodeListOf<Element>`, but forEach callback was explicitly typed as `HTMLElement`
  - Changed from `taskItems.forEach((taskItem: HTMLElement) =>` to proper type inference with internal casting
  - All task checkboxes now properly receive click handlers and can toggle task completion

---

## Notes

### Query Format Examples

**Dataview TASK queries:**
```
TASK
WHERE !completed
GROUP BY file.folder
```

**Tasks plugin queries:**
```
not done
due before tomorrow
```

**Explicit type specification:**
```
tasks: not done
dataview: TASK WHERE !completed
```
