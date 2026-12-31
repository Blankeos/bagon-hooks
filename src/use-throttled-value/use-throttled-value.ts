import { Accessor, createEffect, untrack } from 'solid-js';
import { createValueSignal } from '../utils/create-value-signal';
import { useThrottledCallback } from '../use-throttled-callback/use-throttled-callback';

/**
 * Returns a throttled version of a reactive value.
 *
 * @param value Accessor to throttle
 * @param wait Throttle wait time in ms
 */
export function useThrottledValue<T = any>(value: Accessor<T>, wait: number): Accessor<T> {
  const [throttled, setThrottled] = createValueSignal(untrack(value), { equals: Object.is });
  let latest = untrack(value);

  const throttledSetValue = useThrottledCallback((next: T) => {
    setThrottled(_ => next);
  }, wait);

  createEffect(value, next => {
    if (!Object.is(next, latest)) {
      latest = next;
      throttledSetValue(next);
    }
  });

  return throttled;
}
