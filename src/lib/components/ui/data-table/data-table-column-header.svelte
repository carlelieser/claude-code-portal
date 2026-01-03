<script lang="ts" generics="TData, TValue">
	import ArrowDown from "@lucide/svelte/icons/arrow-down";
	import ArrowUp from "@lucide/svelte/icons/arrow-up";
	import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
	import type { Column } from "@tanstack/table-core";
	import { Button } from "$lib/components/ui/button";
	import { cn } from "$lib/utils";

	type Props = {
		column: Column<TData, TValue>;
		title: string;
		class?: string;
	};

	let { column, title, class: className }: Props = $props();
</script>

{#if !column.getCanSort()}
	<div class={cn(className)}>{title}</div>
{:else}
	<Button
		variant="ghost"
		size="sm"
		class="-ml-3 h-8 data-[state=open]:bg-accent"
		onclick={column.getToggleSortingHandler()}
	>
		<span>{title}</span>
		{#if column.getIsSorted() === "desc"}
			<ArrowDown class="ml-2 h-4 w-4" />
		{:else if column.getIsSorted() === "asc"}
			<ArrowUp class="ml-2 h-4 w-4" />
		{:else}
			<ChevronsUpDown class="ml-2 h-4 w-4" />
		{/if}
	</Button>
{/if}
