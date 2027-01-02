# react-datakit

## 0.7.1

### Patch Changes

- [#61](https://github.com/stefanmilutinovicrs/react-datakit/pull/61) [`4e8393a`](https://github.com/stefanmilutinovicrs/react-datakit/commit/4e8393ad1b06ad0f4060ee6a5ae40071b46a2616) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - - MultiSelect: "… removed" is no longer announced again after the list opens and closes, when the option may already be selected again.
  - FilterBar schema: `validateFilter` and `filtersToSearchParams` no longer throw on a value of the wrong type, such as a number in a text field or `null` in a date field. `validateFilter` returns an `invalid` issue, and `filtersToSearchParams` leaves the filter out. An enum key that isn't a string is now `invalid` instead of `unknown-item`.
  - `createRowFilter` and `createTableFilters`: a filter with such a value, or with a date that doesn't exist, no longer throws. It matches no rows, and is reported in development.

- [#60](https://github.com/stefanmilutinovicrs/react-datakit/pull/60) [`29dd836`](https://github.com/stefanmilutinovicrs/react-datakit/commit/29dd8363e4bcf79f344c89277bf0387a833f2135) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Five fixes in FilterBar:
  
  - When `value` changes from outside while an editor or an operator menu is open and its filter is no longer there, the popup closes. Before, what was typed could be written into another filter.
  - A message from a date field's `validate` is now shown in the calendar dialog and announced; the dialog stays open. An enum field's message is shown too.
  - The options of an enum editor stay visible while its dialog is open, also when focus leaves the search input.
  - Text with a thousands separator, such as `1,000`, is now an error in the number editor instead of the number 1. `1,5` and `0,125` are still decimals. `1,125` is an error too, because it looks the same as a thousand: write `1,1250`.
  - Clicking the operator of a new filter opens its menu instead of removing the filter. With the keyboard, Alt+ArrowUp (Option+Up on macOS) in the value editor of a new filter does the same while nothing is typed.

- [#58](https://github.com/stefanmilutinovicrs/react-datakit/pull/58) [`e9f1687`](https://github.com/stefanmilutinovicrs/react-datakit/commit/e9f16870c3d862b06c2352e62e928619907ef7ba) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Four fixes:
  
  - All components: a `ref` callback that returns a cleanup function (React 19) now gets its cleanup called on unmount, instead of a call with `null`.
  - DateRangePicker and FilterBar: a date in a time zone that skipped that day or its midnight, such as `2011-12-30` in `Pacific/Apia`, no longer throws. A skipped day matches no rows and can't be picked on its own.
  - Combobox, MultiSelect and FilterBar: keys that belong to an input method, such as the Enter that confirms Japanese, Chinese or Korean text, no longer select an option, apply a filter or close a popup.
  - DateRangePicker: a preset that lies completely outside `minDate` and `maxDate` is now disabled. Before, it selected the limit itself, so "Last month" could select today.

## 0.7.0

### Minor Changes

- [#49](https://github.com/stefanmilutinovicrs/react-datakit/pull/49) [`3bf1fe6`](https://github.com/stefanmilutinovicrs/react-datakit/commit/3bf1fe61c54c6e83f253951c4783240c77af03cd) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - New `react-datakit/filterbar/match`: `createRowFilter({ fields })` filters any array of rows by the FilterBar's filters, with rules for every built-in operator, `matchers` for your own operators and field types, and `accessors` for cells that aren't a property of the row. It has no React and no `"use client"`, so it also runs on the server.

- [#51](https://github.com/stefanmilutinovicrs/react-datakit/pull/51) [`8069f51`](https://github.com/stefanmilutinovicrs/react-datakit/commit/8069f51bd2baee3f5f1be33b7344b6a877bf0dc3) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - New `react-datakit/filterbar/tanstack`: `createTableFilters({ fields })` connects the FilterBar to TanStack Table 8 and 9. It gives a `filterFn` for the columns and `toColumnFilters`, which turns the filters into the table's `columnFilters` state, also with several filters of one field. It uses the rules, `matchers` and types of `createRowFilter`, and adds no dependency on TanStack Table.

## 0.6.0

### Minor Changes

- [#39](https://github.com/stefanmilutinovicrs/react-datakit/pull/39) [`ebfeadf`](https://github.com/stefanmilutinovicrs/react-datakit/commit/ebfeadfd6031a48f076d3a8bb6fa0b15b280236b) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - New `react-datakit/bridges/mui.css`: import it with `react-datakit/styles.css` and the components use the colors and radius of your MUI theme (with `cssVariables` on), in light and dark.

- [#38](https://github.com/stefanmilutinovicrs/react-datakit/pull/38) [`c03ed47`](https://github.com/stefanmilutinovicrs/react-datakit/commit/c03ed474ba7254d3c2a87776477246c42397f098) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - New `react-datakit/bridges/radix.css`: import it with `react-datakit/styles.css` and the components use the colors, radius and scaling of the nearest Radix Themes `<Theme>`, in light and dark.

- [#35](https://github.com/stefanmilutinovicrs/react-datakit/pull/35) [`2ad6d35`](https://github.com/stefanmilutinovicrs/react-datakit/commit/2ad6d350243e3a5e60dcfc8dc6189d74b991d30e) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - New `react-datakit/bridges/shadcn.css`: import it with `react-datakit/styles.css` and the components use your shadcn/ui colors and radius, including `.dark`.

### Patch Changes

- [#37](https://github.com/stefanmilutinovicrs/react-datakit/pull/37) [`99c882d`](https://github.com/stefanmilutinovicrs/react-datakit/commit/99c882d8fa30df0abc7176552e56636a6a6ebf12) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - DateRangePicker: the focus ring of a day is no longer partly covered by the background of the days next to it and below it.

- [#40](https://github.com/stefanmilutinovicrs/react-datakit/pull/40) [`cf5d666`](https://github.com/stefanmilutinovicrs/react-datakit/commit/cf5d6663da6f6fc26790c9e744f61d96b6d618ca) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Escape inside a dialog now does one thing at a time in Combobox, MultiSelect, DateRangePicker and FilterBar: it closes the open popup, then clears the input, and only then reaches the dialog. This also works after a click on the padding of a popup. Radix dialogs, including shadcn/ui's, need the small `onEscapeKeyDown` handler from the README.
  
  `event.preventDefault()` skips a part's built-in handler only when it is called in the handler you pass to that part, not when the event was already prevented before it.

- [#43](https://github.com/stefanmilutinovicrs/react-datakit/pull/43) [`43a82bb`](https://github.com/stefanmilutinovicrs/react-datakit/commit/43a82bbde6c75ade8271612d9f04cef27f2ce6e7) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Three fixes in the default theme and MultiSelect:
  
  - Popups stay inside short and narrow windows. The Combobox and MultiSelect lists and the FilterBar field picker now open above the field when there is no room below it, and get shorter when they fit on neither side. The DateRangePicker popover and the FilterBar menu and editors move to the top of the window when they fit nowhere else, and scroll inside.
  - MultiSelect: a click below the field is no longer lost when the chips collapse and move the page. They now collapse when the button is released, not when it is pressed.
  - DateRangePicker: in forced colors, the dot of today is visible when today is the first or last day of the range.

## 0.5.0

### Minor Changes

- [#26](https://github.com/stefanmilutinovicrs/react-datakit/pull/26) [`5cb20d2`](https://github.com/stefanmilutinovicrs/react-datakit/commit/5cb20d22053c61621691a1fbeb637fbbd203cd63) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Theme: per-component variables and density. New inputs, read where they are used with today's value as the default, so they work on any element and apply to every component inside it: `--dk-popup-z-index` (`10`), `--dk-popup-offset` (`6px`), `--dk-popup-radius` (`--dk-radius` + 2px, up to 12px), `--dk-list-max-height` (`18rem`, `14rem` in the FilterBar editor), `--dk-field-min-width` (`16rem`), `--dk-daterangepicker-day-size` (`2.25rem`, the day's width; its height is 8/9 of it), `--dk-daterangepicker-month-gap` (`24px`), `--dk-filterbar-value-max-width` (`16rem`), `--dk-filterbar-editor-width` (`18rem`), `--dk-sparkline-stroke-width` (`1.5px`), `--dk-sparkline-area-opacity` (`0.15`) and `--dk-sparkline-marker-size` (`5px`).
  
  New `--dk-density`, a unitless factor that defaults to `1` and inherits. It multiplies vertical padding, gaps, the control height, chip height and day size, but not font sizes, borders, radius or icons; around `0.85` is compact and `1.15` comfortable. A size set explicitly, such as `--dk-control-height`, wins over it.
  
  Components look the same at the defaults. One change: `--dk-control-height` is no longer declared on `:root`. Parts resolve it themselves as `var(--dk-control-height, calc(36px * var(--dk-density, 1)))`, so setting it still works everywhere, but `var(--dk-control-height)` read in your own CSS outside a part is now unset unless you set it. Reading it there was never documented.

- [#25](https://github.com/stefanmilutinovicrs/react-datakit/pull/25) [`cb83ef6`](https://github.com/stefanmilutinovicrs/react-datakit/commit/cb83ef61ef072b487cb84f94f5c6a13cdbe0f173) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Theme: public tokens that your own CSS can read. The theme now resolves read-only outputs, `--dk-color-accent`, `--dk-color-on-accent`, `--dk-color-accent-subtle`, `--dk-color-accent-text`, `--dk-color-surface`, `--dk-color-muted`, `--dk-color-border`, `--dk-color-text`, `--dk-color-text-muted`, `--dk-color-background`, `--dk-color-ring`, `--dk-color-shadow` and `--dk-scheme` (`light` or `dark`), on `:root`, on every element with `data-dk-theme` or `data-dk-accent`, and on every part. Components never read the outputs, so setting one changes nothing.
  
  New inputs: `--dk-background` (`#ffffff` / `#09090b`, the page behind the components; no part paints it), `--dk-ring` (the focus outline and the border of a focused field, the accent by default) and `--dk-shadow` (popup shadows). New `data-dk-theme="inherit"` keeps the scheme and the accent around it and re-resolves the outputs on that element, for inputs set on your own elements.
  
  Every 0.4.0 token keeps working and components look the same. Reading `var(--dk-surface)` and the other color inputs inside a component is deprecated in favor of the outputs and stops working in 1.0.0.

### Patch Changes

- [#27](https://github.com/stefanmilutinovicrs/react-datakit/pull/27) [`11b8c05`](https://github.com/stefanmilutinovicrs/react-datakit/commit/11b8c05a044e8029e766beec7d092bfc9c18d8c3) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Components now work inside a shadow root. A click inside a DateRangePicker popover, a FilterBar menu or editor, or a MultiSelect no longer counts as a click outside. Tab stays inside the DateRangePicker and FilterBar dialogs, the arrow keys move through the FilterBar operator menu, MultiSelect chips are reachable with the arrow keys, and focus returns where it should after a chip is removed or a FilterBar popup closes.

- [#23](https://github.com/stefanmilutinovicrs/react-datakit/pull/23) [`f4f12a3`](https://github.com/stefanmilutinovicrs/react-datakit/commit/f4f12a3ea864d6754ffe6c93950b3d52248281b0) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Theme: the forced-colors rule that hides the focus outline of the Combobox and MultiSelect inputs inside their field now has zero specificity like every other theme rule, so app CSS in a layer before `datakit` can override it. It looks the same.

## 0.4.0

### Minor Changes

- [#17](https://github.com/stefanmilutinovicrs/react-datakit/pull/17) [`5de46fc`](https://github.com/stefanmilutinovicrs/react-datakit/commit/5de46fc00bd6f82fde94da8df248d2bc5add29ff) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Add `FilterBar` (experimental): filters as chips of field, operator and value, like the filter bars of issue trackers, whose value is a plain array that round-trips through the URL.
  
  - Declare fields with `textField`, `numberField`, `dateField`, `enumField` and `multiEnumField` from the new `react-datakit/filterbar/schema` entry. It has no React and no `"use client"`, so a server component can read the filters with `filtersFromSearchParams` and query with them; `filtersToSearchParams` writes them back as `?filter=field.op.value`, keeping the other parameters. Unreadable entries are left out and listed in `errors`, never thrown. Dates are calendar days, so a link means the same days in every time zone; `toDateRange` gives the instants for a query. `Filter<typeof fields>` narrows each filter's value by field and operator.
  - `react-datakit/filterbar` has `FilterBar` and `useFilterBar`. The bar is a WAI-ARIA toolbar with one Tab stop; each chip's operator is a menu button, and its value opens the editor of its type: a text input, a number input (two for a range), the DateRangePicker, or a searchable list of options for enums (one) and multi-enums (several). The field picker is a Combobox grouped by each field's `group`. The value holds only complete filters, and changes are announced to screen readers.
  - Customize with `operators` on a field (pick, translate or add some, e.g. `isEmpty`), custom field types with `editors`, screen reader texts with `labels`, and every part through `data-dk-part`, `className`, `render` and the default theme.
  - The client build imports the schema entry instead of bundling a copy, so apps that also parse the URL on the server ship it once.

- [#13](https://github.com/stefanmilutinovicrs/react-datakit/pull/13) [`685afd5`](https://github.com/stefanmilutinovicrs/react-datakit/commit/685afd537b8d2ad98ab734389579dc6aeda25257) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Add option groups to `Combobox` and `MultiSelect`. `groupBy` on the root puts options under headings, with `items` or `loadOptions`; groups keep the order in which they first appear, and empty ones disappear while filtering. Headings render as the new `GroupLabel` part (`data-dk-part="combobox-group-label"` / `"multiselect-group-label"`), customizable through `<List groupLabel={(group) => …}>`. Options of a group sit in a `role="group"` element named by its heading, also in the virtualized list, so screen readers announce the group of the highlighted option. Arrows and the new PageUp/PageDown keys skip headings; Select all still selects every filtered option across groups.
  
  `ComboboxRow` has a new `group-label` variant, and `ComboboxCore` has `rowGroups`, `getGroupProps` and `getGroupLabelProps`.

- [#19](https://github.com/stefanmilutinovicrs/react-datakit/pull/19) [`6c1134a`](https://github.com/stefanmilutinovicrs/react-datakit/commit/6c1134ac6fdc58c1b59cf8a6e6c2c6f9363653a3) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Add `Sparkline` (`react-datakit/sparkline`), a small chart in plain SVG that renders the same on the server and in the browser. Its parts are `Line` (the default), `Area`, `Bars` (with `xScale="band"`), `Marker` (`at="min" | "max" | "first" | "last"` or an index) and `ReferenceLine`, each a single path with `data-dk-part`. Data is numbers or items read with `itemToValue`; `null`, `undefined` and `NaN` are gaps. `domain` sets the ends of the y axis. The SVG is an image named from `label` and a summary of the values (trend, low, high, last), formatted with `locale` and `formatOptions` and worded through `labels`, or `decorative` when the text next to it says enough. The headless hook is `useSparkline`.

### Patch Changes

- [#18](https://github.com/stefanmilutinovicrs/react-datakit/pull/18) [`0eb32a8`](https://github.com/stefanmilutinovicrs/react-datakit/commit/0eb32a8663803d7453ee47154c7d89141b6d462e) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Fix a hydration mismatch in `DateRangePicker` with a server-rendered value: the formatted value, month headings, day labels and the visible months label now use plain spaces. Node's ICU puts thin spaces around the range dash ("Mar 10 – 14, 2026") where browsers may put plain ones, so the server text did not match the client's.

## 0.3.0

### Minor Changes

- [#10](https://github.com/stefanmilutinovicrs/react-datakit/pull/10) [`b3e65b8`](https://github.com/stefanmilutinovicrs/react-datakit/commit/b3e65b824b72b68a10d6ca5cf63050696d0bd6c2) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - `DateRangePicker.Value` is a new part: the picked range (or a placeholder) inside the trigger, with `className`, `style`, `render`, a ref and `data-placeholder`. `Trigger` renders it by default, so existing code looks and is announced the same. Render it yourself to add an icon to the trigger; the button's name stays the label plus the value. Trigger `children` are no longer wrapped in a hidden span. The hook adds `registerValue`.

### Patch Changes

- [#12](https://github.com/stefanmilutinovicrs/react-datakit/pull/12) [`91c94a6`](https://github.com/stefanmilutinovicrs/react-datakit/commit/91c94a67ec33035c901fef3e263fd92bf30b8f1b) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - MultiSelect: a single click on a chip's remove button always removes the chip. The button no longer takes focus on mousedown, which expanded the chips and could move the button away before mouseup; focus still goes to the input after the click.

## 0.2.2

### Patch Changes

- [#8](https://github.com/stefanmilutinovicrs/react-datakit/pull/8) [`0c4ee2a`](https://github.com/stefanmilutinovicrs/react-datakit/commit/0c4ee2a4824822f53321fc30929edf3a695f9032) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Fix the default theme in Next.js and Vite builds. Their CSS step (Lightning CSS) transpiles `light-dark()` for older browsers, which left every theme color empty or ignored `data-dk-theme` on a subtree. The theme now resolves its colors on each part without `light-dark()`, which also makes it work in Safari 16.2 to 17.4. Tokens, `data-dk-theme` and `data-dk-accent` work as before. The color tokens are now only readable inside components, unless you set them yourself.

## 0.2.1

### Patch Changes

- [#6](https://github.com/stefanmilutinovicrs/react-datakit/pull/6) [`e6dc390`](https://github.com/stefanmilutinovicrs/react-datakit/commit/e6dc390ae379c7178825ae52e052d4481e303377) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - `MultiSelect`: a rejected `onCreate` promise no longer causes an unhandled rejection. Nothing is added, the error is logged in development, and the user can create the value again.

## 0.2.0

### Minor Changes

- [#4](https://github.com/stefanmilutinovicrs/react-datakit/pull/4) [`e9659b8`](https://github.com/stefanmilutinovicrs/react-datakit/commit/e9659b843bf57f1e0a986e83069b4232bcf45e5a) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - New default theme (`react-datakit/styles.css`): neutral grays, one accent color for every active state, 1px borders and a readable date range, with WCAG AA contrast in light and dark.
  
  - Light, dark and auto: components follow `prefers-color-scheme`, and `data-dk-theme="light"` or `"dark"` on any element forces a subtree. The theme no longer sets `color-scheme` on your page's `:root`.
  - Accent presets: `data-dk-accent="indigo"` (default), `"teal"`, `"violet"` or `"blue"` on any element. `--dk-accent` still takes any color, now on any subtree, and every color derived from it follows.
  - Tokens: `--dk-surface`, `--dk-muted`, `--dk-border`, `--dk-text`, `--dk-text-muted`, `--dk-on-accent`, `--dk-accent-subtle` and `--dk-accent-text`. `--dk-accent-soft`, `--dk-accent-strong` and `--dk-focus-ring` are removed.
  - `Combobox.Control` (optional) wraps the input, and the theme draws a search icon and a chevron on it. `Combobox.Count` shows the number of results.
  - `MultiSelect.ChipRemove` shows an icon instead of a × character.
  - Labels keep your page's text color. Popups never round more than 12px, whatever `--dk-radius` is.

## 0.1.0

### Minor Changes

- [`dab48d2`](https://github.com/stefanmilutinovicrs/react-datakit/commit/dab48d24be080b1cb015bdbad5de6c2918fb4f31) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Add `Combobox` (experimental) and `useCombobox`: pick one value from a long or remote list by typing to search, with async loading and virtualization. Available from `react-datakit` and `react-datakit/combobox`.

- [#1](https://github.com/stefanmilutinovicrs/react-datakit/pull/1) [`9c73e57`](https://github.com/stefanmilutinovicrs/react-datakit/commit/9c73e574d359b681093cba92e7ab3f6d57591950) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Add `DateRangePicker` (experimental) and `useDateRangePicker`: pick a range of whole days in a time zone, with presets, in a WAI-ARIA date picker dialog. Available from `react-datakit` and `react-datakit/daterangepicker`.

- [#1](https://github.com/stefanmilutinovicrs/react-datakit/pull/1) [`2fe2589`](https://github.com/stefanmilutinovicrs/react-datakit/commit/2fe25891265ecf975388adf846aa90999323546a) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Every component takes a `labels` option for screen reader texts that no part shows (ARIA names, live region announcements). The English defaults are exported as `defaultComboboxLabels`, `defaultMultiSelectLabels` and `defaultDateRangePickerLabels`.

- [#1](https://github.com/stefanmilutinovicrs/react-datakit/pull/1) [`ad93f3e`](https://github.com/stefanmilutinovicrs/react-datakit/commit/ad93f3e0ad6c45602605b7407f9380d8b4506def) Thanks [@stefanmilutinovicrs](https://github.com/stefanmilutinovicrs)! - Add `MultiSelect` (experimental) and `useMultiSelect`: pick several values from a long or remote list, shown as removable chips. Supports select all, a maximum, creating new values and collapsing chips that don't fit. Available from `react-datakit` and `react-datakit/multiselect`.
