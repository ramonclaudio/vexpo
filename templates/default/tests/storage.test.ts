import { beforeEach, expect, test, vi } from "vitest";

vi.mock("expo-sqlite/localStorage/install", () => ({}));

const rows = new Map<string, string>();
const getItem = vi.fn((key: string) => rows.get(key) ?? null);

vi.stubGlobal("localStorage", {
  getItem,
  setItem: (key: string, value: string) => void rows.set(key, value),
  clear: () => rows.clear(),
});

const { clearStorage, createStorage, isBoolean } = await import("@/lib/storage");

beforeEach(() => {
  clearStorage();
  getItem.mockClear();
});

test("reads the database once, then serves from memory", () => {
  rows.set("flag", "true");
  const store = createStorage("flag", false, isBoolean);
  expect(store.get()).toBe(true);
  expect(store.get()).toBe(true);
  expect(getItem).toHaveBeenCalledTimes(1);
});

test("set writes through, updates the cached value and notifies", () => {
  const store = createStorage("flag", false, isBoolean);
  const listener = vi.fn();
  store.subscribe(listener);
  store.set(true);
  expect(rows.get("flag")).toBe("true");
  expect(store.get()).toBe(true);
  expect(listener).toHaveBeenCalledTimes(1);
  expect(getItem).not.toHaveBeenCalled();
});

test("an invalid stored value falls back to the default", () => {
  rows.set("flag", '"yes"');
  expect(createStorage("flag", false, isBoolean).get()).toBe(false);
});

test("clearStorage drops cached values", () => {
  const store = createStorage("flag", false, isBoolean);
  store.set(true);
  clearStorage();
  expect(store.get()).toBe(false);
});
