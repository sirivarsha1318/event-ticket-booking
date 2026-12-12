import { flushSync } from 'react-dom';
import type { NavigateFunction, NavigateOptions } from 'react-router-dom';

/**
 * Navigates inside a View Transition, so elements that share a view-transition-name
 * (the event artwork) morph from one page to the next. Browsers without support
 * simply navigate. Reduced-motion users get a plain fade (see index.css).
 */
export function navigateWithTransition(navigate: NavigateFunction, to: string, options?: NavigateOptions) {
  if (typeof document === 'undefined' || !('startViewTransition' in document)) {
    navigate(to, options);
    return;
  }
  document.startViewTransition(() => {
    flushSync(() => navigate(to, options));
  });
}
