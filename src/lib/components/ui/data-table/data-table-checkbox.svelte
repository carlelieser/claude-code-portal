<script lang="ts">
	import { Checkbox } from "$lib/components/ui/checkbox";

	type Props = {
		checked: boolean;
		indeterminate?: boolean;
		onCheckedChange: (value: boolean) => void;
		"aria-label"?: string;
	};

	let {
		checked,
		indeterminate = false,
		onCheckedChange,
		"aria-label": ariaLabel,
	}: Props = $props();
</script>

<Checkbox
	{checked}
	{indeterminate}
	onCheckedChange={(v) => onCheckedChange(!!v)}
	aria-label={ariaLabel}
/>
