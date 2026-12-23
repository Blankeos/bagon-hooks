# Ref strategy

Choosing wrong = listeners never bind or effects never re-run.

## Signal-as-ref

**When:** a `createEffect` must react to the element appearing / changing.

```ts
const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
createEffect(ref, el => {
  if (!el) return;
  // bind to el…
  return () => { /* unbind */ };
});
return setRef; // <div ref={setRef} />
```

`ownedWrite` allows the write: refs run while the component is still being built.

Why not `let`? Assigning `el = node` does not notify Solid; the effect won't re-run.

Docs: https://docs.solidjs.com/concepts/refs#signals-as-refs

## Callback ref

**When:** setup/teardown is naturally "on element assign", and you don't need the node tracked inside other effects.

```ts
let observer: IntersectionObserver | null = null;
const disconnect = () => {
  observer?.disconnect();
  observer = null;
};
onCleanup(disconnect); // in the hook body
const ref = (element: Element) => {
  disconnect();
  observer = new IntersectionObserver(/* … */);
  observer.observe(element);
};
```

Typical for IntersectionObserver / one-shot attach APIs.

Solid never calls a ref with `null`, and `onCleanup` inside a ref does nothing (no owner). If you must know when the element goes away while the hook lives on, watch its root with a `MutationObserver` and check `node.isConnected`.

## Bare `let`

**When:** mutable slot that should **not** trigger reactivity.

- timer / rAF ids
- flags (`mounted`, `isSliding`)
- observer instance handles (alongside callback ref)

## Store for measured / nested objects

**When:** frequent updates to a struct (e.g. DOMRect).

Keep the node in a signal ref; keep the data in `createStore` + `reconcile`. 

## Merging refs (TODO — harden with real ports)

```ts
const handleRef = (el: T) => {
  setInternal(el);
  const p = props.ref;
  if (typeof p === 'function') p(el);
  // else if signal-setter / object-ref — compose as needed
};
```

Capture concrete patterns here as ports need `props.ref` forwarding.
