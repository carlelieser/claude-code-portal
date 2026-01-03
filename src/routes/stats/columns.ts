import type { ColumnDef } from "@tanstack/table-core";
import {
	createTextColumn,
	createDateColumn,
} from "$lib/components/ui/data-table";

export type ActivityRow = {
	date: string;
	messageCount: number;
	sessionCount: number;
	toolCallCount: number;
};

export const columns: ColumnDef<ActivityRow>[] = [
	createDateColumn<ActivityRow>("date", "Date", {
		formatOptions: {
			weekday: "short",
			year: "numeric",
			month: "short",
			day: "numeric",
		},
	}),
	createTextColumn<ActivityRow>("messageCount", "Messages"),
	createTextColumn<ActivityRow>("sessionCount", "Sessions"),
	createTextColumn<ActivityRow>("toolCallCount", "Tool Calls"),
];
