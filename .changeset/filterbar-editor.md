---
'react-datakit': patch
---

Five fixes in FilterBar:

- When `value` changes from outside while an editor or an operator menu is open and its filter is no longer there, the popup closes. Before, what was typed could be written into another filter.
- A message from a date field's `validate` is now shown in the calendar dialog and announced; the dialog stays open. An enum field's message is shown too.
- The options of an enum editor stay visible while its dialog is open, also when focus leaves the search input.
- Text with a thousands separator, such as `1,000`, is now an error in the number editor instead of the number 1. `1,5` and `0,125` are still decimals. `1,125` is an error too, because it looks the same as a thousand: write `1,1250`.
- Clicking the operator of a new filter opens its menu instead of removing the filter. With the keyboard, Alt+ArrowUp (Option+Up on macOS) in the value editor of a new filter does the same while nothing is typed.
