// import { describe, expect, it } from 'vitest'
// import { isServer, renderToString } from 'solid-js/web'
// import { Hello, createHello } from '../src'

import { describe, it, expect } from 'vitest';
import { createRoot } from 'solid-js';
import {
  useClipboard,
  useCountdown,
  useFocusWithin,
  useMutationObserverTarget,
  useScrollDirection,
  useScrollSpy,
  useSplitter,
  useTilt,
} from '../src';

describe('server.test.tsx', () => {
  it('Placeholder test in server', () => {
    expect(true).toBe(true);
  });

  it('creates and disposes DOM hooks without touching window', () => {
    expect(typeof window).toBe('undefined');
    expect(() =>
      createRoot(dispose => {
        useClipboard();
        useFocusWithin();
        useScrollDirection();
        useSplitter({ panels: [{ defaultSize: 50 }, { defaultSize: 50 }] });
        useCountdown({ targetDate: Date.now() + 5000 });
        useTilt({ trackWindow: true });
        dispose();
      }),
    ).not.toThrow();
  });

  // Solid 2 runs the first half of an effect on the server too
  it('does not call functions that look up an element', () => {
    expect(() =>
      createRoot(dispose => {
        useScrollSpy({ scrollHost: () => document.querySelector<HTMLElement>('main') });
        useMutationObserverTarget(
          () => {},
          { childList: true },
          () => document.body,
        );
        dispose();
      }),
    ).not.toThrow();
  });
});

// describe('environment', () => {
//   it('runs on server', () => {
//     expect(typeof window).toBe('undefined')
//     expect(isServer).toBe(true)
//   })
// })

// describe('createHello', () => {
//   it('Returns a Hello World signal', () => {
//     const [hello] = createHello()
//     expect(hello()).toBe('Hello World!')
//   })

//   it('Changes the hello target', () => {
//     const [hello, setHello] = createHello()
//     setHello('Solid')
//     expect(hello()).toBe('Hello Solid!')
//   })
// })

// describe('Hello', () => {
//   it('renders a hello component', () => {
//     const string = renderToString(() => <Hello />)
//     expect(string).toBe('<div>Hello World!</div>')
//   })
// })
