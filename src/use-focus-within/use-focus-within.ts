import { Accessor, createSignal, getOwner, onCleanup } from 'solid-js';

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
  const [focused, _setFocused] = createSignal(false);
  let focusedFlag = false;
  let previousNode: T | null = null;

  const setFocused = (value: boolean) => {
    _setFocused(value);
    focusedFlag = value;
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
    // Seed from the live focus state; a newly attached node may already contain focus
    setFocused(containsFocus(node));
    node.addEventListener('focusin', handleFocusIn);
    node.addEventListener('focusout', handleFocusOut);
    previousNode = node;

    // Solid never calls refs with `null`; when the element's owner is disposed
    // (e.g. <Show> removes it), stop observing it and reset `focused`
    if (getOwner()) {
      onCleanup(() => {
        if (previousNode === node) {
          detach();
          setFocused(false);
        }
      });
    }
  };

  return { ref, focused };
}

export namespace useFocusWithin {
  export type Options = UseFocusWithinOptions;
  export type ReturnValue<T extends HTMLElement = any> = UseFocusWithinReturnValue<T>;
}
