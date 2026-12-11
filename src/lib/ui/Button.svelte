<!--
  Button. One primary per view, filled; everything else is a text button
  without a frame, in the accent colour so it reads as an action.
  variant: secondary (default, a text button in the accent colour), primary
  (filled), ghost (a quiet text button in ink with a muted icon, for an
  action repeated on every row's end and for toolbars),
  danger (filled, a dialog's answer), danger-quiet (a destructive action on
  the page, a text button in red), link (an action inside running text). size: default or sm. With href it renders a link
  that looks like a button; `download` marks a link to a file (true, or the
  file name), which the app router then leaves to the browser. A disabled
  link loses its href, so it can't be followed. icon: a
  meaning from ICONS before the label (Connect, Add, Download, Copy,
  Refresh, Approve...; not on Save). flush: a text button that starts a
  row or a line of its own puts its first letter (or icon) on the column's
  text edge, under the label or text above it. The padding at the end
  keeps the hit area wide.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import Icon from './Icon.svelte';

	type Variant = 'secondary' | 'primary' | 'ghost' | 'danger' | 'danger-quiet' | 'link';

	interface Props extends Omit<HTMLButtonAttributes, 'class'> {
		variant?: Variant;
		size?: 'default' | 'sm';
		icon?: string;
		href?: string;
		/** With href: the link is a file download (true, or the file name to save as) */
		download?: boolean | string;
		block?: boolean;
		/** A text button at the start of a row: its text lines up with the text above it */
		flush?: boolean;
		/** Shows the button as busy and blocks clicks (double-submit guard) */
		busy?: boolean;
		class?: string;
		element?: HTMLElement | null;
		children: Snippet;
	}

	let {
		variant = 'secondary',
		size = 'default',
		icon,
		href,
		download,
		block = false,
		flush = false,
		busy = false,
		type = 'button',
		disabled = false,
		class: cls = '',
		element = $bindable(null),
		children,
		...rest
	}: Props = $props();

	// The same attributes on a link (aria-label, aria-describedby, data-*, onclick...);
	// the button-only ones (form, formaction, name, value) mean nothing there
	const linkAttrs = $derived(rest as HTMLAnchorAttributes);

	const classes = $derived([
		'btn',
		variant !== 'secondary' && `btn-${variant}`,
		size === 'sm' && 'btn-sm',
		block && 'btn-block',
		flush && (variant === 'secondary' || variant === 'ghost' || variant === 'danger-quiet') && 'btn-flush',
		cls
	]);
</script>

{#if href}
	<a
		bind:this={element}
		{...linkAttrs}
		href={disabled ? undefined : href}
		download={disabled ? undefined : download === true ? '' : download || undefined}
		class={classes}
		role={disabled ? 'link' : undefined}
		aria-disabled={disabled || undefined}
	>
		{#if icon}<Icon name={icon} />{/if}{@render children()}
	</a>
{:else}
	<button
		bind:this={element}
		{type}
		class={classes}
		disabled={disabled || undefined}
		aria-busy={busy || undefined}
		aria-disabled={busy || undefined}
		{...rest}
		onclick={(e) => {
			if (busy) {
				e.preventDefault();
				return;
			}
			rest.onclick?.(e);
		}}
	>
		{#if icon}<Icon name={icon} />{/if}{@render children()}
	</button>
{/if}

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-height: var(--control-h);
		padding: 0 var(--control-pad-x);
		border: 1px solid var(--btn-line);
		border-radius: var(--btn-radius);
		background: var(--btn-bg);
		color: var(--btn-ink);
		text-decoration: var(--btn-deco);
		font: inherit;
		font-weight: var(--control-weight);
		line-height: var(--control-leading);
		white-space: nowrap;
		vertical-align: middle;
		cursor: pointer;
		transition:
			background-color var(--motion),
			border-color var(--motion);
	}
	.btn:hover {
		background: var(--btn-hover-bg);
		color: var(--btn-ink);
	}
	.btn > :global(.material-icons) {
		color: var(--btn-icon);
	}
	.btn:disabled,
	.btn[aria-disabled='true'] {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.btn[aria-busy='true'] {
		cursor: progress;
	}
	.btn :global(.material-icons) {
		font-size: 18px;
	}
	.btn-primary {
		background: var(--btn-primary-bg);
		border-color: var(--btn-primary-bg);
		color: var(--btn-primary-ink);
		text-decoration: none;
	}
	.btn-primary:hover {
		background: var(--btn-primary-hover);
		border-color: var(--btn-primary-hover);
		color: var(--btn-primary-ink);
	}
	.btn-primary > :global(.material-icons),
	.btn-danger > :global(.material-icons) {
		color: inherit;
	}
	.btn-danger {
		background: var(--danger);
		border-color: var(--danger);
		color: var(--on-accent);
		text-decoration: none;
	}
	.btn-danger:hover {
		background: var(--danger-hover);
		border-color: var(--danger-hover);
		color: var(--on-accent);
	}
	.btn-danger-quiet,
	.btn-danger-quiet:hover {
		color: var(--danger);
	}
	.btn-danger-quiet > :global(.material-icons) {
		color: inherit;
	}
	/* A link in running text: it sits on the text's baseline and wraps with
	   it, without the box of a button */
	.btn-link {
		display: inline;
		background: transparent;
		color: var(--accent);
		padding: 0;
		min-height: 0;
		border: 0;
		font: inherit;
		white-space: normal;
		vertical-align: baseline;
		text-align: inherit;
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	.btn-link:hover {
		background: transparent;
		color: var(--accent-hover);
	}
	.btn-sm {
		min-height: var(--control-h-sm);
		padding: 0 var(--control-pad-x-sm);
		font-size: var(--text-sm);
	}
	.btn-ghost.btn-sm {
		gap: var(--space-1);
	}
	.btn-ghost,
	.btn-ghost:hover {
		border-color: transparent;
		color: var(--text);
		text-decoration: none;
	}
	.btn-ghost {
		background: transparent;
	}
	.btn-ghost :global(.material-icons) {
		color: var(--text-muted);
	}
	.btn-ghost:hover :global(.material-icons) {
		color: var(--text);
	}
	.btn-block {
		width: 100%;
	}
	/* Keep the hit area and focus outline inside the row's clipping edge. */
	.btn-flush {
		--flush-pad-x: var(--control-pad-x);
		--focus-offset: -2px;
		justify-content: flex-start;
		padding-inline: 0 calc(2 * var(--flush-pad-x) + 1px);
		border-inline-start-width: 0;
	}
	.btn-flush.btn-sm {
		--flush-pad-x: var(--control-pad-x-sm);
	}
	/* Windows contrast themes: buttons get the system's frame back, so a text
	   button still reads as a button */
	@media (forced-colors: active) {
		.btn:not(.btn-link) {
			border-color: ButtonText;
		}
		.btn-flush {
			outline: 1px solid ButtonText;
			outline-offset: -1px;
		}
		.btn-flush:focus-visible {
			outline: 2px solid Highlight;
			outline-offset: var(--focus-offset);
		}
	}
</style>
