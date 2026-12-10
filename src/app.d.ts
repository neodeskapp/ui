// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	// The Pages build of the playground names the design concepts (ConceptSwitch.svelte)
	interface ImportMetaEnv {
		readonly VITE_UI_CONCEPTS?: string;
		readonly VITE_UI_CONCEPT?: string;
		readonly VITE_UI_ROOT?: string;
	}
	namespace App {
		interface Error {
			message: string;
			status?: number;
		}
	}
}

export {};
