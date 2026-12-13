import "expo-sqlite/localStorage/install";

import { useSyncExternalStore } from "react";

type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();
const cache = new Map<string, unknown>();

function notify(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function isOneOf<const T extends readonly string[]>(
  ...values: T
): (value: unknown) => value is T[number] {
  return (value: unknown): value is T[number] => values.some((v) => v === value);
}

function read<T>(key: string, defaultValue: T, isValid: (value: unknown) => value is T): T {
  const raw = localStorage.getItem(key);
  if (raw === null) return defaultValue;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : defaultValue;
  } catch {
    return defaultValue;
  }
}

type Storage<T> = {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: Listener) => () => void;
};

export function createStorage<T>(
  key: string,
  defaultValue: T,
  isValid: (value: unknown) => value is T,
): Storage<T> {
  const get = (): T => {
    if (cache.has(key)) return cache.get(key) as T;
    const value = read(key, defaultValue, isValid);
    cache.set(key, value);
    return value;
  };
  return {
    get,
    set: (value: T) => {
      localStorage.setItem(key, JSON.stringify(value));
      cache.set(key, value);
      notify(key);
    },
    subscribe: (listener: Listener) => {
      const set = listeners.get(key) ?? new Set<Listener>();
      listeners.set(key, set);
      set.add(listener);
      return () => {
        set.delete(listener);
        if (set.size === 0) listeners.delete(key);
      };
    },
  };
}

export function clearStorage(): void {
  localStorage.clear();
  cache.clear();
}

export function useStore<T>(store: Storage<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
