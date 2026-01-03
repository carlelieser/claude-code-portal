<script lang="ts">
	import FileText from "@lucide/svelte/icons/file-text";
	import { ListPage } from "$lib/components/ui/list-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<ListPage
	data={data.plans}
	{columns}
	filterColumn="title"
	filterPlaceholder="Filter plans..."
	emptyIcon={FileText}
	emptyTitle="No plans found"
	emptyDescription="STARK plans will appear here once created."
	query={data.query}
/>
