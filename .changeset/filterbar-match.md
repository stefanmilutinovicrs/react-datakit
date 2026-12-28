---
'react-datakit': minor
---

New `react-datakit/filterbar/match`: `createRowFilter({ fields })` filters any array of rows by the FilterBar's filters, with rules for every built-in operator, `matchers` for your own operators and field types, and `accessors` for cells that aren't a property of the row. It has no React and no `"use client"`, so it also runs on the server.
