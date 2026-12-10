<!--
  A page inside the frame: the entry's name, its tabs, and the sample
  console's page for the address (playground/console/data.ts), or a plain
  list in a table where the sample has none. Sample text.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { host } from '#lib/kit/host.ts';
	import { appPath } from '#lib/nav.ts';
	import EntryTabs from '#lib/shell/EntryTabs.svelte';
	import { findNavMatch } from '#lib/shell/nav-model.ts';
	import Button from '#lib/ui/Button.svelte';
	import ReadOnlyHint from '#lib/ui/ReadOnlyHint.svelte';
	import SearchField from '#lib/ui/SearchField.svelte';
	import Status from '#lib/ui/Status.svelte';
	import Table from '#lib/ui/Table.svelte';
	import Time from '#lib/ui/Time.svelte';
	import Toolbar from '#lib/ui/Toolbar.svelte';
	import User from '#lib/ui/User.svelte';
	import type { Column } from '#lib/ui/table.ts';
	import { play } from '../../../playground/host.svelte.ts';
	import { pageFor } from '../../../playground/console/data.ts';
	import HomePage from '../../../playground/console/HomePage.svelte';
	import ListPage from '../../../playground/console/ListPage.svelte';
	import SettingsPage from '../../../playground/console/SettingsPage.svelte';

	const match = $derived(findNavMatch(host().nav(), appPath(page.url.pathname), page.url.searchParams));
	const spec = $derived(pageFor(play.brand, page.params.path ? `/${page.params.path}` : ''));
	const title = $derived(spec?.kind === 'home' ? 'Home' : (match.entry?.text ?? match.area?.text ?? 'Page'));

	interface Row {
		id: string;
		name: string;
		online: boolean;
		seen: Date;
	}
	const ago = (h: number) => new Date(Date.now() - h * 3600e3);
	const rows: Row[] = [
		{ id: '201', name: 'Erika Mustermann', online: true, seen: ago(0.02) },
		{ id: '202', name: 'Lukas Meyer', online: false, seen: ago(26) },
		{ id: '203', name: 'Clara Fernhill', online: true, seen: ago(1.5) }
	];
	const columns: Column<Row>[] = [
		{ id: 'name', label: 'Name', cell: nameCell, primary: true, sortValue: (r) => r.name },
		{ id: 'status', label: 'Status', cell: statusCell },
		{ id: 'seen', label: 'Last seen', cell: seenCell }
	];
	let query = $state('');
</script>

{#snippet nameCell(r: Row)}<User user={r.name} />{/snippet}
{#snippet statusCell(r: Row)}<Status
		tone={r.online ? 'good' : 'neutral'}
		label={r.online ? 'Online' : 'Offline'}
	/>{/snippet}
{#snippet seenCell(r: Row)}<Time value={r.seen} />{/snippet}

<h1>{title}</h1>
<EntryTabs />
{#if spec?.kind === 'home'}
	<HomePage {spec} />
{:else if spec?.kind === 'list'}
	{#key spec}<ListPage {spec} {title} />{/key}
{:else if spec?.kind === 'settings'}
	{#key spec}<SettingsPage {spec} />{/key}
{:else if spec}
	<Table
		label={title}
		rows={[] as Row[]}
		{columns}
		key={(r) => r.id}
		error={spec.kind === 'error' ? spec.text : null}
		onretry={() => {}}
		emptyText={spec.text}
	>
		{#snippet emptyActions()}<Button variant="primary" icon="add">{spec.action}</Button>{/snippet}
	</Table>
{:else}
	<ReadOnlyHint writes={['sample.edit']} />
	<Toolbar>
		<SearchField label="Search" placeholder="Search by name" bind:value={query} />
		<Button variant="primary" icon="add">Add</Button>
	</Toolbar>
	<Table
		label={title}
		rows={rows.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))}
		{columns}
		key={(r) => r.id}
	/>
{/if}
