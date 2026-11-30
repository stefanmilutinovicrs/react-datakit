---
'react-datakit': minor
---

Theme: public tokens that your own CSS can read. The theme now resolves read-only outputs, `--dk-color-accent`, `--dk-color-on-accent`, `--dk-color-accent-subtle`, `--dk-color-accent-text`, `--dk-color-surface`, `--dk-color-muted`, `--dk-color-border`, `--dk-color-text`, `--dk-color-text-muted`, `--dk-color-background`, `--dk-color-ring`, `--dk-color-shadow` and `--dk-scheme` (`light` or `dark`), on `:root`, on every element with `data-dk-theme` or `data-dk-accent`, and on every part. Components never read the outputs, so setting one changes nothing.

New inputs: `--dk-background` (`#ffffff` / `#09090b`, the page behind the components; no part paints it), `--dk-ring` (the focus outline and the border of a focused field, the accent by default) and `--dk-shadow` (popup shadows). New `data-dk-theme="inherit"` keeps the scheme and the accent around it and re-resolves the outputs on that element, for inputs set on your own elements.

Every 0.4.0 token keeps working and components look the same. Reading `var(--dk-surface)` and the other color inputs inside a component is deprecated in favor of the outputs and stops working in 1.0.0.
