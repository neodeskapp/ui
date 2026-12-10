/**
 * The sample console: which page the frame shows at a product's address,
 * and its sample data. Invented records that read like a small company's
 * server (Fernhill IT). Addresses without a page here show the plain list
 * of the frame's page.
 */
import type { Brand } from '../host.svelte.ts';

export type Tone = 'good' | 'waiting' | 'neutral' | 'warning' | 'danger';

export interface ListRowData {
	id: string;
	title: string;
	sub: string;
	second: string;
	status: { tone: Tone; label: string };
	time: Date;
	facts: { label: string; value: string }[];
}

export interface ListSpec {
	kind: 'list';
	/** Column headings: the record, the second column, the state, the time */
	columns: [string, string, string, string];
	/** The second column holds a person: shown with their initials */
	secondIsPerson: boolean;
	searchLabel: string;
	filters: { value: string; label: string }[];
	add: string;
	rowAction: string;
	rows: ListRowData[];
	/** The add sheet's fields */
	addFields: { label: string; hint?: string; value?: string; width?: 'short' | 'medium' | 'host' }[];
	deleteWord: string;
}

export interface SettingSpec {
	key: string;
	label: string;
	help: string;
	type: 'text' | 'number' | 'switch' | 'select';
	value: string | number | boolean;
	options?: { value: string; label: string }[];
	/** The value the sample changes on load, so the save bar shows */
	changeTo?: string | number | boolean;
}

export interface SettingsSpec {
	kind: 'settings';
	groups: { id: string; title: string; consequence?: string; rows: SettingSpec[] }[];
}

export interface HomeSpec {
	kind: 'home';
	attention: { tone: 'critical' | 'warning'; title: string; detail: string; action: string }[];
	figures: { label: string; value: string }[];
	chart: { label: string; summary: string; labels: string[]; name: string; values: number[] };
	recent: { title: string; sub: string; at: Date }[];
	/** NeoDesk: the values a client needs */
	values?: { label: string; value: string; hidden?: boolean }[];
	valuesTitle?: string;
	primary: string;
}

export interface StateSpec {
	kind: 'empty' | 'error';
	text: string;
	action: string;
}

export type PageSpec = ListSpec | SettingsSpec | HomeSpec | StateSpec;

const ago = (min: number) => new Date(Date.now() - min * 60_000);

const PERSONS: readonly string[] = [
	'Erika Mustermann',
	'Lukas Meyer',
	'Clara Fernhill',
	'Jonas Becker',
	'Mira Schulz',
	'Tom Albers'
];

const sessions: ListSpec = {
	kind: 'list',
	columns: ['Device', 'Technician', 'State', 'Started'],
	secondIsPerson: true,
	searchLabel: 'Search by device, ID or technician',
	filters: [
		{ value: 'all', label: 'All' },
		{ value: 'active', label: 'Active' },
		{ value: 'ended', label: 'Ended' }
	],
	add: 'Start a session',
	rowAction: 'Join',
	deleteWord: 'End session',
	addFields: [
		{ label: 'Device ID', hint: 'The nine digits the person reads to you.', width: 'medium' },
		{ label: 'Reason', value: 'Printer setup' }
	],
	rows: [
		['RECEPTION-01', '900 100 001', 0, 'Remote control', 'good', 'Active', 12],
		['ACCOUNTS-03', '900 100 014', 1, 'File transfer', 'good', 'Active', 38],
		['WAREHOUSE-PC', '900 100 008', 2, 'Remote control', 'neutral', 'Ended', 95],
		['LAB-RPI-01', '900 100 024', 3, 'Terminal', 'neutral', 'Ended', 240],
		['CEO-MACBOOK', '900 100 005', 0, 'Remote control', 'warning', 'Ended early', 1500],
		['DESIGN-IMAC', '900 100 006', 4, 'View only', 'neutral', 'Ended', 2900]
	].map(([title, sub, who, kind, tone, label, min], i) => ({
		id: `s${i}`,
		title: title as string,
		sub: sub as string,
		second: PERSONS[who as number] ?? '',
		status: { tone: tone as Tone, label: label as string },
		time: ago(min as number),
		facts: [
			{ label: 'Device ID', value: sub as string },
			{ label: 'Kind', value: kind as string },
			{ label: 'Relay', value: 'relay-fra-1.fernhill-it.de' },
			{ label: 'Recording', value: i % 2 ? 'Off' : 'On' }
		]
	}))
};

const requests: ListSpec = {
	kind: 'list',
	columns: ['Request', 'From', 'State', 'Opened'],
	secondIsPerson: true,
	searchLabel: 'Search requests',
	filters: [
		{ value: 'open', label: 'Open' },
		{ value: 'all', label: 'All' }
	],
	add: 'New request',
	rowAction: 'Answer',
	deleteWord: 'Close request',
	addFields: [{ label: 'Device ID', width: 'medium' }, { label: 'What it is about' }],
	rows: [
		['Outlook asks for the password again', 'ACCOUNTS-03', 4, 'waiting', 'Waiting', 6],
		['Scanner not found', 'WAREHOUSE-PC', 5, 'waiting', 'Waiting', 41],
		['New monitor flickers', 'RECEPTION-01', 1, 'good', 'Answered', 180]
	].map(([title, dev, who, tone, label, min], i) => ({
		id: `r${i}`,
		title: title as string,
		sub: dev as string,
		second: PERSONS[who as number] ?? '',
		status: { tone: tone as Tone, label: label as string },
		time: ago(min as number),
		facts: [
			{ label: 'Device', value: dev as string },
			{ label: 'Phone', value: '+49 30 23125 1' + (10 + i) },
			{ label: 'Assigned to', value: i === 2 ? 'Lukas Meyer' : 'Nobody yet' }
		]
	}))
};

const users: ListSpec = {
	kind: 'list',
	columns: ['Name', 'Role', 'State', 'Last sign-in'],
	secondIsPerson: false,
	searchLabel: 'Search by name or email',
	filters: [
		{ value: 'all', label: 'All' },
		{ value: 'active', label: 'Active' },
		{ value: 'invited', label: 'Invited' },
		{ value: 'off', label: 'Turned off' }
	],
	add: 'Invite someone',
	rowAction: 'View as',
	deleteWord: 'Remove user',
	addFields: [
		{ label: 'Name', value: '' },
		{ label: 'Email', hint: 'The invitation goes to this address.' },
		{ label: 'Role', value: 'Technician', width: 'medium' }
	],
	rows: [
		['Erika Mustermann', 'erika@fernhill-it.de', 'Owner', 'good', 'Active', 2],
		['Lukas Meyer', 'lukas@fernhill-it.de', 'Technician', 'good', 'Active', 50],
		['Clara Fernhill', 'clara@fernhill-it.de', 'Administrator', 'good', 'Active', 1440],
		['Jonas Becker', 'jonas@fernhill-it.de', 'Technician', 'waiting', 'Invited', 4320],
		['Tom Albers', 'tom@fernhill-it.de', 'Viewer', 'neutral', 'Turned off', 40000]
	].map(([title, mail, role, tone, label, min], i) => ({
		id: `u${i}`,
		title: title as string,
		sub: mail as string,
		second: role as string,
		status: { tone: tone as Tone, label: label as string },
		time: ago(min as number),
		facts: [
			{ label: 'Email', value: mail as string },
			{ label: 'Role', value: role as string },
			{ label: 'Two-factor sign-in', value: i < 3 ? 'Authenticator app' : 'Not set up' },
			{ label: 'Devices they can reach', value: i === 0 ? 'All' : 'Office, Warehouse' }
		]
	}))
};

const audit: ListSpec = {
	kind: 'list',
	columns: ['Event', 'By', 'Result', 'When'],
	secondIsPerson: true,
	searchLabel: 'Search events',
	filters: [
		{ value: 'all', label: 'All' },
		{ value: 'sign-in', label: 'Sign-in' },
		{ value: 'changes', label: 'Changes' }
	],
	add: 'Export',
	rowAction: 'Details',
	deleteWord: 'Hide event',
	addFields: [{ label: 'From', value: '2026-12-01', width: 'medium' }],
	rows: [
		['Signed in', 'From 203.0.113.24', 0, 'good', 'Done', 2],
		['Changed the relay address', 'Settings, Server', 2, 'good', 'Done', 70],
		['Signed in', 'From 198.51.100.7', 3, 'danger', 'Wrong password', 130],
		['Approved a device', 'DESIGN-IMAC', 1, 'good', 'Done', 300]
	].map(([title, sub, who, tone, label, min], i) => ({
		id: `a${i}`,
		title: title as string,
		sub: sub as string,
		second: PERSONS[who as number] ?? '',
		status: { tone: tone as Tone, label: label as string },
		time: ago(min as number),
		facts: [
			{ label: 'Address', value: '203.0.113.' + (24 + i) },
			{ label: 'Browser', value: 'Firefox 140 on Windows' }
		]
	}))
};

const extensions: ListSpec = {
	kind: 'list',
	columns: ['Extension', 'Phone', 'State', 'Last call'],
	secondIsPerson: false,
	searchLabel: 'Search by number, name or phone',
	filters: [
		{ value: 'all', label: 'All' },
		{ value: 'registered', label: 'Registered' },
		{ value: 'offline', label: 'Offline' }
	],
	add: 'Add extension',
	rowAction: 'Call',
	deleteWord: 'Delete extension',
	addFields: [
		{ label: 'Number', value: '207', width: 'short' },
		{ label: 'Name' },
		{ label: 'Department', value: 'Sales', width: 'medium' }
	],
	rows: [
		['Erika Mustermann', '201', 'Yealink T54W', 'good', 'Registered', 3],
		['Lukas Meyer', '202', 'Web phone', 'good', 'Registered', 26],
		['Reception', '200', 'Snom D785', 'good', 'Registered', 1],
		['Clara Fernhill', '203', 'Phone app (Android)', 'neutral', 'Offline', 1500],
		['Warehouse', '210', 'Gigaset N670 base', 'warning', 'Registered, no handset', 300],
		['Meeting room', '220', 'Yealink CP965', 'good', 'Registered', 2880]
	].map(([title, num, phone, tone, label, min], i) => ({
		id: `e${i}`,
		title: title as string,
		sub: num as string,
		second: phone as string,
		status: { tone: tone as Tone, label: label as string },
		time: ago(min as number),
		facts: [
			{ label: 'Number', value: num as string },
			{ label: 'Direct dial', value: '+49 30 23125 ' + num },
			{ label: 'Phone', value: phone as string },
			{ label: 'Voicemail', value: i % 3 ? 'On, after 25 seconds' : 'Off' }
		]
	}))
};

const numbers: ListSpec = {
	kind: 'list',
	columns: ['Number', 'Goes to', 'State', 'Changed'],
	secondIsPerson: false,
	searchLabel: 'Search numbers',
	filters: [
		{ value: 'all', label: 'All' },
		{ value: 'office', label: 'Office hours' },
		{ value: 'closed', label: 'Closed' }
	],
	add: 'Add number',
	rowAction: 'Test call',
	deleteWord: 'Remove number',
	addFields: [{ label: 'Number', value: '+49 30 23125 ', width: 'medium' }, { label: 'Name' }],
	rows: [
		['+49 30 23125 100', 'Main number', 'Menu "Welcome"', 'good', 'Office hours', 600],
		['+49 30 23125 150', 'Support', 'Queue "Support"', 'good', 'Office hours', 3000],
		['+49 30 23125 199', 'Fax', 'Fax to mail', 'good', 'Always on', 9000],
		['+49 800 2312 500', 'Free call', 'Ring group "Sales"', 'warning', 'Closed until 8:00', 12000]
	].map(([title, name, to, tone, label, min], i) => ({
		id: `n${i}`,
		title: title as string,
		sub: name as string,
		second: to as string,
		status: { tone: tone as Tone, label: label as string },
		time: ago(min as number),
		facts: [
			{ label: 'Line', value: i === 3 ? 'sipgate trunk' : 'Telekom SIP trunk' },
			{ label: 'Outside office hours', value: 'Voicemail "Closed"' }
		]
	}))
};

const calls: ListSpec = {
	kind: 'list',
	columns: ['Caller', 'Answered by', 'Result', 'When'],
	secondIsPerson: true,
	searchLabel: 'Search by number or name',
	filters: [
		{ value: 'all', label: 'All' },
		{ value: 'missed', label: 'Missed' },
		{ value: 'out', label: 'Outgoing' }
	],
	add: 'Call',
	rowAction: 'Call back',
	deleteWord: 'Delete entry',
	addFields: [{ label: 'Number', width: 'medium' }],
	rows: [
		['Stadtwerke Berlin', '+49 30 2671 0', 0, 'good', 'Answered, 4:12', 5],
		['+49 171 2299 314', 'Mobile', 1, 'danger', 'Missed', 22],
		['Autohaus Kranz', '+49 30 4402 77', 2, 'good', 'Answered, 0:48', 64],
		['Lukas Meyer', 'Extension 202', 1, 'good', 'Internal, 2:03', 130]
	].map(([title, num, who, tone, label, min], i) => ({
		id: `c${i}`,
		title: title as string,
		sub: num as string,
		second: PERSONS[who as number] ?? '',
		status: { tone: tone as Tone, label: label as string },
		time: ago(min as number),
		facts: [
			{ label: 'Number', value: num as string },
			{ label: 'Came in on', value: '+49 30 23125 100' },
			{ label: 'Recording', value: i ? 'None' : '4:12' }
		]
	}))
};

const desk: Record<string, PageSpec> = {
	'': {
		kind: 'home',
		attention: [
			{
				tone: 'warning',
				title: '10 devices wait to join',
				detail: 'They installed NeoDesk with the invite link from Monday.',
				action: 'Review'
			},
			{
				tone: 'critical',
				title: 'The relay server relay-fra-1 does not answer',
				detail: 'Sessions go through the second relay until it is back.',
				action: 'Open relays'
			}
		],
		figures: [
			{ label: 'Devices', value: '30' },
			{ label: 'Online', value: '14' },
			{ label: 'Sessions today', value: '6' },
			{ label: 'Open requests', value: '3' }
		],
		chart: {
			label: 'Remote sessions per day',
			summary: 'Remote sessions in the last 7 days: 19. Busiest day: Monday, with 6.',
			labels: ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'],
			name: 'Sessions',
			values: [3, 2, 0, 1, 6, 4, 3]
		},
		recent: [
			{ title: 'Lukas Meyer joined ACCOUNTS-03', sub: 'File transfer', at: ago(38) },
			{ title: 'DESIGN-IMAC was approved', sub: 'By Erika Mustermann', at: ago(300) },
			{ title: 'Jonas Becker was invited', sub: 'Role Technician', at: ago(4320) }
		],
		valuesTitle: 'Client setup',
		values: [
			{ label: 'ID server', value: 'desk.fernhill-it.de' },
			{ label: 'Relay server', value: 'desk.fernhill-it.de:21117' },
			{ label: 'Key', value: 'ok8W3pLq0dN2vYc5sR7tH1xE9mA4bF6gJ', hidden: true }
		],
		primary: 'Pair with code'
	},
	'/support/sessions': sessions,
	'/support/requests': requests,
	'/support/devices/groups': {
		kind: 'empty',
		text: 'No groups yet. A group gives several devices the same policy and access.',
		action: 'New group'
	},
	'/support/chat': {
		kind: 'error',
		text: 'The chats did not load: the server did not answer in time.',
		action: 'Try again'
	},
	'/manage/users': users,
	'/manage/audit': audit,
	'/settings/general': {
		kind: 'settings',
		groups: [
			{
				id: 'pg-server',
				title: 'Server',
				consequence: 'Clients set up from now on get the new values.',
				rows: [
					{
						key: 'name',
						label: 'Server name',
						help: 'Shown in the console and on the sign-in page.',
						type: 'text',
						value: 'Fernhill IT',
						changeTo: 'Fernhill IT Berlin'
					},
					{
						key: 'address',
						label: 'Public address',
						help: 'The host name clients use to reach this server.',
						type: 'text',
						value: 'desk.fernhill-it.de'
					},
					{
						key: 'zone',
						label: 'Time zone',
						help: 'For schedules and the audit log.',
						type: 'select',
						value: 'berlin',
						options: [
							{ value: 'berlin', label: 'Europe/Berlin' },
							{ value: 'vienna', label: 'Europe/Vienna' },
							{ value: 'utc', label: 'UTC' }
						]
					}
				]
			},
			{
				id: 'pg-conn',
				title: 'Connections',
				rows: [
					{
						key: 'direct',
						label: 'Direct connections',
						help: 'Computers connect to each other when their networks allow it.',
						type: 'switch',
						value: true
					},
					{
						key: 'guest',
						label: 'Guest links',
						help: 'A link lets someone without an account see one device.',
						type: 'switch',
						value: false,
						changeTo: true
					},
					{
						key: 'idle',
						label: 'End idle sessions after (minutes)',
						help: 'Nobody moved the mouse or typed for this long.',
						type: 'number',
						value: 30
					}
				]
			}
		]
	},
	'/settings/security': {
		kind: 'settings',
		groups: [
			{
				id: 'pg-sign-in',
				title: 'Sign-in',
				rows: [
					{
						key: 'tfa',
						label: 'Require two-factor sign-in',
						help: 'Everyone sets up an authenticator app at the next sign-in.',
						type: 'switch',
						value: false,
						changeTo: true
					},
					{
						key: 'lock',
						label: 'Lock an account after failed sign-ins',
						help: 'It opens again after 15 minutes.',
						type: 'number',
						value: 5
					}
				]
			}
		]
	}
};

const pbx: Record<string, PageSpec> = {
	'/admin': {
		kind: 'home',
		attention: [
			{
				tone: 'critical',
				title: 'The line Telekom SIP trunk is not registered',
				detail: 'Outgoing calls use the sipgate trunk until it is back.',
				action: 'Open the line'
			},
			{
				tone: 'warning',
				title: 'The site Hamburg has no emergency address',
				detail: 'Emergency calls from there go out without a location.',
				action: 'Add the address'
			}
		],
		figures: [
			{ label: 'Calls today', value: '148' },
			{ label: 'Answered', value: '92 %' },
			{ label: 'Waiting now', value: '2' },
			{ label: 'Phones registered', value: '37 of 40' }
		],
		chart: {
			label: 'Calls per hour today',
			summary: 'Calls today: 148. Busiest hour: 10 to 11, with 31.',
			labels: ['8', '9', '10', '11', '12', '13', '14'],
			name: 'Calls',
			values: [12, 24, 31, 27, 14, 19, 21]
		},
		recent: [
			{ title: 'Lukas Meyer changed the office hours', sub: 'Holidays from 24 December', at: ago(25) },
			{ title: 'Extension 207 was added', sub: 'Mira Schulz, Sales', at: ago(190) },
			{ title: 'Backup finished', sub: '412 MB, kept 7', at: ago(600) }
		],
		primary: 'Add extension'
	},
	'/admin/people/extensions': extensions,
	'/admin/people/departments': {
		kind: 'empty',
		text: 'No departments yet. A department groups people for ring groups and the phonebook.',
		action: 'New department'
	},
	'/admin/incoming-calls': numbers,
	'/admin/lines': {
		kind: 'error',
		text: 'The lines did not load: the phone system did not answer in time.',
		action: 'Try again'
	},
	'/phone/calls': calls,
	'/admin/settings/server': {
		kind: 'settings',
		groups: [
			{
				id: 'pg-server',
				title: 'Server',
				rows: [
					{
						key: 'name',
						label: 'Company name',
						help: 'Shown on the sign-in page and in mails.',
						type: 'text',
						value: 'Fernhill IT',
						changeTo: 'Fernhill IT GmbH'
					},
					{
						key: 'host',
						label: 'Public address',
						help: 'Phones and the app reach the system here.',
						type: 'text',
						value: 'pbx.fernhill-it.de'
					},
					{
						key: 'lang',
						label: 'Language of announcements',
						help: 'For callers, when a menu has no recording of its own.',
						type: 'select',
						value: 'de',
						options: [
							{ value: 'de', label: 'German' },
							{ value: 'en', label: 'English' }
						]
					}
				]
			},
			{
				id: 'pg-calls',
				title: 'Calls',
				consequence: 'Applies to the next call.',
				rows: [
					{
						key: 'record',
						label: 'Record calls',
						help: 'Callers hear a note before the call starts.',
						type: 'switch',
						value: false,
						changeTo: true
					},
					{
						key: 'ring',
						label: 'Ring time (seconds)',
						help: 'Before a call goes to voicemail.',
						type: 'number',
						value: 25
					}
				]
			}
		]
	}
};

export function pageFor(brand: Brand, path: string): PageSpec | null {
	return (brand === 'neodesk' ? desk : pbx)[path.replace(/\/$/, '')] ?? null;
}
