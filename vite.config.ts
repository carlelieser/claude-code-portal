import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin, type ViteDevServer } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { sveltekit } from '@sveltejs/kit/vite';
import { WebSocketServer, type WebSocket } from 'ws';
import type { IncomingMessage } from 'http';

/**
 * Vite plugin that adds WebSocket support to the development server
 * Uses noServer mode to avoid interfering with Vite's HMR WebSocket
 */
function websocketPlugin(): Plugin {
	return {
		name: 'websocket-plugin',
		configureServer(server: ViteDevServer) {
			// Create WebSocket server in noServer mode to avoid conflicts with Vite HMR
			const wss = new WebSocketServer({ noServer: true });

			// Manually handle upgrade requests only for /ws path
			server.httpServer?.on('upgrade', (req, socket, head) => {
				const url = new URL(req.url || '', `http://${req.headers.host}`);

				// Only handle /ws path, let Vite handle everything else (like HMR)
				if (url.pathname === '/ws') {
					wss.handleUpgrade(req, socket, head, async (ws) => {
						try {
							const { handleWebSocketConnection } = await import('./src/lib/server/websocket-handler.js');
							handleWebSocketConnection(ws, req);
						} catch (error) {
							console.error('[WebSocket Plugin] Failed to load handler:', error);
							ws.close(1011, 'Internal server error');
						}
					});
				}
				// Don't call socket.destroy() for other paths - let Vite handle them
			});

			wss.on('error', (error) => {
				console.error('[WebSocket Plugin] Server error:', error);
			});

			console.log('[WebSocket Plugin] Development WebSocket server ready on /ws');

			// Cleanup on server close
			server.httpServer?.on('close', () => {
				wss.close();
			});
		}
	};
}

export default defineConfig({
	plugins: [tailwindcss(), sveltekit(), websocketPlugin()],

	ssr: {
		// node-pty is a native module that cannot be bundled
		external: ['node-pty']
	},

	test: {
		expect: { requireAssertions: true },

		projects: [
			{
				extends: './vite.config.ts',

				test: {
					name: 'client',

					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},

					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',

				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
