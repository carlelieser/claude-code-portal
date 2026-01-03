<script lang="ts" generics="T">
	import Ellipsis from "@lucide/svelte/icons/ellipsis";
	import Copy from "@lucide/svelte/icons/copy";
	import ExternalLink from "@lucide/svelte/icons/external-link";
	import { Button } from "$lib/components/ui/button";
	import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
	import type { Component } from "svelte";

	export type RowAction<R> =
		| { type: "copy"; label: string; value: string }
		| { type: "link"; label: string; href: string; icon?: Component; disabled?: boolean }
		| { type: "separator" };

	type Props = {
		row: T;
		actions: RowAction<T>[] | ((row: T) => RowAction<T>[]);
	};

	let { row, actions }: Props = $props();

	const resolvedActions = $derived(
		typeof actions === "function" ? actions(row) : actions
	);

	function handleCopy(value: string) {
		navigator.clipboard.writeText(value);
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="icon" class="h-8 w-8">
				<span class="sr-only">Open menu</span>
				<Ellipsis class="h-4 w-4" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		<DropdownMenu.Label>Actions</DropdownMenu.Label>
		{#each resolvedActions as action}
			{#if action.type === "copy"}
				<DropdownMenu.Item onclick={() => handleCopy(action.value)}>
					<Copy />
					{action.label}
				</DropdownMenu.Item>
			{:else if action.type === "link"}
				<DropdownMenu.Item
					onSelect={() => (window.location.href = action.href)}
					disabled={action.disabled}
				>
					{#if action.icon}
						<action.icon />
					{:else}
						<ExternalLink />
					{/if}
					{action.label}
				</DropdownMenu.Item>
			{:else if action.type === "separator"}
				<DropdownMenu.Separator />
			{/if}
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
