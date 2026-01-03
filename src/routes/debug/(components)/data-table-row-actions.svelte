<script lang="ts">
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import type { DebugLogRow } from "../columns";

	type Props = { log: DebugLogRow };
	let { log }: Props = $props();

	const actions: RowAction<DebugLogRow>[] = [
		{ type: "copy", label: "Copy ID", value: log.id },
		{ type: "separator" },
		{ type: "link", label: "View log", href: `/debug/${encodeURIComponent(log.id)}` },
	];
</script>

<DataTableRowActions row={log} {actions} />
