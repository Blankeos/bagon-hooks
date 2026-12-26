import { createRoot, flush } from 'solid-js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useHeadroom, useTextSelection, useViewportSize, useWindowScroll } from '../src';

// Hydration keeps the server's text, so the first client value has to match the server's.
// Otherwise the update after mount changes nothing and the page keeps showing the server value.
function mount<T>(use: () => T) {
  return createRoot(dispose => ({ value: use(), dispose }));
}

describe('values the server cannot know', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('useViewportSize starts at 0 and then gets the real size', () => {
    const { value, dispose } = mount(() => useViewportSize());
    const { width, height } = value;
    expect([width(), height()]).toEqual([0, 0]);
    flush();
    expect([width(), height()]).toEqual([window.innerWidth, window.innerHeight]);
    dispose();
  });

  it('useWindowScroll starts at 0 and then gets the real position', () => {
    vi.stubGlobal('scrollX', 5);
    vi.stubGlobal('scrollY', 120);
    const { value, dispose } = mount(() => useWindowScroll());
    const [position] = value;
    expect(position()).toEqual({ x: 0, y: 0 });
    flush();
    expect(position()).toEqual({ x: 5, y: 120 });
    dispose();
  });

  it('useHeadroom starts pinned and does not report a pin on a page that is already scrolled', () => {
    vi.stubGlobal('scrollY', 1000);
    const calls: string[] = [];
    const { value, dispose } = mount(() =>
      useHeadroom({
        onPin: () => calls.push('pin'),
        onFix: () => calls.push('fix'),
        onRelease: () => calls.push('release'),
      }),
    );
    const { pinned, scrollProgress } = value;
    expect([pinned(), scrollProgress()]).toEqual([true, 1]);
    flush();
    expect([pinned(), scrollProgress()]).toEqual([false, 0]);
    expect(calls).toEqual([]);
    dispose();
  });

  it('useTextSelection starts empty and then gets the selection', () => {
    const { value, dispose } = mount(() => useTextSelection());
    const selection = value;
    expect(selection()).toBeNull();
    flush();
    expect(selection()).toBe(window.getSelection());
    dispose();
  });
});
