import type { PageServerLoad } from "./$types";
import { error } from "@sveltejs/kit";

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const version = parseInt(url.searchParams.get("v") || "1", 10);
	const filename = params.file;

	const content = await locals.claude.getFileSnapshotContent(params.sessionId, filename, version);

	if (content === null) {
		throw error(404, "File snapshot not found");
	}

	return {
		meta: {
			title: filename,
			description: `Version ${version}`,
			breadcrumbs: [
				{ label: "File History", href: "/file-history" },
				{ label: params.sessionId.slice(0, 8), href: `/file-history/${params.sessionId}` },
				{ label: filename }
			]
		},
		sessionId: params.sessionId,
		filename,
		version,
		content
	};
};
