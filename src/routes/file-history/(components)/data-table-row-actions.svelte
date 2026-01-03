<script lang="ts">
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import type { FileHistoryRow } from "../columns";

	type Props = { entry: FileHistoryRow };
	let { entry }: Props = $props();

	const actions: RowAction<FileHistoryRow>[] = [
		{ type: "copy", label: "Copy session ID", value: entry.sessionId },
		{ type: "separator" },
		{ type: "link", label: "View snapshots", href: `/file-history/${encodeURIComponent(entry.sessionId)}` },
	];
</script>

<DataTableRowActions row={entry} {actions} />
