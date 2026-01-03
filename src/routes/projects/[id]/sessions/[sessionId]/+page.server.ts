import type { PageServerLoad, Actions } from "./$types";
import { error, fail } from "@sveltejs/kit";

export const load: PageServerLoad = async ({ params, locals }) => {
	const conversation = await locals.claude.getConversation(params.id, params.sessionId);

	if (!conversation) {
		throw error(404, "Conversation not found");
	}

	const project = await locals.claude.getProject(params.id);
	const projectName = project?.name || params.id;
	const sessionLabel = params.sessionId.slice(0, 8);

	// Get the messages
	const { messages } = await locals.claude.getConversationMessages(params.id, params.sessionId);

	return {
		meta: {
			title: `Session ${sessionLabel}`,
			description: `${conversation.metadata.messageCount} messages`,
			breadcrumbs: [
				{ label: "Projects", href: "/projects" },
				{ label: projectName, href: `/projects/${params.id}` },
				{ label: `Session ${sessionLabel}` }
			]
		},
		project: project
			? {
					...project,
					lastModified: project.lastModified.toISOString()
				}
			: null,
		conversation: {
			...conversation,
			metadata: {
				...conversation.metadata,
				firstMessageAt: conversation.metadata.firstMessageAt?.toISOString() ?? null,
				lastMessageAt: conversation.metadata.lastMessageAt?.toISOString() ?? null
			}
		},
		messages
	};
};

export const actions: Actions = {
	sendMessage: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const content = formData.get("content")?.toString();

		if (!content || content.trim().length === 0) {
			return fail(400, { error: "Message content is required" });
		}

		try {
			const { newMessages } = await locals.claude.sendMessage(
				params.id,
				params.sessionId,
				content.trim()
			);

			return {
				success: true,
				newMessages
			};
		} catch (err) {
			console.error("Failed to send message:", err);
			return fail(500, { error: err instanceof Error ? err.message : "Failed to send message" });
		}
	}
};
