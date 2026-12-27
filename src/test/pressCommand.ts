import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { PressPointer } from './press';

export const press = defineBrowserCommand<[selector: string, pointer: PressPointer]>(
  async ({ iframe, page }, selector, pointer) => {
    const box = await iframe.locator(selector).boundingBox();
    if (!box) throw new Error(`Nothing to press at ${selector}.`);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (pointer === 'mouse') {
      await page.mouse.click(x, y);
      return;
    }
    const session = await page.context().newCDPSession(page);
    try {
      if (pointer === 'touch') {
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        return;
      }
      const event = { x, y, button: 'left', clickCount: 1, pointerType: 'pen' } as const;
      await session.send('Input.dispatchMouseEvent', { ...event, type: 'mousePressed' });
      await session.send('Input.dispatchMouseEvent', { ...event, type: 'mouseReleased' });
    } finally {
      await session.detach();
    }
  },
);
