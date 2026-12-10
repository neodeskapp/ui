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
	// The sample console's pages (playground/console/data.ts)
	const pages = [
		{
			brand: 'neopbx',
			items: [
				['/admin', 'Home'],
				['/admin/people/extensions', 'A list with row menus and a sheet'],
				['/admin/settings/server', 'Settings with unsaved changes'],
				['/phone/calls', 'Call log'],
				['/admin/people/departments', 'An empty list'],
				['/admin/lines', 'A list that did not load']
			]
		},
		{
			brand: 'neodesk',
			items: [
				['', 'Home'],
				['/manage/users', 'A list with row menus and a sheet'],
				['/settings/general', 'Settings with unsaved changes'],
				['/support/sessions', 'Sessions'],
				['/support/devices/groups', 'An empty list'],
				['/support/chat', 'A list that did not load']
			]
		}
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

{#each pages as p (p.brand)}
	<h2 class="pg-h2">{BRANDS.find((b) => b.id === p.brand)?.name} pages</h2>
	<ul class="pg-list">
		{#each p.items as [path, label] (path)}
			<li><a href={link(withView(frameBase(p.brand) + path, view))}>{label}</a></li>
		{/each}
	</ul>
{/each}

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
