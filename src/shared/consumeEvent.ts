import type { SyntheticEvent } from 'react';

/** Keeps `event` from everything around the component, e.g. the Escape that closed a popup from the dialog it is in. */
export function consumeEvent(event: SyntheticEvent): void {
  // A native <dialog> closes on Escape unless the keydown is prevented.
  event.preventDefault();
  event.stopPropagation();
  // An app rendered into `document` (Next.js) shares that node with the document listeners of dialogs.
  event.nativeEvent.stopImmediatePropagation();
}
