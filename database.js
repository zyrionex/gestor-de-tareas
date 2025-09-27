class TaskDatabase {
  constructor() {
    this.dbName = 'TaskManagerDB';
    this.version = 1;
    this.db = null;
    this.init();
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => {
        console.error('Database failed to open');
        reject(request.error);
      };
      
      request.onsuccess = () => {
        this.db = request.result;
        console.log('Database opened successfully');
        resolve(this.db);
      };
      
      request.onupgradeneeded = (e) => {
        this.db = e.target.result;
        
        if (!this.db.objectStoreNames.contains('tasks')) {
          const tasksStore = this.db.createObjectStore('tasks', {
            keyPath: 'id',
            autoIncrement: true
          });
          
          tasksStore.createIndex('title', 'title', { unique: false });
          tasksStore.createIndex('completed', 'completed', { unique: false });
          tasksStore.createIndex('dueDate', 'dueDate', { unique: false });
          tasksStore.createIndex('priority', 'priority', { unique: false });
          tasksStore.createIndex('createdAt', 'createdAt', { unique: false });
        }
        
        console.log('Database setup complete');
      };
    });
  }

  async addTask(taskData) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readwrite');
      const store = transaction.objectStore('tasks');
      
      const task = {
        ...taskData,
        id: taskData.id || Date.now(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        completed: false
      };
      
      const request = store.add(task);
      
      request.onsuccess = () => {
        resolve(task);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getAllTasks() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readonly');
      const store = transaction.objectStore('tasks');
      const request = store.getAll();
      
      request.onsuccess = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getTaskById(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readonly');
      const store = transaction.objectStore('tasks');
      const request = store.get(id);
      
      request.onsuccess = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async updateTask(id, updates) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readwrite');
      const store = transaction.objectStore('tasks');
      
      const getRequest = store.get(id);
      
      getRequest.onsuccess = () => {
        const task = getRequest.result;
        if (task) {
          const updatedTask = {
            ...task,
            ...updates,
            updatedAt: new Date().toISOString()
          };
          
          const putRequest = store.put(updatedTask);
          
          putRequest.onsuccess = () => {
            resolve(updatedTask);
          };
          
          putRequest.onerror = () => {
            reject(putRequest.error);
          };
        } else {
          reject(new Error('Task not found'));
        }
      };
      
      getRequest.onerror = () => {
        reject(getRequest.error);
      };
    });
  }

  async deleteTask(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readwrite');
      const store = transaction.objectStore('tasks');
      const request = store.delete(id);
      
      request.onsuccess = () => {
        resolve(true);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getTasksByStatus(completed) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readonly');
      const store = transaction.objectStore('tasks');
      const index = store.index('completed');
      const request = index.getAll(completed);
      
      request.onsuccess = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async searchTasks(searchTerm) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readonly');
      const store = transaction.objectStore('tasks');
      const request = store.getAll();
      
      request.onsuccess = () => {
        const allTasks = request.result;
        const filteredTasks = allTasks.filter(task => 
          task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        resolve(filteredTasks);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async clearAllTasks() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readwrite');
      const store = transaction.objectStore('tasks');
      const request = store.clear();
      
      request.onsuccess = () => {
        resolve(true);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getTasksCount() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['tasks'], 'readonly');
      const store = transaction.objectStore('tasks');
      const request = store.count();
      
      request.onsuccess = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
}

window.TaskDatabase = TaskDatabase;