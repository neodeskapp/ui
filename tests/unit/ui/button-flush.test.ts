import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, test } from 'vitest';
import Button from '../../../src/lib/ui/Button.svelte';
import MenuButton from '../../../src/lib/ui/MenuButton.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Upload</span>' }));

test.each(['secondary', 'ghost', 'danger-quiet'] as const)('a %s text button can sit flush', (variant) => {
	render(Button, { variant, flush: true, size: 'sm', children });
	expect(screen.getByRole('button', { name: 'Upload' })).toHaveClass('btn-sm', 'btn-flush');
});

test.each(['primary', 'danger', 'link'] as const)('a %s button keeps its usual alignment', (variant) => {
	render(Button, { variant, flush: true, children });
	expect(screen.getByRole('button', { name: 'Upload' })).not.toHaveClass('btn-flush');
});

test('a labelled menu can sit flush', () => {
	render(MenuButton, { label: 'Commands', flush: true, children });
	expect(screen.getByRole('button', { name: 'Commands' })).toHaveClass('btn-flush');
});
