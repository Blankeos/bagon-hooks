import { hydrate } from '@solidjs/web';
import { App } from 'dev/components/app';
import type { PageContextClient } from 'vike/types';

export function onRenderClient(pageContext: PageContextClient) {
  hydrate(() => <App pageContext={pageContext} />, document.getElementById('root')!);
}
