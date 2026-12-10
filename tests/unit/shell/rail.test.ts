import { cleanup, render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ownerNav from '../../fixtures/nav-owner.json';
import supervisorNav from '../../fixtures/nav-supervisor.json';
import userNav from '../../fixtures/nav-user.json';
import type { NavArea } from '../../../src/lib/shell/nav-model.ts';
import { theme } from '../../../src/lib/state/theme.svelte.ts';
import { sample } from '../helpers/sample-host.svelte.ts';

vi.mock('$app/paths', () => ({ resolve: (p: string) => '/app' + (p || '/'), asset: (p: string) => '/' + p }));
const pageState = { url: new URL('http://localhost/admin/people/extensions') };
vi.mock('$app/state', () => ({ page: pageState }));

const owner = ownerNav as NavArea[];
const supervisor = supervisorNav as NavArea[];
const user = userNav as NavArea[];

beforeEach(() => {
	sample.nav = owner;
	sample.appName = 'Acme';
	sample.serverName = 'Head office';
	pageState.url = new URL('http://localhost/admin/people/extensions');
});

afterEach(() => {
	cleanup();
	theme.shown = 'light';
});

describe('Rail', () => {
	test('hides completely when the signed-in account has only one area', async () => {
		const Rail = (await import('../../../src/lib/shell/Rail.svelte')).default;
		const { container } = render(Rail, {
			areas: user,
			activeAreaId: 'phone',
			helpOpen: false,
			helpId: 'help',
			onhelp: () => {}
		});
		expect(container.querySelector('.rail')).toBeNull();
	});

	test('shows two areas for a supervisor and three areas for an owner, with aria-current on the active area', async () => {
		const Rail = (await import('../../../src/lib/shell/Rail.svelte')).default;
		const sup = render(Rail, {
			areas: supervisor,
			activeAreaId: 'supervisor',
			helpOpen: false,
			helpId: 'help',
			onhelp: () => {}
		});
		expect(screen.getAllByRole('link').map((a) => a.textContent?.trim())).toEqual([
			'',
			'Phone',
			'Supervisor'
		]);
		expect(screen.getByRole('link', { name: 'Supervisor' })).toHaveAttribute('aria-current', 'true');
		expect(screen.getByRole('link', { name: 'Phone' })).not.toHaveAttribute('aria-current');
		sup.unmount();

		render(Rail, {
			areas: owner,
			activeAreaId: 'admin',
			helpOpen: false,
			helpId: 'help',
			onhelp: () => {}
		});
		expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('aria-current', 'true');
		expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/app/admin');
		expect(screen.getByRole('button', { name: 'nav.help' })).toBeInTheDocument();
	});

	test('the logo is the link home, named after the product; without a logo there is no empty link', async () => {
		const Rail = (await import('../../../src/lib/shell/Rail.svelte')).default;
		const props = { areas: owner, activeAreaId: 'admin', helpOpen: false, helpId: 'help', onhelp: () => {} };
		const withLogo = render(Rail, props);
		expect(screen.getAllByRole('link')[0]).toHaveAccessibleName('Acme');
		withLogo.unmount();

		sample.logo = false;
		render(Rail, props);
		expect(screen.queryByRole('link', { name: 'Acme' })).toBeNull();
		expect(screen.getAllByRole('link').map((a) => a.textContent?.trim())).toEqual([
			'Phone',
			'Supervisor',
			'Admin'
		]);
	});
});

describe('AreaNav', () => {
	test('shows a flat list of entries without chevrons, collapsible groups, or Show more', async () => {
		const AreaNav = (await import('../../../src/lib/shell/AreaNav.svelte')).default;
		const adminArea = owner.find((a) => a.id === 'admin')!;
		const { container } = render(AreaNav, {
			area: adminArea,
			activeEntryId: 'people',
			showRail: true,
			helpOpen: false,
			helpId: 'help',
			onhelp: () => {}
		});
		expect(screen.getByText('Head office')).toBeInTheDocument();
		const nav = screen.getByRole('navigation', { name: 'Admin' });
		const links = within(nav).getAllByRole('link');
		expect(links.map((l) => l.textContent?.trim())).toEqual([
			'Home',
			'People',
			'Incoming calls',
			'Lines',
			'Devices',
			'Messaging',
			'Settings'
		]);
		expect(screen.getByRole('link', { name: 'People' })).toHaveAttribute('aria-current', 'page');
		expect(within(nav).queryByRole('button')).toBeNull();
		expect(container.querySelector('.area-nav-foot')).toBeNull();
	});

	test('shows Help in its footer when the far-left rail is hidden (single-area user)', async () => {
		const AreaNav = (await import('../../../src/lib/shell/AreaNav.svelte')).default;
		const onhelp = vi.fn();
		render(AreaNav, {
			area: user[0]!,
			activeEntryId: 'meetings',
			showRail: false,
			helpOpen: false,
			helpId: 'help',
			onhelp
		});
		await userEvent.click(screen.getByRole('button', { name: 'nav.help' }));
		expect(onhelp).toHaveBeenCalledTimes(1);
	});
});

describe('EntryTabs', () => {
	test('renders one horizontal tab row when the entry has more than one tab and marks the active tab', async () => {
		const EntryTabs = (await import('../../../src/lib/shell/EntryTabs.svelte')).default;
		render(EntryTabs, { area: 'admin', entry: 'people' });
		const nav = screen.getByRole('navigation', { name: 'People' });
		expect(
			within(nav)
				.getAllByRole('link')
				.map((l) => l.textContent?.trim())
		).toEqual(['Users', 'Extensions', 'Departments', 'Roles']);
		expect(within(nav).getByRole('link', { name: 'Extensions' })).toHaveAttribute('aria-current', 'page');
		expect(within(nav).getByRole('link', { name: 'Users' })).not.toHaveAttribute('aria-current');
	});

	test('hides completely when the entry has only one visible tab', async () => {
		sample.nav = [
			{
				id: 'admin',
				icon: 'admin',
				text: 'Admin',
				href: '/admin/people',
				entries: [
					{
						id: 'people',
						href: '/admin/people',
						text: 'People',
						keywords: '',
						tabs: [{ id: 'users', href: '/admin/people', text: 'Users', keywords: '' }]
					}
				]
			}
		];
		const EntryTabs = (await import('../../../src/lib/shell/EntryTabs.svelte')).default;
		const { container } = render(EntryTabs, { area: 'admin', entry: 'people' });
		expect(container.querySelector('.page-tabs')).toBeNull();
	});
});

describe('Phone chrome', () => {
	test('PhoneBottomRail hides for a single-area user and renders area links for multi-area users', async () => {
		const PhoneBottomRail = (await import('../../../src/lib/shell/PhoneBottomRail.svelte')).default;
		const one = render(PhoneBottomRail, { areas: user, activeAreaId: 'phone' });
		expect(one.container.querySelector('.phone-bottom-rail')).toBeNull();
		one.unmount();

		render(PhoneBottomRail, { areas: owner, activeAreaId: 'admin' });
		expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('aria-current', 'true');
		expect(screen.getByRole('link', { name: 'Supervisor' })).toHaveAttribute('href', '/app/supervisor/live');
	});

	test('PhoneTopbar opens the entry sheet and PhoneNavSheet shows the area entries and Help', async () => {
		const PhoneTopbar = (await import('../../../src/lib/shell/PhoneTopbar.svelte')).default;
		const PhoneNavSheet = (await import('../../../src/lib/shell/PhoneNavSheet.svelte')).default;
		const onopenSheet = vi.fn();
		const onsearch = vi.fn();
		const onhelp = vi.fn();

		render(PhoneTopbar, {
			currentLabel: 'People',
			hasSheet: true,
			sheetOpen: false,
			sheetId: 'phone-sheet',
			onopenSheet,
			onsearch
		});
		await userEvent.click(screen.getByRole('button', { name: /ux35\.open_menu/ }));
		expect(onopenSheet).toHaveBeenCalledTimes(1);
		await userEvent.click(screen.getByRole('button', { name: 'search.title' }));
		expect(onsearch).toHaveBeenCalledTimes(1);

		render(PhoneNavSheet, {
			open: true,
			id: 'phone-sheet',
			area: owner.find((a) => a.id === 'admin')!,
			activeEntryId: 'people',
			onhelp
		});
		const dialog = screen.getByRole('dialog', { name: 'Admin' });
		expect(within(dialog).getByRole('link', { name: 'People' })).toHaveAttribute('aria-current', 'page');
		await userEvent.click(within(dialog).getByRole('button', { name: 'nav.help' }));
		expect(onhelp).toHaveBeenCalledTimes(1);
	});
});
