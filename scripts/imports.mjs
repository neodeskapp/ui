#!/usr/bin/env node
/**
 * The `imports` map a product needs in its web-ui/package.json so its
 * `#lib/...` paths find the kit's files (README, "How a product uses it").
 *
 * Folders the kit owns whole (ui, styles) take one pattern each; the setup
 * in kit/ is reached as #kit/kit/host.ts. In a folder the kit shares with
 * the product (shell, state, i18n, util and the rest) each kit file gets a
 * line of its own, so a new kit file there needs a new line. This script
 * writes those lines, so none is forgotten:
 *
 *   node kit/scripts/imports.mjs           # from web-ui: says what is missing or stale, exit 1 then
 *   node kit/scripts/imports.mjs --write   # puts the kit's lines into package.json
 *
 * The product's own lines stay: "#lib" and "#lib/*" last (a more specific
 * pattern wins over them), anything else of the product's before them.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The kit's folders that a product has no copy of at all; kit/ itself is reached as #kit/kit/... */
export const WHOLE = ['ui', 'styles', 'kit'];
const PATTERNS = ['ui', 'styles'];

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function files(dir) {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const full = path.join(dir, e.name);
		return e.isDirectory() ? files(full) : [full];
	});
}

/** The kit's lines of the map, as a product at `<web-ui>/kit` needs them, in a stable order */
export function kitImports(kitDir = KIT) {
	const lib = path.join(kitDir, 'src', 'lib');
	const out = { '#kit/*': './kit/src/lib/*' };
	for (const dir of PATTERNS) out[`#lib/${dir}/*`] = `./kit/src/lib/${dir}/*`;
	const shared = files(lib)
		.map((f) => path.relative(lib, f).split(path.sep).join('/'))
		.filter((f) => !WHOLE.includes(f.split('/')[0]))
		.sort();
	for (const f of shared) out[`#lib/${f}`] = `./kit/src/lib/${f}`;
	return out;
}

/** Is this line one of the kit's (it points into ./kit/) */
const isKitLine = (target) => typeof target === 'string' && target.startsWith('./kit/');

/** The product's map with the kit's lines as kitImports says, the product's own lines kept */
export function mergeImports(current, kit = kitImports()) {
	const own = Object.entries(current ?? {}).filter(([, target]) => !isKitLine(target));
	const last = own.filter(([key]) => key === '#lib' || key === '#lib/*');
	const rest = own.filter(([key]) => key !== '#lib' && key !== '#lib/*');
	return Object.fromEntries([...Object.entries(kit), ...rest, ...last]);
}

/** What differs between the product's map and the one it needs: lines to add and lines to drop */
export function diffImports(current, kit = kitImports()) {
	const have = Object.fromEntries(Object.entries(current ?? {}).filter(([, t]) => isKitLine(t)));
	const missing = Object.entries(kit)
		.filter(([key, target]) => have[key] !== target)
		.map(([key, target]) => `"${key}": "${target}"`);
	const stale = Object.entries(have)
		.filter(([key, target]) => kit[key] !== target)
		.map(([key, target]) => `"${key}": "${target}"`);
	return { missing, stale };
}

function main(argv) {
	const write = argv.includes('--write');
	const file = path.resolve(argv.find((a) => !a.startsWith('--')) ?? 'package.json');
	const text = fs.readFileSync(file, 'utf8');
	const pkg = JSON.parse(text);
	const { missing, stale } = diffImports(pkg.imports);
	if (!missing.length && !stale.length) return 0;
	if (write) {
		pkg.imports = mergeImports(pkg.imports);
		const indent = /^[ \t]+/m.exec(text)?.[0] ?? '\t';
		fs.writeFileSync(file, JSON.stringify(pkg, null, indent) + '\n');
		console.warn(`${path.basename(file)}: the kit's imports are written`);
		return 0;
	}
	for (const line of missing) console.error(`missing: ${line}`);
	for (const line of stale) console.error(`stale:   ${line}`);
	console.error('Run "node kit/scripts/imports.mjs --write" in web-ui to fix the imports map.');
	return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
	process.exit(main(process.argv.slice(2)));
