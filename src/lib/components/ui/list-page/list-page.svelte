<script lang="ts" generics="T">
	import * as Empty from "$lib/components/ui/empty";
	import { DataTable } from "$lib/components/ui/data-table";
	import type { ColumnDef } from "@tanstack/table-core";
	import type { Component } from "svelte";

	type Props = {
		data: T[];
		columns: ColumnDef<T>[];
		filterColumn?: string;
		filterPlaceholder?: string;
		emptyIcon: Component;
		emptyTitle: string;
		emptyDescription: string;
		/** Optional search query - shows "No results for X" when set and data is empty */
		query?: string;
	};

	let {
		data,
		columns,
		filterColumn,
		filterPlaceholder = "Filter...",
		emptyIcon: EmptyIcon,
		emptyTitle,
		emptyDescription,
		query,
	}: Props = $props();
</script>

{#if data.length === 0}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<EmptyIcon />
			</Empty.Media>
			<Empty.Title>{emptyTitle}</Empty.Title>
			<Empty.Description>
				{#if query}
					No results found for "{query}".
				{:else}
					{emptyDescription}
				{/if}
			</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	<DataTable {columns} {data} {filterColumn} {filterPlaceholder} />
{/if}
