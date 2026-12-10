/**
 * The top bar's own menus follow the APG menu button: ArrowUp opens on
 * the last item, and everything the bell's menu says can be reached with
 * the arrow keys (screen readers skip text that isn't an item).
 */
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { SAMPLE_USER, SampleFeed, sample } from '../helpers/sample-host.svelte.ts';

// The shell's menus pull in much of the app on first import
vi.setConfig({ testTimeout: 30_000 });

vi.mock('$app/paths', () => ({ resolve: (p: string) => '/app' + (p || '/'), asset: (p: string) => '/' + p }));

afterEach(() => {
	vi.unstubAllGlobals();
});

const row = (id: string, title: string) => ({
	id,
	icon: 'history',
	title,
	detail: '',
	link: '/calls',
	read: true,
	createdAt: '2026-12-05T08:00:00.000Z'
});
const ITEMS = [row('n1', 'Missed call from +49 30 5550100'), row('n2', 'Missed call from +49 30 5550199')];

test('ArrowUp on the account button opens the menu on its last item', async () => {
	sample.user = { ...SAMPLE_USER, username: 'demo_ui_admin', displayName: '' };
	const AccountMenu = (await import('../../../src/lib/shell/AccountMenu.svelte')).default;
	render(AccountMenu);
	const button = screen.getByRole('button', { name: /demo_ui_admin/ });
	button.focus();
	await userEvent.keyboard('{ArrowUp}');
	const items = screen.getAllByRole('menu')[0]!.querySelectorAll('[role^="menuitem"]');
	expect(document.activeElement).toBe(items[items.length - 1]);
	await userEvent.keyboard('{Escape}');
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(screen.getAllByRole('menu')[0]!.querySelector('[role^="menuitem"]'));
});

test('the bell: Loading is an item focus lands on, then the first row; ArrowUp opens on the last', async () => {
	sample.user = { ...SAMPLE_USER, username: 'demo_ui_admin', displayName: '' };
	// The first load waits until the test answers it; later ones answer at once
	let answer: (items: typeof ITEMS) => void = () => {};
	const fetchItems = vi
		.fn()
		.mockImplementationOnce(
			() =>
				new Promise<typeof ITEMS>((resolve) => {
					answer = resolve;
				})
		)
		.mockImplementation(async () => ITEMS);
	const NotificationsMenu = (await import('../../../src/lib/shell/NotificationsMenu.svelte')).default;
	render(NotificationsMenu, { feed: new SampleFeed(fetchItems) });
	const bell = screen.getByRole('button', { name: 'notifications.title' });
	bell.focus();
	await userEvent.keyboard('{ArrowDown}');
	const loading = await screen.findByRole('menuitem', { name: 'notifications.loading' });
	await vi.waitFor(() => expect(loading).toHaveFocus());
	expect(loading).toHaveAttribute('aria-disabled', 'true');

	answer(ITEMS);
	const first = await screen.findByRole('menuitem', { name: /5550100/ });
	await vi.waitFor(() => expect(first).toHaveFocus());

	await userEvent.keyboard('{Escape}');
	expect(bell).toHaveFocus();
	await userEvent.keyboard('{ArrowUp}');
	await vi.waitFor(() => expect(screen.getByRole('menuitem', { name: /5550199/ })).toHaveFocus());
});

test('the bell: with nothing to show, the empty sentence is an item', async () => {
	sample.user = { ...SAMPLE_USER, username: 'demo_ui_admin', displayName: '' };
	const NotificationsMenu = (await import('../../../src/lib/shell/NotificationsMenu.svelte')).default;
	render(NotificationsMenu, { feed: new SampleFeed(async () => []) });
	await userEvent.click(screen.getByRole('button', { name: 'notifications.title' }));
	const empty = await screen.findByRole('menuitem', { name: 'notifications.empty' });
	await vi.waitFor(() => expect(empty).toHaveFocus());
});
