/**
 * scripts/imports.mjs writes the `imports` map a product needs: one
 * pattern per folder the kit owns whole, one line per kit file of a shared
 * folder. A kit file that a product's map leaves out would make the product
 * load its own copy, or fail.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
// @ts-expect-error a plain ES module the products run with node; its types are its JSDoc
import { WHOLE, diffImports, kitImports, mergeImports } from '../../../scripts/imports.mjs';

type Map = Record<string, string>;

const lib = path.resolve(__dirname, '../../../src/lib');
const script = path.resolve(__dirname, '../../../scripts/imports.mjs');

function files(dir: string): string[] {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const full = path.join(dir, e.name);
		return e.isDirectory() ? files(full) : [full];
	});
}

describe('the kit lines', () => {
	const map = kitImports() as Map;

	test('every file of a shared folder has a line that points at it', () => {
		const shared = files(lib)
			.map((f) => path.relative(lib, f).split(path.sep).join('/'))
			.filter((f) => !(WHOLE as string[]).includes(f.split('/')[0]!));
		expect(shared.length).toBeGreaterThan(10);
		for (const f of shared) expect(map[`#lib/${f}`]).toBe(`./kit/src/lib/${f}`);
	});

	test('the whole folders take one pattern each, and nothing points at a file that is not there', () => {
		for (const dir of ['ui', 'styles']) expect(map[`#lib/${dir}/*`]).toBe(`./kit/src/lib/${dir}/*`);
		expect(map['#lib/kit/*']).toBeUndefined();
		expect(map['#kit/*']).toBe('./kit/src/lib/*');
		const broken = Object.values(map).filter(
			(target) => !fs.existsSync(path.join(lib, target.replace('./kit/src/lib/', '').replace(/\*$/, '')))
		);
		expect(broken).toEqual([]);
	});
});

describe("a product's map", () => {
	const own: Map = { '#lib': './src/lib/index.ts', '#lib/*': './src/lib/*' };

	test('a map without a kit file says which line is missing, and a renamed one which is stale', () => {
		const full = mergeImports(own) as Map;
		expect(diffImports(full)).toEqual({ missing: [], stale: [] });
		const { ['#lib/shell/Frame.svelte']: _gone, ...without } = full;
		expect(diffImports(without).missing).toEqual([
			'"#lib/shell/Frame.svelte": "./kit/src/lib/shell/Frame.svelte"'
		]);
		const renamed = { ...full, '#lib/shell/Old.svelte': './kit/src/lib/shell/Old.svelte' };
		expect(diffImports(renamed).stale).toEqual(['"#lib/shell/Old.svelte": "./kit/src/lib/shell/Old.svelte"']);
	});

	test("writing keeps the product's lines, with #lib and #lib/* last", () => {
		const merged = mergeImports({
			'#lib/shell/Gone.svelte': './kit/src/lib/shell/Gone.svelte',
			...own,
			'#demo/*': './demo/*'
		}) as Map;
		const keys = Object.keys(merged);
		expect(keys.slice(-3)).toEqual(['#demo/*', '#lib', '#lib/*']);
		expect(keys[0]).toBe('#kit/*');
		expect(merged['#lib/shell/Gone.svelte']).toBeUndefined();
	});

	test('the command fails on a stale map, then --write fixes it in place', () => {
		const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-imports-'));
		const pkg = path.join(dir, 'package.json');
		fs.writeFileSync(pkg, JSON.stringify({ name: 'p', imports: own }, null, '\t') + '\n');
		try {
			expect(() => execFileSync(process.execPath, [script, pkg], { stdio: 'pipe' })).toThrow(
				/missing: "#lib\/shell\/Frame.svelte"/
			);
			execFileSync(process.execPath, [script, '--write', pkg], { stdio: 'pipe' });
			const written = JSON.parse(fs.readFileSync(pkg, 'utf8')) as { imports: Map };
			expect(diffImports(written.imports)).toEqual({ missing: [], stale: [] });
			expect(fs.readFileSync(pkg, 'utf8')).toContain('\n\t"imports"');
			execFileSync(process.execPath, [script, pkg], { stdio: 'pipe' });
		} finally {
			fs.rmSync(dir, { recursive: true, force: true });
		}
	});
});
