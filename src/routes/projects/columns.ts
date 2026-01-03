import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createDateColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";

export type ProjectRow = {
	id: string;
	name: string;
	originalPath: string;
	sessionsCount: number;
	lastModified: string;
	totalSize: number;
	formattedSize: string;
};

export const columns: ColumnDef<ProjectRow>[] = [
	createSelectColumn<ProjectRow>(),
	createTextColumn<ProjectRow>("name", "Project"),
	createTextColumn<ProjectRow>("originalPath", "Path"),
	createTextColumn<ProjectRow>("sessionsCount", "Sessions"),
	createTextColumn<ProjectRow>("formattedSize", "Size", { enableSorting: false }),
	createDateColumn<ProjectRow>("lastModified", "Last Modified"),
	createActionsColumn<ProjectRow>(DataTableRowActions, "project"),
];
