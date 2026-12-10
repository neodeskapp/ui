import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { useSampleHost } from './helpers/sample-host.svelte.ts';

// Every test starts with a fresh sample product handed to the kit
useSampleHost();
beforeEach(() => {
	useSampleHost();
});
