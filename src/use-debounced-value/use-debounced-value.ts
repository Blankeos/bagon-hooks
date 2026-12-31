import { Accessor, createEffect, onCleanup, untrack } from 'solid-js';
import { createValueSignal } from '../utils/create-value-signal';

export interface UseDebouncedValueOptions {
  leading?: boolean;
}

export interface UseDebouncedValueHandlers {
  cancel: () => void;
  flush: () => void;
}

export type UseDebouncedValueReturnValue<T> = [Accessor<T>, () => void, UseDebouncedValueHandlers];

export function useDebouncedValue<T = any>(
  source: Accessor<T>,
  wait: number,
  options: UseDebouncedValueOptions = { leading: false },
): UseDebouncedValueReturnValue<T> {
  const initialValue = untrack(source);
  const [value, setValue] = createValueSignal(initialValue);
  let timeout: number | null = null;
  let cooldown = false;
  let latestValue = initialValue;

  const clearTimer = () => {
    if (timeout != null) {
      window.clearTimeout(timeout);
      timeout = null;
    }
  };

  const cancel = () => {
    clearTimer();
    cooldown = false;
  };

  const flush = () => {
    if (timeout) {
      cancel();
      cooldown = false;
      setValue(() => latestValue as any);
    }
  };

  // `defer` skips the first value, which `value` already starts with
  createEffect(
    () => ({ current: source(), leading: options.leading }),
    ({ current, leading }) => {
      latestValue = current;
      clearTimer();

      if (!cooldown && leading) {
        cooldown = true;
        setValue(() => current as any);
        timeout = window.setTimeout(() => {
          cooldown = false;
        }, wait);
      } else {
        timeout = window.setTimeout(() => {
          cooldown = false;
          setValue(() => current as any);
        }, wait);
      }
    },
    { defer: true },
  );

  onCleanup(cancel);

  return [value, cancel, { cancel, flush }];
}

export namespace useDebouncedValue {
  export type Handlers = UseDebouncedValueHandlers;
  export type Options = UseDebouncedValueOptions;
  export type ReturnValue<T> = UseDebouncedValueReturnValue<T>;
}
