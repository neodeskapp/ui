/**
 * A product for the kit's tests: the data setupKit reads, as $state the
 * tests change, and the callbacks as mocks they look at.
 *
 *   sample.user = { ...SAMPLE_USER, roleLabel: 'Viewer' };
 *   expect(sample.calls.signOut).toHaveBeenCalled();
 */
import { SvelteMap } from 'svelte/reactivity';
import { vi } from 'vitest';
import { setupKit, type KitUser } from '../../../src/lib/kit/host.ts';
import KIT_STRINGS from '../../../src/lib/kit/strings.json';
import type { NavArea, NavEntry } from '../../../src/lib/shell/nav-model.ts';
import type { KitNotification } from '../../../src/lib/shell/NotificationsMenu.svelte';

export const SAMPLE_USER: KitUser = {
	id: '7',
	username: 'jdoe',
	displayName: 'Jane Doe',
	roleLabel: 'Admin',
	avatarVersion: null
};

class Sample {
	appName = $state('Acme');
	/** railLogo hands a picture; false: the product has no logo */
	logo = $state(true);
	serverName = $state('');
	appVersion = $state('');
	nav = $state.raw<readonly NavArea[]>([]);
	user = $state.raw<KitUser | null>(null);
	isOwner = $state(false);
	/** Permissions canWrite says yes to */
	writable = $state.raw<readonly string[]>([]);
	badges = $state.raw<Record<string, number>>({});
	avatarVersions = new SvelteMap<string, string>();
	avatarIds = new SvelteMap<string, string>();
	calls = {
		chooseLanguage: vi.fn(async (_code: string) => {}),
		chooseTheme: vi.fn(async (_choice: string) => true),
		signOut: vi.fn(async () => {}),
		saveA11y: vi.fn(async (_s: unknown): Promise<unknown> => undefined),
		loadStrings: vi.fn(async (_code: string): Promise<Record<string, unknown>> => ({})),
		refreshAvatars: vi.fn(() => {})
	};
}

export let sample = new Sample();

/** An error of the sample product's API: a message for people and maybe a field */
export class SampleApiError extends Error {
	constructor(
		message: string,
		readonly field: string | null = null
	) {
		super(message);
	}
}

/** A fresh sample product, handed to the kit */
export function useSampleHost(): Sample {
	sample = new Sample();
	const s = sample;
	setupKit({
		storagePrefix: 'acme_',
		appName: () => s.appName,
		serverName: () => s.serverName,
		appVersion: () => s.appVersion,
		railLogo: (dark) => (s.logo ? `/img/acme-${dark ? 'dark' : 'light'}.svg` : ''),
		helpLinks: () => [
			{ href: 'https://docs.example.com', icon: 'menu_book', label: 'Documentation' },
			{ href: 'https://code.example.com', icon: 'code', label: 'Source code' }
		],
		nav: () => s.nav,
		areaOrder: ['admin', 'supervisor', 'phone'],
		exactPaths: ['/', '/admin'],
		fallbackHref: '/phone',
		entryBadge: (_a: NavArea, e: NavEntry) => s.badges[e.id] ?? 0,
		user: () => s.user,
		canWrite: (p) => s.writable.includes(p),
		isOwner: () => s.isOwner,
		accountHref: '/account',
		avatarUrl: (id, version) => `/people/${id}/picture?v=${version}`,
		avatars: { versions: s.avatarVersions, ids: s.avatarIds, refresh: s.calls.refreshAvatars },
		loadStrings: s.calls.loadStrings,
		chooseLanguage: s.calls.chooseLanguage,
		chooseTheme: s.calls.chooseTheme,
		signOut: s.calls.signOut,
		saveA11y: s.calls.saveA11y,
		readError: (err) => (err instanceof SampleApiError ? { message: err.message, field: err.field } : null)
	});
	return s;
}

/** The sample product's notifications: load() asks `fetchItems` */
export class SampleFeed {
	items = $state.raw<readonly KitNotification[]>([]);
	unread = $state(0);
	loaded = $state(false);
	failed = $state(false);
	readonly fetchItems: () => Promise<readonly KitNotification[]>;

	constructor(fetchItems: () => Promise<readonly KitNotification[]>) {
		this.fetchItems = fetchItems;
	}

	async load(): Promise<void> {
		try {
			const items = await this.fetchItems();
			this.items = items;
			this.unread = items.filter((n) => !n.read).length;
			this.loaded = true;
			this.failed = false;
		} catch (err) {
			this.failed = true;
			throw err;
		}
	}

	markRead = vi.fn(async (id: string) => {
		this.items = this.items.map((n) => (n.id === id ? { ...n, read: true } : n));
		this.unread = this.items.filter((n) => !n.read).length;
	});

	markAllRead = vi.fn(async () => {
		this.items = this.items.map((n) => ({ ...n, read: true }));
		this.unread = 0;
	});
}

/** The kit's English strings (kit/strings.json) as the tree setStrings takes */
export function kitStrings(): Record<string, unknown> {
	const tree: Record<string, unknown> = {};
	for (const [key, text] of Object.entries(KIT_STRINGS as Record<string, string>)) {
		const parts = key.split('.');
		let node = tree;
		for (const part of parts.slice(0, -1)) node = (node[part] ??= {}) as Record<string, unknown>;
		node[parts.at(-1)!] = text;
	}
	return tree;
}
