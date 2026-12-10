/**
 * The places a product puts its own parts in the frame (actions, a strip
 * under the top bar, the top of the page, Help, a line under the entry
 * list, a logo, layers of its own), the page that takes the whole window
 * (focus, immersive), and what a product can say about its navigation
 * (its own matching, tab counts, tabs that open outside, more account
 * menu items, keys an element takes for itself).
 */
import fs from 'node:fs';
import path from 'node:path';
import { cleanup, render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ownerNav from '../../fixtures/nav-owner.json';
import { setupKit, host } from '../../../src/lib/kit/host.ts';
import type { NavArea } from '../../../src/lib/shell/nav-model.ts';
import { searchGrouped } from '../../../src/lib/shell/search.ts';
import { SAMPLE_USER, SampleFeed, sample } from '../helpers/sample-host.svelte.ts';

vi.mock('$app/paths', () => ({ resolve: (p: string) => p || '/', asset: (p: string) => '/' + p }));
const pageState = { url: new URL('http://localhost/admin/people') };
vi.mock('$app/state', () => ({ page: pageState }));
vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	afterNavigate: () => {},
	beforeNavigate: () => {}
}));

const owner = ownerNav as NavArea[];
const html = (markup: string) => createRawSnippet(() => ({ render: () => markup }));

beforeEach(() => {
	sample.nav = owner;
	sample.user = SAMPLE_USER;
	pageState.url = new URL('http://localhost/admin/people');
	vi.stubGlobal('matchMedia', (query: string) => ({
		matches: false,
		media: query,
		addEventListener: () => {},
		removeEventListener: () => {}
	}));
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

async function frame(props: Record<string, unknown> = {}) {
	const Frame = (await import('../../../src/lib/shell/Frame.svelte')).default;
	return render(Frame, { children: html('<h1>People page</h1>'), ...props });
}

/** Hand the kit the sample product again with some members changed */
function withHost(extra: Partial<Parameters<typeof setupKit>[0]>) {
	setupKit({ ...host(), ...extra });
}

describe("the product's places", () => {
	test('actions sit in both top bars, compact on the phone one', async () => {
		await frame({
			actions: createRawSnippet((args: () => { compact: boolean }) => ({
				render: () => `<button type="button">${args().compact ? 'QS' : 'Quick support'}</button>`
			}))
		});
		expect(screen.getByRole('button', { name: 'Quick support' }).closest('.topbar')).not.toBeNull();
		expect(screen.getByRole('button', { name: 'QS' }).closest('.phone-topbar')).not.toBeNull();
	});

	test('the strip comes under the top bar, the top part before the page, the hosts after the toasts', async () => {
		const view = await frame({
			strip: html('<div class="p-strip">Sessions</div>'),
			top: html('<div class="p-top">Back to the guide</div>'),
			hosts: html('<div class="p-host">Chat</div>')
		});
		const c = view.container;
		const topbar = c.querySelector('.topbar')!;
		const stripEl = c.querySelector('.p-strip')!;
		expect(topbar.compareDocumentPosition(stripEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		const main = c.querySelector('main')!;
		expect(main.firstElementChild).toHaveClass('p-top');
		const hostEl = c.querySelector('.p-host')!;
		expect(main.compareDocumentPosition(hostEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		expect(c.querySelector('.shell')!.contains(hostEl)).toBe(false);
	});

	test("the entry list's foot and a logo of the product's own", async () => {
		const view = await frame({
			navFoot: html('<span class="p-foot">Powered by Acme</span>'),
			logo: createRawSnippet((args: () => { dark: boolean }) => ({
				render: () => `<span class="p-logo">${args().dark ? 'dark' : 'light'}</span>`
			}))
		});
		expect(view.container.querySelector('.area-nav .p-foot')).toHaveTextContent('Powered by Acme');
		// The rail is dark in both themes
		expect(view.container.querySelector('.rail .p-logo')).toHaveTextContent('dark');
		expect(view.container.querySelector('.rail-logo')).toBeNull();
	});

	test("Help starts with the product's part, which can close it", async () => {
		await frame({
			help: createRawSnippet((args: () => { close: () => void }) => ({
				render: () => '<button type="button" class="p-guide">Back to the setup guide</button>',
				setup: (el: Element) => {
					el.addEventListener('click', () => args().close());
				}
			}))
		});
		const [helpBtn] = screen.getAllByRole('button', { name: 'nav.help' });
		await userEvent.click(helpBtn!);
		const guide = await screen.findByRole('button', { name: 'Back to the setup guide' });
		await userEvent.click(guide);
		expect(screen.queryByRole('button', { name: 'Back to the setup guide' })).toBeNull();
	});
});

describe('a page that takes the whole window', () => {
	test('focus: no rail and no entry list; the menu button opens them as a drawer', async () => {
		const view = await frame({ focus: true });
		expect(view.container.querySelector('.rail')).toBeNull();
		expect(view.container.querySelector('.area-nav')).toBeNull();
		expect(view.container.querySelector('main')).toHaveClass('is-focus');
		const menu = screen.getByRole('button', { name: 'ux35.open_menu' });
		await userEvent.click(menu);
		const drawer = await screen.findByRole('dialog', { name: 'Admin' });
		expect(within(drawer).getByRole('link', { name: 'People' })).toHaveAttribute('aria-current', 'page');
		expect(within(drawer).getByRole('link', { name: 'Phone' })).toBeInTheDocument();
		await userEvent.keyboard('{Escape}');
		expect(screen.queryByRole('dialog', { name: 'Admin' })).toBeNull();
		expect(menu).toHaveFocus();
		// Help and the account menu are in the top bar now
		expect(view.container.querySelector('.topbar .account-icon-btn')).not.toBeNull();
		expect(
			within(view.container.querySelector('.topbar')!).getByRole('button', { name: 'nav.help' })
		).toBeTruthy();
	});

	test('immersive: no top bars and no strip either', async () => {
		const view = await frame({ focus: true, immersive: true, strip: html('<div class="p-strip">x</div>') });
		expect(view.container.querySelector('.topbar')).toBeNull();
		expect(view.container.querySelector('.phone-topbar')).toBeNull();
		expect(view.container.querySelector('.p-strip')).toBeNull();
		expect(screen.getByRole('heading', { name: 'People page' })).toBeInTheDocument();
	});
});

describe('landmarks', () => {
	test('the rail and the entry list are the named navigations, with all their parts inside', async () => {
		await frame();
		expect(screen.queryAllByRole('complementary')).toEqual([]);
		expect(screen.getAllByRole('navigation', { name: 'shell.areas' }).length).toBeGreaterThan(0);
		expect(screen.getByRole('navigation', { name: 'Admin' })).toBeInTheDocument();
		// Everything of the rail and the entry list is inside them: the logo, the site's name, the foot
		const [rail] = screen.getAllByRole('navigation', { name: 'shell.areas' });
		expect(rail!.querySelector('.rail-brand')).not.toBeNull();
		expect(screen.getByRole('navigation', { name: 'Admin' }).querySelector('.area-nav-head')).not.toBeNull();
	});
});

describe('the bottom bar on phones', () => {
	test('one area, or a page that takes the whole window: no bottom bar, and nothing keeps room for it', async () => {
		const root = document.documentElement;
		const many = await frame();
		expect(root.hasAttribute('data-no-bottom-nav')).toBe(false);
		many.unmount();
		sample.nav = [owner[0]!];
		const one = await frame();
		expect(root.hasAttribute('data-no-bottom-nav')).toBe(true);
		one.unmount();
		expect(root.hasAttribute('data-no-bottom-nav')).toBe(false);
		sample.nav = owner;
		await frame({ focus: true });
		expect(root.hasAttribute('data-no-bottom-nav')).toBe(true);
	});

	test('the token is 0 then', () => {
		const css = fs.readFileSync(path.resolve(__dirname, '../../../src/lib/styles/tokens.css'), 'utf8');
		expect(css).toMatch(/:root\[data-no-bottom-nav\]\s*\{\s*--bottom-nav-h:\s*0px;/);
	});
});

describe("the product's navigation", () => {
	test("the product's own matching picks the area and entry", async () => {
		withHost({
			matchNav: (nav, _path, search) => {
				const area = nav.find((a) => a.id === 'phone')!;
				const entry = area.entries.find((e) => e.id === (search.get('page') ?? 'phone'))!;
				return { area, entry, tab: null };
			}
		});
		pageState.url = new URL('http://localhost/anything?page=queues');
		await frame();
		const list = screen.getByRole('navigation', { name: 'Phone' });
		expect(within(list).getByRole('link', { name: 'My queues' })).toHaveAttribute('aria-current', 'page');
	});

	test('tab counts with what screen readers hear, and a tab that opens outside', async () => {
		const nav = owner.map((a) => ({
			...a,
			entries: a.entries.map((e) =>
				e.id === 'people'
					? { ...e, tabs: e.tabs.map((t) => (t.id === 'roles' ? { ...t, external: true } : t)) }
					: e
			)
		}));
		sample.nav = nav;
		withHost({
			tabBadge: (_e, t) => (t.id === 'extensions' ? 4 : 0),
			badgeLabel: (_item, n) => `${n} waiting`
		});
		const EntryTabs = (await import('../../../src/lib/shell/EntryTabs.svelte')).default;
		render(EntryTabs);
		const tabs = screen.getByRole('navigation', { name: 'People' });
		expect(within(tabs).getByRole('link', { name: /^Extensions\s*,\s*4 waiting$/ })).toBeInTheDocument();
		expect(within(tabs).getByRole('link', { name: 'Users' }).querySelector('.tab-count')).toBeNull();
		const roles = within(tabs).getByRole('link', { name: 'Roles' });
		expect(roles).toHaveAttribute('target', '_blank');
		expect(roles).toHaveAttribute('rel', 'noopener noreferrer');
	});

	test("an entry's count gets the words screen readers hear", async () => {
		sample.badges = { people: 3 };
		withHost({ badgeLabel: (_item, n) => `${n} waiting` });
		await frame();
		const list = screen.getByRole('navigation', { name: 'Admin' });
		expect(within(list).getByRole('link', { name: /^People\s*,\s*3 waiting$/ })).toHaveAttribute(
			'data-badge',
			'3'
		);
	});

	test("the account menu lists the product's items after the account page", async () => {
		const onselect = vi.fn();
		withHost({
			accountItems: () => [
				{ id: 'devices', icon: 'devices', label: 'Signed-in devices', onselect },
				{ id: 'tokens', icon: 'api', label: 'API tokens', href: '/account#api-tokens' }
			]
		});
		await frame();
		const [account] = document.querySelectorAll<HTMLButtonElement>('.rail .account-icon-btn');
		await userEvent.click(account!);
		const items = screen.getAllByRole('menuitem');
		const at = (name: string) => items.indexOf(screen.getByRole('menuitem', { name }));
		expect(at('Signed-in devices')).toBe(at('account.title') + 1);
		expect(screen.getByRole('menuitem', { name: 'API tokens' })).toHaveAttribute(
			'href',
			'/account#api-tokens'
		);
		await userEvent.click(screen.getByRole('menuitem', { name: 'Signed-in devices' }));
		expect(onselect).toHaveBeenCalled();
	});

	test('a key an element takes for itself does not open the search', async () => {
		withHost({ ownsKey: (e) => (e.target as HTMLElement | null)?.classList?.contains('screen') ?? false });
		await frame({
			children: html('<div><h1>Session</h1><div class="screen" tabindex="0">screen</div></div>')
		});
		const screenEl = document.querySelector<HTMLElement>('.screen')!;
		screenEl.focus();
		await userEvent.keyboard('{Control>}k{/Control}');
		expect(screen.queryByRole('combobox')).toBeNull();
		screenEl.blur();
		await userEvent.keyboard('{Control>}k{/Control}');
		expect(await screen.findByRole('combobox')).toBeInTheDocument();
	});
});

describe('the rest', () => {
	test("an area's icon that the rail does not draw is a Material Symbols glyph", async () => {
		sample.nav = owner.map((a) => (a.id === 'phone' ? { ...a, icon: 'support_agent' } : a));
		const view = await frame();
		const glyph = view.container.querySelector('.rail .rail-glyph');
		expect(glyph).toHaveTextContent('support_agent');
		expect(glyph).toHaveClass('material-icons');
	});

	test("the bell's foot links to the feed's full lists", async () => {
		const feed = Object.assign(new SampleFeed(async () => []), {
			links: [{ href: '/help-requests', label: 'All help requests' }]
		});
		await frame({ notifications: feed });
		const [bell] = screen.getAllByRole('button', { name: 'notifications.title' });
		await userEvent.click(bell!);
		expect(await screen.findByRole('menuitem', { name: 'All help requests' })).toHaveAttribute(
			'href',
			'/help-requests'
		);
	});

	test("a found record's code comes with it", () => {
		const out = searchGrouped('desk', {
			pages: [],
			records: {
				items: [
					{ title: 'Front desk', sub: 'Windows 11', href: '/devices', icon: 'computer', code: '123 456' }
				],
				total: 1
			}
		});
		expect(out.results[0]).toMatchObject({ title: 'Front desk', code: '123 456', sub: 'Windows 11' });
	});
});
