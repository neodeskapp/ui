<!--
  Sign in as: while an admin views the console as another account, this
  bar stays at the top of every page and can't be closed. It names the
  account, says nothing can be changed, shows the time left, offers
  "Extend <extendMinutes> minutes" once and Stop. Stop and the end of the
  time are the product's (onstop, onexpire): it loads the console again as
  the admin. The bar's height is --viewing-banner-h, so the top bar and the
  sidebar stay below it.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { formatNumber } from '#lib/i18n/format.ts';
	import { t } from '#lib/i18n/i18n.svelte.ts';
	import { host } from '#lib/kit/host.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { toast } from '#lib/ui/toasts.svelte.ts';
	import { timeLeft } from './viewing-as.ts';

	interface Props {
		/** The account viewed: first and last name, else the username (viewedName) */
		username: string;
		/** When the view ends (ms, the server's clock) */
		expiresAt: number;
		/** The server's clock when the console started (ms): the bar counts with the difference to this one */
		serverNow: number;
		/** "Extend" is offered (once) */
		canExtend: boolean;
		/** How many minutes Extend adds */
		extendMinutes: number;
		/** Extend: the product asks its server and updates expiresAt and canExtend; throw to refuse */
		onextend: () => Promise<void>;
		/** Stop: the product ends the view and loads the console again as the admin */
		onstop: () => Promise<void>;
		/** The time ran out: the product loads the console again as the admin */
		onexpire: () => void;
	}

	let { username, expiresAt, serverNow, canExtend, extendMinutes, onextend, onstop, onexpire }: Props =
		$props();

	/** The server's clock minus this one's */
	const skew = untrack(() => serverNow - Date.now());
	let now = $state(Date.now());
	let busy = $state(false);
	let bar = $state<HTMLElement | null>(null);

	const left = $derived(expiresAt - (now + skew));

	async function stop() {
		busy = true;
		await onstop();
	}

	async function extend() {
		busy = true;
		try {
			await onextend();
		} catch (err) {
			toast.error(host().readError(err)?.message || t('errors.server_error'));
		} finally {
			busy = false;
		}
	}

	onMount(() => {
		const timer = setInterval(() => {
			now = Date.now();
			if (expiresAt - (now + skew) <= 0) {
				clearInterval(timer);
				onexpire();
			}
		}, 1000);
		const root = document.documentElement;
		const observer = new ResizeObserver(() => {
			root.style.setProperty('--viewing-banner-h', `${bar?.offsetHeight ?? 0}px`);
		});
		if (bar) observer.observe(bar);
		return () => {
			clearInterval(timer);
			observer.disconnect();
			root.style.removeProperty('--viewing-banner-h');
		};
	});
</script>

<div
	class="viewing-banner"
	bind:this={bar}
	role="region"
	aria-label={t('impersonation.tab_title', { username })}
>
	<Icon name="visibility" />
	<p class="viewing-text">
		<strong>{t('impersonation.banner', { username })}</strong>
		<span>{t('impersonation.banner_read_only')}</span>
	</p>
	<span class="viewing-left">{t('impersonation.time_left', { time: timeLeft(left) })}</span>
	<div class="viewing-actions">
		{#if canExtend}
			<Button size="sm" disabled={busy} onclick={() => void extend()}
				>{t('impersonation.extend', { minutes: formatNumber(extendMinutes) })}</Button
			>
		{/if}
		<Button size="sm" variant="primary" disabled={busy} onclick={() => void stop()}
			>{t('impersonation.stop')}</Button
		>
	</div>
</div>

<style>
	.viewing-banner {
		position: sticky;
		top: 0;
		z-index: calc(var(--layer-topbar) + 1);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		padding: var(--space-2) var(--page-pad);
		background: var(--bg-subtle);
		border-bottom: 2px solid var(--warning);
		color: var(--text);
	}
	.viewing-text {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space-2);
		flex: 1 1 16rem;
		min-width: 0;
		margin: 0;
	}
	.viewing-left {
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	.viewing-actions {
		display: flex;
		gap: var(--space-2);
		margin-inline-start: auto;
	}
</style>
