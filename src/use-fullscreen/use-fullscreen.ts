import { createEffect, createSignal, untrack } from 'solid-js';

function getFullscreenElement(): HTMLElement | null {
  const _document = window.document as any;

  const fullscreenElement =
    _document.fullscreenElement ||
    _document.webkitFullscreenElement ||
    _document.mozFullScreenElement ||
    _document.msFullscreenElement;

  return fullscreenElement;
}

function exitFullscreen() {
  const _document = window.document as any;

  if (typeof _document.exitFullscreen === 'function') {
    return _document.exitFullscreen();
  }
  if (typeof _document.msExitFullscreen === 'function') {
    return _document.msExitFullscreen();
  }
  if (typeof _document.webkitExitFullscreen === 'function') {
    return _document.webkitExitFullscreen();
  }
  if (typeof _document.mozCancelFullScreen === 'function') {
    return _document.mozCancelFullScreen();
  }

  return null;
}

function enterFullScreen(element: HTMLElement) {
  const _element = element as any;

  return (
    _element.requestFullscreen?.() ||
    _element.msRequestFullscreen?.() ||
    _element.webkitEnterFullscreen?.() ||
    _element.webkitRequestFullscreen?.() ||
    _element.mozRequestFullscreen?.()
  );
}

const prefixes = ['', 'webkit', 'moz', 'ms'];

function addEvents(
  element: HTMLElement,
  {
    onFullScreen,
    onError,
  }: { onFullScreen: (event: Event) => void; onError: (event: Event) => void },
) {
  prefixes.forEach(prefix => {
    element.addEventListener(`${prefix}fullscreenchange`, onFullScreen);
    element.addEventListener(`${prefix}fullscreenerror`, onError);
  });

  return () => {
    prefixes.forEach(prefix => {
      element.removeEventListener(`${prefix}fullscreenchange`, onFullScreen);
      element.removeEventListener(`${prefix}fullscreenerror`, onError);
    });
  };
}

/**
 * A hook that allows you to enter and exit fullscreen mode.
 * Can also optionally pass a ref of the element to be fullscreened.
 */
export function useFullscreen<T extends HTMLElement = any>() {
  const [fullscreen, setFullscreen] = createSignal<boolean>(false);

  const [_ref, setRef] = createSignal<T | undefined>(undefined, { ownedWrite: true });

  /** The whole page when no ref is used */
  const getTarget = () => untrack(_ref) ?? (window.document.documentElement as T);

  const handleFullscreenError = (event: Event) => {
    setFullscreen(false);
    // eslint-disable-next-line no-console
    console.error(
      `[@mantine/hooks] use-fullscreen: Error attempting full-screen mode method: ${event} (${event.target})`,
    );
  };

  const toggle = async () => {
    if (!getFullscreenElement()) {
      await enterFullScreen(getTarget());
    } else {
      await exitFullscreen();
    }
  };

  createEffect(_ref, () => {
    const target = getTarget();
    const handleFullscreenChange = () => {
      setFullscreen(target === getFullscreenElement());
    };

    const removeEvents = addEvents(target, {
      onFullScreen: handleFullscreenChange,
      onError: handleFullscreenError,
    });

    // Solid doesn't call refs with `null` when an element is removed. The browser exits fullscreen
    // for a detached element with an event on the document, which the element doesn't receive.
    prefixes.forEach(prefix => {
      document.addEventListener(`${prefix}fullscreenchange`, handleFullscreenChange);
    });

    // The target may have changed while the previous one was in fullscreen
    handleFullscreenChange();

    return () => {
      removeEvents();
      prefixes.forEach(prefix => {
        document.removeEventListener(`${prefix}fullscreenchange`, handleFullscreenChange);
      });
    };
  });

  return { ref: setRef, toggle, fullscreen } as const;
}
