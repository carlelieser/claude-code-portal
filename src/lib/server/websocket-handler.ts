import type { WebSocket } from "ws";
import type { IncomingMessage } from "http";
import { sessionManager } from "./session-manager.js";
import {
	parseClientMessage,
	serializeServerMessage,
	type ClientMessage,
	type ServerMessage
} from "../shared/ws-protocol.js";

/**
 * Sends a message to a WebSocket client
 */
function sendMessage(ws: WebSocket, message: ServerMessage): void {
	if (ws.readyState === 1) { // WebSocket.OPEN = 1
		ws.send(serializeServerMessage(message));
	}
}

/**
 * Handles incoming client messages
 */
async function handleClientMessage(
	ws: WebSocket,
	projectSlug: string,
	sessionId: string,
	message: ClientMessage
): Promise<void> {
	const session = sessionManager.getSession(projectSlug, sessionId);
	if (!session) {
		sendMessage(ws, {
			type: "error",
			error: "Session not found",
			code: "SESSION_NOT_FOUND",
			timestamp: Date.now()
		});
		return;
	}

	switch (message.type) {
		case "send_message":
			try {
				await sessionManager.sendMessage(session, message.content, message.requestId);
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : "Unknown error";
				sendMessage(ws, {
					type: "error",
					error: errorMessage,
					code: "SEND_FAILED",
					timestamp: Date.now()
				});
			}
			break;

		case "cancel":
			sessionManager.cancelOperation(session);
			break;

		case "ping":
			sendMessage(ws, { type: "pong", timestamp: Date.now() });
			break;

		case "resume_session":
			try {
				const messages = await sessionManager.getAllMessages(session);
				sendMessage(ws, {
					type: "session_restored",
					messages,
					timestamp: Date.now()
				});
				sendMessage(ws, {
					type: "session_status",
					status: session.status,
					timestamp: Date.now()
				});
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : "Unknown error";
				sendMessage(ws, {
					type: "error",
					error: errorMessage,
					code: "RESTORE_FAILED",
					timestamp: Date.now()
				});
			}
			break;
	}
}

/**
 * Handles a new WebSocket connection
 */
export async function handleWebSocketConnection(ws: WebSocket, req: IncomingMessage): Promise<void> {
	// Parse URL parameters
	const url = new URL(req.url || "", `http://${req.headers.host}`);
	const sessionId = url.searchParams.get("sessionId");
	const projectId = url.searchParams.get("projectId");

	console.log(`[WebSocket] Connection attempt: sessionId=${sessionId}, projectId=${projectId}`);

	if (!sessionId || !projectId) {
		ws.close(4000, "Missing sessionId or projectId");
		return;
	}

	try {
		// Get or create the session
		const session = await sessionManager.getOrCreateSession(projectId, sessionId);

		// Attach the client
		sessionManager.attachClient(session, ws);

		// Send connected message
		sendMessage(ws, {
			type: "connected",
			sessionId,
			timestamp: Date.now()
		});

		// Send current status
		sendMessage(ws, {
			type: "session_status",
			status: session.status,
			timestamp: Date.now()
		});

		// Handle incoming messages
		ws.on("message", async (data) => {
			try {
				const message = parseClientMessage(data.toString());
				await handleClientMessage(ws, projectId, sessionId, message);
			} catch (error) {
				console.error("[WebSocket] Error handling message:", error);
				const errorMessage = error instanceof Error ? error.message : "Unknown error";
				sendMessage(ws, {
					type: "error",
					error: errorMessage,
					timestamp: Date.now()
				});
			}
		});

		// Handle disconnection
		ws.on("close", () => {
			console.log(`[WebSocket] Client disconnected from session ${sessionId}`);
			sessionManager.detachClient(session, ws);
		});

		// Handle errors
		ws.on("error", (error) => {
			console.error(`[WebSocket] Error on session ${sessionId}:`, error);
			sessionManager.detachClient(session, ws);
		});

	} catch (error) {
		console.error("[WebSocket] Failed to create session:", error);
		const errorMessage = error instanceof Error ? error.message : "Unknown error";
		sendMessage(ws, {
			type: "error",
			error: errorMessage,
			code: "SESSION_CREATE_FAILED",
			timestamp: Date.now()
		});
		ws.close(4001, errorMessage);
	}
}
