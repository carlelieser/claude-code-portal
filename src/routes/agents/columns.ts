import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createDateColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";

export type AgentRow = {
	id: string;
	filename: string;
	name: string;
	description: string;
	model?: string;
	color?: string;
	allowedTools?: string[];
	lastModified: string;
	promptPreview: string;
};

export const columns: ColumnDef<AgentRow>[] = [
	createSelectColumn<AgentRow>(),
	createTextColumn<AgentRow>("name", "Name"),
	createTextColumn<AgentRow>("description", "Description", { truncate: 50 }),
	createTextColumn<AgentRow>("model", "Model", { fallback: "default" }),
	createDateColumn<AgentRow>("lastModified", "Last Modified"),
	createActionsColumn<AgentRow>(DataTableRowActions, "agent"),
];
