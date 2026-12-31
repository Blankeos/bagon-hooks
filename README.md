<p>
  <img width="100%" src="https://assets.solidjs.com/banner?type=bagon-hooks&background=tiles&project=%20" alt="bagon-hooks">
</p>

# bagon-hooks

<div align="center">
  <img src="https://img.shields.io/badge/maintained%20with-bun-cc00ff.svg?style=for-the-badge&logo=bun)](https://bun.sh/" alt="Bun"></img>
  <img src="https://img.shields.io/npm/dw/bagon-hooks?style=for-the-badge" alt="NPM Downloads"></img>
  <img src="https://img.shields.io/npm/l/bagon-hooks?style=for-the-badge" alt="NPM License"></img>
  <img src="https://img.shields.io/bundlephobia/minzip/bagon-hooks?style=for-the-badge" alt="NPM Bundle Size" ></img>
</div>

A collection of zero-dependency hooks for SolidJS forked directly from Mantine Hooks.

## Quick start

Pick the version for your Solid version:

| Solid                                     | Install           |
| ----------------------------------------- | ----------------- |
| Solid 2 (`solid-js` 2 and `@solidjs/web`) | `bagon-hooks`     |
| Solid 1                                   | `bagon-hooks@0.0` |

```bash
npm i bagon-hooks
# or
yarn add bagon-hooks
# or
pnpm add bagon-hooks
# or
bun add bagon-hooks
```

Use it:

```tsx
import { useHotkeys } from 'bagon-hooks';
```

We want to achieve as 1:1 as possible with Mantine's original hooks. So you can always refer to their [original docs](https://v3.mantine.dev/hooks/use-hotkeys/). There are a few improvements and renaming because SolidJS has its own conventions. But just take note:

1. We removed Solid's convention of `use` vs `create` as it's too confusing for familiarity with Mantine. So every hook in Bagon is prefixed with `use`.
2. The only renaming we did was `state` -> `signal`.
3. Refer to [Mantine](https://mantine.dev/hooks/use-click-outside/)'s original docs for deeper examples and usecases.
4. Refer to [Bagon Hooks](https://bagon-hooks.pages.dev/)'s docs for actual SolidJS examples.

## Moving from Solid 1

The hooks keep their names, options and return values. Two things change with Solid 2:

1. **A value you just set shows up after the current tick.** Inside the same event handler, call `flush()` before you read it.

   ```tsx
   import { flush } from 'solid-js';

   const [count, { increment }] = useCounter(0);

   function onClick() {
     increment();
     flush();
     console.log(count()); // the new value
   }
   ```

2. **The setters of `useLocalStorageStore` and `useSessionStorageStore` take a function**, like Solid 2's own `createStore`. Change the draft, or return a new object to replace it all. There are no path arguments anymore.

   ```tsx
   const [user, setUser] = useLocalStorageStore({ key: 'user', defaultValue: { name: 'Ann' } });

   setUser((draft) => {
     draft.name = 'Bo';
   });
   ```

`useViewportSize`, `useWindowScroll` and `useTextSelection` now start with the value the server has (`0` or `null`) and get the real one right after mount.

## Features

- 🌳 Tree-shakable
- 🖌️ TypeScript support
- 🔵 For SolidJS 2
- 📦 Zero-dependencies (except Solid)

## Roadmap

### Hooks

Based on the [@mantine/hooks](https://github.com/mantinedev/mantine/tree/master/packages/%40mantine/hooks/src) library.

- [x] use-active-element
- [x] use-browser-language (also exports `usePreferredLanguages`)
- [x] ~~use-callback-ref~~ (Not needed, only used internally by mantine for preventing re-renders on a function)
- [x] use-click-outside (✨ `enabled` may be an accessor)
- [x] use-clipboard
- [x] use-collapse
- [x] use-horizontal-collapse
- [x] use-color-scheme
- [x] use-countdown
- [x] use-counter
- [x] use-debounced-callback (full Mantine API: `number | { delay, flushOnUnmount, leading, maxWait }`, returns fn with `flush` / `cancel` / `isPending`)
- [x] ~~use-debounced-state~~ use-debounced-signal
- [x] use-debounced-value
- [x] use-did-update
- [x] use-disclosure (✨ Improved, slightly better than mantine thanks to `set` for passing to stuff like `onOpenChange`)
- [x] use-document-title
- [x] use-document-visibility
- [x] use-drag
- [x] use-element-size
- [x] use-event-listener
- [x] use-eye-dropper (✨ improved, state management is inside the hook)
- [x] use-favicon (✨ improved, more flexible, better control)
- [x] use-fetch
- [x] use-file-dialog
- [x] use-floating-window
- [x] use-focus-return
- [x] use-focus-trap
- [x] use-focus-within
- [x] ~~use-force-update~~ (Not needed — Solid has fine-grained reactivity; no force re-render)
- [x] use-fullscreen
- [x] use-hash
- [x] use-headroom
- [x] use-hotkeys
- [x] use-hover
- [x] use-id (Added, but note that there is [`createUniqueId`](https://docs.solidjs.com/reference/component-apis/create-unique-id) in Solid)
- [x] use-idle (Added, but note that there is [`createIdleTimer`](https://primitives.solidjs.community/package/idle/) the official solid-primitives as well)
- [x] use-in-viewport
- [x] use-input-state
- [x] use-intersection (Added, but note that there is [`createIntersectionObserver`](https://primitives.solidjs.community/package/intersection-observer/) in the official solid-primitives as well)
- [x] use-interval
- [x] ~~use-is-first-render~~ (Every component function in SolidJS runs only once! Every component is first render only 🙂)
- [x] ~~use-isomorphic-effect~~ (The second function of Solid's `createEffect` only runs in the browser, so it's already isomorphic.)
- [x] use-list-state
- [x] use-local-storage (✨ `key` may be an accessor — re-reads or resets to default when it changes)
- [x] use-local-storage-store (✨ Improved, more similar to 'createStore' API).
- [x] ~~use-logger~~ (Omit — debug helper; prefer Solid DevTools)
- [x] use-long-press
- [x] use-map
- [x] use-mask
- [x] use-media-query
- [x] ~~use-merged-ref~~ (Not needed — Solid refs compose differently; merge manually if required)
- [x] use-mounted
- [x] use-mouse
- [x] use-move
- [x] use-mutation-observer
- [x] use-network
- [x] use-orientation
- [x] use-os
- [x] use-page-leave
- [x] use-pagination
- [x] use-previous
- [x] use-queue
- [x] use-radial-move
- [x] use-reduced-motion
- [x] use-resize-observer
- [x] use-roving-index (Mantine API: `getItemProps({ index })`, `orientation`, `columns` grid mode, `isItemDisabled`; `total` / `focusedIndex` may be accessors)
- [x] use-scroll-direction
- [x] use-scroll-into-view
- [x] use-scroll-spy ✨ (`scrollHost` scoping + `scrollTo(index)` that won’t scroll ancestors)
- [x] use-scroller (Mantine API: `canScrollStart` / `canScrollEnd` / `scrollStart` / `scrollEnd` / `dragHandlers`; ✨ keeps `scrollTo` / `scrollToTop` / `scrollToBottom` + `behavior`)
- [x] use-selection
- [x] use-session-storage
- [x] use-session-storage-store (✨ Improved, more similar to 'createStore' API).
- [x] ~~use-set-state~~ (Not needed — use createStore from solid-js)
- [x] use-set
- [x] ~~use-shallow-effect~~ (Not needed — Solid effects track precisely; no shallow-compare deps)
- [x] use-splitter
- [x] use-state-history
- [x] use-text-selection
- [x] use-throttled-callback
- [x] use-throttled-state
- [x] use-throttled-value
- [x] use-tilt
- [x] use-timeout
- [x] use-toggle
- [x] use-uncontrolled
- [x] use-validated-state
- [x] use-viewport-size
- [x] ~~use-window-event~~ (Not needed — use createEffect + addEventListener (or useEventListener))
- [x] use-window-scroll
- [x] utils (clamp, random-id, range)

### New in Bagon Hooks

- [x] use-keyboard (✨ Runs even on single keys as opposed useHotkeys that only runs on combinations, so more general usecases)
- [x] use-disclosure-data (✨ Improved, an alternative to use-disclosure for data-driven disclosures. I use it)

### Others

- [x] Docs Website (Powered by mdx + tailwind prose)
- [x] Examples
- [x] Tests

## Contributing

This library is far from done. If you have time implementing the roadmap, feel free to submit a pull request. We always appreciate collaborators. If you find anything outdated, please make an issue. If you like this project, consider giving it a star! ⭐️

## License

This project is licensed under the [MIT License](https://github.com/omsimos/react-highlight-popover/blob/main/LICENSE)

## Credits

- [Mantine Hooks](https://v3.mantine.dev/) - amazing library for components and hooks, but currently not in SolidJS so we forked that part only.
