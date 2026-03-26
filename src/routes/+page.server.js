import { query } from '$lib/server/db.js';

/** @type {import('./$types').PageServerLoad} */
export async function load() {
	const result = await query(
		'SELECT id, applicant_name, amount, status, created_at, updated_at FROM credit_applications ORDER BY created_at DESC'
	);
	return { applications: result.rows };
}
