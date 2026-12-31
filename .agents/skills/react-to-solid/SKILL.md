---
name: react-to-solid
description: Evolving React→Solid translation playbook for porting libraries (hooks, components, utils). Load for any React→Solid port. After every non-trivial port, update this skill with new reusable patterns. Shared foundation for agent-maintained Solid ports.
---

# React → Solid

**Generic, evolving guidebook** for translating React code to **Solid 2** (`solid-js` + `@solidjs/web`). For Solid 1 code, see [Coming from Solid 1](#coming-from-solid-1). Not tied to any one library — repo maintain skills own library-specific conventions, checklists, and upstream parity.

Every non-trivial port across any React→Solid project should leave this skill better.

## Evolution protocol

After a non-trivial port, if you learned a **reusable** translation rule:

1. **Capture it here** — short rule + tiny generic snippet.
2. Put it in the right section (map / rules / patterns / pitfalls / resources).
3. If it conflicts with an old rule, **replace** — don't accumulate contradictions.
4. **Library-specific** naming, checklists, upstream URLs, per-API deltas → the *repo maintain* skill, not here.
5. Long lessons → focused file under `resources/` rather than bloating this SKILL.

Deeper external reference (don't duplicate wholesale): https://github.com/blankeos/react-to-solid-llms

---

## Quick map

| React | Solid |
| --- | --- |
| `useState(0)` → `count` | `createSignal(0)` → `count()` |
| `useRef(null)` DOM, effect depends on mount | `createSignal()` + return **setter** as `ref` |
| `useRef(0)` timers/ids/flags (non-reactive) | plain `let` |
| `useEffect(fn, deps)` + returned cleanup | `createEffect(() => deps(), value => { …; return cleanup })` |
| `useEffect(fn, [])` | `onSettled(() => { …; return cleanup })` |
| `useDidUpdate` / skip-first effect | `createEffect(compute, apply, { defer: true })` |
| `props.children` inspect / map | `children(() => props.children)` then `resolved()` |
| `useLayoutEffect` | usually `createEffect`; `createRenderEffect` if pre-paint |
| `useCallback` / `useMemo` | usually **delete** (body runs once) |
| `useEffectEvent` (stable handler) | plain function — closures already stable |
| `useReducer` / nested object state | `createStore` from `solid-js`, setter takes a draft (+ `reconcile` for replace) |
| `.map` + `key` | `<For each={…}>` |
| `ref.current` | `ref` (`let`) or `ref()` (signal) |
| return `[state, setState]` (values) | return `[accessor, setter]` — callers use `value()` |
| `useId()` | `createUniqueId()` |
| `useSyncExternalStore` | signal + subscribe in `createEffect` / `onSettled` |
| `flushSync(fn)` | `fn(); flush()` |
| `<Ctx.Provider value>` | `<Ctx value>` |
| Context `useX()` | `useContext(X)` — same idea, providers differ |

## Critical rules

1. **Components/hooks run once.** Don't cargo-cult `useCallback`/`useMemo`.
2. **Don't destructure reactive props** if updates matter — read `props.x` inside tracking scopes.
3. **Call signals:** `count()`. Forgetting `()` is the #1 port bug.
4. **Cleanup**: return a function from the effect's `apply` (or `onSettled`) that registered the listener/timer/observer. `onCleanup` is for the owner itself (component or hook body).
5. **Pick the right ref strategy** — wrong choice = silent "never fires" bugs. See [resources/ref-strategy.md](resources/ref-strategy.md).
6. **Return accessors, not raw values** from hooks that expose state.
7. **A read after a set is stale** until the tick ends or `flush()` runs. Use the setter's updater (`set(v => v + 1)`), or a plain variable next to the signal when code must set and then read.
8. Prefer **Solid-idiomatic clarity** over 1:1 React shape when behavior stays equivalent. Document library-specific enhancements in the maintain skill.

## Ref strategy (decision tree)

| Need | Use |
| --- | --- |
| Effect must re-run when DOM node attaches | `const [ref, setRef] = createSignal<T \| undefined>(undefined, { ownedWrite: true }); return setRef` |
| Bind/unbind observer at attach time only | **callback ref** `(el) => { disconnect; observe(el) }` + `onCleanup(disconnect)` in the hook body |
| Non-reactive box (timer id, rAF id, flag) | `let` |
| Measure a struct that updates often | signal/store for data + signal ref for node |

> Solid docs: [signals as refs](https://docs.solidjs.com/concepts/refs#signals-as-refs). Bare `let el` will **not** retrigger `createEffect` when the node mounts.

## Core patterns

See [resources/patterns.md](resources/patterns.md) for fuller snippets.

### Effect + cleanup

An effect has two functions. `compute` is tracked and returns a value; `apply` gets it, isn't tracked, and does the work.

```ts
createEffect(
  () => type(), // tracked
  current => {
    const listener = (e: Event) => { /* … */ };
    document.addEventListener(current, listener);
    return () => document.removeEventListener(current, listener);
  },
);
```

- Bind once: `onSettled(() => { …; return cleanup })`.
- Several deps: return them from `compute` (`() => ({ a: a(), b: b() })`). Reads in `apply` are never deps.
- `apply` may only return a cleanup function or nothing. Use braces: `v => { set.add(v) }`.
- `compute` runs right away, before the DOM is in the page, **and on the server**. Look elements up in `apply`.
- Don't write signals in `compute`.

### Signal-as-ref + element listener

```ts
const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
createEffect(ref, el => {
  if (!el) return;
  const onEnter = () => { /* … */ };
  el.addEventListener('mouseenter', onEnter);
  return () => el.removeEventListener('mouseenter', onEnter);
});
return setRef;
```

### Callback ref + observer

```ts
let observer: IntersectionObserver | null = null;
const disconnect = () => {
  observer?.disconnect();
  observer = null;
};
onCleanup(disconnect); // in the hook body: a ref callback has no owner
const ref = (element: Element) => {
  disconnect();
  observer = new IntersectionObserver(/* … */);
  observer.observe(element);
};
```

### External subscription (MediaQuery / network / store)

```ts
const [value, setValue] = createSignal(serverValue);
onSettled(() => {
  setValue(source.current); // the real value, after hydration
  return subscribe(source, setValue);
});
return value;
```

Start with the value the server renders, even in the browser. Hydration keeps the server's text, so if the signal already holds the real value, the later set changes nothing and the page stays wrong.

### Timing / debounce

Timer ids are `let`, never signals. Clear before reschedule + on `onCleanup`.

### Skip-first-run effect

```ts
createEffect(source, value => { fn(value); }, { defer: true });
```

### Controlled / uncontrolled

```ts
const [_value, setValue] = createSignal(props.defaultValue);
const value = () => props.value ?? _value();
return [value, setValue] as const;
```

### Nested reactive objects

```ts
const [state, setState] = createStore({ user: { name: 'Ann' } });
setState(draft => { draft.user.name = 'Bo'; }); // change the draft…
setState(() => ({ user: { name: 'Cy' } })); // …or return a new object to replace it
setState(draft => { reconcile(next, 'id')(draft); }); // only what differs updates
```

`snapshot(state)` gives a plain copy. Inside the setter, `snapshot(draft)` already has the pending changes.

### Props & `children`

- Don't destructure reactive props — read `props.x` inside tracking scopes / JSX.
- If a prop may change over time, hooks often take `Accessor<T> | T` (`MaybeAccessor`) and normalize with a getter.
- `props.children` can be a value **or** a function. To inspect/transform/conditionally render safely, use Solid's `children()` helper:

```ts
import { children, Show } from 'solid-js';

const resolved = children(() => props.children);

// ✅ resolve first, then gate with Show
return <Show when={resolved()}>{resolved()}</Show>;

// optional slot / named child prop — same idea
const trailing = children(() => props.trailing);
return <Show when={trailing()}>{trailing()}</Show>;
```

**Why:** raw `props.children` may be a function; `<Show when={props.children}>` / `typeof props.x === 'function'` is unreliable (accessors and child fns are both functions). `children()` resolves/memoizes so truthiness checks and maps behave. Skipping it is a common cause of **hydration mismatches** (SSR ≠ client).

Passing reactive data to children: prefer render fns / accessors — not snapshots.

Early-return / branching in components (body runs once): use `<Show>` / `<Switch>`/`<Match>` — see also functional-recursion patterns in react-to-solid-llms.

## Port workflow (any library)

1. Read upstream docs + source (`gh_grep` / raw).
2. Find a sibling Solid port with the same *shape* (listener / storage / observer / async).
3. Translate with the map — **no React dep arrays**.
4. Choose ref strategy deliberately.
5. Prefer idiomatic Solid when equivalent.
6. Library checklist / naming / parity → maintain skill.
7. **Reusable translation insight → update this skill.**

## Pitfalls log

- Passing `count` instead of `count()` → stale / non-reactive.
- Bare `let ref` when `createEffect` must see mount → effect never attaches.
- Copying `useMemo`/`useCallback` "for perf" → noise.
- Returning `[value(), set]` from a hook → frozen snapshot for callers.
- Forgetting to clean up listeners / observers / timers.
- Closing over destructured reactive props and expecting updates.
- `<Show when={props.children}>` / `typeof prop === 'function'` for optional slots — resolve with `children()` first (hydration bugs).
- Measuring layout (`scrollHeight`/`getBoundingClientRect`) immediately after setting `style.display` / other styles — Solid applies DOM writes at the end of the tick; `flush()` first, then force a reflow (`el.style.display = 'block'; void el.offsetHeight`) or double `rAF` before measuring. Do not reach for React `flushSync`.
- Tracking a browser object that **mutates in place** (e.g. `document.getSelection()`) with `createSignal` — Solid’s default `equals` sees the same reference and won’t notify. Use `{ equals: false }`, bump a version signal, or store an immutable snapshot.
- Copying React event prop names that Solid spells differently — `onDoubleClick` binds a nonexistent `doubleclick` event (Solid lowercases the part after `on`); use `onDblClick`. Check returned prop-getter objects too, not just JSX.
- Relying on React's `ref(null)` on unmount, or re-keying a ref callback to rebind a closure. Solid never calls refs with `null`, a ref callback has no owner (so `onCleanup` in it does nothing), and a spread may call it again with the same node. Read changing values (e.g. `disabled`) from a map/accessor at event time, and watch for removal with a `MutationObserver` that checks `node.isConnected`.
- Porting a React effect keyed on a **derived primitive** (`useDidUpdate(fn, [new Date(x).getTime()])`) by deriving inside `compute`: `apply` may run again for an equal value. Derive through `createMemo(derive, { equals: Object.is })` and pass the memo as `compute` (`Object.is` also keeps `NaN` from re-firing).
- `createSignal(fn)` makes a **derived** signal: Solid calls `fn`. To store a function (or a generic `T` that may be one), wrap it: `createSignal(() => fn)`.
- `set(value() + 1)` twice in one event adds 1, not 2. Use `set(v => v + 1)`.
- Timers and callbacks that set and then read a signal (`stop()` inside `onTick`, then `if (running())`) see the old value. Keep that state in a plain variable and mirror it to the signal.
- Writing a signal while a component, memo or JSX spread is running throws `REACTIVE_WRITE_IN_OWNED_SCOPE` in dev. For a ref signal pass `{ ownedWrite: true }`; otherwise move the write to an event or an effect, or defer it with `queueMicrotask`.
- `aria-*` / `data-*` need the strings `'true'` / `'false'`; a boolean `true` becomes an empty attribute and `false` removes it.
- An uncaught error in an effect halts the whole reactive system (`REACTIVITY_HALTED`), so one failing effect can look like many unrelated bugs.
- In tests, create in `createRoot`, then call `flush()` **outside** it. `flush()` inside runs effects under the root's owner, and their writes throw.
- Ecosystem packages that import `solid-js/web` or `solid-js/store` fail at import on Solid 2. Check peers first.

## Coming from Solid 1

| Solid 1 | Solid 2 |
| --- | --- |
| `solid-js/web`, `solid-js/store` | `@solidjs/web`, `solid-js` |
| `createEffect(() => …)` | `createEffect(compute, apply)` |
| `on(source, fn, { defer: true })` | `createEffect(source, fn, { defer: true })` |
| `onMount` | `onSettled` |
| `onCleanup` in an effect | return a function from `apply` |
| `batch` | gone: every write waits for the end of the tick |
| `splitProps` / `mergeProps` | `omit` / `merge` |
| `setStore('a', 'b', value)` | `setStore(draft => { draft.a.b = value; })` |
| `unwrap` | `snapshot` |
| `<Suspense>` / `<ErrorBoundary>` | `<Loading>` / `<Errored>` |
| `"jsxImportSource": "solid-js"` | `"jsxImportSource": "@solidjs/web"` |

A library can't support both majors with one build: imports, effects and compiled JSX all differ. Release Solid 2 as a new breaking version.

## Backlog (capture as we learn)

- SSR / `isServer` matrix per browser API
- Ref merging (`props.ref` + internal setter)
- Test porting (RTL → solid-testing-library)
- Provider / context / headless UI patterns
- Async / transitions / optimistic updates

## Resources

| File | What's in it |
| --- | --- |
| [resources/ref-strategy.md](resources/ref-strategy.md) | signal-ref vs callback-ref vs `let` |
| [resources/patterns.md](resources/patterns.md) | Generic before/after snippets |

---

*Correct Solid semantics > literal React shape. Then write the lesson down.*
