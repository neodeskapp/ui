/**
 * The playground in a browser: every component page and the frame of both
 * products, in light and dark, at desktop and phone width. axe finds
 * nothing, and each screenshot matches its picture in e2e/shots, so a
 * change to a component shows up in the pull request.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { SECTIONS } from '../src/routes/playground/sections.ts';

const THEMES = ['light', 'dark'] as const;

// One clock for every picture: "2 minutes ago" and dates read the same in each run
test.beforeEach(async ({ page }) => {
	await page.clock.setFixedTime(new Date('2026-12-09T10:00:00Z'));
});

async function settle(page: Page) {
	await page.evaluate(() => document.fonts.ready);
	// The galleries copy :hover and :focus rules to classes once the fonts are there
	if (await page.locator('#kit').count())
		await page.locator('style[data-kit-states]').waitFor({ state: 'attached' });
}

async function noAxeViolations(page: Page) {
	// The WCAG rules, as the products' own browser tests run them
	const result = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
		.analyze();
	const found = result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
	expect(found).toEqual([]);
}

for (const theme of THEMES) {
	for (const section of SECTIONS) {
		test(`${section.title}, ${theme}`, async ({ page }) => {
			await page.goto(`/components/${section.id}${theme === 'dark' ? '?theme=dark' : ''}`);
			await expect(page.getByRole('heading', { level: 1, name: section.title })).toBeVisible();
			await settle(page);
			await expect(page).toHaveScreenshot(`components-${section.id}-${theme}.png`, { fullPage: true });
			await noAxeViolations(page);
		});
	}
}

const FRAMES = [
	{ brand: 'neopbx', path: '/admin/people', title: 'People' },
	{ brand: 'neodesk', path: '/support/devices', title: 'Devices' }
] as const;

for (const theme of THEMES) {
	for (const f of FRAMES) {
		const url = `/frame/${f.brand}${f.path}${theme === 'dark' ? '?theme=dark' : ''}`;

		test(`the ${f.brand} frame, ${theme}`, async ({ page }) => {
			await page.goto(url);
			await expect(page.getByRole('heading', { level: 1, name: f.title })).toBeVisible();
			await settle(page);
			await expect(page).toHaveScreenshot(`frame-${f.brand}-${theme}.png`);
			await noAxeViolations(page);
		});

		test(`the ${f.brand} frame at phone width, with the entry sheet, ${theme}`, async ({ page }) => {
			await page.setViewportSize({ width: 390, height: 844 });
			await page.goto(url);
			await expect(page.getByRole('heading', { level: 1, name: f.title })).toBeVisible();
			await settle(page);
			await expect(page).toHaveScreenshot(`frame-${f.brand}-phone-${theme}.png`);
			await page.locator('.phone-menu-trigger').click();
			await expect(page.locator('.sheet-bottom')).toBeVisible();
			await expect(page).toHaveScreenshot(`frame-${f.brand}-phone-sheet-${theme}.png`);
			await noAxeViolations(page);
		});
	}
}

for (const theme of THEMES) {
	const q = theme === 'dark' ? '&theme=dark' : '';

	test(`the NeoDesk frame with the product's parts in its places, ${theme}`, async ({ page }) => {
		await page.goto(`/frame/neodesk/support/devices?parts=1${q}`);
		await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible();
		await settle(page);
		await expect(page).toHaveScreenshot(`frame-neodesk-parts-${theme}.png`);
		await noAxeViolations(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await expect(page.getByRole('button', { name: 'Quick support' })).toBeVisible();
		await expect(page).toHaveScreenshot(`frame-neodesk-parts-phone-${theme}.png`);
	});

	test(`a page that takes the whole window, with the drawer open, ${theme}`, async ({ page }) => {
		await page.goto(`/frame/neodesk/support/devices?focus=1${q}`);
		await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible();
		await settle(page);
		await expect(page).toHaveScreenshot(`frame-neodesk-focus-${theme}.png`);
		await page.getByRole('button', { name: 'Open menu' }).click();
		await expect(page.getByRole('dialog', { name: 'Support' })).toBeVisible();
		await expect(page).toHaveScreenshot(`frame-neodesk-focus-drawer-${theme}.png`);
		await noAxeViolations(page);
	});
}

test('the frame: search, account menu, bell and the viewing-as bar', async ({ page }) => {
	await page.goto('/frame/neopbx/admin/people?viewing=1');
	await expect(page.getByRole('region', { name: /Viewing as Olga Berg/ })).toBeVisible();
	await settle(page);
	await expect(page).toHaveScreenshot('frame-viewing-as.png');

	await page.keyboard.press('Control+k');
	const box = page.getByRole('combobox');
	await box.fill('time');
	await expect(page.getByRole('option', { name: /Time zone/ })).toBeVisible();
	// The records come a moment after typing stops
	await expect(page.getByRole('option', { name: /Erika Mustermann/ })).toBeVisible();
	await expect(page).toHaveScreenshot('frame-search.png');
	await noAxeViolations(page);
	await page.keyboard.press('Escape');

	await page
		.getByRole('button', { name: /Erika Mustermann/ })
		.first()
		.click();
	await expect(page.getByRole('menu', { name: 'Account' })).toBeVisible();
	await expect(page).toHaveScreenshot('frame-account-menu.png');
	await page.keyboard.press('Escape');

	await page
		.getByRole('button', { name: /Notifications/ })
		.first()
		.click();
	await expect(page.getByRole('menuitem', { name: /New voicemail/ })).toBeVisible();
	await expect(page).toHaveScreenshot('frame-notifications.png');
});

test('between phone and desktop the top bar fits: the search field gives way to the buttons', async ({
	page
}) => {
	await page.setViewportSize({ width: 768, height: 900 });
	await page.goto('/frame/neodesk/support/devices?parts=1');
	await expect(page.getByRole('heading', { level: 1, name: 'Devices' })).toBeVisible();
	const over = await page.evaluate(() => {
		const bar = document.querySelector('.topbar')!.getBoundingClientRect();
		return [...document.querySelectorAll('.topbar *')]
			.map((el) => el.getBoundingClientRect())
			.filter((r) => r.width > 0 && r.right > bar.right + 1).length;
	});
	expect(over).toBe(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
});

test("a page's own select gets the field style of the kit's Select from the base styles", async ({
	page
}) => {
	await page.goto('/components/kit-fields');
	const look = (sel: string) =>
		page
			.locator(sel)
			.first()
			.evaluate((el) => {
				const c = getComputedStyle(el);
				return [c.appearance, c.borderTopColor, c.borderRadius, c.minHeight, c.backgroundImage];
			});
	const own = await look('select.kit-bare-select');
	expect(own[0]).toBe('none');
	expect(own).toEqual(await look('select.form-select'));
});

test('in a Windows contrast theme the chosen row of a choice list has a frame', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active' });
	await page.goto('/components/kit-checks');
	const chosen = page.locator('.choice:has(input:checked)').first();
	await expect(chosen).toBeVisible();
	expect(await chosen.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
});

test('flush text buttons keep symmetric padding and their focus outline inside a clipped column', async ({
	page
}) => {
	await page.goto('/components/kit-buttons');
	const examples = page.locator('.flush-example');
	await expect(examples).toHaveCount(8);
	for (const direction of ['ltr', 'rtl']) {
		for (const index of [0, 4]) {
			const example = examples.nth(index);
			await example.evaluate((el, dir) => el.setAttribute('dir', dir), direction);
			const button = example.getByRole('button', { name: 'Upload' });
			const geometry = await button.evaluate((el) => {
				const style = getComputedStyle(el);
				const rtl = style.direction === 'rtl';
				const start = (rect: DOMRect) => (rtl ? -rect.right : rect.left);
				const parent = el.parentElement!;
				return {
					frameStart: start(el.getBoundingClientRect()),
					contentStart: start(el.firstElementChild!.getBoundingClientRect()),
					columnStart: start(parent.firstElementChild!.getBoundingClientRect()),
					clipStart: start(parent.getBoundingClientRect()),
					startPadding: parseFloat(style.paddingInlineStart) + parseFloat(style.borderInlineStartWidth),
					endPadding: parseFloat(style.paddingInlineEnd) + parseFloat(style.borderInlineEndWidth),
					overflow: getComputedStyle(parent).overflow
				};
			});
			expect(geometry.startPadding, `${direction}, example ${index}`).toBe(geometry.endPadding);
			expect(geometry.startPadding).toBeGreaterThan(0);
			expect(geometry.contentStart).toBe(geometry.columnStart);
			expect(geometry.frameStart).toBeGreaterThanOrEqual(geometry.clipStart);
			expect(geometry.overflow).toBe('hidden');
		}
	}

	const button = examples.first().getByRole('button', { name: 'Upload' });
	const background = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
	await button.hover();
	await expect(button).not.toHaveCSS('background-color', background);
	await page.mouse.move(0, 0);

	for (const forcedColors of ['none', 'active'] as const) {
		await page.emulateMedia({ forcedColors });
		await page.keyboard.press('Tab');
		await button.focus();
		await expect(button).toBeFocused();
		await expect(button).toHaveCSS('outline-style', 'solid');
		await expect(button).toHaveCSS('outline-offset', '-2px');
	}

	await examples.first().evaluate((el) => el.style.setProperty('--flush-start-gutter', '0px'));
	await expect(button).toHaveCSS('margin-inline-start', '0px');
});

test("in a narrow column a row's actions keep their size and the title gives way", async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto('/components/x-lists');
	const actions = page.locator('.list-row .row-actions').first();
	await expect(actions).toBeVisible();
	const button = actions.getByRole('button').first();
	const box = await button.boundingBox();
	expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
	expect(await button.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

test('the start page links every component page', async ({ page }) => {
	await page.goto('/');
	for (const s of SECTIONS)
		await expect(page.getByRole('link', { name: s.title, exact: true })).toBeVisible();
	await noAxeViolations(page);
});

// The sample console's pages (src/routes/playground/console): axe finds
// nothing in either theme, also at phone width
const CONSOLE = [
	{ brand: 'neopbx', path: '/admin', title: 'Home' },
	{ brand: 'neopbx', path: '/admin/people/extensions', title: 'People' },
	{ brand: 'neopbx', path: '/admin/settings/server', title: 'Settings' },
	{ brand: 'neopbx', path: '/admin/people/departments', title: 'People' },
	{ brand: 'neopbx', path: '/admin/lines', title: 'Lines' },
	{ brand: 'neodesk', path: '', title: 'Home' },
	{ brand: 'neodesk', path: '/manage/users', title: 'Users' },
	{ brand: 'neodesk', path: '/settings/general', title: 'General' },
	{ brand: 'neodesk', path: '/support/chat', title: 'Chat' }
] as const;

for (const theme of THEMES) {
	for (const c of CONSOLE) {
		test(`the sample console, ${c.brand}${c.path || ' home'}, ${theme}`, async ({ page }) => {
			await page.goto(`/frame/${c.brand}${c.path}${theme === 'dark' ? '?theme=dark' : ''}`);
			await expect(page.getByRole('heading', { level: 1, name: c.title })).toBeVisible();
			await settle(page);
			await noAxeViolations(page);
			await page.setViewportSize({ width: 390, height: 844 });
			await noAxeViolations(page);
		});
	}
}

test('the sample console: a row opens its sheet, the row menu asks before deleting, the settings list their changes', async ({
	page
}) => {
	await page.goto('/frame/neodesk/manage/users');
	await page.getByRole('rowheader', { name: /Lukas Meyer/ }).click();
	const sheet = page.getByRole('dialog', { name: 'Lukas Meyer' });
	await expect(sheet.getByText('lukas@fernhill-it.de').first()).toBeVisible();
	await noAxeViolations(page);
	await sheet.getByRole('button', { name: 'Close' }).last().click();
	await expect(sheet).toBeHidden();

	await page.getByRole('button', { name: 'Actions for Tom Albers' }).click();
	await page.getByRole('menuitem', { name: /Remove user/ }).click();
	const ask = page.getByRole('alertdialog').or(page.getByRole('dialog', { name: 'Remove user?' }));
	await expect(ask).toBeVisible();
	await ask.getByRole('button', { name: 'Remove user' }).click();
	await expect(page.getByRole('rowheader', { name: /Tom Albers/ })).toBeHidden();

	await page.goto('/frame/neodesk/settings/general');
	await expect(page.getByText('2 unsaved changes')).toBeVisible();
	await page.getByRole('button', { name: 'Discard' }).click();
	await expect(page.getByText('2 unsaved changes')).toBeHidden();
});
