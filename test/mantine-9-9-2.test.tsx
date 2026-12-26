import { render as solidRender, type JSX } from '@solidjs/web';
import {
  createEffect,
  createRoot,
  createSignal,
  createStore,
  flush,
  For,
  onSettled,
  Show,
} from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  generatePattern,
  useFetch,
  useFloatingWindow,
  useFocusTrap,
  useListState,
  useLocalStorage,
  useLocalStorageStore,
  useMask,
  useSessionStorage,
  useSet,
  useSplitter,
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

const screen = {
  getByTestId: (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement,
};

const fireEvent = Object.assign(
  (target: EventTarget, event: Event) => target.dispatchEvent(event),
  {
    keyDown: (target: EventTarget, init: KeyboardEventInit) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }),
      ),
  },
);

const mouse = (target: EventTarget, type: string, init: MouseEventInit = {}) =>
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose());
  document.body.innerHTML = '';
  document.body.removeAttribute('style');
  localStorage.clear();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('use-fetch: caller signal', () => {
  function mockFetch() {
    const requests: Array<{ signal: AbortSignal }> = [];
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
      const signal = init.signal!;
      requests.push({ signal });
      return new Promise((_resolve, reject) => {
        if (signal.aborted) reject(signal.reason);
        else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    });
    return requests;
  }

  it.each([true, false])('honors the caller signal (already aborted: %s)', async preAborted => {
    const caller = new AbortController();
    if (preAborted) caller.abort();
    const requests = mockFetch();
    const state = run(() => useFetch('/api', { autoInvoke: false, signal: caller.signal }));
    const request = state.refetch();
    if (!preAborted) caller.abort();

    expect(requests[0]!.signal.aborted).toBe(true);
    await request;
    expect(state.loading()).toBe(false);
    expect(state.data()).toBeNull();
    expect(state.error()).toBeNull();
  });

  it('keeps abort() working and removes its listener from the caller signal', async () => {
    const requests = mockFetch();
    const caller = new AbortController();
    const add = vi.spyOn(caller.signal, 'addEventListener');
    const remove = vi.spyOn(caller.signal, 'removeEventListener');
    const state = run(() => useFetch('/api', { autoInvoke: false, signal: caller.signal }));
    const request = state.refetch();
    state.abort();

    expect(requests[0]!.signal.aborted).toBe(true);
    expect(caller.signal.aborted).toBe(false);
    await request;
    expect(state.loading()).toBe(false);
    expect(state.error()).toBeNull();
    expect(remove).toHaveBeenCalledWith('abort', add.mock.calls[0]![1]);
  });
});

describe('use-list-state: index type', () => {
  it('passes a non-optional index to apply and applyWhere', () => {
    const [list, handlers] = run(() => useListState([1, 2, 3]));
    handlers.apply((item, index) => item * index);
    flush();
    expect(list()).toEqual([0, 2, 6]);
    handlers.applyWhere(
      item => item > 0,
      (item, index) => item + index,
    );
    flush();
    expect(list()).toEqual([0, 3, 8]);
  });
});

describe('use-local-storage: storage cleared by another document', () => {
  const clear = (storageArea: Storage) => {
    window.dispatchEvent(new StorageEvent('storage', { storageArea, key: null }));
    flush();
  };

  it.each([
    ['localStorage', useLocalStorage],
    ['sessionStorage', useSessionStorage],
  ] as const)('resets %s to defaultValue without writing it back', (type, hook) => {
    window[type].setItem('test', JSON.stringify('stored'));
    const [value] = run(() => hook<string>({ key: 'test', defaultValue: 'default' }));
    expect(value()).toBe('stored');

    window[type].clear();
    clear(window[type]);
    expect(value()).toBe('default');
    expect(window[type].getItem('test')).toBeNull();
  });

  it('ignores clear events from a different storage area', () => {
    localStorage.setItem('test', JSON.stringify('stored'));
    const [value] = run(() => useLocalStorage<string>({ key: 'test', defaultValue: 'default' }));
    clear(sessionStorage);
    expect(value()).toBe('stored');
  });

  it('resets the store variant to the original default, even after the store was edited', () => {
    const [store, setStore] = run(() =>
      useLocalStorageStore<{ user: { name: string } }>({
        key: 'test',
        defaultValue: { user: { name: 'default' } },
      }),
    );
    for (const name of ['edited', 'edited again']) {
      setStore(draft => {
        draft.user.name = name;
      });
      flush();
      expect(store.user.name).toBe(name);
      localStorage.clear();
      clear(localStorage);
      expect(store.user.name).toBe('default');
      expect(localStorage.getItem('test')).toBeNull();
    }
  });

  it('empties the store variant when there is no default', () => {
    localStorage.setItem('test', JSON.stringify({ name: 'stored' }));
    const [store] = run(() =>
      useLocalStorageStore<{ name?: string }>({ key: 'test', getInitialValueInEffect: false }),
    );
    expect(store.name).toBe('stored');
    localStorage.clear();
    clear(localStorage);
    expect(store.name).toBeUndefined();
  });
});

describe('use-set: intersection', () => {
  it('uses the smaller operand for order and the current set on ties', () => {
    const set = run(() => useSet([1, 2, 3]));
    const other = new Map([
      [3, 'three'],
      [1, 'one'],
    ]);
    expect([...set.intersection(other)]).toEqual([3, 1]);
    expect([...set.intersection(new Set([3, 1]))]).toEqual([3, 1]);
    other.set(4, 'four');
    expect([...set.intersection(other)]).toEqual([1, 3]);
    set.add(4);
    flush();
    expect([...set.intersection(other)]).toEqual([3, 1, 4]);
  });

  it('tests membership without enumerating a larger operand', () => {
    const set = run(() => useSet([1, 2, 3]));
    const other = {
      size: 4,
      has: (value: number) => value !== 2,
      keys: () => {
        throw new Error('Unexpected enumeration');
      },
    };
    expect([...set.intersection(other as unknown as ReadonlySetLike<number>)]).toEqual([1, 3]);
  });

  it('reads each lazy key only once from a smaller set-like object', () => {
    const set = run(() => useSet([1, 2, 3]));
    const values = [1, 4];
    const other = {
      size: values.length,
      has: (value: number) => values.includes(value),
      keys: () => ({
        next: () => ({
          done: values.length === 0,
          get value() {
            return values.shift();
          },
        }),
      }),
    };
    expect([...set.intersection(other as unknown as ReadonlySetLike<number>)]).toEqual([1]);
  });
});

describe('use-focus-trap: initial focus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no layout, so every element counts as hidden without this
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body);
  });

  it('focuses the trap itself when it is focusable and has data-autofocus', () => {
    render(() => (
      <div ref={useFocusTrap()} data-testid="trap" tabindex={-1} data-autofocus>
        <input />
      </div>
    ));
    vi.runOnlyPendingTimers();
    expect(document.activeElement).toBe(screen.getByTestId('trap'));
  });

  it('respects descendant autofocus when the marked trap cannot receive focus', () => {
    render(() => (
      <div ref={useFocusTrap()} data-autofocus>
        <button type="button">Skip</button>
        <input data-testid="input" data-autofocus />
      </div>
    ));
    vi.runOnlyPendingTimers();
    expect(document.activeElement).toBe(screen.getByTestId('input'));
  });

  it('preserves focus moved into the trap before initial focus runs', () => {
    render(() => (
      <div ref={useFocusTrap()}>
        <input data-autofocus />
        <button type="button" data-testid="next">
          Next
        </button>
      </div>
    ));
    screen.getByTestId('next').focus();
    vi.runOnlyPendingTimers();
    expect(document.activeElement).toBe(screen.getByTestId('next'));
  });

  it('honors data-autofocus when focus was already inside the trap at activation', () => {
    const [active, setActive] = createSignal(false);
    render(() => (
      <div ref={useFocusTrap(active)}>
        <button type="button" data-testid="edit">
          Edit
        </button>
        <input data-testid="input" data-autofocus />
      </div>
    ));
    screen.getByTestId('edit').focus();
    setActive(true);
    flush();
    vi.runOnlyPendingTimers();
    expect(document.activeElement).toBe(screen.getByTestId('input'));
  });
});

describe('use-mask', () => {
  function mount(options: Parameters<typeof useMask>[0]) {
    let mask!: ReturnType<typeof useMask>;
    render(() => {
      mask = useMask(options);
      return <input data-testid="input" ref={mask.ref} />;
    });
    const input = screen.getByTestId('input') as HTMLInputElement;
    const type = (text: string) => [...text].forEach(key => fireEvent.keyDown(input, { key }));
    const paste = (text: string) => {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.assign(event, { clipboardData: { getData: () => text } });
      input.dispatchEvent(event);
    };
    const setValue = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    return { mask, input, type, paste, setValue };
  }

  it('leaves an untouched optional mask empty on blur', () => {
    const { mask, input } = mount({ mask: '$?999.99', showMaskOnFocus: false });
    input.focus();
    input.blur();
    expect(input.value).toBe('');
    flush();
    expect(mask.value()).toBe('');
  });

  it('hides unused extension slots on blur and preserves the extension on refocus', () => {
    const { mask, input, type } = mount({ mask: '(999) 999-9999? x9999', autoClear: true });
    input.focus();
    type('5551234567');
    expect(input.value).toBe('(555) 123-4567 x____');
    input.blur();
    expect(input.value).toBe('(555) 123-4567');
    flush();
    expect(mask.value()).toBe('(555) 123-4567');

    input.focus();
    expect(input.value).toBe('(555) 123-4567 x____');
    input.setSelectionRange(16, 16);
    type('12');
    input.blur();
    expect(input.value).toBe('(555) 123-4567 x12');
    flush();
    expect(mask.rawValue()).toBe('555123456712');
  });

  it.each([
    ['99? (x99)', '1234', '12 (x34)'],
    ['99?\\#99', '12', '12'],
    ['99/99', '12', '12/'],
  ])('keeps only applicable separators in %s after blur', (pattern, digits, expected) => {
    const { mask, input, type } = mount({ mask: pattern });
    input.focus();
    type(digits);
    input.blur();
    expect(input.value).toBe(expected);
    flush();
    expect(mask.value()).toBe(expected);
  });

  it.each(['paste', 'input'])('preserves digits when editing a dynamic mask via %s', via => {
    const { mask, input, type, paste, setValue } = mount({
      mask: '9999 9999 9999 9999',
      modify: value => (/^3[47]/.test(value) ? { mask: '9999 999999 99999' } : undefined),
    });
    input.focus();
    type('37828224631000');
    if (via === 'paste') paste('5');
    else setValue('3782 822463 10005');
    expect(input.value).toBe('3782 822463 10005');
    flush();
    expect(mask.rawValue()).toBe('378282246310005');
    expect(input.selectionStart).toBe(input.value.length);

    input.select();
    if (via === 'paste') paste('4111111111111111');
    else setValue('4111111111111111');
    expect(input.value).toBe('4111 1111 1111 1111');
    flush();
    expect(mask.rawValue()).toBe('4111111111111111');
  });

  it('excludes a dynamic literal prefix from the pasted raw value', () => {
    const { mask, input, paste } = mount({
      mask: '999 999 9999',
      modify: value => (value.startsWith('7') ? { mask: '+44 9999 999999' } : undefined),
    });
    input.focus();
    paste('7123456789');
    expect(input.value).toBe('+44 7123 456789');
    flush();
    expect(mask.rawValue()).toBe('7123456789');
  });

  it('ignores pasted separators when choosing a mask by length', () => {
    const { mask, input, paste } = mount({
      mask: '****-****',
      modify: value => (value.length > 8 ? { mask: 'aa9999999' } : undefined),
    });
    input.focus();
    paste('1234-5678');
    flush();
    expect(mask.rawValue()).toBe('12345678');
  });

  it.each(['full', 'full-inexact'] as const)(
    'generatePattern accepts phone numbers with or without a literal-prefixed extension in %s mode',
    mode => {
      for (const [mask, prefix] of [
        [' x', ' x'],
        [' \\#', ' #'],
      ]) {
        const pattern = generatePattern(mode, { mask: `(999) 999-9999?${mask}9999` });
        const regex = new RegExp(`^(?:${pattern})$`);
        const phone = '(123) 456-7890';
        expect(regex.test(phone)).toBe(true);
        expect(regex.test(`${phone}${prefix}12`)).toBe(true);
        expect(regex.test(`${phone}${prefix}1234`)).toBe(true);
        expect(regex.test(`${phone}1234`)).toBe(false);
        expect(regex.test('(123) 456-789')).toBe(false);
      }
    },
  );

  it('generatePattern keeps custom token alternatives after their optional separator', () => {
    const pattern = generatePattern('full-inexact', { mask: '99?-X', tokens: { X: /A|B/ } });
    const regex = new RegExp(`^(?:${pattern})$`);
    expect(regex.test('12-A')).toBe(true);
    expect(regex.test('12-B')).toBe(true);
    expect(regex.test('12B')).toBe(false);
  });
});

describe('use-floating-window', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  type Options = Parameters<typeof useFloatingWindow>[0] & { visible?: boolean };

  function mount(initial: Options = {}) {
    const [options, setStore] = createStore<Options>({
      visible: true,
      initialPosition: { left: 10, top: 20 },
      ...initial,
    });
    let state!: ReturnType<typeof useFloatingWindow>;
    const dispose = render(() => {
      state = useFloatingWindow(options);
      return (
        <Show when={options.visible}>
          <div data-testid="window" ref={state.ref} />
        </Show>
      );
    });
    // What an app does: the change lands after the current tick
    const setOptions = (next: Options) => {
      setStore(draft => {
        Object.assign(draft, next);
      });
    };
    return { setOptions, dispose, state };
  }

  it('clamps the current position and keeps dragging with updated options', () => {
    const { setOptions, state } = mount();
    const target = screen.getByTestId('window');
    mouse(target, 'mousedown');
    mouse(document, 'mousemove', { clientX: 80, clientY: 30 });
    setOptions({ constrainToViewport: true, constrainOffset: 40, axis: 'y' });
    flush();
    expect(state.isDragging()).toBe(true);
    expect([target.style.left, target.style.top]).toEqual(['80px', '40px']);
    mouse(document, 'mousemove', { clientX: 120, clientY: 90 });
    expect([target.style.left, target.style.top]).toEqual(['80px', '90px']);
    mouse(document, 'mouseup');
    setOptions({ initialPosition: { left: 0, top: 0 } });
    flush();
    expect([target.style.left, target.style.top]).toEqual(['80px', '90px']);
  });

  it.each(['disable', 'detach', 'unmount', 'release'])('ends the drag on %s', async action => {
    document.body.style.userSelect = 'text';
    const onDragEnd = vi.fn();
    const onPositionChange = vi.fn();
    const { setOptions, dispose, state } = mount({ onDragEnd, onPositionChange });
    mouse(screen.getByTestId('window'), 'mousedown');
    expect(document.body.style.userSelect).toBe('none');
    if (action === 'unmount') dispose();
    else if (action === 'release') mouse(document, 'mouseup');
    else if (action === 'disable') setOptions({ enabled: false });
    else setOptions({ visible: false });
    await settle();

    expect(state.isDragging()).toBe(false);
    expect(document.body.style.userSelect).toBe('text');
    expect(onDragEnd).toHaveBeenCalledTimes(1);
    mouse(document, 'mousemove', { clientX: 120 });
    mouse(document, 'mouseup');
    expect(onPositionChange).not.toHaveBeenCalled();
    expect(onDragEnd).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['disable', 'isDragging'],
    ['detach', 'isDragging'],
    ['unmount', 'isDragging'],
    ['disable', 'onDragStart'],
    ['unmount', 'onDragStart'],
  ])('releases the page on %s from %s as the drag starts', async (action, source) => {
    document.body.style.userSelect = 'text';
    const calls: string[] = [];
    const onPositionChange = vi.fn();
    const stop = () => {
      if (action === 'unmount') dispose();
      else if (action === 'disable') setOptions({ enabled: false });
      else setOptions({ visible: false });
    };
    const { setOptions, dispose, state } = mount({
      onPositionChange,
      onDragStart: () => {
        calls.push('start');
        if (source === 'onDragStart') stop();
      },
      onDragEnd: () => calls.push('end'),
    });
    run(() =>
      createEffect(state.isDragging, dragging => {
        if (dragging && source === 'isDragging') stop();
      }),
    );

    mouse(screen.getByTestId('window'), 'mousedown');
    await settle();

    expect(state.isDragging()).toBe(false);
    expect(document.body.style.userSelect).toBe('text');
    mouse(document, 'mousemove', { clientX: 120 });
    mouse(document, 'mouseup');
    expect(onPositionChange).not.toHaveBeenCalled();
    expect(calls).toEqual(['start', 'end']);

    // The next drag must lock and release selection again
    mount();
    const windows = document.querySelectorAll('[data-testid="window"]');
    mouse(windows[windows.length - 1]!, 'mousedown');
    expect(document.body.style.userSelect).toBe('none');
    mouse(document, 'mouseup');
    expect(document.body.style.userSelect).toBe('text');
  });

  it.each(['disable', 'detach', 'unmount'])(
    'lets the callbacks set signals when the drag ends on %s',
    async action => {
      const [status, setStatus] = createSignal('idle');
      const { setOptions, dispose, state } = mount({
        onDragStart: () => {
          setStatus('dragging');
          // Applies the drag start right away, before the handler is done
          flush();
        },
        onDragEnd: () => setStatus('ended'),
      });
      mouse(screen.getByTestId('window'), 'mousedown');
      expect([state.isDragging(), status()]).toEqual([true, 'dragging']);

      if (action === 'unmount') dispose();
      else if (action === 'disable') setOptions({ enabled: false });
      else setOptions({ visible: false });
      await settle();
      expect([state.isDragging(), status()]).toEqual([false, 'ended']);
    },
  );

  it('positions and drags an element that is shown again', async () => {
    const { setOptions, state } = mount();
    setOptions({ visible: false });
    await settle();
    setOptions({ visible: true });
    flush();
    const target = screen.getByTestId('window');
    expect([target.style.left, target.style.top]).toEqual(['10px', '20px']);
    mouse(target, 'mousedown');
    flush();
    expect(state.isDragging()).toBe(true);
  });

  it('restores selection after dragging nested windows', () => {
    render(() => {
      const outer = useFloatingWindow();
      const inner = useFloatingWindow();
      return (
        <div ref={outer.ref}>
          <div ref={inner.ref} data-testid="inner" />
        </div>
      );
    });
    document.body.style.userSelect = 'text';
    mouse(screen.getByTestId('inner'), 'mousedown');
    expect(document.body.style.userSelect).toBe('none');
    mouse(document, 'mouseup');
    expect(document.body.style.userSelect).toBe('text');
  });

  it('preserves a position set on mount', () => {
    render(() => {
      const { ref, setPosition } = useFloatingWindow({ initialPosition: { left: 10, top: 20 } });
      onSettled(() => setPosition({ left: 90 }));
      return <div ref={ref} data-testid="window" />;
    });
    const { left, top } = screen.getByTestId('window').style;
    expect([left, top]).toEqual(['90px', '20px']);
  });
});

describe.each(['nearest', 'equal'] as const)(
  'use-splitter: collapse with %s redistribution',
  redistribute => {
    type Options = Parameters<typeof useSplitter>[0];

    function setup(panels: Options['panels'], step?: Options['step']) {
      const onCollapseChange = vi.fn();
      const onSizeChange = vi.fn();
      render(() => {
        const splitter = useSplitter({
          panels,
          step,
          redistribute,
          onCollapseChange,
          onSizeChange,
        });
        return (
          <div ref={splitter.ref} data-testid="container">
            <For each={panels.slice(1)}>
              {(_, index) => (
                <div
                  data-testid={`handle-${index()}`}
                  {...splitter.getHandleProps({ index: index() })}
                />
              )}
            </For>
          </div>
        );
      });
      const handle = screen.getByTestId('handle-0');
      vi.spyOn(screen.getByTestId('container'), 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 1000, 600),
      );

      const dragTo = (clientX: number) => {
        fireEvent(handle, new MouseEvent('pointerdown', { bubbles: true, clientX: 300 }));
        fireEvent(document, new MouseEvent('pointerup', { bubbles: true, clientX }));
      };
      return { handle, dragTo, onSizeChange, onCollapseChange };
    }

    it('snaps a pane to zero when dragged below its minimum', () => {
      const { dragTo, onSizeChange, onCollapseChange } = setup([
        { defaultSize: 30, min: 15, collapsible: true },
        { defaultSize: 70 },
      ]);
      dragTo(100);
      expect(onSizeChange).toHaveBeenLastCalledWith([0, 100]);
      expect(onCollapseChange).toHaveBeenCalledWith(0, true);
    });

    it('continues borrowing from farther panes after collapse', () => {
      const { handle, onSizeChange } = setup(
        [
          { defaultSize: 30 },
          { defaultSize: 20, min: 15, collapsible: true },
          { defaultSize: 50, min: 10 },
        ],
        40,
      );
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      expect(onSizeChange).toHaveBeenLastCalledWith([70, 0, 30]);
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      expect(onSizeChange).toHaveBeenLastCalledWith([90, 0, 10]);
    });

    it('does not collapse when the growing pane cannot absorb the freed space', () => {
      const { handle, onSizeChange } = setup(
        [
          { defaultSize: 70, max: 95 },
          { defaultSize: 30, min: 15, collapsible: true },
        ],
        20,
      );
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      expect(onSizeChange).toHaveBeenLastCalledWith([85, 15]);
    });

    it('keeps the pane open at the exact collapse threshold', () => {
      const { dragTo, onSizeChange } = setup([
        { defaultSize: 30, min: 16, collapsible: true },
        { defaultSize: 70 },
      ]);
      dragTo(160);
      expect(onSizeChange).toHaveBeenLastCalledWith([16, 84]);
    });

    it('preserves the size of a farther flexible pane when a fixed pane collapses', () => {
      const { handle, onSizeChange } = setup(
        [
          { defaultSize: 1, max: '700px' },
          { defaultSize: '200px', min: '100px', collapseThreshold: '150px', collapsible: true },
          { defaultSize: 1 },
        ],
        '110px',
      );
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      expect(onSizeChange).toHaveBeenLastCalledWith([60, '0px', 40]);
    });

    it('keeps flexible panes filling small amounts of remaining space', () => {
      const { handle, onSizeChange } = setup(
        [{ defaultSize: '900px' }, { defaultSize: 19 }, { defaultSize: 1 }],
        '95px',
      );
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      const [fixed, first, second] = onSizeChange.mock.calls[0]![0];
      expect(fixed).toBe('995px');
      expect(first + second).toBeGreaterThanOrEqual(1);
    });

    it('reopens a collapsed pane at its minimum', () => {
      const { handle, onSizeChange } = setup(
        [{ defaultSize: 85 }, { defaultSize: 15, min: 15, collapsible: true }],
        1,
      );
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      expect(onSizeChange).toHaveBeenLastCalledWith([100, 0]);
      fireEvent.keyDown(handle, { key: 'ArrowLeft' });
      expect(onSizeChange).toHaveBeenLastCalledWith([85, 15]);
    });

    it('restores the actual space a flexible pane occupied before collapse', () => {
      const { handle, onSizeChange } = setup(
        [{ defaultSize: '900px' }, { defaultSize: 1, collapsible: true }],
        '95px',
      );
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      fireEvent.keyDown(handle, { key: 'Enter' });
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith(['995px', 1]);
    });

    it('restores the middle pane from the side that grew', () => {
      const { onSizeChange } = setup(
        [
          { defaultSize: 40, min: 35 },
          { defaultSize: 20, min: 15, collapsible: true },
          { defaultSize: 40 },
        ],
        12,
      );
      const handle = screen.getByTestId('handle-1');
      fireEvent.keyDown(handle, { key: 'ArrowLeft' });
      expect(onSizeChange).toHaveBeenLastCalledWith([40, 0, 60]);
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith([40, 20, 40]);
    });

    it('does not subtract newly available space from a fixed neighbor on expansion', () => {
      const { handle, onSizeChange } = setup([
        { defaultSize: '800px' },
        { defaultSize: 20, collapsible: true },
      ]);
      fireEvent.keyDown(handle, { key: 'Enter' });
      vi.spyOn(screen.getByTestId('container'), 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 1800, 600),
      );
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange.mock.calls.at(-1)?.[0][0]).toBe('800px');
    });

    it('does not magnify residual weights when flexible panes are fully collapsed', () => {
      const { handle, onSizeChange } = setup([
        { defaultSize: '200px' },
        { defaultSize: 5 },
        { defaultSize: 1 },
      ]);
      fireEvent.keyDown(handle, { key: 'End' });
      expect(onSizeChange).toHaveBeenLastCalledWith(['1000px', 0, 0]);
    });

    it('keeps the original fixed pane when a smaller container still fits it', () => {
      const { handle, onSizeChange } = setup([
        { defaultSize: '200px' },
        { defaultSize: 60, collapsible: true },
      ]);
      fireEvent.keyDown(handle, { key: 'Enter' });
      vi.spyOn(screen.getByTestId('container'), 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 500, 600),
      );
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith(['200px', 60]);
    });

    it('does not replace a resized pane with its default when no flexible space remains', () => {
      const { handle, onSizeChange } = setup(
        [{ defaultSize: '200px' }, { defaultSize: 80, collapsible: true }],
        '700px',
      );
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      fireEvent.keyDown(handle, { key: 'Enter' });
      vi.spyOn(screen.getByTestId('container'), 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 900, 600),
      );
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith(['1000px', 0]);
    });

    it('restores a distant donor when the intervening pane is at its minimum', () => {
      const { onSizeChange } = setup(
        [{ defaultSize: 20, collapsible: true }, { defaultSize: 10, min: 10 }, { defaultSize: 70 }],
        20,
      );
      fireEvent.keyDown(screen.getByTestId('handle-1'), { key: 'ArrowLeft' });
      expect(onSizeChange).toHaveBeenLastCalledWith([0, 10, 90]);
      fireEvent.keyDown(screen.getByTestId('handle-0'), { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith([20, 10, 70]);
    });

    it('can collapse a flexible pane even when there is no free space', () => {
      const { handle, onSizeChange } = setup([
        { defaultSize: '1000px' },
        { defaultSize: 1, collapsible: true },
      ]);
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith(['1000px', 0]);
    });

    it('restores flexible proportions after a resize', () => {
      const { handle, onSizeChange } = setup(
        [{ defaultSize: '30%', collapsible: true }, { defaultSize: '70%' }],
        '10px',
      );
      fireEvent.keyDown(handle, { key: 'Enter' });
      vi.spyOn(screen.getByTestId('container'), 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 2000, 600),
      );
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith(['30%', '70%']);
    });

    it('reports collapse for re-encoded panes beyond the handle', () => {
      const { dragTo, onCollapseChange, onSizeChange } = setup([
        { defaultSize: '1000px' },
        { defaultSize: 1 },
        { defaultSize: 1, collapsible: true },
      ]);
      dragTo(200);
      expect(onCollapseChange).toHaveBeenCalledWith(2, true);
      fireEvent.keyDown(screen.getByTestId('handle-1'), { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith(['900px', 9, 1]);
    });

    it('can draw from a farther pane when reopening at the minimum', () => {
      const { onSizeChange } = setup(
        [
          { defaultSize: 40 },
          { defaultSize: 0, min: 20, collapsible: true },
          { defaultSize: 10, min: 10, collapsible: true },
          { defaultSize: 50, min: 40 },
        ],
        20,
      );
      fireEvent.keyDown(screen.getByTestId('handle-1'), { key: 'ArrowRight' });
      expect(onSizeChange).toHaveBeenLastCalledWith([40, 20, 0, 40]);
    });

    it('remembers the size of each collapsed pane independently', () => {
      const { handle, dragTo, onSizeChange } = setup(
        [
          { defaultSize: 20, collapsible: true },
          { defaultSize: 40 },
          { defaultSize: 20, min: 10 },
          { defaultSize: 20, collapsible: true },
        ],
        30,
      );
      dragTo(400);
      fireEvent.keyDown(handle, { key: 'Enter' });
      fireEvent.keyDown(screen.getByTestId('handle-1'), { key: 'ArrowRight' });
      fireEvent.keyDown(handle, { key: 'Enter' });
      expect(onSizeChange).toHaveBeenLastCalledWith([30, 60, 10, 0]);
    });

    it('takes the remainder from the farther pane when dragging beyond collapse', () => {
      const { dragTo, onSizeChange } = setup([
        { defaultSize: 30, max: 60 },
        { defaultSize: 20, min: 15, collapsible: true },
        { defaultSize: 50 },
      ]);
      dragTo(510);
      expect(onSizeChange).toHaveBeenLastCalledWith([51, 0, 49]);
    });

    it('collapses fractional sizes when the receiving pane can grow to 100%', () => {
      const { handle, onSizeChange } = setup(
        [
          { defaultSize: 30.1, min: 15, collapsible: true },
          { defaultSize: 69.9, max: 100 },
        ],
        15.2,
      );
      fireEvent.keyDown(handle, { key: 'ArrowLeft' });
      expect(onSizeChange).toHaveBeenLastCalledWith([0, 100]);
    });
  },
);
