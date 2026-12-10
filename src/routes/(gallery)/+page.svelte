<!--
  The playground's start: every component page, the whole frame with a
  sample menu of each product, and the page with everything at once.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { link } from '#lib/nav.ts';
	import { BRANDS, frameBase } from '../playground/host.svelte.ts';
	import { SECTIONS } from '../playground/sections.ts';
	import { viewOf, withView } from '../playground/prefs.ts';

	const view = $derived(viewOf(page.url.searchParams));
	const frames = [
		{ brand: 'neopbx', path: '/admin/people' },
		{ brand: 'neodesk', path: '/support/devices' }
	] as const;
</script>

<svelte:head><title>Neo UI</title></svelte:head>

<h1>Neo UI</h1>

<h2 class="pg-h2">The frame</h2>
<ul class="pg-list">
	{#each frames as f (f.brand)}
		<li>
			<a href={link(withView(frameBase(f.brand) + f.path, view))}
				>{BRANDS.find((b) => b.id === f.brand)?.name} console</a
			>
		</li>
	{/each}
</ul>
<p class="pg-note">Narrow the window below 768 px for the phone layout.</p>

<h2 class="pg-h2">Components</h2>
<ul class="pg-list pg-columns">
	{#each SECTIONS as s (s.id)}
		<li><a href={link(withView(`/components/${s.id}`, view))}>{s.title}</a></li>
	{/each}
	<li><a href={link(withView('/components', view))}>Everything on one page</a></li>
</ul>

<style>
	.pg-h2 {
		margin-top: var(--space-6);
	}
	.pg-list {
		margin: var(--space-3) 0 0;
		padding: 0;
		list-style: none;
	}
	.pg-list li {
		padding: var(--space-1) 0;
	}
	.pg-columns {
		columns: 16rem auto;
	}
	.pg-note {
		margin-top: var(--space-2);
		color: var(--text-muted);
	}
</style>
