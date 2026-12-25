---
'react-datakit': patch
---

Escape inside a dialog now does one thing at a time in Combobox, MultiSelect, DateRangePicker and FilterBar: it closes the open popup, then clears the input, and only then reaches the dialog. This also works after a click on the padding of a popup. Radix dialogs, including shadcn/ui's, need the small `onEscapeKeyDown` handler from the README.

`event.preventDefault()` skips a part's built-in handler only when it is called in the handler you pass to that part, not when the event was already prevented before it.
