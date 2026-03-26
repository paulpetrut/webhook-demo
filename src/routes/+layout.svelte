<script>
	import '../app.css';
	let { children } = $props();
</script>

<nav class="bg-slate-800 text-white px-6 py-4 shadow-lg">
	<div class="max-w-5xl mx-auto flex items-center justify-between">
		<span class="text-lg font-bold tracking-tight">Webhook Demo</span>
		<div class="flex gap-6">
			<a href="/" class="hover:text-slate-300 transition-colors">Applicant View</a>
			<a href="/admin" class="hover:text-slate-300 transition-colors">Admin Dashboard</a>
		</div>
	</div>
</nav>

<main class="max-w-5xl mx-auto px-6 py-8">
	{@render children()}
</main>
