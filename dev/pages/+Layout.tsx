import { FlowProps } from 'solid-js';

import '../styles/app.css';
import '../lib/solid-tippy/tippy.css';

export default function Layout(props: FlowProps) {
  return <div class="flex min-h-screen flex-col">{props.children}</div>;
}
