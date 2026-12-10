<!--
  Far-left vertical area rail (76 px on desktop, hidden when the signed-in
  account has only one area or on phone widths where PhoneBottomRail takes
  its place). Holds the logo (setupKit's railLogo, or the product's `logo`
  snippet for a logo that is text, inline SVG or an icon) as a link home,
  the area links, Help and the account menu at the bottom. The whole rail is
  the navigation named "Areas".
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '#lib/i18n/i18n.svelte.ts';
	import { host } from '#lib/kit/host.ts';
	import { link } from '#lib/nav.ts';
	import { theme } from '#lib/state/theme.svelte.ts';
	import AccountMenu from './AccountMenu.svelte';
	import RailIcon from './RailIcon.svelte';
	import { defaultHref, type NavArea } from './nav-model.ts';

	interface Props {
		areas: readonly NavArea[];
		activeAreaId: string | null;
		helpOpen: boolean;
		helpId: string;
		helpButton?: HTMLButtonElement | null;
		onhelp: () => void;
		/** The product's own logo, drawn 28 px high; dark: the dark theme shows */
		logo?: Snippet<[{ dark: boolean }]>;
	}

	let {
		areas,
		activeAreaId,
		helpOpen,
		helpId,
		helpButton = $bindable(null),
		onhelp,
		logo: ownLogo
	}: Props = $props();

	const homeHref = $derived(defaultHref(areas));
	const appName = $derived(host().appName());
	const logo = $derived(host().railLogo(theme.shown === 'dark'));
</script>

{#if areas.length > 1}
	<nav class="rail" aria-label={t('shell.areas')}>
		<!-- The logo leads home; without a logo there is nothing to see or press, so no link -->
		{#if ownLogo || logo}
			<a class="rail-brand" href={link(homeHref)} title={appName} aria-label={appName}>
				{#if ownLogo}<span class="rail-own-logo">{@render ownLogo({ dark: theme.shown === 'dark' })}</span
					>{:else}<img class="rail-logo" src={logo} alt="" />{/if}
			</a>
		{:else}
			<div class="rail-brand"></div>
		{/if}

		<div class="rail-areas">
			{#each areas as area (area.id)}
				<a
					class="rail-item"
					href={link(area.href)}
					aria-current={area.id === activeAreaId ? 'true' : undefined}
				>
					<RailIcon name={area.icon} />
					<span class="rail-label">{area.text}</span>
				</a>
			{/each}
		</div>

		<div class="rail-foot">
			<button
				bind:this={helpButton}
				type="button"
				class="rail-icon-btn"
				aria-label={t('nav.help')}
				title={t('nav.help')}
				aria-haspopup="dialog"
				aria-expanded={helpOpen}
				aria-controls={helpOpen ? helpId : undefined}
				onclick={onhelp}
			>
				<RailIcon name="help" />
			</button>
			<AccountMenu placement="side" rail />
		</div>
	</nav>
{/if}

<style>
	.rail {
		position: sticky;
		top: var(--viewing-banner-h, 0px);
		z-index: 2;
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		width: var(--rail-w);
		height: calc(100vh - var(--viewing-banner-h, 0px));
		height: calc(100dvh - var(--viewing-banner-h, 0px));
		padding: 0 6px 14px;
		border-inline-end: 1px solid var(--rail-line);
		background: var(--rail-bg);
	}
	.rail-brand {
		display: grid;
		flex: none;
		place-items: center;
		width: 100%;
		height: var(--topbar-h);
		color: var(--np-ink);
		text-decoration: none;
	}
	.rail-logo {
		display: block;
		width: 28px;
		height: 28px;
		object-fit: contain;
	}
	.rail-own-logo {
		display: grid;
		place-items: center;
		max-width: 100%;
		height: 28px;
		overflow: hidden;
	}
	.rail-areas {
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: 100%;
		padding-top: 8px;
	}
	.rail-item {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		width: 100%;
		min-height: 54px;
		padding: 6px 2px;
		border-radius: var(--shell-radius);
		color: var(--rail-ink);
		font-size: 11px;
		font-weight: 500;
		line-height: 14px;
		text-align: center;
		text-decoration: none;
		transition:
			background-color var(--np-motion-fill),
			color var(--np-motion-fill);
	}
	.rail-label {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* The open area: filled, in ink; no frame and no bar at its edge */
	.rail-item[aria-current='true'] {
		background: var(--rail-current-bg);
		color: var(--rail-current-ink);
		font-weight: 600;
	}
	.rail-foot {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		width: 100%;
		margin-top: auto;
	}
	.rail-icon-btn {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 0;
		border-radius: var(--shell-radius);
		background: transparent;
		color: var(--rail-ink);
		cursor: pointer;
		transition:
			background-color var(--np-motion-fill),
			color var(--np-motion-fill);
	}
	.rail-icon-btn[aria-expanded='true'] {
		background: var(--rail-current-bg);
		color: var(--rail-current-ink);
	}
	/* Windows contrast themes drop the fill: the open area gets a frame */
	@media (forced-colors: active) {
		.rail-item[aria-current='true'] {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}
	}
	@media (hover: hover) {
		.rail-item:not([aria-current='true']):hover,
		.rail-icon-btn:hover {
			background: var(--rail-hover-bg);
			color: var(--rail-current-ink);
		}
	}
	@media (max-width: 767px) {
		.rail {
			display: none;
		}
	}
</style>
