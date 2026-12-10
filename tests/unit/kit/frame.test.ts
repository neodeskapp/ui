/**
 * The frame with a product's data: what setupKit hands over and what the
 * product passes as props shows up in the frame, and nothing else does.
 */
import { cleanup, render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ownerNav from '../../fixtures/nav-owner.json';
import userNav from '../../fixtures/nav-user.json';
import { setupKit, host } from '../../../src/lib/kit/host.ts';
import { switchLanguage, i18n, setStrings } from '../../../src/lib/i18n/i18n.svelte.ts';
import type { NavArea } from '../../../src/lib/shell/nav-model.ts';
import { findNavMatch } from '../../../src/lib/shell/nav-model.ts';
import { recentKey } from '../../../src/lib/shell/search.ts';
import { theme } from '../../../src/lib/state/theme.svelte.ts';
import { PREF } from '../../../src/lib/util/storage.ts';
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
	theme.shown = 'light';
	vi.unstubAllGlobals();
});

async function frame(props: Record<string, unknown> = {}) {
	const Frame = (await import('../../../src/lib/shell/Frame.svelte')).default;
	return render(Frame, {
		children: createRawSnippet(() => ({ render: () => '<h1>People page</h1>' })),
		...props
	});
}

describe('the frame', () => {
	test("draws the product's areas and the open area's entries around the page", async () => {
		await frame();
		expect(screen.getByRole('heading', { level: 1, name: 'People page' })).toBeInTheDocument();
		// The rail, and the bottom rail that phones show instead
		const [areas] = screen.getAllByRole('navigation', { name: 'shell.areas' });
		expect(within(areas!).getByRole('link', { name: 'Admin' })).toHaveAttribute('aria-current', 'true');
		const admin = screen.getByRole('navigation', { name: 'Admin' });
		expect(within(admin).getByRole('link', { name: 'People' })).toHaveAttribute('aria-current', 'page');
	});

	test("the entry list's head is the install's name, else the product's", async () => {
		sample.serverName = 'Head office';
		const view = await frame();
		expect(view.container.querySelector('.site-name')).toHaveTextContent('Head office');
		view.unmount();
		sample.serverName = '';
		const again = await frame();
		expect(again.container.querySelector('.site-name')).toHaveTextContent('Acme');
	});

	test("the rail is dark in both themes and shows the product's logo for dark ground", async () => {
		const view = await frame();
		const logo = view.container.querySelector('.rail-logo');
		expect(logo).toHaveAttribute('src', '/img/acme-dark.svg');
		theme.shown = 'dark';
		flushSync();
		expect(logo).toHaveAttribute('src', '/img/acme-dark.svg');
	});

	test("an entry's count comes from the product, none for 0", async () => {
		sample.badges = { people: 3 };
		const view = await frame();
		const people = screen.getByRole('link', { name: 'People' });
		expect(people).toHaveAttribute('data-badge', '3');
		sample.badges = { people: 0 };
		flushSync();
		expect(people).not.toHaveAttribute('data-badge');
		view.unmount();
	});

	test('one area: no rail, and Help and the account menu at the end of the entry list', async () => {
		sample.nav = userNav as NavArea[];
		pageState.url = new URL('http://localhost/phone');
		const view = await frame();
		expect(view.container.querySelector('.rail')).toBeNull();
		expect(view.container.querySelector('.area-nav-foot')).not.toBeNull();
	});

	test('the bell shows only with a feed of notifications', async () => {
		const first = await frame();
		expect(screen.queryByRole('button', { name: 'notifications.title' })).toBeNull();
		first.unmount();
		await frame({ notifications: new SampleFeed(async () => []) });
		expect(screen.getAllByRole('button', { name: 'notifications.title' }).length).toBeGreaterThan(0);
	});

	test("the product's banner sits above the frame", async () => {
		const view = await frame({
			banner: createRawSnippet(() => ({ render: () => '<div class="product-banner">Viewing as</div>' }))
		});
		const banner = view.container.querySelector('.product-banner')!;
		const shell = view.container.querySelector('.shell')!;
		expect(banner.compareDocumentPosition(shell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	});

	test('the document title: "<page> - <app name>", or what the product makes of the page name', async () => {
		const view = await frame();
		// The page's name is its tab's: People › Users
		expect(document.title).toBe('Users - Acme');
		view.unmount();
		await frame({ title: (page: string) => `Viewing as olga - ${page}` });
		expect(document.title).toBe('Viewing as olga - Users');
	});

	test('Ctrl+K opens the search with what the product adds', async () => {
		await frame({
			search: {
				actions: [{ id: 'sign-out', title: 'Sign out', keywords: 'log out', icon: 'logout' }]
			}
		});
		await userEvent.keyboard('{Control>}k{/Control}');
		const box = await screen.findByRole('combobox');
		await userEvent.type(box, 'sign');
		expect(screen.getByRole('option', { name: /Sign out/ })).toBeInTheDocument();
	});

	test('the idle warning shows what the product says', async () => {
		const guard = { warning: 60, deadline: Date.now() + 60_000, ending: null };
		await frame({ idle: { guard, onstay: () => {}, ondismiss: () => {} } });
		expect(screen.getByRole('button', { name: 'auth.session_stay_signed_in' })).toBeInTheDocument();
	});
});

describe("the product's settings", () => {
	test('addresses that match only themselves are the product’s', () => {
		const nav = owner;
		// The sample product says /admin is its own page, not the parent of /admin/x
		expect(findNavMatch(nav, '/admin/unknown').entry).toBeNull();
		setupKit({ ...host(), exactPaths: ['/'] });
		expect(findNavMatch(nav, '/admin/unknown').entry?.href).toBe('/admin');
	});

	test("the kit's browser keys carry the product's prefix", () => {
		expect(PREF.lang).toBe('acme_lang');
		expect(recentKey('7')).toBe('acme_search_recent:7');
		setupKit({ ...host(), storagePrefix: 'other_' });
		expect(PREF.a11y).toBe('other_accessibility');
	});

	test("switching the language loads the product's strings and saves through the product's save", async () => {
		setStrings('en', 'ltr', {}, [
			{ code: 'en', name: 'English', native: 'English', flag: 'en', rtl: false },
			{ code: 'ar', name: 'Arabic', native: 'العربية', flag: 'ar', rtl: true }
		]);
		sample.calls.loadStrings.mockResolvedValue({ common: { close: 'إغلاق' } });
		const save = vi.fn(async () => {});
		await switchLanguage('ar', save);
		expect(sample.calls.loadStrings).toHaveBeenCalledWith('ar');
		expect(save).toHaveBeenCalledWith('ar');
		expect(i18n.lang).toBe('ar');
		expect(document.documentElement.dir).toBe('rtl');
		setStrings('en', 'ltr', {});
	});
});
