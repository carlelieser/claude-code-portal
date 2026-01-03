<script lang="ts">
	import { marked } from "marked";
	import Bot from "@lucide/svelte/icons/bot";
	import * as Avatar from "$lib/components/ui/avatar";

	interface Props {
		content: string;
	}

	let { content }: Props = $props();

	// Configure marked
	marked.setOptions({
		breaks: true,
		gfm: true
	});

	const renderedMarkdown = $derived(content ? marked.parse(content) : "");
</script>

<div class="group flex gap-4 py-6">
	<div class="flex min-w-0 flex-col gap-2 items-start">
		<!-- Header -->
		<div class="flex items-center gap-2 text-sm w-full">
			<div class="flex-shrink-0">
				<Avatar.Root class="h-8 w-8 bg-emerald-500/10">
					<Avatar.Fallback class="text-emerald-500">
						<Bot class="h-4 w-4" />
					</Avatar.Fallback>
				</Avatar.Root>
			</div>
			<span class="font-medium text-emerald-500">Claude</span>
			<span class="flex items-center gap-1 text-xs text-muted-foreground">
				<span class="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
				typing...
			</span>
		</div>

		<!-- Streaming Content -->
		<div class="relative size-full overflow-auto rounded-2xl bg-muted px-4 py-3">
			<div class="prose prose-sm text-wrap dark:prose-invert prose-pre:bg-background prose-pre:border">
				{@html renderedMarkdown}
				<span class="inline-block animate-pulse">|</span>
			</div>
		</div>
	</div>
</div>
