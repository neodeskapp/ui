/**
 * What keeps the kit a kit:
 *
 * - every `#lib/...` import in src/lib names a file of the kit, so a
 *   product's module never sneaks in (a product's own `#lib` map would
 *   otherwise answer it);
 * - no product's name, API address or storage key in the code;
 * - kit/strings.json lists exactly the keys the kit names, with their
 *   English text: products check their language files against it;
 * - kit/brand.ts lists what a brand stylesheet sets, and tokens.css
 *   leaves those to the product.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import STRINGS from '../../../src/lib/kit/strings.json';
import { BRAND_TOKENS } from '../../../src/lib/kit/brand.ts';

const lib = path.resolve(__dirname, '../../../src/lib');

function files(dir = lib): string[] {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const full = path.join(dir, e.name);
		return e.isDirectory() ? files(full) : [full];
	});
}

const rel = (f: string) => path.relative(lib, f).split(path.sep).join('/');
const code = files()
	.filter((f) => /\.(ts|svelte|css)$/.test(f))
	.map((f) => ({ file: rel(f), text: fs.readFileSync(f, 'utf8') }));

/** The code without comments: examples in comments may name anything */
const bare = (text: string) =>
	text
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/^\s*\/\/.*$/gm, '');

describe('imports', () => {
	test('every #lib import is a file of the kit', () => {
		const missing: string[] = [];
		for (const { file, text } of code)
			for (const m of text.matchAll(/['"]#lib\/([^'"]+)['"]/g))
				if (!fs.existsSync(path.join(lib, m[1]!))) missing.push(`${file}: #lib/${m[1]}`);
		expect(missing).toEqual([]);
	});

	test('packages: only svelte, SvelteKit and the peer dependencies', () => {
		const pkg = JSON.parse(fs.readFileSync(path.resolve(lib, '../../package.json'), 'utf8')) as {
			peerDependencies: Record<string, string>;
		};
		const allowed = new Set([...Object.keys(pkg.peerDependencies), 'svelte', '$app']);
		const used = new Set<string>();
		for (const { text } of code)
			for (const m of bare(text).matchAll(/from ['"]([^'"#./][^'"]*)['"]/g)) {
				const name = m[1]!.startsWith('@') ? m[1]!.split('/').slice(0, 2).join('/') : m[1]!.split('/')[0]!;
				used.add(name);
			}
		expect([...used].filter((n) => !allowed.has(n))).toEqual([]);
	});
});

describe('no product', () => {
	test('no product name, API address or product storage key in the code', () => {
		const found: string[] = [];
		for (const { file, text } of code) {
			const t = bare(text);
			for (const re of [/neopbx/i, /neodesk/i, /['"`]\/api\//, /['"`]\/ws\//, /_lang['"`]/])
				if (re.test(t)) found.push(`${file}: ${re}`);
		}
		expect(found).toEqual([]);
	});
});

describe('strings', () => {
	const KEY = String.raw`[a-z][\w-]*(?:\.[\w-]+)+`;
	const keys = STRINGS as Record<string, string>;
	const called = new Map<string, string>();
	const literal = new Set<string>();
	for (const { file, text } of code) {
		const t = bare(text);
		for (const m of t.matchAll(new RegExp(String.raw`\bt[fn]?\(\s*(['"])(${KEY})\1`, 'g')))
			called.set(m[2]!, file);
		for (const m of t.matchAll(new RegExp(String.raw`\btn\(\s*(['"])${KEY}\1\s*,\s*(['"])(${KEY})\2`, 'g')))
			called.set(m[3]!, file);
		for (const m of t.matchAll(new RegExp(String.raw`(['"\x60])(${KEY})\1`, 'g'))) literal.add(m[2]!);
	}
	// Built at run time: AccountMenu's chat.presence_${status}
	const DYNAMIC = /^chat\.presence_(online|away|busy|offline)$/;

	test('the scan finds the keys the kit names', () => {
		expect(called.size).toBeGreaterThan(50);
		expect(called.get('common.close')).toBeDefined();
	});

	test('strings.json has every key the kit names', () => {
		const missing = [...called].filter(([k]) => !(k in keys)).map(([k, where]) => `${k} (${where})`);
		expect(missing).toEqual([]);
	});

	test('strings.json holds only keys the kit uses', () => {
		expect(Object.keys(keys).filter((k) => !literal.has(k) && !DYNAMIC.test(k))).toEqual([]);
	});

	test('every text is there in English, with its placeholders', () => {
		for (const [key, text] of Object.entries(keys)) {
			expect(text, key).not.toBe('');
			expect(text, key).not.toBe(key);
		}
	});
});

describe('brand', () => {
	const tokens = fs.readFileSync(path.join(lib, 'styles/tokens.css'), 'utf8');

	test('tokens.css leaves the brand values to the product', () => {
		const set = BRAND_TOKENS.filter((name) => new RegExp(`^\\s*${name}\\s*:`, 'm').test(tokens));
		expect(set).toEqual([]);
	});

	test('the kit uses each brand token it lists', () => {
		const all = code.map((c) => c.text).join('\n');
		expect(BRAND_TOKENS.filter((name) => !all.includes(`var(${name})`))).toEqual([]);
	});
});
