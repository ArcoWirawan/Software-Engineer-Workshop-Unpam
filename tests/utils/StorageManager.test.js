// Kita coba require modulnya
const StorageManagerModule = require('../../public/src/utils/StorageManager');

// MAGIC LINE: Cek apakah dia dibungkus object atau langsung Class
const StorageManager = StorageManagerModule.StorageManager || StorageManagerModule.default || StorageManagerModule;

describe('StorageManager', () => {
    let storageManager;
    
    // 1. Mocking localStorage Browser (PENTING: Definisikan sebelum test jalan)
    const localStorageMock = (function() {
        let store = {};
        return {
            getItem: jest.fn(key => store[key] || null),
            setItem: jest.fn((key, value) => {
                store[key] = value.toString();
            }),
            removeItem: jest.fn(key => {
                delete store[key];
            }),
            clear: jest.fn(() => {
                store = {};
            }),
            length: 0,
            key: jest.fn(i => Object.keys(store)[i] || null)
        };
    })();

    // 2. Pasang Mock ke Window
    Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
        writable: true // Biar bisa ditimpa kalau perlu
    });

    beforeEach(() => {
        // Reset store & mocks
        localStorageMock.clear();
        jest.clearAllMocks();
        
        // DEBUGGING: Kalau masih error, ini bakal ngasih tau kita isi file aslinya apa
        if (typeof StorageManager !== 'function') {
            console.error('GAWAT! StorageManager bukan Class. Isinya:', StorageManagerModule);
        }
        
        storageManager = new StorageManager('testApp');
    });

    test('should save data correctly', () => {
        const data = { id: 1, name: 'Test Item' };
        const result = storageManager.save('items', data);
        
        expect(result).toBe(true);
        expect(window.localStorage.setItem).toHaveBeenCalledWith(
            'testApp_items', 
            JSON.stringify(data)
        );
    });

    test('should load data correctly', () => {
        const data = { id: 1, name: 'Test Item' };
        window.localStorage.setItem('testApp_items', JSON.stringify(data));
        
        const loadedData = storageManager.load('items');
        expect(loadedData).toEqual(data);
    });

    test('should return default value if key does not exist', () => {
        const result = storageManager.load('nonExistent', 'default');
        expect(result).toBe('default');
    });

    test('should return default value if data is corrupted', () => {
        window.localStorage.setItem('testApp_broken', '{bad-json');
        
        const result = storageManager.load('broken', []);
        expect(result).toEqual([]);
    });

    test('should remove data correctly', () => {
        storageManager.save('todelete', 'bye');
        const result = storageManager.remove('todelete');
        
        expect(result).toBe(true);
        expect(window.localStorage.removeItem).toHaveBeenCalledWith('testApp_todelete');
        expect(storageManager.load('todelete')).toBeNull();
    });

    test('should clear all app data', () => {
        // Setup skenario: 2 item, satu punya kita, satu punya orang
        const store = {
            'testApp_data1': 'mine',
            'otherApp_data': 'not mine'
        };
        
        // Mock ulang localStorage khusus test ini biar loop-nya jalan bener
        const customMock = {
            ...localStorageMock,
            length: 2,
            key: jest.fn(i => Object.keys(store)[i]),
            getItem: jest.fn(k => store[k]),
            removeItem: jest.fn()
        };
        
        Object.defineProperty(window, 'localStorage', { value: customMock });

        storageManager.clear();
        
        // Harusnya removeItem dipanggil buat 'testApp_data1'
        expect(customMock.removeItem).toHaveBeenCalledWith('testApp_data1');
    });
});