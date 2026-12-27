# Tailwind CSS example

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/tailwind"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the Tailwind CSS example in StackBlitz" /></a>

An accounts page styled with [Tailwind CSS](https://tailwindcss.com/) classes only, without `react-datakit/styles.css`: a `FilterBar` over a table with sparklines, and an edit panel with a `Combobox`, a `MultiSelect` and a `DateRangePicker`, in light and dark.

Each file in `src/components` holds one component with all of its class names at the top, so you can copy one without the others. They use Tailwind's own colors and need no configuration, except that `dark:` follows the `.dark` class (see `src/index.css`).

Run it with `npm install` and `npm run dev`. It needs Node.js 20.19+ or 22.12+, which Vite requires; `.nvmrc` has the version the repo uses.
