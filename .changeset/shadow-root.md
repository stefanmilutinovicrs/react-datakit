---
'react-datakit': patch
---

Components now work inside a shadow root. A click inside a DateRangePicker popover, a FilterBar menu or editor, or a MultiSelect no longer counts as a click outside. Tab stays inside the DateRangePicker and FilterBar dialogs, the arrow keys move through the FilterBar operator menu, MultiSelect chips are reachable with the arrow keys, and focus returns where it should after a chip is removed or a FilterBar popup closes.
