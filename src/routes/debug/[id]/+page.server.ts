import type { PageServerLoad } from "./$types";
import { error } from "@sveltejs/kit";
import { formatBytes } from "$lib/utils";

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const limit = parseInt(url.searchParams.get("limit") || "500", 10);
	const debugLog = await locals.claude.getDebugLog(params.id, { limit });

	if (!debugLog) {
		throw error(404, "Debug log not found");
	}

	return {
		meta: {
			title: `Debug Log`,
			description: `${debugLog.entries.length} entries`,
			breadcrumbs: [
				{ label: "Debug Logs", href: "/debug" },
				{ label: params.id.slice(0, 8) }
			]
		},
		debugLog: {
			...debugLog,
			lastModified: debugLog.lastModified.toISOString(),
			formattedSize: formatBytes(debugLog.size)
		}
	};
};
