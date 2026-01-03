<script lang="ts">
	import FolderOpen from "@lucide/svelte/icons/folder-open";
	import { ListPage } from "$lib/components/ui/list-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<ListPage
	data={data.projects}
	{columns}
	filterColumn="name"
	filterPlaceholder="Filter projects..."
	emptyIcon={FolderOpen}
	emptyTitle="No projects found"
	emptyDescription="Projects will appear here once you use Claude Code in a directory."
/>
