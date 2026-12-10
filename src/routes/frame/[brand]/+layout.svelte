<!--
  The whole frame with a sample menu, as a product renders it: search with
  a setting and an action, a bell with notifications, and the "viewing as"
  bar with ?viewing=1. ?parts=1 puts sample parts of the product into the
  frame's places (Quick support, a strip, the top of the page, Help, the
  line under the entry list, a tab count); ?focus=1 shows a page that takes
  the whole window, with the navigation in a drawer.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Frame from '#lib/shell/Frame.svelte';
	import type { KitNotification, NotificationFeed } from '#lib/shell/NotificationsMenu.svelte';
	import ViewingAsBanner from '#lib/shell/ViewingAsBanner.svelte';
	import Button from '#lib/ui/Button.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import ConceptSwitch from '../../playground/ConceptSwitch.svelte';
	import { frameBase, play } from '../../playground/host.svelte.ts';

	let { children }: { children: Snippet } = $props();

	const viewing = $derived(page.url.searchParams.get('viewing') === '1');
	const parts = $derived(page.url.searchParams.get('parts') === '1');
	const focus = $derived(page.url.searchParams.get('focus') === '1');
	$effect.pre(() => {
		play.parts = parts;
	});
	const base = $derived(frameBase(play.brand));

	const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

	class Feed implements NotificationFeed {
		items = $state.raw<readonly KitNotification[]>([
			{
				id: '1',
				icon: 'voicemail',
				title: 'New voicemail from +49 30 23125 101',
				detail: '0:42',
				link: '/',
				read: false,
				createdAt: ago(4)
			},
			{
				id: '2',
				icon: 'history',
				title: 'Missed call from Lukas Meyer',
				detail: '',
				link: '/',
				read: true,
				createdAt: ago(95)
			}
		]);
		unread = $state(1);
		loaded = $state(true);
		failed = $state(false);
		async load() {}
		async markRead(id: string) {
			this.items = this.items.map((n) => (n.id === id ? { ...n, read: true } : n));
			this.unread = this.items.filter((n) => !n.read).length;
		}
		async markAllRead() {
			this.items = this.items.map((n) => ({ ...n, read: true }));
			this.unread = 0;
		}
	}
	const feed = new Feed();

	const search = $derived({
		settings: [
			{
				id: 'time-zone',
				label: 'Time zone',
				where: 'Settings, General',
				href: `${base}/`,
				hay: 'time zone clock'
			}
		],
		actions: [{ id: 'theme', title: 'Switch to dark', keywords: 'theme dark light', icon: 'contrast' }],
		findRecords: async (q: string) => ({
			items: [{ title: `Erika Mustermann`, sub: `Matches "${q}"`, href: `${base}/`, icon: 'person' }],
			total: 1
		})
	});
	const expires = Date.now() + 14 * 60_000;
</script>

{#snippet actions({ compact }: { compact: boolean })}
	{#if compact}
		<IconButton icon="support_agent" label="Quick support" />
	{:else}
		<Button icon="support_agent">Quick support</Button>
	{/if}
{/snippet}
{#snippet strip()}
	<div class="sample-strip">Remote session with Front desk, 12 minutes</div>
{/snippet}
{#snippet top()}
	<p class="sample-top"><a href={`${base}/`}>Back to the setup guide</a></p>
{/snippet}
{#snippet help({ close }: { close: () => void })}
	<p><Button variant="link" onclick={close}>Setup guide</Button></p>
{/snippet}
{#snippet navFoot()}
	<span>Powered by NeoDesk</span>
{/snippet}

<Frame
	{search}
	notifications={feed}
	{focus}
	actions={parts ? actions : undefined}
	strip={parts ? strip : undefined}
	top={parts ? top : undefined}
	help={parts ? help : undefined}
	navFoot={parts ? navFoot : undefined}
>
	{#snippet banner()}
		{#if viewing}
			<ViewingAsBanner
				username="Olga Berg"
				expiresAt={expires}
				serverNow={Date.now()}
				canExtend
				extendMinutes={15}
				onextend={async () => {}}
				onstop={async () => {}}
				onexpire={() => {}}
			/>
		{:else}
			<ConceptSwitch bar />
		{/if}
	{/snippet}
	{@render children()}
</Frame>

<style>
	.sample-strip {
		padding: 8px 44px;
		border-bottom: 1px solid var(--np-line);
		color: var(--np-ink-2);
		font-size: 13px;
	}
	.sample-top {
		margin: 0 0 16px;
	}
</style>
