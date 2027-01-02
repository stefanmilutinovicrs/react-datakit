---
'react-datakit': patch
---

Four fixes:

- All components: a `ref` callback that returns a cleanup function (React 19) now gets its cleanup called on unmount, instead of a call with `null`.
- DateRangePicker and FilterBar: a date in a time zone that skipped that day or its midnight, such as `2011-12-30` in `Pacific/Apia`, no longer throws. A skipped day matches no rows and can't be picked on its own.
- Combobox, MultiSelect and FilterBar: keys that belong to an input method, such as the Enter that confirms Japanese, Chinese or Korean text, no longer select an option, apply a filter or close a popup.
- DateRangePicker: a preset that lies completely outside `minDate` and `maxDate` is now disabled. Before, it selected the limit itself, so "Last month" could select today.
