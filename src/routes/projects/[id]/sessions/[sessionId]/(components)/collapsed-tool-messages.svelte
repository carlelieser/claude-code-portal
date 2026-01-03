<script lang="ts">
	import ChevronRight from "@lucide/svelte/icons/chevron-right";
	import Bot from "@lucide/svelte/icons/bot";
	import Wrench from "@lucide/svelte/icons/wrench";
	import * as Avatar from "$lib/components/ui/avatar";
	import * as Collapsible from "$lib/components/ui/collapsible";
	import { Badge } from "$lib/components/ui/badge";
	import ToolCallCard from "./tool-call-card.svelte";
	import type { ConversationMessage, ToolUseContent, ToolResultContent } from "$lib/server/types";

	interface Props {
		messages: ConversationMessage[];
		toolResults: Map<string, ToolResultContent>;
	}

	let { messages, toolResults }: Props = $props();
	let isOpen = $state(false);

	// Get all tool calls from all messages (any non-text content is considered a tool call)
	const allToolCalls = $derived(() => {
		const calls: { tool: ToolUseContent; timestamp: string }[] = [];
		for (const msg of messages) {
			if (typeof msg.message.content !== "string") {
				for (const content of msg.message.content) {
					if (content.type === "tool_use") {
						calls.push({ tool: content as ToolUseContent, timestamp: msg.timestamp });
					}
				}
			}
		}
		return calls;
	});

	// Count all non-text content blocks across all messages
	const contentCount = $derived(() => {
		let count = 0;
		for (const msg of messages) {
			if (typeof msg.message.content !== "string") {
				for (const content of msg.message.content) {
					if (content.type !== "text") {
						count++;
					}
				}
			}
		}
		return count;
	});

	const toolCount = $derived(allToolCalls().length);
	const displayCount = $derived(Math.max(toolCount, contentCount()));
	const firstTimestamp = $derived(messages[0]?.timestamp);
	const lastTimestamp = $derived(messages[messages.length - 1]?.timestamp);

	// Get unique content type names for summary
	const contentSummary = $derived(() => {
		const names = new Set<string>();
		for (const msg of messages) {
			if (typeof msg.message.content !== "string") {
				for (const content of msg.message.content) {
					if (content.type === "tool_use") {
						names.add((content as ToolUseContent).name);
					} else if (content.type === "tool_result") {
						names.add("tool_result");
					}
					// Note: 'text' type is intentionally skipped as it's not relevant for collapsed view
				}
			}
		}
		const arr = Array.from(names);
		if (arr.length <= 3) {
			return arr.join(", ");
		}
		return arr.slice(0, 3).join(", ") + ` +${arr.length - 3} more`;
	});
</script>

<div class="group flex gap-4 py-6">
	<!-- Content -->
	<div class="flex min-w-0 flex-col gap-2 items-start w-full">
		<!-- Header -->
		<div class="flex items-center gap-2 text-sm w-full">
			<!-- Avatar -->
			<div class="shrink-0">
				<Avatar.Root class="h-8 w-8 bg-emerald-500/10">
					<Avatar.Fallback class="text-emerald-500">
						<Bot class="h-4 w-4" />
					</Avatar.Fallback>
				</Avatar.Root>
			</div>
			<span class="font-medium text-emerald-500">Claude</span>
				<Badge variant="outline" class="text-xs font-normal">
					<Wrench class="h-3 w-3 mr-1" />
					{displayCount} {displayCount === 1 ? "action" : "actions"}
				</Badge>
				<span class="text-xs text-muted-foreground">
				{new Date(firstTimestamp).toLocaleTimeString()}
					{#if firstTimestamp !== lastTimestamp}
					- {new Date(lastTimestamp).toLocaleTimeString()}
				{/if}
			</span>
		</div>

		<!-- Collapsible Tool Calls -->
		<Collapsible.Root bind:open={isOpen} class="w-full">
			<Collapsible.Trigger
				class="flex w-full items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm transition-colors hover:bg-muted"
			>
				<ChevronRight
					class="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 {isOpen
						? 'rotate-90'
						: ''}"
				/>
				<span class="text-muted-foreground">
					{contentSummary()}
				</span>
				<span class="ml-auto text-xs text-muted-foreground">
					{isOpen ? "Click to collapse" : "Click to expand"}
				</span>
			</Collapsible.Trigger>

			<Collapsible.Content class="mt-2">
				<div class="flex w-full flex-col gap-2">
					{#each allToolCalls() as { tool } (tool.id)}
						<ToolCallCard
							name={tool.name}
							input={tool.input}
							result={toolResults.get(tool.id)?.content}
						/>
					{/each}
				</div>
			</Collapsible.Content>
		</Collapsible.Root>
	</div>
</div>
