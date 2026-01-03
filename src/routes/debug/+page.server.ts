import type { PageServerLoad } from "./$types";
import { formatBytes } from "$lib/utils";

export const load: PageServerLoad = async ({ url, locals }) => {
	const query = url.searchParams.get("q") || "";
	const limit = parseInt(url.searchParams.get("limit") || "50", 10);

	if (query) {
		const results = await locals.claude.searchDebugLogs(query, { limit });
		return {
			meta: {
				title: "Debug Logs",
				description: `Search: "${query}"`
			},
			searchResults: results,
			logs: [],
			query
		};
	}

	const logs = await locals.claude.getDebugLogList();

	return {
		meta: {
			title: "Debug Logs",
			description: `${logs.length} log files`
		},
		logs: logs.slice(0, limit).map((log) => ({
			...log,
			lastModified: log.lastModified.toISOString(),
			formattedSize: formatBytes(log.size)
		})),
		searchResults: [],
		query: ""
	};
};
