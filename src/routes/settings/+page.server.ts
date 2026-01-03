import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	const settings = await locals.claude.getSettings();

	return {
		meta: {
			title: "Settings",
			description: "Claude configuration"
		},
		settings
	};
};
