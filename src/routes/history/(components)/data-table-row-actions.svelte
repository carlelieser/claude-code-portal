<script lang="ts">
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import type { HistoryRow } from "../columns";

	type Props = { entry: HistoryRow };
	let { entry }: Props = $props();

	const actions: RowAction<HistoryRow>[] = [
		{ type: "copy", label: "Copy command", value: entry.display },
		{ type: "separator" },
		{ type: "link", label: "Open project", href: `/projects/${entry.projectSlug}`, disabled: !entry.projectSlug },
	];
</script>

<DataTableRowActions row={entry} {actions} />
