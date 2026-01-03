import fs from "fs-extra";
import path from "path";
import os from "os";

interface SlugMapping {
	slug: string;
	dirName: string;
	name: string;
	createdAt: string;
}

interface SlugStore {
	version: number;
	mappings: SlugMapping[];
}

const DATA_DIR = path.join(os.homedir(), ".claude-code-portal");
const SLUGS_FILE = path.join(DATA_DIR, "slugs.json");

/**
 * Generates a URL-safe slug from a string
 */
function generateSlug(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 50);
}

/**
 * Loads the slug store from disk
 */
async function loadStore(): Promise<SlugStore> {
	await fs.ensureDir(DATA_DIR);

	if (await fs.pathExists(SLUGS_FILE)) {
		try {
			const data = await fs.readJson(SLUGS_FILE);
			return data as SlugStore;
		} catch {
			return { version: 1, mappings: [] };
		}
	}

	return { version: 1, mappings: [] };
}

/**
 * Saves the slug store to disk
 */
async function saveStore(store: SlugStore): Promise<void> {
	await fs.ensureDir(DATA_DIR);
	await fs.writeJson(SLUGS_FILE, store, { spaces: 2 });
}

/**
 * Gets or creates a slug for a project directory
 */
export async function getOrCreateSlug(dirName: string, projectName: string): Promise<string> {
	const store = await loadStore();

	// Check if mapping already exists
	const existing = store.mappings.find((m) => m.dirName === dirName);
	if (existing) {
		return existing.slug;
	}

	// Generate base slug from project name
	let baseSlug = generateSlug(projectName);
	if (!baseSlug) {
		baseSlug = "project";
	}

	// Find unique slug
	let slug = baseSlug;
	let counter = 1;
	while (store.mappings.some((m) => m.slug === slug)) {
		counter++;
		slug = `${baseSlug}-${counter}`;
	}

	// Save new mapping
	store.mappings.push({
		slug,
		dirName,
		name: projectName,
		createdAt: new Date().toISOString(),
	});

	await saveStore(store);

	return slug;
}

/**
 * Gets the directory name for a slug
 */
export async function getDirNameFromSlug(slug: string): Promise<string | null> {
	const store = await loadStore();
	const mapping = store.mappings.find((m) => m.slug === slug);
	return mapping?.dirName ?? null;
}

/**
 * Gets the slug for a directory name
 */
export async function getSlugFromDirName(dirName: string): Promise<string | null> {
	const store = await loadStore();
	const mapping = store.mappings.find((m) => m.dirName === dirName);
	return mapping?.slug ?? null;
}

/**
 * Removes orphaned mappings (directories that no longer exist)
 */
export async function cleanupOrphanedMappings(existingDirNames: string[]): Promise<void> {
	const store = await loadStore();
	const existingSet = new Set(existingDirNames);

	const originalCount = store.mappings.length;
	store.mappings = store.mappings.filter((m) => existingSet.has(m.dirName));

	if (store.mappings.length !== originalCount) {
		await saveStore(store);
	}
}

/**
 * Gets all mappings
 */
export async function getAllMappings(): Promise<SlugMapping[]> {
	const store = await loadStore();
	return store.mappings;
}
