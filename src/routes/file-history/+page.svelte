<script lang="ts">
	import FileArchive from "@lucide/svelte/icons/file-archive";
	import { ListPage } from "$lib/components/ui/list-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<ListPage
	data={data.entries}
	{columns}
	filterColumn="sessionId"
	filterPlaceholder="Filter sessions..."
	emptyIcon={FileArchive}
	emptyTitle="No file history found"
	emptyDescription="File snapshots will appear here as Claude Code makes changes to files."
/>
