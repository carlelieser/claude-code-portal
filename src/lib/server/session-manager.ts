import type { IPty } from "node-pty";
import * as pty from "node-pty";
import type { WebSocket } from "ws";
import type { ConversationMessage } from "./types.js";
import type { ServerMessage } from "../shared/ws-protocol.js";
import { serializeServerMessage } from "../shared/ws-protocol.js";
import { getDirNameFromSlug } from "./slugs.js";
import path from "node:path";
import os from "node:os";
import fs from "fs-extra";
import { createInterface } from "node:readline";

// ============================================================================
// Types
// ============================================================================

export type SessionStatus = "idle" | "running" | "error";

export interface ActiveSession {
	sessionId: string;
	projectSlug: string;
	projectPath: string;
	pty: IPty | null;
	clients: Set<WebSocket>;
	lastActivity: number;
	status: SessionStatus;
	timeoutHandle: ReturnType<typeof setTimeout> | null;
	warningHandle: ReturnType<typeof setTimeout> | null;
	currentRequestId: string | null;
	responseDebounce: ReturnType<typeof setTimeout> | null;
}

// ============================================================================
// Session Manager
// ============================================================================

class SessionManager {
	private sessions: Map<string, ActiveSession> = new Map();
	private readonly TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
	private readonly WARNING_BEFORE_MS = 60 * 1000; // 1 minute before timeout
	private readonly projectsPath: string;

	constructor() {
		this.projectsPath = path.join(os.homedir(), ".claude", "projects");
	}

	/**
	 * Gets a unique key for a session
	 */
	private getSessionKey(projectSlug: string, sessionId: string): string {
		return `${projectSlug}:${sessionId}`;
	}

	/**
	 * Decodes the encoded project directory name back to the original path
	 */
	private async decodeProjectPath(encodedName: string): Promise<string> {
		const segments = encodedName.replace(/^-/, "").split("-");
		const result = await this.findValidPath("/", segments);
		return result || "/" + segments.join("/");
	}

	/**
	 * Recursively finds a valid filesystem path
	 */
	private async findValidPath(currentPath: string, remainingSegments: string[]): Promise<string | null> {
		if (remainingSegments.length === 0) {
			return currentPath;
		}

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
				// Path doesn't exist
			}
		}

		return null;
	}

	/**
	 * Gets or creates an active session
	 */
	async getOrCreateSession(projectSlug: string, sessionId: string): Promise<ActiveSession> {
		const key = this.getSessionKey(projectSlug, sessionId);
		let session = this.sessions.get(key);

		if (session) {
			// Cancel any pending timeout
			this.cancelTimeout(session);
			session.lastActivity = Date.now();
			return session;
		}

		// Resolve project path
		const dirName = await getDirNameFromSlug(projectSlug);
		if (!dirName) {
			throw new Error("Project not found");
		}

		const projectPath = await this.decodeProjectPath(dirName);
		const pathExists = await fs.pathExists(projectPath);
		if (!pathExists) {
			throw new Error(`Project directory not found: ${projectPath}`);
		}

		// Verify session file exists
		const sessionFile = path.join(this.projectsPath, dirName, `${sessionId}.jsonl`);
		const sessionExists = await fs.pathExists(sessionFile);
		if (!sessionExists) {
			throw new Error("Session not found");
		}

		session = {
			sessionId,
			projectSlug,
			projectPath,
			pty: null,
			clients: new Set(),
			lastActivity: Date.now(),
			status: "idle",
			timeoutHandle: null,
			warningHandle: null,
			currentRequestId: null,
			responseDebounce: null
		};

		this.sessions.set(key, session);
		console.log(`[SessionManager] Created session: ${key}`);

		// Spawn the persistent Claude PTY process
		await this.spawnClaudePty(session);

		return session;
	}

	/**
	 * Spawns a persistent Claude PTY process for the session
	 */
	private async spawnClaudePty(session: ActiveSession): Promise<void> {
		console.log(`[SessionManager] Spawning Claude PTY for session: ${session.sessionId}`);

		try {
			const claudePty = pty.spawn("claude", ["-r", session.sessionId], {
				name: "xterm-256color",
				cols: 120,
				rows: 30,
				cwd: session.projectPath,
				env: { ...process.env, FORCE_COLOR: "1" }
			});

			session.pty = claudePty;

			claudePty.onData((data: string) => {
				session.lastActivity = Date.now();
				const cleanData = this.stripAnsi(data);

				this.broadcast(session, {
					type: "stream",
					content: cleanData,
					timestamp: Date.now()
				});

				// Debounce: if no output for 500ms, assume response is complete
				if (session.status === "running") {
					if (session.responseDebounce) {
						clearTimeout(session.responseDebounce);
					}
					session.responseDebounce = setTimeout(() => {
						this.markResponseComplete(session);
					}, 500);
				}
			});

			claudePty.onExit(({ exitCode, signal }) => {
				console.log(`[SessionManager] Claude PTY exited: code=${exitCode}, signal=${signal}`);
				session.pty = null;
				session.status = "idle";

				this.broadcast(session, {
					type: "process_exit",
					code: exitCode,
					timestamp: Date.now()
				});
			});

		} catch (error) {
			console.error(`[SessionManager] Failed to spawn Claude PTY:`, error);
			session.status = "error";
			throw error;
		}
	}

	/**
	 * Marks a response as complete (called by debounce)
	 */
	private markResponseComplete(session: ActiveSession): void {
		if (session.status !== "running") return;

		session.status = "idle";
		session.responseDebounce = null;

		this.broadcast(session, {
			type: "stream_end",
			requestId: session.currentRequestId || "",
			timestamp: Date.now()
		});

		this.broadcast(session, {
			type: "session_status",
			status: "idle",
			timestamp: Date.now()
		});

		session.currentRequestId = null;
	}

	/**
	 * Strips ANSI escape codes from text
	 */
	private stripAnsi(text: string): string {
		// eslint-disable-next-line no-control-regex
		return text.replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, "");
	}

	/**
	 * Attaches a WebSocket client to a session
	 */
	attachClient(session: ActiveSession, ws: WebSocket): void {
		session.clients.add(ws);
		session.lastActivity = Date.now();
		this.cancelTimeout(session);
		console.log(`[SessionManager] Client attached to ${session.sessionId}, total clients: ${session.clients.size}`);
	}

	/**
	 * Detaches a WebSocket client from a session
	 */
	detachClient(session: ActiveSession, ws: WebSocket): void {
		session.clients.delete(ws);
		console.log(`[SessionManager] Client detached from ${session.sessionId}, remaining clients: ${session.clients.size}`);

		if (session.clients.size === 0) {
			this.startTimeout(session);
		}
	}

	/**
	 * Broadcasts a message to all clients in a session
	 */
	broadcast(session: ActiveSession, message: ServerMessage): void {
		const data = serializeServerMessage(message);
		for (const client of session.clients) {
			if (client.readyState === 1) { // WebSocket.OPEN = 1
				client.send(data);
			}
		}
	}

	/**
	 * Sends a message to the Claude PTY process
	 */
	async sendMessage(session: ActiveSession, content: string, requestId: string): Promise<void> {
		session.lastActivity = Date.now();
		session.currentRequestId = requestId;

		if (!session.pty) {
			await this.spawnClaudePty(session);
		}

		if (!session.pty) {
			throw new Error("Claude PTY process is not running");
		}

		session.status = "running";

		this.broadcast(session, {
			type: "stream_start",
			requestId,
			timestamp: Date.now()
		});

		this.broadcast(session, {
			type: "session_status",
			status: "running",
			timestamp: Date.now()
		});

		session.pty.write(content + "\r");
	}

	/**
	 * Cancels the current operation in a session
	 */
	cancelOperation(session: ActiveSession): void {
		if (session.pty && session.status === "running") {
			console.log(`[SessionManager] Cancelling operation in ${session.sessionId}`);
			session.pty.write("\x03");
			session.status = "idle";
			session.currentRequestId = null;

			if (session.responseDebounce) {
				clearTimeout(session.responseDebounce);
				session.responseDebounce = null;
			}

			this.broadcast(session, {
				type: "session_status",
				status: "idle",
				timestamp: Date.now()
			});
		}
	}

	/**
	 * Gets new messages from the conversation file
	 */
	private async getNewMessages(session: ActiveSession): Promise<ConversationMessage[]> {
		const dirName = await getDirNameFromSlug(session.projectSlug);
		if (!dirName) return [];

		const filePath = path.join(this.projectsPath, dirName, `${session.sessionId}.jsonl`);
		const exists = await fs.pathExists(filePath);
		if (!exists) return [];

		const messages: ConversationMessage[] = [];
		const fileStream = fs.createReadStream(filePath);
		const rl = createInterface({
			input: fileStream,
			crlfDelay: Infinity
		});

		for await (const line of rl) {
			if (line.trim()) {
				try {
					const entry = JSON.parse(line);
					if (entry.type === "user" || entry.type === "assistant") {
						messages.push(entry as ConversationMessage);
					}
				} catch {
					// Skip malformed lines
				}
			}
		}

		// Return only the last 2 messages (the user message and assistant response)
		return messages.slice(-2);
	}

	/**
	 * Gets all messages for session restoration
	 */
	async getAllMessages(session: ActiveSession): Promise<ConversationMessage[]> {
		const dirName = await getDirNameFromSlug(session.projectSlug);
		if (!dirName) return [];

		const filePath = path.join(this.projectsPath, dirName, `${session.sessionId}.jsonl`);
		const exists = await fs.pathExists(filePath);
		if (!exists) return [];

		const messages: ConversationMessage[] = [];
		const fileStream = fs.createReadStream(filePath);
		const rl = createInterface({
			input: fileStream,
			crlfDelay: Infinity
		});

		for await (const line of rl) {
			if (line.trim()) {
				try {
					const entry = JSON.parse(line);
					if (entry.type === "user" || entry.type === "assistant") {
						messages.push(entry as ConversationMessage);
					}
				} catch {
					// Skip malformed lines
				}
			}
		}

		return messages;
	}

	/**
	 * Starts the timeout timer for a session
	 */
	private startTimeout(session: ActiveSession): void {
		this.cancelTimeout(session);

		console.log(`[SessionManager] Starting timeout for ${session.sessionId}`);

		// Warning 1 minute before timeout
		session.warningHandle = setTimeout(() => {
			this.broadcast(session, {
				type: "session_timeout",
				timestamp: Date.now()
			});
		}, this.TIMEOUT_MS - this.WARNING_BEFORE_MS);

		// Actual timeout
		session.timeoutHandle = setTimeout(() => {
			this.terminateSession(session);
		}, this.TIMEOUT_MS);
	}

	/**
	 * Cancels pending timeout timers
	 */
	private cancelTimeout(session: ActiveSession): void {
		if (session.timeoutHandle) {
			clearTimeout(session.timeoutHandle);
			session.timeoutHandle = null;
		}
		if (session.warningHandle) {
			clearTimeout(session.warningHandle);
			session.warningHandle = null;
		}
	}

	/**
	 * Terminates a session
	 */
	terminateSession(session: ActiveSession): void {
		const key = this.getSessionKey(session.projectSlug, session.sessionId);
		console.log(`[SessionManager] Terminating session: ${key}`);

		this.cancelTimeout(session);

		if (session.responseDebounce) {
			clearTimeout(session.responseDebounce);
			session.responseDebounce = null;
		}

		if (session.pty) {
			session.pty.kill();
			session.pty = null;
		}

		for (const client of session.clients) {
			client.close(1000, "Session terminated");
		}
		session.clients.clear();

		this.sessions.delete(key);
	}

	/**
	 * Gets a session by key
	 */
	getSession(projectSlug: string, sessionId: string): ActiveSession | undefined {
		return this.sessions.get(this.getSessionKey(projectSlug, sessionId));
	}

	/**
	 * Gets count of active sessions
	 */
	getActiveSessionCount(): number {
		return this.sessions.size;
	}

	/**
	 * Shuts down all sessions gracefully
	 */
	async shutdown(): Promise<void> {
		console.log(`[SessionManager] Shutting down ${this.sessions.size} sessions`);
		for (const session of this.sessions.values()) {
			this.terminateSession(session);
		}
	}
}

// Export singleton instance
export const sessionManager = new SessionManager();
