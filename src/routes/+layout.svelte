<!--
  The playground's root: the kit's styles with a product's fonts, palette
  and brand values between them (as a product loads them), the sample
  product handed to the kit, and theme and brand from the address.
-->
<script lang="ts">
	import '#lib/styles/tokens.css';
	import './playground/brands.css';
	import '#lib/styles/base.css';
	import '#lib/styles/a11y.css';
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { initTheme, setTheme } from '#lib/state/theme.svelte.ts';
	import { play, setupPlayground } from './playground/host.svelte.ts';
	import { viewOf } from './playground/prefs.ts';

	let { children }: { children: Snippet } = $props();

	setupPlayground();
	initTheme('light', { light: null, dark: null });

	const view = $derived(viewOf(page.url.searchParams));
	// The frame's pages name their brand in the path, the others in the address
	const brand = $derived(
		page.params.brand === 'neodesk' || page.params.brand === 'neopbx' ? page.params.brand : view.brand
	);
	$effect(() => {
		setTheme(view.theme);
		play.brand = brand;
		document.documentElement.dataset.brand = brand;
	});
</script>

{@render children()}
