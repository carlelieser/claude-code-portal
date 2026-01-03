<script lang="ts">
	import MessageSquare from "@lucide/svelte/icons/message-square";
	import Clock from "@lucide/svelte/icons/clock";
	import Cpu from "@lucide/svelte/icons/cpu";
	import ArrowDownUp from "@lucide/svelte/icons/arrow-down-up";
	import { Badge } from "$lib/components/ui/badge";
	import { Separator } from "$lib/components/ui/separator";

	interface Metadata {
		messageCount: number;
		firstMessageAt: string | null;
		lastMessageAt: string | null;
		models: string[];
		totalInputTokens: number;
		totalOutputTokens: number;
	}

	interface Props {
		metadata: Metadata;
	}

	let { metadata }: Props = $props();

	function formatTokens(tokens: number): string {
		if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(1)}M`;
		if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}K`;
		return tokens.toString();
	}

	function formatDate(date: string | null): string {
		if (!date) return "N/A";
		return new Date(date).toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			hour: "numeric",
			minute: "2-digit"
		});
	}

	function getDuration(start: string | null, end: string | null): string {
		if (!start || !end) return "N/A";
		const startDate = new Date(start);
		const endDate = new Date(end);
		const diff = endDate.getTime() - startDate.getTime();

		const hours = Math.floor(diff / (1000 * 60 * 60));
		const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

		if (hours > 0) return `${hours}h ${minutes}m`;
		if (minutes > 0) return `${minutes}m`;
		return "< 1m";
	}
</script>

<div
	class="sticky bottom-0-0 z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur-2xl supports-[backdrop-filter]:bg-background/80"
>
	<div class="flex flex-wrap items-center gap-4 text-sm">
		<!-- Messages Count -->
		<div class="flex items-center gap-1.5 text-muted-foreground">
			<MessageSquare class="h-4 w-4" />
			<span class="font-medium text-foreground">{metadata.messageCount}</span>
			<span>messages</span>
		</div>

		<Separator orientation="vertical" class="h-4" />

		<!-- Duration -->
		<div class="flex items-center gap-1.5 text-muted-foreground">
			<Clock class="h-4 w-4" />
			<span>{formatDate(metadata.firstMessageAt)}</span>
			<span class="text-xs">-</span>
			<span>{getDuration(metadata.firstMessageAt, metadata.lastMessageAt)}</span>
		</div>

		<Separator orientation="vertical" class="h-4" />

		<!-- Token Usage -->
		<div class="flex items-center gap-1.5 text-muted-foreground">
			<ArrowDownUp class="h-4 w-4" />
			<span class="font-medium text-foreground">{formatTokens(metadata.totalInputTokens)}</span>
			<span>in</span>
			<span>/</span>
			<span class="font-medium text-foreground">{formatTokens(metadata.totalOutputTokens)}</span>
			<span>out</span>
		</div>

		<!-- Models -->
		{#if metadata.models.length > 0}
			<Separator orientation="vertical" class="h-4" />
			<div class="flex items-center gap-1.5">
				<Cpu class="h-4 w-4 text-muted-foreground" />
				{#each metadata.models as model}
					<Badge variant="secondary" class="text-xs">{model}</Badge>
				{/each}
			</div>
		{/if}
	</div>
</div>
