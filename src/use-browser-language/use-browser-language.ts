import { onSettled, type Accessor } from 'solid-js';
import { createValueSignal } from '../utils/create-value-signal';

function useNavigatorValue<T>(read: () => T, initial: T): Accessor<T> {
  const [value, setValue] = createValueSignal(initial);

  onSettled(() => {
    const update = () => setValue(() => read());

    update();
    window.addEventListener('languagechange', update);
    return () => window.removeEventListener('languagechange', update);
  });

  return value;
}

/**
 * Returns `navigator.language` and updates when the user changes it.
 */
export function useBrowserLanguage(): Accessor<string | undefined> {
  return useNavigatorValue<string | undefined>(() => window.navigator.language, undefined);
}

/**
 * Returns `navigator.languages` and updates when the user changes it.
 */
export function usePreferredLanguages(): Accessor<readonly string[]> {
  return useNavigatorValue<readonly string[]>(() => window.navigator.languages, []);
}
