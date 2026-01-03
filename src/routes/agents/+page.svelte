<script lang="ts">
	import Bot from "@lucide/svelte/icons/bot";
	import { ListPage } from "$lib/components/ui/list-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<ListPage
	data={data.agents}
	{columns}
	filterColumn="name"
	filterPlaceholder="Filter agents..."
	emptyIcon={Bot}
	emptyTitle="No agents found"
	emptyDescription="Custom agents will appear here once you create them."
/>
