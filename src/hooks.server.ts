import type { Handle } from "@sveltejs/kit";
import { Claude } from "$lib/server/claude";

const claude = new Claude();

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.claude = claude;
	return resolve(event);
};
