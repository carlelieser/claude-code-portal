// ============================================================================
// Project Types
// ============================================================================

export interface Project {
	id: string;
	name: string;
	originalPath: string;
	sessionsCount: number;
	lastModified: Date;
	totalSize: number;
}

export interface ProjectSession {
	id: string;
	filename: string;
	size: number;
	lastModified: Date;
	isAgent: boolean;
}

// ============================================================================
// Conversation Types
// ============================================================================

export interface TextContent {
	type: "text";
	text: string;
}

export interface ToolUseContent {
	type: "tool_use";
	id: string;
	name: string;
	input: Record<string, unknown>;
}

export interface ToolResultContent {
	type: "tool_result";
	tool_use_id: string;
	content: string | unknown[];
}

export type MessageContent = TextContent | ToolUseContent | ToolResultContent;

export interface TokenUsage {
	input_tokens: number;
	output_tokens: number;
	cache_creation_input_tokens?: number;
	cache_read_input_tokens?: number;
	service_tier?: string;
}

export interface UserMessagePayload {
	role: "user";
	content: string | MessageContent[];
}

export interface AssistantMessagePayload {
	role: "assistant";
	type?: "message";
	id?: string;
	model: string;
	content: MessageContent[];
	stop_reason?: string | null;
	stop_sequence?: string | null;
	usage?: TokenUsage;
}

export interface ConversationMessage {
	type: "user" | "assistant";
	uuid: string;
	parentUuid: string | null;
	sessionId: string;
	agentId?: string;
	cwd: string;
	gitBranch?: string;
	version: string;
	userType?: string;
	isSidechain?: boolean;
	requestId?: string;
	timestamp: string;
	message: UserMessagePayload | AssistantMessagePayload;
}

export interface Conversation {
	sessionId: string;
	projectId: string;
	messages: ConversationMessage[];
	metadata: {
		messageCount: number;
		firstMessageAt: Date | null;
		lastMessageAt: Date | null;
		models: string[];
		totalInputTokens: number;
		totalOutputTokens: number;
	};
}

// ============================================================================
// Global History Types
// ============================================================================

export interface HistoryEntry {
	display: string;
	pastedContents?: Record<string, unknown>;
	timestamp: number;
	project?: string;
}

export interface GlobalHistory {
	entries: HistoryEntry[];
	totalCount: number;
}

// ============================================================================
// Settings Types
// ============================================================================

export interface StatusLineConfig {
	type: "command" | "string";
	command?: string;
	value?: string;
}

export interface ClaudeSettings {
	permissions?: {
		allow?: string[];
		deny?: string[];
	};
	statusLine?: StatusLineConfig;
	enabledPlugins?: Record<string, boolean>;
	[key: string]: unknown;
}

// ============================================================================
// Activity Stats Types
// ============================================================================

export interface DailyActivity {
	date: string;
	messageCount: number;
	sessionCount: number;
	toolCallCount: number;
}

export interface ActivityStats {
	version: number;
	lastComputedDate: string;
	dailyActivity: DailyActivity[];
}

// ============================================================================
// Todo Types
// ============================================================================

export type TodoStatus = "pending" | "in_progress" | "completed";

export interface TodoItem {
	content: string;
	status: TodoStatus;
	activeForm: string;
}

export interface TodoList {
	id: string;
	items: TodoItem[];
	lastModified: Date;
}

// ============================================================================
// Plan Types (STARK)
// ============================================================================

export interface Plan {
	id: string;
	filename: string;
	title: string;
	content: string;
	lastModified: Date;
	size: number;
}

// ============================================================================
// Agent Definition Types
// ============================================================================

export interface AgentDefinition {
	id: string;
	filename: string;
	name: string;
	description: string;
	model?: string;
	color?: string;
	allowedTools?: string[];
	systemPrompt: string;
	examples?: string[];
	lastModified: Date;
}

// ============================================================================
// Debug Log Types
// ============================================================================

export interface DebugLogEntry {
	level: string;
	message: string;
	timestamp?: string;
	raw: string;
}

export interface DebugLog {
	id: string;
	entries: DebugLogEntry[];
	size: number;
	lastModified: Date;
}

// ============================================================================
// File History Types
// ============================================================================

export interface FileSnapshot {
	filename: string;
	version: number;
	path: string;
	size: number;
}

export interface FileHistoryEntry {
	sessionId: string;
	snapshots: FileSnapshot[];
	lastModified: Date;
}
