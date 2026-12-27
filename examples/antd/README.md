# Ant Design example

A task list in [Ant Design](https://ant.design/) with a react-datakit `FilterBar` over the table, and a `Modal` with a `Combobox` and a `DateRangePicker`. `src/DatakitTheme.tsx` gives the components the colors, radius and control height of the antd theme, in light and dark.

It needs react-datakit 0.6.0: in 0.5.0, Escape in the modal closes the modal together with an open popup. Until 0.6.0 is on npm, run `npm run check:examples` in the repo root, which builds the example with the package from this repo.

It needs Node.js 20.19+ or 22.12+, which Vite requires; `.nvmrc` has the version the repo uses.
