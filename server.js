/**
 * Production server with WebSocket support
 *
 * This file wraps the SvelteKit handler and adds WebSocket support
 * for real-time Claude session communication.
 *
 * Usage: node server.js (after running npm run build)
 */

import express from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import { handler } from "./build/handler.js";

const app = express();
const server = createServer(app);

// WebSocket server on /ws path
const wss = new WebSocketServer({ server, path: "/ws" });

// Dynamically import the handler and session manager since they use TypeScript path aliases
const { handleWebSocketConnection } = await import("./build/server/lib/server/websocket-handler.js");
const { sessionManager } = await import("./build/server/lib/server/session-manager.js");

wss.on("connection", handleWebSocketConnection);
wss.on("error", (error) => {
	console.error("[WebSocket] Server error:", error);
});

console.log("[WebSocket] Production WebSocket server ready on /ws");

// SvelteKit handler for all other requests
app.use(handler);

// Graceful shutdown
const shutdown = async () => {
	console.log("Shutting down...");
	await sessionManager.shutdown();
	wss.close();
	server.close(() => {
		console.log("Server closed");
		process.exit(0);
	});
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
	console.log(`Server running on http://localhost:${PORT}`);
});
