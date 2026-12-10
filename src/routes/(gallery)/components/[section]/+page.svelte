<!-- One component page: one section of the galleries -->
<script lang="ts">
	import { page } from '$app/state';
	import Gallery from '../../../playground/Gallery.svelte';
	import MoreGallery from '../../../playground/MoreGallery.svelte';
	import SettingsGallery from '../../../playground/SettingsGallery.svelte';
	import { SECTIONS } from '../../../playground/sections.ts';

	const section = $derived(SECTIONS.find((s) => s.id === page.params.section));
</script>

<svelte:head><title>{section?.title ?? 'Not found'} - Neo UI</title></svelte:head>

{#if section}
	<h1>{section.title}</h1>
	{#key section.id}
		{#if section.id === 'settings'}
			<SettingsGallery />
		{:else if section.id === 'states'}
			<MoreGallery />
		{:else}
			<Gallery only={section.id} />
		{/if}
	{/key}
{:else}
	<h1>Not found</h1>
{/if}
