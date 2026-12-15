const DB_CONFIG = {
    name: "TimeCapsuleDB",
    version: 1,
    store: "letters"
};

// 데이터베이스 연결
function openDatabase() {
    return new Promise((resolve, reject) => {

        const request = indexedDB.open(
            DB_CONFIG.name,
            DB_CONFIG.version
        );

        request.onupgradeneeded = function() {
            const db = request.result;

            if (!db.objectStoreNames.contains(DB_CONFIG.store)) {
                db.createObjectStore(DB_CONFIG.store, {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// 공통 데이터베이스 처리
async function executeTransaction(mode, action) {

    const db = await openDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            DB_CONFIG.store,
            mode
        );

        const store = transaction.objectStore(DB_CONFIG.store);
        const request = action(store);

        transaction.oncomplete = () => {
            db.close();
            resolve(request.result);
        };

        transaction.onabort = () => {
            db.close();
            reject(transaction.error || request.error);
        };

        transaction.onerror = () => {
            reject(transaction.error || request.error);
        };
    });
}

// 편지 저장
export function saveLetter(letter) {
    return executeTransaction(
        "readwrite",
        store => store.put(letter)
    );
}

// 모든 편지 불러오기
export function getAllLetters() {
    return executeTransaction(
        "readonly",
        store => store.getAll()
    );
}

// 특정 편지 불러오기
export function getLetter(id) {
    return executeTransaction(
        "readonly",
        store => store.get(id)
    );
}


// 저장된 편지 삭제 

export function deleteLetter(id) {

    return executeTransaction(
        "readwrite",
        store => store.delete(id)
    );

}