<script lang="ts">
	import { DataTableRowActions, type RowAction } from "$lib/components/ui/data-table";
	import type { ProjectRow } from "../columns";

	type Props = { project: ProjectRow };
	let { project }: Props = $props();

	const actions: RowAction<ProjectRow>[] = [
		{ type: "copy", label: "Copy path", value: project.originalPath },
		{ type: "separator" },
		{ type: "link", label: "View project", href: `/projects/${project.id}` },
	];
</script>

<DataTableRowActions row={project} {actions} />
