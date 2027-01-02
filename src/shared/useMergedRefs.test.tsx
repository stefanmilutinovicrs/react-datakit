import { StrictMode, createRef, type Ref } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { Combobox } from '../combobox';
import { useMergedRefs } from './useMergedRefs';

function Box({ a, b }: { a?: Ref<HTMLDivElement>; b?: Ref<HTMLDivElement> }) {
  return <div data-testid="box" ref={useMergedRefs(a, b)} />;
}

/** A callback ref that records its calls; with `cleanup` it returns one, as React 19 allows. */
function recorder(name: string, log: string[], cleanup: boolean) {
  return (node: HTMLDivElement | null) => {
    log.push(`${name} ${node ? 'attached' : 'null'}`);
    if (cleanup)
      return () => {
        log.push(`${name} cleanup`);
      };
  };
}

describe('useMergedRefs', () => {
  it('runs the cleanup of a ref on detach instead of calling it with null', async () => {
    const log: string[] = [];
    const { unmount } = await render(<Box a={recorder('a', log, true)} b={recorder('b', log, true)} />);
    expect(log).toEqual(['a attached', 'b attached']);
    await unmount();
    expect(log).toEqual(['a attached', 'b attached', 'a cleanup', 'b cleanup']);
  });

  it('calls a ref without a cleanup with null on detach, also next to one that has it', async () => {
    const log: string[] = [];
    const { unmount } = await render(<Box a={recorder('a', log, false)} b={recorder('b', log, true)} />);
    await unmount();
    expect(log).toEqual(['a attached', 'b attached', 'a null', 'b cleanup']);
  });

  it('sets an object ref and clears it on detach', async () => {
    const a = createRef<HTMLDivElement>();
    const b = createRef<HTMLDivElement>();
    const screen = await render(<Box a={a} b={b} />);
    const box = screen.getByTestId('box').element();
    expect([a.current, b.current]).toEqual([box, box]);
    await screen.unmount();
    expect([a.current, b.current]).toEqual([null, null]);
  });

  it('detaches the old ref before it attaches a new one', async () => {
    const log: string[] = [];
    const object = createRef<HTMLDivElement>();
    const { rerender } = await render(<Box a={object} b={recorder('first', log, true)} />);
    await rerender(<Box a={object} b={recorder('second', log, true)} />);
    expect(log).toEqual(['first attached', 'first cleanup', 'second attached']);
    expect(object.current).not.toBeNull();
  });

  it('pairs every attach with one detach in StrictMode, which attaches twice in React 19', async () => {
    const log: string[] = [];
    const object = createRef<HTMLDivElement>();
    const { unmount } = await render(
      <StrictMode>
        <Box a={object} b={recorder('b', log, true)} />
      </StrictMode>,
    );
    expect(object.current).not.toBeNull();
    await unmount();
    expect(object.current).toBeNull();
    const attached = log.filter((entry) => entry === 'b attached').length;
    expect(log).toEqual(Array.from({ length: attached }, () => ['b attached', 'b cleanup']).flat());
  });

  it('lets a part take a ref that observes the element and disconnects on cleanup', async () => {
    const disconnect = vi.fn();
    const observe = (node: HTMLInputElement | null) => {
      const observer = new ResizeObserver(() => {});
      observer.observe(node as HTMLInputElement);
      return () => {
        observer.disconnect();
        disconnect();
      };
    };
    const { unmount } = await render(
      <Combobox items={['Ana']} itemToKey={(name) => name} itemToString={(name) => name ?? ''}>
        <Combobox.Input aria-label="Name" ref={observe} />
      </Combobox>,
    );
    expect(disconnect).not.toHaveBeenCalled();
    await unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
