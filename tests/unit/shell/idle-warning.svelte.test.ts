/**
 * Session time limits (WCAG 2.2.1): the idle warning takes focus and gives
 * it back, is announced, and counts down in words every 10 seconds; the
 * notice before a session's fixed end says when, with time to save. When
 * each notice shows is the product's session guard; here a guard of the
 * test's own.
 */
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import Announcer from '../../../src/lib/ui/Announcer.svelte';
import IdleWarning from '../../../src/lib/shell/IdleWarning.svelte';
import { resetAnnouncer } from '../../../src/lib/ui/announce.svelte.ts';

/** What a product's session guard says */
class Guard {
	warning = $state<number | null>(null);
	deadline = $state<number | null>(null);
	ending = $state<number | null>(null);
}
let guard = new Guard();
const onstay = vi.fn(() => {
	guard.warning = null;
	guard.deadline = null;
});
const ondismiss = vi.fn(() => {
	guard.ending = null;
});
const props = () => ({ guard, onstay, ondismiss });

const regions = () => ({
	polite: document.querySelector('[data-announcer="polite"]')!,
	assertive: document.querySelector('[data-announcer="assertive"]')!
});

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => {
	guard = new Guard();
	resetAnnouncer();
	vi.useRealTimers();
	vi.unstubAllGlobals();
	document.body.replaceChildren();
});

function opener() {
	const b = document.createElement('button');
	b.textContent = 'Where I was';
	document.body.appendChild(b);
	b.focus();
	return b;
}

describe('idle warning', () => {
	test('takes focus on Stay signed in, is announced, and gives focus back when it goes', async () => {
		render(Announcer);
		render(IdleWarning, props());
		const was = opener();
		guard.deadline = Date.now() + 60_000;
		guard.warning = 60;
		flushSync();
		const stay = screen.getByRole('button', { name: 'auth.session_stay_signed_in' });
		expect(stay).toHaveFocus();
		// The idle warning is no dialog: Stay signed in tells the product
		await userEvent.click(stay);
		expect(onstay).toHaveBeenCalledTimes(1);
		guard.deadline = Date.now() + 60_000;
		guard.warning = 60;
		flushSync();
		await vi.advanceTimersByTimeAsync(200);
		expect(regions().assertive.textContent).toContain('auth.session_idle_warning_title');

		guard.warning = null;
		guard.deadline = null;
		flushSync();
		await vi.waitFor(() => expect(was).toHaveFocus());
	});

	test('counts down in words every 10 seconds, politely', async () => {
		render(Announcer);
		render(IdleWarning, props());
		opener();
		guard.deadline = Date.now() + 60_000;
		guard.warning = 60;
		flushSync();
		await vi.advanceTimersByTimeAsync(10_200);
		expect(regions().polite.textContent).toBe('50 seconds left');
		expect(screen.getByText(/in 50 seconds/)).toBeInTheDocument();
		await vi.advanceTimersByTimeAsync(10_000);
		expect(regions().polite.textContent).toBe('40 seconds left');
	});
});

describe('end of the session', () => {
	test('the warning takes focus, says when the session ends, and OK gives focus back', async () => {
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		render(Announcer);
		render(IdleWarning, props());
		const was = opener();
		guard.ending = Date.now() + 5 * 60_000;
		flushSync();
		const ok = screen.getByRole('button', { name: 'OK' });
		expect(ok).toHaveFocus();
		expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(/save your work/i);
		await user.click(ok);
		expect(ondismiss).toHaveBeenCalled();
		expect(screen.queryByRole('alertdialog')).toBeNull();
		await vi.waitFor(() => expect(was).toHaveFocus());
	});
});
