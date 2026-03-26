import pg from 'pg';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(join(__dirname, 'setup-db.sql'), 'utf8');

const client = new pg.Client({
	connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/webhook_demo',
	ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

await client.connect();
await client.query(sql);
console.log('Database migration complete');
await client.end();
