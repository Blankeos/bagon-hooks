import { createRoot, createSignal, flush } from 'solid-js';
import { render } from '@solidjs/web';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeRadialValue, useCountdown, useTilt } from '../src';
import type { UseCountdownOptions, UseTiltOptions } from '../src';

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

describe('Mantine 9.9.0: use-radial-move', () => {
  it('rounds value to the nearest step', () => {
    expect(normalizeRadialValue(10.2, 1)).toBe(10);
    expect(normalizeRadialValue(10.6, 1)).toBe(11);
    expect(normalizeRadialValue(31, 30)).toBe(30);
    expect(normalizeRadialValue(46, 30)).toBe(60);
    expect(normalizeRadialValue(90, 1)).toBe(90);
  });

  it('wraps 360 to 0', () => {
    expect(normalizeRadialValue(360, 1)).toBe(0);
    expect(normalizeRadialValue(359.6, 1)).toBe(0);
    expect(normalizeRadialValue(350, 30)).toBe(0);
    expect(normalizeRadialValue(0, 30)).toBe(0);
  });

  it('supports decimal steps', () => {
    expect(normalizeRadialValue(0.2 + 0.1, 0.1)).toBe(0.3);
    expect(normalizeRadialValue(10.24, 0.1)).toBe(10.2);
    expect(normalizeRadialValue(359.96, 0.1)).toBe(0);
  });

  it('supports steps that do not divide 360', () => {
    expect(normalizeRadialValue(10, 7)).toBe(7);
    expect(normalizeRadialValue(11, 7)).toBe(14);
    expect(normalizeRadialValue(357, 7)).toBe(357);
    expect(normalizeRadialValue(359, 7)).toBe(0);
    expect(normalizeRadialValue(360, 7)).toBe(0);
  });

  it('rounds to 0 when 360 is the nearest step on the circle', () => {
    expect(normalizeRadialValue(356, 50)).toBe(0);
    expect(normalizeRadialValue(355, 50)).toBe(0);
    expect(normalizeRadialValue(354, 50)).toBe(350);
  });
});

describe('Mantine 9.9.0: use-countdown', () => {
  beforeAll(() => {
    vi.useFakeTimers();
  });

  beforeEach(() => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllTimers();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  const mount = (options: UseCountdownOptions) => run(() => useCountdown(options)).result;

  it('returns the initial count in countStart mode without starting automatically', () => {
    const hook = mount({ countStart: 3000 });
    expect(hook.count()).toBe(3000);
    expect(hook.running()).toBe(false);
  });

  it('clamps a negative countStart to 0', () => {
    expect(mount({ countStart: -500 }).count()).toBe(0);
  });

  it('counts down without drift after start is called', () => {
    const hook = mount({ countStart: 3000, interval: 1000 });
    hook.start();
    flush();
    expect(hook.running()).toBe(true);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(2000);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(1000);
  });

  it('clamps count to 0 and calls onComplete exactly once', () => {
    const onComplete = vi.fn();
    const hook = mount({ countStart: 2000, interval: 1000, onComplete });
    hook.start();
    flush();
    vi.advanceTimersByTime(3000);
    flush();
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('calls onTick on each tick with the remaining count', () => {
    const onTick = vi.fn();
    const hook = mount({ countStart: 3000, interval: 1000, onTick });
    hook.start();
    flush();
    vi.advanceTimersByTime(2000);
    expect(onTick).toHaveBeenNthCalledWith(1, 2000);
    expect(onTick).toHaveBeenNthCalledWith(2, 1000);
  });

  it('stop keeps the current count and resumes from it', () => {
    const hook = mount({ countStart: 5000, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(2000);
    flush();
    expect(hook.count()).toBe(3000);
    hook.stop();
    flush();
    expect(hook.running()).toBe(false);
    vi.advanceTimersByTime(5000);
    flush();
    expect(hook.count()).toBe(3000);
    hook.start();
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(2000);
  });

  it('snapshots the accurate remaining time when stopped between ticks', () => {
    const hook = mount({ countStart: 5000, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(1500);
    flush();
    expect(hook.count()).toBe(4000);
    hook.stop();
    flush();
    expect(hook.count()).toBe(3500);
    hook.start();
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(2500);
  });

  it('reset stops the countdown and restores the initial count', () => {
    const hook = mount({ countStart: 5000, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(2000);
    hook.reset();
    flush();
    expect(hook.count()).toBe(5000);
    expect(hook.running()).toBe(false);
  });

  it('restarts from countStart when reset and start are called together', () => {
    const hook = mount({ countStart: 5000, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(2000);
    hook.reset();
    hook.start();
    flush();
    expect(hook.count()).toBe(5000);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(4000);
  });

  it('ignores repeated start calls while running', () => {
    const hook = mount({ countStart: 5000, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(2000);
    hook.start();
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(2000);
  });

  it('restarts from countStart after reaching 0 in countStart mode', () => {
    const hook = mount({ countStart: 2000, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(2000);
    flush();
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    hook.start();
    flush();
    expect(hook.count()).toBe(2000);
    expect(hook.running()).toBe(true);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(1000);
  });

  it('restarts from countStart after a paused and resumed run reaches 0', () => {
    const hook = mount({ countStart: 10_000, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(3000);
    hook.stop();
    flush();
    expect(hook.count()).toBe(7000);
    hook.start();
    flush();
    vi.advanceTimersByTime(7000);
    flush();
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    hook.start();
    flush();
    expect(hook.count()).toBe(10_000);
  });

  it('restarts from the new countStart after a run finished while countStart changed', () => {
    const [countStart, setCountStart] = createSignal(5000);
    const hook = mount({ countStart, interval: 1000 });
    hook.start();
    flush();
    setCountStart(8000);
    flush();
    vi.advanceTimersByTime(5000);
    flush();
    expect(hook.count()).toBe(0);
    hook.start();
    flush();
    expect(hook.count()).toBe(8000);
  });

  it('exposes formatted segments', () => {
    const hook = mount({ countStart: 90_061_500, interval: 1000 });
    expect(hook.formatted()).toEqual({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
      milliseconds: 500,
    });
  });

  it('auto-starts and computes remaining time in targetDate mode', () => {
    const hook = mount({ targetDate: new Date(Date.now() + 5000), interval: 1000 });
    expect(hook.running()).toBe(true);
    expect(hook.count()).toBe(5000);
    vi.advanceTimersByTime(2000);
    flush();
    expect(hook.count()).toBe(3000);
  });

  it('fires onComplete when a target date is reached', () => {
    const onComplete = vi.fn();
    const hook = mount({ targetDate: new Date(Date.now() + 3000), interval: 1000, onComplete });
    vi.advanceTimersByTime(3000);
    flush();
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('recomputes the remaining time when targetDate changes', () => {
    const [targetDate, setTargetDate] = createSignal<Date | string | undefined>(
      new Date(Date.now() + 3000),
    );
    const hook = mount({ targetDate, interval: 1000 });
    expect(hook.count()).toBe(3000);
    setTargetDate(new Date(Date.now() + 10_000));
    flush();
    expect(hook.count()).toBe(10_000);
  });

  it('does not react to a new Date object for the same time', () => {
    const onComplete = vi.fn();
    const time = Date.now() + 3000;
    const [targetDate, setTargetDate] = createSignal<Date>(new Date(time));
    const hook = mount({ targetDate, interval: 1000, autoStart: false, onComplete });
    setTargetDate(new Date(time));
    flush();
    expect(hook.running()).toBe(false);
  });

  it('auto-starts when targetDate is provided after being undefined', () => {
    const [targetDate, setTargetDate] = createSignal<Date | undefined>();
    const hook = mount({ targetDate, interval: 1000 });
    expect(hook.running()).toBe(false);
    setTargetDate(new Date(Date.now() + 5000));
    flush();
    expect(hook.running()).toBe(true);
    expect(hook.count()).toBe(5000);
    vi.advanceTimersByTime(2000);
    flush();
    expect(hook.count()).toBe(3000);
  });

  it('completes immediately when targetDate moves into the past while running', () => {
    const onComplete = vi.fn();
    const [targetDate, setTargetDate] = createSignal<Date>(new Date(Date.now() + 5000));
    const hook = mount({ targetDate, interval: 1000, onComplete });
    expect(hook.running()).toBe(true);
    setTargetDate(new Date(Date.now() - 1000));
    flush();
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('stops the countdown when targetDate is removed', () => {
    const [targetDate, setTargetDate] = createSignal<Date | undefined>(new Date(Date.now() + 5000));
    const hook = mount({ targetDate, interval: 1000 });
    expect(hook.running()).toBe(true);
    setTargetDate(undefined);
    flush();
    expect(hook.running()).toBe(false);
  });

  it('starts from countStart after switching away from targetDate mode', () => {
    const [targetDate, setTargetDate] = createSignal<Date | undefined>(
      new Date(Date.now() + 30_000),
    );
    const [countStart, setCountStart] = createSignal<number | undefined>();
    const hook = mount({ targetDate, countStart, interval: 1000 });
    expect(hook.count()).toBe(30_000);
    setCountStart(8000);
    flush();
    setTargetDate(undefined);
    flush();
    expect(hook.running()).toBe(false);
    expect(hook.count()).toBe(8000);
    hook.start();
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(7000);
  });

  it('starts automatically in countStart mode when autoStart is true', () => {
    const hook = mount({ countStart: 3000, autoStart: true });
    expect(hook.running()).toBe(true);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(2000);
  });

  it('reset in targetDate mode stops and restores the time remaining until targetDate', () => {
    const hook = mount({ targetDate: new Date(Date.now() + 10_000), interval: 1000 });
    vi.advanceTimersByTime(3000);
    flush();
    expect(hook.count()).toBe(7000);
    hook.reset();
    flush();
    expect(hook.running()).toBe(false);
    expect(hook.count()).toBe(7000);
    vi.advanceTimersByTime(2000);
    flush();
    expect(hook.count()).toBe(7000);
  });

  it('does not start in targetDate mode when autoStart is false until start is called', () => {
    const hook = mount({
      targetDate: new Date(Date.now() + 10_000),
      interval: 1000,
      autoStart: false,
    });
    expect(hook.running()).toBe(false);
    expect(hook.count()).toBe(10_000);
    vi.advanceTimersByTime(2000);
    hook.start();
    flush();
    expect(hook.running()).toBe(true);
    expect(hook.count()).toBe(8000);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(7000);
  });

  it('clears the timeout on dispose', () => {
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const onTick = vi.fn();
    const { dispose } = run(() => useCountdown({ countStart: 5000, autoStart: true, onTick }));
    clearTimeoutSpy.mockClear();
    dispose();
    expect(clearTimeoutSpy).toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(onTick).not.toHaveBeenCalled();
  });

  it('treats an invalid targetDate as count 0 without running or completing', () => {
    const onComplete = vi.fn();
    const onTick = vi.fn();
    const hook = mount({ targetDate: 'not a date', interval: 1000, onComplete, onTick });
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    hook.start();
    flush();
    vi.advanceTimersByTime(3000);
    flush();
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    expect(onComplete).not.toHaveBeenCalled();
    expect(onTick).not.toHaveBeenCalled();
  });

  it('starts counting when an invalid targetDate becomes valid', () => {
    const onComplete = vi.fn();
    const [targetDate, setTargetDate] = createSignal<Date | string>('not a date');
    const hook = mount({ targetDate, interval: 1000, onComplete });
    expect(hook.count()).toBe(0);
    setTargetDate(new Date(Date.now() + 5000));
    flush();
    expect(hook.running()).toBe(true);
    expect(hook.count()).toBe(5000);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(4000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('stops without completing when a valid targetDate becomes invalid', () => {
    const onComplete = vi.fn();
    const [targetDate, setTargetDate] = createSignal<Date | string>(new Date(Date.now() + 5000));
    const hook = mount({ targetDate, interval: 1000, onComplete });
    setTargetDate('not a date');
    flush();
    expect(hook.count()).toBe(0);
    expect(hook.running()).toBe(false);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('resets count when countStart changes while idle', () => {
    const [countStart, setCountStart] = createSignal(30_000);
    const hook = mount({ countStart, interval: 1000 });
    setCountStart(60_000);
    flush();
    expect(hook.count()).toBe(60_000);
    hook.start();
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(59_000);
  });

  it('keeps the current end timestamp when countStart changes while running', () => {
    const [countStart, setCountStart] = createSignal(30_000);
    const hook = mount({ countStart, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(2000);
    setCountStart(60_000);
    flush();
    expect(hook.running()).toBe(true);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(27_000);
  });

  it('resets count when countStart changes while paused', () => {
    const [countStart, setCountStart] = createSignal(30_000);
    const hook = mount({ countStart, interval: 1000 });
    hook.start();
    flush();
    vi.advanceTimersByTime(15_000);
    hook.stop();
    flush();
    expect(hook.count()).toBe(15_000);
    setCountStart(45_000);
    flush();
    expect(hook.count()).toBe(45_000);
    hook.start();
    flush();
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(44_000);
  });

  it('does not call onComplete again when start is called on an expired targetDate', () => {
    const onComplete = vi.fn();
    const hook = mount({ targetDate: new Date(Date.now() - 1000), onComplete });
    hook.start();
    hook.start();
    flush();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not call onComplete again when start is called repeatedly with countStart 0', () => {
    const onComplete = vi.fn();
    const hook = mount({ countStart: 0, onComplete });
    hook.start();
    hook.start();
    flush();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('aligns ticks to the target date grid', () => {
    const onTick = vi.fn();
    mount({ targetDate: Date.now() + 2400, interval: 1000, onTick });
    vi.advanceTimersByTime(399);
    expect(onTick).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onTick).toHaveBeenLastCalledWith(2000);
    vi.advanceTimersByTime(1000);
    expect(onTick).toHaveBeenLastCalledWith(1000);
    vi.advanceTimersByTime(1000);
    expect(onTick).toHaveBeenLastCalledWith(0);
    expect(onTick).toHaveBeenCalledTimes(3);
  });

  it('realigns to the target date grid after a late tick', () => {
    const onTick = vi.fn();
    mount({ targetDate: Date.now() + 5000, interval: 1000, onTick });
    const fakeNow = Date.now.bind(Date);
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow() + 1);
    vi.advanceTimersByTime(5000);
    expect(onTick.mock.calls.map(([count]) => count)).toEqual([4000, 3000, 2000, 1000, 0]);
  });

  it('reports whole grid values in targetDate mode when ticks fire late', () => {
    const hook = mount({ targetDate: Date.now() + 5000, interval: 1000 });
    const counts = [hook.count()];
    const seconds = [hook.formatted().seconds];
    let offset = 0;
    const fakeNow = Date.now.bind(Date);
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow() + offset);
    [1, 3, 2, 1, 2].forEach(lateness => {
      offset += lateness;
      vi.advanceTimersByTime(1000);
      flush();
      counts.push(hook.count());
      seconds.push(hook.formatted().seconds);
    });
    expect(counts).toEqual([5000, 4000, 3000, 2000, 1000, 0]);
    expect(seconds).toEqual([5, 4, 3, 2, 1, 0]);
  });

  it('does not report the same grid value twice when a tick fires more than half an interval late', () => {
    const onTick = vi.fn();
    const hook = mount({ targetDate: Date.now() + 5000, interval: 1000, onTick });
    const counts = [hook.count()];
    const fakeNow = Date.now.bind(Date);
    let offset = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow() + offset);
    offset = 600;
    vi.advanceTimersByTime(1000);
    flush();
    counts.push(hook.count());
    [1400, 1000, 1000].forEach(step => {
      vi.advanceTimersByTime(step);
      flush();
      counts.push(hook.count());
    });
    expect(counts).toEqual([5000, 3000, 2000, 1000, 0]);
    expect(onTick.mock.calls.map(([value]) => value)).toEqual([3000, 2000, 1000, 0]);
  });

  it('starts a targetDate run on the grid value when the target was created a moment earlier', () => {
    const hook = mount({ targetDate: Date.now() + 4998, interval: 1000 });
    const seconds = [hook.formatted().seconds];
    const counts = [hook.count()];
    [998, 1000, 1000].forEach(step => {
      vi.advanceTimersByTime(step);
      flush();
      counts.push(hook.count());
      seconds.push(hook.formatted().seconds);
    });
    expect(counts).toEqual([5000, 4000, 3000, 2000]);
    expect(seconds).toEqual([5, 4, 3, 2]);
  });

  it('reports whole grid values anchored to the start in countStart mode when ticks fire late', () => {
    const onComplete = vi.fn();
    const hook = mount({ countStart: 2500, interval: 1000, autoStart: true, onComplete });
    const counts = [hook.count()];
    let offset = 0;
    const fakeNow = Date.now.bind(Date);
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow() + offset);
    [2, 1, 3].forEach(lateness => {
      offset += lateness;
      vi.advanceTimersByTime(1000);
      flush();
      counts.push(hook.count());
    });
    expect(counts).toEqual([2500, 1500, 500, 0]);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('reports a single snapped tick after a large clock jump', () => {
    const onTick = vi.fn();
    const onComplete = vi.fn();
    mount({ targetDate: Date.now() + 10_000, interval: 1000, onTick, onComplete });
    const fakeNow = Date.now.bind(Date);
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow() + 6004);
    vi.advanceTimersByTime(1000);
    expect(onTick.mock.calls.map(([count]) => count)).toEqual([3000]);
    vi.advanceTimersByTime(3000);
    expect(onTick).toHaveBeenLastCalledWith(0);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  // Different from Mantine, which rounds the last late tick to 0 and completes early
  it.each([
    { mode: 'targetDate', options: () => ({ targetDate: Date.now() + 5000 }), last: 1000 },
    { mode: 'countStart', options: () => ({ countStart: 4800, autoStart: true }), last: 800 },
  ])('does not complete before the end when a tick is late ($mode)', ({ options, last }) => {
    const onTick = vi.fn();
    const onComplete = vi.fn();
    const hook = mount({ ...options(), interval: 1000, onTick, onComplete });
    vi.advanceTimersByTime(3000);
    onTick.mockClear();

    // The tick for 4000 only runs at 4600
    const fakeNow = Date.now.bind(Date);
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => fakeNow() + 600);
    vi.advanceTimersByTime(1000);
    flush();
    expect(hook.count()).toBe(last);
    expect(hook.running()).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();

    vi.advanceTimersByTime(last === 1000 ? 399 : 199);
    expect(onComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    flush();
    expect(hook.count()).toBe(0);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onTick.mock.calls.map(([count]) => count)).toEqual([last, 0]);
    clock.mockRestore();
  });

  it('waits for the end without repeating a tick when the last timer fires early', () => {
    const onTick = vi.fn();
    const onComplete = vi.fn();
    mount({ targetDate: Date.now() + 2000, interval: 1000, onTick, onComplete });
    vi.advanceTimersByTime(1000);

    // The clock runs 1 ms behind the timer
    const fakeNow = Date.now.bind(Date);
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow() - 1);
    vi.advanceTimersByTime(1000);
    expect(onComplete).not.toHaveBeenCalled();
    expect(onTick.mock.calls.map(([count]) => count)).toEqual([1000]);

    vi.advanceTimersByTime(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onTick.mock.calls.map(([count]) => count)).toEqual([1000, 0]);
  });

  it('clamps the last tick to the end of the countdown', () => {
    const onTick = vi.fn();
    const onComplete = vi.fn();
    const hook = mount({ countStart: 2500, interval: 1000, autoStart: true, onTick, onComplete });
    vi.advanceTimersByTime(2000);
    flush();
    expect(hook.count()).toBe(500);
    expect(onComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    flush();
    expect(hook.count()).toBe(0);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onTick.mock.calls.map(([count]) => count)).toEqual([1500, 500, 0]);
  });
});

describe('Mantine 9.9.0: use-tilt', () => {
  let disposeView: (() => void) | undefined;

  afterEach(() => {
    disposeView?.();
    disposeView = undefined;
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  function mockRect(node: HTMLElement) {
    node.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 200,
        height: 100,
        right: 200,
        bottom: 100,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
  }

  function mountTarget(options?: UseTiltOptions, sized = true) {
    const container = document.createElement('div');
    document.body.appendChild(container);
    disposeView = render(() => {
      const { ref, roll, tilt, source } = useTilt<HTMLDivElement>(options);
      return (
        <div
          data-testid="target"
          ref={el => {
            if (sized) mockRect(el);
            ref(el);
          }}
        >{`${source()} ${roll()} ${tilt()}`}</div>
      );
    }, container);
    return container.querySelector<HTMLDivElement>('[data-testid="target"]')!;
  }

  const mouseMove = (target: EventTarget, clientX: number, clientY: number) =>
    target.dispatchEvent(new MouseEvent('mousemove', { clientX, clientY, bubbles: true }));

  function fireOrientation(beta: number | null, gamma: number | null) {
    const event = new Event('deviceorientation') as any;
    event.beta = beta;
    event.gamma = gamma;
    window.dispatchEvent(event);
  }

  it('returns correct initial value', () => {
    const { result, dispose } = run(() => useTilt());
    expect(typeof result.ref).toBe('function');
    expect(result.roll()).toBe(0);
    expect(result.tilt()).toBe(0);
    expect(result.source()).toBe('mouse');
    dispose();
  });

  it('computes roll and tilt from the cursor position relative to the target center', () => {
    const target = mountTarget();
    mouseMove(target, 150, 25);
    flush();
    expect(target.textContent).toBe('mouse 0.25 0.25');
    mouseMove(target, 100, 50);
    flush();
    expect(target.textContent).toBe('mouse 0 0');
  });

  it('applies mouse adjust functions to the raw values', () => {
    const target = mountTarget({ mouseRollAdjust: v => v * 2, mouseTiltAdjust: v => v * 4 });
    mouseMove(target, 150, 25);
    flush();
    expect(target.textContent).toBe('mouse 0.5 1');
  });

  it('does not update when the target has no size', () => {
    const target = mountTarget(undefined, false);
    mouseMove(target, 150, 25);
    flush();
    expect(target.textContent).toBe('mouse 0 0');
  });

  it('resets roll and tilt to 0 when the pointer leaves the target by default', () => {
    const target = mountTarget();
    mouseMove(target, 150, 25);
    target.dispatchEvent(new MouseEvent('mouseleave'));
    flush();
    expect(target.textContent).toBe('mouse 0 0');
  });

  it('does not reset on leave when resetOnLeave is false', () => {
    const target = mountTarget({ resetOnLeave: false });
    mouseMove(target, 150, 25);
    target.dispatchEvent(new MouseEvent('mouseleave'));
    flush();
    expect(target.textContent).toBe('mouse 0.25 0.25');
  });

  it('reacts to pointer movement anywhere on the page when trackWindow is true', () => {
    const target = mountTarget({ trackWindow: true });
    mouseMove(window, 150, 25);
    flush();
    expect(target.textContent).toBe('mouse 0.25 0.25');
  });

  it('switches source to deviceOrientation and computes roll/tilt from beta/gamma', () => {
    const target = mountTarget();
    fireOrientation(45, -90);
    flush();
    expect(target.textContent).toBe('deviceOrientation -0.5 -1');
  });

  it('ignores empty or zero device orientation readings before the source is active', () => {
    const target = mountTarget();
    fireOrientation(null, null);
    flush();
    expect(target.textContent).toBe('mouse 0 0');
    fireOrientation(0, 0);
    flush();
    expect(target.textContent).toBe('mouse 0 0');
  });

  it('processes neutral readings once device orientation is active', () => {
    const target = mountTarget();
    fireOrientation(45, 90);
    flush();
    expect(target.textContent).toBe('deviceOrientation -0.5 1');
    fireOrientation(0, 0);
    flush();
    expect(target.textContent).toBe('deviceOrientation 0 0');
  });

  it('gives device orientation priority over the mouse once it is available', () => {
    const target = mountTarget();
    fireOrientation(90, 90);
    mouseMove(target, 150, 25);
    flush();
    expect(target.textContent).toBe('deviceOrientation -1 1');
  });

  it('applies device orientation adjust functions', () => {
    const target = mountTarget({
      deviceOrientationRollAdjust: v => v * 2,
      deviceOrientationTiltAdjust: v => v + 1,
    });
    fireOrientation(45, 45);
    flush();
    expect(target.textContent).toBe('deviceOrientation -1 1.5');
  });

  it('removes window and target listeners on dispose', () => {
    const windowSpy = vi.spyOn(window, 'removeEventListener');
    const target = mountTarget();
    const targetSpy = vi.spyOn(target, 'removeEventListener');
    disposeView!();
    disposeView = undefined;
    expect(windowSpy).toHaveBeenCalledWith('deviceorientation', expect.any(Function));
    expect(targetSpy).toHaveBeenCalledWith('mousemove', expect.any(Function));
    expect(targetSpy).toHaveBeenCalledWith('mouseleave', expect.any(Function));
  });

  it('rebinds the mousemove listener when trackWindow changes', () => {
    const [trackWindow, setTrackWindow] = createSignal(false);
    const target = mountTarget({ trackWindow });
    setTrackWindow(true);
    flush();
    mouseMove(window, 150, 25);
    flush();
    expect(target.textContent).toBe('mouse 0.25 0.25');
    setTrackWindow(false);
    flush();
    mouseMove(window, 100, 50);
    flush();
    expect(target.textContent).toBe('mouse 0.25 0.25');
    mouseMove(target, 100, 50);
    flush();
    expect(target.textContent).toBe('mouse 0 0');
  });
});
