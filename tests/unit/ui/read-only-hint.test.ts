import { render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, test } from 'vitest';
import { setStrings } from '../../../src/lib/i18n/i18n.svelte.ts';
import ReadOnlyHint from '../../../src/lib/ui/ReadOnlyHint.svelte';
import { sample } from '../helpers/sample-host.svelte.ts';

const SENTENCE = 'You can view this page but not change it.';

beforeEach(() => {
	setStrings('en', 'ltr', { common: { read_only_page: SENTENCE } });
});

// The product's canWrite decides each permission (the role, a section's level, Sign in as)
describe('ReadOnlyHint', () => {
	test('shows the sentence to an account that holds none of the page writes', () => {
		sample.writable = ['device.view'];
		render(ReadOnlyHint, { writes: ['device.edit', 'device.delete'] });
		expect(screen.getByText(SENTENCE)).toBeInTheDocument();
	});

	test('stays away while any write of the page is left', () => {
		sample.writable = ['device.delete'];
		render(ReadOnlyHint, { writes: ['device.edit', 'device.delete'] });
		expect(screen.queryByText(SENTENCE)).not.toBeInTheDocument();
	});

	test('stays away when the page says it has a write of its own', () => {
		render(ReadOnlyHint, { writes: ['user.edit'], writable: true });
		expect(screen.queryByText(SENTENCE)).not.toBeInTheDocument();
	});

	test('stays away for the owner, whatever the page passes', () => {
		sample.isOwner = true;
		render(ReadOnlyHint, { writes: [] });
		expect(screen.queryByText(SENTENCE)).not.toBeInTheDocument();
	});

	test('follows the product when what the person may do changes', async () => {
		render(ReadOnlyHint, { writes: ['device.edit'] });
		expect(screen.getByText(SENTENCE)).toBeInTheDocument();
		sample.writable = ['device.edit'];
		await new Promise((r) => setTimeout(r));
		expect(screen.queryByText(SENTENCE)).not.toBeInTheDocument();
	});
});
