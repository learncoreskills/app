import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useStorageAvailable } from "./useStorageAvailable.js";

describe("useStorageAvailable", () => {
  it("resolves true when IndexedDB is reachable", async () => {
    const { result } = renderHook(() => useStorageAvailable());

    await waitFor(() => expect(result.current).toBe(true));
  });

  it("resolves false when indexedDB.open fails", async () => {
    // A fresh module instance is required: progress-store's openDatabase caches its promise once
    // resolved, so a spy installed now would never be consulted by the statically-imported hook
    // above (mirrors progress-store's own index.test.ts pattern for this same scenario).
    vi.resetModules();
    const openSpy = vi.spyOn(indexedDB, "open").mockImplementation(() => {
      const request = {} as IDBOpenDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("open boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    const { useStorageAvailable: freshUseStorageAvailable } = await import("./useStorageAvailable.js");
    const { result } = renderHook(() => freshUseStorageAvailable());

    await waitFor(() => expect(result.current).toBe(false));

    openSpy.mockRestore();
  });
});
