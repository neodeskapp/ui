<!--
  A native select, in the field frame of base.css. options: { value, label,
  disabled? }; the bound value keeps the option's type (a number stays a
  number). Inside a Field: <Select {...f} {options} bind:value={...} />.
  small: next to small buttons in a dense row (a page size, a sort).
-->
<script module lang="ts">
	export interface SelectOption<T extends string | number = string> {
		value: T;
		label: string;
		disabled?: boolean;
	}
</script>

<script lang="ts" generics="V extends string | number">
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import type { FieldWidth } from './Field.svelte';

	interface Props extends Omit<HTMLSelectAttributes, 'class' | 'value' | 'multiple'> {
		options: SelectOption<V>[];
		value?: V | undefined;
		describedby?: string | undefined;
		invalid?: boolean;
		width?: FieldWidth | undefined;
		small?: boolean;
		class?: string;
		element?: HTMLSelectElement | null;
	}

	let {
		options,
		value = $bindable(),
		describedby,
		invalid = false,
		width,
		small = false,
		class: cls = '',
		element = $bindable(null),
		...rest
	}: Props = $props();
</script>

<select
	bind:this={element}
	bind:value
	class={['form-select', width && `is-${width}`, small && 'is-small', cls]}
	aria-describedby={describedby}
	aria-invalid={invalid || undefined}
	{...rest}
>
	{#each options as o (o.value)}
		<option value={o.value} disabled={o.disabled}>{o.label}</option>
	{/each}
</select>

<style>
	/* The frame, the chevron and the disabled and invalid looks come from
	   base.css, which gives a bare <select> in a page the same */
	.form-select {
		width: 100%;
	}
	.form-select.is-small {
		min-height: var(--control-h-sm);
		font-size: var(--text-sm);
	}
	.form-select:focus {
		outline: var(--focus-ring);
		outline-offset: var(--focus-offset);
	}
	.is-short {
		max-width: 12ch;
	}
	.is-medium {
		max-width: 28ch;
	}
	.is-host {
		max-width: 40ch;
	}
	/* In a dialog or a sheet, and on a phone, a field is as wide as its row:
	   only numbers and ports stay short */
	:global(:is(.modal, .sheet)) :is(.is-medium, .is-host) {
		max-width: none;
	}
	@media (max-width: 640px) {
		.is-medium,
		.is-host {
			max-width: none;
		}
	}
</style>
