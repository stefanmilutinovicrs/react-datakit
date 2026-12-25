---
'react-datakit': patch
---

Combobox, MultiSelect and FilterBar: inside a dialog, Escape now closes only the open popup, as in DateRangePicker, and the next Escape reaches the dialog. In DateRangePicker and FilterBar this also works after a click on the padding of a popup. Dialogs that listen for Escape in the capture phase, such as Radix Dialog, still close with the popup.
