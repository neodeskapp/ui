<!--
  One horizontal row of sub-page tabs under a page's h1 (design/console Rail).
  Reads the signed-in account's visible tabs from setupKit's nav and hides
  itself completely when the entry has only one visible tab.

  A tab with `external` opens in a new tab. A count beside a tab comes from
  setupKit's tabBadge, what screen readers hear for it from badgeLabel.
  When the row is wider than the page, it scrolls sideways and keeps the
  open tab in view.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { formatNumber } from '#lib/i18n/format.ts';
	import { appPath, link } from '#lib/nav.ts';
	import { host } from '#lib/kit/host.ts';
	import { findEntry, matchHere, type NavEntry, type NavTab } from './nav-model.ts';

	interface Props {
		area?: string;
		entry?: string;
	}

	let { area: areaId, entry: entryId }: Props = $props();

	const match = $derived(matchHere(host().nav(), appPath(page.url.pathname), page.url.searchParams));
	const entry = $derived(areaId && entryId ? findEntry(host().nav(), areaId, entryId) : match.entry);
	const tabs = $derived(entry?.tabs ?? []);
	const activeTabId = $derived(match.tab?.id ?? '');

	let row = $state<HTMLElement | null>(null);

	function count(e: NavEntry, tab: NavTab): number {
		return host().tabBadge?.(e, tab) ?? 0;
	}

	// The open tab in view: a narrow row scrolls to it
	$effect(() => {
		const strip = row;
		void activeTabId;
		if (!strip) return;
		void tick().then(() => {
			const tab = strip.querySelector<HTMLElement>('[aria-current="page"]');
			if (!tab) return;
			const box = strip.getBoundingClientRect();
			const own = tab.getBoundingClientRect();
			// Whole pixels: browsers drop a fraction of scrollLeft
			if (own.left < box.left) strip.scrollLeft -= Math.ceil(box.left - own.left);
			else if (own.right > box.right) strip.scrollLeft += Math.ceil(own.right - box.right);
		});
	});
</script>

{#if entry && tabs.length > 1}
	<nav class="page-tabs" aria-label={entry.text} bind:this={row}>
		{#each tabs as tab (tab.id)}
			{@const n = count(entry, tab)}
			<a
				class="page-tab"
				href={link(tab.href)}
				aria-current={tab.id === activeTabId ? 'page' : undefined}
				target={tab.external ? '_blank' : undefined}
				rel={tab.external ? 'noopener noreferrer' : undefined}
			>
				{tab.text}
				{#if n > 0}
					<span class="tab-count" aria-hidden="true">{formatNumber(n)}</span>
					{#if host().badgeLabel}<span class="sr-only">, {host().badgeLabel?.(tab, n)}</span>{/if}
				{/if}
			</a>
		{/each}
	</nav>
{/if}

<style>
	.page-tabs {
		display: flex;
		align-items: center;
		gap: 6px;
		border-bottom: 1px solid var(--rule);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.page-tabs::-webkit-scrollbar {
		display: none;
	}
	.page-tab {
		position: relative;
		flex: none;
		padding: 8px 12px 11px;
		color: var(--np-ink-2);
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color var(--np-motion-fill),
			color var(--np-motion-fill);
	}
	.page-tab:first-child {
		padding-inline-start: 0;
	}
	.page-tab[aria-current='page'] {
		color: var(--np-ink);
		font-weight: 600;
	}
	.page-tab[aria-current='page']::after {
		position: absolute;
		inset-inline: 12px;
		bottom: 0;
		height: var(--tab-mark-h);
		background: var(--tab-mark);
		content: '';
	}
	.page-tab:first-child[aria-current='page']::after {
		inset-inline-start: 0;
	}
	.tab-count {
		margin-inline-start: 6px;
		color: var(--count-ink);
		font-size: 12px;
		font-weight: 600;
		font-variant-numeric: var(--np-numbers);
	}
	@media (hover: hover) {
		.page-tab:not([aria-current='page']):hover {
			border-radius: var(--nav-radius) var(--nav-radius) 0 0;
			background: var(--nav-hover-bg);
			color: var(--np-ink);
		}
	}
	@media (max-width: 767px) {
		.page-tab {
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			padding: 0 12px;
		}
		.page-tab:first-child {
			padding-inline-start: 0;
		}
	}
</style>
