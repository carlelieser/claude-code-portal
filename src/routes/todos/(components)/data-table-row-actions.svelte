<script lang="ts">
	import FolderOpen from "@lucide/svelte/icons/folder-open";
	import MessageSquare from "@lucide/svelte/icons/message-square";
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import type { TodoListRow } from "../columns";

	type Props = { todoList: TodoListRow };
	let { todoList }: Props = $props();

	function getActions(row: TodoListRow): RowAction<TodoListRow>[] {
		const actions: RowAction<TodoListRow>[] = [
			{ type: "copy", label: "Copy ID", value: row.id },
			{ type: "separator" },
			{ type: "link", label: "View list", href: `/todos/${encodeURIComponent(row.id)}` },
		];

		if (row.sessionInfo) {
			actions.push(
				{ type: "link", label: "View project", href: `/projects/${row.sessionInfo.projectId}`, icon: FolderOpen },
				{ type: "link", label: "View session", href: `/projects/${row.sessionInfo.projectId}/${row.sessionInfo.sessionId}`, icon: MessageSquare }
			);
		}

		return actions;
	}
</script>

<DataTableRowActions row={todoList} actions={getActions} />
