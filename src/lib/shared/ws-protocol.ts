import type { ConversationMessage } from "../server/types.js";

// ============================================================================
// Client to Server Messages
// ============================================================================

export interface SendMessagePayload {
	type: "send_message";
	content: string;
	requestId: string;
}

export interface CancelPayload {
	type: "cancel";
	requestId?: string;
}

export interface PingPayload {
	type: "ping";
}

export interface ResumeSessionPayload {
	type: "resume_session";
}

export type ClientMessage =
	| SendMessagePayload
	| CancelPayload
	| PingPayload
	| ResumeSessionPayload;

// ============================================================================
// Server to Client Messages
// ============================================================================

export interface ConnectedPayload {
	type: "connected";
	sessionId: string;
	timestamp: number;
}

export interface StreamPayload {
	type: "stream";
	content: string;
	timestamp: number;
}

export interface StreamStartPayload {
	type: "stream_start";
	requestId: string;
	timestamp: number;
}

export interface StreamEndPayload {
	type: "stream_end";
	requestId: string;
	timestamp: number;
}

export interface MessageCompletePayload {
	type: "message_complete";
	requestId: string;
	messages: ConversationMessage[];
	timestamp: number;
}

export interface ProcessExitPayload {
	type: "process_exit";
	code: number | null;
	timestamp: number;
}

export interface ErrorPayload {
	type: "error";
	error: string;
	code?: string;
	timestamp: number;
}

export interface SessionTimeoutPayload {
	type: "session_timeout";
	timestamp: number;
}

export interface SessionRestoredPayload {
	type: "session_restored";
	messages: ConversationMessage[];
	timestamp: number;
}

export interface PongPayload {
	type: "pong";
	timestamp: number;
}

export interface SessionStatusPayload {
	type: "session_status";
	status: "idle" | "running" | "error";
	timestamp: number;
}

export type ServerMessage =
	| ConnectedPayload
	| StreamPayload
	| StreamStartPayload
	| StreamEndPayload
	| MessageCompletePayload
	| ProcessExitPayload
	| ErrorPayload
	| SessionTimeoutPayload
	| SessionRestoredPayload
	| PongPayload
	| SessionStatusPayload;

// ============================================================================
// Utility Functions
// ============================================================================

export function parseClientMessage(data: string | Buffer): ClientMessage {
	const str = typeof data === "string" ? data : data.toString();
	return JSON.parse(str) as ClientMessage;
}

export function serializeServerMessage(message: ServerMessage): string {
	return JSON.stringify(message);
}
