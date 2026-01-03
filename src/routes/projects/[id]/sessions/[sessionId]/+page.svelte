<script lang="ts">
	import { onMount, onDestroy } from "svelte";
	import { createChatSession } from "$lib/stores/chat-session.svelte";
	import SessionHeader from "./(components)/session-header.svelte";
	import ChatMessage from "./(components)/chat-message.svelte";
	import CollapsedToolMessages from "./(components)/collapsed-tool-messages.svelte";
	import StreamingMessage from "./(components)/streaming-message.svelte";
	import ConnectionStatus from "./(components)/connection-status.svelte";
	import { ChatInput } from "$lib/components/ui/chat-input";
	import type { ConversationMessage, ToolResultContent } from "$lib/server/types";

	let { data } = $props();

	// Create WebSocket session
	const session = createChatSession(data.conversation.sessionId, data.project?.id ?? data.conversation.projectId);

	let scrollContainer: HTMLDivElement | null = $state(null);

	// Connect on mount and initialize with server-loaded messages
	onMount(() => {
		session.setInitialMessages(data.messages);
		session.connect();
	});

	onDestroy(() => {
		session.disconnect();
	});

	// Use messages from the WebSocket session (updated in real-time)
	const messages = $derived(session.messages);

	// Build a map of tool_use_id -> tool result for linking tool calls with their results
	const toolResultsMap = $derived(() => {
		const map = new Map<string, ToolResultContent>();
		for (const msg of messages) {
			if (typeof msg.message.content !== "string") {
				for (const content of msg.message.content) {
					if (content.type === "tool_result") {
						map.set(content.tool_use_id, content as ToolResultContent);
					}
				}
			}
		}
		return map;
	});

	// Check if a message has meaningful text content to display
	function hasMeaningfulText(msg: ConversationMessage): boolean {
		const content = msg.message.content;
		if (typeof content === "string") return content.trim().length > 0;

		return content.some((c) => c.type === "text" && (c as { text: string }).text.trim().length > 0);
	}

	// Check if a message should be collapsible (no meaningful text = likely tool-related)
	function isCollapsibleMessage(msg: ConversationMessage): boolean {
		return !hasMeaningfulText(msg);
	}

	// Group consecutive collapsible messages (no meaningful text) together
	type MessageGroup =
		| { type: "single"; message: ConversationMessage }
		| { type: "collapsed"; messages: ConversationMessage[] };

	const groupedMessages = $derived(() => {
		const groups: MessageGroup[] = [];
		let currentCollapsibleGroup: ConversationMessage[] = [];

		for (const msg of messages) {
			if (isCollapsibleMessage(msg)) {
				// Add collapsible message to current group
				currentCollapsibleGroup.push(msg);
			} else {
				// Flush any accumulated collapsible messages
				if (currentCollapsibleGroup.length > 0) {
					if (currentCollapsibleGroup.length === 1) {
						// Single collapsible message - render normally
						groups.push({ type: "single", message: currentCollapsibleGroup[0] });
					} else {
						// Multiple consecutive collapsible messages - collapse them
						groups.push({ type: "collapsed", messages: currentCollapsibleGroup });
					}
					currentCollapsibleGroup = [];
				}
				groups.push({ type: "single", message: msg });
			}
		}

		// Don't forget trailing collapsible messages
		if (currentCollapsibleGroup.length > 0) {
			if (currentCollapsibleGroup.length === 1) {
				groups.push({ type: "single", message: currentCollapsibleGroup[0] });
			} else {
				groups.push({ type: "collapsed", messages: currentCollapsibleGroup });
			}
		}

		return groups;
	});

	function scrollToBottom() {
		if (scrollContainer) {
			scrollContainer.scrollTop = scrollContainer.scrollHeight;
		}
	}

	// Auto-scroll when new content arrives
	$effect(() => {
		if (messages.length > 0 || session.streamingContent) {
			setTimeout(scrollToBottom, 50);
		}
	});

	function handleSendMessage(content: string) {
		session.sendMessage(content);
	}

	// Determine if input should be disabled
	const inputDisabled = $derived(
		session.connectionState !== "connected" || session.isStreaming
	);
</script>

<div class="flex flex-col h-full overflow-y-auto" bind:this={scrollContainer}>
	<!-- Connection status indicator -->
	<ConnectionStatus
		state={session.connectionState}
		error={session.error}
		timeoutWarning={session.timeoutWarning}
	/>

	<!-- Messages area -->
	<div class="flex-1">
		<div class="max-w-screen-md mx-auto">
			<SessionHeader metadata={data.conversation.metadata} />
			{#each groupedMessages() as group, i (group.type === "single" ? group.message.uuid : group.messages[0].uuid)}
				{#if group.type === "single"}
					<ChatMessage message={group.message} toolResults={toolResultsMap()} />
				{:else}
					<CollapsedToolMessages messages={group.messages} toolResults={toolResultsMap()} />
				{/if}
			{/each}

			<!-- Streaming message (in-progress response) -->
			{#if session.isStreaming && session.streamingContent}
				<StreamingMessage content={session.streamingContent} />
			{/if}
		</div>
	</div>

	<!-- Chat Input - sticky at bottom -->
	<div class="sticky bottom-0 z-10 p-0 md:p-6">
		<div class="max-w-screen-md mx-auto border bg-background p-4 rounded-3xl shadow-2xl">
			<ChatInput
				placeholder="Continue the conversation..."
				loading={session.isStreaming}
				disabled={inputDisabled}
				onsubmit={handleSendMessage}
			/>
		</div>
	</div>
</div>
