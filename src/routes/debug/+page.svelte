<script lang="ts">
	import Bug from "@lucide/svelte/icons/bug";
	import { ListPage } from "$lib/components/ui/list-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<ListPage
	data={data.logs}
	{columns}
	filterColumn="id"
	filterPlaceholder="Filter logs..."
	emptyIcon={Bug}
	emptyTitle="No debug logs found"
	emptyDescription="Debug logs will appear here when available."
	query={data.query}
/>
