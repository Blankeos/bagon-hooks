import { useMDXComponents } from 'solid-jsx';
import { useCountdown } from 'src';
import { ExampleBase } from '../example-base';
import Code from './use-countdown.code.mdx';

export function UseCountdownExample() {
  const countdown = useCountdown({ countStart: 10_000, interval: 1000 });
  const seconds = () => Math.ceil(countdown.count() / 1000);

  // @ts-ignore
  const components: any = useMDXComponents();

  return (
    <ExampleBase
      title="useCountdown"
      description="Headless countdown to a date or from a duration, with start / stop / reset. Never drifts."
      code={<Code components={components} />}
    >
      <div class="flex h-full w-full flex-col items-center justify-center gap-3 rounded-md border p-3 py-10 text-center">
        <span class="text-3xl tabular-nums">{seconds()}s</span>
        <div class="flex gap-2">
          <button
            class="rounded-md bg-primary px-3 py-1 text-sm text-white disabled:opacity-50"
            disabled={countdown.running()}
            onClick={countdown.start}
          >
            {countdown.running() ? `Resend code in ${seconds()}s` : 'Resend code'}
          </button>
          <button class="rounded-md border px-2 py-1 text-sm" onClick={countdown.stop}>
            Stop
          </button>
          <button class="rounded-md border px-2 py-1 text-sm" onClick={countdown.reset}>
            Reset
          </button>
        </div>
      </div>
    </ExampleBase>
  );
}
