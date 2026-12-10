import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// The playground: a static site of every component and the frame, built to build/
export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ pages: 'build', assets: 'build', fallback: 'index.html', strict: true }),
			paths: { base: (process.env.UI_BASE ?? '') as '' | `/${string}`, relative: false },
			compilerOptions: { runes: true }
		})
	],
	server: { port: 5180, strictPort: true },
	build: { target: 'es2022' },
	test: {
		include: ['tests/unit/**/*.test.ts'],
		environment: 'jsdom',
		globals: true,
		setupFiles: ['tests/unit/setup.ts'],
		restoreMocks: true
	},
	resolve: {
		...(process.env.VITEST ? { conditions: ['browser'] } : {})
	}
});
