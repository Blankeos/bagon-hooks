import { Accessor, createEffect, createSignal } from 'solid-js';
import { scopeTab } from './scope-tab';
import { FOCUS_SELECTOR, focusable, tabbable } from './tabbable';

type MaybeAccessor<T> = T | Accessor<T>;

function access<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as Accessor<T>)() : value;
}

function isDev() {
  return (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV === true;
}

interface ActiveTrap {
  node: HTMLElement;
}

/** Traps that are currently active, used to let the innermost nested trap handle Tab */
const activeTraps = new Set<ActiveTrap>();

function getActiveElement(node: HTMLElement) {
  return (node.getRootNode() as unknown as DocumentOrShadowRoot).activeElement;
}

function hasNestedActiveTrap(trap: ActiveTrap, node: HTMLElement) {
  const activeElement = getActiveElement(node);
  if (!activeElement) {
    return false;
  }

  for (const other of activeTraps) {
    const nested = other.node;
    if (
      other !== trap &&
      nested !== node &&
      node.contains(nested) &&
      nested.contains(activeElement)
    ) {
      return true;
    }
  }

  return false;
}

function focusNode(node: HTMLElement) {
  let focusElement: HTMLElement | null =
    node.hasAttribute('data-autofocus') && focusable(node)
      ? node
      : node.querySelector('[data-autofocus]');

  if (!focusElement) {
    const children = Array.from<HTMLElement>(node.querySelectorAll(FOCUS_SELECTOR));
    focusElement = children.find(tabbable) || children.find(focusable) || null;
    if (!focusElement && focusable(node)) {
      focusElement = node;
    }
  }

  if (focusElement) {
    focusElement.focus({ preventScroll: true });
  } else if (isDev()) {
    console.warn(
      '[bagon-hooks/use-focus-trap] Failed to find focusable element within provided node',
      node,
    );
  }
}

/**
 * Traps keyboard focus within the referenced element while active.
 * Returns a Solid callback ref — assign it to the container that should trap focus.
 *
 * @param active - Whether the trap is enabled (default: `true`). Accepts a boolean or accessor.
 *
 * @example
 * ```tsx
 * const trapRef = useFocusTrap(true);
 * <div ref={trapRef}><input /><button>OK</button></div>
 * ```
 */
export function useFocusTrap(
  active: MaybeAccessor<boolean> = true,
): (node: HTMLElement | null | undefined) => void {
  const [node, setNode] = createSignal<HTMLElement | null>(null, { ownedWrite: true });

  const getTarget = () => (access(active) ? node() : null);

  createEffect(getTarget, focusTarget => {
    if (!focusTarget) {
      return;
    }

    const focusAtActivation = getActiveElement(focusTarget);
    const focusTimeout = window.setTimeout(() => {
      if (focusTarget.isConnected) {
        // Keep focus that already moved inside the trap since activation (e.g. the user pressed Tab)
        const activeElement = getActiveElement(focusTarget);
        if (activeElement === focusAtActivation || !focusTarget.contains(activeElement)) {
          focusNode(focusTarget);
        }
      } else if (isDev()) {
        console.warn('[bagon-hooks/use-focus-trap] Ref node is not part of the dom', focusTarget);
      }
    });

    const trap: ActiveTrap = { node: focusTarget };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== 'Tab' ||
        event.defaultPrevented ||
        !focusTarget.isConnected ||
        hasNestedActiveTrap(trap, focusTarget)
      ) {
        return;
      }

      scopeTab(focusTarget, event);
    };

    activeTraps.add(trap);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimeout);
      activeTraps.delete(trap);
      document.removeEventListener('keydown', handleKeyDown);
    };
  });

  // Solid doesn't call refs again when the element goes away, but a trap whose
  // node left the page never handles a key (see `isConnected` above).
  return el => {
    setNode(el ?? null);
  };
}
