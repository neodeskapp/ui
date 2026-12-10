<!--
  The parts that show a state of the page: live updates and held changes,
  loading shapes, tooltips, the read-only hint, a menu with groups and the
  skip link. Sample text, not the products' strings.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { HeldPushes } from '#lib/state/held-pushes.svelte.ts';
	import { markUpdated, registerPoller, setLivePaused } from '#lib/state/live-updates.svelte.ts';
	import LiveStatus from '#lib/ui/LiveStatus.svelte';
	import Menu from '#lib/ui/Menu.svelte';
	import MenuGroup from '#lib/ui/MenuGroup.svelte';
	import MenuItem from '#lib/ui/MenuItem.svelte';
	import NewEntries from '#lib/ui/NewEntries.svelte';
	import ReadOnlyHint from '#lib/ui/ReadOnlyHint.svelte';
	import Skeleton from '#lib/ui/Skeleton.svelte';
	import SkipLink from '#lib/ui/SkipLink.svelte';
	import Tip from '#lib/ui/Tip.svelte';

	const S = {
		live: 'Live updates',
		paused: 'Paused, with changes waiting',
		loading: 'Loading',
		tip: 'Tooltip',
		tipText: 'Rings every phone of the group at once.',
		ringAll: 'Ring all',
		readOnly: 'Read-only page',
		menu: 'Menu with groups',
		sort: 'Sort by',
		byName: 'Name',
		byDate: 'Last call',
		show: 'Show',
		archived: 'Archived entries',
		skip: 'Skip link'
	} as const;

	let anchor = $state<HTMLElement | null>(null);
	let menuOpen = $state(true);
	const held = new HeldPushes(async () => {});

	onMount(() => {
		// A poller of a page, paused, that has loaded once, and a change that waits
		const stop = registerPoller({ refresh: async () => markUpdated(), resume: () => markUpdated() });
		markUpdated(Date.now() - 90_000);
		setLivePaused(true);
		held.push();
		return () => {
			setLivePaused(false);
			stop();
		};
	});
</script>

<section class="kit-section" id="x-live">
	<h2>{S.live}</h2>
	<h3 class="kit-h3">{S.paused}</h3>
	<LiveStatus />
	<NewEntries {held} />
</section>

<section class="kit-section" id="x-loading">
	<h2>{S.loading}</h2>
	<Skeleton lines={3} widths={[60, 90, 40]} />
</section>

<section class="kit-section" id="x-tip">
	<h2>{S.tip}</h2>
	<Tip text={S.tipText}><span>{S.ringAll}</span></Tip>
</section>

<section class="kit-section" id="x-readonly">
	<h2>{S.readOnly}</h2>
	<ReadOnlyHint writes={['sample.edit']} />
</section>

<section class="kit-section" id="x-menu-groups">
	<h2>{S.menu}</h2>
	<div class="kit-menu-room"><span bind:this={anchor}></span></div>
	<Menu bind:open={menuOpen} {anchor} label={S.menu} initialFocus="menu">
		<MenuGroup label={S.sort}>
			<MenuItem type="radio" checked>{S.byName}</MenuItem>
			<MenuItem type="radio" checked={false}>{S.byDate}</MenuItem>
		</MenuGroup>
		<MenuGroup label={S.show}>
			<MenuItem type="checkbox" checked={false}>{S.archived}</MenuItem>
		</MenuGroup>
	</Menu>
</section>

<section class="kit-section" id="x-skip">
	<h2>{S.skip}</h2>
	<div class="kit-skip"><SkipLink /></div>
</section>

<style>
	.kit-section > h2 {
		margin-top: var(--space-6);
	}
	.kit-h3 {
		margin-top: var(--space-3);
	}
	.kit-menu-room {
		min-height: 160px;
	}
	/* The skip link shows as it does when it has focus */
	.kit-skip :global(a) {
		position: static;
		transform: none;
	}
</style>
