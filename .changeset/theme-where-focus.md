---
'react-datakit': patch
---

Theme: the forced-colors rule that hides the focus outline of the Combobox and MultiSelect inputs inside their field now has zero specificity like every other theme rule, so app CSS in a layer before `datakit` can override it. It looks the same.
