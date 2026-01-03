<script lang="ts">
	import MessageSquare from "@lucide/svelte/icons/message-square";
	import { DetailPageLayout } from "$lib/components/ui/detail-page";
	import { columns } from "./columns";

	let { data } = $props();
</script>

<DetailPageLayout
	stats={[
		{ label: "Path", value: data.project.originalPath, format: "text", title: data.project.originalPath },
		{ label: "Total Size", value: data.project.formattedSize },
		{ label: "Sessions", value: data.sessions.length },
	]}
	listData={data.sessions}
	listColumns={columns}
	listFilterColumn="id"
	listFilterPlaceholder="Filter sessions..."
	listEmptyIcon={MessageSquare}
	listEmptyTitle="No sessions found"
	listEmptyDescription="Sessions will appear here as you use Claude Code in this project."
/>
