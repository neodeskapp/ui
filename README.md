# Neo UI

The web UI that NeoDesk and NeoPBX share: the design tokens and base styles, the components, the
i18n runtime with the date and number formats, and the console frame (rail, entry list, entry tabs,
top bar, the phone layout with its bottom rail and entry sheet, account menu, language menu, Help,
accessibility panel, search, notifications, idle warning, the "viewing as" bar and the no-access
page).

It started as NeoPBX's console code at neodeskapp/neopbx commit
`4e518e10a40b01b6f0b03224931ae53c2b206a87` (10 December 2026), which NeoPBX had copied from NeoDesk
five days before. Licensed under AGPL-3.0.

## How a product uses it

A product loads this repository as a git submodule at `web-ui/kit`, pinned to a commit, and compiles
the source with its own Svelte, SvelteKit and Vite. There is no npm package and no build step here.

1. **Imports.** The product's `web-ui/package.json` sends its `#lib/...` paths for kit files into the
   submodule. Folders that are all kit take a pattern, single files an entry of their own:

   ```json
   "imports": {
   	"#kit/*": "./kit/src/lib/*",
   	"#lib/ui/*": "./kit/src/lib/ui/*",
   	"#lib/styles/*": "./kit/src/lib/styles/*",
   	"#lib/shell/Frame.svelte": "./kit/src/lib/shell/Frame.svelte",
   	"#lib": "./src/lib/index.ts",
   	"#lib/*": "./src/lib/*"
   }
   ```

   The kit has more files in the folders it shares with a product (`shell`, `state`, `i18n`, `util`,
   `settings`), and each needs its line. `node kit/scripts/imports.mjs` in the product's `web-ui`
   says which lines are missing or stale, and `--write` puts them in; a product's unit test runs it,
   so a new kit file can't be forgotten.

   A kit file's own `#lib/...` imports resolve through this repository's `package.json`, so they
   always land in the kit. The kit's packages (`peerDependencies` here) come from the product's
   `node_modules`, so there is one Svelte in the build. Never run `npm install` inside the submodule
   of a product.

2. **Setup.** Before anything draws, the product calls `setupKit` from `#kit/kit/host.ts` once with
   its data and callbacks: the storage prefix, its name, the navigation, the signed-in person, what
   they may change, picture addresses, how to load strings, save a language, a theme and the
   accessibility settings, sign out, and how to read its API errors. `src/lib/kit/host.ts` lists
   each one.

3. **The frame.** The product's console layout renders `shell/Frame.svelte` around its pages and
   hands it what only it knows: `search` (settings, actions, a function that finds records),
   `notifications` (a feed), `idle` (its session guard), `banner` (bars above the frame) and
   `title`.

4. **Brand.** `styles/tokens.css` holds semantic tokens. The product sets the values in
   `src/lib/kit/brand.ts` (fonts and chart series) in a stylesheet of its own, loaded after
   `tokens.css` and before `base.css`, together with its `@font-face` rules. The product serves the
   fonts, the icon font (`/fonts/MaterialSymbolsOutlined.woff2`) and the language flags
   (`/img/flags/<code>.svg`).

5. **Strings.** The kit names keys like `common.close`; `src/lib/kit/strings.json` lists every key
   it uses with the English text. Translations stay in the product's language files, and a test in
   the product fails when one of these keys is missing in a language.

## The look

The console is flat: a page is one surface, and rows, space and type give it its order instead of
cards and boxes. The values live in the "Look" block of `styles/tokens.css`, which every component
reads.

- **Corners:** 4 px on everything that has a corner (controls, rows, menus, dialogs, sheets, tags,
  the rail). Avatars and status dots stay round.
- **Fields:** one style for inputs, selects, text areas and search fields, the top bar's search
  included: a 1 px outline in the border colour on the page. A bare `<select>` in a product page gets
  the same frame and chevron from `base.css`. The chevron is a background image, so a page that styles
  its select sets `background-color`, not `background`; a page that draws its own arrow sets
  `appearance: auto` or its own background.
- **Actions:** one filled primary button per view. Every other action is a text button in the accent
  colour, with a light accent tint on hover. A ghost button, for an action repeated at every row's
  end or in a toolbar, is in ink with a muted icon.
- **Where you are:** the open area and the open entry are filled and in ink; hover only darkens the
  ink. The open tab and the chosen filter of a segmented control are underlined in ink.
- **Layers:** menus, dialogs, sheets, toasts and tooltips have a line around them and no shadow;
  dialogs and sheets have a scrim behind them. The save bar of a changed form is a line above it, not
  a box.
- **Type:** titles and section headings are semibold; labels, row titles, setting names and table
  headings are medium; error text is regular. Counts next to entries and tabs are in the accent
  colour, never in a state colour.
- **States:** each status tone has its own mark (a filled dot, an hourglass, a ring, a triangle, a
  square), so colour is never the only cue. A toast says its tone in words only when it has no
  title.

For a text button at the start of a column, set `flush` on Button or a labelled MenuButton.
Set `--flush-start-gutter` to the space reserved before the column text, inside its clipping edge.
A column can reserve that space with `padding-inline-start: var(--flush-start-gutter)`.
Use `calc(var(--control-pad-x) + 1px)` for the default size or
`calc(var(--control-pad-x-sm) + 1px)` for the small size. Both sizes keep their usual padding.

## Change a component

1. Work in a branch of this repository: `npm ci`, then `npm run dev` opens the playground on port
   5180 with every component in every state, in light and dark, with NeoDesk's and NeoPBX's
   colours.
2. Change the component and its test in `tests/unit`. A test fails without the change.
3. `npm run lint`, `npm run check` and `npm test`. CI also runs the playground in Chromium with axe
   and compares a screenshot of every component page and of the frame with the pictures in
   `e2e/shots`. The pictures come from Playwright's Linux image, so a change people can see gets new
   ones from CI, and the pull request shows the difference:

   ```sh
   gh workflow run ci.yml --ref my-branch -f update_shots=true
   gh run download <run id> -n shots -D e2e/shots
   ```

4. Once it is merged, each product moves its submodule to the new commit in a pull request of its
   own (Dependabot opens them).

## Try a kit change inside a product before it is merged

In the product's checkout, point the submodule at your branch, stage it, run the product as usual,
and put it back afterwards. The product's build uses the kit at the commit the checkout pins: it
stops on a kit with commits past the pin and moves an older one back, unless the kit's commit is
staged with `git add web-ui/kit`:

```sh
git -C web-ui/kit fetch origin my-branch
git -C web-ui/kit checkout FETCH_HEAD
git add web-ui/kit
cd web-ui && npm run dev
# back to the pinned commit
git restore --staged web-ui/kit
git submodule update web-ui/kit
```

For a branch that is only on your machine, fetch it from your clone of this repository instead:
`git -C web-ui/kit fetch ../../../ui my-branch`.

## Layout

- `src/lib/ui`: the components and their helpers, `ui/settings` the settings rows and drafts
- `src/lib/styles`: `tokens.css`, `base.css`, `a11y.css`
- `src/lib/i18n`: strings, plural rules and every date, time, number and size format
- `src/lib/shell`: the frame and its parts, the nav model, search and the accessibility settings
- `src/lib/state`: theme, my status, pausing live updates
- `src/lib/kit`: `setupKit`, the brand tokens and the string list
- `src/routes`: the playground
