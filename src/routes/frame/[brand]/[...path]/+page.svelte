<!--
  A page inside the frame: the entry's name, its tabs, and a list in a
  table, so the frame shows with a page in it. Sample text.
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

	const match = $derived(findNavMatch(host().nav(), appPath(page.url.pathname), page.url.searchParams));
	const title = $derived(match.entry?.text ?? match.area?.text ?? 'Page');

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
