import type { ConversationMessage } from "$lib/server/types";
import type { ClientMessage, ServerMessage } from "$lib/shared/ws-protocol";

// ============================================================================
// Types
// ============================================================================

export type ConnectionState = "connecting" | "connected" | "disconnected" | "error";
export type SessionStatus = "idle" | "running" | "error";

// ============================================================================
// Chat Session Store
// ============================================================================

export function createChatSession(sessionId: string, projectId: string) {
	// Reactive state using Svelte 5 runes
	let connectionState = $state<ConnectionState>("disconnected");
	let sessionStatus = $state<SessionStatus>("idle");
	let messages = $state<ConversationMessage[]>([]);
	let streamingContent = $state<string>("");
	let isStreaming = $state(false);
	let error = $state<string | null>(null);
	let timeoutWarning = $state(false);

	let ws: WebSocket | null = null;
	let reconnectAttempts = 0;
	let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
	const MAX_RECONNECT_ATTEMPTS = 5;
	const RECONNECT_DELAY_MS = 1000;

	/**
	 * Connects to the WebSocket server
	 */
	function connect() {
		// Guard against SSR or missing WebSocket
		if (typeof window === "undefined" || typeof WebSocket === "undefined") {
			console.warn("[ChatSession] WebSocket not available");
			return;
		}

		if (ws?.readyState === WebSocket.OPEN || ws?.readyState === WebSocket.CONNECTING) {
			return;
		}

		connectionState = "connecting";
		error = null;

		try {
			const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
			const url = `${protocol}//${window.location.host}/ws?sessionId=${sessionId}&projectId=${projectId}`;

			console.log("[ChatSession] Connecting to", url);
			ws = new WebSocket(url);

			ws.onopen = () => {
				console.log("[ChatSession] Connected");
				connectionState = "connected";
				reconnectAttempts = 0;
				error = null;
				timeoutWarning = false;
			};

			ws.onmessage = (event) => {
				try {
					const message: ServerMessage = JSON.parse(event.data);
					handleServerMessage(message);
				} catch (err) {
					console.error("[ChatSession] Failed to parse message:", err);
				}
			};

			ws.onclose = (event) => {
				console.log("[ChatSession] Disconnected:", event.code, event.reason);
				connectionState = "disconnected";
				ws = null;

				// Don't reconnect if closed normally or if max attempts reached
				if (event.code !== 1000 && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
					attemptReconnect();
				}
			};

			ws.onerror = () => {
				console.error("[ChatSession] WebSocket error");
				connectionState = "error";
				error = "WebSocket connection error";
			};
		} catch (err) {
			console.error("[ChatSession] Failed to create WebSocket:", err);
			connectionState = "error";
			error = "Failed to create WebSocket connection";
		}
	}

	/**
	 * Handles messages from the server
	 */
	function handleServerMessage(message: ServerMessage) {
		switch (message.type) {
			case "connected":
				// Connected - messages already loaded from server, no need to restore
				break;

			case "session_restored":
				// Only use restored messages if we don't have any
				if (messages.length === 0) {
					messages = message.messages;
				}
				break;

			case "session_status":
				sessionStatus = message.status;
				break;

			case "stream_start":
				isStreaming = true;
				streamingContent = "";
				break;

			case "stream":
				streamingContent += message.content;
				break;

			case "stream_end":
				isStreaming = false;
				break;

			case "message_complete":
				// Append new messages
				messages = [...messages, ...message.messages];
				streamingContent = "";
				break;

			case "process_exit":
				sessionStatus = "idle";
				isStreaming = false;
				break;

			case "error":
				error = message.error;
				isStreaming = false;
				sessionStatus = "error";
				break;

			case "session_timeout":
				timeoutWarning = true;
				break;

			case "pong":
				// Heartbeat response
				break;
		}
	}

	/**
	 * Sends a message to the server
	 */
	function send(message: ClientMessage) {
		if (ws?.readyState === WebSocket.OPEN) {
			ws.send(JSON.stringify(message));
		}
	}

	/**
	 * Sends a chat message
	 */
	function sendMessage(content: string) {
		if (!content.trim() || isStreaming) return;

		const requestId = crypto.randomUUID();
		error = null;
		timeoutWarning = false;

		send({
			type: "send_message",
			content: content.trim(),
			requestId
		});
	}

	/**
	 * Cancels the current operation
	 */
	function cancel() {
		send({ type: "cancel" });
	}

	/**
	 * Disconnects from the WebSocket server
	 */
	function disconnect() {
		if (reconnectTimeout) {
			clearTimeout(reconnectTimeout);
			reconnectTimeout = null;
		}

		if (ws) {
			ws.close(1000, "User disconnected");
			ws = null;
		}

		connectionState = "disconnected";
	}

	/**
	 * Attempts to reconnect with exponential backoff
	 */
	function attemptReconnect() {
		if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
			error = "Failed to reconnect after multiple attempts";
			connectionState = "error";
			return;
		}

		reconnectAttempts++;
		const delay = RECONNECT_DELAY_MS * Math.pow(2, reconnectAttempts - 1);

		console.log(`[ChatSession] Reconnecting in ${delay}ms (attempt ${reconnectAttempts})`);

		reconnectTimeout = setTimeout(() => {
			connect();
		}, delay);
	}

	/**
	 * Sets initial messages (from server-side load)
	 */
	function setInitialMessages(msgs: ConversationMessage[]) {
		messages = msgs;
	}

	/**
	 * Clears the error state
	 */
	function clearError() {
		error = null;
	}

	// Return reactive getters and methods
	return {
		get connectionState() {
			return connectionState;
		},
		get sessionStatus() {
			return sessionStatus;
		},
		get messages() {
			return messages;
		},
		get streamingContent() {
			return streamingContent;
		},
		get isStreaming() {
			return isStreaming;
		},
		get error() {
			return error;
		},
		get timeoutWarning() {
			return timeoutWarning;
		},

		connect,
		disconnect,
		sendMessage,
		cancel,
		setInitialMessages,
		clearError
	};
}

export type ChatSession = ReturnType<typeof createChatSession>;
