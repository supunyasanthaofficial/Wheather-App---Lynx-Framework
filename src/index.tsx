import '@lynx-js/preact-devtools';
import '@lynx-js/react/debug';
import { root } from '@lynx-js/react';

import { App } from './App.js';
 import { configureBffBaseUrl } from './config/security.js';

const bffUrl = (
  import.meta as unknown as { env?: Record<string, string | undefined> }
).env?.PUBLIC_BFF_URL;

if (bffUrl) {
  try {
    configureBffBaseUrl(bffUrl);
  } catch {
    // Fall back to direct Open-Meteo HTTPS if env URL is misconfigured
  }
}

root.render(<App />);

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept();
}
