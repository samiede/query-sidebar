import { Component } from 'obsidian';

/**
 * Dataview query configuration
 */
export interface DataviewQuery {
	name: string;
	query: string;
	enabled: boolean;
}

/**
 * Plugin settings interface
 */
export interface TaskSidebarSettings {
	queries: DataviewQuery[];
	ribbonIcon: string;
}

/**
 * Default settings factory
 */
export const DEFAULT_SETTINGS: TaskSidebarSettings = {
	queries: [
		{
			name: "Example Tasks",
			query: "TASK\nWHERE !completed\nGROUP BY file.link",
			enabled: true
		}
	],
	ribbonIcon: 'list-checks'
};

/**
 * Dataview API interface (simplified)
 */
export interface DataviewApi {
	pages(source?: string): any;
	page(path: string): any;
	table(headers: string[], elements: any[], settings?: any): void;
	list(elements: any[], settings?: any): void;
	taskList(tasks: any[], groupByFile?: boolean, settings?: any): void;
	executeJs(code: string, container: HTMLElement, component: Component, filePath: string): Promise<void>;
	tryQuery(
		source: string,
		originFile?: string,
		settings?: any
	): any;
	tryQueryMarkdown(
		source: string,
		originFile: string,
		settings?: any
	): Promise<string>;
}

/**
 * Extended App interface with plugins property
 */
declare module 'obsidian' {
	interface App {
		plugins: {
			plugins: {
				dataview?: {
					api?: DataviewApi;
				};
				'obsidian-tasks-plugin'?: object;
			};
		};
	}
}
