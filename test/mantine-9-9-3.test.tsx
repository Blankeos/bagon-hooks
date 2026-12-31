import { render as solidRender, type JSX } from '@solidjs/web';
import { createRoot, createSignal, flush, Show } from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useFullscreen,
  useLocalStorage,
  useLocalStorageStore,
  useMove,
  useSessionStorage,
  useThrottledValue,
  useToggle,
} from '../src';

const disposers: Array<() => void> = [];

function render(ui: () => JSX.Element) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const dispose = solidRender(ui, host);
  flush();
  disposers.push(dispose);
  return dispose;
}

function run<T>(fn: () => T): T {
  const result = createRoot(dispose => {
    disposers.push(dispose);
    return fn();
  });
  flush();
  return result;
}

const getByTestId = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement;

const mouse = (target: EventTarget, type: string, init: MouseEventInit = {}) => {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
  flush();
};

afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose());
  document.body.innerHTML = '';
  localStorage.clear();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('use-toggle', () => {
  it('cycles through undefined and allows selecting it explicitly', () => {
    const [value, toggle] = run(() => useToggle([undefined, true, false] as const));

    toggle();
    flush();
    expect(value()).toBe(true);
    toggle(undefined);
    flush();
    expect(value()).toBeUndefined();
    toggle();
    flush();
    toggle();
    flush();
    expect(value()).toBe(false);
    toggle();
    flush();
    expect(value()).toBeUndefined();
  });

  it('does not treat a missing array element as an undefined option', () => {
    const options = ['a', 'b'];
    options[3] = 'd';
    const [value, toggle] = run(() => useToggle(options));

    toggle(undefined);
    flush();
    expect(value()).toBe('b');
  });

  it('selects a value directly or from the current one', () => {
    const [value, toggle] = run(() => useToggle(['light', 'dark', 'auto']));

    toggle('auto');
    flush();
    expect(value()).toBe('auto');
    toggle(current => (current === 'auto' ? 'dark' : 'light'));
    flush();
    expect(value()).toBe('dark');
    toggle();
    flush();
    expect(value()).toBe('auto');
  });
});

describe('storage: key removed by another document', () => {
  function removeElsewhere(storage: Storage, key: string) {
    storage.removeItem(key);
    window.dispatchEvent(new StorageEvent('storage', { storageArea: storage, key }));
    flush();
  }

  it.each([
    ['use-local-storage', () => localStorage, useLocalStorage],
    ['use-session-storage', () => sessionStorage, useSessionStorage],
  ] as const)('%s resets to defaultValue without writing it back', (_name, getStorage, useHook) => {
    const storage = getStorage();
    storage.setItem('test', JSON.stringify('stored'));
    const [value] = run(() =>
      useHook<string>({
        key: 'test',
        defaultValue: 'default',
        deserialize: raw => JSON.parse(raw!),
      }),
    );
    expect(value()).toBe('stored');

    removeElsewhere(storage, 'test');
    expect(value()).toBe('default');
    expect(storage.getItem('test')).toBeNull();
  });

  it('resets the store variant to the original default', () => {
    const [value, setValue] = run(() =>
      useLocalStorageStore<{ name: string }>({
        key: 'test',
        defaultValue: { name: 'default' },
        deserialize: raw => JSON.parse(raw!),
      }),
    );
    setValue(draft => {
      draft.name = 'edited';
    });
    flush();

    removeElsewhere(localStorage, 'test');
    expect(value.name).toBe('default');
    expect(localStorage.getItem('test')).toBeNull();
  });
});

describe('use-fullscreen', () => {
  let fullscreenElement: Element | null = null;

  beforeEach(() => {
    fullscreenElement = null;
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => fullscreenElement,
    });
  });

  afterEach(() => {
    delete (document as any).fullscreenElement;
  });

  const change = (target: EventTarget) => {
    target.dispatchEvent(new Event('fullscreenchange', { bubbles: true }));
    flush();
  };

  function setup() {
    const [target, setTarget] = createSignal<'first' | 'second' | null>('first');
    let fullscreen!: () => boolean;
    render(() => {
      const hook = useFullscreen();
      fullscreen = hook.fullscreen;
      return (
        <Show when={target()} keyed>
          {id => <div ref={hook.ref} data-testid={id} />}
        </Show>
      );
    });
    fullscreenElement = getByTestId('first');
    change(fullscreenElement);
    expect(fullscreen()).toBe(true);
    return { setTarget, fullscreen };
  }

  it('updates when the target enters and exits fullscreen', () => {
    const { fullscreen } = setup();
    fullscreenElement = null;
    change(getByTestId('first'));
    expect(fullscreen()).toBe(false);
  });

  it('resets when the target is removed', () => {
    const { setTarget, fullscreen } = setup();
    setTarget(null);
    flush();
    // Browsers exit fullscreen and dispatch the event on the document for a detached element
    fullscreenElement = null;
    change(document);
    expect(fullscreen()).toBe(false);
  });

  it('resets when the target is replaced, and ignores the old one', () => {
    const { setTarget, fullscreen } = setup();
    const first = getByTestId('first');
    setTarget('second');
    flush();
    expect(fullscreen()).toBe(false);

    first.dispatchEvent(new Event('fullscreenchange'));
    flush();
    expect(fullscreen()).toBe(false);
  });

  it('removes its listeners on dispose', () => {
    const { fullscreen } = setup();
    const first = getByTestId('first');
    disposers.splice(0).forEach(dispose => dispose());
    fullscreenElement = null;
    change(first);
    change(document);
    expect(fullscreen()).toBe(true);
  });
});

describe('use-throttled-value', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('applies the first change right away', () => {
    const [source, setSource] = createSignal('initial');
    const value = run(() => useThrottledValue(source, 1000));

    setSource('updated');
    flush();
    expect(value()).toBe('updated');
    setSource('updated-2');
    flush();
    expect(value()).toBe('updated');
    vi.advanceTimersByTime(1000);
    flush();
    expect(value()).toBe('updated-2');
  });

  it('preserves changes between positive and negative zero', () => {
    const [source, setSource] = createSignal(0, { equals: Object.is });
    const value = run(() => useThrottledValue(source, 1000));

    setSource(-0);
    flush();
    expect(value()).toBe(-0);
    setSource(0);
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(value()).toBe(0);
  });
});

describe('use-move', () => {
  function setup() {
    vi.useFakeTimers();
    const calls: string[] = [];
    const [shown, setShown] = createSignal(true);
    let active!: () => boolean;
    const dispose = render(() => {
      const move = useMove(({ x }) => calls.push(`change ${x}`), {
        onScrubEnd: () => calls.push('end'),
      });
      active = move.active;
      return (
        <Show when={shown()}>
          <div ref={move.ref} data-testid="target" />
        </Show>
      );
    });
    const mock = () =>
      vi
        .spyOn(getByTestId('target'), 'getBoundingClientRect')
        .mockReturnValue({ left: 0, top: 0, width: 100, height: 100 } as DOMRect);
    mock();
    return { calls, dispose, setShown, active, mock };
  }

  it('applies the last position before onScrubEnd when released within one frame', () => {
    const { calls } = setup();
    mouse(getByTestId('target'), 'mousedown', { clientX: 30, clientY: 50 });
    mouse(document, 'mouseup');
    vi.advanceTimersByTime(20);
    expect(calls).toEqual(['change 0.3', 'end']);
  });

  it('drops a pending position and its listeners when disposed during a drag', () => {
    const { calls, dispose } = setup();
    mouse(getByTestId('target'), 'mousedown', { clientX: 30, clientY: 50 });
    dispose();
    mouse(document, 'mouseup');
    vi.advanceTimersByTime(20);
    expect(calls).toEqual([]);
  });

  it('ends the drag when the target is removed', async () => {
    const { calls, setShown, active } = setup();
    mouse(getByTestId('target'), 'mousedown', { clientX: 30, clientY: 50 });
    setShown(false);
    flush();
    await Promise.resolve(); // the removal is seen by a MutationObserver
    flush();
    expect(active()).toBe(false);

    mouse(document, 'mouseup');
    vi.advanceTimersByTime(20);
    expect(calls).toEqual([]);
  });

  it('can drag a replacement after the target is swapped during a drag', () => {
    const { calls, setShown, active, mock } = setup();
    mouse(getByTestId('target'), 'mousedown', { clientX: 30, clientY: 50 });
    setShown(false);
    flush();
    setShown(true);
    flush();
    mock();
    expect(active()).toBe(false);

    mouse(getByTestId('target'), 'mousedown', { clientX: 60, clientY: 50 });
    expect(active()).toBe(true);
    mouse(document, 'mouseup');
    vi.advanceTimersByTime(20);
    expect(calls).toEqual(['change 0.6', 'end']);
  });
});
