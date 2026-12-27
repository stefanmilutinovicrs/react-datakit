import { commands, server } from 'vitest/browser';

export type PressPointer = 'mouse' | 'touch' | 'pen';

declare module 'vitest/browser' {
  interface BrowserCommands {
    press: (selector: string, pointer: PressPointer) => Promise<void>;
  }
}

// Playwright sends pen input, and touch without a touch device, only through CDP.
export const canPressWith = (pointer: PressPointer) => pointer === 'mouse' || server.browser === 'chromium';

/** Presses and releases at the center of the element as it is before the press, wherever the element moves meanwhile. */
export function press(selector: string, pointer: PressPointer): Promise<void> {
  return commands.press(selector, pointer);
}
