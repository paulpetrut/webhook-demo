import { emitter } from '$lib/server/listen.js';

/** @type {import('./$types').RequestHandler} */
export function GET() {
	const encoder = new TextEncoder();
	let handler;

	const stream = new ReadableStream({
		start(controller) {
			handler = (payload) => {
				try {
					const data = `event: status_change\ndata: ${JSON.stringify(payload)}\n\n`;
					controller.enqueue(encoder.encode(data));
				} catch {
					emitter.off('status_change', handler);
				}
			};

			emitter.on('status_change', handler);
			controller.enqueue(encoder.encode(': connected\n\n'));
		},
		cancel() {
			if (handler) emitter.off('status_change', handler);
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			Connection: 'keep-alive'
		}
	});
}
