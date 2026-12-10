<!--
  Desktop workspace top bar (56 px, hidden on phone widths where PhoneTopbar
  renders instead): global search trigger (Ctrl+K / Cmd+K / /) on the start
  edge and Notifications on the end edge, then the product's `actions`.
  Help and Account live on the rail bottom so this strip stays calm and
  uncluttered. On a page that takes the whole window (the frame's `focus`)
  there is no rail: `menu` adds the button that opens the navigation
  drawer and the logo on the start edge, and Help and Account come to the
  end edge.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { i18n, t, tf } from '#lib/i18n/i18n.svelte.ts';
	import { host } from '#lib/kit/host.ts';
	import { link } from '#lib/nav.ts';
	import { theme } from '#lib/state/theme.svelte.ts';
	import AccountMenu from './AccountMenu.svelte';
	import NotificationsMenu, { type NotificationFeed } from './NotificationsMenu.svelte';
	import RailIcon from './RailIcon.svelte';
	import { shortcutHint } from './search.ts';

	interface Props {
		onsearch: () => void;
		/** The bell's notifications; no bell without */
		notifications?: NotificationFeed;
		/** The product's buttons at the end edge; compact is false here */
		actions?: Snippet<[{ compact: boolean }]>;
		/** No rail beside the page: the drawer's button, the logo, Help and Account in this bar */
		menu?: { open: boolean; id: string; onclick: () => void; home: string };
		logo?: Snippet<[{ dark: boolean }]>;
		helpOpen?: boolean;
		helpId?: string;
		helpButton?: HTMLButtonElement | null;
		onhelp?: () => void;
	}

	let {
		onsearch,
		notifications,
		actions,
		menu,
		logo,
		helpOpen = false,
		helpId,
		helpButton = $bindable(null),
		onhelp
	}: Props = $props();

	const appName = $derived(host().appName());
	const railLogo = $derived(host().railLogo(theme.shown === 'dark'));

	const isMac =
		typeof navigator !== 'undefined' && /Mac|iP(hone|ad|od)/.test(navigator.platform || navigator.userAgent);
	const kbdParts = $derived(shortcutHint(i18n.lang, isMac).split(' '));
</script>

<header class={['topbar', menu && 'has-menu']}>
	{#if menu}
		<button
			type="button"
			class="topbar-icon-btn"
			aria-label={t('ux35.open_menu')}
			title={t('ux35.open_menu')}
			aria-expanded={menu.open}
			aria-controls={menu.open ? menu.id : undefined}
			onclick={menu.onclick}
		>
			<RailIcon name="menu" />
		</button>
		<a class="topbar-logo" href={link(menu.home)} title={appName} aria-label={appName}>
			{#if logo}{@render logo({ dark: theme.shown === 'dark' })}{:else if railLogo}<img
					src={railLogo}
					alt=""
				/>{/if}
		</a>
	{/if}
	<button
		type="button"
		class="search-trigger"
		aria-haspopup="dialog"
		aria-keyshortcuts="Control+K Meta+K /"
		onclick={onsearch}
	>
		<RailIcon name="search" size={16} />
		<span class="search-label">{tf('search.placeholder', t('search.title'))}</span>
		<span class="search-keys" aria-hidden="true">
			{#each kbdParts as part (part)}
				<kbd>{part}</kbd>
			{/each}
		</span>
	</button>

	<div class="topbar-right">
		{#if notifications}<NotificationsMenu feed={notifications} />{/if}
		{@render actions?.({ compact: false })}
		{#if menu}
			<button
				bind:this={helpButton}
				type="button"
				class="topbar-icon-btn"
				aria-label={t('nav.help')}
				title={t('nav.help')}
				aria-haspopup="dialog"
				aria-expanded={helpOpen}
				aria-controls={helpOpen ? helpId : undefined}
				onclick={onhelp}
			>
				<RailIcon name="help" />
			</button>
			<AccountMenu align="end" />
		{/if}
	</div>
</header>

<style>
	.topbar {
		--icon-btn-size: var(--control-h);
		position: sticky;
		top: var(--viewing-banner-h, 0px);
		z-index: var(--layer-topbar);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		height: var(--topbar-h);
		min-width: 0;
		padding-inline: 44px;
		border-bottom: 1px solid var(--rail-line);
		background: var(--topbar-bg);
	}
	.search-trigger {
		display: flex;
		align-items: center;
		gap: 10px;
		/* The product may give its label more room (--search-w); between
		   phone and desktop it gives way to the bar's buttons */
		width: var(--search-w, 360px);
		min-width: 0;
		max-width: 100%;
		height: 36px;
		padding: 0 10px 0 12px;
		border: 0 solid var(--search-line);
		border-width: var(--search-bw);
		border-radius: var(--search-radius);
		background: var(--search-bg);
		color: var(--search-ink);
		font: inherit;
		font-size: 13px;
		text-align: start;
		cursor: pointer;
		transition: background-color var(--np-motion-fill);
	}
	.search-label {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.search-keys {
		display: inline-flex;
		flex: none;
		gap: 4px;
	}
	.search-keys kbd {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 20px;
		height: 20px;
		padding: 0 5px;
		border: 0;
		background: transparent;
		color: var(--np-ink-2);
		font-family: var(--np-font-text);
		font-size: 11px;
		font-weight: 500;
		line-height: 1;
	}
	.topbar.has-menu {
		justify-content: flex-start;
		padding-inline: 12px 24px;
	}
	.topbar.has-menu .topbar-right {
		margin-inline-start: auto;
	}
	.topbar-icon-btn {
		display: grid;
		flex: none;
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
	.topbar-icon-btn[aria-expanded='true'] {
		background: var(--np-pressed);
		color: var(--np-ink);
	}
	.topbar-logo {
		display: grid;
		flex: none;
		place-items: center;
		height: 40px;
		padding-inline: 4px;
		color: var(--np-ink);
		text-decoration: none;
	}
	.topbar-logo img {
		display: block;
		width: 28px;
		height: 28px;
		object-fit: contain;
	}
	.topbar-right {
		display: flex;
		flex: none;
		align-items: center;
		gap: 8px;
	}
	@media (hover: hover) {
		.search-trigger:hover {
			background: var(--search-hover-bg);
		}
		.topbar-icon-btn:hover {
			background: var(--np-hover);
			color: var(--np-ink);
		}
	}
	@media (forced-colors: active) {
		.search-trigger {
			border: 1px solid ButtonText;
		}
	}
	@media (pointer: coarse) {
		.search-keys {
			display: none;
		}
	}
	@media (max-width: 1099px) {
		.topbar {
			padding-inline: 24px;
		}
	}
	@media (max-width: 767px) {
		.topbar {
			display: none;
		}
	}
</style>
