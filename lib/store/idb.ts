/**
 * Browser-only storage. Nothing here talks to a server: IndexedDB is a
 * file drawer inside the visitor's own browser. If it is unavailable
 * (some private modes), the app keeps working from memory.
 */
const NAME = "little-moments";
let opening: Promise<IDBDatabase> | null = null;

function open() {
  return (opening ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("files");
      r.result.createObjectStore("state");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}

async function run<T>(store: "files" | "state", mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result as T);
    tx.onerror = tx.onabort = () => reject(tx.error ?? req.error);
  });
}

export const idbGet = <T,>(store: "files" | "state", key: string) => run<T | undefined>(store, "readonly", (s) => s.get(key));
export const idbSet = (store: "files" | "state", key: string, value: unknown) => run<void>(store, "readwrite", (s) => s.put(value, key));
export const idbDelete = (store: "files" | "state", key: string) => run<void>(store, "readwrite", (s) => s.delete(key));
