import { Accessor, createEffect, createMemo, createSignal, untrack } from 'solid-js';
import { watchRemoval } from '../utils/watch-removal';

let activeDrags = 0;
let restoreSelection: () => void;

/** Disables text selection until every ongoing drag ends, then restores the previous styles */
function lockSelection(signal: AbortSignal) {
  if (activeDrags === 0) {
    const { style } = document.body;
    const { userSelect, webkitUserSelect } = style;
    const priority = style.getPropertyPriority('user-select');
    restoreSelection = () => {
      style.webkitUserSelect = webkitUserSelect;
      style.setProperty('user-select', userSelect, priority);
    };
    style.userSelect = 'none';
    style.webkitUserSelect = 'none';
  }

  activeDrags += 1;
  signal.addEventListener('abort', () => {
    activeDrags -= 1;
    if (activeDrags === 0) {
      restoreSelection();
    }
  });
}

interface FloatingWindowPositionConfig {
  top?: number;
  left?: number;
  right?: number;
  bottom?: number;
}

interface FloatingWindowPosition {
  /** Element offset from the left side of the positioning context */
  x: number;

  /** Element offset from the top side of the positioning context */
  y: number;
}

export interface UseFloatingWindowOptions {
  /** If `false`, the element can not be dragged. */
  enabled?: boolean;

  /**
   * Positioning strategy.
   * - `'fixed'` (default): left/top are viewport-relative; constrain uses the viewport
   * - `'absolute'`: left/top are relative to the offset parent; constrain uses the parent box
   */
  strategy?: 'fixed' | 'absolute';

  /**
   * If `true`, the element can only move within the current boundary.
   * For `strategy: 'fixed'` this is the viewport; for `'absolute'` this is the offset parent.
   */
  constrainToViewport?: boolean;

  /** The offset from the boundary edges when constraining the element. Requires `constrainToViewport: true`. */
  constrainOffset?: number;

  /** Selector of an element that should be used to drag floating window. If not specified, the entire root element is used as a drag target. */
  dragHandleSelector?: string;

  /** Selector of an element within `dragHandleSelector` that should be excluded from the drag event. */
  excludeDragHandleSelector?: string;

  /** If set, restricts movement to the specified axis */
  axis?: 'x' | 'y';

  /** Initial position. If not set, calculated from element styles. */
  initialPosition?: FloatingWindowPositionConfig;

  /** Called when the element position changes */
  onPositionChange?: (pos: FloatingWindowPosition) => void;

  /** Called when the drag starts */
  onDragStart?: () => void;

  /** Called when the drag stops */
  onDragEnd?: () => void;
}

export type SetFloatingWindowPosition = (position: FloatingWindowPositionConfig) => void;

export interface UseFloatingWindowReturnValue<T extends HTMLElement> {
  /** Ref to the element that should be draggable */
  ref: (element: T | null) => void;

  /** Function to set the position of the element */
  setPosition: SetFloatingWindowPosition;

  /** `true` if the element is currently being dragged */
  isDragging: Accessor<boolean>;
}

export function useFloatingWindow<T extends HTMLElement = HTMLDivElement>(
  options: UseFloatingWindowOptions = {},
): UseFloatingWindowReturnValue<T> {
  const [element, setElement] = createSignal<T | null>(null, { ownedWrite: true });
  const [isDragging, setIsDragging] = createSignal(false);

  let pos = { x: 0, y: 0 };
  // The signal only updates after the current tick, this one is always the latest
  let currentElement: T | null = null;
  let initializedElement: T | null = null;

  const assignRef = (node: T | null) => {
    currentElement = node;
    setElement(() => node);
  };

  /** Applies the initial position once per element; later option changes keep the current one */
  const initialize = (el: T) => {
    if (el === initializedElement) {
      return;
    }

    initializedElement = el;
    el.style.position = options.strategy ?? 'fixed';
    pos = calculateInitialPosition(el, options);
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
    el.style.right = 'unset';
    el.style.bottom = 'unset';
  };

  createEffect(element, el => {
    if (!el) {
      initializedElement = null;
      return;
    }

    untrack(() => initialize(el));
    return watchRemoval(el, () => {
      if (currentElement === el) {
        assignRef(null);
      }
    });
  });

  // A memo, so the effect below only runs again when this really changes and not mid-drag
  const dragTarget = createMemo(() => (options.enabled === false ? null : element()));

  // Options are read when events fire, so changing them does not interrupt a drag
  createEffect(dragTarget, el => {
    if (!el) {
      return;
    }

    let drag: AbortController | undefined;
    let offset = { x: 0, y: 0 };

    const onStart = (e: MouseEvent | TouchEvent) => {
      const point = 'touches' in e ? e.touches[0] : e;
      if (drag || !point || ('button' in e && e.button !== 0)) {
        return;
      }

      if (!getHandle(el, e.target, options)) {
        return;
      }

      drag = new AbortController();
      const { signal } = drag;
      lockSelection(signal);

      const origin = getOriginPoint(el);
      offset = {
        x: point.clientX - origin.x,
        y: point.clientY - origin.y,
      };

      document.addEventListener('mousemove', onMove, { signal });
      document.addEventListener('mouseup', onEnd, { signal });
      document.addEventListener('touchmove', onMove, { signal, passive: false });
      document.addEventListener('touchend', onEnd, { signal });
      document.addEventListener('touchcancel', onEnd, { signal });

      // Publish last: reacting to the start by disabling or unmounting ends the drag right here
      setIsDragging(true);
      options.onDragStart?.();
    };

    const onMove = (e: MouseEvent | TouchEvent) => {
      const point = 'touches' in e ? e.touches[0] : e;
      if (!point) {
        return;
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      const { axis } = options;
      // Convert viewport pointer position into positioning-context coordinates.
      const parentOrigin = getParentOrigin(el, options);
      const { x, y } = getConstrainedPosition(
        el,
        {
          x: axis === 'y' ? pos.x : point.clientX - offset.x - parentOrigin.x,
          y: axis === 'x' ? pos.y : point.clientY - offset.y - parentOrigin.y,
        },
        options,
      );

      pos = { x, y };
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      options.onPositionChange?.({ x, y });
    };

    const onEnd = () => {
      if (drag) {
        drag.abort();
        drag = undefined;
        setIsDragging(false);
        options.onDragEnd?.();
      }
    };

    el.addEventListener('mousedown', onStart);
    el.addEventListener('touchstart', onStart, { passive: false });

    return () => {
      el.removeEventListener('mousedown', onStart);
      el.removeEventListener('touchstart', onStart);
      untrack(onEnd);
    };
  });

  const getBounds = () => ({
    el: element(),
    constrainToViewport: options.constrainToViewport,
    constrainOffset: options.constrainOffset,
    strategy: options.strategy,
  });

  createEffect(getBounds, ({ el }) => {
    if (!el) {
      return;
    }

    const update = () => {
      pos = getConstrainedPosition(el, pos, options);
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
    };

    untrack(update);
    const observer = new ResizeObserver(update);
    observer.observe(el);

    return () => observer.disconnect();
  });

  const setPosition = (position: FloatingWindowPositionConfig) => {
    const el = currentElement;
    if (!el) {
      return;
    }

    initialize(el);

    const offsetValue = options.constrainOffset ?? 0;
    const bounds = getBoundarySize(el, options);

    let x: number | undefined;
    let y: number | undefined;

    if (position.left != null) {
      x = position.left;
    } else if (position.right != null) {
      x = bounds.width - el.offsetWidth - position.right;
    }

    if (position.top != null) {
      y = position.top;
    } else if (position.bottom != null) {
      y = bounds.height - el.offsetHeight - position.bottom;
    }

    x = x ?? pos.x;
    y = y ?? pos.y;

    if (options.constrainToViewport) {
      const clamped = clampToBounds(x, y, el, offsetValue, bounds);
      x = clamped.x;
      y = clamped.y;
    }

    pos = { x, y };
    el.style.position = options.strategy ?? 'fixed';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    options.onPositionChange?.({ x, y });
  };

  return {
    ref: assignRef,
    setPosition,
    isDragging,
  };
}

function px(v: string) {
  return v.endsWith('px') ? parseFloat(v) : 0;
}

function getParentOrigin(el: HTMLElement, options: UseFloatingWindowOptions) {
  if ((options.strategy ?? 'fixed') === 'fixed') {
    return { x: 0, y: 0 };
  }

  const parent = (el.offsetParent as HTMLElement | null) ?? el.parentElement;
  if (!parent) {
    return { x: 0, y: 0 };
  }

  const rect = parent.getBoundingClientRect();
  return { x: rect.left, y: rect.top };
}

function getOriginPoint(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  return { x: rect.left, y: rect.top };
}

function getBoundarySize(el: HTMLElement, options: UseFloatingWindowOptions) {
  if ((options.strategy ?? 'fixed') === 'fixed') {
    return { width: window.innerWidth, height: window.innerHeight };
  }

  const parent = (el.offsetParent as HTMLElement | null) ?? el.parentElement;
  if (!parent) {
    return { width: window.innerWidth, height: window.innerHeight };
  }

  return { width: parent.clientWidth, height: parent.clientHeight };
}

function calculateInitialPosition(
  el: HTMLElement,
  options: UseFloatingWindowOptions,
): { x: number; y: number } {
  const offset = options.constrainOffset ?? 0;
  const bounds = getBoundarySize(el, options);
  const style = window.getComputedStyle(el);
  const top = options.initialPosition?.top;
  const left = options.initialPosition?.left;
  const right = options.initialPosition?.right;
  const bottom = options.initialPosition?.bottom;
  const width = el.offsetWidth;
  const height = el.offsetHeight;

  let x = offset;
  let y = offset;

  if (left != null) {
    x = left;
  } else if (right != null) {
    x = bounds.width - width - right;
  } else {
    x = px(style.left) || bounds.width - width - px(style.right) || offset;
  }

  if (top != null) {
    y = top;
  } else if (bottom != null) {
    y = bounds.height - height - bottom;
  } else {
    y = px(style.top) || bounds.height - height - px(style.bottom) || offset;
  }

  return options.constrainToViewport
    ? clampToBounds(x, y, el, options.constrainOffset, bounds)
    : { x, y };
}

function getConstrainedPosition(
  el: HTMLElement,
  pos: FloatingWindowPosition,
  options: UseFloatingWindowOptions,
) {
  if (!options.constrainToViewport || !el) {
    return pos;
  }

  const offset = options.constrainOffset ?? 0;
  const bounds = getBoundarySize(el, options);
  return clampToBounds(pos.x, pos.y, el, offset, bounds);
}

function matchesExcludeSelector(target: Node, excludeSelector?: string): boolean {
  if (!excludeSelector) {
    return false;
  }
  if (!(target instanceof Element)) {
    return false;
  }

  return Boolean(target.closest(excludeSelector));
}

function getHandle(
  el: HTMLElement,
  target: EventTarget | null,
  options: UseFloatingWindowOptions,
): boolean {
  if (!(target instanceof Node)) {
    return false;
  }

  if (!options.dragHandleSelector) {
    return !matchesExcludeSelector(target, options.excludeDragHandleSelector);
  }

  const handles = Array.from(el.querySelectorAll(options.dragHandleSelector));
  return handles.some(
    handle =>
      handle.contains(target) && !matchesExcludeSelector(target, options.excludeDragHandleSelector),
  );
}

function clampToBounds(
  x: number,
  y: number,
  el: HTMLElement,
  offset: number = 0,
  bounds: { width: number; height: number },
): { x: number; y: number } {
  const maxX = bounds.width - el.offsetWidth - offset;
  const maxY = bounds.height - el.offsetHeight - offset;

  return {
    x: Math.min(Math.max(offset, x), Math.max(offset, maxX)),
    y: Math.min(Math.max(offset, y), Math.max(offset, maxY)),
  };
}

export namespace useFloatingWindow {
  export type Options = UseFloatingWindowOptions;
  export type Position = FloatingWindowPosition;
  export type SetPosition = SetFloatingWindowPosition;
  export type ReturnValue<T extends HTMLElement> = UseFloatingWindowReturnValue<T>;
}
