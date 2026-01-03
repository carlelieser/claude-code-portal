<script lang="ts">
	import { Badge } from "$lib/components/ui/badge";
	import * as Card from "$lib/components/ui/card";
	import CircleDashed from "@lucide/svelte/icons/circle-dashed";
	import Circle from "@lucide/svelte/icons/circle";
	import CircleCheck from "@lucide/svelte/icons/circle-check";
	import FolderOpen from "@lucide/svelte/icons/folder-open";
	import ExternalLink from "@lucide/svelte/icons/external-link";

	let { data } = $props();

	function getStatusIcon(status: string) {
		switch (status) {
			case "completed":
				return CircleCheck;
			case "in_progress":
				return CircleDashed;
			default:
				return Circle;
		}
	}

	function getStatusVariant(status: string): "default" | "secondary" | "outline" {
		switch (status) {
			case "completed":
				return "default";
			case "in_progress":
				return "secondary";
			default:
				return "outline";
		}
	}

	function formatStatus(status: string): string {
		return status.replace("_", " ");
	}
</script>

<div class="space-y-6">
	{#if data.sessionInfo}
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2">
					<FolderOpen class="size-4" />
					Associated Session
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<div class="flex flex-col gap-2 text-sm">
					<div class="flex items-center justify-between">
						<span class="text-muted-foreground">Project</span>
						<a
							href="/projects/{data.sessionInfo.project.id}"
							class="hover:underline flex items-center gap-1"
						>
							{data.sessionInfo.project.name}
							<ExternalLink class="size-3" />
						</a>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-muted-foreground">Path</span>
						<span class="font-mono text-xs">{data.sessionInfo.project.originalPath}</span>
					</div>
					<div class="flex items-center justify-between">
						<span class="text-muted-foreground">Session</span>
						<span class="font-mono text-xs">{data.sessionInfo.session.id.slice(0, 8)}...</span>
					</div>
					{#if data.sessionInfo.session.isAgent}
						<div class="flex items-center justify-between">
							<span class="text-muted-foreground">Type</span>
							<Badge variant="secondary">Agent</Badge>
						</div>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}

	<Card.Root>
		<Card.Header>
			<Card.Title>Todo Items</Card.Title>
			<Card.Description>
				{data.todoList.items.filter((i) => i.status === "completed").length} of {data.todoList.items
					.length} completed
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<ul class="space-y-3">
				{#each data.todoList.items as item}
					{@const StatusIcon = getStatusIcon(item.status)}
					<li class="flex items-start gap-3">
						<StatusIcon
							class="mt-0.5 size-4 shrink-0 {item.status === 'completed'
								? 'text-primary'
								: item.status === 'in_progress'
									? 'text-muted-foreground'
									: 'text-muted-foreground/50'}"
						/>
						<div class="flex flex-1 flex-col gap-1">
							<span
								class={item.status === "completed" ? "text-muted-foreground line-through" : ""}
							>
								{item.content}
							</span>
							{#if item.status === "in_progress" && item.activeForm}
								<span class="text-muted-foreground text-sm">
									{item.activeForm}
								</span>
							{/if}
						</div>
						<Badge variant={getStatusVariant(item.status)}>
							{formatStatus(item.status)}
						</Badge>
					</li>
				{/each}
			</ul>
		</Card.Content>
	</Card.Root>
</div>
