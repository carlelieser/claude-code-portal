import type { PageServerLoad } from "./$types";
import { error } from "@sveltejs/kit";
import { formatBytes } from "$lib/utils";

export const load: PageServerLoad = async ({ params, locals }) => {
	const fileHistory = await locals.claude.getFileHistory(params.sessionId);

	if (!fileHistory) {
		throw error(404, "File history not found");
	}

	return {
		meta: {
			title: "File Snapshots",
			description: `${fileHistory.snapshots.length} files`,
			breadcrumbs: [
				{ label: "File History", href: "/file-history" },
				{ label: params.sessionId.slice(0, 8) }
			]
		},
		fileHistory: {
			...fileHistory,
			lastModified: fileHistory.lastModified.toISOString(),
			snapshots: fileHistory.snapshots.map((s) => ({
				...s,
				formattedSize: formatBytes(s.size)
			}))
		}
	};
};
