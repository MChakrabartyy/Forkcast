'use client';
import { useSyncExternalStore, type ComponentProps, type MouseEvent } from 'react';

// The app is one page that swaps screens itself, so moving around needs no network.
const subscribe = (listener: () => void) => {
  addEventListener('popstate', listener);
  addEventListener('rusk:go', listener);
  return () => {
    removeEventListener('popstate', listener);
    removeEventListener('rusk:go', listener);
  };
};

/** Null while the page is still the server's copy, which doesn't know which screen was asked for. */
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname, () => null);

let depth = 0;
export function go(path: string, replace = false) {
  if (replace) history.replaceState(null, '', path);
  else {
    history.pushState(null, '', path);
    depth += 1;
  }
  dispatchEvent(new Event('rusk:go'));
  scrollTo(0, 0);
}

export function back(fallback = '/app') {
  if (depth > 0) {
    depth -= 1;
    history.back();
  } else go(fallback, true);
}

export function A({ href, onClick, ...rest }: ComponentProps<'a'> & { href: string }) {
  return <a href={href} {...rest} onClick={(event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    go(href);
  }} />;
}
