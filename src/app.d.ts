// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces

import type { Claude } from "$lib/server/claude";

interface PageMeta {
	title: string;
	description?: string;
	breadcrumbs?: { label: string; href?: string }[];
}

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			claude: Claude;
		}
		interface PageData {
			meta?: PageMeta;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
