<!--
  The navigation as a drawer from the start edge, for a page that takes the
  whole window (the frame's `focus`: a remote screen), where the rail and
  the entry list would take room from it. The top bar's menu button opens
  it. It holds the areas (when there are two or more), the open area's
  entries and the product's `foot`. Tab stays inside; Escape, the scrim and
  a link close it, and focus goes back to the menu button.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import { formatNumber } from '#lib/i18n/format.ts';
	import { t } from '#lib/i18n/i18n.svelte.ts';
	import { host } from '#lib/kit/host.ts';
	import { link } from '#lib/nav.ts';
	import { focusables, trapTab } from '#lib/ui/focus.ts';
	import { openLayer } from '#lib/ui/layers.ts';
	import { portal } from '#lib/ui/portal.ts';
	import RailIcon from './RailIcon.svelte';
	import type { NavArea, NavEntry } from './nav-model.ts';

	interface Props {
		open?: boolean;
		id: string;
		areas: readonly NavArea[];
		area: NavArea | null;
		activeAreaId: string | null;
		activeEntryId: string | null;
		/** Where focus goes when the drawer closes (the menu button) */
		opener?: HTMLElement | null;
		foot?: Snippet;
	}

	let {
		open = $bindable(false),
		id,
		areas,
		area,
		activeAreaId,
		activeEntryId,
		opener = null,
		foot
	}: Props = $props();

	let drawer = $state<HTMLElement | null>(null);
	const siteName = $derived(host().serverName() || host().appName());

	function close() {
		open = false;
	}

	function badge(a: NavArea, entry: NavEntry): number {
		return host().entryBadge?.(a, entry) ?? 0;
	}

	$effect(() => {
		const el = drawer;
		if (!open || !el) return;
		return untrack(() => {
			const back = opener ?? (document.activeElement as HTMLElement | null);
			const closed = openLayer({
				kind: 'sheet',
				element: el,
				dismiss: close,
				replace: close,
				blocking: () => false
			});
			const onKey = (e: KeyboardEvent) => trapTab(el, e);
			el.addEventListener('keydown', onKey);
			const frame = requestAnimationFrame(() => focusables(el)[0]?.focus({ preventScroll: true }));
			document.body.style.overflow = 'hidden';
			return () => {
				cancelAnimationFrame(frame);
				el.removeEventListener('keydown', onKey);
				document.body.style.overflow = '';
				closed();
				back?.focus({ preventScroll: true });
			};
		});
	});
</script>

{#if open}
	<div class="drawer-layer" {@attach portal}>
		<div class="scrim" aria-hidden="true" onclick={close}></div>
		<div
			bind:this={drawer}
			{id}
			class="nav-drawer"
			role="dialog"
			aria-modal="true"
			aria-label={area?.text || siteName}
			tabindex="-1"
		>
			<div class="drawer-head">
				<span class="site-name" title={siteName}>{siteName}</span>
				<button type="button" class="drawer-close" aria-label={t('common.close')} onclick={close}>
					<RailIcon name="close" />
				</button>
			</div>
			{#if areas.length > 1}
				<nav class="drawer-areas" aria-label={t('shell.areas')}>
					{#each areas as a (a.id)}
						<a
							class="drawer-area"
							href={link(a.href)}
							aria-current={a.id === activeAreaId ? 'true' : undefined}
							onclick={close}
						>
							<RailIcon name={a.icon} size={18} />
							<span>{a.text}</span>
						</a>
					{/each}
				</nav>
			{/if}
			{#if area}
				<nav class="drawer-list" aria-label={area.text}>
					{#each area.entries as entry (entry.id)}
						{@const n = badge(area, entry)}
						<a
							class="drawer-entry"
							href={link(entry.href)}
							aria-current={entry.id === activeEntryId ? 'page' : undefined}
							onclick={close}
						>
							<span>{entry.text}</span>
							{#if n > 0}
								<span class="drawer-count" aria-hidden="true">{formatNumber(n)}</span>
								{#if host().badgeLabel}<span class="sr-only">, {host().badgeLabel?.(entry, n)}</span>{/if}
							{/if}
						</a>
					{/each}
				</nav>
			{/if}
			{#if foot}<div class="drawer-foot">{@render foot()}</div>{/if}
		</div>
	</div>
{/if}

<style>
	.drawer-layer {
		position: fixed;
		inset: 0;
		z-index: var(--layer-dialog);
	}
	.scrim {
		position: fixed;
		inset: 0;
		background: var(--np-scrim);
	}
	.nav-drawer {
		position: fixed;
		inset-block: 0;
		inset-inline-start: 0;
		display: flex;
		flex-direction: column;
		width: min(300px, calc(100vw - 48px));
		border-inline-end: 1px solid var(--float-line);
		background: var(--np-raised);
		color: var(--np-ink);
	}
	.drawer-head {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		height: var(--topbar-h);
		padding: 0 8px 0 18px;
		border-bottom: 1px solid var(--np-line);
	}
	.site-name {
		overflow: hidden;
		font-size: 14px;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.drawer-close {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 0;
		border-radius: var(--shell-radius);
		background: transparent;
		color: var(--np-ink-2);
		cursor: pointer;
	}
	.drawer-areas {
		display: flex;
		flex: none;
		gap: 4px;
		padding: 10px 10px 8px;
		border-bottom: 1px solid var(--np-line);
	}
	.drawer-area {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		min-width: 0;
		min-height: 54px;
		padding: 6px 2px;
		border-radius: var(--shell-radius);
		color: var(--np-ink-2);
		font-size: 11px;
		font-weight: 500;
		text-decoration: none;
	}
	.drawer-area > span:last-child {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.drawer-area[aria-current='true'] {
		background: var(--rail-current-bg);
		color: var(--rail-current-ink);
		font-weight: 600;
	}
	.drawer-list {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-height: 0;
		padding: 12px 10px;
		overflow-y: auto;
	}
	.drawer-entry {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 40px;
		padding: 0 10px;
		border-radius: var(--nav-radius);
		color: var(--np-ink-2);
		font-size: 14px;
		text-decoration: none;
	}
	.drawer-entry[aria-current='page'] {
		background: var(--nav-current-bg);
		color: var(--nav-current-ink);
		font-weight: var(--nav-current-weight);
	}
	.drawer-count {
		color: var(--count-ink);
		font-size: 12px;
		font-weight: 600;
		font-variant-numeric: var(--np-numbers);
	}
	.drawer-foot {
		flex: none;
		padding: 10px 18px 14px;
		color: var(--np-ink-3);
		font-size: 12px;
	}
	@media (hover: hover) {
		.drawer-close:hover {
			background: var(--np-hover);
			color: var(--np-ink);
		}
		.drawer-area:not([aria-current='true']):hover,
		.drawer-entry:not([aria-current='page']):hover {
			background: var(--nav-hover-bg);
			color: var(--np-ink);
		}
	}
	@media (forced-colors: active) {
		.drawer-area[aria-current='true'],
		.drawer-entry[aria-current='page'] {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}
	}
</style>
