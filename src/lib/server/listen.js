import pg from 'pg';
import { EventEmitter } from 'node:events';

export const emitter = new EventEmitter();
emitter.setMaxListeners(100);

let client;

async function connect() {
	client = new pg.Client({
		connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/webhook_demo',
		ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
	});

	client.on('notification', (msg) => {
		if (msg.channel === 'status_change') {
			const payload = JSON.parse(msg.payload);
			emitter.emit('status_change', payload);
		}
	});

	client.on('error', (err) => {
		console.error('LISTEN client error:', err);
		setTimeout(connect, 3000);
	});

	await client.connect();
	await client.query('LISTEN status_change');
	console.log('Listening for status_change notifications');
}

connect().catch((err) => console.error('Initial LISTEN connect failed:', err));
