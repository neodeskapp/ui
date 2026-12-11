/**
 * The playground's icon font as it ships (static/fonts/MaterialSymbolsOutlined.woff2):
 * typed as text, every glyph name the kit and the playground draw turns into
 * one glyph (the font's `liga` feature), the font is the 20 px design of the
 * pinned Material Symbols source that scripts/build-material-symbols.py names,
 * and the playground loads this file, not a cached older one.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fontName, ligatureReader, woff2Tables } from '../../scripts/font-ligatures.ts';
import { collectCandidateIcons } from '../../scripts/icon-names.ts';

const root = path.resolve(__dirname, '../..');
const fonts = path.join(root, 'static/fonts');
const file = fs.readFileSync(path.join(fonts, 'MaterialSymbolsOutlined.woff2'));
const tables = woff2Tables(new Uint8Array(file));
const glyphOf = ligatureReader(tables);
const versionFile = fs.readFileSync(path.join(fonts, 'MATERIAL_SYMBOLS_VERSION.txt'), 'utf8');
const script = fs.readFileSync(path.join(root, 'scripts/build-material-symbols.py'), 'utf8');

function pinned(name: string): string {
	return new RegExp(`^${name} = "([^"]+)"`, 'm').exec(script)?.[1] ?? '';
}

function recorded(label: string): string {
	return new RegExp(`^${label}: (.+)$`, 'm').exec(versionFile)?.[1]?.trim() ?? '';
}

let scanned: Map<string, Set<string>>;

describe('the playground icon font', () => {
	beforeAll(() => {
		scanned = collectCandidateIcons();
	}, 120_000);

	test('draws one glyph for every icon name the kit and the playground use', () => {
		const missing = [...scanned.keys()].filter((name) => glyphOf(name) === null);
		// Run `node scripts/update-material-symbols.ts` when this fails
		expect(missing).toEqual([]);
		expect(scanned.size).toBeGreaterThan(50);
	});

	test('a name it does not hold stays letters', () => {
		expect(glyphOf('close')).not.toBeNull();
		expect(glyphOf('not_an_icon_name')).toBeNull();
	});

	test('is the 20 px instance of the source the build script pins, as the version file records', () => {
		expect(pinned('COMMIT')).toMatch(/^[0-9a-f]{40}$/);
		expect(pinned('FONT_SHA256')).toMatch(/^[0-9a-f]{64}$/);
		expect(recorded('Upstream commit')).toBe(pinned('COMMIT'));
		expect(recorded('Source SHA-256')).toBe(pinned('FONT_SHA256'));
		expect(recorded('Font version')).toBe(fontName(tables, 5));
		expect(recorded('Axes')).toBe('FILL=0, GRAD=0, opsz=20, wght=400');
	});

	test('the playground loads the file the version file describes', () => {
		const sha = crypto.createHash('sha256').update(file).digest('hex');
		expect(versionFile).toContain(`  sha256: ${sha}`);
		const css = fs.readFileSync(path.join(root, 'src/routes/playground/brands.css'), 'utf8');
		expect(css).toContain(`/fonts/MaterialSymbolsOutlined.woff2?v=${sha.slice(0, 12)}`);
	});
});
