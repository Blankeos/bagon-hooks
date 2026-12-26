import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  untrack,
  type Accessor,
} from 'solid-js';

type MaybeAccessor<T> = T | Accessor<T>;

function access<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as Accessor<T>)() : value;
}

export interface UseCountdownFormatted {
  /** Number of whole days remaining */
  days: number;

  /** Number of whole hours remaining (0–23) */
  hours: number;

  /** Number of whole minutes remaining (0–59) */
  minutes: number;

  /** Number of whole seconds remaining (0–59) */
  seconds: number;

  /** Number of remaining milliseconds (0–999) */
  milliseconds: number;
}

export interface UseCountdownOptions {
  /** Target date to count down to (value or accessor). Mutually exclusive with `countStart`, clearing it stops
   * the countdown and resets `count` to `countStart`. An invalid date results in `count` of `0`, the countdown
   * does not run and `onComplete` is not called */
  targetDate?: MaybeAccessor<Date | number | string | null | undefined>;

  /** Duration in milliseconds to count down from in `countStart` mode (value or accessor),
   * changing it while the countdown is not running resets `count` */
  countStart?: MaybeAccessor<number | undefined>;

  /** Tick interval in milliseconds (value or accessor), `1000` by default. In `targetDate` mode ticks are aligned
   * to the target, so `count` starts rounded up to and each tick reports a whole number of intervals before it.
   * Values below `1` are clamped to `1` */
  interval?: MaybeAccessor<number | undefined>;

  /** Determines whether the countdown should start automatically,
   * `true` by default in `targetDate` mode, `false` by default in `countStart` mode */
  autoStart?: boolean;

  /** Called once when the countdown reaches `0` */
  onComplete?: () => void;

  /** Called on every tick with the remaining number of milliseconds */
  onTick?: (count: number) => void;
}

export interface UseCountdownReturnValue {
  /** Remaining number of milliseconds, never less than `0` */
  count: Accessor<number>;

  /** Remaining time split into days, hours, minutes, seconds and milliseconds */
  formatted: Accessor<UseCountdownFormatted>;

  /** `true` while the countdown is running */
  running: Accessor<boolean>;

  /** Starts the countdown. In `countStart` mode resumes from the current `count`,
   * or restarts from `countStart` if the countdown has already reached `0` */
  start: () => void;

  /** Stops the countdown, keeps the current `count` value */
  stop: () => void;

  /** Stops the countdown and resets `count` to `countStart`, or to the time remaining until `targetDate` */
  reset: () => void;
}

function formatCountdown(count: number): UseCountdownFormatted {
  return {
    days: Math.floor(count / 86_400_000),
    hours: Math.floor((count / 3_600_000) % 24),
    minutes: Math.floor((count / 60_000) % 60),
    seconds: Math.floor((count / 1000) % 60),
    milliseconds: Math.floor(count % 1000),
  };
}

interface TickGridInput {
  now: number;
  end: number;
  startedAt: number;
  interval: number;
  alignToEnd: boolean;
}

function positiveModulo(value: number, divisor: number) {
  return ((value % divisor) + divisor) % divisor;
}

function getNextTickDelay({ now, end, startedAt, interval, alignToEnd }: TickGridInput) {
  const gridOrigin = alignToEnd ? end : startedAt;
  const toNextGridLine = positiveModulo(gridOrigin - now - 1, interval) + 1;
  return Math.max(0, Math.min(end - now, toNextGridLine));
}

function getGridRemaining({ now, end, startedAt, interval, alignToEnd }: TickGridInput) {
  if (now >= end) {
    return 0;
  }

  const gridOrigin = alignToEnd ? end : startedAt;
  const gridNow = gridOrigin + Math.round((now - gridOrigin) / interval) * interval;
  // A late tick can round up to the end, but there is still time left: stay one step before it
  return end - (gridNow >= end ? gridNow - interval : gridNow);
}

function getTargetTime(targetDate: Date | number | string): number {
  return new Date(targetDate).getTime();
}

/**
 * Headless countdown to a `targetDate` or from a `countStart` duration, with `start`/`stop`/`reset`.
 * Remaining time is always computed from a stored end timestamp, so it does not drift.
 */
export function useCountdown(options: UseCountdownOptions = {}): UseCountdownReturnValue {
  const targetDate = () => access(options.targetDate);
  const isTargetMode = () => {
    const value = targetDate();
    return value !== undefined && value !== null;
  };
  const interval = () => Math.max(1, access(options.interval) ?? 1000);
  const clampedCountStart = createMemo(() => Math.max(0, access(options.countStart) ?? 0));
  const targetTime = createMemo(
    () => {
      const value = targetDate();
      return value === undefined || value === null ? null : getTargetTime(value);
    },
    { equals: Object.is },
  );
  const resolvedAutoStart = () => options.autoStart ?? isTargetMode();

  const [count, setCount] = createSignal(untrack(() => (isTargetMode() ? 0 : clampedCountStart())));
  const [running, setRunning] = createSignal(false);
  // Changes on every start, so `stop` and `start` in the same tick still restart the timer
  const [session, setSession] = createSignal(0);

  // Non-reactive boxes, read at event / tick time. The signals above only update after the
  // current tick, `isRunning` and `remaining` are always the latest.
  let isRunning = false;
  let remaining = untrack(count);
  let end = 0;
  let anchor = 0;
  let completed = false;

  const updateRunning = (value: boolean) => {
    isRunning = value;
    setRunning(value);
  };

  const updateCount = (value: number) => {
    remaining = value;
    setCount(value);
  };

  const syncToEnd = (nextEnd: number, alignToGrid = false) => {
    const exact = Number.isNaN(nextEnd) ? 0 : Math.max(0, nextEnd - Date.now());
    const step = untrack(interval);
    end = nextEnd;
    updateCount(alignToGrid ? Math.ceil(exact / step) * step : exact);
    return remaining;
  };

  const getEnd = (resume: boolean) =>
    untrack(() => {
      const target = targetDate();
      if (target !== undefined && target !== null) {
        return getTargetTime(target);
      }

      const base = resume && remaining > 0 ? remaining : clampedCountStart();
      return Date.now() + base;
    });

  const complete = () => {
    updateRunning(false);
    if (!completed && !Number.isNaN(end)) {
      completed = true;
      options.onComplete?.();
    }
  };

  const start = () => {
    if (isRunning) {
      return;
    }

    if (syncToEnd(getEnd(true), untrack(isTargetMode)) > 0) {
      anchor = Date.now();
      completed = false;
      updateRunning(true);
      setSession(id => id + 1);
    } else {
      complete();
    }
  };

  const stop = () => {
    if (isRunning) {
      syncToEnd(end);
    }
    updateRunning(false);
  };

  const reset = () => {
    updateRunning(false);
    syncToEnd(getEnd(false));
  };

  onSettled(() => {
    if (untrack(resolvedAutoStart)) {
      start();
    } else {
      reset();
    }
  });

  createEffect(
    targetTime,
    time => {
      if (time === null) {
        reset();
        return;
      }

      if (syncToEnd(time, isRunning) <= 0) {
        complete();
      } else if (!isRunning && untrack(resolvedAutoStart)) {
        start();
      }
    },
    { defer: true },
  );

  createEffect(
    clampedCountStart,
    () => {
      if (!untrack(isTargetMode) && !isRunning) {
        syncToEnd(getEnd(false));
      }
    },
    { defer: true },
  );

  const getTimerInput = () => ({
    session: session(),
    active: running(),
    step: interval(),
    alignToEnd: isTargetMode(),
    target: targetTime(),
  });

  createEffect(getTimerInput, ({ active, step, alignToEnd }) => {
    if (!active) {
      return;
    }

    let timeoutId = -1;
    let disposed = false;

    const getGridInput = (): TickGridInput => ({
      now: Date.now(),
      end,
      startedAt: anchor,
      interval: step,
      alignToEnd,
    });

    const scheduleAfter = (reportedRemaining: number) => {
      const now = Date.now();
      const nextGridLineAt = end - reportedRemaining + step;
      const delay = Math.min(end, nextGridLineAt) - now;
      timeoutId = window.setTimeout(tick, Math.max(1, delay));
    };

    const tick = () => {
      if (!isRunning) {
        return;
      }

      const nextRemaining = getGridRemaining(getGridInput());
      if (nextRemaining === remaining) {
        // The timer fired a moment early, this value is already reported
        scheduleAfter(nextRemaining);
        return;
      }

      updateCount(nextRemaining);
      options.onTick?.(nextRemaining);

      // `onTick` may have stopped the countdown or disposed its owner
      if (disposed || !isRunning) {
        return;
      }

      if (nextRemaining <= 0) {
        complete();
      } else {
        scheduleAfter(nextRemaining);
      }
    };

    timeoutId = window.setTimeout(tick, getNextTickDelay(getGridInput()));

    return () => {
      disposed = true;
      window.clearTimeout(timeoutId);
    };
  });

  const formatted = createMemo(() => formatCountdown(count()));

  return { count, formatted, running, start, stop, reset };
}

export namespace useCountdown {
  export type Options = UseCountdownOptions;
  export type ReturnValue = UseCountdownReturnValue;
  export type Formatted = UseCountdownFormatted;
}
