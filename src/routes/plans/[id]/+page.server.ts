import type { PageServerLoad } from "./$types";
import { error } from "@sveltejs/kit";

export const load: PageServerLoad = async ({ params, locals }) => {
	const plan = await locals.claude.getPlan(params.id);

	if (!plan) {
		throw error(404, "Plan not found");
	}

	return {
		meta: {
			title: plan.title,
			breadcrumbs: [
				{ label: "Plans", href: "/plans" },
				{ label: plan.title }
			]
		},
		plan: {
			...plan,
			lastModified: plan.lastModified.toISOString()
		}
	};
};
