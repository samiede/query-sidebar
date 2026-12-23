import { App, PluginSettingTab, Setting } from 'obsidian';
import type TaskSidebarPlugin from '../main';
import { DataviewQuery } from './types';

export class TaskSidebarSettingTab extends PluginSettingTab {
	plugin: TaskSidebarPlugin;

	constructor(app: App, plugin: TaskSidebarPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		containerEl.createEl('h2', { text: 'Query Sidebar Settings' });

		containerEl.createEl('p', {
			text: 'Configure Dataview and Tasks plugin queries to display in the Query Sidebar.',
			cls: 'setting-item-description'
		});

		// Icon selection
		const iconSetting = new Setting(containerEl)
			.setName('Ribbon icon')
			.setDesc('Choose the icon displayed in the ribbon and sidebar tab')
			.addDropdown(dropdown => dropdown
				.addOption('list-checks', '✓ List Checks')
				.addOption('check-square', '☑ Check Square')
				.addOption('square-check', '☑ Square Check')
				.addOption('check-circle', '⊙ Check Circle')
				.addOption('list', '≡ List')
				.addOption('layout-list', '▤ Layout List')
				.addOption('file-text', '📄 File Text')
				.addOption('search', '🔍 Search')
				.addOption('filter', '⊲ Filter')
				.addOption('target', '◎ Target')
				.addOption('zap', '⚡ Zap')
				.addOption('star', '★ Star')
				.addOption('sparkles', '✨ Sparkles')
				.setValue(this.plugin.settings.ribbonIcon || 'list-checks')
				.onChange(async (value) => {
					this.plugin.settings.ribbonIcon = value;
					await this.plugin.saveSettings();
				}));

		// Add button to apply icon change immediately
		iconSetting.addButton(button => button
			.setButtonText('Apply Now')
			.setTooltip('Close and reopen the view to apply icon change')
			.onClick(async () => {
				await this.plugin.recreateView();
			}));

		// Display existing queries
		this.plugin.settings.queries.forEach((query, index) => {
			const settingItem = new Setting(containerEl)
				.setClass('task-sidebar-query-setting');

			// Query name input
			settingItem.addText(text => text
				.setPlaceholder('Query name')
				.setValue(query.name)
				.onChange(async (value) => {
					this.plugin.settings.queries[index].name = value;
					await this.plugin.saveSettings();
					this.plugin.refreshView();
				}));

			// Enable toggle
			settingItem.addToggle(toggle => toggle
				.setValue(query.enabled)
				.setTooltip('Enable/disable this query')
				.onChange(async (value) => {
					this.plugin.settings.queries[index].enabled = value;
					await this.plugin.saveSettings();
					this.plugin.refreshView();
				}));

			// Delete button
			settingItem.addButton(button => button
				.setButtonText('Delete')
				.setWarning()
				.onClick(async () => {
					this.plugin.settings.queries.splice(index, 1);
					await this.plugin.saveSettings();
					this.plugin.refreshView();
					this.display();
				}));

			// Query text area (full width, below the main setting)
			const queryTextSetting = new Setting(containerEl)
				.setClass('task-sidebar-query-text');

			queryTextSetting.addTextArea(text => {
				text
					.setPlaceholder('Enter Dataview query (e.g., TASK WHERE !completed)')
					.setValue(query.query)
					.onChange(async (value) => {
						this.plugin.settings.queries[index].query = value;
						await this.plugin.saveSettings();
						this.plugin.refreshView();
					});

				text.inputEl.rows = 4;
				text.inputEl.cols = 50;
				text.inputEl.style.width = '100%';
				text.inputEl.style.fontFamily = 'monospace';
				text.inputEl.style.fontSize = '0.9em';
			});

			// Add a divider
			containerEl.createEl('hr', { cls: 'task-sidebar-divider' });
		});

		// Add new query button
		new Setting(containerEl)
			.addButton(button => button
				.setButtonText('Add New Query')
				.setCta()
				.onClick(async () => {
					const newQuery: DataviewQuery = {
						name: 'New Query',
						query: 'TASK\nWHERE !completed',
						enabled: true
					};
					this.plugin.settings.queries.push(newQuery);
					await this.plugin.saveSettings();
					this.plugin.refreshView();
					this.display();
				}));

		// Help section
		containerEl.createEl('h3', { text: 'Query Examples' });

		const helpText = containerEl.createDiv({ cls: 'setting-item-description' });
		helpText.style.marginBottom = '15px';
		helpText.innerHTML = 'The plugin auto-detects query type. To force a specific type, prefix with <code>tasks:</code> or <code>dataview:</code>';


		// Dataview examples
		containerEl.createEl('h4', { text: 'Dataview Queries', cls: 'setting-item-heading' });
		const dataviewExamples = containerEl.createDiv({ cls: 'task-sidebar-examples' });
		dataviewExamples.createEl('p', { text: 'Incomplete tasks:' });
		dataviewExamples.createEl('pre', { text: 'TASK\nWHERE !completed' });

		dataviewExamples.createEl('p', { text: 'Tasks from last month:' });
		dataviewExamples.createEl('pre', { text: 'TASK\nWHERE !completed AND file.ctime >= date(today) - dur(1 month)' });

		dataviewExamples.createEl('p', { text: 'Files list:' });
		dataviewExamples.createEl('pre', { text: 'LIST\nFROM "folder"' });

		// Tasks plugin examples
		containerEl.createEl('h4', { text: 'Tasks Plugin Queries', cls: 'setting-item-heading' });
		const tasksExamples = containerEl.createDiv({ cls: 'task-sidebar-examples' });
		tasksExamples.createEl('p', { text: 'Incomplete tasks (with explicit prefix):' });
		tasksExamples.createEl('pre', { text: 'tasks:\nnot done\npath includes Daily Notes' });

		tasksExamples.createEl('p', { text: 'Completed in last month:' });
		tasksExamples.createEl('pre', { text: 'tasks:\ndone\ndone after 1 month ago\npath includes Daily Notes' });

		tasksExamples.createEl('p', { text: 'Due soon:' });
		tasksExamples.createEl('pre', { text: 'tasks:\nnot done\ndue before 7 days' });

		containerEl.createEl('p', {
			text: 'Note: Either Dataview or Tasks plugin must be installed and enabled.',
			cls: 'mod-warning'
		});
	}
}
