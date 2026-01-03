import type { PageServerLoad } from "./$types";
import { getSlugFromDirName } from "$lib/server/slugs";

/**
 * Encodes a path to the directory name format used by Claude
 */
function encodePathToDirName(filePath: string): string {
	return filePath.replace(/\//g, "-");
}

export const load: PageServerLoad = async ({ url, locals }) => {
	const offset = parseInt(url.searchParams.get("offset") || "0", 10);
	const limit = parseInt(url.searchParams.get("limit") || "100", 10);
	const query = url.searchParams.get("q") || "";

	// Helper to add projectSlug to entries
	async function addProjectSlugs<T extends { project?: string }>(
		entries: T[]
	): Promise<(T & { projectSlug?: string })[]> {
		return Promise.all(
			entries.map(async (e) => {
				let projectSlug: string | undefined;
				if (e.project) {
					const dirName = encodePathToDirName(e.project);
					projectSlug = (await getSlugFromDirName(dirName)) ?? undefined;
				}
				return { ...e, projectSlug };
			})
		);
	}

	if (query) {
		const entries = await locals.claude.searchHistory(query, { limit });
		const entriesWithSlugs = await addProjectSlugs(entries);
		return {
			meta: {
				title: "History",
				description: `Search: "${query}"`
			},
			entries: entriesWithSlugs.map((e) => ({
				...e,
				formattedDate: new Date(e.timestamp).toLocaleString()
			})),
			totalCount: entries.length,
			query
		};
	}

	const history = await locals.claude.getHistory({ offset, limit });
	const entriesWithSlugs = await addProjectSlugs(history.entries);

	return {
		meta: {
			title: "History",
			description: `${history.totalCount} entries`
		},
		entries: entriesWithSlugs.map((e) => ({
			...e,
			formattedDate: new Date(e.timestamp).toLocaleString()
		})),
		totalCount: history.totalCount,
		offset,
		limit,
		query: ""
	};
};
