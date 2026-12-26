import { Accessor, createSignal, onSettled } from 'solid-js';

export interface UseViewportSizeReturnValue {
  width: Accessor<number>;
  height: Accessor<number>;
}

/**
 * Returns reactive viewport width and height.
 * Listens to `resize` and `orientationchange` on `window`.
 */
export function useViewportSize(): UseViewportSizeReturnValue {
  // Start with the server's value so hydration matches; the real one comes after mount
  const [width, setWidth] = createSignal(0);
  const [height, setHeight] = createSignal(0);

  const update = () => {
    setWidth(window.innerWidth);
    setHeight(window.innerHeight);
  };

  onSettled(() => {
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  });

  return { width, height };
}
