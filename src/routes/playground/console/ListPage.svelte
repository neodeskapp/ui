<!--
  A list page of the sample console: search and a filter over the rows,
  the page's one primary action, rows with an action and a row menu
  (Delete asks first), a sheet with the record when a row is opened, and a
  sheet with a form for the primary action.
-->
<script lang="ts">
	import Button from '#lib/ui/Button.svelte';
	import { confirm } from '#lib/ui/dialogs.svelte.ts';
	import Facts from '#lib/ui/Facts.svelte';
	import Field from '#lib/ui/Field.svelte';
	import Input from '#lib/ui/Input.svelte';
	import MenuButton from '#lib/ui/MenuButton.svelte';
	import MenuDivider from '#lib/ui/MenuDivider.svelte';
	import MenuItem from '#lib/ui/MenuItem.svelte';
	import SearchField from '#lib/ui/SearchField.svelte';
	import SegmentedFilter from '#lib/ui/SegmentedFilter.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import Status from '#lib/ui/Status.svelte';
	import Table from '#lib/ui/Table.svelte';
	import Time from '#lib/ui/Time.svelte';
	import { toast } from '#lib/ui/toasts.svelte.ts';
	import Toolbar from '#lib/ui/Toolbar.svelte';
	import User from '#lib/ui/User.svelte';
	import type { Column } from '#lib/ui/table.ts';
	import type { ListRowData, ListSpec } from './data.ts';

	let { spec, title }: { spec: ListSpec; title: string } = $props();

	let query = $state('');
	let picked = $state('');
	const filter = $derived(picked || (spec.filters[0]?.value ?? 'all'));
	let open = $state<ListRowData | null>(null);
	let adding = $state(false);
	let removed = $state<string[]>([]);

	const rows = $derived(
		spec.rows.filter(
			(r) =>
				!removed.includes(r.id) &&
				`${r.title} ${r.sub} ${r.second}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);

	const columns: Column<ListRowData>[] = $derived([
		{ id: 'title', label: spec.columns[0], cell: titleCell, primary: true, sortValue: (r) => r.title },
		{ id: 'second', label: spec.columns[1], cell: secondCell, sortValue: (r) => r.second },
		{ id: 'status', label: spec.columns[2], cell: statusCell },
		{ id: 'time', label: spec.columns[3], cell: timeCell, sortValue: (r) => -r.time.getTime() },
		{ id: 'actions', label: 'Actions', labelHidden: true, cell: actionsCell, align: 'actions' }
	]);

	async function remove(r: ListRowData) {
		const yes = await confirm({
			title: `${spec.deleteWord}?`,
			message: `${r.title} goes away for everyone. This can't be undone.`,
			confirmLabel: spec.deleteWord,
			danger: true
		});
		if (yes) {
			removed = [...removed, r.id];
			toast.success(`${r.title}: done`);
		}
	}
</script>

{#snippet titleCell(r: ListRowData)}<span class="row-name">{r.title}</span><span class="cell-sub"
		>{r.sub}</span
	>{/snippet}
{#snippet secondCell(r: ListRowData)}{#if spec.secondIsPerson}<User
			user={r.second}
		/>{:else}{r.second}{/if}{/snippet}
{#snippet statusCell(r: ListRowData)}<Status tone={r.status.tone} label={r.status.label} />{/snippet}
{#snippet timeCell(r: ListRowData)}<Time value={r.time} />{/snippet}
{#snippet actionsCell(r: ListRowData)}<Button
		size="sm"
		onclick={() => toast.info(`${spec.rowAction}: ${r.title}`)}>{spec.rowAction}</Button
	><MenuButton kebab label="Actions for {r.title}"
		><MenuItem icon="open" onselect={() => (open = r)}>Open</MenuItem><MenuItem icon="edit">Edit</MenuItem
		><MenuItem icon="copy">Copy link</MenuItem><MenuDivider /><MenuItem
			icon="delete"
			danger
			onselect={() => remove(r)}>{spec.deleteWord}…</MenuItem
		></MenuButton
	>{/snippet}

<Toolbar>
	{#snippet search()}<SearchField
			label="Search"
			placeholder={spec.searchLabel}
			bind:value={query}
		/>{/snippet}
	<SegmentedFilter label="Show" value={filter} options={spec.filters} onchange={(v) => (picked = v)} />
	{#snippet end()}<Button variant="primary" icon="add" onclick={() => (adding = true)}>{spec.add}</Button
		>{/snippet}
</Toolbar>
<Table
	label={title}
	{rows}
	{columns}
	key={(r) => r.id}
	onrowclick={(r) => (open = r)}
	emptyText="Nothing matches the search."
/>

{#if open}
	{@const r = open}
	<Sheet
		title={r.title}
		subtitle={r.sub}
		status={r.status.label}
		statusTone={r.status.tone === 'good' ? 'ok' : r.status.tone === 'danger' ? 'error' : 'neutral'}
		onclose={() => (open = null)}
	>
		<Facts items={[{ label: spec.columns[1], value: r.second }, ...r.facts]} />
		{#snippet footer()}
			<Button
				class="sheet-footer-start"
				variant="danger-quiet"
				onclick={() => {
					open = null;
					void remove(r);
				}}>{spec.deleteWord}…</Button
			>
			<Button onclick={() => (open = null)}>Close</Button>
			<Button variant="primary" onclick={() => toast.info(`${spec.rowAction}: ${r.title}`)}
				>{spec.rowAction}</Button
			>
		{/snippet}
	</Sheet>
{/if}

{#if adding}
	<Sheet title={spec.add} onclose={() => (adding = false)}>
		<form class="pg-form" onsubmit={(e) => e.preventDefault()}>
			{#each spec.addFields as f (f.label)}
				<Field label={f.label} hint={f.hint} width={f.width}>
					{#snippet children(p)}<Input {...p} value={f.value ?? ''} />{/snippet}
				</Field>
			{/each}
		</form>
		{#snippet footer()}
			<Button class="sheet-footer-start" onclick={() => (adding = false)}>Cancel</Button>
			<Button
				variant="primary"
				onclick={() => {
					adding = false;
					toast.success('Saved');
				}}>{spec.add}</Button
			>
		{/snippet}
	</Sheet>
{/if}

<style>
	.pg-form {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}
</style>
