import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createDateColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";

export type DebugLogRow = {
	id: string;
	size: number;
	lastModified: string;
	formattedSize: string;
};

export const columns: ColumnDef<DebugLogRow>[] = [
	createSelectColumn<DebugLogRow>(),
	createTextColumn<DebugLogRow>("id", "Log ID", { truncate: 25 }),
	createTextColumn<DebugLogRow>("formattedSize", "Size", { enableSorting: false }),
	createDateColumn<DebugLogRow>("lastModified", "Last Modified"),
	createActionsColumn<DebugLogRow>(DataTableRowActions, "log"),
];
