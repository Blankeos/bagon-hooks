import { createEffect, createRoot, createSignal, flush, Show } from 'solid-js';
import { render } from '@solidjs/web';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  normalizeRadialValue,
  useClickOutside,
  useClipboard,
  useDocumentVisibility,
  useFocusWithin,
  useScrollDirection,
  useSplitter,
} from '../src';

function run<T>(fn: () => T): { result: T; dispose: () => void } {
  let dispose!: () => void;
  const result = createRoot(d => {
    dispose = d;
    return fn();
  });
  // Runs the effects, like a mount does
  flush();
  return { result, dispose };
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Mantine 9.8.2 drift', () => {
  it.each([false, true])(
    'use-click-outside: ignores events without a body and resumes when it returns (nodes=%s)',
    withNodes => {
      const handler = vi.fn();
      const target = document.createElement('div');
      document.body.appendChild(target);
      const { result: ref, dispose } = run(() =>
        useClickOutside(handler, null, withNodes ? [document.createElement('div')] : undefined),
      );
      ref(target);
      flush();

      const body = document.body;
      body.remove();
      try {
        document.documentElement.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        document.documentElement.dispatchEvent(new TouchEvent('touchstart', { bubbles: true }));
        expect(handler).not.toHaveBeenCalled();
      } finally {
        document.documentElement.append(body);
      }

      document.documentElement.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      document.body.dispatchEvent(new TouchEvent('touchstart', { bubbles: true }));
      expect(handler).toHaveBeenCalledTimes(2);
      dispose();
    },
  );

  it('use-document-visibility: reports hidden right after mount in a hidden tab', () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const observed: DocumentVisibilityState[] = [];
    const { result: visibility, dispose } = run(() => {
      const value = useDocumentVisibility();
      createEffect(value, current => {
        observed.push(current);
      });
      return value;
    });
    expect(visibility()).toBe('hidden');
    expect(observed).toEqual(['visible', 'hidden']);
    dispose();
  });

  it('use-radial-move: normalizeRadialValue rounds to the nearest step and stays within 0-360', () => {
    expect(normalizeRadialValue(11, 10)).toBe(10);
    expect(normalizeRadialValue(14, 10)).toBe(10);
    expect(normalizeRadialValue(16, 10)).toBe(20);
    expect(normalizeRadialValue(0.4, 1)).toBe(0);
    expect(normalizeRadialValue(0.6, 1)).toBe(1);
    expect(normalizeRadialValue(360, 7)).toBe(0); // 9.9.0: 360 is the nearest step on the circle
    expect(normalizeRadialValue(360, 11)).toBe(0);
    expect(normalizeRadialValue(360, 100)).toBe(0);
    for (let step = 1; step <= 180; step += 1) {
      const value = normalizeRadialValue(360, step);
      expect(value).toBeLessThanOrEqual(360);
      expect(value).toBeGreaterThanOrEqual(0);
    }
    expect(normalizeRadialValue(0, 10)).toBe(0);
    expect(normalizeRadialValue(90, 10)).toBe(90);
    expect(normalizeRadialValue(359, 1)).toBe(359);
    expect(normalizeRadialValue(360, 10)).toBe(0);
    expect(normalizeRadialValue(-20, 10)).toBe(0);
    expect(normalizeRadialValue(400, 10)).toBe(0);
    expect(normalizeRadialValue(0.07, 0.01)).toBe(0.07);
    expect(normalizeRadialValue(12.4, 0.5)).toBe(12.5);
    expect(normalizeRadialValue(1.26, 0.25)).toBe(1.25);
  });

  describe('use-scroll-direction', () => {
    const scrollTo = (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });
      window.dispatchEvent(new Event('scroll'));
    };
    afterEach(() => scrollTo(0));

    it('uses the scroll position at mount as the starting point', () => {
      Object.defineProperty(window, 'scrollY', { value: 1000, configurable: true, writable: true });
      const { result, dispose } = run(() => useScrollDirection());
      scrollTo(900);
      flush();
      expect(result()).toBe('up');
      dispose();
    });

    it('keeps the current direction when the vertical scroll position does not change', () => {
      const { result, dispose } = run(() => useScrollDirection());
      scrollTo(100);
      scrollTo(50);
      scrollTo(50);
      flush();
      expect(result()).toBe('up');
      dispose();
    });

    it('tracks the scroll position while resizing', () => {
      vi.useFakeTimers();
      const { result, dispose } = run(() => useScrollDirection());
      scrollTo(1000);
      window.dispatchEvent(new Event('resize'));
      scrollTo(1500);
      flush();
      expect(result()).toBe('down');
      vi.advanceTimersByTime(300);
      scrollTo(1450);
      flush();
      expect(result()).toBe('up');
      dispose();
    });
  });

  describe('use-splitter', () => {
    const panels = [{ defaultSize: 20, collapsible: true }, { defaultSize: 30 }, { defaultSize: 50 }];

    function mount(props: Parameters<typeof useSplitter>[0], disabled: () => boolean) {
      const host = document.createElement('div');
      document.body.appendChild(host);
      let splitter!: ReturnType<typeof useSplitter>;
      const dispose = render(() => {
        splitter = useSplitter(props);
        return (
          <div ref={splitter.ref} data-testid="container">
            <div data-testid="handle-0" {...splitter.getHandleProps({ index: 0, disabled: disabled() })} />
            <div data-testid="handle-1" {...splitter.getHandleProps({ index: 1 })} />
          </div>
        );
      }, host);
      const get = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement;
      return { get, dispose, splitter };
    }

    it('disables only the specified handle and restores its keyboard and reset interactions', () => {
      const [disabled, setDisabled] = createSignal(true);
      const { get, dispose } = mount({ panels }, disabled);
      const handle = get('handle-0');
      const otherHandle = get('handle-1');
      const key = (el: HTMLElement, k: string) =>
        el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

      flush();
      expect(handle.getAttribute('data-index')).toBe('0');
      expect(otherHandle.getAttribute('data-index')).toBe('1');
      expect(handle.getAttribute('aria-disabled')).toBe('true');
      expect(handle.hasAttribute('data-disabled')).toBe(true);
      expect(handle.getAttribute('tabindex')).toBe('-1');
      expect(otherHandle.hasAttribute('aria-disabled')).toBe(false);
      expect(otherHandle.getAttribute('tabindex')).toBe('0');

      key(otherHandle, 'ArrowRight');
      flush();
      expect(otherHandle.getAttribute('aria-valuenow')).toBe('31');

      for (const k of ['ArrowRight', 'Home', 'End', 'Enter']) {
        key(handle, k);
        flush();
        expect(handle.getAttribute('aria-valuenow')).toBe('20');
      }
      handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      flush();
      expect(handle.getAttribute('aria-valuenow')).toBe('20');

      setDisabled(false);
      flush();
      expect(handle.hasAttribute('aria-disabled')).toBe(false);
      expect(handle.hasAttribute('data-disabled')).toBe(false);
      expect(handle.getAttribute('tabindex')).toBe('0');
      key(handle, 'ArrowRight');
      flush();
      expect(handle.getAttribute('aria-valuenow')).toBe('21');
      handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      flush();
      expect(handle.getAttribute('aria-valuenow')).toBe('20');
      dispose();
    });

    it('blocks disabled pointer drags and cancels a drag when its handle becomes disabled or is removed', async () => {
      const onSizeChange = vi.fn();
      const onResizeStart = vi.fn();
      const onResizeEnd = vi.fn();
      const [disabled, setDisabled] = createSignal(true);
      const { get, dispose } = mount(
        { panels: [{ defaultSize: 50 }, { defaultSize: 50 }], onSizeChange, onResizeStart, onResizeEnd },
        disabled,
      );
      const handle = get('handle-0');
      vi.spyOn(get('container'), 'getBoundingClientRect').mockReturnValue({
        width: 1000,
        height: 600,
      } as DOMRect);
      const pointerDown = () =>
        handle.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 500 }));
      const pointerUp = () =>
        document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 600 }));

      pointerDown();
      pointerUp();
      expect(onResizeStart).not.toHaveBeenCalled();
      expect(onSizeChange).not.toHaveBeenCalled();

      setDisabled(false);
      flush();
      pointerDown();
      // the reactive spread re-binds the (still connected) handle ref; that must not end the drag
      await Promise.resolve();
      expect(onResizeEnd).not.toHaveBeenCalled();
      pointerUp();
      expect(onSizeChange).toHaveBeenLastCalledWith([60, 40]);
      expect(onResizeEnd).toHaveBeenLastCalledWith(0, [60, 40]);
      onSizeChange.mockClear();
      onResizeEnd.mockClear();

      pointerDown();
      flush();
      expect(handle.hasAttribute('data-active')).toBe(true);
      document.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 700 }));
      setDisabled(true);
      flush();
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

      flush();
      expect(handle.hasAttribute('data-active')).toBe(false);
      expect(document.body.style.cursor).toBe('');
      expect(document.body.style.userSelect).toBe('');
      expect(onResizeEnd).toHaveBeenCalledTimes(1);
      expect(onResizeEnd).toHaveBeenCalledWith(0, [60, 40]);
      pointerUp();
      expect(onSizeChange).not.toHaveBeenCalled();
      expect(onResizeEnd).toHaveBeenCalledTimes(1);

      // Removing the dragged handle (here: unmounting) ends the drag too
      setDisabled(false);
      flush();
      pointerDown();
      expect(document.body.style.cursor).toBe('col-resize');
      dispose();
      await Promise.resolve();
      expect(document.body.style.cursor).toBe('');
      expect(onResizeEnd).toHaveBeenCalledTimes(2);
    });
  });
});

describe('Mantine 9.8.3 drift', () => {
  describe('use-clipboard', () => {
    function stubClipboard() {
      const writeText = vi.fn();
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      return writeText;
    }

    it('keeps the reset state when a pending write completes', async () => {
      const writeText = stubClipboard();
      let finish!: () => void;
      writeText.mockImplementationOnce(() => new Promise<void>(resolve => (finish = resolve)));
      const { result, dispose } = run(() => useClipboard());
      result.copy('draft');
      result.reset();
      finish();
      await new Promise(r => setTimeout(r));
      flush();
      expect(result.copied()).toBe(false);
      expect(result.error()).toBeNull();
      dispose();
    });

    it('keeps the latest copy result when an older write rejects', async () => {
      const writeText = stubClipboard();
      let fail!: (error: Error) => void;
      writeText.mockImplementationOnce(() => new Promise<void>((_, reject) => (fail = reject)));
      writeText.mockResolvedValueOnce(undefined);
      const { result, dispose } = run(() => useClipboard());
      result.copy('first');
      result.copy('second');
      await new Promise(r => setTimeout(r));
      flush();
      fail(new Error('first write failed'));
      await new Promise(r => setTimeout(r));
      flush();
      expect(result.copied()).toBe(true);
      expect(result.error()).toBeNull();
      dispose();
    });
  });

  describe('use-focus-within', () => {
    it('seeds focused when attached to a node that already contains focus', () => {
      document.body.innerHTML = '<div id="c"><input id="i" /></div>';
      const onFocus = vi.fn();
      document.getElementById('i')!.focus();
      const { result, dispose } = run(() => useFocusWithin({ onFocus }));
      result.ref(document.getElementById('c'));
      flush();
      flush();
      expect(result.focused()).toBe(true);
      expect(onFocus).not.toHaveBeenCalled();
      document.getElementById('i')!.blur();
      flush();
      expect(result.focused()).toBe(false);
      dispose();
    });

    it('clears focus when a focused target is removed and can focus a replacement', async () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const onFocus = vi.fn();
      const [visible, setVisible] = createSignal(true);
      let focused!: () => boolean;
      const dispose = render(() => {
        const fw = useFocusWithin({ onFocus });
        focused = fw.focused;
        return (
          <Show when={visible()}>
            <div ref={fw.ref} data-testid="target">
              <input />
            </div>
          </Show>
        );
      }, host);

      host.querySelector('input')!.focus();
      flush();
      expect(focused()).toBe(true);

      setVisible(false);
      flush();
      // the removal is reported by a MutationObserver
      await Promise.resolve();
      flush();
      expect(focused()).toBe(false);

      setVisible(true);
      flush();
      host.querySelector('input')!.focus();
      flush();
      expect(focused()).toBe(true);
      expect(onFocus).toHaveBeenCalledTimes(2);
      dispose();
    });

    it('resets focus when the ref is cleared with null', () => {
      document.body.innerHTML = '<div id="c"><input id="i" /></div>';
      const { result, dispose } = run(() => useFocusWithin());
      const container = document.getElementById('c')!;
      result.ref(container);
      document.getElementById('i')!.focus();
      flush();
      expect(result.focused()).toBe(true);
      result.ref(null);
      flush();
      expect(result.focused()).toBe(false);
      container.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      flush();
      expect(result.focused()).toBe(false);
      dispose();
    });
  });
});
