import { defineConfig, devices } from '@playwright/test';

/**
 * The playground in Chromium: axe on every page, and a screenshot of every
 * component page and of the frame, compared with the pictures in
 * e2e/shots. The pictures are made in Playwright's Linux image (CI runs the
 * job in it), so fonts render the same each time:
 *
 *   npm run build && npx playwright test
 *   npx playwright test --update-snapshots   # after a change people can see
 */
export default defineConfig({
	testDir: 'e2e',
	snapshotPathTemplate: '{testDir}/shots/{arg}{ext}',
	timeout: 30_000,
	expect: {
		timeout: 5_000,
		toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixels: 0 }
	},
	fullyParallel: true,
	workers: process.env.CI ? 4 : 3,
	retries: 0,
	reporter: [['list']],
	webServer: {
		command: 'npx vite preview --port 4180 --strictPort',
		url: 'http://localhost:4180/',
		reuseExistingServer: false
	},
	use: {
		baseURL: 'http://localhost:4180',
		trace: 'retain-on-failure'
	},
	projects: [
		{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } }
	]
});
