<script lang="ts">
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import type { AgentRow } from "../columns";

	type Props = { agent: AgentRow };
	let { agent }: Props = $props();

	const actions: RowAction<AgentRow>[] = [
		{ type: "copy", label: "Copy name", value: agent.name },
		{ type: "separator" },
		{ type: "link", label: "View agent", href: `/agents/${encodeURIComponent(agent.id)}` },
	];
</script>

<DataTableRowActions row={agent} {actions} />
