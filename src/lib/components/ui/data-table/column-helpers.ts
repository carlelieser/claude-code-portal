import type { ColumnDef, Column, Table, Row } from "@tanstack/table-core";
import type { Component } from "svelte";
import { renderComponent } from "./render-helpers.js";
import DataTableCheckbox from "./data-table-checkbox.svelte";
import DataTableColumnHeader from "./data-table-column-header.svelte";

/**
 * Creates the standard select checkbox column for row selection.
 */
export function createSelectColumn<T>(): ColumnDef<T> {
	return {
		id: "select",
		header: ({ table }: { table: Table<T> }) =>
			renderComponent(DataTableCheckbox, {
				checked: table.getIsAllPageRowsSelected(),
				indeterminate:
					table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected(),
				onCheckedChange: (value: boolean) => table.toggleAllPageRowsSelected(!!value),
				"aria-label": "Select all",
			}),
		cell: ({ row }: { row: Row<T> }) =>
			renderComponent(DataTableCheckbox, {
				checked: row.getIsSelected(),
				onCheckedChange: (value: boolean) => row.toggleSelected(!!value),
				"aria-label": "Select row",
			}),
		enableSorting: false,
		enableHiding: false,
	};
}

type TextColumnOptions<T> = {
	/** Maximum length before truncation */
	truncate?: number;
	/** Enable column sorting (default: true) */
	enableSorting?: boolean;
	/** Custom cell renderer that receives the value and row */
	cell?: (value: unknown, row: T) => string;
	/** Fallback value when the field is null/undefined */
	fallback?: string;
};

/**
 * Creates a sortable text column with optional truncation.
 */
export function createTextColumn<T>(
	accessorKey: keyof T & string,
	title: string,
	options?: TextColumnOptions<T>
): ColumnDef<T> {
	return {
		accessorKey,
		header: ({ column }: { column: Column<T> }) =>
			renderComponent(DataTableColumnHeader, {
				column: column as never,
				title,
			}),
		cell: ({ row }: { row: Row<T> }) => {
			const value = row.getValue(accessorKey);

			if (options?.cell) {
				return options.cell(value, row.original);
			}

			if (value === null || value === undefined) {
				return options?.fallback ?? "";
			}

			const str = String(value);
			if (options?.truncate && str.length > options.truncate) {
				return str.slice(0, options.truncate) + "...";
			}

			return str;
		},
		enableSorting: options?.enableSorting ?? true,
	};
}

type DateColumnOptions = {
	/** Enable column sorting (default: true) */
	enableSorting?: boolean;
	/** Date format options */
	formatOptions?: Intl.DateTimeFormatOptions;
};

const defaultDateFormat: Intl.DateTimeFormatOptions = {
	year: "numeric",
	month: "short",
	day: "numeric",
};

/**
 * Creates a date column with standard formatting.
 */
export function createDateColumn<T>(
	accessorKey: keyof T & string,
	title: string,
	options?: DateColumnOptions
): ColumnDef<T> {
	return {
		accessorKey,
		header: ({ column }: { column: Column<T> }) =>
			renderComponent(DataTableColumnHeader, {
				column: column as never,
				title,
			}),
		cell: ({ row }: { row: Row<T> }) => {
			const value = row.getValue(accessorKey);
			if (!value) return "";
			const date = new Date(value as string | number);
			return date.toLocaleDateString(
				undefined,
				options?.formatOptions ?? defaultDateFormat
			);
		},
		enableSorting: options?.enableSorting ?? true,
	};
}

type ComputedColumnOptions<T> = {
	/** Enable column sorting (default: false for computed columns) */
	enableSorting?: boolean;
};

/**
 * Creates a computed column that derives its value from row.original.
 * Use this when the column value isn't a direct field accessor.
 */
export function createComputedColumn<T>(
	id: string,
	title: string,
	cell: (row: T) => string | number,
	options?: ComputedColumnOptions<T>
): ColumnDef<T> {
	return {
		id,
		header: ({ column }: { column: Column<T> }) =>
			renderComponent(DataTableColumnHeader, {
				column: column as never,
				title,
			}),
		cell: ({ row }: { row: Row<T> }) => cell(row.original),
		enableSorting: options?.enableSorting ?? false,
	};
}

/**
 * Creates the actions column for row actions dropdown.
 */
export function createActionsColumn<T>(
	actionsComponent: Component,
	propName: string
): ColumnDef<T> {
	return {
		id: "actions",
		cell: ({ row }: { row: Row<T> }) =>
			renderComponent(actionsComponent, {
				[propName]: row.original,
			}),
		enableHiding: false,
	};
}
