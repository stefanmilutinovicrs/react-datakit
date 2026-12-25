import { useCallback, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Renders its children in an open shadow root, which the document's styles don't reach. */
export function ShadowRoot({ 'data-testid': testId, children }: { 'data-testid'?: string; children: ReactNode }) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const host = useCallback((element: HTMLDivElement | null) => {
    if (element) setRoot(element.shadowRoot ?? element.attachShadow({ mode: 'open' }));
  }, []);
  return (
    <div ref={host} data-testid={testId}>
      {root && createPortal(children, root)}
    </div>
  );
}
