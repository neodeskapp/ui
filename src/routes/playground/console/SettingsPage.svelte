<!--
  A settings page of the sample console with unsaved changes: the sample
  changes a few values when it opens, so the save bar lists them. Save
  and Discard work; nothing leaves the browser.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import Input from '#lib/ui/Input.svelte';
	import Select from '#lib/ui/Select.svelte';
	import ChangesBar from '#lib/ui/settings/ChangesBar.svelte';
	import SettingRow from '#lib/ui/settings/SettingRow.svelte';
	import SettingsBody from '#lib/ui/settings/SettingsBody.svelte';
	import SettingsGroup from '#lib/ui/settings/SettingsGroup.svelte';
	import { SettingsDraft } from '#lib/ui/settings/draft.svelte.ts';
	import { SettingsFilter } from '#lib/ui/settings/filter.svelte.ts';
	import type { SettingSpec, SettingsSpec } from './data.ts';

	let { spec }: { spec: SettingsSpec } = $props();

	const filter = new SettingsFilter();
	// The page is keyed by its spec (frame page): the draft is made once
	const all = untrack(() => spec.groups.flatMap((g) => g.rows));
	const draft = new SettingsDraft(
		Object.fromEntries(all.map((r) => [r.key, r.value])),
		Object.fromEntries(
			all.map((r) => [
				r.key,
				{
					label: r.label,
					format: r.options
						? (v: unknown) => r.options?.find((o) => o.value === v)?.label ?? String(v)
						: undefined
				}
			])
		)
	);
	for (const r of all) if (r.changeTo !== undefined) draft.set(r.key, r.changeTo);

	const value = (r: SettingSpec) => draft.values[r.key];
</script>

<SettingsBody
	{filter}
	filterLabel="Filter settings"
	sections={spec.groups.length > 1 ? spec.groups.map((g) => ({ id: g.id, label: g.title })) : []}
>
	{#each spec.groups as g (g.id)}
		<SettingsGroup id={g.id} title={g.title} consequence={g.consequence}>
			{#each g.rows as r (r.key)}
				{#if r.type === 'switch'}
					<SettingRow
						id="pg-{r.key}"
						label={r.label}
						help={r.help}
						checked={value(r) as boolean}
						onchange={(v) => draft.set(r.key, v)}
						changed={draft.isChanged(r.key)}
						onreset={draft.isChanged(r.key) ? () => draft.reset(r.key) : undefined}
						resetLabel="Undo"
					/>
				{:else}
					<SettingRow
						id="pg-{r.key}"
						label={r.label}
						help={r.help}
						changed={draft.isChanged(r.key)}
						onreset={draft.isChanged(r.key) ? () => draft.reset(r.key) : undefined}
						resetLabel="Undo"
					>
						{#snippet control(f)}
							{#if r.type === 'select'}
								<Select
									{...f}
									options={r.options ?? []}
									value={value(r) as string}
									width="medium"
									onchange={(e) => draft.set(r.key, (e.currentTarget as HTMLSelectElement).value)}
								/>
							{:else}
								<Input
									{...f}
									type={r.type === 'number' ? 'number' : 'text'}
									width={r.type === 'number' ? 'short' : 'host'}
									value={String(value(r))}
									oninput={(e) =>
										draft.set(
											r.key,
											r.type === 'number'
												? Number((e.currentTarget as HTMLInputElement).value)
												: (e.currentTarget as HTMLInputElement).value
										)}
								/>
							{/if}
						{/snippet}
					</SettingRow>
				{/if}
			{/each}
		</SettingsGroup>
	{/each}
	{#snippet bar()}<ChangesBar {draft} onsave={() => draft.save(async () => {})} />{/snippet}
</SettingsBody>
