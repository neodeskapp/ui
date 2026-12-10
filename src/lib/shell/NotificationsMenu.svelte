<!--
  The bell: a dot when something is unread (the number is in the button's
  name), and a menu with one row per notification: its icon, what
  happened, more about it and its age, as the product's feed has them. Unread
  rows have an accent rule on the start side. "Mark all read" in the
  head, the feed's links to its full lists in the foot.

  Keys: Enter, Space or ArrowDown on the bell opens it on the first row,
  ArrowUp on the last item; arrows, Home and End move; Escape closes and
  returns to the bell; Tab closes and moves on (Menu).

  Screen readers only read items inside a menu, so the Loading, empty and
  error lines are disabled items: the arrow keys reach them, and focus
  starts there until the rows arrive.
-->
<script lang="ts" module>
	/** One notification, its texts in the person's language */
	export interface KitNotification {
		id: string;
		/** A Material Symbols name for the row; '' for the bell */
		icon: string;
		/** The first line */
		title: string;
		/** More about it ('' for nothing more) */
		detail: string;
		/** The console page the row opens, without the base (checked with safeLink) */
		link: string;
		read: boolean;
		/** When it happened, ISO 8601; '' for no time */
		createdAt: string;
	}

	/** The product's notifications, read reactively */
	export interface NotificationFeed {
		readonly items: readonly KitNotification[];
		/** Unread notifications of the person, all of them, not only the ones in items */
		readonly unread: number;
		readonly loaded: boolean;
		readonly failed: boolean;
		/** Load the list now (the bell opened, Try again) */
		load(): Promise<void>;
		markRead(id: string): Promise<void>;
		markAllRead(): Promise<void>;
		/** Links to the full lists, in the menu's foot (labels in the console language) */
		readonly links?: readonly { href: string; label: string }[];
	}
</script>

<script lang="ts">
	import { t } from '#lib/i18n/i18n.svelte.ts';
	import { link } from '#lib/nav.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import Menu from '#lib/ui/Menu.svelte';
	import { menuItems } from '#lib/ui/menu.ts';
	import Time from '#lib/ui/Time.svelte';
	import { toast } from '#lib/ui/toasts.svelte.ts';
	import { safeLink } from '#lib/util/safe-link.ts';

	let { feed }: { feed: NotificationFeed } = $props();
	const notifications = $derived(feed);

	const uid = $props.id();
	let open = $state(false);
	let bell = $state<HTMLButtonElement | null>(null);
	let list = $state<HTMLElement | null>(null);

	const count = $derived(notifications.unread);
	const label = $derived(
		count > 0 ? `${t('notifications.title')} (${count > 99 ? '99+' : count})` : t('notifications.title')
	);
	const rows = $derived(notifications.items);

	function firstRow(): HTMLElement | null {
		return list?.querySelector<HTMLElement>('.notif-row') ?? null;
	}

	/** Where focus goes on opening: the first row (or the line that stands for the rows), or the last item */
	let start: 'first' | 'last' = 'first';

	function focusStart() {
		const menu = document.getElementById(`${uid}-menu`);
		if (!menu) return;
		const target =
			start === 'last'
				? menuItems(menu).at(-1)
				: (list?.querySelector<HTMLElement>('[role="menuitem"]') ?? menuItems(menu)[0]);
		target?.focus();
	}

	function show(where: 'first' | 'last' = 'first') {
		if (open) return;
		start = where;
		open = true;
		void feed.load().catch(() => {});
		// Menu puts focus on itself; the first row is where the bell starts
		queueMicrotask(focusStart);
	}

	/* The Loading line had focus and gave way to the rows: focus follows to
	   where it would have started, instead of dropping to the page */
	$effect(() => {
		void rows.length;
		void notifications.loaded;
		void notifications.failed;
		if (!open) return;
		const active = document.activeElement;
		if (!active || active === document.body) focusStart();
	});

	function onclick() {
		if (open) {
			open = false;
			bell?.focus();
		} else show();
	}

	function onkeydown(e: KeyboardEvent) {
		if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
			e.preventDefault();
			show(e.key === 'ArrowUp' ? 'last' : 'first');
		}
	}

	function onclose(returnFocus: boolean) {
		if (returnFocus) bell?.focus();
	}

	async function onMarkAll(e: MouseEvent) {
		const hadFocus = document.activeElement === e.currentTarget;
		try {
			await feed.markAllRead();
		} catch {
			toast.error(t('errors.try_again'));
			return;
		}
		// The button hides once nothing is unread; keep focus in the menu
		if (hadFocus) firstRow()?.focus();
	}

	/** The link opens as usual; an unread row is marked read on the way (the
	    request is sent with keepalive, so leaving the page doesn't cut it off) */
	function openRow(e: MouseEvent, item: KitNotification) {
		if (!item.read) void feed.markRead(item.id).catch(() => {});
		if (!(e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0)) open = false;
	}

	function retry(e: MouseEvent) {
		e.stopPropagation();
		void feed.load().catch(() => {});
	}
</script>

<span class="notif-anchor">
	<IconButton
		bind:element={bell}
		icon="notifications"
		{label}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-controls={open ? `${uid}-menu` : undefined}
		{onclick}
		{onkeydown}
	/>
	{#if count > 0}<span class="notif-dot" aria-hidden="true"></span>{/if}
	<Menu
		bind:open
		anchor={bell}
		align="end"
		initialFocus="menu"
		id={`${uid}-menu`}
		labelledby={`${uid}-title`}
		class="notif-menu"
		{onclose}
	>
		<div class="notif-head">
			<span class="notif-title" id={`${uid}-title`}>{t('notifications.title')}</span>
			{#if count > 0}
				<button type="button" class="notif-link" role="menuitem" tabindex="-1" onclick={onMarkAll}>
					{t('notifications.mark_all_read')}
				</button>
			{/if}
		</div>
		<div class="notif-list" bind:this={list}>
			{#if notifications.failed && !notifications.items.length}
				<p class="notif-state is-error" role="none">
					<span role="menuitem" aria-disabled="true" tabindex="-1">{t('notifications.load_failed')}</span>
					<button type="button" class="notif-link" role="menuitem" tabindex="-1" onclick={retry}>
						{t('errors.try_again')}
					</button>
				</p>
			{:else if !notifications.loaded}
				<div class="notif-state" role="menuitem" aria-disabled="true" tabindex="-1">
					{t('notifications.loading')}
				</div>
			{:else if !rows.length}
				<div class="notif-state" role="menuitem" aria-disabled="true" tabindex="-1">
					{t('notifications.empty')}
				</div>
			{:else}
				<ul class="notif-rows" role="none">
					{#each rows as item (item.id)}
						{@const href = link(safeLink(item.link))}
						<li role="none">
							<a
								class={['notif-row', !item.read && 'is-unread']}
								{href}
								role="menuitem"
								tabindex="-1"
								onclick={(e) => openRow(e, item)}
							>
								<span class="notif-mark" aria-hidden="true"><Icon name={item.icon || 'notifications'} /></span
								>
								<span class="notif-kind menu-item-label">{item.title}</span>
								{#if item.detail}<span class="notif-detail">{item.detail}</span>{/if}
								{#if item.createdAt}<span class="notif-time"><Time value={item.createdAt} /></span>{/if}
								{#if !item.read}<span class="sr-only">, {t('notifications.unread')}</span>{/if}
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
		{#if feed.links?.length}
			<div class="notif-foot">
				{#each feed.links as l (l.href)}
					<a class="notif-link" href={link(safeLink(l.href))} role="menuitem" tabindex="-1">{l.label}</a>
				{/each}
			</div>
		{/if}
	</Menu>
</span>

<style>
	.notif-anchor {
		position: relative;
		display: inline-flex;
	}
	/* A dot; the count is in the button's name */
	.notif-dot {
		position: absolute;
		top: 6px;
		inset-inline-end: 6px;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--danger);
		pointer-events: none;
	}
	/* Head and foot stay; the rows scroll */
	.notif-anchor :global(.menu.notif-menu) {
		display: flex;
		flex-direction: column;
		width: min(400px, calc(100vw - 2 * var(--space-4)));
		max-height: min(calc(100vh - var(--topbar-h) - var(--space-5)), 560px);
		padding: 0;
		overflow: hidden;
	}
	.notif-head {
		display: flex;
		flex: none;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		padding: var(--space-1) var(--space-3);
		justify-content: space-between;
		min-height: var(--control-h);
		border-bottom: 1px solid var(--rule);
	}
	.notif-title {
		font-weight: var(--strong);
	}
	.notif-foot {
		display: flex;
		flex: none;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		padding: var(--space-1) var(--space-3);
		border-top: 1px solid var(--rule);
	}
	.notif-link {
		display: inline-flex;
		align-items: center;
		min-height: var(--control-h);
		padding: 0 var(--space-1);
		border: 0;
		border-radius: var(--radius);
		background: transparent;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 2px;
		cursor: pointer;
	}
	.notif-link:hover {
		color: var(--accent-hover);
	}
	.notif-link:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}
	.notif-list {
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.notif-state {
		margin: 0;
		padding: var(--space-4) var(--space-3);
		color: var(--text-muted);
	}
	.notif-state.is-error {
		color: var(--text);
	}
	.notif-rows {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.notif-rows > li + li {
		border-top: 1px solid var(--rule);
	}
	/* Mark | what happened, details | age */
	.notif-row {
		display: grid;
		grid-template-columns: 20px minmax(0, 1fr) auto;
		grid-template-areas:
			'mark kind time'
			'mark detail detail';
		column-gap: var(--space-3);
		row-gap: 2px;
		min-height: var(--row-h);
		padding: var(--space-2) var(--space-3);
		color: var(--text);
		font-size: var(--text-sm);
		line-height: 1.4;
		text-decoration: none;
	}
	.notif-row:hover {
		background: var(--hover);
		color: var(--text);
	}
	.notif-row:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}
	.notif-mark {
		grid-area: mark;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 20px;
		height: 20px;
		color: var(--text-muted);
	}
	.notif-mark :global(.material-icons) {
		font-size: 20px;
		line-height: 1;
	}
	.notif-kind {
		grid-area: kind;
		min-width: 0;
	}
	/* Unread: its words and its mark in full ink; read rows are muted */
	.notif-row.is-unread .notif-kind {
		font-weight: 600;
	}
	.notif-row.is-unread .notif-mark {
		color: var(--text);
	}
	.notif-detail {
		grid-area: detail;
		display: -webkit-box;
		min-width: 0;
		overflow: hidden;
		color: var(--text-muted);
		overflow-wrap: anywhere;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
	.notif-time {
		grid-area: time;
		align-self: baseline;
		color: var(--text-muted);
		font-size: var(--text-xs);
		text-align: end;
		white-space: nowrap;
	}
	@media (pointer: coarse) {
		.notif-link {
			min-height: 44px;
		}
	}
</style>
