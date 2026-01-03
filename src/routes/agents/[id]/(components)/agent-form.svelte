<script lang="ts">
	import { Input } from "$lib/components/ui/input";
	import Cpu from "@lucide/svelte/icons/cpu";
	import Palette from "@lucide/svelte/icons/palette";
	import Wrench from "@lucide/svelte/icons/wrench";
	import FileText from "@lucide/svelte/icons/file-text";

	interface Props {
		name: string;
		description: string;
		model: string;
		color: string;
		allowedTools: string;
	}

	let {
		name = $bindable(),
		description = $bindable(),
		model = $bindable(),
		color = $bindable(),
		allowedTools = $bindable()
	}: Props = $props();
</script>

<div class="grid gap-4 md:grid-cols-2">
	<div class="space-y-2">
		<label for="name" class="flex items-center gap-2 text-sm font-medium">
			<FileText class="h-4 w-4 text-muted-foreground" />
			Name
		</label>
		<Input id="name" name="name" bind:value={name} placeholder="Agent name" />
	</div>

	<div class="space-y-2">
		<label for="model" class="flex items-center gap-2 text-sm font-medium">
			<Cpu class="h-4 w-4 text-muted-foreground" />
			Model
		</label>
		<Input id="model" name="model" bind:value={model} placeholder="e.g., claude-sonnet-4-20250514" />
	</div>

	<div class="space-y-2 md:col-span-2">
		<label for="description" class="flex items-center gap-2 text-sm font-medium">
			<FileText class="h-4 w-4 text-muted-foreground" />
			Description
		</label>
		<Input id="description" name="description" bind:value={description} placeholder="Brief description of this agent" />
	</div>

	<div class="space-y-2">
		<label for="color" class="flex items-center gap-2 text-sm font-medium">
			<Palette class="h-4 w-4 text-muted-foreground" />
			Color
		</label>
		<div class="flex gap-2">
			<Input id="color" name="color" bind:value={color} placeholder="#6366f1" class="flex-1" />
			{#if color}
				<div
					class="h-9 w-9 rounded-md border"
					style="background-color: {color}"
				></div>
			{/if}
		</div>
	</div>

	<div class="space-y-2">
		<label for="allowedTools" class="flex items-center gap-2 text-sm font-medium">
			<Wrench class="h-4 w-4 text-muted-foreground" />
			Allowed Tools
		</label>
		<Input
			id="allowedTools"
			name="allowedTools"
			bind:value={allowedTools}
			placeholder="Bash, Read, Write (comma-separated)"
		/>
	</div>
</div>
