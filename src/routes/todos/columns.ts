import type { ColumnDef } from "@tanstack/table-core";
import {
	createSelectColumn,
	createTextColumn,
	createDateColumn,
	createComputedColumn,
	createActionsColumn,
} from "$lib/components/ui/data-table";
import DataTableRowActions from "./(components)/data-table-row-actions.svelte";
import type { TodoItem } from "$lib/server/types";

export type TodoListRow = {
	id: string;
	items: TodoItem[];
	lastModified: string;
	sessionInfo: {
		projectId: string;
		projectName: string;
		sessionId: string;
	} | null;
};

export const columns: ColumnDef<TodoListRow>[] = [
	createSelectColumn<TodoListRow>(),
	createTextColumn<TodoListRow>("id", "List ID", { truncate: 20 }),
	createComputedColumn<TodoListRow>("itemCount", "Items", (row) => row.items.length),
	createComputedColumn<TodoListRow>("status", "Status", (row) => {
		const items = row.items;
		const completed = items.filter((i) => i.status === "completed").length;
		const inProgress = items.filter((i) => i.status === "in_progress").length;
		return `${completed}/${items.length} done${inProgress > 0 ? `, ${inProgress} in progress` : ""}`;
	}),
	createDateColumn<TodoListRow>("lastModified", "Last Modified"),
	createActionsColumn<TodoListRow>(DataTableRowActions, "todoList"),
];
