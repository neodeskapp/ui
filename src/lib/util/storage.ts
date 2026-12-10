/**
 * Per-browser preferences in localStorage. Never tokens or secrets.
 * Storage can be blocked (private windows, policies), so every access is
 * wrapped and falls back to a value kept for this page only.
 */

import { host } from '#lib/kit/host.ts';

const memory = new Map<string, string>();

export function readPref(key: string): string | null {
	try {
		const v = window.localStorage.getItem(key);
		return v ?? memory.get(key) ?? null;
	} catch {
		return memory.get(key) ?? null;
	}
}

export function writePref(key: string, value: string | null): void {
	if (value === null) memory.delete(key);
	else memory.set(key, value);
	try {
		if (value === null) window.localStorage.removeItem(key);
		else window.localStorage.setItem(key, value);
	} catch {
		/* kept for this page only */
	}
}

export function readJsonPref<T>(key: string, fallback: T): T {
	const raw = readPref(key);
	if (!raw) return fallback;
	try {
		return JSON.parse(raw) as T;
	} catch {
		return fallback;
	}
}

export function writeJsonPref(key: string, value: unknown): void {
	writePref(key, JSON.stringify(value));
}

/**
 * Keys the kit uses, after the product's prefix (setupKit's storagePrefix):
 * "acme_accessibility". A product's boot script that reads a11y before the
 * first paint uses the same name.
 */
export const PREF = {
	get a11y() {
		return `${host().storagePrefix}accessibility`;
	},
	get sidebarWidth() {
		return `${host().storagePrefix}sidebar_width`;
	},
	get lang() {
		return `${host().storagePrefix}lang`;
	},
	get presence() {
		return `${host().storagePrefix}my_presence`;
	}
};
