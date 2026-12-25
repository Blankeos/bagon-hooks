import { useMDXComponents } from 'solid-jsx';
import { useTilt } from 'src';
import { ExampleBase } from '../example-base';
import Code from './use-tilt.code.mdx';

export function UseTiltExample() {
  const { ref, roll, tilt, source } = useTilt<HTMLDivElement>();

  // @ts-ignore
  const components: any = useMDXComponents();

  return (
    <ExampleBase
      title="useTilt"
      description="Normalized roll / tilt from the pointer over an element, or device orientation on mobile."
      code={<Code components={components} />}
    >
      <div class="flex h-full w-full flex-col items-center justify-center gap-3 rounded-md border p-3 py-10 text-center">
        <div ref={ref} style={{ perspective: '800px' }}>
          <div
            class="flex h-32 w-48 flex-col items-center justify-center gap-1 rounded-md border bg-primary text-sm text-white"
            style={{
              transform: `rotateX(${roll() * 20}deg) rotateY(${tilt() * 20}deg)`,
              transition: 'transform 100ms ease-out',
            }}
          >
            <span>Move your cursor</span>
            <span class="text-xs">
              roll {roll().toFixed(2)} · tilt {tilt().toFixed(2)}
            </span>
          </div>
        </div>
        <p class="text-xs text-neutral-500">source: {source()}</p>
      </div>
    </ExampleBase>
  );
}
