import { createSignal, onSettled } from 'solid-js';

/**
 * A hook that returns true if the component is mounted; false otherwise.
 */
export function useMounted() {
  const [mounted, setMounted] = createSignal(false);
  onSettled(() => {
    setMounted(true);
  });
  return mounted;
}
