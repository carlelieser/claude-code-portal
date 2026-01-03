<script lang="ts">
	import ListTodo from "@lucide/svelte/icons/list-todo";
	import { ListPage } from "$lib/components/ui/list-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<ListPage
	data={data.todoLists}
	{columns}
	filterColumn="id"
	filterPlaceholder="Filter lists..."
	emptyIcon={ListTodo}
	emptyTitle="No todo lists found"
	emptyDescription="Todo lists will appear here as Claude Code creates them during sessions."
/>
