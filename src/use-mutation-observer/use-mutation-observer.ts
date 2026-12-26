import { Accessor, createEffect, createSignal } from 'solid-js';

export type UseMutationObserverOptions = MutationObserverInit;

/**
 * Observe DOM mutations on an element bound via a Solid ref callback.
 *
 * @example
 * ```tsx
 * const { ref } = useMutationObserver(() => console.log('mutated'), { childList: true });
 * <div ref={ref} />
 * ```
 */
export function useMutationObserver<T extends HTMLElement = any>(
  callback: MutationCallback,
  options?: UseMutationObserverOptions,
) {
  const [target, setTarget] = createSignal<T | null>(null, { ownedWrite: true });

  const ref = (node: T | null) => {
    setTarget(() => node);
  };

  createEffect(target, el => {
    if (!el) {
      return;
    }

    const observer = new MutationObserver(callback);
    observer.observe(el, options);
    return () => observer.disconnect();
  });

  return { ref, target };
}

/**
 * Observe DOM mutations on an externally provided target (element or accessor).
 */
export function useMutationObserverTarget(
  callback: MutationCallback,
  options: UseMutationObserverOptions | undefined,
  target?: HTMLElement | Accessor<HTMLElement | null | undefined> | null,
): void {
  const getTarget = () => (typeof target === 'function' ? target() : target);

  // The first part also runs on the server, where there is no element to look up
  createEffect(
    () => (typeof document === 'undefined' ? null : getTarget()),
    () => {
      // Read again: a plain `() => element` ref is only set once the page is rendered
      const targetElement = getTarget();
      if (!targetElement) {
        return;
      }

      const observer = new MutationObserver(callback);
      observer.observe(targetElement, options);
      return () => observer.disconnect();
    },
  );
}

export namespace useMutationObserver {
  export type Options = UseMutationObserverOptions;
  export type ReturnValue<T extends HTMLElement = any> = ReturnType<typeof useMutationObserver<T>>;
}
