/**
 * The Help panel links what the product hands over (documentation, source
 * code), each in a new tab without access back to the console, and names
 * the product's version.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, expect, test } from 'vitest';
import { sample } from '../helpers/sample-host.svelte.ts';

afterEach(() => cleanup());

test("the product's links open in a new tab", async () => {
	const HelpContent = (await import('../../../src/lib/shell/HelpContent.svelte')).default;
	render(HelpContent);
	const docs = screen.getByRole('link', { name: 'Documentation' });
	const repo = screen.getByRole('link', { name: 'Source code' });
	expect(docs).toHaveAttribute('href', 'https://docs.example.com');
	expect(repo).toHaveAttribute('href', 'https://code.example.com');
	for (const link of [docs, repo]) {
		expect(link).toHaveAttribute('target', '_blank');
		expect(link.getAttribute('rel')).toMatch(/\bnoopener\b/);
	}
});

test('the version shows only when the product names one', async () => {
	const HelpContent = (await import('../../../src/lib/shell/HelpContent.svelte')).default;
	const first = render(HelpContent);
	expect(first.container.querySelector('.help-version')).toBeNull();
	first.unmount();
	sample.appVersion = '1.4.2';
	const { container } = render(HelpContent);
	expect(container.querySelector('.help-version')).toHaveTextContent('Acme 1.4.2');
});

test('keyboard shortcuts are always there', async () => {
	const HelpContent = (await import('../../../src/lib/shell/HelpContent.svelte')).default;
	render(HelpContent);
	expect(screen.getByRole('button', { name: 'help.panel.shortcuts' })).toBeInTheDocument();
});
