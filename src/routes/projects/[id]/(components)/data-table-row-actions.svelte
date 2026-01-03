<script lang="ts">
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import { page } from "$app/stores";
	import type { SessionRow } from "../columns";

	type Props = { session: SessionRow };
	let { session }: Props = $props();

	const projectId = $derived($page.params.id);

	const actions = $derived<RowAction<SessionRow>[]>([
		{ type: "copy", label: "Copy session ID", value: session.id },
		{ type: "separator" },
		{ type: "link", label: "View session", href: `/projects/${projectId}/sessions/${session.id}` },
	]);
</script>

<DataTableRowActions row={session} {actions} />
