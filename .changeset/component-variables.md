---
'react-datakit': minor
---

Theme: per-component variables and density. New inputs, read where they are used with today's value as the default, so they work on any element and apply to every component inside it: `--dk-popup-z-index` (`10`), `--dk-popup-offset` (`6px`), `--dk-popup-radius` (`--dk-radius` + 2px, up to 12px), `--dk-list-max-height` (`18rem`, `14rem` in the FilterBar editor), `--dk-field-min-width` (`16rem`), `--dk-daterangepicker-day-size` (`2.25rem`, the day's width; its height is 8/9 of it), `--dk-daterangepicker-month-gap` (`24px`), `--dk-filterbar-value-max-width` (`16rem`), `--dk-filterbar-editor-width` (`18rem`), `--dk-sparkline-stroke-width` (`1.5px`), `--dk-sparkline-area-opacity` (`0.15`) and `--dk-sparkline-marker-size` (`5px`).

New `--dk-density`, a unitless factor that defaults to `1` and inherits. It multiplies vertical padding, gaps, the control height, chip height and day size, but not font sizes, borders, radius or icons; around `0.85` is compact and `1.15` comfortable. A size set explicitly, such as `--dk-control-height`, wins over it.

Components look the same at the defaults. One change: `--dk-control-height` is no longer declared on `:root`. Parts resolve it themselves as `var(--dk-control-height, calc(36px * var(--dk-density, 1)))`, so setting it still works everywhere, but `var(--dk-control-height)` read in your own CSS outside a part is now unset unless you set it. Reading it there was never documented.
