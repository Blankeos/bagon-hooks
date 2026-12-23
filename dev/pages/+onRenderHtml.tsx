import { generateHydrationScript, renderToString } from '@solidjs/web';
import { App } from 'dev/components/app';
import getTitle from 'dev/utils/get-title';
import { dangerouslySkipEscape, escapeInject } from 'vike/server';
import type { PageContextServer } from 'vike/types';

const DESCRIPTION =
  'A collection of zero-dependency hooks for SolidJS forked directly from Mantine Hooks, with some improvements.';

export function onRenderHtml(pageContext: PageContextServer) {
  let head = '';
  const page = renderToString(() => <App pageContext={pageContext} />, {
    onHead: html => {
      head = html;
    },
  });

  return escapeInject`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${pageContext.config.title ?? getTitle()}</title>
    <link rel="icon" href="/favicon.svg" />
    <meta name="description" content="${DESCRIPTION}" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#000000" />
    ${dangerouslySkipEscape(generateHydrationScript())}
    ${dangerouslySkipEscape(head)}
  </head>
  <body>
    <div id="root">${dangerouslySkipEscape(page)}</div>
  </body>
</html>`;
}
