# Pattern cookbook (generic React → Solid)

Keep snippets library-agnostic. Port-specific deltas live in each repo's maintain skill.

## State tuple

```ts
// React
const [opened, setOpened] = useState(false);
return [opened, { open, close, toggle }];

// Solid — return accessor
const [opened, setOpened] = createSignal(false);
return [opened, { open, close, toggle }]; // callers: opened()
```

## Controlled / uncontrolled

```ts
const [_value, setValue] = createSignal(props.defaultValue);
const value = () => props.value ?? _value();
return [value, setValue] as const;
```

Never return a naked snapshot from the hook.

## Effect + cleanup

```ts
// React
useEffect(() => {
  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
}, [deps]);

// Solid — bind once
onSettled(() => {
  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
});

// Solid — bind again when `type` changes
createEffect(type, current => {
  document.addEventListener(current, handler);
  return () => document.removeEventListener(current, handler);
});
```

`useEffectEvent` → delete; use a normal function.

### Which reads are deps

Only `compute` is tracked. Reads in `apply` never become deps, so there's no need for `on()` or `untrack`.

```ts
createEffect(count, c => {
  console.log(c, other()); // `other` is NOT a dep
});

createEffect(
  () => ({ a: a(), b: b() }),
  ({ a, b }) => { /* … */ },
);
```

## Skip first run

```ts
createEffect(source, value => { fn(value); }, { defer: true });
```

## Set, then read

```ts
const [page, setPage] = createSignal(1);
let latest = 1;

const go = (next: number) => {
  latest = next;
  setPage(next);
};
const nextPage = () => go(latest + 1); // twice in one click moves two pages
```

A signal shows its new value after the tick (or `flush()`). Use the setter's updater when that's enough, and a plain variable when callbacks or guards need the newest value too.

## Debounced callback

```ts
let t = 0;
onCleanup(() => clearTimeout(t));
return (...args: Parameters<T>) => {
  clearTimeout(t);
  t = window.setTimeout(() => callback(...args), delay);
};
```

## Debounced value

```ts
const [debounced, setDebounced] = createSignal(untrack(value));
createEffect(
  value,
  next => {
    const timer = setTimeout(() => setDebounced(() => next), wait);
    return () => clearTimeout(timer);
  },
  { defer: true },
);
```

## External store / matchMedia

```ts
createEffect(query, current => {
  const m = window.matchMedia(current);
  const fn = () => setMatches(m.matches);
  fn();
  m.addEventListener('change', fn);
  return () => m.removeEventListener('change', fn);
});
```

## Storage

- Primitive-ish values: signal + serialize.
- Objects: `createStore` + `reconcile` (+ custom event if same-tab sync needed).
- Always guard SSR / missing `window`.

## ResizeObserver-style measure

Signal ref for element + store for rect + optional `requestAnimationFrame` throttle + `reconcile`.

## IntersectionObserver-style

Callback ref; disconnect on every ref change and in the hook body's `onCleanup`.

## Props & `children`

```ts
// ❌ destructure once — frozen
function Child(props) {
  const { count } = props;
  return <div>{count}</div>;
}

// ✅ read through props
function Child(props) {
  return <div>{props.count}</div>;
}

// Inspect / map / conditionally render — children() then Show
import { children, Show } from 'solid-js';

const resolved = children(() => props.children);
return <Show when={resolved()}>{resolved()}</Show>;

// optional named slot
const trailing = children(() => props.trailing);
return <Show when={trailing()}>{trailing()}</Show>;
```

**Gotcha:** `<Show when={props.children}>` or `typeof props.x === 'function'` is unreliable — children/accessors are often functions. Resolve with `children()` first. Skipping it commonly causes **hydration mismatches**.

Hook args that change over time: accept `Accessor<T> | T` and call through a getter in the effect's `compute`.

## Layout measure after style write

Solid applies DOM updates at the end of the tick. Measuring `scrollHeight` / `getBoundingClientRect` in the same turn as a style write often returns `0` / stale geometry.

```ts
el.style.display = 'block';
el.style.overflow = 'hidden';
void el.offsetHeight; // force reflow so the next read is correct
const height = el.scrollHeight;
```

Double `requestAnimationFrame` also works when you prefer not to write styles imperatively. `flush()` is Solid's `flushSync`: it applies pending signal writes to the DOM.

## Mutable browser objects as signals

Solid signals skip updates when `equals` says the value is unchanged (default: `===`). DOM APIs like `document.getSelection()` often return the **same object** after mutation, so:

```ts
setSelection(document.getSelection()); // may no-op — same reference
```

```ts
const [selection, setSelection] = createSignal<Selection | null>(null, { equals: false });
// or:
const [version, setVersion] = createSignal(0);
const handle = () => {
  setSelection(document.getSelection());
  setVersion((v) => v + 1); // force dependents to re-run
};
```
