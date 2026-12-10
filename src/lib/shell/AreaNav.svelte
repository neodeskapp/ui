<!--
  Flat entry list for the active area (196 px on desktop, hidden on phones
  where PhoneNavSheet opens from the top bar). No collapsible groups, no
  chevrons, no "show more" and no entry icons. When the account has only
  one area (no far-left rail), Help and the Account menu sit at the bottom
  of this column so single-area users keep full access to them. `foot`:
  the product's line at the bottom of the column (an attribution).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatNumber } from '#lib/i18n/format.ts';
	import { t } from '#lib/i18n/i18n.svelte.ts';
	import { host } from '#lib/kit/host.ts';
	import { link } from '#lib/nav.ts';
	import AccountMenu from './AccountMenu.svelte';
	import RailIcon from './RailIcon.svelte';
	import type { NavArea, NavEntry } from './nav-model.ts';

	interface Props {
		area: NavArea | null;
		activeEntryId: string | null;
		showRail: boolean;
		helpOpen: boolean;
		helpId: string;
		helpButton?: HTMLButtonElement | null;
		onhelp: () => void;
		foot?: Snippet;
	}

	let {
		area,
		activeEntryId,
		showRail,
		helpOpen,
		helpId,
		helpButton = $bindable(null),
		onhelp,
		foot
	}: Props = $props();

	const siteName = $derived(host().serverName() || host().appName());

	/** setupKit's entryBadge: a count beside the entry, none for 0 */
	function count(a: NavArea, entry: NavEntry): number {
		return host().entryBadge?.(a, entry) ?? 0;
	}
	function badge(a: NavArea, entry: NavEntry): string | undefined {
		const n = count(a, entry);
		return n > 0 ? formatNumber(n) : undefined;
	}
	/** What screen readers hear for the count (setupKit's badgeLabel), '' for nothing */
	function badgeText(a: NavArea, entry: NavEntry): string {
		const n = count(a, entry);
		return n > 0 ? (host().badgeLabel?.(entry, n) ?? '') : '';
	}
</script>

{#if area}
	<nav class="area-nav" aria-label={area.text}>
		<div class="area-nav-head">
			<span class="site-name" title={siteName}>{siteName}</span>
		</div>

		<div class="area-list">
			{#each area.entries as entry (entry.id)}
				<a
					class="nav-entry"
					href={link(entry.href)}
					aria-current={entry.id === activeEntryId ? 'page' : undefined}
					data-badge={badge(area, entry)}
				>
					<span class="nav-entry-label">{entry.text}</span>
					{#if badgeText(area, entry)}<span class="sr-only">, {badgeText(area, entry)}</span>{/if}
				</a>
			{/each}
		</div>

		{#if foot}<div class="area-nav-note">{@render foot()}</div>{/if}

		{#if !showRail}
			<div class="area-nav-foot">
				<button
					bind:this={helpButton}
					type="button"
					class="foot-icon-btn"
					aria-label={t('nav.help')}
					title={t('nav.help')}
					aria-haspopup="dialog"
					aria-expanded={helpOpen}
					aria-controls={helpOpen ? helpId : undefined}
					onclick={onhelp}
				>
					<RailIcon name="help" />
				</button>
				<AccountMenu placement="side" />
			</div>
		{/if}
	</nav>
{/if}

<style>
	.area-nav {
		position: sticky;
		top: var(--viewing-banner-h, 0px);
		display: flex;
		flex: none;
		flex-direction: column;
		width: var(--nav-w);
		height: calc(100vh - var(--viewing-banner-h, 0px));
		height: calc(100dvh - var(--viewing-banner-h, 0px));
		border-inline-end: 1px solid var(--rail-line);
		background: var(--entry-bg);
	}
	.area-nav-head {
		display: flex;
		flex: none;
		align-items: center;
		height: var(--topbar-h);
		padding: 0 18px;
		border-bottom: 1px solid var(--rail-line);
	}
	.site-name {
		overflow: hidden;
		color: var(--np-ink);
		font-size: 14px;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.area-list {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-height: 0;
		padding: 14px 10px;
		overflow-y: auto;
	}
	.nav-entry {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: var(--nav-h);
		padding: 0 10px;
		border-radius: var(--nav-radius);
		color: var(--nav-ink);
		font-size: var(--nav-size);
		font-weight: var(--nav-weight);
		text-decoration: none;
		transition:
			background-color var(--np-motion-fill),
			color var(--np-motion-fill);
	}
	.nav-entry-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.nav-entry[data-badge]::after {
		content: attr(data-badge);
		content: attr(data-badge) / '';
		flex: none;
		min-width: 18px;
		font-size: 12px;
		font-weight: 600;
		font-variant-numeric: var(--np-numbers);
		text-align: end;
		color: var(--count-ink);
	}
	/* The open entry: in ink, underlined; no fill */
	.nav-entry[aria-current='page'] .nav-entry-label,
	.nav-entry:hover .nav-entry-label {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}
	.nav-entry[aria-current='page'] .nav-entry-label {
		text-decoration-thickness: 2px;
	}
	.nav-entry[aria-current='page'] {
		background: var(--nav-current-bg);
		color: var(--nav-current-ink);
		font-weight: var(--nav-current-weight);
	}
	@media (forced-colors: active) {
		.nav-entry[aria-current='page'] {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}
	}
	.area-nav-note {
		flex: none;
		padding: 10px 18px 14px;
		color: var(--np-ink-3);
		font-size: 12px;
	}
	.area-nav-foot {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 10px 12px;
		border-top: 1px solid var(--rail-line);
	}
	.foot-icon-btn {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		padding: 0;
		border: 0;
		border-radius: var(--shell-radius);
		background: transparent;
		color: var(--np-ink-2);
		cursor: pointer;
	}
	@media (hover: hover) {
		.nav-entry:not([aria-current='page']):hover,
		.foot-icon-btn:hover {
			background: var(--nav-hover-bg);
			color: var(--np-ink);
		}
	}
	@media (max-width: 767px) {
		.area-nav {
			display: none;
		}
	}
</style>
