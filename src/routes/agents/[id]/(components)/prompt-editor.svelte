<script lang="ts">
	import { Carta, MarkdownEditor } from "carta-md";
	import "carta-md/default.css";

	interface Props {
		value: string;
	}

	let { value = $bindable() }: Props = $props();

	// Simple passthrough sanitizer - safe since this is a local tool
	// that only processes the user's own files
	const carta = new Carta({
		sanitizer: (html) => html
	});
</script>

<div class="carta-wrapper">
	<MarkdownEditor bind:value {carta} mode="tabs" placeholder="Enter the system prompt..." />
</div>

<style>
	.carta-wrapper :global(.carta-theme__default) {
		/* Light mode - map to shadcn theme */
		--border-color: var(--border);
		--selection-color: color-mix(in oklch, var(--accent) 30%, transparent);
		--focus-outline: var(--ring);
		--hover-color: var(--accent);
		--caret-color: var(--foreground);
		--text-color: var(--foreground);

		/* Dark mode */
		--border-color-dark: var(--border);
		--selection-color-dark: color-mix(in oklch, var(--accent) 30%, transparent);
		--focus-outline-dark: var(--ring);
		--hover-color-dark: var(--accent);
		--caret-color-dark: var(--foreground);
		--text-color-dark: var(--foreground);
	}

	.carta-wrapper :global(.carta-theme__default.carta-editor) {
		border-radius: calc(var(--radius) - 2px);
		background: var(--card);
	}

	.carta-wrapper :global(.carta-theme__default .carta-toolbar) {
		background: var(--muted);
		border-top-left-radius: calc(var(--radius) - 2px);
		border-top-right-radius: calc(var(--radius) - 2px);
	}

	.carta-wrapper :global(.carta-theme__default .carta-toolbar-left button) {
		padding-bottom: 0;
		border-bottom: 0 !important;
	}

	.carta-wrapper :global(.carta-theme__default .carta-input),
	.carta-wrapper :global(.carta-theme__default .carta-renderer) {
		min-height: 400px;
		height: auto;
		background: var(--card);
		color: var(--card-foreground);
	}

	/* Editor text area - ensure text color applies to all nested elements */
	.carta-wrapper :global(.carta-theme__default .carta-input textarea),
	.carta-wrapper :global(.carta-theme__default .carta-input pre),
	.carta-wrapper :global(.carta-theme__default .carta-input pre *) {
		color: var(--card-foreground) !important;
		caret-color: var(--card-foreground);
	}

	.carta-wrapper :global(.carta-theme__default .carta-input::placeholder),
	.carta-wrapper :global(.carta-theme__default .carta-input textarea::placeholder) {
		color: var(--muted-foreground);
	}

	.carta-wrapper :global(.carta-theme__default .carta-renderer) {
		padding: 1rem;
	}

	.carta-wrapper :global(.carta-theme__default button) {
		color: var(--muted-foreground);
	}

	.carta-wrapper :global(.carta-theme__default button:hover) {
		color: var(--foreground);
	}

	.carta-wrapper :global(.carta-theme__default .carta-toolbar-left button.carta-active) {
		color: var(--foreground);
		border-bottom-color: var(--primary);
		font-weight: normal;
	}

	.carta-wrapper :global(.carta-font-code) {
		font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
	}

	/* Prose styling for rendered markdown */
	.carta-wrapper :global(.carta-renderer) {
		line-height: 1.7;
	}

	.carta-wrapper :global(.carta-renderer h1),
	.carta-wrapper :global(.carta-renderer h2),
	.carta-wrapper :global(.carta-renderer h3) {
		font-weight: 600;
		margin-top: 1.5em;
		margin-bottom: 0.5em;
	}

	.carta-wrapper :global(.carta-renderer code) {
		background: var(--muted);
		padding: 0.2em 0.4em;
		border-radius: 4px;
		font-size: 0.9em;
	}

	.carta-wrapper :global(.carta-renderer pre) {
		background: var(--muted);
		padding: 1rem;
		border-radius: 6px;
		overflow-x: auto;
	}

	.carta-wrapper :global(.carta-renderer pre code) {
		background: transparent;
		padding: 0;
	}
</style>
