import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createDateColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";
import { formatBytes } from "$lib/utils";

export type PlanRow = {
	id: string;
	filename: string;
	title: string;
	lastModified: string;
	size: number;
	preview: string;
};

export const columns: ColumnDef<PlanRow>[] = [
	createSelectColumn<PlanRow>(),
	createTextColumn<PlanRow>("title", "Title"),
	createTextColumn<PlanRow>("preview", "Preview", { truncate: 60, enableSorting: false }),
	createTextColumn<PlanRow>("size", "Size", {
		cell: (value) => formatBytes(value as number),
	}),
	createDateColumn<PlanRow>("lastModified", "Last Modified"),
	createActionsColumn<PlanRow>(DataTableRowActions, "plan"),
];
