import { createSignal, type Signal, type SignalOptions } from 'solid-js';

/**
 * `createSignal` for a value of any type. Solid runs a function passed to `createSignal`
 * and tracks its result, so a function that is itself the value has to be wrapped.
 */
export function createValueSignal<T>(value: T, options?: SignalOptions<T>): Signal<T> {
  return typeof value === 'function'
    ? createSignal<T>(() => value, options)
    : createSignal<T>(value as Exclude<T, Function>, options);
}
