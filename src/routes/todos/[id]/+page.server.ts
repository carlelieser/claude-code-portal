import type { PageServerLoad } from "./$types";
import { error } from "@sveltejs/kit";

export const load: PageServerLoad = async ({ params, locals }) => {
	const [todoList, sessionInfo] = await Promise.all([
		locals.claude.getTodoList(params.id),
		locals.claude.findProjectBySessionId(params.id)
	]);

	if (!todoList) {
		throw error(404, "Todo list not found");
	}

	const completedCount = todoList.items.filter((i) => i.status === "completed").length;

	return {
		meta: {
			title: `Todo List`,
			description: `${completedCount}/${todoList.items.length} completed`,
			breadcrumbs: [
				{ label: "Todos", href: "/todos" },
				{ label: params.id.slice(0, 8) }
			]
		},
		todoList: {
			...todoList,
			lastModified: todoList.lastModified.toISOString()
		},
		sessionInfo: sessionInfo
			? {
					project: {
						...sessionInfo.project,
						lastModified: sessionInfo.project.lastModified.toISOString()
					},
					session: {
						...sessionInfo.session,
						lastModified: sessionInfo.session.lastModified.toISOString()
					}
				}
			: null
	};
};
