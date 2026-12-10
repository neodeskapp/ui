/**
 * The playground's view: theme and brand in the address (?theme=dark&brand=neodesk),
 * so a link or a screenshot names exactly what it shows.
 */
import type { Brand } from './host.svelte.ts';

export interface View {
	theme: 'light' | 'dark';
	brand: Brand;
}

export function viewOf(params: { get(name: string): string | null }): View {
	return {
		theme: params.get('theme') === 'dark' ? 'dark' : 'light',
		brand: params.get('brand') === 'neodesk' ? 'neodesk' : 'neopbx'
	};
}

/** An address of the playground with the view's choices (defaults left out) */
export function withView(path: string, view: View): string {
	const q = new URLSearchParams();
	if (view.theme !== 'light') q.set('theme', view.theme);
	if (view.brand !== 'neopbx') q.set('brand', view.brand);
	const s = q.toString();
	return s ? `${path}?${s}` : path;
}
