<script lang="ts" generics="T">
	import * as Card from "$lib/components/ui/card";
	import * as Empty from "$lib/components/ui/empty";
	import {DataTable} from "$lib/components/ui/data-table";
	import type {ColumnDef} from "@tanstack/table-core";
	import type {Component} from "svelte";

	type StatCard = {
		label: string;
		value: string | number;
		/** Use "text" for truncated text values, "number" for large formatted numbers */
		format?: "text" | "number";
		/** Tooltip for truncated values */
		title?: string;
	};

	type Props = {
		stats: StatCard[];
		/** Number of columns in stats grid (default: 3) */
		statColumns?: number;
		/** Optional list data below stats */
		listData?: T[];
		listColumns?: ColumnDef<T>[];
		listFilterColumn?: string;
		listFilterPlaceholder?: string;
		listEmptyIcon?: Component;
		listEmptyTitle?: string;
		listEmptyDescription?: string;
	};

	let {
		stats,
		statColumns = 3,
		listData,
		listColumns,
		listFilterColumn,
		listFilterPlaceholder = "Filter...",
		listEmptyIcon: ListEmptyIcon,
		listEmptyTitle,
		listEmptyDescription,
	}: Props = $props();

	const gridClass = $derived(
			statColumns === 2 ? "grid-cols-2" :
					statColumns === 4 ? "grid-cols-4" :
							"grid-cols-3"
	);
</script>

<div class="space-y-2 divide-y">
	<div class="grid {gridClass} gap-4 p-4">
		{#each stats as stat}
			<Card.Root>
				<Card.Header>
					<Card.Title>{stat.label}</Card.Title>
					<Card.Description class="truncate" title={stat.title ?? String(stat.value)}>
						{stat.value}
					</Card.Description>
				</Card.Header>
			</Card.Root>
		{/each}
	</div>

	{#if listData && listColumns}
		{#if listData.length === 0 && ListEmptyIcon}
			<Empty.Root>
				<Empty.Header>
					<Empty.Media variant="icon">
						<ListEmptyIcon/>
					</Empty.Media>
					<Empty.Title>{listEmptyTitle}</Empty.Title>
					<Empty.Description>{listEmptyDescription}</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<DataTable columns={listColumns} data={listData} filterColumn={listFilterColumn}
			           filterPlaceholder={listFilterPlaceholder}/>
		{/if}
	{/if}
</div>
