/**
 * What a product hands to the kit, once, before it draws anything:
 *
 *   setupKit({ storagePrefix: 'neopbx_', appName: () => session.appName, ... });
 *
 * The kit knows no product: no API address, no session, no product name,
 * no page address. Everything it shows that comes from a product's data
 * comes through here (things deep in the tree: the account menu, avatars,
 * the read-only hint) or through the props of the component the product
 * renders (Frame, SearchDialog, NotificationsMenu, IdleWarning,
 * ViewingAsBanner).
 *
 * The functions are read while the kit draws, so a function that reads a
 * product's $state keeps the kit in step with it: `nav: () => session.nav`.
 */

import type { NavArea, NavEntry, NavMatch, NavTab } from '#lib/shell/nav-model.ts';

/** The signed-in person, as the account menu and the no-access page show them */
export interface KitUser {
	id: string;
	username: string;
	/** First and last name, else the username */
	displayName: string;
	/** The role's name in the console language */
	roleLabel: string;
	/** Changes when the picture changes; null without a picture */
	avatarVersion: string | null;
}

/** One link in the Help panel, its label in the console language */
export interface HelpLink {
	href: string;
	icon: string;
	label: string;
}

/** One more item in the account menu, after "Your account" (the label in the console language) */
export interface AccountItem {
	id: string;
	/** A Material Symbols name */
	icon: string;
	label: string;
	/** A console page without the base; or onselect */
	href?: string;
	onselect?: () => void;
}

/** The six accessibility settings (shell/a11y.svelte.ts) as the kit keeps them */
export interface KitA11ySettings {
	reduceMotion: 'system' | 'on' | 'off';
	moreContrast: 'system' | 'on' | 'off';
	underlineLinks: boolean;
	readableFont: boolean;
	noSingleKeyShortcuts: boolean;
	pauseLiveUpdates: boolean;
}

export interface KitHost {
	/** Prefix of every key the kit keeps in localStorage ("neopbx_") */
	storagePrefix: string;

	/** The product's or the install's name: titles, the logo's name, Help */
	appName(): string;
	/** The install's own name over the entry list; '' shows appName */
	serverName(): string;
	/** The version Help shows; '' for none */
	appVersion(): string;
	/** The address of the rail's logo picture for the theme shown now */
	railLogo(dark: boolean): string;
	/** Help panel links (documentation, source code) */
	helpLinks(): readonly HelpLink[];
	/**
	 * The product's own icon meanings, meaning to Material Symbols name
	 * ({ connect: 'desktop_windows' }), for the names the kit's components
	 * take (Icon, Button's icon). The kit's own meanings (ICONS in
	 * util/display.ts) win.
	 */
	icons?: Readonly<Record<string, string>>;
	/**
	 * Relative times and durations in the reader's Formats locale ("vor 2
	 * Stunden" for German formats in an English console), for a product
	 * whose server writes them so; by default they are in the console
	 * language
	 */
	wordsInFormatsLocale?: boolean;

	/** The areas, entries and tabs the signed-in person may open */
	nav(): readonly NavArea[];
	/**
	 * The area a page outside the navigation (the account page) shows beside
	 * the rail, and whose start page "Go to ..." names: the first of these
	 * the person has, else their first area
	 */
	areaOrder: readonly string[];
	/** Addresses that match only themselves, never their sub-pages ('/', an area's home) */
	exactPaths: readonly string[];
	/** The start page when the person has no area at all */
	fallbackHref: string;
	/** A count beside an entry in the entry list; 0 shows none */
	entryBadge?(area: NavArea, entry: NavEntry): number;
	/** A count beside a tab in the tab row under a page's title; 0 shows none */
	tabBadge?(entry: NavEntry, tab: NavTab): number;
	/**
	 * What screen readers hear for a count beside an entry or a tab ("3
	 * waiting"); without it they hear nothing more than the entry's name
	 */
	badgeLabel?(item: NavEntry | NavTab, count: number): string;
	/**
	 * The area, entry and tab of an address, when the product finds them its
	 * own way (old addresses that redirect, tabs named by a query); without
	 * it the longest matching address wins (findNavMatch)
	 */
	matchNav?(
		nav: readonly NavArea[],
		path: string,
		search: { get(name: string): string | null; toString(): string }
	): NavMatch;
	/**
	 * A key that an element of the page takes for itself (a remote screen
	 * that passes every key on): the frame's shortcuts and Help's Escape
	 * leave it alone
	 */
	ownsKey?(e: KeyboardEvent): boolean;

	/** The signed-in person; null before sign-in */
	user(): KitUser | null;
	/** The person may change something with this permission on this page */
	canWrite(permission: string): boolean;
	/** The person holds every permission (the read-only hint never shows) */
	isOwner(): boolean;
	/** The account page the account menu opens, without the base */
	accountHref: string;
	/** More items of the account menu, after the account page */
	accountItems?(): readonly AccountItem[];

	/**
	 * A person's name as the console shows it, from the name a record holds
	 * (an erased account's placeholder in the reader's language). Without
	 * it the name shows as it is.
	 */
	personName?(name: string): string;

	/** The address of a person's picture */
	avatarUrl(id: string, version: string): string;
	/**
	 * Who has a picture, for avatars whose data says nothing about one:
	 * account id to picture version, username to account id. refresh() is
	 * called when such an avatar draws.
	 */
	avatars?: {
		readonly versions: ReadonlyMap<string, string>;
		readonly ids: ReadonlyMap<string, string>;
		refresh(): void;
	};

	/** The strings of a language, for switchLanguage */
	loadStrings(code: string): Promise<Record<string, unknown>>;
	/** Save and apply a language the person picked (account menu, language menu); handles its own errors */
	chooseLanguage(code: string): Promise<void>;
	/** Show and save a theme the person picked; false when the save was refused */
	chooseTheme(choice: 'default' | 'light' | 'dark' | 'system'): Promise<boolean>;
	/** Sign out (after asking) */
	signOut(): Promise<void>;
	/** Store the accessibility settings for the signed-in account; throw to refuse */
	saveA11y(settings: KitA11ySettings): Promise<unknown>;

	/**
	 * A save that failed with an error from the product's API: the message
	 * the person may read and the field it belongs to. null for any other error.
	 */
	readError(err: unknown): { message: string; field: string | null } | null;
}

const blank: KitHost = {
	storagePrefix: 'ui_',
	appName: () => '',
	serverName: () => '',
	appVersion: () => '',
	railLogo: () => '',
	helpLinks: () => [],
	nav: () => [],
	areaOrder: [],
	exactPaths: ['/'],
	fallbackHref: '/',
	user: () => null,
	canWrite: () => true,
	isOwner: () => false,
	accountHref: '/account',
	avatarUrl: () => '',
	loadStrings: async () => ({}),
	chooseLanguage: async () => {},
	chooseTheme: async () => true,
	signOut: async () => {},
	saveA11y: async () => {},
	readError: () => null
};

let current: KitHost = blank;

/** Hand the product's data and callbacks to the kit; call once at start, before anything draws */
export function setupKit(host: Partial<KitHost> & Pick<KitHost, 'storagePrefix'>): void {
	current = { ...blank, ...host };
}

/** What the product handed over (a blank host before setupKit) */
export function host(): KitHost {
	return current;
}
