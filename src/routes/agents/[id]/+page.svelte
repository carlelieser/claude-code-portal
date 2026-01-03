<script lang="ts">
	import { enhance } from "$app/forms";
	import * as Card from "$lib/components/ui/card";
	import { Button } from "$lib/components/ui/button";
	import { Badge } from "$lib/components/ui/badge";
	import Save from "@lucide/svelte/icons/save";
	import Loader2 from "@lucide/svelte/icons/loader-2";
	import Calendar from "@lucide/svelte/icons/calendar";
	import AgentForm from "./(components)/agent-form.svelte";
	import PromptEditor from "./(components)/prompt-editor.svelte";

	let { data } = $props();

	// Local state for form fields
	let name = $state(data.agent.name);
	let description = $state(data.agent.description);
	let model = $state(data.agent.model ?? "");
	let color = $state(data.agent.color ?? "");
	let allowedTools = $state(data.agent.allowedTools?.join(", ") ?? "");
	let systemPrompt = $state(data.agent.systemPrompt);

	// Track saved baseline (updated after successful save)
	let savedName = $state(data.agent.name);
	let savedDescription = $state(data.agent.description);
	let savedModel = $state(data.agent.model ?? "");
	let savedColor = $state(data.agent.color ?? "");
	let savedAllowedTools = $state(data.agent.allowedTools?.join(", ") ?? "");
	let savedSystemPrompt = $state(data.agent.systemPrompt);

	let saving = $state(false);
	let showSuccess = $state(false);
	let errorMessage = $state<string | null>(null);

	// Track if there are unsaved changes (compare against saved baseline)
	const hasChanges = $derived(
		name !== savedName ||
			description !== savedDescription ||
			model !== savedModel ||
			color !== savedColor ||
			allowedTools !== savedAllowedTools ||
			systemPrompt !== savedSystemPrompt
	);

	function updateSavedBaseline() {
		savedName = name;
		savedDescription = description;
		savedModel = model;
		savedColor = color;
		savedAllowedTools = allowedTools;
		savedSystemPrompt = systemPrompt;
	}

	function formatDate(date: string): string {
		return new Date(date).toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			year: "numeric",
			hour: "numeric",
			minute: "2-digit"
		});
	}
</script>

<div class="space-y-6">
	<form
		method="POST"
		action="?/save"
		use:enhance={() => {
			saving = true;
			errorMessage = null;
			return async ({ result }) => {
				saving = false;
				if (result.type === "success") {
					showSuccess = true;
					updateSavedBaseline();
					setTimeout(() => (showSuccess = false), 3000);
				} else if (result.type === "failure") {
					errorMessage = (result.data as { error?: string })?.error ?? "Failed to save";
				}
				// Don't call update() - it would re-render the Carta editor and cause errors
			};
		}}
	>
		<!-- Hidden field for system prompt (bound from editor) -->
		<input type="hidden" name="systemPrompt" bind:value={systemPrompt} />

		<!-- Metadata Card -->
		<Card.Root class="mb-6">
			<Card.Header>
				<div class="flex items-center justify-between">
					<div>
						<Card.Title>Agent Configuration</Card.Title>
						<Card.Description>
							Configure the agent's metadata and settings
						</Card.Description>
					</div>
					<div class="flex items-center gap-2 text-sm text-muted-foreground">
						<Calendar class="h-4 w-4" />
						<span>Last modified: {formatDate(data.agent.lastModified)}</span>
					</div>
				</div>
			</Card.Header>
			<Card.Content>
				<AgentForm bind:name bind:description bind:model bind:color bind:allowedTools />
			</Card.Content>
		</Card.Root>

		<!-- System Prompt Card -->
		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<div>
						<Card.Title>System Prompt</Card.Title>
						<Card.Description>
							Edit the agent's system prompt using Markdown
						</Card.Description>
					</div>
					<div class="flex items-center gap-2">
						{#if showSuccess}
							<Badge variant="secondary">Saved!</Badge>
						{/if}
						{#if errorMessage}
							<Badge variant="destructive">{errorMessage}</Badge>
						{/if}
						<Button type="submit" disabled={saving || !hasChanges}>
							{#if saving}
								<Loader2 class="mr-2 h-4 w-4 animate-spin" />
								Saving...
							{:else}
								<Save class="mr-2 h-4 w-4" />
								Save Changes
							{/if}
						</Button>
					</div>
				</div>
			</Card.Header>
			<Card.Content>
				<PromptEditor bind:value={systemPrompt} />
			</Card.Content>
		</Card.Root>
	</form>
</div>
