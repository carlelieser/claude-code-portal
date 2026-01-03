import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, locals }) => {
	const query = url.searchParams.get("q") || "";

	let plans;
	if (query) {
		plans = await locals.claude.searchPlans(query);
	} else {
		plans = await locals.claude.getPlans();
	}

	return {
		meta: {
			title: "Plans",
			description: query ? `Search: "${query}"` : `${plans.length} plans`
		},
		plans: plans.map((plan) => ({
			id: plan.id,
			filename: plan.filename,
			title: plan.title,
			lastModified: plan.lastModified.toISOString(),
			size: plan.size,
			// Don't include full content in list view
			preview: plan.content.slice(0, 200) + (plan.content.length > 200 ? "..." : "")
		})),
		query
	};
};
