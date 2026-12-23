import { Plugin, WorkspaceLeaf } from 'obsidian';
import { TaskSidebarView, VIEW_TYPE_TASK_SIDEBAR } from './src/TaskSidebarView';
import { TaskSidebarSettingTab } from './src/settings';
import { TaskSidebarSettings, DEFAULT_SETTINGS } from './src/types';

export default class TaskSidebarPlugin extends Plugin {
	settings: TaskSidebarSettings;
	collapseStates: Record<string, boolean> = {};

	async onload() {
		// Load settings
		await this.loadSettings();

		// Register the custom view
		this.registerView(
			VIEW_TYPE_TASK_SIDEBAR,
			(leaf) => new TaskSidebarView(leaf, this)
		);

		// Add ribbon icon
		this.addRibbonIcon(
			this.settings.ribbonIcon || 'list-checks',
			'Query Sidebar',
			async () => {
				await this.activateView();
			}
		);

		// Add command to toggle view
		this.addCommand({
			id: 'open-task-sidebar',
			name: 'Open sidebar',
			callback: async () => {
				await this.activateView();
			}
		});

		// Add command to refresh view
		this.addCommand({
			id: 'refresh-task-sidebar',
			name: 'Refresh sidebar',
			callback: () => {
				this.refreshView();
			}
		});

		// Add settings tab
		this.addSettingTab(new TaskSidebarSettingTab(this.app, this));

		// Activate view when layout is ready
		this.app.workspace.onLayoutReady(() => {
			void this.activateView();
		});
	}

	/**
	 * Activate the Task Sidebar view
	 */
	async activateView() {
		const { workspace } = this.app;

		// Check if view is already open
		let leaf: WorkspaceLeaf | null = null;
		const leaves = workspace.getLeavesOfType(VIEW_TYPE_TASK_SIDEBAR);

		if (leaves.length > 0) {
			// View already exists, just reveal it
			leaf = leaves[0];
		} else {
			// Create new leaf in right sidebar
			const rightLeaf = workspace.getRightLeaf(false);
			if (rightLeaf) {
				leaf = rightLeaf;
				await leaf.setViewState({
					type: VIEW_TYPE_TASK_SIDEBAR,
					active: true,
				});
			}
		}

		// Reveal the leaf
		if (leaf) {
			await workspace.revealLeaf(leaf);
		}
	}

	/**
	 * Refresh the view (call after settings change)
	 */
	refreshView() {
		const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_TASK_SIDEBAR);
		leaves.forEach(leaf => {
			if (leaf.view instanceof TaskSidebarView) {
				leaf.view.render();
			}
		});
	}

	/**
	 * Recreate the view (needed when icon changes)
	 */
	async recreateView() {
		const { workspace } = this.app;
		const leaves = workspace.getLeavesOfType(VIEW_TYPE_TASK_SIDEBAR);

		if (leaves.length > 0) {
			// Detach existing view
			workspace.detachLeavesOfType(VIEW_TYPE_TASK_SIDEBAR);

			// Wait a bit for cleanup
			await new Promise(resolve => setTimeout(resolve, 100));

			// Recreate the view
			await this.activateView();
		}
	}

	/**
	 * Load settings from data.json
	 */
	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<TaskSidebarSettings>);
	}

	/**
	 * Save settings to data.json
	 */
	async saveSettings() {
		await this.saveData(this.settings);
	}
}
