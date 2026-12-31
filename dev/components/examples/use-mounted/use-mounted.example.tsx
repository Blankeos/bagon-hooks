import { useIdle, useMounted, useOs } from 'src';
import { ExampleBase } from '../example-base';
import Code from './use-mounted.code.mdx';

import { Show } from 'solid-js';

export function UseMountedExample() {
  const mounted = useMounted();

  return (
    <ExampleBase
      title="useMounted"
      description="Returns true if component is mounted. Useful for rendering only on client-side."
      code={<Code />}
    >
      <div class="flex h-full w-full items-center justify-center gap-x-1 rounded-md border p-3 py-10 text-center">
        <Show when={mounted()}>This only shows on the client.</Show>
      </div>
    </ExampleBase>
  );
}
