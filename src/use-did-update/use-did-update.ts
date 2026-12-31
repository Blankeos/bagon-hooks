import { Accessor, createEffect } from 'solid-js';

export function useDidUpdate<Next>(
  fn: (previous: Next) => Next,
  dependencies: Accessor<any> | Array<Accessor<any>>,
) {
  const read = () =>
    Array.isArray(dependencies) ? dependencies.map(dependency => dependency()) : dependencies();

  createEffect(
    read,
    value => {
      fn(value as Next);
    },
    { defer: true },
  );
}
