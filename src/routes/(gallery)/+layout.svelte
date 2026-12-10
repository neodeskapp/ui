<!--
  The component pages: one row on top with the way home, the brand and the
  theme, then the page. Plain rows, like the products.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { link } from '#lib/nav.ts';
	import DialogHost from '#lib/ui/DialogHost.svelte';
	import SegmentedFilter from '#lib/ui/SegmentedFilter.svelte';
	import ToastHost from '#lib/ui/ToastHost.svelte';
	import ConceptSwitch from '../playground/ConceptSwitch.svelte';
	import { BRANDS, type Brand } from '../playground/host.svelte.ts';
	import { viewOf, withView, type View } from '../playground/prefs.ts';

	let { children }: { children: Snippet } = $props();

	const view = $derived(viewOf(page.url.searchParams));

	function change(next: Partial<View>) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- link() adds the base
		void goto(link(withView(page.url.pathname, { ...view, ...next })), {
			replace: true,
			reset: false
		});
	}
</script>

<div class="pg">
	<header class="pg-bar">
		<a class="pg-home" href={link(withView('/', view))}>Neo UI</a>
		<ConceptSwitch />
		<div class="pg-views">
			<SegmentedFilter
				label="Brand"
				value={view.brand}
				options={BRANDS.map((b) => ({ value: b.id, label: b.name }))}
				onchange={(v) => change({ brand: v as Brand })}
			/>
			<SegmentedFilter
				label="Theme"
				value={view.theme}
				options={[
					{ value: 'light', label: 'Light' },
					{ value: 'dark', label: 'Dark' }
				]}
				onchange={(v) => change({ theme: v as View['theme'] })}
			/>
		</div>
	</header>
	<main class="pg-main" id="main-content">
		{@render children()}
	</main>
</div>
<DialogHost />
<ToastHost />

<style>
	.pg {
		min-height: 100vh;
		background: var(--bg);
		color: var(--text);
	}
	.pg-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3) var(--space-5);
		padding: var(--space-3) var(--page-pad);
		border-bottom: 1px solid var(--rule);
	}
	.pg-home {
		color: var(--text);
		font-weight: 600;
		text-decoration: none;
	}
	.pg-views {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
	.pg-main {
		max-width: var(--content-max);
		padding: var(--space-5) var(--page-pad) var(--space-7);
	}
</style>
