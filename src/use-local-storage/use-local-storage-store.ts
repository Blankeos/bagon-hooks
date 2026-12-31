// ./create-storage.ts

import {
  createEffect,
  createStore,
  onSettled,
  reconcile,
  snapshot,
  untrack,
  type StoreSetter,
} from 'solid-js';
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

export function createStorageStore<T extends Object>(type: StorageType, hookName: string) {
  const eventName =
    type === 'localStorage' ? 'bagon-local-storage-store' : 'bagon-session-storage-store';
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

    const [value, setValue] = createStore<T>(
      (untrack(() => readStorageValue(getInitialValueInEffect)) ?? {}) as any,
    );

    /** Makes the store equal to `next`, only what differs updates */
    const replaceValue = (next: T | undefined) => {
      setValue(draft => {
        reconcile((next ?? {}) as T, 'id')(draft as any);
      });
    };

    const setStorageValue: StoreSetter<T> = update => {
      let result!: T;

      setValue(draft => {
        const returned = update(draft);
        // `value` only updates after the current tick, the draft already has the changes
        result = snapshot((returned ?? draft) as T);
        return returned;
      });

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
      // Editing the store also edits `defaultValue`, so keep a serialized copy to reset to
      const initialDefault = defaultValue === undefined ? undefined : serialize(defaultValue);

      // 1. Storage Event
      const storageListener = (event: StorageEvent) => {
        if (event.storageArea !== window[type]) return;

        // `key` is null when the whole storage was cleared, `newValue` when this key was removed
        if (event.key === null || (event.key === getKey() && event.newValue === null)) {
          replaceValue(initialDefault === undefined ? undefined : deserialize(initialDefault));
        } else if (event.key === getKey()) {
          replaceValue(deserialize(event.newValue!));
        }
      };
      window.addEventListener('storage', storageListener);

      // 2. Custom Event (So the stored value is reactive)
      const customEventListener = (event: any) => {
        if (event.detail.key === getKey()) {
          replaceValue(event.detail.value);
        }
      };
      window.addEventListener(eventName, customEventListener);

      return () => {
        window.removeEventListener('storage', storageListener);
        window.removeEventListener(eventName, customEventListener);
      };
    });

    // Runs on mount and whenever the key changes
    createEffect(getKey, () => {
      const stored = readStorageValue();
      replaceValue(stored);

      if (stored !== undefined) {
        setItem(getKey(), serialize(stored));
        window.dispatchEvent(
          new CustomEvent(eventName, { detail: { key: getKey(), value: stored } }),
        );
      }
    });

    return [value, setStorageValue, removeStorageValue] as [
      T,
      typeof setStorageValue,
      typeof removeStorageValue,
    ];
  };
}

// ./use-local-storage.ts

/**
 * An improved hook similar to `useLocalStorage` that allows using value from the localStorage as a signal.
 * The hook works the same way as createStore, but also writes the value to the localStorage.
 *
 * It's also reactive across different pages.
 */
export function useLocalStorageStore<T extends Object>(props: StorageProperties<T>) {
  return createStorageStore<T>('localStorage', 'use-local-storage')(props);
}
