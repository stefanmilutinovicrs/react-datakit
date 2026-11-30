// Inside a shadow root, document-level code sees the host instead of the element: an event's
// target is retargeted to it, document.activeElement is it, and document.getElementById can't
// reach in. These read the component's own root instead.

/** True when `event` passed through `element`, including from inside a shadow root. */
export function isEventInside(event: Event, element: Element | null | undefined): boolean {
  return element != null && event.composedPath().includes(element);
}

// nodeType instead of instanceof, so a component rendered into another window's document works too.
function rootOf(node: Node | null | undefined): Document | ShadowRoot | null {
  const root = node?.getRootNode();
  if (root?.nodeType === Node.DOCUMENT_NODE) return root as Document;
  if (root?.nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in root) return root as ShadowRoot;
  return null;
}

/** The focused element in the document or shadow root that `node` is in. */
export function activeElementOf(node: Node | null | undefined): Element | null {
  return rootOf(node)?.activeElement ?? null;
}

/** `getElementById` in the document or shadow root that `node` is in. */
export function getElementByIdFrom(node: Node | null | undefined, id: string): HTMLElement | null {
  return rootOf(node)?.getElementById(id) ?? null;
}
