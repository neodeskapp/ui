<!--
  The native file control with a plain button look. The browser draws the button and the chosen file
  name. Inside a Field: <FilePicker {...f} accept="image/png" bind:files />.
-->
<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'class' | 'type' | 'value'> {
		files?: FileList | null;
		describedby?: string | undefined;
		invalid?: boolean;
		class?: string;
		element?: HTMLInputElement | null;
	}

	let {
		files = $bindable(null),
		describedby,
		invalid = false,
		class: cls = '',
		element = $bindable(null),
		...rest
	}: Props = $props();
</script>

<input
	bind:this={element}
	bind:files
	type="file"
	class={['file-picker', cls]}
	aria-describedby={describedby}
	aria-invalid={invalid || undefined}
	{...rest}
/>

<style>
	.file-picker {
		max-width: 100%;
		color: var(--text-muted);
		font: inherit;
	}
	.file-picker::file-selector-button {
		min-height: var(--control-h);
		margin-inline-end: var(--space-3);
		padding: 0 var(--control-pad-x);
		border: 0;
		border-radius: var(--btn-radius);
		background: var(--btn-bg);
		color: var(--btn-ink);
		font: inherit;
		font-weight: var(--control-weight);
		cursor: pointer;
	}
	.file-picker::file-selector-button:hover {
		background: var(--btn-hover-bg);
	}
	/* Windows contrast themes: the button gets the system's frame back */
	@media (forced-colors: active) {
		.file-picker::file-selector-button {
			border: 1px solid ButtonText;
		}
	}
	.file-picker[aria-invalid='true']::file-selector-button {
		border-color: var(--danger);
	}
</style>
