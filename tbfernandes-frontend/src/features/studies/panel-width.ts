import { useState } from "react";

export function usePanelWidth(key: string, initial: number) {
  const storageKey = "studies:" + key + ":width";
  const [width, setWidth] = useState(() => {
    try {
      const value = Number(localStorage.getItem(storageKey));
      return value >= 96 && value <= 560 ? value : initial;
    } catch {
      return initial;
    }
  });
  function resize(value: number) {
    setWidth(value);
    try {
      localStorage.setItem(storageKey, String(value));
    } catch {
      /* Storage can be disabled. */
    }
  }
  return [width, resize] as const;
}
