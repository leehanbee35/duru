/**
 * 첨부 파일 본체 저장소(브라우저 IndexedDB). localStorage 는 5MB 라 파일은 여기에 둔다.
 * 메타데이터(이름 · 크기 · 종류)는 베이스(identity.contexts)에 있고, 본체만 id 로 여기서 찾는다.
 * 서버가 생기면 이 파일의 put/get/remove 만 업로드 · 다운로드 API 로 바꾼다.
 */
const DB = 'duru-files';
const STORE = 'blobs';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = run(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    t.oncomplete = () => db.close();
  }));
}

export const putFile = (id: string, file: Blob) => tx('readwrite', (s) => s.put(file, id));
export const getFile = (id: string) => tx<Blob | undefined>('readonly', (s) => s.get(id));
export const removeFile = (id: string) => tx('readwrite', (s) => s.delete(id));
export const listFileIds = () => tx<IDBValidKey[]>('readonly', (s) => s.getAllKeys()).then((k) => k.map(String));
