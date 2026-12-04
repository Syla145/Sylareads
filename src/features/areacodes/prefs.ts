import { useState } from 'react';

/** A choice of the Vorwahlen course remembered in this browser (round size, direction …). */
export function readPref<T extends string>(key: string, options: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return (options as readonly string[]).includes(v ?? '') ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

export function usePref<T extends string>(key: string, options: readonly T[], fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => readPref(key, options, fallback));
  const set = (v: T) => {
    setValue(v);
    try {
      localStorage.setItem(key, v);
    } catch {
      /* storage unavailable: keep it for this visit */
    }
  };
  return [value, set];
}

export const DIR_KEY = 'sylareads.areacodes.dir';
