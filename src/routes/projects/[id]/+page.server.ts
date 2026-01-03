import type { PageServerLoad } from "./$types";
import { error } from "@sveltejs/kit";
import { formatBytes } from "$lib/utils";

export const load: PageServerLoad = async ({ params, locals }) => {
	const project = await locals.claude.getProject(params.id);

	if (!project) {
		throw error(404, "Project not found");
	}

	const sessions = await locals.claude.getProjectSessions(params.id);

	return {
		meta: {
			title: project.name,
			description: `${sessions.length} sessions`,
			breadcrumbs: [
				{ label: "Projects", href: "/projects" },
				{ label: project.name }
			]
		},
		project: {
			...project,
			lastModified: project.lastModified.toISOString(),
			formattedSize: formatBytes(project.totalSize)
		},
		sessions: sessions.map((s) => ({
			...s,
			lastModified: s.lastModified.toISOString(),
			formattedSize: formatBytes(s.size)
		}))
	};
};
