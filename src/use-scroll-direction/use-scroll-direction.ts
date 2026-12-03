import { Accessor, createSignal, onCleanup, onMount } from 'solid-js';

export type ScrollDirection = 'up' | 'down' | 'unknown';

function getScrollTop() {
  return window.scrollY || document.documentElement.scrollTop;
}

/**
 * Returns the current window scroll direction (`up` | `down` | `unknown`).
 */
export function useScrollDirection(): Accessor<ScrollDirection> {
  const [scrollDirection, setScrollDirection] = createSignal<ScrollDirection>('unknown');
  let lastScrollTop = 0;
  let isResizing = false;
  let resizeTimer: number | undefined;

  onMount(() => {
    lastScrollTop = getScrollTop();

    const handleScroll = () => {
      const currentScrollTop = getScrollTop();
      const previousScrollTop = lastScrollTop;
      lastScrollTop = currentScrollTop;

      // Keep tracking the position while resizing; ignore horizontal-only scrolls
      if (isResizing || currentScrollTop === previousScrollTop) {
        return;
      }

      setScrollDirection(currentScrollTop < previousScrollTop ? 'up' : 'down');
    };

    const handleResize = () => {
      isResizing = true;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        isResizing = false;
      }, 300);
    };

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);

    onCleanup(() => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(resizeTimer);
    });
  });

  return scrollDirection;
}
