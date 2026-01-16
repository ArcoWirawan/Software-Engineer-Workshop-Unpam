const TaskService = require('../../public/src/services/TaskService');

// --- PERBAIKAN DI SINI ---
// 1. Kita bikin Mock Class-nya
const mockTaskInstance = {
    toJSON: jest.fn(),
    updateTitle: jest.fn(),
    markComplete: jest.fn(),
    updatePriority: jest.fn(),
    updateDescription: jest.fn(),
    // Tambahin properti default biar gak error pas diakses
    title: '',
    id: 'mock_id',
    completed: false
};

const MockTaskClass = jest.fn((title, desc, priority) => {
    // Update instance dengan data baru
    mockTaskInstance.title = title;
    mockTaskInstance.description = desc;
    mockTaskInstance.priority = priority || 'medium';
    mockTaskInstance.id = 'task_' + Date.now();
    mockTaskInstance.completed = false;
    mockTaskInstance.createdAt = new Date();
    // Reset return values
    mockTaskInstance.toJSON.mockReturnValue({ title, description: desc });
    return mockTaskInstance;
});

// Tambahin static method fromJSON
MockTaskClass.fromJSON = jest.fn(data => {
    return {
        ...mockTaskInstance, // Copy methods
        ...data,             // Timpa data
        id: data.id || 'restored_id',
        toJSON: () => data
    };
});

// 2. INI KUNCINYA: Tempel ke Global biar TaskService.js bisa baca!
global.Task = MockTaskClass;
// -------------------------

describe('TaskService', () => {
    let taskService;
    let mockStorage;

    beforeEach(() => {
        jest.clearAllMocks();

        // Storage Manager Palsu
        mockStorage = {
            load: jest.fn().mockReturnValue([]),
            save: jest.fn().mockReturnValue(true),
            addListener: jest.fn(),
            removeListener: jest.fn()
        };

        taskService = new TaskService(mockStorage);
    });

    test('should initialize and load tasks from storage', () => {
        // Setup data pura-pura dari storage
        const mockTasksData = [{ id: '1', title: 'Old Task' }];
        mockStorage.load.mockReturnValue(mockTasksData);
        
        // Re-init biar dia load ulang
        taskService = new TaskService(mockStorage);
        
        expect(mockStorage.load).toHaveBeenCalledWith('tasks', []);
        // Pastikan Task.fromJSON dipanggil
        expect(MockTaskClass.fromJSON).toHaveBeenCalled();
        expect(taskService.getAllTasks().length).toBe(1);
    });

    test('should create a new task', () => {
        const task = taskService.createTask('Belajar Jest', 'Biar jago', 'high');
        
        expect(task.title).toBe('Belajar Jest');
        expect(mockStorage.save).toHaveBeenCalled();
        expect(MockTaskClass).toHaveBeenCalled(); 
    });

    test('should get task by ID', () => {
        const createdTask = taskService.createTask('Cari Aku');
        const foundTask = taskService.getTaskById(createdTask.id);
        
        expect(foundTask).toBeDefined();
        // Karena kita pake singleton mock instance, ID-nya bakal sama
        expect(foundTask.id).toBe(createdTask.id);
    });

    test('should return null for non-existent ID', () => {
        expect(taskService.getTaskById('ghost_id')).toBeNull();
    });

    test('should update a task', () => {
        const task = taskService.createTask('Update Me');
        
        const updated = taskService.updateTask(task.id, { 
            title: 'New Title', 
            completed: true 
        });

        expect(updated).toBeDefined();
        expect(mockStorage.save).toHaveBeenCalled();
    });

    test('should delete a task', () => {
        const task = taskService.createTask('Delete Me');
        // Pastikan task masuk map dulu
        expect(taskService.getAllTasks().length).toBeGreaterThan(0);

        const result = taskService.deleteTask(task.id);
        
        expect(result).toBe(true);
        expect(taskService.getAllTasks().length).toBe(0);
        expect(mockStorage.save).toHaveBeenCalled();
    });

    test('should filter tasks by status', () => {
        taskService.createTask('Any Task');
        
        // Mocking behavior isCompleted
        // Karena mock instance kita sederhana, kita tes pemanggilan methodnya aja
        const pending = taskService.getTasksByStatus(false);
        expect(pending).toBeDefined();
    });

    test('should get task statistics', () => {
        taskService.createTask('Task 1');
        taskService.createTask('Task 2');
        
        const stats = taskService.getTaskStats();
        
        expect(stats).toHaveProperty('total');
        expect(stats).toHaveProperty('byPriority');
    });

    test('should handle event listeners', () => {
        const mockListener = jest.fn();
        taskService.addListener(mockListener);
        
        taskService.createTask('Trigger Event');
        
        expect(mockListener).toHaveBeenCalledWith('taskCreated', expect.anything());
        
        taskService.removeListener(mockListener);
        taskService.createTask('No Trigger');
        
        expect(mockListener).toHaveBeenCalledTimes(1);
    });
});