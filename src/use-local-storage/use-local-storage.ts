// ./create-storage.ts

import { Accessor, createEffect, onSettled, untrack } from 'solid-js';
import { createValueSignal } from '../utils/create-value-signal';
import {
  _createStorageHandler,
  _deserializeJSON,
  _serializeJSON,
  readLocalStorageValue,
  readValue,
  StorageProperties,
  StorageType,
} from './utils';

export { readLocalStorageValue, readValue };
export type { StorageProperties, StorageType };

export function createStorage<T>(type: StorageType, hookName: string) {
  const eventName = type === 'localStorage' ? 'bagon-local-storage' : 'bagon-session-storage';
  const { getItem, setItem, removeItem } = _createStorageHandler(type);

  return function useStorage({
    key: keyOrAccessor,
    defaultValue,
    getInitialValueInEffect = true,
    deserialize = _deserializeJSON,
    serialize = (value: T) => _serializeJSON(value, hookName),
  }: StorageProperties<T>) {
    const getKey = () => (typeof keyOrAccessor === 'function' ? keyOrAccessor() : keyOrAccessor);

    const readStorageValue = (skipStorage?: boolean): T => {
      let storageBlockedOrSkipped;

      try {
        storageBlockedOrSkipped =
          typeof window === 'undefined' ||
          !(type in window) ||
          window[type] === null ||
          !!skipStorage;
      } catch (_e) {
        storageBlockedOrSkipped = true;
      }

      if (storageBlockedOrSkipped) {
        return defaultValue as T;
      }

      const storageValue = getItem(getKey());
      return storageValue !== null ? deserialize(storageValue) : (defaultValue as T);
    };

    const [value, setValue] = createValueSignal(
      untrack(() => readStorageValue(getInitialValueInEffect)),
    );

    const setStorageValue = (val: T | ((prevState: T) => T)) => {
      // The updater gets the latest value, even when it was set earlier in the same tick
      const result = setValue(current => (val instanceof Function ? val(current) : val));
      setItem(getKey(), serialize(result));
      window.dispatchEvent(
        new CustomEvent(eventName, { detail: { key: getKey(), value: result } }),
      );
    };

    const removeStorageValue = () => {
      removeItem(getKey());
      window.dispatchEvent(
        new CustomEvent(eventName, { detail: { key: getKey(), value: defaultValue } }),
      );
    };

    // (Replaced useWindowEvent with this)
    onSettled(() => {
      // 1. Storage Event
      const storageListener = (event: StorageEvent) => {
        if (event.storageArea !== window[type]) return;

        // `key` is null when the whole storage was cleared
        if (event.key === null) {
          setValue(() => defaultValue as T);
        } else if (event.key === getKey()) {
          // `newValue` is null when the key was removed
          setValue(() =>
            event.newValue === null ? (defaultValue as T) : deserialize(event.newValue),
          );
        }
      };
      window.addEventListener('storage', storageListener);

      // 2. Custom Event (So the stored value is reactive)
      const customEventListener = (event: any) => {
        if (event.detail.key === getKey()) {
          setValue(() => event.detail.value);
        }
      };
      window.addEventListener(eventName, customEventListener);

      return () => {
        window.removeEventListener('storage', storageListener);
        window.removeEventListener(eventName, customEventListener);
      };
    });

    createEffect(value, current => {
      if (defaultValue !== undefined && current === undefined) {
        setStorageValue(defaultValue);
      }
    });

    // Runs on mount and whenever the key changes
    createEffect(getKey, () => {
      const val = readStorageValue();
      val !== undefined ? setStorageValue(val) : setValue(() => val);
    });

    return [
      () => (value() === undefined ? (defaultValue as T) : value()),
      setStorageValue,
      removeStorageValue,
    ] as [Accessor<T>, (val: T | ((prevState: T) => T)) => void, () => void];
  };
}

// ./use-local-storage.ts

/**
 * A hook that allows using value from the localStorage as a signal.
 * The hook works the same way as createSignal, but also writes the value to the localStorage.
 *
 * It's also reactive across different pages.
 */
export function useLocalStorage<T>(props: StorageProperties<T>) {
  return createStorage<T>('localStorage', 'use-local-storage')(props);
}
