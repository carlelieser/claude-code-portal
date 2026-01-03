import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, locals }) => {
	const limit = parseInt(url.searchParams.get("limit") || "50", 10);
	const fileHistoryList = await locals.claude.getFileHistoryList();

	return {
		meta: {
			title: "File History",
			description: `${fileHistoryList.length} sessions with snapshots`
		},
		entries: fileHistoryList.slice(0, limit).map((entry) => ({
			...entry,
			lastModified: entry.lastModified.toISOString(),
			snapshotCount: entry.snapshots.length
		}))
	};
};
