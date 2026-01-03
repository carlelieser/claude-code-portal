<script lang="ts">
	import * as Card from "$lib/components/ui/card";
	import * as Empty from "$lib/components/ui/empty";
	import { Badge } from "$lib/components/ui/badge";
	import { Button } from "$lib/components/ui/button";
	import { Separator } from "$lib/components/ui/separator";
	import { ScrollArea } from "$lib/components/ui/scroll-area";
	import FolderOpen from "@lucide/svelte/icons/folder-open";
	import MessageSquare from "@lucide/svelte/icons/message-square";
	import ArrowRight from "@lucide/svelte/icons/arrow-right";

	let { data } = $props();

	function formatRelativeTime(dateString: string): string {
		const date = new Date(dateString);
		const now = new Date();
		const diffMs = now.getTime() - date.getTime();
		const diffMins = Math.floor(diffMs / 60000);
		const diffHours = Math.floor(diffMins / 60);
		const diffDays = Math.floor(diffHours / 24);

		if (diffMins < 1) return "just now";
		if (diffMins < 60) return `${diffMins}m ago`;
		if (diffHours < 24) return `${diffHours}h ago`;
		if (diffDays < 7) return `${diffDays}d ago`;
		return date.toLocaleDateString();
	}
</script>

<ScrollArea class="h-full">
	<div class="p-6 space-y-6">
		<!-- Stats Grid -->
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<Card.Root>
				<Card.Header>
					<Card.Title>
						<span class="inline-flex items-center gap-2">
							<FolderOpen class="size-4" />
							Projects
						</span>
					</Card.Title>
					<Card.Description>{data.stats.projectCount}</Card.Description>
				</Card.Header>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>
						<span class="inline-flex items-center gap-2">
							<MessageSquare class="size-4" />
							Sessions
						</span>
					</Card.Title>
					<Card.Description>{data.stats.sessionCount}</Card.Description>
				</Card.Header>
			</Card.Root>
		</div>

		<Separator />

		<!-- Recent Projects Section -->
		<div>
			<div class="flex items-center justify-between mb-4">
				<h2 class="text-lg font-semibold">Recent Projects</h2>
				<Button variant="ghost" size="sm" href="/projects">
					View All
					<ArrowRight />
				</Button>
			</div>

			{#if data.recentProjects.length === 0}
				<Empty.Root>
					<Empty.Header>
						<Empty.Media variant="icon">
							<FolderOpen />
						</Empty.Media>
						<Empty.Title>No projects yet</Empty.Title>
						<Empty.Description>
							Start using Claude Code in a directory to see your projects here.
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="space-y-2">
					{#each data.recentProjects as project}
						<a
							href="/projects/{project.id}"
							class="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-accent transition-colors"
						>
							<div class="flex-1 min-w-0">
								<p class="font-medium truncate">{project.name}</p>
								<p class="text-sm text-muted-foreground truncate">
									{project.originalPath}
								</p>
							</div>
							<div class="flex items-center gap-4 shrink-0 ml-4">
								<Badge variant="secondary">
									{project.sessionsCount} {project.sessionsCount === 1 ? "session" : "sessions"}
								</Badge>
								<span class="text-sm text-muted-foreground">
									{formatRelativeTime(project.lastModified)}
								</span>
							</div>
						</a>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</ScrollArea>
