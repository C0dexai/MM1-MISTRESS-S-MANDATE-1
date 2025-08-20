
import type { ProjectState } from '../types';

const DB_NAME = 'MistressMandateDB';
const DB_VERSION = 1;
const STORE_NAME = 'projectState';

let db: IDBDatabase;

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (db) {
            return resolve(db);
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const dbInstance = (event.target as IDBOpenDBRequest).result;
            if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
                dbInstance.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => {
            db = (event.target as IDBOpenDBRequest).result;
            resolve(db);
        };

        request.onerror = (event) => {
            console.error("IndexedDB error:", (event.target as IDBOpenDBRequest).error);
            reject("Error opening database. Your work may not be saved.");
        };
    });
}

export async function getProjectState(id: string): Promise<ProjectState | undefined> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => {
            resolve(request.result as ProjectState | undefined);
        };

        request.onerror = (error) => {
            console.error('Failed to get project state:', request.error);
            reject(error);
        };
    });
}

export async function saveProjectState(state: ProjectState): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(state);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = (error) => {
            console.error('Failed to save project state:', request.error);
            reject(error);
        };
    });
}
