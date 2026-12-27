---
'react-datakit': patch
---

Three fixes in the default theme and MultiSelect:

- Popups stay inside short and narrow windows. The Combobox and MultiSelect lists and the FilterBar field picker now open above the field when there is no room below it, and get shorter when they fit on neither side. The DateRangePicker popover and the FilterBar menu and editors move to the top of the window when they fit nowhere else, and scroll inside.
- MultiSelect: a click below the field is no longer lost when the chips collapse and move the page. They now collapse when the button is released, not when it is pressed.
- DateRangePicker: in forced colors, the dot of today is visible when today is the first or last day of the range.
