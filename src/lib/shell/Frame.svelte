<!--
  The Rail console frame around every console page: skip link, the
  product's banners (Sign in as and the like), far-left area rail (hidden
  when only one area), flat entry list beside it, workspace top bar with
  global search, page content in <main>, Help drawer, phone top bar +
  bottom entry sheet + bottom area rail on narrow screens, plus once each:
  SearchDialog, IdleWarning, DialogHost and ToastHost. Inside ?embed=1
  only the page.

  On every navigation: dialogs from code, menus and the mobile sheet close.
  When the page itself changes (not just its query), focus moves to the
  page's h1 so keyboard and screen reader users start there.

  The product renders it with its data (setupKit holds the rest):

    <Frame search={...} notifications={feed} idle={...} title={(page) => ...}>
        {#snippet banner()}<ViewingAs />{/snippet}
        {@render children()}
    </Frame>

  Places for the product's own parts, each optional: `actions` (buttons
  at the end of the top bars), `strip` (a row under the top bar), `top`
  (the start of <main>, before the page), `help` (the top of Help),
  `navFoot` (a line under the entry list), `logo` (a logo that is not one
  picture) and `hosts` (layers of its own, after the dialogs and toasts).

  `focus`: the page takes the whole window (a remote screen). The rail and
  the entry list give way to a drawer from the top bar's menu button, the
  page has no padding and the frame is exactly the window high. With
  `immersive` the top bars go too, while the page fills the screen.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tick } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { host } from '#lib/kit/host.ts';
	import { appPath } from '#lib/nav.ts';
	import { liveUpdates } from '#lib/state/live-updates.svelte.ts';
	import DialogHost from '#lib/ui/DialogHost.svelte';
	import LiveStatus from '#lib/ui/LiveStatus.svelte';
	import SkipLink from '#lib/ui/SkipLink.svelte';
	import ToastHost from '#lib/ui/ToastHost.svelte';
	import { closeDialogs } from '#lib/ui/dialogs.svelte.ts';
	import { openLayers } from '#lib/ui/layers.ts';
	import { closePopups } from '#lib/ui/popups.svelte.ts';
	import AreaNav from './AreaNav.svelte';
	import NavDrawer from './NavDrawer.svelte';
	import HelpPanel from './HelpPanel.svelte';
	import IdleWarning, { type IdleGuard } from './IdleWarning.svelte';
	import type { NotificationFeed } from './NotificationsMenu.svelte';
	import PhoneBottomRail from './PhoneBottomRail.svelte';
	import PhoneNavSheet from './PhoneNavSheet.svelte';
	import PhoneTopbar from './PhoneTopbar.svelte';
	import Rail from './Rail.svelte';
	import SearchDialog, { type SearchSources } from './SearchDialog.svelte';
	import Topbar from './Topbar.svelte';
	import { activeAreaFor, defaultHref, hasRail, matchHere } from './nav-model.ts';
	import { embedded, pageInfo } from './page.svelte.ts';
	import { isSearchShortcut } from './search.ts';

	interface Props {
		children: Snippet;
		/** Bars above the frame that stay on every page (Sign in as, an emergency notice) */
		banner?: Snippet;
		/** What the search finds besides the pages */
		search?: SearchSources;
		/** The bell in the top bars; no bell without */
		notifications?: NotificationFeed;
		/** The idle warning, from the product's session guard */
		idle?: { guard: IdleGuard; onstay: () => void; ondismiss: () => void };
		/** The document title for a page name ('' when the page has none); default "<page> - <app name>" */
		title?: (pageName: string) => string;
		/** Buttons at the end of the top bars; compact on phones (icons only) */
		actions?: Snippet<[{ compact: boolean }]>;
		/** A row under the top bar */
		strip?: Snippet;
		/** The start of <main>, before the page */
		top?: Snippet;
		/** The product's part at the top of Help; close() closes the panel */
		help?: Snippet<[{ close: () => void }]>;
		/** A line under the entry list (and in the drawer) */
		navFoot?: Snippet;
		/** The logo, when it is not setupKit's railLogo picture */
		logo?: Snippet<[{ dark: boolean }]>;
		/** Layers of the product's own, after the dialogs and toasts */
		hosts?: Snippet;
		/** The page takes the whole window: no rail and no entry list (a drawer instead), no padding */
		focus?: boolean;
		/** With focus: no top bars either */
		immersive?: boolean;
	}

	let {
		children,
		banner,
		search = {},
		notifications,
		idle,
		title,
		actions,
		strip,
		top,
		help,
		navFoot,
		logo,
		hosts,
		focus = false,
		immersive = false
	}: Props = $props();

	const uid = $props.id();
	const sheetId = `${uid}-sheet`;
	const drawerId = `${uid}-drawer`;
	const helpId = `${uid}-help`;
	const PHONE_QUERY = '(max-width: 767px)';
	const COMPACT_QUERY = '(max-width: 1099px)';

	let phone = $state(typeof window !== 'undefined' && window.matchMedia(PHONE_QUERY).matches);
	let compact = $state(typeof window !== 'undefined' && window.matchMedia(COMPACT_QUERY).matches);
	let sheetOpen = $state(false);
	let drawerOpen = $state(false);
	let helpOpen = $state(false);
	let searchOpen = $state(false);
	let main = $state<HTMLElement | null>(null);
	let railHelpBtn = $state<HTMLButtonElement | null>(null);
	let areaHelpBtn = $state<HTMLButtonElement | null>(null);
	let topHelpBtn = $state<HTMLButtonElement | null>(null);

	const nav = $derived(host().nav());
	const match = $derived(matchHere(nav, appPath(page.url.pathname), page.url.searchParams));
	const showRail = $derived(hasRail(nav));
	const helpButton = $derived(focus ? topHelpBtn : showRail ? railHelpBtn : areaHelpBtn);
	const shownArea = $derived(activeAreaFor(nav, match));
	const currentLabel = $derived(match.entry?.text || pageInfo.title || shownArea?.text || '');
	const pageName = $derived(pageInfo.title || match.tab?.text || match.entry?.text || '');
	const docTitle = $derived.by(() => {
		if (title) return title(pageName);
		const app = host().appName();
		return pageName ? `${pageName} - ${app}` : app;
	});

	$effect(() => {
		if (!phone) sheetOpen = false;
	});
	$effect(() => {
		if (!focus) drawerOpen = false;
	});
	// Without the bottom bar on phones (one area, a whole-window page, an
	// embedded page) it takes no room: --bottom-nav-h is 0 for the save
	// bars, a page that runs to the screen's edge and the scroll padding
	$effect(() => {
		const off = embedded || focus || !showRail;
		document.documentElement.toggleAttribute('data-no-bottom-nav', off);
		return () => document.documentElement.removeAttribute('data-no-bottom-nav');
	});

	beforeNavigate(({ from, to }) => {
		if (to && from && to.url.pathname !== from.url.pathname) pageInfo.title = null;
	});

	afterNavigate(({ from, to, type }) => {
		closeDialogs();
		closePopups();
		sheetOpen = false;
		drawerOpen = false;
		if (type === 'enter' || !from || !to || from.url.pathname === to.url.pathname) return;
		void tick().then(() => {
			// A sheet or dialog the new page opened keeps the focus
			if (openLayers() > 0) return;
			const heading = main?.querySelector<HTMLElement>('h1');
			const target = heading ?? main;
			if (!target) return;
			if (target === heading && !heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
			target.focus({ preventScroll: true });
		});
	});

	$effect(() => {
		const mqPhone = window.matchMedia(PHONE_QUERY);
		const mqCompact = window.matchMedia(COMPACT_QUERY);
		const onPhone = () => (phone = mqPhone.matches);
		const onCompact = () => (compact = mqCompact.matches);
		mqPhone.addEventListener('change', onPhone);
		mqCompact.addEventListener('change', onCompact);
		return () => {
			mqPhone.removeEventListener('change', onPhone);
			mqCompact.removeEventListener('change', onCompact);
		};
	});

	function onkeydown(e: KeyboardEvent) {
		if (embedded || !isSearchShortcut(e) || host().ownsKey?.(e)) return;
		e.preventDefault();
		searchOpen = true;
	}
</script>

<svelte:head><title>{docTitle}</title></svelte:head>
<svelte:document {onkeydown} />

{#if embedded}
	<main bind:this={main} id="main-content" class="main-content is-embedded" tabindex="-1">
		{@render children()}
	</main>
{:else}
	<SkipLink />
	{@render banner?.()}
	<div class={['shell', !showRail && 'single-area', focus && 'is-focus']}>
		{#if showRail && !focus}
			<Rail
				areas={nav}
				activeAreaId={match.area?.id ?? null}
				{helpOpen}
				{helpId}
				bind:helpButton={railHelpBtn}
				onhelp={() => (helpOpen = !helpOpen)}
				{logo}
			/>
		{/if}
		{#if !focus}
			<AreaNav
				area={shownArea}
				activeEntryId={match.entry?.id ?? null}
				{showRail}
				{helpOpen}
				{helpId}
				bind:helpButton={areaHelpBtn}
				onhelp={() => (helpOpen = !helpOpen)}
				foot={navFoot}
			/>
		{/if}
		<div class="shell-main">
			{#if !immersive}
				<Topbar
					onsearch={() => (searchOpen = true)}
					{notifications}
					{actions}
					menu={focus
						? {
								open: drawerOpen,
								id: drawerId,
								onclick: () => (drawerOpen = !drawerOpen),
								home: defaultHref(nav)
							}
						: undefined}
					{logo}
					{helpOpen}
					{helpId}
					bind:helpButton={topHelpBtn}
					onhelp={() => (helpOpen = !helpOpen)}
				/>
				<PhoneTopbar
					{currentLabel}
					hasSheet={!!shownArea && shownArea.entries.length > 0}
					{sheetOpen}
					{sheetId}
					onopenSheet={() => (sheetOpen = true)}
					onsearch={() => (searchOpen = true)}
					{notifications}
					{actions}
				/>
				{@render strip?.()}
			{/if}
			<div class="shell-body">
				<main bind:this={main} id="main-content" class={['main-content', focus && 'is-focus']} tabindex="-1">
					{@render top?.()}
					{#if liveUpdates.paused && liveUpdates.active > 0 && liveUpdates.lines === 0}<LiveStatus
							fallback
						/>{/if}
					{@render children()}
				</main>
				<HelpPanel
					bind:open={helpOpen}
					docked={!compact && !focus}
					id={helpId}
					opener={helpButton}
					own={help}
				/>
			</div>
		</div>
		{#if !focus}<PhoneBottomRail areas={nav} activeAreaId={match.area?.id ?? null} />{/if}
	</div>
	{#if focus}
		<NavDrawer
			bind:open={drawerOpen}
			id={drawerId}
			areas={nav}
			area={shownArea}
			activeAreaId={match.area?.id ?? null}
			activeEntryId={match.entry?.id ?? null}
			foot={navFoot}
		/>
	{/if}
	<PhoneNavSheet
		bind:open={sheetOpen}
		id={sheetId}
		area={shownArea}
		activeEntryId={match.entry?.id ?? null}
		onhelp={() => (helpOpen = true)}
	/>
	<SearchDialog bind:open={searchOpen} {...search} />
{/if}
{#if idle}<IdleWarning {...idle} />{/if}
<DialogHost />
<ToastHost />
{@render hosts?.()}

<style>
	.shell {
		display: flex;
		min-height: 100vh;
		min-height: 100dvh;
		background: var(--bg);
		color: var(--text);
	}
	.shell-main {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
	.shell-body {
		display: flex;
		flex: 1;
		min-height: 0;
	}
	.main-content {
		flex: 1;
		min-width: 0;
		padding: 24px 44px 48px;
	}
	.main-content:focus {
		outline: none;
	}
	.main-content :global(h1[tabindex='-1']:focus) {
		outline: none;
	}
	/* A page that takes the whole window: exactly the window high, no padding */
	.shell.is-focus {
		height: calc(100vh - var(--viewing-banner-h, 0px));
		height: calc(100dvh - var(--viewing-banner-h, 0px));
		overflow: hidden;
	}
	.main-content.is-focus {
		display: flex;
		flex-direction: column;
		min-height: 0;
		padding: 0;
		overflow: hidden;
	}
	.main-content.is-embedded {
		display: block;
		padding: var(--space-4);
	}
	@media (max-width: 1099px) {
		.main-content {
			padding: 20px 24px 48px;
		}
	}
	@media (max-width: 767px) {
		.main-content {
			padding: 18px 16px calc(var(--bottom-nav-h) + 32px + env(safe-area-inset-bottom, 0px));
		}
		.shell.single-area .main-content {
			padding-bottom: 32px;
		}
		.main-content.is-focus,
		.shell.single-area .main-content.is-focus {
			padding: 0;
		}
	}
</style>
