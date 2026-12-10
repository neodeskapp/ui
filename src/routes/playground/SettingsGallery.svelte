<!--
  The settings parts: a body with its filter and section links, groups,
  a row of each control, and the Save bar of a draft with one change.
  Sample text, not the products' strings.
-->
<script lang="ts">
	import Input from '#lib/ui/Input.svelte';
	import ChangesBar from '#lib/ui/settings/ChangesBar.svelte';
	import ChoiceSegments from '#lib/ui/settings/ChoiceSegments.svelte';
	import InheritedValue from '#lib/ui/settings/InheritedValue.svelte';
	import KeepCount from '#lib/ui/settings/KeepCount.svelte';
	import ListEditor from '#lib/ui/settings/ListEditor.svelte';
	import RecordPicker from '#lib/ui/settings/RecordPicker.svelte';
	import SettingRow from '#lib/ui/settings/SettingRow.svelte';
	import SettingsBody from '#lib/ui/settings/SettingsBody.svelte';
	import SettingsGroup from '#lib/ui/settings/SettingsGroup.svelte';
	import { SettingsDraft } from '#lib/ui/settings/draft.svelte.ts';
	import { SettingsFilter } from '#lib/ui/settings/filter.svelte.ts';

	const filter = new SettingsFilter();
	const draft = new SettingsDraft(
		{ 'access.view': true, 'access.delete': false, mode: 'ring_all', port: 5060 },
		{
			'access.view': { label: 'View the list' },
			'access.delete': { label: 'Delete entries' },
			mode: { label: 'Ring strategy' },
			port: { label: 'Port' }
		}
	);
	// One change, so the Save bar shows
	draft.set('access.delete', true);

	let keep = $state({ all: false, count: 7 });
	let ranges = $state(['192.0.2.0/24', '198.51.100.0/24']);
	let picked = $state(['sales']);
	let overridden = $state(true);
</script>

<SettingsBody
	{filter}
	filterLabel="Filter settings"
	sections={[
		{ id: 'pg-access', label: 'Access' },
		{ id: 'pg-network', label: 'Network' }
	]}
>
	<SettingsGroup id="pg-access" title="Access" consequence="Applies on the next page these people open.">
		<SettingRow
			id="pg-view"
			label="View the list"
			help="See every entry and its state."
			keyName="access.view"
			checked={draft.values['access.view'] as boolean}
			onchange={(v) => draft.set('access.view', v)}
			changed={draft.isChanged('access.view')}
		/>
		<SettingRow
			id="pg-delete"
			label="Delete entries"
			help="Remove entries for good."
			keyName="access.delete"
			checked={draft.values['access.delete'] as boolean}
			onchange={(v) => draft.set('access.delete', v)}
			changed={draft.isChanged('access.delete')}
			onreset={() => draft.reset('access.delete')}
			resetLabel="Undo"
		/>
		<SettingRow id="pg-mode" label="Ring strategy" help="How the phones of a group ring." group>
			{#snippet control(f)}
				<ChoiceSegments
					id={f.id}
					labelledby={f.labelledby}
					describedby={f.describedby}
					value={draft.values.mode as string}
					options={[
						{ value: 'ring_all', label: 'Ring all' },
						{ value: 'in_order', label: 'In order' }
					]}
					onchange={(v) => draft.set('mode', v)}
				/>
			{/snippet}
		</SettingRow>
		<SettingRow id="pg-teams" label="Teams" help="Who sees the entries." group>
			{#snippet control(f)}
				<RecordPicker
					id={f.id}
					legend="Teams"
					describedby={f.describedby}
					value={picked}
					options={[
						{ value: 'sales', label: 'Sales' },
						{ value: 'support', label: 'Support', hint: 'Second level' },
						{ value: 'office', label: 'Office' }
					]}
					onchange={(v) => (picked = v)}
				/>
			{/snippet}
		</SettingRow>
	</SettingsGroup>
	<SettingsGroup id="pg-network" title="Network">
		<SettingRow
			id="pg-port"
			label="Port"
			help="The port the server listens on."
			error="Use a port from 1 to 65535."
		>
			{#snippet control(f)}<Input {...f} type="number" value="70000" />{/snippet}
		</SettingRow>
		<SettingRow id="pg-keep" label="Keep backups" help="Older ones are deleted after each backup." group>
			{#snippet control(f)}
				<KeepCount
					id="pg-keep-count"
					labelledby={f.labelledby}
					describedby={f.describedby}
					all={keep.all}
					count={keep.count}
					onchange={(v) => (keep = v)}
					allLabel="Keep all backups"
					countLabel="Keep this many"
				/>
			{/snippet}
		</SettingRow>
		<SettingRow id="pg-ranges" label="Trusted networks" help="Addresses that may connect." group>
			{#snippet control(f)}
				<ListEditor
					id="pg-ranges-list"
					describedby={f.describedby}
					items={ranges}
					onchange={(v) => (ranges = v)}
					itemLabel={(n) => `Range ${n}`}
					check={(s) => (s.includes('/') ? '' : 'Write a range like 192.0.2.0/24.')}
					addLabel="Add a range"
				/>
			{/snippet}
		</SettingRow>
		<SettingRow id="pg-zone" label="Time zone" help="Inherited from the site.">
			{#snippet control(f)}
				<InheritedValue
					id={f.id}
					{overridden}
					inherited="Europe/Berlin"
					inheritLabel="Use the site's"
					oninherit={() => (overridden = false)}
				>
					<Input id={f.id} value="Europe/Vienna" />
				</InheritedValue>
			{/snippet}
		</SettingRow>
	</SettingsGroup>
	{#snippet bar()}<ChangesBar {draft} onsave={() => {}} />{/snippet}
</SettingsBody>
