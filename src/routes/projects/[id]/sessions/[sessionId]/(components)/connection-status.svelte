<script lang="ts">
	import { Badge } from "$lib/components/ui/badge";
	import Wifi from "@lucide/svelte/icons/wifi";
	import WifiOff from "@lucide/svelte/icons/wifi-off";
	import Loader from "@lucide/svelte/icons/loader-2";
	import AlertTriangle from "@lucide/svelte/icons/alert-triangle";
	import type { ConnectionState } from "$lib/stores/chat-session.svelte";

	interface Props {
		state: ConnectionState;
		error?: string | null;
		timeoutWarning?: boolean;
	}

	let { state, error = null, timeoutWarning = false }: Props = $props();
</script>

{#if state !== "connected" || timeoutWarning}
	<div class="sticky top-0 z-20 border-b bg-background/80 p-2 backdrop-blur">
		<div class="mx-auto flex max-w-screen-md items-center gap-2">
			{#if state === "connecting"}
				<Badge variant="secondary">
					<Loader class="mr-1 h-3 w-3 animate-spin" />
					Connecting...
				</Badge>
			{:else if state === "disconnected"}
				<Badge variant="outline">
					<WifiOff class="mr-1 h-3 w-3" />
					Disconnected - Reconnecting...
				</Badge>
			{:else if state === "error"}
				<Badge variant="destructive">
					<WifiOff class="mr-1 h-3 w-3" />
					{error || "Connection error"}
				</Badge>
			{:else if timeoutWarning}
				<Badge variant="secondary" class="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20">
					<AlertTriangle class="mr-1 h-3 w-3" />
					Session will timeout soon - send a message to keep it alive
				</Badge>
			{:else if state === "connected"}
				<Badge variant="secondary" class="bg-emerald-500/10 text-emerald-600">
					<Wifi class="mr-1 h-3 w-3" />
					Connected
				</Badge>
			{/if}
		</div>
	</div>
{/if}
