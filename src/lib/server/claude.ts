import fs from "fs-extra";
import path from "node:path";
import os from "node:os";
import { createInterface } from "node:readline";
import type {
	Project,
	ProjectSession,
	ConversationMessage,
	Conversation,
	HistoryEntry,
	GlobalHistory,
	ClaudeSettings,
	ActivityStats,
	TodoItem,
	TodoList,
	Plan,
	AgentDefinition,
	DebugLogEntry,
	DebugLog,
	FileSnapshot,
	FileHistoryEntry,
	AssistantMessagePayload
} from "./types";
import { spawn } from "node:child_process";
import {
	getOrCreateSlug,
	getDirNameFromSlug,
	cleanupOrphanedMappings
} from "./slugs";

export class Claude {
	rootPath: string;
	projectsPath: string;
	historyPath: string;
	settingsPath: string;
	statsPath: string;
	todosPath: string;
	plansPath: string;
	agentsPath: string;
	debugPath: string;
	fileHistoryPath: string;

	constructor() {
		this.rootPath = path.join(os.homedir(), ".claude");
		this.projectsPath = path.join(this.rootPath, "projects");
		this.historyPath = path.join(this.rootPath, "history.jsonl");
		this.settingsPath = path.join(this.rootPath, "settings.json");
		this.statsPath = path.join(this.rootPath, "stats-cache.json");
		this.todosPath = path.join(this.rootPath, "todos");
		this.plansPath = path.join(this.rootPath, "plans");
		this.agentsPath = path.join(this.rootPath, "agents");
		this.debugPath = path.join(this.rootPath, "debug");
		this.fileHistoryPath = path.join(this.rootPath, "file-history");
	}

	/**
	 * Decodes the encoded project directory name back to the original path
	 * Claude encodes paths by replacing "/" with "-", but folder names can also contain "-"
	 * We must validate against the filesystem to find the correct path
	 */
	private async decodeProjectPath(encodedName: string): Promise<string> {
		// Remove leading dash and split into segments
		const segments = encodedName.replace(/^-/, "").split("-");

		// Recursively find the valid path by checking filesystem
		const result = await this.findValidPath("/", segments);
		return result || "/" + segments.join("/"); // Fallback to simple decode if path doesn't exist
	}

	/**
	 * Recursively finds a valid filesystem path by trying different segment combinations
	 */
	private async findValidPath(currentPath: string, remainingSegments: string[]): Promise<string | null> {
		if (remainingSegments.length === 0) {
			return currentPath;
		}

		// Try combining segments from longest to shortest
		for (let i = remainingSegments.length; i >= 1; i--) {
			const candidate = remainingSegments.slice(0, i).join("-");
			const candidatePath = path.join(currentPath, candidate);

			try {
				const exists = await fs.pathExists(candidatePath);
				if (exists) {
					const result = await this.findValidPath(candidatePath, remainingSegments.slice(i));
					if (result !== null) {
						return result;
					}
				}
			} catch {
				// Path doesn't exist, try shorter combination
			}
		}

		return null;
	}

	/**
	 * Extracts a human-readable project name from the decoded path
	 */
	private getProjectNameFromPath(decodedPath: string): string {
		const parts = decodedPath.split("/").filter(Boolean);
		return parts[parts.length - 1] || decodedPath;
	}

	/**
	 * Gets all projects with their metadata by indexing JSONL files
	 */
	async projects(): Promise<Project[]> {
		const exists = await fs.pathExists(this.projectsPath);
		if (!exists) {
			return [];
		}

		// Find all JSONL files and group by parent directory
		const projectMap = new Map<string, { files: string[]; stats: fs.Stats[] }>();

		const entries = await fs.readdir(this.projectsPath, { withFileTypes: true });
		const projectDirs = entries.filter((entry) => entry.isDirectory());

		for (const dir of projectDirs) {
			const projectPath = path.join(this.projectsPath, dir.name);
			const files = await fs.readdir(projectPath);
			const jsonlFiles = files.filter((f) => f.endsWith(".jsonl"));

			// Only include directories that have JSONL files
			if (jsonlFiles.length > 0) {
				const fileStats = await Promise.all(
					jsonlFiles.map((f) => fs.stat(path.join(projectPath, f)))
				);
				projectMap.set(dir.name, { files: jsonlFiles, stats: fileStats });
			}
		}

		// Cleanup orphaned slug mappings
		await cleanupOrphanedMappings(Array.from(projectMap.keys()));

		// Process projects sequentially to avoid race condition in slug creation
		const projects: Project[] = [];
		for (const [dirName, { files, stats }] of projectMap.entries()) {
			const originalPath = await this.decodeProjectPath(dirName);
			const projectName = this.getProjectNameFromPath(originalPath);

			// Get or create a slug for this project (must be sequential to avoid file write races)
			const slug = await getOrCreateSlug(dirName, projectName);

			let lastModified = new Date(0);
			let totalSize = 0;

			for (const stat of stats) {
				totalSize += stat.size;
				if (stat.mtime > lastModified) {
					lastModified = stat.mtime;
				}
			}

			projects.push({
				id: slug,
				name: projectName,
				originalPath,
				sessionsCount: files.length,
				lastModified: lastModified.getTime() === 0 ? new Date() : lastModified,
				totalSize
			});
		}

		// Sort by last modified date, most recent first
		return projects.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
	}

	/**
	 * Gets statistics for a project directory
	 */
	private async getProjectStats(
		projectPath: string
	): Promise<{ sessionsCount: number; lastModified: Date; totalSize: number }> {
		const files = await fs.readdir(projectPath);
		const jsonlFiles = files.filter((f) => f.endsWith(".jsonl"));

		let lastModified = new Date(0);
		let totalSize = 0;

		for (const file of jsonlFiles) {
			const filePath = path.join(projectPath, file);
			const stat = await fs.stat(filePath);
			totalSize += stat.size;
			if (stat.mtime > lastModified) {
				lastModified = stat.mtime;
			}
		}

		return {
			sessionsCount: jsonlFiles.length,
			lastModified: lastModified.getTime() === 0 ? new Date() : lastModified,
			totalSize
		};
	}

	/**
	 * Gets sessions for a specific project (accepts slug)
	 */
	async getProjectSessions(projectSlug: string): Promise<ProjectSession[]> {
		// Resolve slug to directory name
		const dirName = await getDirNameFromSlug(projectSlug);
		if (!dirName) {
			return [];
		}

		const projectPath = path.join(this.projectsPath, dirName);
		const exists = await fs.pathExists(projectPath);

		if (!exists) {
			return [];
		}

		const files = await fs.readdir(projectPath);
		const jsonlFiles = files.filter((f) => f.endsWith(".jsonl"));

		const sessions: ProjectSession[] = await Promise.all(
			jsonlFiles.map(async (file) => {
				const filePath = path.join(projectPath, file);
				const stat = await fs.stat(filePath);
				const isAgent = file.startsWith("agent-");

				return {
					id: path.basename(file, ".jsonl"),
					filename: file,
					size: stat.size,
					lastModified: stat.mtime,
					isAgent
				};
			})
		);

		// Sort by last modified, most recent first
		return sessions.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
	}

	/**
	 * Gets a specific project by slug
	 */
	async getProject(projectSlug: string): Promise<Project | null> {
		// Resolve slug to directory name
		const dirName = await getDirNameFromSlug(projectSlug);
		if (!dirName) {
			return null;
		}

		const projectPath = path.join(this.projectsPath, dirName);
		const exists = await fs.pathExists(projectPath);

		if (!exists) {
			return null;
		}

		const stats = await this.getProjectStats(projectPath);
		const originalPath = await this.decodeProjectPath(dirName);

		return {
			id: projectSlug,
			name: this.getProjectNameFromPath(originalPath),
			originalPath,
			sessionsCount: stats.sessionsCount,
			lastModified: stats.lastModified,
			totalSize: stats.totalSize
		};
	}

	// ============================================================================
	// Conversation Methods
	// ============================================================================

	/**
	 * Reads a JSONL file line by line and parses each line
	 */
	private async readJsonlFile<T>(filePath: string): Promise<T[]> {
		const exists = await fs.pathExists(filePath);
		if (!exists) {
			return [];
		}

		const results: T[] = [];
		const fileStream = fs.createReadStream(filePath);
		const rl = createInterface({
			input: fileStream,
			crlfDelay: Infinity
		});

		for await (const line of rl) {
			if (line.trim()) {
				try {
					results.push(JSON.parse(line) as T);
				} catch {
					// Skip malformed lines
				}
			}
		}

		return results;
	}

	/**
	 * Gets all messages from a conversation session (accepts slug)
	 */
	async getConversation(projectSlug: string, sessionId: string): Promise<Conversation | null> {
		// Resolve slug to directory name
		const dirName = await getDirNameFromSlug(projectSlug);
		if (!dirName) {
			return null;
		}

		const filePath = path.join(this.projectsPath, dirName, `${sessionId}.jsonl`);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const allEntries = await this.readJsonlFile<any>(filePath);

		// Filter to only conversation messages (exclude file-history-snapshot and other types)
		const messages = allEntries.filter(
			(entry): entry is ConversationMessage =>
				entry.type === "user" || entry.type === "assistant"
		);

		if (messages.length === 0) {
			return null;
		}

		// Calculate metadata
		const models = new Set<string>();
		let totalInputTokens = 0;
		let totalOutputTokens = 0;
		let firstMessageAt: Date | null = null;
		let lastMessageAt: Date | null = null;

		for (const msg of messages) {
			const timestamp = new Date(msg.timestamp);

			if (!firstMessageAt || timestamp < firstMessageAt) {
				firstMessageAt = timestamp;
			}
			if (!lastMessageAt || timestamp > lastMessageAt) {
				lastMessageAt = timestamp;
			}

			if (msg.type === "assistant" && msg.message?.role === "assistant") {
				const assistantMsg = msg.message as AssistantMessagePayload;
				if (assistantMsg.model) {
					models.add(assistantMsg.model);
				}
				if (assistantMsg.usage) {
					totalInputTokens += assistantMsg.usage.input_tokens || 0;
					totalOutputTokens += assistantMsg.usage.output_tokens || 0;
				}
			}
		}

		return {
			sessionId,
			projectId: projectSlug,
			messages,
			metadata: {
				messageCount: messages.length,
				firstMessageAt,
				lastMessageAt,
				models: Array.from(models),
				totalInputTokens,
				totalOutputTokens
			}
		};
	}

	/**
	 * Gets messages from a conversation with pagination (accepts slug)
	 */
	async getConversationMessages(
		projectSlug: string,
		sessionId: string,
		options: { offset?: number; limit?: number } = {}
	): Promise<{ messages: ConversationMessage[]; total: number }> {
		// Resolve slug to directory name
		const dirName = await getDirNameFromSlug(projectSlug);
		if (!dirName) {
			return { messages: [], total: 0 };
		}

		const filePath = path.join(this.projectsPath, dirName, `${sessionId}.jsonl`);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const allEntries = await this.readJsonlFile<any>(filePath);

		// Filter to only conversation messages (exclude file-history-snapshot and other types)
		const allMessages = allEntries.filter(
			(entry): entry is ConversationMessage =>
				entry.type === "user" || entry.type === "assistant"
		);

		const offset = options.offset || 0;
		const limit = options.limit || allMessages.length;

		return {
			messages: allMessages.slice(offset, offset + limit),
			total: allMessages.length
		};
	}

	// ============================================================================
	// Global History Methods
	// ============================================================================

	/**
	 * Gets global history entries with pagination
	 */
	async getHistory(options: { offset?: number; limit?: number } = {}): Promise<GlobalHistory> {
		const entries = await this.readJsonlFile<HistoryEntry>(this.historyPath);

		const offset = options.offset || 0;
		const limit = options.limit || 100;

		// Sort by timestamp descending (most recent first)
		entries.sort((a, b) => b.timestamp - a.timestamp);

		return {
			entries: entries.slice(offset, offset + limit),
			totalCount: entries.length
		};
	}

	/**
	 * Searches history entries by display text
	 */
	async searchHistory(query: string, options: { limit?: number } = {}): Promise<HistoryEntry[]> {
		const entries = await this.readJsonlFile<HistoryEntry>(this.historyPath);
		const limit = options.limit || 50;
		const lowerQuery = query.toLowerCase();

		return entries
			.filter((entry) => entry.display.toLowerCase().includes(lowerQuery))
			.sort((a, b) => b.timestamp - a.timestamp)
			.slice(0, limit);
	}

	// ============================================================================
	// Settings Methods
	// ============================================================================

	/**
	 * Gets Claude settings
	 */
	async getSettings(): Promise<ClaudeSettings | null> {
		const exists = await fs.pathExists(this.settingsPath);
		if (!exists) {
			return null;
		}

		try {
			return await fs.readJson(this.settingsPath);
		} catch {
			return null;
		}
	}

	// ============================================================================
	// Activity Stats Methods
	// ============================================================================

	/**
	 * Gets activity statistics
	 */
	async getActivityStats(): Promise<ActivityStats | null> {
		const exists = await fs.pathExists(this.statsPath);
		if (!exists) {
			return null;
		}

		try {
			return await fs.readJson(this.statsPath);
		} catch {
			return null;
		}
	}

	/**
	 * Gets activity for a specific date range
	 */
	async getActivityRange(
		startDate: string,
		endDate: string
	): Promise<{ date: string; messageCount: number; sessionCount: number; toolCallCount: number }[]> {
		const stats = await this.getActivityStats();
		if (!stats) {
			return [];
		}

		const start = new Date(startDate);
		const end = new Date(endDate);

		return stats.dailyActivity.filter((day) => {
			const date = new Date(day.date);
			return date >= start && date <= end;
		});
	}

	/**
	 * Gets summary statistics
	 */
	async getActivitySummary(): Promise<{
		totalMessages: number;
		totalSessions: number;
		totalToolCalls: number;
		activeDays: number;
		averageMessagesPerDay: number;
	} | null> {
		const stats = await this.getActivityStats();
		if (!stats || !stats.dailyActivity.length) {
			return null;
		}

		const totals = stats.dailyActivity.reduce(
			(acc, day) => ({
				totalMessages: acc.totalMessages + day.messageCount,
				totalSessions: acc.totalSessions + day.sessionCount,
				totalToolCalls: acc.totalToolCalls + day.toolCallCount
			}),
			{ totalMessages: 0, totalSessions: 0, totalToolCalls: 0 }
		);

		return {
			...totals,
			activeDays: stats.dailyActivity.length,
			averageMessagesPerDay: Math.round(totals.totalMessages / stats.dailyActivity.length)
		};
	}

	// ============================================================================
	// Todo Methods
	// ============================================================================

	/**
	 * Gets all todo lists
	 */
	async getTodoLists(): Promise<TodoList[]> {
		const exists = await fs.pathExists(this.todosPath);
		if (!exists) {
			return [];
		}

		const entries = await fs.readdir(this.todosPath, { withFileTypes: true });
		const jsonFiles = entries.filter((e) => e.isFile() && e.name.endsWith(".json"));

		const todoLists: TodoList[] = [];

		for (const file of jsonFiles) {
			const filePath = path.join(this.todosPath, file.name);
			try {
				const stat = await fs.stat(filePath);
				const content = await fs.readJson(filePath);

				// Skip empty or invalid files
				if (!Array.isArray(content) || content.length === 0) {
					continue;
				}

				todoLists.push({
					id: path.basename(file.name, ".json"),
					items: content as TodoItem[],
					lastModified: stat.mtime
				});
			} catch {
				// Skip invalid files
			}
		}

		// Sort by last modified
		return todoLists.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
	}

	/**
	 * Gets a specific todo list by ID
	 */
	async getTodoList(todoId: string): Promise<TodoList | null> {
		const filePath = path.join(this.todosPath, `${todoId}.json`);
		const exists = await fs.pathExists(filePath);

		if (!exists) {
			return null;
		}

		try {
			const stat = await fs.stat(filePath);
			const content = await fs.readJson(filePath);

			if (!Array.isArray(content)) {
				return null;
			}

			return {
				id: todoId,
				items: content as TodoItem[],
				lastModified: stat.mtime
			};
		} catch {
			return null;
		}
	}

	/**
	 * Gets all active (non-completed) todos across all lists
	 */
	async getActiveTodos(): Promise<{ listId: string; item: TodoItem }[]> {
		const lists = await this.getTodoLists();
		const activeTodos: { listId: string; item: TodoItem }[] = [];

		for (const list of lists) {
			for (const item of list.items) {
				if (item.status !== "completed") {
					activeTodos.push({ listId: list.id, item });
				}
			}
		}

		return activeTodos;
	}

	// ============================================================================
	// Plan Methods (STARK)
	// ============================================================================

	/**
	 * Gets all plans
	 */
	async getPlans(): Promise<Plan[]> {
		const exists = await fs.pathExists(this.plansPath);
		if (!exists) {
			return [];
		}

		const entries = await fs.readdir(this.plansPath, { withFileTypes: true });
		const mdFiles = entries.filter((e) => e.isFile() && e.name.endsWith(".md"));

		const plans: Plan[] = await Promise.all(
			mdFiles.map(async (file) => {
				const filePath = path.join(this.plansPath, file.name);
				const stat = await fs.stat(filePath);
				const content = await fs.readFile(filePath, "utf-8");

				// Extract title from first heading or filename
				const titleMatch = content.match(/^#\s+(.+)$/m);
				const title = titleMatch ? titleMatch[1] : path.basename(file.name, ".md");

				return {
					id: path.basename(file.name, ".md"),
					filename: file.name,
					title,
					content,
					lastModified: stat.mtime,
					size: stat.size
				};
			})
		);

		// Sort by last modified
		return plans.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
	}

	/**
	 * Gets a specific plan by ID
	 */
	async getPlan(planId: string): Promise<Plan | null> {
		const filePath = path.join(this.plansPath, `${planId}.md`);
		const exists = await fs.pathExists(filePath);

		if (!exists) {
			return null;
		}

		const stat = await fs.stat(filePath);
		const content = await fs.readFile(filePath, "utf-8");

		const titleMatch = content.match(/^#\s+(.+)$/m);
		const title = titleMatch ? titleMatch[1] : planId;

		return {
			id: planId,
			filename: `${planId}.md`,
			title,
			content,
			lastModified: stat.mtime,
			size: stat.size
		};
	}

	/**
	 * Searches plans by content
	 */
	async searchPlans(query: string): Promise<Plan[]> {
		const plans = await this.getPlans();
		const lowerQuery = query.toLowerCase();

		return plans.filter(
			(plan) =>
				plan.title.toLowerCase().includes(lowerQuery) || plan.content.toLowerCase().includes(lowerQuery)
		);
	}

	// ============================================================================
	// Agent Definition Methods
	// ============================================================================

	/**
	 * Parses YAML frontmatter from markdown content
	 */
	private parseYamlFrontmatter(content: string): { frontmatter: Record<string, unknown>; body: string } {
		const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);

		if (!frontmatterMatch) {
			return { frontmatter: {}, body: content };
		}

		const yamlContent = frontmatterMatch[1];
		const body = frontmatterMatch[2];

		// Simple YAML parsing for common fields
		const frontmatter: Record<string, unknown> = {};
		const lines = yamlContent.split("\n");

		let currentKey = "";
		let currentArray: string[] = [];
		let inArray = false;

		for (const line of lines) {
			if (line.startsWith("  - ") && inArray) {
				currentArray.push(line.replace("  - ", "").trim());
			} else if (line.includes(":")) {
				if (inArray && currentKey) {
					frontmatter[currentKey] = currentArray;
					currentArray = [];
					inArray = false;
				}

				const [key, ...valueParts] = line.split(":");
				const value = valueParts.join(":").trim();

				if (value === "") {
					// This might be an array
					currentKey = key.trim();
					inArray = true;
				} else {
					frontmatter[key.trim()] = value.replace(/^["']|["']$/g, "");
				}
			}
		}

		if (inArray && currentKey) {
			frontmatter[currentKey] = currentArray;
		}

		return { frontmatter, body };
	}

	/**
	 * Gets all agent definitions
	 */
	async getAgentDefinitions(): Promise<AgentDefinition[]> {
		const exists = await fs.pathExists(this.agentsPath);
		if (!exists) {
			return [];
		}

		const entries = await fs.readdir(this.agentsPath, { withFileTypes: true });
		const mdFiles = entries.filter((e) => e.isFile() && e.name.endsWith(".md"));

		const agents: AgentDefinition[] = [];

		for (const file of mdFiles) {
			const filePath = path.join(this.agentsPath, file.name);
			try {
				const stat = await fs.stat(filePath);
				const content = await fs.readFile(filePath, "utf-8");
				const { frontmatter, body } = this.parseYamlFrontmatter(content);

				agents.push({
					id: path.basename(file.name, ".md"),
					filename: file.name,
					name: (frontmatter.name as string) || path.basename(file.name, ".md"),
					description: (frontmatter.description as string) || "",
					model: frontmatter.model as string | undefined,
					color: frontmatter.color as string | undefined,
					allowedTools: frontmatter.allowedTools as string[] | undefined,
					systemPrompt: body.trim(),
					examples: frontmatter.examples as string[] | undefined,
					lastModified: stat.mtime
				});
			} catch {
				// Skip invalid files
			}
		}

		return agents.sort((a, b) => a.name.localeCompare(b.name));
	}

	/**
	 * Gets a specific agent definition by ID
	 */
	async getAgentDefinition(agentId: string): Promise<AgentDefinition | null> {
		const filePath = path.join(this.agentsPath, `${agentId}.md`);
		const exists = await fs.pathExists(filePath);

		if (!exists) {
			return null;
		}

		try {
			const stat = await fs.stat(filePath);
			const content = await fs.readFile(filePath, "utf-8");
			const { frontmatter, body } = this.parseYamlFrontmatter(content);

			return {
				id: agentId,
				filename: `${agentId}.md`,
				name: (frontmatter.name as string) || agentId,
				description: (frontmatter.description as string) || "",
				model: frontmatter.model as string | undefined,
				color: frontmatter.color as string | undefined,
				allowedTools: frontmatter.allowedTools as string[] | undefined,
				systemPrompt: body.trim(),
				examples: frontmatter.examples as string[] | undefined,
				lastModified: stat.mtime
			};
		} catch {
			return null;
		}
	}

	/**
	 * Saves an agent definition to file
	 */
	async saveAgentDefinition(
		agentId: string,
		data: {
			name: string;
			description: string;
			model?: string;
			color?: string;
			allowedTools?: string[];
			systemPrompt: string;
		}
	): Promise<void> {
		// Build YAML frontmatter
		let frontmatter = `---\nname: ${data.name}\ndescription: ${data.description}`;

		if (data.model) {
			frontmatter += `\nmodel: ${data.model}`;
		}
		if (data.color) {
			frontmatter += `\ncolor: ${data.color}`;
		}
		if (data.allowedTools && data.allowedTools.length > 0) {
			frontmatter += `\nallowedTools:`;
			for (const tool of data.allowedTools) {
				frontmatter += `\n  - ${tool}`;
			}
		}
		frontmatter += `\n---\n`;

		const content = frontmatter + data.systemPrompt;
		const filePath = path.join(this.agentsPath, `${agentId}.md`);

		await fs.writeFile(filePath, content, "utf-8");
	}

	// ============================================================================
	// Debug Log Methods
	// ============================================================================

	/**
	 * Gets a list of debug log files
	 */
	async getDebugLogList(): Promise<{ id: string; size: number; lastModified: Date }[]> {
		const exists = await fs.pathExists(this.debugPath);
		if (!exists) {
			return [];
		}

		const entries = await fs.readdir(this.debugPath, { withFileTypes: true });
		const files = entries.filter((e) => e.isFile());

		const logs = await Promise.all(
			files.map(async (file) => {
				const filePath = path.join(this.debugPath, file.name);
				const stat = await fs.stat(filePath);

				return {
					id: file.name,
					size: stat.size,
					lastModified: stat.mtime
				};
			})
		);

		return logs.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
	}

	/**
	 * Gets a specific debug log with parsed entries
	 */
	async getDebugLog(logId: string, options: { limit?: number } = {}): Promise<DebugLog | null> {
		const filePath = path.join(this.debugPath, logId);
		const exists = await fs.pathExists(filePath);

		if (!exists) {
			return null;
		}

		const stat = await fs.stat(filePath);
		const content = await fs.readFile(filePath, "utf-8");
		const lines = content.split("\n").filter((l) => l.trim());
		const limit = options.limit || lines.length;

		const entries: DebugLogEntry[] = lines.slice(0, limit).map((line) => {
			// Parse log level from lines like "[DEBUG] message" or "[INFO] message"
			const levelMatch = line.match(/^\[(\w+)\]\s*(.*)$/);

			if (levelMatch) {
				return {
					level: levelMatch[1],
					message: levelMatch[2],
					raw: line
				};
			}

			return {
				level: "INFO",
				message: line,
				raw: line
			};
		});

		return {
			id: logId,
			entries,
			size: stat.size,
			lastModified: stat.mtime
		};
	}

	/**
	 * Searches debug logs for a specific pattern
	 */
	async searchDebugLogs(
		query: string,
		options: { limit?: number } = {}
	): Promise<{ logId: string; matches: DebugLogEntry[] }[]> {
		const logList = await this.getDebugLogList();
		const limit = options.limit || 10;
		const results: { logId: string; matches: DebugLogEntry[] }[] = [];
		const lowerQuery = query.toLowerCase();

		for (const log of logList.slice(0, 50)) {
			// Only search recent logs
			const debugLog = await this.getDebugLog(log.id);
			if (!debugLog) continue;

			const matches = debugLog.entries.filter((entry) => entry.raw.toLowerCase().includes(lowerQuery));

			if (matches.length > 0) {
				results.push({
					logId: log.id,
					matches: matches.slice(0, limit)
				});
			}

			if (results.length >= limit) break;
		}

		return results;
	}

	// ============================================================================
	// File History Methods
	// ============================================================================

	/**
	 * Gets all file history entries (session IDs that have file snapshots)
	 */
	async getFileHistoryList(): Promise<FileHistoryEntry[]> {
		const exists = await fs.pathExists(this.fileHistoryPath);
		if (!exists) {
			return [];
		}

		const entries = await fs.readdir(this.fileHistoryPath, { withFileTypes: true });
		const directories = entries.filter((e) => e.isDirectory());

		const historyEntries: FileHistoryEntry[] = [];

		for (const dir of directories) {
			const dirPath = path.join(this.fileHistoryPath, dir.name);
			try {
				const files = await fs.readdir(dirPath);
				const stat = await fs.stat(dirPath);

				const snapshots: FileSnapshot[] = files.map((file) => {
					// Parse filename format: filename@v1
					const versionMatch = file.match(/^(.+)@v(\d+)$/);
					const filename = versionMatch ? versionMatch[1] : file;
					const version = versionMatch ? parseInt(versionMatch[2], 10) : 1;

					return {
						filename,
						version,
						path: path.join(dirPath, file),
						size: 0 // Would need stat for each file
					};
				});

				if (snapshots.length > 0) {
					historyEntries.push({
						sessionId: dir.name,
						snapshots,
						lastModified: stat.mtime
					});
				}
			} catch {
				// Skip invalid directories
			}
		}

		return historyEntries.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
	}

	/**
	 * Extracts the base session ID from a todo ID
	 * Todo IDs can be: "{session-id}" or "{session-id}-agent-{agent-id}"
	 */
	private extractSessionIdFromTodoId(todoId: string): string {
		// Check if it contains "-agent-" pattern (UUID-agent-UUID format)
		const agentMatch = todoId.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-agent-/i);
		if (agentMatch) {
			return agentMatch[1];
		}
		return todoId;
	}

	/**
	 * Finds the project that contains a specific session ID
	 * Accepts either a raw session ID or a todo ID (which may include agent suffix)
	 */
	async findProjectBySessionId(todoOrSessionId: string): Promise<{ project: Project; session: ProjectSession } | null> {
		const sessionId = this.extractSessionIdFromTodoId(todoOrSessionId);

		const exists = await fs.pathExists(this.projectsPath);
		if (!exists) {
			return null;
		}

		const entries = await fs.readdir(this.projectsPath, { withFileTypes: true });
		const projectDirs = entries.filter((entry) => entry.isDirectory());

		for (const dir of projectDirs) {
			const projectPath = path.join(this.projectsPath, dir.name);
			const sessionFile = path.join(projectPath, `${sessionId}.jsonl`);

			if (await fs.pathExists(sessionFile)) {
				const stat = await fs.stat(sessionFile);
				const originalPath = await this.decodeProjectPath(dir.name);
				const projectName = this.getProjectNameFromPath(originalPath);
				const slug = await getOrCreateSlug(dir.name, projectName);
				const projectStats = await this.getProjectStats(projectPath);

				return {
					project: {
						id: slug,
						name: projectName,
						originalPath,
						sessionsCount: projectStats.sessionsCount,
						lastModified: projectStats.lastModified,
						totalSize: projectStats.totalSize
					},
					session: {
						id: sessionId,
						filename: `${sessionId}.jsonl`,
						size: stat.size,
						lastModified: stat.mtime,
						isAgent: todoOrSessionId.includes("-agent-")
					}
				};
			}
		}

		return null;
	}

	/**
	 * Gets file snapshots for a specific session
	 */
	async getFileHistory(sessionId: string): Promise<FileHistoryEntry | null> {
		const dirPath = path.join(this.fileHistoryPath, sessionId);
		const exists = await fs.pathExists(dirPath);

		if (!exists) {
			return null;
		}

		try {
			const files = await fs.readdir(dirPath);
			const stat = await fs.stat(dirPath);

			const snapshots: FileSnapshot[] = await Promise.all(
				files.map(async (file) => {
					const filePath = path.join(dirPath, file);
					const fileStat = await fs.stat(filePath);

					const versionMatch = file.match(/^(.+)@v(\d+)$/);
					const filename = versionMatch ? versionMatch[1] : file;
					const version = versionMatch ? parseInt(versionMatch[2], 10) : 1;

					return {
						filename,
						version,
						path: filePath,
						size: fileStat.size
					};
				})
			);

			return {
				sessionId,
				snapshots,
				lastModified: stat.mtime
			};
		} catch {
			return null;
		}
	}

	/**
	 * Gets the content of a specific file snapshot
	 */
	async getFileSnapshotContent(sessionId: string, filename: string, version: number = 1): Promise<string | null> {
		const filePath = path.join(this.fileHistoryPath, sessionId, `${filename}@v${version}`);
		const exists = await fs.pathExists(filePath);

		if (!exists) {
			return null;
		}

		try {
			return await fs.readFile(filePath, "utf-8");
		} catch {
			return null;
		}
	}

	// ============================================================================
	// Message Sending Methods
	// ============================================================================

	/**
	 * Sends a message to a conversation by spawning Claude Code CLI
	 * Returns the new messages added to the conversation
	 */
	async sendMessage(
		projectSlug: string,
		sessionId: string,
		content: string
	): Promise<{ newMessages: ConversationMessage[] }> {
		// Resolve slug to directory name
		const dirName = await getDirNameFromSlug(projectSlug);
		if (!dirName) {
			throw new Error("Project not found");
		}

		const filePath = path.join(this.projectsPath, dirName, `${sessionId}.jsonl`);
		const exists = await fs.pathExists(filePath);
		if (!exists) {
			throw new Error("Session not found");
		}

		// Get the project's original path (working directory for Claude Code)
		const originalPath = await this.decodeProjectPath(dirName);

		// Verify the project path exists
		const cwdExists = await fs.pathExists(originalPath);
		if (!cwdExists) {
			throw new Error(`Project directory not found: ${originalPath}`);
		}

		// Get message count before sending
		const beforeConversation = await this.getConversation(projectSlug, sessionId);
		const messageCountBefore = beforeConversation?.messages.length || 0;

		// Spawn Claude Code CLI with --resume flag to continue specific session
		// Use --print mode for non-interactive output
		console.log("[sendMessage] Spawning Claude Code:", {
			cwd: originalPath,
			sessionId,
			content: content.substring(0, 100)
		});

		await new Promise<void>((resolve, reject) => {
			const args = ["-r", sessionId, "-p", content];
			console.log("[sendMessage] Running: claude", args.join(" "));

			const claude = spawn("claude", args, {
				cwd: originalPath,
				stdio: ["pipe", "pipe", "pipe"],
				env: { ...process.env }
			});

			// Close stdin immediately so Claude doesn't wait for input
			claude.stdin.end();

			let stdout = "";
			let stderr = "";

			// Timeout after 5 minutes
			const timeout = setTimeout(() => {
				claude.kill();
				reject(new Error("Claude Code timed out after 5 minutes"));
			}, 5 * 60 * 1000);

			claude.stdout.on("data", (data) => {
				stdout += data.toString();
				console.log("[claude stdout]", data.toString());
			});

			claude.stderr.on("data", (data) => {
				stderr += data.toString();
				console.log("[claude stderr]", data.toString());
			});

			claude.on("close", (code) => {
				clearTimeout(timeout);
				console.log("[sendMessage] Claude Code exited with code:", code);
				if (code === 0) {
					resolve();
				} else {
					reject(new Error(`Claude Code exited with code ${code}: ${stderr || stdout}`));
				}
			});

			claude.on("error", (err) => {
				clearTimeout(timeout);
				console.error("[sendMessage] Failed to spawn:", err);
				reject(new Error(`Failed to spawn Claude Code: ${err.message}`));
			});
		});

		// Get the new messages that were added
		const afterConversation = await this.getConversation(projectSlug, sessionId);
		const messageCountAfter = afterConversation?.messages.length || 0;
		const newMessages = afterConversation?.messages.slice(messageCountBefore) || [];

		console.log("[sendMessage] Messages before:", messageCountBefore, "after:", messageCountAfter, "new:", newMessages.length);

		return { newMessages };
	}
}
