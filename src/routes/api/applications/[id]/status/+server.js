import { json, error } from '@sveltejs/kit';
import { query } from '$lib/server/db.js';

/** @type {import('./$types').RequestHandler} */
export async function POST({ params, request }) {
	const { id } = params;
	const { status } = await request.json();

	if (!['pending', 'approved', 'rejected'].includes(status)) {
		error(400, 'Invalid status. Must be pending, approved, or rejected.');
	}

	const result = await query(
		'UPDATE credit_applications SET status = $1 WHERE id = $2 RETURNING *',
		[status, id]
	);

	if (result.rowCount === 0) {
		error(404, 'Application not found');
	}

	return json(result.rows[0]);
}
