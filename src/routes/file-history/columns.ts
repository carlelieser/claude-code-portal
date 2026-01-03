import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createDateColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";
import type { FileSnapshot } from "$lib/server/types";

export type FileHistoryRow = {
	sessionId: string;
	snapshots: FileSnapshot[];
	lastModified: string;
	snapshotCount: number;
};

export const columns: ColumnDef<FileHistoryRow>[] = [
	createSelectColumn<FileHistoryRow>(),
	createTextColumn<FileHistoryRow>("sessionId", "Session ID", { truncate: 20 }),
	createTextColumn<FileHistoryRow>("snapshotCount", "Snapshots"),
	createDateColumn<FileHistoryRow>("lastModified", "Last Modified"),
	createActionsColumn<FileHistoryRow>(DataTableRowActions, "entry"),
];
