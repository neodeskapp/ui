<script lang="ts">
	import Gallery from '../../playground/Gallery.svelte';
	import MoreGallery from '../../playground/MoreGallery.svelte';
	import SettingsGallery from '../../playground/SettingsGallery.svelte';
</script>

<svelte:head><title>Components - Neo UI</title></svelte:head>

<Gallery />
<h2 class="pg-h2">Settings</h2>
<SettingsGallery />
<MoreGallery />

<style>
	.pg-h2 {
		margin-top: var(--space-6);
	}
</style>
