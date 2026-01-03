import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, locals }) => {
	const startDate = url.searchParams.get("start");
	const endDate = url.searchParams.get("end");

	const [stats, summary] = await Promise.all([
		locals.claude.getActivityStats(),
		locals.claude.getActivitySummary()
	]);

	let filteredActivity = stats?.dailyActivity || [];

	if (startDate && endDate) {
		filteredActivity = await locals.claude.getActivityRange(startDate, endDate);
	}

	return {
		meta: {
			title: "Activity Stats",
			description: summary ? `${summary.totalMessages} total messages` : "No data"
		},
		stats: stats
			? {
					...stats,
					dailyActivity: filteredActivity
				}
			: null,
		summary
	};
};
