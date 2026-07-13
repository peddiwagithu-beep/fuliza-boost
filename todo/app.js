// ══════════════════════════════════════════════════════════════════════════════
// TODO APP - LOCAL STORAGE MANAGER
// ══════════════════════════════════════════════════════════════════════════════

const STORAGE_KEY = 'taskflow_todos';
const FILTER_STATE_KEY = 'taskflow_filter';
let todos = [];
let currentFilter = 'all';

// ══════════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ══════════════════════════════════════════════════════════════════════════════

function init() {
    loadTodos();
    loadFilterState();
    renderTodos();
    setupEventListeners();
    updateStats();
}

function setupEventListeners() {
    const todoInput = document.getElementById('todoInput');
    
    // Add task on Enter key
    todoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTodo();
        }
    });
    
    // Focus input on load
    todoInput.focus();
}

// ══════════════════════════════════════════════════════════════════════════════
// LOCAL STORAGE FUNCTIONS
// ══════════════════════════════════════════════════════════════════════════════

function saveTodos() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (error) {
        console.error('Error saving todos:', error);
        showToast('Failed to save task', 'error');
    }
}

function loadTodos() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        todos = saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.error('Error loading todos:', error);
        todos = [];
    }
}

function saveFilterState() {
    try {
        localStorage.setItem(FILTER_STATE_KEY, currentFilter);
    } catch (error) {
        console.error('Error saving filter state:', error);
    }
}

function loadFilterState() {
    try {
        const saved = localStorage.getItem(FILTER_STATE_KEY);
        currentFilter = saved || 'all';
    } catch (error) {
        console.error('Error loading filter state:', error);
        currentFilter = 'all';
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// TODO OPERATIONS
// ══════════════════════════════════════════════════════════════════════════════

function addTodo() {
    const input = document.getElementById('todoInput');
    const text = input.value.trim();
    
    if (!text) {
        showToast('Please enter a task', 'warning');
        return;
    }
    
    if (text.length > 200) {
        showToast('Task is too long (max 200 characters)', 'warning');
        return;
    }
    
    const newTodo = {
        id: Date.now(),
        text: text,
        completed: false,
        priority: 'medium',
        createdAt: new Date().toISOString(),
        dueDate: null
    };
    
    todos.unshift(newTodo);
    saveTodos();
    renderTodos();
    updateStats();
    input.value = '';
    input.focus();
    
    showToast('Task added successfully', 'success');
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveTodos();
        renderTodos();
        updateStats();
        showToast(
            todo.completed ? 'Task completed! 🎉' : 'Task marked as active',
            'success'
        );
    }
}

function deleteTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (confirm(`Delete "${todo.text}"?`)) {
        todos = todos.filter(t => t.id !== id);
        saveTodos();
        renderTodos();
        updateStats();
        showToast('Task deleted', 'success');
    }
}

function filterTodos(filter) {
    currentFilter = filter;
    saveFilterState();
    
    // Update active button
    document.querySelectorAll('.btn-filter').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        }
    });
    
    renderTodos();
}

function clearCompleted() {
    const completedCount = todos.filter(t => t.completed).length;
    
    if (completedCount === 0) {
        showToast('No completed tasks', 'warning');
        return;
    }
    
    if (confirm(`Delete ${completedCount} completed task(s)?`)) {
        todos = todos.filter(t => !t.completed);
        saveTodos();
        renderTodos();
        updateStats();
        showToast('Completed tasks cleared', 'success');
    }
}

function clearAllTodos() {
    if (todos.length === 0) {
        showToast('No tasks to clear', 'warning');
        return;
    }
    
    if (confirm(`Delete all ${todos.length} task(s)? This cannot be undone.`)) {
        todos = [];
        saveTodos();
        renderTodos();
        updateStats();
        showToast('All tasks cleared', 'success');
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// RENDERING
// ══════════════════════════════════════════════════════════════════════════════

function getFilteredTodos() {
    switch (currentFilter) {
        case 'active':
            return todos.filter(t => !t.completed);
        case 'completed':
            return todos.filter(t => t.completed);
        default:
            return todos;
    }
}

function renderTodos() {
    const todoList = document.getElementById('todoList');
    const emptyState = document.getElementById('emptyState');
    const filtered = getFilteredTodos();
    
    // Clear list
    todoList.innerHTML = '';
    
    if (filtered.length === 0) {
        emptyState.style.display = 'flex';
        return;
    }
    
    emptyState.style.display = 'none';
    
    filtered.forEach(todo => {
        const todoItem = createTodoElement(todo);
        todoList.appendChild(todoItem);
    });
}

function createTodoElement(todo) {
    const div = document.createElement('div');
    div.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    div.dataset.id = todo.id;
    
    const createdDate = new Date(todo.createdAt);
    const formattedDate = createdDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    div.innerHTML = `
        <div class="checkbox" onclick="toggleTodo(${todo.id})"></div>
        <div class="todo-content">
            <div class="todo-text">${escapeHtml(todo.text)}</div>
            <div class="todo-meta">
                <span class="priority-badge ${todo.priority}">${todo.priority.toUpperCase()}</span>
                <span style="margin-left: 8px;">${formattedDate}</span>
            </div>
        </div>
        <button class="btn-delete" onclick="deleteTodo(${todo.id})" title="Delete">Delete</button>
    `;
    
    return div;
}

function updateStats() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    
    document.getElementById('totalCount').textContent = total;
    document.getElementById('completedCount').textContent = completed;
    
    // Show/hide action buttons
    const clearCompletedBtn = document.getElementById('clearCompletedBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');
    
    clearCompletedBtn.style.display = completed > 0 ? 'block' : 'none';
    clearAllBtn.style.display = total > 0 ? 'block' : 'none';
}

// ══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ══════════════════════════════════════════════════════════════════════════════

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ══════════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ══════════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', init);
