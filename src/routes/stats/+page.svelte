<script lang="ts">
	import BarChart3 from "@lucide/svelte/icons/bar-chart-3";
	import { ListPage } from "$lib/components/ui/list-page";
	import { DetailPageLayout } from "$lib/components/ui/detail-page";
	import { columns } from "./columns";

	let { data } = $props();

	let dailyActivity = $derived(data.stats?.dailyActivity ?? []);
</script>

{#if dailyActivity.length === 0}
	<ListPage
		data={[]}
		{columns}
		emptyIcon={BarChart3}
		emptyTitle="No activity data found"
		emptyDescription="Activity statistics will appear here as you use Claude Code."
	/>
{:else if data.summary}
	<DetailPageLayout
		stats={[
			{ label: "Total Messages", value: data.summary.totalMessages },
			{ label: "Total Sessions", value: data.summary.totalSessions },
			{ label: "Total Tool Calls", value: data.summary.totalToolCalls },
		]}
		listData={dailyActivity}
		listColumns={columns}
		listFilterColumn="date"
		listFilterPlaceholder="Filter by date..."
	/>
{/if}
