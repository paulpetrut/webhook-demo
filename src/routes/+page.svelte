<script>
	let { data } = $props();
	let applications = $state(data.applications);

	const statusColors = {
		pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
		approved: 'bg-green-100 text-green-800 border-green-200',
		rejected: 'bg-red-100 text-red-800 border-red-200'
	};

	let flashId = $state(null);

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

				flashId = payload.id;
				setTimeout(() => (flashId = null), 1500);
			}
		});

		return () => es.close();
	});

	function formatCurrency(amount) {
		return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
	}

	function formatDate(date) {
		return new Date(date).toLocaleString();
	}
</script>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-bold text-slate-900">Credit Applications</h1>
		<p class="text-slate-500 mt-1">Status updates appear in real-time via Server-Sent Events</p>
	</div>

	<div class="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
		<strong>Live connection active.</strong> Open the
		<a href="/admin" class="underline font-medium">Admin Dashboard</a> in another tab and change a status
		— you'll see it update here instantly.
	</div>

	<div class="grid gap-4">
		{#each applications as app (app.id)}
			<div
				class="bg-white border border-slate-200 rounded-lg p-5 shadow-sm transition-all duration-300 {flashId === app.id ? 'ring-2 ring-blue-400 scale-[1.01]' : ''}"
			>
				<div class="flex items-center justify-between">
					<div>
						<h2 class="text-lg font-semibold text-slate-900">{app.applicant_name}</h2>
						<p class="text-slate-500 text-sm">Requested: {formatCurrency(app.amount)}</p>
					</div>
					<span
						class="px-3 py-1 rounded-full text-sm font-medium border capitalize {statusColors[app.status]}"
					>
						{app.status}
					</span>
				</div>
				<div class="mt-3 text-xs text-slate-400 flex gap-4">
					<span>Applied: {formatDate(app.created_at)}</span>
					<span>Updated: {formatDate(app.updated_at)}</span>
				</div>
			</div>
		{/each}
	</div>
</div>
