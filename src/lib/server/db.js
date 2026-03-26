import pg from 'pg';

const pool = new pg.Pool({
	connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/webhook_demo',
	ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

export const query = (text, params) => pool.query(text, params);
export default pool;
