import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";

export type HistoryRow = {
	display: string;
	pastedContents?: Record<string, unknown>;
	timestamp: number;
	project?: string;
	projectSlug?: string;
	formattedDate: string;
};

export const columns: ColumnDef<HistoryRow>[] = [
	createSelectColumn<HistoryRow>(),
	createTextColumn<HistoryRow>("display", "Command", { truncate: 80 }),
	createTextColumn<HistoryRow>("project", "Project", { fallback: "-" }),
	createTextColumn<HistoryRow>("formattedDate", "Date", { enableSorting: false }),
	createActionsColumn<HistoryRow>(DataTableRowActions, "entry"),
];
