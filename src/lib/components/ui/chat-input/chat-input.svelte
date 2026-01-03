<script lang="ts">
	import { Textarea } from "$lib/components/ui/textarea";
	import { Button } from "$lib/components/ui/button";
	import SendHorizontal from "@lucide/svelte/icons/send-horizontal";
	import LoaderCircle from "@lucide/svelte/icons/loader-circle";
	import { cn } from "$lib/utils";

	interface Props {
		value?: string;
		placeholder?: string;
		disabled?: boolean;
		loading?: boolean;
		onsubmit?: (message: string) => void;
		class?: string;
	}

	let {
		value = $bindable(""),
		placeholder = "Type a message...",
		disabled = false,
		loading = false,
		onsubmit,
		class: className
	}: Props = $props();

	let textareaRef: HTMLTextAreaElement | null = $state(null);

	const isDisabled = $derived(disabled || loading);
	const canSubmit = $derived(value.trim().length > 0 && !isDisabled);

	function handleSubmit() {
		if (!canSubmit) return;
		onsubmit?.(value.trim());
		value = "";
		// Reset textarea height after clearing
		if (textareaRef) {
			textareaRef.style.height = "auto";
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		// Submit on Enter (without Shift)
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSubmit();
		}
	}

	// Auto-resize textarea
	function handleInput() {
		if (textareaRef) {
			textareaRef.style.height = "auto";
			textareaRef.style.height = `${Math.min(textareaRef.scrollHeight, 200)}px`;
		}
	}
</script>

<div
	class={cn(
		"relative flex flex-col gap-4",
		isDisabled && "opacity-60",
		className
	)}
>
	<Textarea
		bind:ref={textareaRef}
		bind:value
		{placeholder}
		disabled={isDisabled}
		onkeydown={handleKeydown}
		oninput={handleInput}
		rows={1}
		class="!bg-transparent dark:!bg-transparent border-none resize-none p-0 !ring-0 !shadow-none"
	/>

	<div class="flex justify-between shrink-0 items-center">
		<span class="hidden text-xs text-muted-foreground sm:inline">
			{#if canSubmit}
				Press Enter to send
			{:else}
				Shift+Enter for new line
			{/if}
		</span>
		<Button
			size="icon"
			disabled={!canSubmit}
			onclick={handleSubmit}
		>
			{#if loading}
				<LoaderCircle class="animate-spin" />
			{:else}
				<SendHorizontal />
			{/if}
			<span class="sr-only">Send message</span>
		</Button>
	</div>
</div>
