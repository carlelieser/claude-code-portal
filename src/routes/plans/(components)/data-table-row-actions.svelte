<script lang="ts">
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import type { PlanRow } from "../columns";

	type Props = { plan: PlanRow };
	let { plan }: Props = $props();

	const actions: RowAction<PlanRow>[] = [
		{ type: "copy", label: "Copy title", value: plan.title },
		{ type: "separator" },
		{ type: "link", label: "View plan", href: `/plans/${encodeURIComponent(plan.id)}` },
	];
</script>

<DataTableRowActions row={plan} {actions} />
