import type { PageServerLoad } from "./$types";
import { formatBytes } from "$lib/utils";

export const load: PageServerLoad = async ({ locals }) => {
	const projects = await locals.claude.projects();

	return {
		meta: {
			title: "Projects",
			description: `${projects.length} projects`
		},
		projects: projects.map((p) => ({
			...p,
			lastModified: p.lastModified.toISOString(),
			formattedSize: formatBytes(p.totalSize)
		}))
	};
};
