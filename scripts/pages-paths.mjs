// Gives every address of the playground its own page in a static build,
// so a link to a page of the console opens on GitHub Pages (which knows no
// fallback page per folder):
//
//   node scripts/pages-paths.mjs <build dir>
//
// The addresses come from the playground's menus and component pages.
// Each one gets a copy of the build's index.html as <address>.html; Pages
// serves /a/b from a/b.html.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = process.argv[2];
if (!dir) {
	console.error('usage: node scripts/pages-paths.mjs <build dir>');
	process.exit(2);
}
const pg = join(dirname(fileURLToPath(import.meta.url)), '../src/routes/playground');

const paths = new Set(['/components']);
for (const m of readFileSync(join(pg, 'sections.ts'), 'utf8').matchAll(/id: '([\w-]+)'/g))
	paths.add(`/components/${m[1]}`);
for (const brand of ['neodesk', 'neopbx']) {
	const base = `/frame/${brand}`;
	paths.add(base);
	const nav = JSON.parse(readFileSync(join(pg, `nav-${brand}.json`), 'utf8'));
	for (const area of nav) {
		const items = [area, ...area.entries, ...area.entries.flatMap((e) => e.tabs)];
		for (const item of items) if (item.href !== '/') paths.add(base + item.href);
	}
}

const index = join(dir, 'index.html');
for (const p of paths) {
	const file = join(dir, `${p.slice(1)}.html`);
	mkdirSync(dirname(file), { recursive: true });
	copyFileSync(index, file);
}
process.stdout.write(`${paths.size} pages in ${dir}\n`);
