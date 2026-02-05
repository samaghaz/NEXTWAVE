export const DB_NAME = 'AntigravityDB';
export const DB_VERSION = 1;
export const STORE_NAME = 'keyval';

export const initDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = (event) => reject('IndexedDB error: ' + request.error);

        request.onsuccess = (event) => resolve(request.result);

        request.onupgradeneeded = (event) => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
    });
};

export const getFromDB = async <T>(key: string): Promise<T | null> => {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(key);

            request.onsuccess = () => resolve(request.result as T);
            request.onerror = () => reject(request.error);
        });
    } catch (e) {
        console.error('Error reading from DB', e);
        return null;
    }
};

export const saveToDB = async (key: string, value: any): Promise<boolean> => {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.put(value, key);

            request.onsuccess = () => {
                // Trigger storage event for cross-tab synchronization
                localStorage.setItem(key, Date.now().toString());
                resolve(true);
            };
            request.onerror = () => reject(request.error);
        });
    } catch (e) {
        console.error('Error writing to DB', e);
        return false;
    }
};

export const deleteFromDB = async (key: string): Promise<boolean> => {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete(key);

            request.onsuccess = () => {
                // Trigger storage event for cross-tab synchronization
                localStorage.setItem(key, Date.now().toString());
                resolve(true);
            };
            request.onerror = () => reject(request.error);
        });
    } catch (e) {
        console.error('Error deleting from DB', e);
        return false;
    }
};
