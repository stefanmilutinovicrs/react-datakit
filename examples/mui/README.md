# MUI example

A task list in [MUI](https://mui.com/material-ui/) with a react-datakit `FilterBar` over the table, and a dialog with a `Combobox` and a `DateRangePicker`. `react-datakit/bridges/mui.css` gives the components the colors and radius of the MUI theme, in light and dark, and render props put MUI's `InputBase` and `MenuItem` inside the `Combobox`.

It needs react-datakit 0.6.0, the first version with the bridge. Until that is on npm, `npm run build` works only with the package built from this repo: run `npm run check:examples` in the repo root.

It needs Node.js 20.19+ or 22.12+, which Vite requires; `.nvmrc` has the version the repo uses.
