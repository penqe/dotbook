import { useEffect, useRef } from "react";

/** Reads a valid book ID from `?book=<id>` or `#book=<id>` in the current URL. */
export function readBookIdFromUrl(validBookIds: readonly string[]): string | null {
  if (typeof window === "undefined") return null;

  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("book");
  if (fromQuery && validBookIds.includes(fromQuery)) {
    return fromQuery;
  }

  const hashMatch = window.location.hash.match(/book=([a-z0-9_-]+)/i);
  if (hashMatch && validBookIds.includes(hashMatch[1])) {
    return hashMatch[1];
  }

  return null;
}

/** Updates the `?book=<id>` query parameter without reloading or breaking subpath deployments. */
export function syncBookQueryParam(bookId: string) {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get("book") === bookId) return;
    url.searchParams.set("book", bookId);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Ignore history errors in restricted environments
  }
}

interface UseBookUrlSyncOptions {
  activeBookId: string;
  validBookIds: readonly string[];
  onExternalBookChange: (bookId: string) => void;
}

/**
 * Keeps the active book ID synchronized with the `?book=<id>` URL query parameter
 * and responds to browser back/forward (`popstate`) and `hashchange` navigation.
 */
export function useBookUrlSync({
  activeBookId,
  validBookIds,
  onExternalBookChange,
}: UseBookUrlSyncOptions) {
  const activeBookIdRef = useRef(activeBookId);
  activeBookIdRef.current = activeBookId;

  const callbackRef = useRef(onExternalBookChange);
  callbackRef.current = onExternalBookChange;

  // Keep query param aligned whenever the user switches books (or already has ?book= set)
  const initializedRef = useRef(false);
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      if (readBookIdFromUrl(validBookIds) !== null) {
        syncBookQueryParam(activeBookId);
      }
      return;
    }
    syncBookQueryParam(activeBookId);
  }, [activeBookId, validBookIds]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleLocationChange = () => {
      const fromUrl = readBookIdFromUrl(validBookIds);
      if (fromUrl && fromUrl !== activeBookIdRef.current) {
        callbackRef.current(fromUrl);
      }
    };

    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("hashchange", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("hashchange", handleLocationChange);
    };
  }, [validBookIds]);
}
