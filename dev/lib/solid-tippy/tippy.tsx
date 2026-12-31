import { isServer, type JSX } from '@solidjs/web';
import { children, createEffect, createSignal, untrack } from 'solid-js';
import makeTippy, { type Instance, type Props } from 'tippy.js';

export interface TippyOptions {
  disabled?: boolean;
  hidden?: boolean;
  props?: Partial<Props>;
}

/** Attaches a tooltip to `target`. `options` can have getters, the tooltip follows them. */
export function useTippy<T extends Element>(
  target: () => T | undefined | null,
  options?: TippyOptions,
): () => Instance | undefined {
  const [current, setCurrent] = createSignal<Instance>();

  createEffect(target, element => {
    if (!element) {
      return;
    }

    const instance = makeTippy(
      element,
      untrack(() => options?.props),
    );
    setCurrent(instance);

    return () => {
      instance.destroy();
      setCurrent(undefined);
    };
  });

  createEffect(
    () => ({ instance: current(), props: options?.props }),
    ({ instance, props }) => {
      instance?.setProps(props ?? {});
    },
  );

  createEffect(
    () => ({ instance: current(), disabled: options?.disabled }),
    ({ instance, disabled }) => {
      disabled ? instance?.disable() : instance?.enable();
    },
  );

  createEffect(
    () => ({ instance: current(), hidden: options?.hidden }),
    ({ instance, hidden }) => {
      hidden ? instance?.hide() : instance?.show();
    },
  );

  return current;
}

type CustomTippyOptions = {
  disabled?: boolean;
  hidden?: boolean;
  open?: boolean;
  content?: string | JSX.Element;
  props?: Omit<Partial<Props>, 'content'>;
};

export function Tippy(props: CustomTippyOptions & { children: JSX.Element }) {
  const resolvedChildren = children(() => props.children);

  // Tippy is attached to the first DOM element found in the children.
  const trigger = () => {
    if (isServer) return undefined;
    const child = resolvedChildren.toArray()[0];
    return child instanceof HTMLElement ? child : undefined;
  };

  // Create a signal to hold the DOM element for the tooltip content.
  const [contentContainer, setContentContainer] = createSignal<HTMLDivElement>();

  const getInstance = useTippy(trigger, {
    // Pass reactive getters for Tippy options to `useTippy`.
    // This ensures that changes to these props update the tippy instance.
    get disabled() {
      return props.disabled;
    },
    get hidden() {
      if (props.open !== undefined) {
        return !props.open;
      }
      return props.hidden ?? true;
    },
    get props() {
      return {
        animation: 'scale-subtle',
        theme: 'custom',
        // Tooltips stick on tap on mobile; only useful on hover (desktop).
        touch: false,
        ...props.props,
        // The `content` is a reactive getter that returns the container element
        // once it's rendered.
        content: contentContainer(),
        // When open is explicitly provided, disable trigger events
        ...(props.open !== undefined && { trigger: 'manual', hideOnClick: false }),
      } satisfies TippyOptions['props'];
    },
  });

  // SolidJS updates content inside the container element in-place (fine-grained
  // reactivity), so the content reference never changes. Use a MutationObserver
  // to detect DOM mutations and force Popper to recompute size/arrow position.
  createEffect(contentContainer, container => {
    if (!container) return;
    const observer = new MutationObserver(() => {
      getInstance()?.popperInstance?.update();
    });
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  });

  return (
    <>
      {resolvedChildren()}
      <div style={{ display: 'none' }}>
        <div ref={setContentContainer}>{props.content}</div>
      </div>
    </>
  );
}
