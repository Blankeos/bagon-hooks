import { createMemo, createSignal } from 'solid-js';

type UseToggleAction<T> = (value?: T | ((current: T) => T)) => void;

/**
 * A hook that toggles between two or multiple values (by implementing a common state pattern).
 *
 * Call `toggle()` for the next option, or `toggle(value)` / `toggle(current => value)` to select one.
 *
 * Dev Note: Personally this can be called `useCycle` instead since it cycles through the options.
 */
export function useToggle<T = boolean>(options: readonly T[] = [false, true] as any) {
  const [_options, _setOptions] = createSignal<typeof options>(options);

  // Rest args tell `toggle()` apart from `toggle(undefined)`, as `undefined` may be an option
  const toggle: UseToggleAction<T> = (...args) => {
    _setOptions(state => {
      const [action] = args;
      const value = action instanceof Function ? action(state[0]!) : action;
      const index = args.length === 0 ? 1 : Math.abs(state.indexOf(value as T));

      return state.slice(index).concat(state.slice(0, index));
    });
  };

  const currentOption = createMemo(() => _options()[0]);

  return [currentOption, toggle] as const;
}
