import { createEffect, createSignal, onSettled } from 'solid-js';
import { clamp } from '../utils/clamp';
import { watchRemoval } from '../utils/watch-removal';

export interface UseMovePosition {
  x: number;
  y: number;
}

export function clampUseMovePosition(position: UseMovePosition) {
  return {
    x: clamp(position.x, 0, 1),
    y: clamp(position.y, 0, 1),
  };
}

interface useMoveHandlers {
  onScrubStart?: () => void;
  onScrubEnd?: () => void;
}

export function useMove<T extends HTMLElement = HTMLDivElement>(
  onChange: (value: UseMovePosition) => void,
  handlers?: useMoveHandlers,
  dir: 'ltr' | 'rtl' = 'ltr',
) {
  const [ref, setRef] = createSignal<T | undefined>(undefined, { ownedWrite: true });
  let mounted = false;
  let isSliding = false;
  let frame = 0;
  let pendingFrame: (() => void) | null = null;
  const [active, setActive] = createSignal(false);

  onSettled(() => {
    mounted = true;
  });

  createEffect(ref, node => {
    if (!node) {
      return;
    }

    const onScrub = ({ x, y }: UseMovePosition) => {
      cancelAnimationFrame(frame);

      const update = () => {
        pendingFrame = null;

        if (mounted) {
          node.style.userSelect = 'none';
          const rect = node.getBoundingClientRect();

          if (rect.width && rect.height) {
            const _x = clamp((x - rect.left) / rect.width, 0, 1);

            onChange({
              x: dir === 'ltr' ? _x : 1 - _x,
              y: clamp((y - rect.top) / rect.height, 0, 1),
            });
          }
        }
      };

      pendingFrame = update;
      frame = requestAnimationFrame(update);
    };

    let stopWatching: (() => void) | undefined;

    const bindEvents = () => {
      stopWatching = watchRemoval(node, cancelScrubbing);
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', stopScrubbing);
      document.addEventListener('touchmove', onTouchMove);
      document.addEventListener('touchend', stopScrubbing);
      document.addEventListener('touchcancel', stopScrubbing);
    };

    const unbindEvents = () => {
      stopWatching?.();
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', stopScrubbing);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', stopScrubbing);
      document.removeEventListener('touchcancel', stopScrubbing);
    };

    const startScrubbing = () => {
      if (!isSliding && mounted) {
        isSliding = true;
        typeof handlers?.onScrubStart === 'function' && handlers.onScrubStart();
        setActive(true);
        bindEvents();
      }
    };

    const stopScrubbing = () => {
      if (isSliding && mounted) {
        isSliding = false;
        setActive(false);
        unbindEvents();

        // Apply the last position now, so that it comes before `onScrubEnd`
        if (pendingFrame) {
          cancelAnimationFrame(frame);
          pendingFrame();
        }

        setTimeout(() => {
          typeof handlers?.onScrubEnd === 'function' && handlers.onScrubEnd();
        }, 0);
      }
    };

    /** The target was removed, replaced or disposed, possibly during a drag */
    const cancelScrubbing = () => {
      unbindEvents();
      cancelAnimationFrame(frame);
      pendingFrame = null;
      isSliding = false;
      setActive(false);
    };

    const onMouseDown = (event: MouseEvent) => {
      startScrubbing();
      event.preventDefault();
      onMouseMove(event);
    };

    const onMouseMove = (event: MouseEvent) => onScrub({ x: event.clientX, y: event.clientY });

    const onTouchStart = (event: TouchEvent) => {
      if (event.cancelable) {
        event.preventDefault();
      }

      startScrubbing();
      onTouchMove(event);
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.cancelable) {
        event.preventDefault();
      }

      onScrub({
        x: event?.changedTouches?.[0]?.clientX ?? 0,
        y: event?.changedTouches?.[0]?.clientY ?? 0,
      });
    };

    node.addEventListener('mousedown', onMouseDown);
    node.addEventListener('touchstart', onTouchStart, { passive: false });

    return () => {
      node.removeEventListener('mousedown', onMouseDown);
      node.removeEventListener('touchstart', onTouchStart);

      cancelScrubbing();
    };
  });

  return { ref: setRef, active };
}
