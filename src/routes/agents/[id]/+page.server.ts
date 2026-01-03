import type { Actions, PageServerLoad } from "./$types";
import { error, fail } from "@sveltejs/kit";

export const load: PageServerLoad = async ({ params, locals }) => {
	const agent = await locals.claude.getAgentDefinition(params.id);

	if (!agent) {
		throw error(404, "Agent not found");
	}

	return {
		meta: {
			title: agent.name,
			description: agent.description,
			breadcrumbs: [
				{ label: "Agents", href: "/agents" },
				{ label: agent.name }
			]
		},
		agent: {
			...agent,
			lastModified: agent.lastModified.toISOString()
		}
	};
};

export const actions: Actions = {
	save: async ({ request, params, locals }) => {
		const formData = await request.formData();

		const name = formData.get("name")?.toString() ?? "";
		const description = formData.get("description")?.toString() ?? "";
		const model = formData.get("model")?.toString() || undefined;
		const color = formData.get("color")?.toString() || undefined;
		const allowedToolsRaw = formData.get("allowedTools")?.toString() ?? "";
		const systemPrompt = formData.get("systemPrompt")?.toString() ?? "";

		// Parse comma-separated or newline-separated tools
		const allowedTools = allowedToolsRaw
			.split(/[,\n]/)
			.map((t) => t.trim())
			.filter(Boolean);

		try {
			await locals.claude.saveAgentDefinition(params.id, {
				name,
				description,
				model,
				color,
				allowedTools: allowedTools.length > 0 ? allowedTools : undefined,
				systemPrompt
			});

			return { success: true };
		} catch (e) {
			return fail(500, {
				error: "Failed to save agent",
				message: e instanceof Error ? e.message : "Unknown error"
			});
		}
	}
};
