<script>
	let { data } = $props();
	let applications = $state(data.applications);
	let loading = $state({});

	$effect(() => {
		const es = new EventSource('/api/events');

		es.addEventListener('status_change', (event) => {
			const payload = JSON.parse(event.data);
			const idx = applications.findIndex((a) => a.id === payload.id);
			if (idx !== -1) {
				applications[idx] = {
					...applications[idx],
					status: payload.new_status,
					updated_at: payload.updated_at
				};
			}
		});

		return () => es.close();
	});

	async function updateStatus(id, newStatus) {
		loading[id] = newStatus;
		try {
			const res = await fetch(`/api/applications/${id}/status`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ status: newStatus })
			});
			if (!res.ok) {
				const err = await res.json();
				alert(`Error: ${err.message || 'Failed to update status'}`);
			}
		} catch (err) {
			alert(`Network error: ${err.message}`);
		} finally {
			loading[id] = null;
		}
	}

	function formatCurrency(amount) {
		return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
	}

	const statusColors = {
		pending: 'bg-yellow-100 text-yellow-800',
		approved: 'bg-green-100 text-green-800',
		rejected: 'bg-red-100 text-red-800'
	};
</script>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
		<p class="text-slate-500 mt-1">Manage credit application statuses</p>
	</div>

	<div class="overflow-x-auto">
		<table class="w-full text-left border-collapse">
			<thead>
				<tr class="border-b border-slate-200">
					<th class="py-3 px-4 text-sm font-semibold text-slate-600">Applicant</th>
					<th class="py-3 px-4 text-sm font-semibold text-slate-600">Amount</th>
					<th class="py-3 px-4 text-sm font-semibold text-slate-600">Status</th>
					<th class="py-3 px-4 text-sm font-semibold text-slate-600">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each applications as app (app.id)}
					<tr class="border-b border-slate-100 hover:bg-slate-50">
						<td class="py-3 px-4 font-medium text-slate-900">{app.applicant_name}</td>
						<td class="py-3 px-4 text-slate-600">{formatCurrency(app.amount)}</td>
						<td class="py-3 px-4">
							<span class="px-2.5 py-0.5 rounded-full text-xs font-medium capitalize {statusColors[app.status]}">
								{app.status}
							</span>
						</td>
						<td class="py-3 px-4">
							<div class="flex gap-2">
								<button
									onclick={() => updateStatus(app.id, 'approved')}
									disabled={app.status === 'approved' || loading[app.id]}
									class="px-3 py-1.5 text-xs font-medium rounded-md bg-green-600 text-white hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
								>
									{loading[app.id] === 'approved' ? 'Saving...' : 'Approve'}
								</button>
								<button
									onclick={() => updateStatus(app.id, 'rejected')}
									disabled={app.status === 'rejected' || loading[app.id]}
									class="px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
								>
									{loading[app.id] === 'rejected' ? 'Saving...' : 'Reject'}
								</button>
								{#if app.status !== 'pending'}
									<button
										onclick={() => updateStatus(app.id, 'pending')}
										disabled={loading[app.id]}
										class="px-3 py-1.5 text-xs font-medium rounded-md bg-yellow-500 text-white hover:bg-yellow-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
									>
										{loading[app.id] === 'pending' ? 'Saving...' : 'Reset'}
									</button>
								{/if}
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
