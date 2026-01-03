<script lang="ts">
	import History from "@lucide/svelte/icons/history";
	import { ListPage } from "$lib/components/ui/list-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<ListPage
	data={data.entries}
	{columns}
	filterColumn="display"
	filterPlaceholder="Filter history..."
	emptyIcon={History}
	emptyTitle="No history found"
	emptyDescription="Command history will appear here as you use Claude Code."
	query={data.query}
/>
