import type {
  BookManifest,
  BookManifestEntry,
  CompiledBook,
} from "@dotbook/core";
import { BOOK_LOADERS, BOOK_MANIFEST } from "../generated/library";

const bookCache = new Map<string, CompiledBook>();

export function getBookManifest(): BookManifest {
  return BOOK_MANIFEST;
}

export function getBookIds(): string[] {
  return BOOK_MANIFEST.books.map((b) => b.book_id);
}

export function getManifestEntry(bookId: string): BookManifestEntry | undefined {
  return BOOK_MANIFEST.books.find((b) => b.book_id === bookId);
}

export async function loadBook(bookId: string): Promise<CompiledBook> {
  const cached = bookCache.get(bookId);
  if (cached) return cached;

  const loader = BOOK_LOADERS[bookId];
  if (!loader) {
    throw new Error(`Unknown book_id "${bookId}"`);
  }

  const compiled = await loader();
  bookCache.set(bookId, compiled);
  return compiled;
}
