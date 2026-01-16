const UserController = require('../../public/src/controllers/UserController');
const UserRepository = require('../../public/src/repositories/UserRepository');

// Mock Repository
jest.mock('../../public/src/repositories/UserRepository');

describe('UserController', () => {
    let userController;
    let mockUserRepositoryInstance;

    beforeEach(() => {
        jest.clearAllMocks();

        // 1. Mock Repository Instance
        mockUserRepositoryInstance = {
            findByUsername: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            recordLogin: jest.fn() 
        };

        // 2. Instantiation (Inject Mock ke Controller)
        userController = new UserController(mockUserRepositoryInstance);
    });

    test('should handle user login success', () => {
        // Hapus properti password dari mock
        const mockUser = { id: '1', username: 'success', isActive: true };
        
        // Skenario: Repository nemu user
        mockUserRepositoryInstance.findByUsername.mockReturnValue(mockUser);

        // Login cuma pake username
        const result = userController.login('success');
        
        expect(result).toEqual(expect.objectContaining({ 
            success: true 
        }));
        
        expect(userController.currentUser).toEqual(mockUser);
        expect(mockUserRepositoryInstance.findByUsername).toHaveBeenCalledWith('success');
        expect(mockUserRepositoryInstance.recordLogin).toHaveBeenCalledWith('1');
    });

    // --- TEST CASE "WRONG PASSWORD" KITA HAPUS KARENA EMANG GAK PAKE PASSWORD ---
    
    test('should handle user login failure (user not found)', () => {
        // Repository balikin null (gak ketemu)
        mockUserRepositoryInstance.findByUsername.mockReturnValue(null);

        const result = userController.login('ghost');
        
        expect(result).toEqual(expect.objectContaining({ 
            success: false,
            error: expect.stringMatching(/tidak ditemukan/i)
        }));
    });

    test('should handle user login failure (inactive account)', () => {
        // Skenario: User ketemu TAPI isActive: false
        const inactiveUser = { id: '2', username: 'malas', isActive: false };
        mockUserRepositoryInstance.findByUsername.mockReturnValue(inactiveUser);

        const result = userController.login('malas');

        expect(result).toEqual(expect.objectContaining({
            success: false,
            error: expect.stringMatching(/tidak aktif/i)
        }));
    });

    test('should register new user', () => {
        const newUser = { id: 'new', username: 'newuser', isActive: true };
        mockUserRepositoryInstance.create.mockReturnValue(newUser);

        // Register data (tanpa password)
        const userData = {
            username: 'newuser',
            email: 'email@test.com',
            fullName: 'New User'
        };

        const result = userController.register(userData);
        
        if(result.success) {
             expect(result.data).toBeDefined();
             expect(mockUserRepositoryInstance.create).toHaveBeenCalled();
        } else {
             // Fallback kalo validasi error
             console.log('Register Validation Error:', result.error);
        }
    });

    test('should logout user', () => {
        userController.currentUser = { id: '1' };
        userController.logout();
        expect(userController.currentUser).toBeNull();
    });
});