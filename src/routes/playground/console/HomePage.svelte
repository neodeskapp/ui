<!--
  A home page of the sample console: what needs attention, a few figures,
  a chart, what happened lately and, for NeoDesk, the values a client
  needs. Laid out with the kit's page columns.
-->
<script lang="ts">
	import AttentionRow from '#lib/ui/AttentionRow.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Chart from '#lib/ui/Chart.svelte';
	import ListRow from '#lib/ui/ListRow.svelte';
	import RowList from '#lib/ui/RowList.svelte';
	import Time from '#lib/ui/Time.svelte';
	import { toast } from '#lib/ui/toasts.svelte.ts';
	import ValueField from '#lib/ui/ValueField.svelte';
	import type { HomeSpec } from './data.ts';

	let { spec }: { spec: HomeSpec } = $props();
</script>

<div class="page-cols pg-home">
	<div class="page-main">
		<section class="section" aria-labelledby="pg-attention">
			<h2 id="pg-attention">Needs attention</h2>
			<ul class="pg-attention">
				{#each spec.attention as a (a.title)}
					<li>
						<AttentionRow
							tone={a.tone}
							title={a.title}
							detail={a.detail}
							action={a.action}
							onclick={() => toast.info(a.action)}
						/>
					</li>
				{/each}
			</ul>
		</section>
		<section class="section" aria-labelledby="pg-today">
			<h2 id="pg-today">Today</h2>
			<dl class="pg-figures">
				{#each spec.figures as f (f.label)}
					<div>
						<dt>{f.label}</dt>
						<dd>{f.value}</dd>
					</div>
				{/each}
			</dl>
			<Chart
				kind="columns"
				label={spec.chart.label}
				summary={spec.chart.summary}
				labels={spec.chart.labels}
				series={[{ name: spec.chart.name, values: spec.chart.values }]}
			/>
		</section>
	</div>
	<div class="page-side">
		{#if spec.values}
			<section class="section" aria-labelledby="pg-values">
				<h2 id="pg-values">{spec.valuesTitle}</h2>
				<dl class="pg-values">
					{#each spec.values as v (v.label)}
						<div>
							<dt>{v.label}</dt>
							<dd><ValueField value={v.value} label={v.label} hidden={v.hidden} /></dd>
						</div>
					{/each}
				</dl>
				<div class="page-actions">
					<Button variant="primary" icon="qr">{spec.primary}</Button>
					<Button icon="copy">Copy all</Button>
				</div>
			</section>
		{/if}
		<section class="section" aria-labelledby="pg-recent">
			<h2 id="pg-recent">Lately</h2>
			<RowList>
				{#each spec.recent as r (r.title)}
					<ListRow title={r.title} sub={r.sub}>
						{#snippet end()}<Time value={r.at} />{/snippet}
					</ListRow>
				{/each}
			</RowList>
		</section>
	</div>
</div>

<style>
	.pg-home {
		margin-top: var(--space-5);
	}
	.pg-attention {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.pg-attention > li + li {
		border-top: 1px solid var(--rule);
	}
	.pg-figures {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: var(--space-4);
		margin: 0;
	}
	.pg-figures dt {
		color: var(--text-muted);
	}
	.pg-figures dd {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-xl);
		font-weight: 500;
	}
	.pg-values {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		margin: 0;
	}
	.pg-values dt {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.pg-values dd {
		margin: var(--space-1) 0 0;
	}
</style>
