/** The component pages of the playground: a section of Gallery, SettingsGallery or MoreGallery each */
export const SECTIONS = [
	{ id: 'kit-buttons', title: 'Buttons' },
	{ id: 'kit-icon-buttons', title: 'Icon buttons' },
	{ id: 'kit-menus', title: 'Menu button and menu' },
	{ id: 'kit-fields', title: 'Fields' },
	{ id: 'kit-checks', title: 'Checkboxes and radios' },
	{ id: 'kit-segmented', title: 'Segmented control' },
	{ id: 'kit-tabs', title: 'Tabs' },
	{ id: 'kit-toolbar', title: 'Toolbar' },
	{ id: 'kit-table', title: 'Table' },
	{ id: 'kit-inline', title: 'Inline actions and values' },
	{ id: 'kit-dd', title: 'Data display' },
	{ id: 'kit-sheets', title: 'Sheets and dialogs' },
	{ id: 'x-fields', title: 'More fields' },
	{ id: 'x-forms', title: 'Save bar, status, danger zone' },
	{ id: 'x-feedback', title: 'Toasts, notices, states' },
	{ id: 'x-disclosure', title: 'Disclosure' },
	{ id: 'x-pagination', title: 'Pagination bar' },
	{ id: 'x-people', title: 'Avatars and presence' },
	{ id: 'x-values', title: 'Values' },
	{ id: 'x-text', title: 'Code, steps, flags, QR' },
	{ id: 'x-lists', title: 'Row list and split' },
	{ id: 'x-table', title: 'Table states and selection' },
	{ id: 'x-charts', title: 'Charts' },
	{ id: 'settings', title: 'Settings' },
	{ id: 'states', title: 'Live updates, loading, tooltips' }
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];
