import type { PageServerLoad } from "./$types";
import { formatBytes } from "$lib/utils";

export const load: PageServerLoad = async ({ locals }) => {
	const projects = await locals.claude.projects();

	// Calculate total sessions
	const totalSessions = projects.reduce((acc, p) => acc + p.sessionsCount, 0);

	return {
		meta: {
			title: "Dashboard",
			description: "Overview"
		},
		stats: {
			projectCount: projects.length,
			sessionCount: totalSessions
		},
		recentProjects: projects.slice(0, 5).map((p) => ({
			...p,
			lastModified: p.lastModified.toISOString(),
			formattedSize: formatBytes(p.totalSize)
		}))
	};
};
