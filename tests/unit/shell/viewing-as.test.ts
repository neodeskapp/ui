import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import ViewingAsBanner from '#lib/shell/ViewingAsBanner.svelte';
import { timeLeft, viewedName, viewingTitle } from '#lib/shell/viewing-as.ts';
import { toast } from '#lib/ui/toasts.svelte.ts';
import { SampleApiError } from '../helpers/sample-host.svelte.ts';

describe('the Sign in as bar', () => {
	test('writes the time left as minutes and seconds, never below zero', () => {
		expect(timeLeft(15 * 60_000)).toBe('15:00');
		expect(timeLeft(14 * 60_000 + 5_400)).toBe('14:06');
		expect(timeLeft(9_000)).toBe('0:09');
		expect(timeLeft(-5_000)).toBe('0:00');
	});

	test('names the account by first and last name, as the bar does, else by username', () => {
		expect(viewedName({ username: 'olga', display_name: 'Olga Berg' })).toBe('Olga Berg');
		expect(viewedName({ username: 'olga', display_name: '' })).toBe('olga');
		expect(viewedName(null)).toBe('');
	});

	test('puts the account first in the tab title', () => {
		expect(viewingTitle('Viewing as olga', 'Extensions - Acme')).toBe('Viewing as olga - Extensions - Acme');
	});
});

describe('the bar', () => {
	// jsdom has no layout
	vi.stubGlobal(
		'ResizeObserver',
		class {
			observe() {}
			disconnect() {}
		}
	);
	afterEach(() => {
		vi.useRealTimers();
		document.documentElement.style.removeProperty('--viewing-banner-h');
	});

	const props = (over = {}) => ({
		username: 'Olga Berg',
		expiresAt: Date.now() + 15 * 60_000,
		serverNow: Date.now(),
		canExtend: true,
		extendMinutes: 15,
		onextend: vi.fn(async () => {}),
		onstop: vi.fn(async () => {}),
		onexpire: vi.fn(),
		...over
	});

	test('names the account, and Extend and Stop go to the product', async () => {
		const p = props();
		render(ViewingAsBanner, p);
		expect(screen.getByRole('region', { name: 'impersonation.tab_title' })).toBeInTheDocument();
		await userEvent.click(screen.getByRole('button', { name: 'impersonation.extend' }));
		expect(p.onextend).toHaveBeenCalledTimes(1);
		await userEvent.click(screen.getByRole('button', { name: 'impersonation.stop' }));
		expect(p.onstop).toHaveBeenCalledTimes(1);
	});

	test('Extend shows only while the product offers it', () => {
		render(ViewingAsBanner, props({ canExtend: false }));
		expect(screen.queryByRole('button', { name: 'impersonation.extend' })).toBeNull();
	});

	test("a refused Extend says the product's reason", async () => {
		const error = vi.spyOn(toast, 'error');
		const p = props({ onextend: vi.fn(async () => Promise.reject(new SampleApiError('Not again.'))) });
		render(ViewingAsBanner, p);
		await userEvent.click(screen.getByRole('button', { name: 'impersonation.extend' }));
		await vi.waitFor(() => expect(error).toHaveBeenCalledWith('Not again.'));
	});

	test('counts on the server clock and ends when the time is up', async () => {
		vi.useFakeTimers();
		const now = Date.now();
		// The server's clock is a minute ahead: 2 minutes left there are 1 here
		const p = props({ expiresAt: now + 2 * 60_000, serverNow: now + 60_000 });
		render(ViewingAsBanner, p);
		await vi.advanceTimersByTimeAsync(59_000);
		expect(p.onexpire).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(2_000);
		expect(p.onexpire).toHaveBeenCalledTimes(1);
	});
});
