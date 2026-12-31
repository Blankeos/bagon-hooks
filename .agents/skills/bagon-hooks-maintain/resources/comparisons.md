# Mantine ↔ bagon comparisons

Living evidence for **this repo only**. Generic translation rules belong in skill `react-to-solid`.

Upstream: `mantinedev/mantine` → `packages/@mantine/hooks/src/<hook>/`.

The library targets Solid 2. "Effect" below means `createEffect(compute, apply)`; cleanup is the function `apply` returns.

Legend: **≈** near-literal · **Δ** translation delta · **✨** intentional enhancement · **★** bagon-only

## DOM / ref hooks

| Hook | React shape | Solid shape | Notes |
| --- | --- | --- | --- |
| `use-click-outside` | `useRef` + `useEffect` + deps | signal ref + effect | Δ return `setRef`; `enabled` (4th, ✨ may be an accessor) + `capture` (5th) match Mantine 9.7.5; still keeps bagon's `data-ignore-outside-clicks` check; ignores events while `document.body` is absent (9.8.2) |
| `use-hover` | state + ref + effect | signal + signal ref + effect | ≈ |
| `use-mouse` | ref + listeners | signal ref + pos signals | ≈ |
| `use-move` | refs + rAF + flags | signal ref + `let` rAF/flags; a pending position is applied before `onScrubEnd` (9.9.3); removing, replacing or disposing the target ends the drag (removal via `watchRemoval`) | Δ |
| `use-fullscreen` | ref + vendor events | signal ref + same helpers; also listens on `document`, as Solid never calls the ref with `null` when the target is removed (9.9.3) | ≈ |
| `use-intersection` | callback/ref + observer | **callback ref** + signal entry | ✨ optional `callback` |
| `use-in-viewport` | wraps intersection | same | ≈ |
| `use-resize-observer` | ref + state rect | signal ref + **store + reconcile** (`{ rect }`) | Δ |
| `use-hotkeys` | `useEffectEvent` + effect | effect | Δ drop EffectEvent; per-item option defaults (`preventDefault: true`, `usePhysicalKeys: false`), key-name normalisation and `[plus]` ported from 9.7.5 |
| `use-idle` | timers + events | `let` timers + effect | ≈ |
| `use-long-press` | handlers + `useEffectEvent` + timeout | handlers + `let` timeout/flags; DOM events | Δ drop EffectEvent / React event types; `start` ignores re-press (9.7.5) |
| `use-scroll-direction` | state + scroll/resize listeners | signal + `onSettled` listeners | ≈ 9.8.2: seeds last position on mount, ignores unchanged `scrollTop`, keeps tracking while resizing |
| `use-page-leave` | `useEffectEvent` + mouseleave | `onSettled` | Δ drop EffectEvent |
| `use-scroll-spy` | window scroll + `getActiveElement` | same + optional `scrollHost`; ✨ `scrollTo(index)` uses host `scrollTo` (not `scrollIntoView`); `getNode()` re-resolves detached headings (9.7.5) | ✨ nested hosts |
| `use-floating-window` | `position: fixed` viewport | ✨ `strategy: 'fixed' \| 'absolute'` + parent clamp | ✨ in-card demos |
| `use-collapse` / `use-horizontal-collapse` | React `flushSync` before measure | imperative style write + `offsetHeight` reflow (Solid batches styles); 9.7.5 stale-frame guard (`let` transition id) + `isMeasured` zero-size fallback ported | Δ |
| `use-text-selection` | `useState(Selection)` | signal + `{ equals: false }` / version bump — Selection mutates in place | Δ |
| `use-mutation-observer` | ref + observer | callback/signal ref + options; demos need `subtree: true` for nested adds | ≈ |
| `use-focus-trap` | `useRef` + `Set` of active refs | effect + module `Set` of `{ node }` tokens | Δ 9.8.3 stale-initial-focus cancel already covered (effect cleanup clears the timeout on deactivate/node change/dispose); 9.7.5 sequence-based `scope-tab` / `tabbable` copied verbatim (no React); nested traps + `defaultPrevented` Tab guard; dropped Mantine's `NODE_ENV === 'test'` visibility bypass; Δ 9.9.1 selects a filled input's whole value before focusing it (focus handlers can still override) |
| `use-roving-index` | `useUncontrolled` + `useCallback` | own controlled/uncontrolled signal; `getItemProps` returns a getter `tabIndex`; `focusedIndex` is an accessor | Δ **breaking** vs bagon ≤0.0.8 (`getElementProps`/`getElementRef`/`onKeyDown` removed) — Mantine API shape; `total`/`focusedIndex` accept accessors, other options are read lazily from the input object |
| `use-scroller` | `useState` + ref-callback cleanup | signal ref + effect; `canScrollStart`/`canScrollEnd`/`isDragging` are accessors | Δ **breaking** — Mantine API shape; ✨ keeps old `scrollTo`/`scrollToTop`/`scrollToBottom` + `behavior` |
| `use-mask` | refs + callbacks | `{ current }` boxes + signals | ≈ 9.7.5: non-string `e.key` guard, `transform` on initial value, own-value re-apply from raw, `#` token `[+\-0-9]` |
| `use-focus-within` | callback ref + `useIsomorphicEffect` deferred detach | callback ref + `watchRemoval` (Solid never calls refs with `null`, and refs have no owner) | Δ 9.8.3: seeds `focused` from live focus (shadow/slot aware) on attach; detach (`ref(null)` or owner disposal) unbinds + resets `focused` silently |
| `use-splitter` | ref callback re-keyed by `${index}-${disabled}` | per-index ref + `handleDisabled` map read at event time; removal seen by `watchRemoval`; writes caused by a spread re-running are deferred with `queueMicrotask` | Δ 9.8.2 per-handle `disabled` (`aria-disabled`, `tabIndex -1`, `data-index`/`data-disabled`), disabling/removing the dragged handle ends the drag; returns Solid `onDblClick` (was a dead `onDoubleClick`) |
| `use-radial-move` | ref callback + refs | ref callback + `let` latest options | ≈ 9.8.2 `normalizeRadialValue` rounds to the nearest step (360 wraps to 0); 9.9.0 rounds to 0 when 360 is the nearest step on the circle (e.g. `359, 7` → 0). 9.9.0 `useCallbackRef`/`stepRef` refactor not needed (options already read at event time) |
| `use-tilt` | state + ref callback re-keyed by `[trackWindow, resetOnLeave]` | signal ref + effect that rebinds; `roll`/`tilt`/`source` accessors | Δ 9.9.0; `trackWindow`/`resetOnLeave` accept accessors (changing them rebinds listeners); adjust fns read lazily |
| `use-active-element` | state + effect with deps | signal + effect; options read in its compute | ≈ 9.8.0, returns accessor |
| `use-browser-language` | state + `languagechange` effect | shared signal helper + effect; also `usePreferredLanguages` | ≈ 9.8.0, returns accessors |
| `use-9.8.1 drift` | — | `use-hotkeys` key-code normalisation (`/^Key/i`) and `use-scroller` observes the first child; `use-disclosure` (StrictMode double-fire) and `use-resize-observer` `box` (already contentRect-only) not applicable | ≈ 9.8.1 |
| `use-9.9.2 drift` | — | `use-floating-window`: options are read at event time so changing them keeps the drag, the drag effect depends on one memo (the element, or `null` while disabled), detach seen by `watchRemoval`, no `batch` around the drag start (Solid 2 writes already wait), ✨ `strategy` kept; `use-focus-trap` keeps focus moved inside before the initial focus and honours `data-autofocus` on the trap; `use-mask` `replaceRange` + optional literals; `use-splitter` per-pane collapse memory; `use-fetch` caller `signal`; `use-set` intersection order; storage hooks reset on `clear()` (✨ store variant resets to a serialized copy, since the store mutates `defaultValue`) | Δ 9.9.2 |

## State helpers

| Hook | Notes |
| --- | --- |
| `use-disclosure` | ✨ adds `set(value)` |
| `use-toggle` / `use-counter` | ≈ signals; `toggle(value)` / `toggle(fn)` ported in 9.9.3, before that `toggle` took no arguments |
| `use-uncontrolled` | Δ return accessors |
| `use-input-state` | ≈ |
| `use-did-update` | Δ effect with `{ defer: true }` |
| `use-mounted` | signal + `onSettled` |
| `use-previous` | Δ `let` + signal + effect on `value`; return accessor |

## Timing

| Hook | Notes |
| --- | --- |
| `use-countdown` | Δ 9.9.0; `count`/`formatted`/`running` accessors; `targetDate`/`countStart`/`interval` accept accessors; `useDidUpdate([targetTime])` → `createMemo(..., { equals: Object.is })` + effect `{ defer: true }` so a new `Date` for the same time (or `NaN` again) doesn't re-fire; layout-effect init → `onSettled`; running state is a plain variable, so `onTick` may stop or dispose it; React `Activity` tests not applicable. On purpose different from Mantine (still so in 9.9.2): a late tick never rounds to 0, so `onComplete` can't fire before the end; keep this when syncing |
| `use-timeout` / `use-interval` | `let` handle + start/clear; `use-timeout` nulls the handle before invoking and spreads `start(...args)` (9.7.5) |
| `use-debounced-value` | effect → delayed signal |
| `use-debounced-callback` | Δ full Mantine 9.7.5 port (`number \| { delay, flushOnUnmount, leading, maxWait }`, `.flush` / `.cancel` / `.isPending`); options are read once (not reactive) — breaking vs bagon ≤0.0.8 only in that the returned fn gained methods |
| `use-debounced-signal` | ★ rename (`state`→`signal`); leading re-arms after `wait` (9.7.5); cleanup via `onCleanup` |

## Subscriptions / browser

| Hook | Notes |
| --- | --- |
| `use-media-query` | matchMedia + effect (try/catch like 9.7.5); `getInitialValueInEffect` |
| `use-color-scheme` | builds on media query |
| `use-reduced-motion` | wraps media query |
| `use-network` / visibility | window events + signals; `useDocumentVisibility` syncs `document.visibilityState` on mount (9.8.2; SSR/hydration value stays `'visible'`) |
| `use-orientation` | `getInitialValueInEffect` / `defaultAngle` / `defaultType` ported (9.7.5); listener removed on dispose |
| `use-viewport-size` / `use-window-scroll` / `use-text-selection` / `use-headroom` | start with the server's value, real one in `onSettled`, so hydrated text updates; `use-headroom` effects read `window.scrollY` directly |
| `use-hash` / title / favicon | sync signal ↔ browser API |
| `use-os` / eye-dropper / clipboard | feature-detect + SSR guards; `useClipboard` ignores stale writes after `reset`/newer `copy`/dispose (9.8.3 copy id) |

## Storage

| Hook | Notes |
| --- | --- |
| `use-local-storage` | signal path ≈; ✨ `key` may be an accessor — on change re-reads storage, or resets to `defaultValue`/`undefined` (9.7.5); a key removed in another tab resets to `defaultValue` (9.9.3). Not ported: `sync` option |
| store variant | ✨ `createStore` + `reconcile` + custom event; draft-first setter (Solid 2 `StoreSetter`), a new key replaces the value |

## New in bagon

| Hook | Notes |
| --- | --- |
| `use-keyboard` | ★ general keydown/keyup; distinct from hotkeys |

## Upstream fixes that don't apply (React-only)

Hooks run once in Solid and options are read once, so re-render / stale-closure / ref-identity fixes have nothing to fix. 9.8.2–9.8.3: `use-intersection` inline `threshold` array, `use-mutation-observer` inline callback/options, `use-move` current callbacks, `use-fetch` current options, `use-idle` `events` change, `use-queue` `limit` change, `use-timeout` `delay` change, `use-local-storage` codec identity, `use-validated-state` function values (`createValueSignal` wraps them, since Solid 2's `createSignal(fn)` calls `fn`), `use-file-dialog` SSR `FileList` (already guarded), `shallowEqual` (not in bagon). 9.9.2: `use-debounced-value` / `use-throttled-value` / `use-debounced-state` function values (same reason as `use-validated-state`), `use-debounced-value` StrictMode first update, `use-id` extra render with a static id. 9.9.3: `use-throttled-state` function default values.

## Omitted

See README strikethroughs (`use-isomorphic-effect`, `use-force-update`, merged/callback/state refs, window-event shims, etc.).

## Extending

1. `gh_grep` / raw fetch upstream.
2. Diff vs `src/use-<name>/`.
3. Add one row (≈/Δ/✨).
4. If a **generic** rule appears → patch skill `react-to-solid`, not only this table.
