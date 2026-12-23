import { type Accessor, createSignal } from 'solid-js';

export type UseMapReturn<K, V> = Accessor<Map<K, V>> & {
  set: (key: K, value: V) => Map<K, V>;
  get: (key: K) => V | undefined;
  delete: (key: K) => boolean;
  clear: () => void;
  has: (key: K) => boolean;
};

/**
 * Reactive `Map` wrapper. Call the returned accessor to read/track the map;
 * mutating methods (`set`, `delete`, `clear`) update the underlying signal.
 *
 * @param initialState - Optional initial entries.
 */
export function useMap<K, V>(initialState?: Iterable<[K, V]>): UseMapReturn<K, V> {
  const [map, setMap] = createSignal(new Map<K, V>(initialState), { equals: false });

  const set = (key: K, value: V) => {
    // The updater gets the latest map, even when it was set earlier in the same tick
    return setMap((current) => new Map(current).set(key, value));
  };

  const get = (key: K) => map().get(key);

  const _delete = (key: K) => {
    let result = false;
    setMap((current) => {
      const next = new Map(current);
      result = next.delete(key);
      return next;
    });
    return result;
  };

  const clear = () => {
    setMap(new Map<K, V>());
  };

  const has = (key: K) => map().has(key);

  return Object.assign(map, {
    set,
    get,
    delete: _delete,
    clear,
    has,
  });
}
