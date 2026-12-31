import { Accessor, createSignal, onCleanup } from 'solid-js';
import { watchRemoval } from '../utils/watch-removal';

function containsRelatedTarget(event: FocusEvent) {
  if (event.currentTarget instanceof HTMLElement && event.relatedTarget instanceof Node) {
    return event.currentTarget.contains(event.relatedTarget);
  }

  return false;
}

/** Whether focus is currently inside `node`, including through shadow roots and slots */
function containsFocus(node: HTMLElement) {
  let root = node.getRootNode() as Document | ShadowRoot;
  while (!root.activeElement && 'host' in root) {
    root = root.host.getRootNode() as Document | ShadowRoot;
  }
  let activeElement = root.activeElement;
  if (activeElement === node.ownerDocument.body && !activeElement.matches(':focus')) {
    return false;
  }

  while (activeElement) {
    if (node.contains(activeElement)) {
      return true;
    }
    activeElement =
      activeElement.assignedSlot ||
      activeElement.parentElement ||
      (activeElement.getRootNode() as ShadowRoot).host ||
      null;
  }

  return false;
}

export interface UseFocusWithinOptions {
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
}

export interface UseFocusWithinReturnValue<T extends HTMLElement = any> {
  /** Solid ref callback — pass to `ref={ref}` */
  ref: (el: T | null) => void;
  /** Whether focus is currently within the element */
  focused: Accessor<boolean>;
}

/**
 * Detects if any element within the bound container has focus.
 * Returns a Solid ref callback and a `focused` accessor.
 */
export function useFocusWithin<T extends HTMLElement = any>(
  options: UseFocusWithinOptions = {},
): UseFocusWithinReturnValue<T> {
  const [focused, _setFocused] = createSignal(false, { ownedWrite: true });
  let focusedFlag = false;
  let previousNode: T | null = null;

  let stopWatching: (() => void) | null = null;

  const setFocused = (value: boolean) => {
    _setFocused(value);
    focusedFlag = value;

    // The browser doesn't always fire `focusout` for a node that is removed while it has
    // focus (e.g. by `<Show>`)
    stopWatching?.();
    stopWatching =
      value && previousNode ? watchRemoval(previousNode, () => setFocused(false)) : null;
  };

  const handleFocusIn = (event: FocusEvent) => {
    if (!focusedFlag) {
      setFocused(true);
      options.onFocus?.(event);
    }
  };

  const handleFocusOut = (event: FocusEvent) => {
    if (focusedFlag && !containsRelatedTarget(event)) {
      setFocused(false);
      options.onBlur?.(event);
    }
  };

  const detach = () => {
    stopWatching?.();
    stopWatching = null;

    if (previousNode) {
      previousNode.removeEventListener('focusin', handleFocusIn);
      previousNode.removeEventListener('focusout', handleFocusOut);
      previousNode = null;
    }
  };

  onCleanup(detach);

  const ref = (node: T | null) => {
    if (!node) {
      detach();
      setFocused(false);
      return;
    }

    if (previousNode === node) {
      return;
    }

    detach();
    node.addEventListener('focusin', handleFocusIn);
    node.addEventListener('focusout', handleFocusOut);
    previousNode = node;
    // Seed from the live focus state; a newly attached node may already contain focus
    setFocused(containsFocus(node));
  };

  return { ref, focused };
}

export namespace useFocusWithin {
  export type Options = UseFocusWithinOptions;
  export type ReturnValue<T extends HTMLElement = any> = UseFocusWithinReturnValue<T>;
}
