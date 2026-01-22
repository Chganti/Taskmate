// Dashboard JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    auth.onAuthStateChanged(async (user) => {
        if (!user) {
            window.location.href = '../auth/login.html';
            return;
        }

        // Load user data
        await loadUserData(user);
        
        // Load dashboard stats
        await loadDashboardStats(user.uid);
        
        // Load recent tasks
        await loadRecentTasks(user.uid);
        
        // Load upcoming tasks
        await loadUpcomingTasks(user.uid);
        
        // Set up real-time listeners
        setupRealtimeListeners(user.uid);
    });

    // Initialize search functionality
    initializeSearch();
});

async function loadUserData(user) {
    try {
        // Get user profile from Firestore
        const userDoc = await db.collection('users').doc(user.uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            document.getElementById('userName').textContent = userData.name || user.email;
            document.getElementById('userEmail').textContent = user.email;
            
            // Update avatar if available
            const userProfile = document.getElementById('userProfile');
            if (userData.photoURL) {
                userProfile.innerHTML = `
                    <div class="w-10 h-10 rounded-full overflow-hidden">
                        <img src="${userData.photoURL}" alt="${userData.name}" class="w-full h-full object-cover">
                    </div>
                    <div>
                        <h3 class="font-medium text-gray-900">${userData.name}</h3>
                        <p class="text-sm text-gray-500">${user.email}</p>
                    </div>
                `;
            }
        } else {
            document.getElementById('userName').textContent = user.email;
            document.getElementById('userEmail').textContent = user.email;
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

async function loadDashboardStats(userId) {
    try {
        // Get tasks for the user
        const tasksSnapshot = await db.collection('tasks')
            .where('userId', '==', userId)
            .get();

        let total = 0;
        let pending = 0;
        let inProgress = 0;
        let completed = 0;

        tasksSnapshot.forEach(doc => {
            total++;
            const task = doc.data();
            
            switch (task.status) {
                case 'pending':
                    pending++;
                    break;
                case 'in-progress':
                    inProgress++;
                    break;
                case 'completed':
                    completed++;
                    break;
            }
        });

        // Update stats
        updateStats(total, pending, inProgress, completed);

    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

function updateStats(total, pending, inProgress, completed) {
    document.getElementById('totalTasks').textContent = total;
    document.getElementById('pendingTasks').textContent = pending;
    document.getElementById('inProgressTasks').textContent = inProgress;
    document.getElementById('completedTasks').textContent = completed;
}

async function loadRecentTasks(userId) {
    try {
        const tasksSnapshot = await db.collection('tasks')
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(5)
            .get();

        const recentTasksContainer = document.getElementById('recentTasks');
        displayTasks(tasksSnapshot, recentTasksContainer, true);

    } catch (error) {
        console.error('Error loading recent tasks:', error);
        showEmptyState('recentTasks', 'Error loading tasks');
    }
}

async function loadUpcomingTasks(userId) {
    try {
        const now = new Date();
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        const tasksSnapshot = await db.collection('tasks')
            .where('userId', '==', userId)
            .where('dueDate', '>=', now)
            .where('dueDate', '<=', nextWeek)
            .orderBy('dueDate', 'asc')
            .limit(5)
            .get();

        const upcomingTasksContainer = document.getElementById('upcomingTasks');
        displayTasks(tasksSnapshot, upcomingTasksContainer, true);

    } catch (error) {
        console.error('Error loading upcoming tasks:', error);
        showEmptyState('upcomingTasks', 'Error loading tasks');
    }
}

function displayTasks(snapshot, container, showEmptyState = true) {
    if (snapshot.empty) {
        if (showEmptyState) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="fas fa-tasks"></i>
                    </div>
                    <p class="empty-state-description">No tasks found</p>
                </div>
            `;
        }
        return;
    }

    container.innerHTML = '';
    
    snapshot.forEach(doc => {
        const task = doc.data();
        const taskId = doc.id;
        
        const taskElement = createTaskElement(task, taskId);
        container.appendChild(taskElement);
    });
}

function createTaskElement(task, taskId) {
    const priorityClass = getPriorityClass(task.priority);
    const statusClass = getStatusClass(task.status);
    const dueDate = task.dueDate ? new Date(task.dueDate.seconds * 1000) : null;
    
    const taskElement = document.createElement('div');
    taskElement.className = 'task-card';
    taskElement.dataset.taskId = taskId;
    taskElement.dataset.priority = task.priority;
    taskElement.dataset.status = task.status;
    
    taskElement.innerHTML = `
        <div class="task-card-header">
            <h4 class="task-card-title">${task.title || 'Untitled Task'}</h4>
            <div class="flex items-center gap-2">
                <span class="task-priority ${priorityClass}">
                    ${task.priority || 'Medium'}
                </span>
                <span class="status-badge ${statusClass}">
                    ${task.status || 'pending'}
                </span>
            </div>
        </div>
        
        <div class="task-card-description">
            ${task.description || 'No description'}
        </div>
        
        <div class="task-card-footer">
            <div class="task-card-meta">
                ${dueDate ? `
                    <div class="flex items-center text-sm text-gray-500">
                        <i class="far fa-calendar-alt mr-1"></i>
                        <span>Due: ${utils.formatDate(dueDate)}</span>
                    </div>
                ` : ''}
            </div>
            
            <div class="task-card-actions">
                <button class="task-card-action-btn" onclick="editTask('${taskId}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="task-card-action-btn" onclick="deleteTask('${taskId}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
    
    // Add click event to view task details
    taskElement.addEventListener('click', function(e) {
        if (!e.target.closest('.task-card-actions')) {
            viewTaskDetails(taskId);
        }
    });
    
    return taskElement;
}

function getPriorityClass(priority) {
    switch (priority) {
        case 'high': return 'priority-high';
        case 'medium': return 'priority-medium';
        case 'low': return 'priority-low';
        default: return 'priority-medium';
    }
}

function getStatusClass(status) {
    switch (status) {
        case 'pending': return 'status-pending';
        case 'in-progress': return 'status-in-progress';
        case 'completed': return 'status-completed';
        default: return 'status-pending';
    }
}

function showEmptyState(containerId, message = 'No data available') {
    const container = document.getElementById(containerId);
    container.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-icon">
                <i class="fas fa-inbox"></i>
            </div>
            <p class="empty-state-description">${message}</p>
        </div>
    `;
}

function initializeSearch() {
    const searchInput = document.querySelector('input[placeholder="Search tasks..."]');
    if (searchInput) {
        searchInput.addEventListener('input', utils.debounce(function(e) {
            const searchTerm = e.target.value.toLowerCase();
            filterTasks(searchTerm);
        }, 300));
    }
}

function filterTasks(searchTerm) {
    const taskCards = document.querySelectorAll('.task-card');
    
    taskCards.forEach(card => {
        const title = card.querySelector('.task-card-title').textContent.toLowerCase();
        const description = card.querySelector('.task-card-description').textContent.toLowerCase();
        
        if (title.includes(searchTerm) || description.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

function setupRealtimeListeners(userId) {
    // Real-time listener for tasks
    db.collection('tasks')
        .where('userId', '==', userId)
        .onSnapshot((snapshot) => {
            // Update stats
            let total = 0;
            let pending = 0;
            let inProgress = 0;
            let completed = 0;

            snapshot.forEach(doc => {
                total++;
                const task = doc.data();
                
                switch (task.status) {
                    case 'pending':
                        pending++;
                        break;
                    case 'in-progress':
                        inProgress++;
                        break;
                    case 'completed':
                        completed++;
                        break;
                }
            });

            updateStats(total, pending, inProgress, completed);
            
            // Update recent tasks
            const recentTasks = snapshot.docs
                .sort((a, b) => b.data().createdAt - a.data().createdAt)
                .slice(0, 5);
            
            const recentTasksContainer = document.getElementById('recentTasks');
            displayTasks({ docs: recentTasks }, recentTasksContainer, true);
        });

    // Real-time listener for upcoming tasks
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    db.collection('tasks')
        .where('userId', '==', userId)
        .where('dueDate', '>=', now)
        .where('dueDate', '<=', nextWeek)
        .onSnapshot((snapshot) => {
            const upcomingTasksContainer = document.getElementById('upcomingTasks');
            displayTasks(snapshot, upcomingTasksContainer, true);
        });
}

// Global functions for task actions
window.editTask = function(taskId) {
    window.location.href = `../tasks/create-task.html?id=${taskId}`;
};

window.viewTaskDetails = function(taskId) {
    window.location.href = `../tasks/task-details.html?id=${taskId}`;
};

window.deleteTask = async function(taskId) {
    const confirmed = await utils.confirmDialog('Are you sure you want to delete this task?', 'Delete Task');
    
    if (confirmed) {
        try {
            await db.collection('tasks').doc(taskId).delete();
            showNotification('Task deleted successfully', 'success');
        } catch (error) {
            console.error('Error deleting task:', error);
            showNotification('Failed to delete task', 'error');
        }
    }
};

function showNotification(message, type = 'info') {
    // Use the showNotification function from main.js
    if (window.showNotification) {
        window.showNotification(type.charAt(0).toUpperCase() + type.slice(1), message, type);
    } else {
        alert(message);
    }
}