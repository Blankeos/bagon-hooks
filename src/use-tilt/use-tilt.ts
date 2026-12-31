import { createEffect, createSignal, onSettled, type Accessor } from 'solid-js';

type MaybeAccessor<T> = T | Accessor<T>;

function access<T>(value: MaybeAccessor<T>): T {
  return typeof value === 'function' ? (value as Accessor<T>)() : value;
}

export interface UseTiltOptions {
  /** If set, the hook reacts to the pointer position anywhere on the page instead of only
   *  when the target element is hovered (value or accessor), `false` by default */
  trackWindow?: MaybeAccessor<boolean | undefined>;

  /** If set, `roll` and `tilt` reset to `0` when the pointer leaves the target element (value or accessor).
   *  Ignored when the `trackWindow` option is set to `true`, `true` by default */
  resetOnLeave?: MaybeAccessor<boolean | undefined>;

  /** Adjusts normalized device orientation roll value before it is returned */
  deviceOrientationRollAdjust?: (value: number) => number;

  /** Adjusts normalized device orientation tilt value before it is returned */
  deviceOrientationTiltAdjust?: (value: number) => number;

  /** Adjusts normalized mouse roll value before it is returned */
  mouseRollAdjust?: (value: number) => number;

  /** Adjusts normalized mouse tilt value before it is returned */
  mouseTiltAdjust?: (value: number) => number;
}

export type UseTiltSource = 'mouse' | 'deviceOrientation';

export interface UseTiltReturnValue<T extends HTMLElement = any> {
  /** Ref setter that must be assigned to the target element */
  ref: (node: T | undefined) => void;

  /** Vertical tilt normalized to `[-0.5, 0.5]` for mouse input, positive when the pointer is above the center of the element */
  roll: Accessor<number>;

  /** Horizontal tilt normalized to `[-0.5, 0.5]` for mouse input, positive when the pointer is right of the center of the element */
  tilt: Accessor<number>;

  /** Input source that produced the current `roll` and `tilt` values */
  source: Accessor<UseTiltSource>;
}

interface TiltState {
  roll: number;
  tilt: number;
  source: UseTiltSource;
}

/**
 * Tracks pointer position over an element (or device orientation on mobile)
 * as normalized `roll`/`tilt` values, e.g. for 3D tilt cards.
 */
export function useTilt<T extends HTMLElement = any>(
  options: UseTiltOptions = {},
): UseTiltReturnValue<T> {
  let hasDeviceOrientation = false;
  const [state, setState] = createSignal<TiltState>({ roll: 0, tilt: 0, source: 'mouse' });
  const [ref, setRef] = createSignal<T | undefined>(undefined, { ownedWrite: true });

  onSettled(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      const { beta, gamma } = event;
      const isEmptyReading = (beta === null || beta === 0) && (gamma === null || gamma === 0);

      if (!hasDeviceOrientation && isEmptyReading) {
        return;
      }

      hasDeviceOrientation = true;
      setState({
        source: 'deviceOrientation',
        roll: -(beta ?? 0) / 90,
        tilt: (gamma ?? 0) / 90,
      });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  });

  const getTracking = () => ({
    node: ref(),
    trackWindow: access(options.trackWindow) ?? false,
    resetOnLeave: access(options.resetOnLeave) ?? true,
  });

  createEffect(getTracking, ({ node, trackWindow, resetOnLeave }) => {
    if (!node) {
      return;
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (hasDeviceOrientation) {
        return;
      }

      const rect = node.getBoundingClientRect();

      if (!rect.width || !rect.height) {
        return;
      }

      setState({
        source: 'mouse',
        roll: -(event.clientY - rect.top - rect.height / 2) / rect.height,
        tilt: (event.clientX - rect.left - rect.width / 2) / rect.width,
      });
    };

    const handleMouseLeave = () => {
      if (!hasDeviceOrientation) {
        setState({ source: 'mouse', roll: 0, tilt: 0 });
      }
    };

    const target: Window | T = trackWindow ? window : node;
    target.addEventListener('mousemove', handleMouseMove as EventListener);

    if (!trackWindow && resetOnLeave) {
      node.addEventListener('mouseleave', handleMouseLeave);
    }

    return () => {
      target.removeEventListener('mousemove', handleMouseMove as EventListener);
      node.removeEventListener('mouseleave', handleMouseLeave);
    };
  });

  const source = () => state().source;

  const roll = () => {
    const current = state();
    const adjust =
      current.source === 'deviceOrientation'
        ? options.deviceOrientationRollAdjust
        : options.mouseRollAdjust;
    return adjust ? adjust(current.roll) : current.roll;
  };

  const tilt = () => {
    const current = state();
    const adjust =
      current.source === 'deviceOrientation'
        ? options.deviceOrientationTiltAdjust
        : options.mouseTiltAdjust;
    return adjust ? adjust(current.tilt) : current.tilt;
  };

  return { ref: setRef, roll, tilt, source };
}

export namespace useTilt {
  export type Options = UseTiltOptions;
  export type Source = UseTiltSource;
  export type ReturnValue<T extends HTMLElement = any> = UseTiltReturnValue<T>;
}
