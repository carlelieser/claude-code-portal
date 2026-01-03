<script lang="ts">
	import ChevronRight from "@lucide/svelte/icons/chevron-right";
	import Wrench from "@lucide/svelte/icons/wrench";
	import FileText from "@lucide/svelte/icons/file-text";
	import Terminal from "@lucide/svelte/icons/terminal";
	import Search from "@lucide/svelte/icons/search";
	import Edit from "@lucide/svelte/icons/edit";
	import FolderOpen from "@lucide/svelte/icons/folder-open";
	import Globe from "@lucide/svelte/icons/globe";
	import * as Collapsible from "$lib/components/ui/collapsible";
	import { Badge } from "$lib/components/ui/badge";
	import type { Component } from "svelte";

	interface Props {
		name: string;
		input?: Record<string, unknown>;
		result?: string | unknown[];
	}

	let { name, input, result }: Props = $props();
	let isOpen = $state(false);

	// Map tool names to icons
	const toolIcons: Record<string, Component> = {
		Read: FileText,
		Write: Edit,
		Edit: Edit,
		Bash: Terminal,
		Grep: Search,
		Glob: FolderOpen,
		WebFetch: Globe,
		WebSearch: Globe,
		Task: Wrench,
		TodoWrite: FileText,
		LSP: Terminal
	};

	const Icon = $derived(toolIcons[name] || Wrench);

	function formatContent(content: string | unknown[] | undefined): string {
		if (!content) return "";
		if (typeof content === "string") {
			// Truncate very long results for display
			if (content.length > 5000) {
				return content.slice(0, 5000) + "\n... (truncated)";
			}
			return content;
		}
		return JSON.stringify(content, null, 2);
	}

	function formatInput(input: Record<string, unknown> | undefined): string {
		if (!input) return "";
		return JSON.stringify(input, null, 2);
	}

	const hasContent = $derived(input || result);
</script>

<Collapsible.Root bind:open={isOpen} class="w-full">
	<Collapsible.Trigger
		class="flex w-full items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm transition-colors hover:bg-muted"
	>
		<ChevronRight
			class="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 {isOpen
				? 'rotate-90'
				: ''}"
		/>
		<Icon class="h-4 w-4 shrink-0 text-muted-foreground" />
		<span class="truncate font-medium">{name}</span>
		{#if result}
			<Badge variant="secondary" class="ml-auto text-xs">completed</Badge>
		{/if}
	</Collapsible.Trigger>

	{#if hasContent}
		<Collapsible.Content
			class="mt-2 wrap-anywhere rounded-2xl border bg-background text-wrap"
		>
			{#if input}
				<div class="border-b px-3 py-2">
					<span class="text-xs font-medium text-muted-foreground">Input</span>
					<pre
						class="mt-1 max-h-48 overflow-x-hidden text-xs text-wrap">{formatInput(input)}</pre>
				</div>
			{/if}
			{#if result}
				<div class="px-3 py-2">
					<span class="text-xs font-medium text-muted-foreground">Output</span>
					<pre
						class="mt-1 overflow-x-hidden max-h-64 text-xs">{formatContent(result)}</pre>
				</div>
			{/if}
		</Collapsible.Content>
	{/if}
</Collapsible.Root>
