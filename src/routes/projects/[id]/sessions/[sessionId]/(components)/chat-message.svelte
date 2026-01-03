<script lang="ts">
	import { marked } from "marked";
	import User from "@lucide/svelte/icons/user";
	import Bot from "@lucide/svelte/icons/bot";
	import Copy from "@lucide/svelte/icons/copy";
	import Check from "@lucide/svelte/icons/check";
	import * as Avatar from "$lib/components/ui/avatar";
	import { Badge } from "$lib/components/ui/badge";
	import { Button } from "$lib/components/ui/button";
	import ToolCallCard from "./tool-call-card.svelte";
	import type { ConversationMessage, ToolUseContent, ToolResultContent } from "$lib/server/types";

	interface Props {
		message: ConversationMessage;
		toolResults?: Map<string, ToolResultContent>;
	}

	let { message, toolResults = new Map() }: Props = $props();
	let copied = $state(false);

	// Configure marked
	marked.setOptions({
		breaks: true,
		gfm: true
	});

	function getTextContent(): string {
		const payload = message.message;
		if (typeof payload.content === "string") {
			return payload.content;
		}
		return payload.content
			.filter((c): c is { type: "text"; text: string } => c.type === "text")
			.map((c) => c.text)
			.join("\n\n");
	}

	function getToolCalls(): ToolUseContent[] {
		const payload = message.message;
		if (typeof payload.content === "string") return [];
		return payload.content.filter((c): c is ToolUseContent => c.type === "tool_use");
	}

	function getToolResultsFromMessage(): ToolResultContent[] {
		const payload = message.message;
		if (typeof payload.content === "string") return [];
		return payload.content.filter((c): c is ToolResultContent => c.type === "tool_result");
	}

	const textContent = $derived(getTextContent());
	const toolCalls = $derived(getToolCalls());
	const messageToolResults = $derived(getToolResultsFromMessage());
	const isUser = $derived(message.type === "user");
	const model = $derived(
		message.message.role === "assistant" ? (message.message as { model?: string }).model : null
	);
	const renderedMarkdown = $derived(textContent ? marked.parse(textContent) : "");

	// Skip rendering messages that have no meaningful content to display
	// - User messages that only contain tool results (shown inline with tool calls)
	// - Any message with no text and no tool calls
	const isToolResultOnly = $derived(
		isUser && !textContent && messageToolResults.length > 0
	);
	const hasNoContent = $derived(!textContent && toolCalls.length === 0);

	async function copyToClipboard() {
		await navigator.clipboard.writeText(textContent);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

{#if isToolResultOnly || hasNoContent}
	<!-- Skip rendering - tool results are shown inline with tool calls, or no content to display -->
{:else}
<div class="group flex gap-4 py-6 {isUser ? 'flex-row-reverse' : ''}">
	<!-- Message Content -->
	<div class="flex min-w-0 flex-col gap-2 {isUser ? 'items-end' : 'items-start'}">
		<!-- Header -->
		<div class="flex items-center n gap-2 text-sm w-full">
			<!-- Avatar -->
			<div class="flex-shrink-0">
				<Avatar.Root class="h-8 w-8 {isUser ? 'bg-blue-500/10' : 'bg-emerald-500/10'}">
					<Avatar.Fallback class={isUser ? "text-blue-500" : "text-emerald-500"}>
						{#if isUser}
							<User class="h-4 w-4" />
						{:else}
							<Bot class="h-4 w-4" />
						{/if}
					</Avatar.Fallback>
				</Avatar.Root>
			</div>
			<span class="font-medium {isUser ? 'text-blue-500' : 'text-emerald-500'}">
				{isUser ? "You" : "Claude"}
			</span>
				{#if model}
					<Badge variant="outline" class="text-xs font-normal">{model}</Badge>
				{/if}
				<span class="text-xs text-muted-foreground">
				{new Date(message.timestamp).toLocaleTimeString()}
			</span>
		</div>

		<!-- Text Content -->
		{#if textContent}
			<div
				class="relative size-full overflow-auto rounded-2xl px-4 py-3 {isUser
					? 'bg-primary text-primary-foreground'
					: 'bg-muted'}"
			>
				<!-- Copy button -->
				<div class="sticky top-0 left-0 h-0 z-10">
					<Button
							size="icon"
							class="opacity-0 transition-opacity group-hover:opacity-100"
							onclick={copyToClipboard}
					>
						{#if copied}
							<Check class="h-4 w-4 text-green-500" />
						{:else}
							<Copy class="h-4 w-4" />
						{/if}
					</Button>
				</div>

				<div
					class="prose prose-sm text-wrap dark:prose-invert {isUser
						? 'prose-invert'
						: ''} prose-pre:bg-background prose-pre:border"
				>
					{@html renderedMarkdown}
				</div>

			</div>
		{/if}

		<!-- Tool Calls (for assistant messages) -->
		{#if toolCalls.length > 0}
			<div class="flex w-full flex-col gap-2">
				{#each toolCalls as tool (tool.id)}
					<ToolCallCard
						name={tool.name}
						input={tool.input}
						result={toolResults.get(tool.id)?.content}
					/>
				{/each}
			</div>
		{/if}

	</div>
</div>
{/if}
