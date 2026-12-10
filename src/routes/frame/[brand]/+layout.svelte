<!--
  The whole frame with a sample menu, as a product renders it: search with
  a setting and an action, a bell with notifications, and the "viewing as"
  bar with ?viewing=1.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Frame from '#lib/shell/Frame.svelte';
	import type { KitNotification, NotificationFeed } from '#lib/shell/NotificationsMenu.svelte';
	import ViewingAsBanner from '#lib/shell/ViewingAsBanner.svelte';
	import { frameBase, play } from '../../playground/host.svelte.ts';

	let { children }: { children: Snippet } = $props();

	const viewing = $derived(page.url.searchParams.get('viewing') === '1');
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

<Frame {search} notifications={feed}>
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
		{/if}
	{/snippet}
	{@render children()}
</Frame>
