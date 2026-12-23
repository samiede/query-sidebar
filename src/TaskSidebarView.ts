import { ItemView, WorkspaceLeaf, MarkdownRenderer, TFile } from 'obsidian';
import type TaskSidebarPlugin from '../main';
import { DataviewApi } from './types';

export const VIEW_TYPE_TASK_SIDEBAR = 'task-sidebar-view';

export class TaskSidebarView extends ItemView {
	plugin: TaskSidebarPlugin;

	// Observers that keep dates in European format as Dataview renders/re-renders asynchronously.
	private dateObservers: MutationObserver[] = [];

	constructor(leaf: WorkspaceLeaf, plugin: TaskSidebarPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_TASK_SIDEBAR;
	}

	getDisplayText(): string {
		return 'Query Sidebar';
	}

	getIcon(): string {
		return this.plugin.settings.ribbonIcon || 'list-checks';
	}

	async onOpen(): Promise<void> {
		await this.render();
	}

	async onClose(): Promise<void> {
		this.disconnectDateObservers();
	}

	private disconnectDateObservers(): void {
		this.dateObservers.forEach((observer) => observer.disconnect());
		this.dateObservers = [];
	}

	/**
	 * Main render method
	 */
	async render(): Promise<void> {
		// Tear down observers from the previous render before rebuilding the view.
		this.disconnectDateObservers();

		const container = this.containerEl.children[1];
		container.empty();
		container.addClass('task-sidebar-container');

		// Get enabled queries
		const enabledQueries = this.plugin.settings.queries.filter(q => q.enabled);

		if (enabledQueries.length === 0) {
			this.renderNoQueries(container);
			return;
		}

		// Check if any plugin is available
		const dataviewApi = this.getDataviewApi();
		const tasksPlugin = this.getTasksPlugin();

		if (!dataviewApi && !tasksPlugin) {
			this.renderNoPluginsAvailable(container);
			return;
		}

		// Render each query
		for (const query of enabledQueries) {
			await this.renderQuery(container, query.name, query.query, dataviewApi);
		}
	}

	/**
	 * Get Dataview API if available
	 */
	private getDataviewApi(): DataviewApi | null {
		const dataviewPlugin = (this.app as any).plugins?.plugins?.dataview;
		return dataviewPlugin?.api || null;
	}

	/**
	 * Get Tasks plugin if available
	 */
	private getTasksPlugin(): any | null {
		const tasksPlugin = (this.app as any).plugins?.plugins?.['obsidian-tasks-plugin'];
		return tasksPlugin || null;
	}

	/**
	 * Render a single query
	 */
	private async renderQuery(
		container: HTMLElement,
		name: string,
		query: string,
		dataviewApi: DataviewApi
	): Promise<void> {
		// Create section for this query
		const section = container.createDiv({ cls: 'task-sidebar-query-section' });

		// Get saved collapse state (default to expanded)
		const collapseState = this.getCollapseState(name);
		const isCollapsed = collapseState === true;

		// Query header with collapse toggle
		const header = section.createEl('h3', { cls: 'task-sidebar-query-header' });

		// Add collapse indicator (chevron)
		const chevron = header.createSpan({ cls: 'task-sidebar-collapse-indicator' });
		chevron.setText(isCollapsed ? '▶' : '▼');

		// Add query name
		header.createSpan({ text: ' ' + name });

		// Make header clickable
		header.style.cursor = 'pointer';
		header.addEventListener('click', () => {
			this.toggleQueryCollapse(section, name, chevron);
		});

		// Query results container
		const resultsContainer = section.createDiv({ cls: 'task-sidebar-query-results' });

		// Apply initial collapsed state
		if (isCollapsed) {
			section.addClass('is-collapsed');
		}

		try {
			// Detect query type and execute accordingly
			const queryType = this.detectQueryType(query);

			// Strip type prefix if present
			let cleanQuery = query.trim();
			if (cleanQuery.toLowerCase().startsWith('tasks:')) {
				cleanQuery = cleanQuery.substring(6).trim();
			} else if (cleanQuery.toLowerCase().startsWith('dataview:')) {
				cleanQuery = cleanQuery.substring(9).trim();
			}

			if (queryType === 'tasks') {
				// Use Tasks plugin
				await this.executeTasksQuery(resultsContainer, cleanQuery);
				// Post-process to add interactive checkboxes for Tasks plugin queries
				this.makeTasksInteractive(resultsContainer);
			} else {
				// Use Dataview — it handles checkbox interactivity natively
				await this.executeDataviewQuery(resultsContainer, cleanQuery, dataviewApi);
				// Dataview prints task dates verbatim from the file (ISO, e.g. 2026-07-14) and
				// populates the results ASYNCHRONOUSLY, after the await above resolves. So we
				// reformat once now (in case it's already there) and again on every mutation via
				// a MutationObserver, which also keeps dates European when Dataview re-renders on
				// file changes. Purely cosmetic — the underlying notes are untouched.
				this.observeAndReformatDates(resultsContainer);
			}
		} catch (error) {
			this.renderError(resultsContainer, error);
		}
	}

	/**
	 * Detect whether this is a Tasks plugin query or Dataview query
	 */
	private detectQueryType(query: string): 'tasks' | 'dataview' {
		const trimmed = query.trim();
		const lowerTrimmed = trimmed.toLowerCase();

		// Check for explicit type specification
		// Users can prefix with "tasks:" or "dataview:" to force a type
		if (lowerTrimmed.startsWith('tasks:')) {
			return 'tasks';
		}
		if (lowerTrimmed.startsWith('dataview:')) {
			return 'dataview';
		}

		// Check first line
		const firstLine = trimmed.split('\n')[0].trim().toLowerCase();

		// Dataview queries start with: TASK, TABLE, LIST, CALENDAR
		if (firstLine.match(/^(task|table|list|calendar)$/)) {
			return 'dataview';
		}

		// Tasks plugin queries - check for common starting keywords
		const tasksStartKeywords = [
			'done', 'not done', 'heading includes', 'heading does not include',
			'description includes', 'priority is', 'recurs', 'is recurring',
			'due', 'scheduled', 'starts', 'happens'
		];

		if (tasksStartKeywords.some(keyword => firstLine.startsWith(keyword))) {
			console.log('Detected Tasks query based on keyword:', firstLine);
			return 'tasks';
		}

		// Check for Tasks-specific syntax in the full query
		if (lowerTrimmed.includes('path includes') ||
			lowerTrimmed.includes('path does not include') ||
			lowerTrimmed.includes('done after') ||
			lowerTrimmed.includes('done before') ||
			lowerTrimmed.includes('priority is')) {
			console.log('Detected Tasks query based on syntax');
			return 'tasks';
		}

		// Default to dataview
		console.log('Defaulting to Dataview query');
		return 'dataview';
	}

	/**
	 * Toggle collapse state of a query section
	 */
	private toggleQueryCollapse(section: HTMLElement, queryName: string, chevron: HTMLElement): void {
		const isCurrentlyCollapsed = section.hasClass('is-collapsed');

		if (isCurrentlyCollapsed) {
			// Expand
			chevron.setText('▼');
			section.removeClass('is-collapsed');
			this.saveCollapseState(queryName, false);
		} else {
			// Collapse
			chevron.setText('▶');
			section.addClass('is-collapsed');
			this.saveCollapseState(queryName, true);
		}
	}

	/**
	 * Get collapse state for a query
	 */
	private getCollapseState(queryName: string): boolean {
		const states = (this.plugin as any).collapseStates || {};
		return states[queryName] || false;
	}

	/**
	 * Save collapse state for a query
	 */
	private saveCollapseState(queryName: string, isCollapsed: boolean): void {
		if (!(this.plugin as any).collapseStates) {
			(this.plugin as any).collapseStates = {};
		}
		(this.plugin as any).collapseStates[queryName] = isCollapsed;
	}

	/**
	 * Execute a Tasks plugin query and render results
	 */
	private async executeTasksQuery(
		container: HTMLElement,
		query: string
	): Promise<void> {
		try {
			// Get the current file path
			const currentFile = this.app.workspace.getActiveFile();
			const filePath = currentFile?.path || '';

			// Create a tasks code block and use Obsidian's markdown renderer
			const markdown = '```tasks\n' + query + '\n```';

			// Use Obsidian's MarkdownRenderer to render the code block
			// This will automatically invoke Tasks plugin's code block processor
			await MarkdownRenderer.renderMarkdown(
				markdown,
				container,
				filePath,
				this
			);
		} catch (error) {
			this.renderError(container, error);
		}
	}

	/**
	 * Execute a Dataview query and render results
	 */
	private async executeDataviewQuery(
		container: HTMLElement,
		query: string,
		dataviewApi: DataviewApi
	): Promise<void> {
		try {
			// Get the current file path (use empty string if not in a file)
			const currentFile = this.app.workspace.getActiveFile();
			const filePath = currentFile?.path || '';

			// Create a markdown code block with the query
			const markdown = '```dataview\n' + query + '\n```';

			// Use Obsidian's MarkdownRenderer to render the code block
			// This will automatically invoke Dataview's code block processor
			await MarkdownRenderer.renderMarkdown(
				markdown,
				container,
				filePath,
				this
			);
		} catch (error) {
			this.renderError(container, error);
		}
	}


	/**
	 * Reformat ISO dates (YYYY-MM-DD) to European format (DD.MM.YYYY) in rendered output.
	 *
	 * Dataview TASK/TABLE queries print the task's literal markdown text, so Tasks-plugin dates
	 * like `➕ 2026-07-14` appear in ISO. This walks the rendered text nodes and rewrites any
	 * ISO date to DD.MM.YYYY. It only changes what is displayed in the sidebar — the notes on
	 * disk (and Dataview's own parsing/sorting) are unaffected.
	 */
	private observeAndReformatDates(container: HTMLElement): void {
		// Reformat whatever is already present.
		this.reformatDatesToEuropean(container);

		// Then watch for Dataview populating / re-rendering the results. We observe childList +
		// subtree; our own edits only change text node values (characterData), which do NOT
		// trigger a childList observer, so there is no feedback loop.
		const observer = new MutationObserver(() => {
			this.reformatDatesToEuropean(container);
		});
		observer.observe(container, { childList: true, subtree: true });
		this.dateObservers.push(observer);
	}

	private reformatDatesToEuropean(container: HTMLElement): void {
		// Matches an ISO date, optionally preceded by a Tasks date signifier so we only touch
		// real task dates and leave unrelated text (branch names, links, etc.) alone.
		const isoDateRegex = /(\d{4})-(\d{2})-(\d{2})/g;

		const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
		const textNodes: Text[] = [];
		let node: Node | null;
		while ((node = walker.nextNode())) {
			textNodes.push(node as Text);
		}

		for (const textNode of textNodes) {
			const text = textNode.nodeValue;
			if (text && isoDateRegex.test(text)) {
				// Reset lastIndex because the regex is global and was advanced by test().
				isoDateRegex.lastIndex = 0;
				textNode.nodeValue = text.replace(isoDateRegex, '$3.$2.$1');
			}
		}
	}

	/**
	 * Make tasks interactive by adding checkboxes
	 */
	private makeTasksInteractive(container: HTMLElement): void {
		// Find all task list items
		const taskItems = container.querySelectorAll('li.task-list-item, li[data-task]');

		console.log('Making tasks interactive, found', taskItems.length, 'tasks');

		taskItems.forEach((item) => {
			const taskItem = item as HTMLElement;
			// Get the task status from data attribute
			const taskData = taskItem.getAttribute('data-task');
			const isCompleted = taskData === 'x' || taskData === 'X';

			// Find the existing checkbox (Dataview already creates them)
			let checkbox = taskItem.querySelector('input[type="checkbox"]') as HTMLInputElement;

			if (!checkbox) {
				// If no checkbox exists, create one (fallback)
				console.log('No checkbox found, creating one');
				checkbox = document.createElement('input');
				checkbox.type = 'checkbox';
				checkbox.className = 'task-list-item-checkbox';
				taskItem.insertBefore(checkbox, taskItem.firstChild);
			} else {
				console.log('Found existing checkbox for task:', taskItem.textContent?.substring(0, 30));
			}

			// Set checkbox state
			checkbox.checked = isCompleted;

			// Remove any existing click handlers to avoid duplicates
			const newCheckbox = checkbox.cloneNode(true) as HTMLInputElement;
			checkbox.replaceWith(newCheckbox);
			checkbox = newCheckbox;

			// Find the link to the source file
			const linkEl = taskItem.querySelector('a.internal-link');
			let filePath = linkEl?.getAttribute('data-href') || linkEl?.getAttribute('href');

			// Clean up the file path if needed
			if (filePath && !filePath.endsWith('.md')) {
				filePath = filePath + '.md';
			}

			// Get task line from data attribute if available
			const taskLine = taskItem.getAttribute('data-line');

			// Get the task text for matching
			const taskText = taskItem.textContent?.trim() || '';

			// Add click handler to toggle task completion
			checkbox.addEventListener('click', async (e) => {
				e.preventDefault();
				e.stopPropagation();
				await this.toggleTaskCompletion(filePath, taskLine, taskText, checkbox.checked);
			});

			// Ensure checkbox is visible and clickable
			checkbox.style.display = 'inline-block';
			checkbox.style.opacity = '1';
			checkbox.style.pointerEvents = 'auto';
		});
	}

	/**
	 * Toggle task completion status in the source file
	 */
	private async toggleTaskCompletion(
		filePath: string | null,
		lineNumber: string | null,
		taskText: string,
		isCompleted: boolean
	): Promise<void> {
		if (!filePath) {
			console.error('No file path provided for task');
			return;
		}

		try {
			// Get the file
			const file = this.app.vault.getAbstractFileByPath(filePath);
			if (!file || !(file instanceof TFile)) {
				console.error('File not found:', filePath);
				return;
			}

			// Read file content
			const content = await this.app.vault.read(file);
			const lines = content.split('\n');

			// Clean task text for comparison (remove dates, links, etc.)
			const cleanTaskText = taskText
				.replace(/➕\s*\d{4}-\d{2}-\d{2}/g, '') // Remove dates
				.replace(/\[\[.*?\]\]/g, '') // Remove wiki links
				.trim();

			// Find and toggle the task
			let modified = false;
			for (let i = 0; i < lines.length; i++) {
				const line = lines[i];
				// Match task lines: - [ ] or - [x] or - [X]
				const taskMatch = line.match(/^(\s*[-*]\s+)\[([ xX])\](.*)$/);

				if (taskMatch) {
					const lineTaskText = taskMatch[3]
						.replace(/➕\s*\d{4}-\d{2}-\d{2}/g, '')
						.replace(/\[\[.*?\]\]/g, '')
						.trim();

					// Match by line number or by text content
					if ((lineNumber && parseInt(lineNumber) === i) ||
						(!lineNumber && lineTaskText.includes(cleanTaskText.substring(0, 30)))) {
						// Toggle this line
						const newStatus = isCompleted ? 'x' : ' ';
						lines[i] = taskMatch[1] + '[' + newStatus + ']' + taskMatch[3];
						modified = true;
						break;
					}
				}
			}

			// Save the modified content
			if (modified) {
				await this.app.vault.modify(file, lines.join('\n'));
				console.log('Task toggled successfully');
				// Refresh the view to show updated status
				setTimeout(() => this.render(), 100);
			} else {
				console.warn('Task not found in file:', cleanTaskText);
			}
		} catch (error) {
			console.error('Failed to toggle task:', error);
		}
	}

	/**
	 * Render error message
	 */
	private renderError(container: HTMLElement, error: any): void {
		const errorEl = container.createDiv({ cls: 'task-sidebar-error' });
		errorEl.createEl('strong', { text: 'Error: ' });
		errorEl.createEl('span', { text: error.message || String(error) });

		// Add full error details for debugging
		if (error.stack) {
			const detailsEl = errorEl.createEl('details', { cls: 'task-sidebar-error-details' });
			detailsEl.createEl('summary', { text: 'Error details' });
			detailsEl.createEl('pre', { text: error.stack });
		}

		// Log to console for debugging
		console.error('Task Sidebar Error:', error);
	}

	/**
	 * Render message when no plugins are available
	 */
	private renderNoPluginsAvailable(container: HTMLElement): void {
		const messageEl = container.createDiv({ cls: 'task-sidebar-message' });
		messageEl.createEl('p', { text: 'Neither Dataview nor Tasks plugin is installed or enabled.' });
		messageEl.createEl('p', { text: 'Please install and enable either:' });
		const list = messageEl.createEl('ul');
		list.createEl('li', { text: 'Dataview plugin (for Dataview queries)' });
		list.createEl('li', { text: 'Tasks plugin (for Tasks queries)' });
	}

	/**
	 * Render message when no queries are configured
	 */
	private renderNoQueries(container: HTMLElement): void {
		const messageEl = container.createDiv({ cls: 'task-sidebar-message' });
		messageEl.createEl('p', { text: 'No queries configured.' });
		messageEl.createEl('p', { text: 'Open settings to add Dataview queries.' });
	}
}
