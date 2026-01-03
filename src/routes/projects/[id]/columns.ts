import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createDateColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";

export type SessionRow = {
	id: string;
	filename: string;
	size: number;
	lastModified: string;
	isAgent: boolean;
	formattedSize: string;
};

export const columns: ColumnDef<SessionRow>[] = [
	createSelectColumn<SessionRow>(),
	createTextColumn<SessionRow>("id", "Session ID", { truncate: 20 }),
	createTextColumn<SessionRow>("isAgent", "Type", {
		cell: (value) => (value ? "Agent" : "Session"),
	}),
	createTextColumn<SessionRow>("formattedSize", "Size", { enableSorting: false }),
	createDateColumn<SessionRow>("lastModified", "Last Modified"),
	createActionsColumn<SessionRow>(DataTableRowActions, "session"),
];
