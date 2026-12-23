import { createEffect, createSignal } from 'solid-js';

/**
 * A hook that returns true if the mouse is currently hovering over an element;
 * false otherwise.
 */
export function useHover<T extends HTMLElement = HTMLDivElement>() {
  const [hovered, setHovered] = createSignal(false);
  const [ref, setRef] = createSignal<T | undefined>(undefined, { ownedWrite: true });

  function onMouseEnter() {
    setHovered(true);
  }

  function onMouseLeave() {
    setHovered(false);
  }

  createEffect(ref, element => {
    if (!element) {
      return;
    }

    element.addEventListener('mouseenter', onMouseEnter);
    element.addEventListener('mouseleave', onMouseLeave);

    return () => {
      element.removeEventListener('mouseenter', onMouseEnter);
      element.removeEventListener('mouseleave', onMouseLeave);
    };
  });

  return { ref: setRef, hovered };
}
