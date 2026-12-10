import { render, screen, cleanup } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import type { KitUser } from '../../../src/lib/kit/host.ts';
import { sample } from '../helpers/sample-host.svelte.ts';

vi.mock('$app/paths', () => ({ resolve: (p: string) => '/app' + (p || '/'), asset: (p: string) => '/' + p }));

afterEach(() => {
	cleanup();
});

const person = (over: Partial<KitUser> = {}): KitUser => ({
	id: 'u7',
	username: 'erika',
	displayName: 'Erika Mustermann',
	roleLabel: 'Receptionist',
	avatarVersion: null,
	...over
});

test('the person by display name and the role by its name in the console language', async () => {
	sample.user = person();
	const AccountMenu = (await import('../../../src/lib/shell/AccountMenu.svelte')).default;
	render(AccountMenu);
	await userEvent.click(screen.getByRole('button', { name: /Erika Mustermann/ }));
	expect(screen.getByText('Receptionist')).toBeInTheDocument();
	expect(screen.queryByText('receptionist')).toBeNull();
});

test('Your account opens the account page', async () => {
	sample.user = person();
	const AccountMenu = (await import('../../../src/lib/shell/AccountMenu.svelte')).default;
	render(AccountMenu);
	await userEvent.click(screen.getByRole('button', { name: /Erika Mustermann/ }));
	expect(screen.getByRole('menuitem', { name: 'account.title' }).getAttribute('href')).toBe('/app/account');
});

test("Preferences: the account's theme as a choice, saved on the account, Language and Accessibility", async () => {
	sample.user = person({ username: 'demo_ui_admin', displayName: '' });
	const { theme } = await import('../../../src/lib/state/theme.svelte.ts');
	const { a11y } = await import('../../../src/lib/shell/a11y.svelte.ts');
	const AccountMenu = (await import('../../../src/lib/shell/AccountMenu.svelte')).default;
	render(AccountMenu);
	const button = screen.getByRole('button', { name: /demo_ui_admin/ });
	await userEvent.click(button);
	for (const name of ['theme.console_default', 'theme.light', 'theme.dark', 'theme.system'])
		expect(screen.getByRole('menuitemradio', { name })).toBeInTheDocument();
	// The product shows and saves the choice
	await userEvent.click(screen.getByRole('menuitemradio', { name: 'theme.dark' }));
	expect(sample.calls.chooseTheme).toHaveBeenCalledWith('dark');
	theme.choice = 'dark';
	await userEvent.click(button);
	expect(screen.getByRole('menuitemradio', { name: 'theme.dark' })).toHaveAttribute('aria-checked', 'true');
	theme.choice = 'default';
	expect(screen.getByRole('menuitem', { name: /^settings\.language/ })).toHaveAttribute(
		'aria-haspopup',
		'menu'
	);
	await userEvent.click(screen.getByRole('menuitem', { name: /^accessibility\.title/ }));
	expect(a11y.open).toBe(true);
	a11y.open = false;
});

test('Sign out and a language go to the product', async () => {
	sample.user = person();
	const { setStrings } = await import('../../../src/lib/i18n/i18n.svelte.ts');
	setStrings('en', 'ltr', {}, [
		{ code: 'en', name: 'English', native: 'English', flag: 'en', rtl: false },
		{ code: 'de', name: 'German', native: 'Deutsch', flag: 'de', rtl: false }
	]);
	const AccountMenu = (await import('../../../src/lib/shell/AccountMenu.svelte')).default;
	render(AccountMenu);
	const button = screen.getByRole('button', { name: /Erika Mustermann/ });
	await userEvent.click(button);
	await userEvent.click(screen.getByRole('menuitem', { name: 'user_menu.sign_out' }));
	expect(sample.calls.signOut).toHaveBeenCalledTimes(1);
	await userEvent.click(button);
	await userEvent.click(screen.getByRole('menuitem', { name: /^settings\.language/ }));
	await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Deutsch' }));
	expect(sample.calls.chooseLanguage).toHaveBeenCalledWith('de');
});
