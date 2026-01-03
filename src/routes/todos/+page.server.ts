import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, locals }) => {
	const showActive = url.searchParams.get("active") === "true";

	if (showActive) {
		const activeTodos = await locals.claude.getActiveTodos();
		return {
			meta: {
				title: "Active Todos",
				description: `${activeTodos.length} active items`
			},
			activeTodos,
			todoLists: [],
			showActive: true
		};
	}

	const todoLists = await locals.claude.getTodoLists();

	// Fetch session info for all todo lists in parallel
	const todoListsWithSession = await Promise.all(
		todoLists.map(async (list) => {
			const sessionInfo = await locals.claude.findProjectBySessionId(list.id);
			return {
				...list,
				lastModified: list.lastModified.toISOString(),
				sessionInfo: sessionInfo
					? {
							projectId: sessionInfo.project.id,
							projectName: sessionInfo.project.name,
							sessionId: sessionInfo.session.id
						}
					: null
			};
		})
	);

	return {
		meta: {
			title: "Todos",
			description: `${todoLists.length} lists`
		},
		todoLists: todoListsWithSession,
		activeTodos: [],
		showActive: false
	};
};
