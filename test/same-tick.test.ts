import { createRoot, flush, snapshot } from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useCounter,
  useCountdown,
  useDisclosure,
  useLocalStorageStore,
  useMap,
  usePagination,
  useSet,
  useToggle,
} from '../src';

function mount<T>(use: () => T) {
  const result = createRoot(dispose => ({ value: use(), dispose }));
  flush();
  return result;
}

// Signals only show a new value after the current tick, so two calls in one event handler
// must build on each other instead of both starting from the old value.
describe('two calls in the same tick', () => {
  it('useCounter', () => {
    const { value, dispose } = mount(() => useCounter(0));
    const [count, { increment }] = value;
    increment();
    increment();
    flush();
    expect(count()).toBe(2);
    dispose();
  });

  it('useMap and useSet', () => {
    const { value, dispose } = mount(() => ({ map: useMap<string, number>(), set: useSet() }));
    value.map.set('a', 1);
    value.map.set('b', 2);
    expect(value.map.delete('a')).toBe(true);
    value.set.add('a');
    value.set.add('b');
    flush();
    expect([...value.map()]).toEqual([['b', 2]]);
    expect([...value.set()]).toEqual(['a', 'b']);
    dispose();
  });

  it('usePagination', () => {
    const { value, dispose } = mount(() => usePagination({ total: 10 }));
    value.next();
    value.next();
    flush();
    expect(value.active()).toBe(3);
    dispose();
  });

  it('useToggle', () => {
    const { value, dispose } = mount(() => useToggle(['a', 'b', 'c']));
    const [option, toggle] = value;
    toggle();
    toggle();
    flush();
    expect(option()).toBe('c');
    dispose();
  });

  it('useDisclosure reports each change once', () => {
    const calls: string[] = [];
    const { value, dispose } = mount(() =>
      useDisclosure(false, {
        onOpen: () => calls.push('open'),
        onClose: () => calls.push('close'),
      }),
    );
    const [opened, { open, toggle }] = value;
    open();
    open();
    toggle();
    flush();
    expect(opened()).toBe(false);
    expect(calls).toEqual(['open', 'close']);
    dispose();
  });
});

describe('useLocalStorageStore setter', () => {
  beforeEach(() => localStorage.clear());

  const mountStore = () =>
    mount(() => useLocalStorageStore({ key: 'user', defaultValue: { name: 'Ann', tags: ['a'] } }));
  const stored = () => JSON.parse(localStorage.getItem('user')!);

  it('changes the draft and saves it right away', () => {
    const { value, dispose } = mountStore();
    const [user, setUser] = value;
    setUser(draft => {
      draft.name = 'Bo';
    });
    setUser(draft => {
      draft.tags.push('b');
    });
    expect(stored()).toEqual({ name: 'Bo', tags: ['a', 'b'] });
    flush();
    expect(snapshot(user)).toEqual({ name: 'Bo', tags: ['a', 'b'] });
    dispose();
  });

  it('replaces the value with a returned object', () => {
    const { value, dispose } = mountStore();
    const [user, setUser] = value;
    setUser(() => ({ name: 'Cy', tags: [] }));
    flush();
    expect(snapshot(user)).toEqual({ name: 'Cy', tags: [] });
    expect(stored()).toEqual({ name: 'Cy', tags: [] });
    dispose();
  });
});

describe('useCountdown', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('stops for good when onTick disposes its owner', () => {
    const onTick = vi.fn(() => root.dispose());
    const root = mount(() => useCountdown({ countStart: 5000, onTick }));
    root.value.start();
    flush();
    vi.advanceTimersByTime(1000);
    expect(onTick).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
