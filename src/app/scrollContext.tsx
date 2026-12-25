import { createContext, useContext } from 'react';

export interface ScrollControl {
  lockScroll: () => void;
  unlockScroll: () => void;
}

const noop = () => {};

export const ScrollControlContext = createContext<ScrollControl>({
  lockScroll: noop,
  unlockScroll: noop,
});

export function useScrollControl(): ScrollControl {
  return useContext(ScrollControlContext);
}
