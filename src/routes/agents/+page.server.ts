import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	const agents = await locals.claude.getAgentDefinitions();

	return {
		meta: {
			title: "Agents",
			description: `${agents.length} custom agents`
		},
		agents: agents.map((agent) => ({
			id: agent.id,
			filename: agent.filename,
			name: agent.name,
			description: agent.description,
			model: agent.model,
			color: agent.color,
			allowedTools: agent.allowedTools,
			lastModified: agent.lastModified.toISOString(),
			// Don't include full system prompt in list view
			promptPreview: agent.systemPrompt.slice(0, 200) + (agent.systemPrompt.length > 200 ? "..." : "")
		}))
	};
};
