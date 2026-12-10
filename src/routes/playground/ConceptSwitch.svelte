<!--
  The published playground shows the kit's main and each design concept
  (a branch concept-<name>) under its own address. This row links the page
  that is open to the same page in the others. It shows only in a build
  that names the concepts (VITE_UI_CONCEPTS, set by the Pages workflow), so
  CI's pictures and a local run don't have it.

  `bar` draws it as a bar above the console frame: sticky, and its height
  goes to --viewing-banner-h, so the frame's sticky parts sit under it.
-->
<script lang="ts" module>
	const names = (import.meta.env.VITE_UI_CONCEPTS ?? '')
		.split(',')
		.map((s) => s.trim())
		.filter(Boolean);

	/** Whether this build shows the switch */
	export const CONCEPTS_ON = names.length > 0;
</script>

<script lang="ts">
	import { page } from '$app/state';
	import { appPath } from '#lib/nav.ts';

	let { bar = false }: { bar?: boolean } = $props();

	const current = import.meta.env.VITE_UI_CONCEPT ?? '';
	// The site's root address (main's base path); concepts live under it
	const root = import.meta.env.VITE_UI_ROOT ?? '';
	const choices = [
		{ id: '', label: 'Main', href: root },
		...names.map((n) => ({
			id: n,
			label: n.charAt(0).toUpperCase() + n.slice(1),
			href: `${root}/concepts/${n}`
		}))
	];

	const rest = $derived(appPath(page.url.pathname).replace(/^\/$/, '') + page.url.search);

	let element = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!bar || !element) return;
		const root = document.documentElement;
		const set = () => root.style.setProperty('--viewing-banner-h', `${element?.offsetHeight ?? 0}px`);
		set();
		const watch = new ResizeObserver(set);
		watch.observe(element);
		return () => {
			watch.disconnect();
			root.style.removeProperty('--viewing-banner-h');
		};
	});
</script>

{#if CONCEPTS_ON}
	<nav class={['pg-concepts', bar && 'is-bar']} aria-label="Design" bind:this={element}>
		<span class="pg-concepts-label">Design</span>
		{#each choices as c (c.id)}
			<a href={c.href + rest} aria-current={c.id === current ? 'page' : undefined} data-sveltekit-reload
				>{c.label}</a
			>
		{/each}
	</nav>
{/if}

<style>
	.pg-concepts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		font-size: var(--text-sm);
	}
	.pg-concepts.is-bar {
		position: sticky;
		top: 0;
		z-index: calc(var(--layer-topbar) + 1);
		padding: var(--space-1) var(--space-4);
		border-bottom: 1px solid var(--rule);
		background: var(--bg-subtle);
	}
	.pg-concepts-label {
		color: var(--text-muted);
	}
	.pg-concepts a {
		color: var(--text);
		text-decoration: none;
	}
	.pg-concepts a:hover {
		text-decoration: underline;
	}
	.pg-concepts a[aria-current='page'] {
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 4px;
	}
</style>
