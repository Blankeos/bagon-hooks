import { dynamic } from '@solidjs/web';
import { IconCheck, IconCopy } from 'dev/icons';
import { codeToHtml } from 'shiki/index.mjs';
import { createSignal, onSettled, Show } from 'solid-js';

function Code(props: { children: string }) {
  let container!: HTMLDivElement;
  const [copied, setCopied] = createSignal(false);

  onSettled(() => {
    codeToHtml(props.children, { lang: 'tsx', theme: 'poimandres' }).then(html => {
      container.innerHTML = html;
    });
  });

  return (
    <div class="relative bg-pink-500">
      <button
        class="absolute right-0 top-0 p-2 text-neutral-50 opacity-50 transition will-change-transform active:scale-95"
        aria-label="Copy code"
        onClick={() => {
          navigator.clipboard.writeText(props.children);
          setCopied(true);
          setTimeout(() => {
            setCopied(false);
          }, 800);
        }}
      >
        <Show when={copied()} fallback={<IconCopy width={23} height={23} />}>
          <IconCheck width={23} height={23} />
        </Show>
      </button>
      <div ref={container} class="text-sm">
        {/* This will be replaced with the code element, but render it at first paint with opacity 0 so it takes up space. */}
        <div class="opacity-0">{props.children}</div>
      </div>
    </div>
  );
}

const components = {
  code: Code,
  // MDX falls back to plain tag names, but Solid components have to be functions.
  pre: dynamic(() => 'pre'),
};

/** The `providerImportSource` of MDX: compiled `.mdx` files call this. */
export const useMDXComponents = () => components;
