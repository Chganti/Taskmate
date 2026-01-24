// Tasks Management JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the create task page
    if (document.getElementById('taskForm')) {
        initializeCreateTaskPage();
    }
});

async function initializeCreateTaskPage() {
    const taskForm = document.getElementById('taskForm');
    const addTagBtn = document.getElementById('addTagBtn');
    const newTagInput = document.getElementById('newTag');
    const tagsContainer = document.getElementById('tagsContainer');
    const pageTitle = document.getElementById('pageTitle');
    const submitBtn = document.getElementById('submitBtn');
    
    let taskTags = [];
    let isEditMode = false;
    let editTaskId = null;

    // Check authentication
    auth.onAuthStateChanged(async (user) => {
        if (!user) {
            window.location.href = '../auth/login.html';
            return;
        }

        // Load user data
        await loadUserData(user);
        
        // Check if we're in edit mode
        const urlParams = new URLSearchParams(window.location.search);
        editTaskId = urlParams.get('id');
        
        if (editTaskId) {
            isEditMode = true;
            pageTitle.textContent = 'Edit Task';
            submitBtn.textContent = 'Update Task';
            await loadTaskForEditing(editTaskId, user.uid);
        }

        // Load team members for assignment
        await loadTeamMembers(user.uid);
    });

    // Handle tag addition
    addTagBtn.addEventListener('click', function() {
        const tag = newTagInput.value.trim();
        if (tag && !taskTags.includes(tag)) {
            taskTags.push(tag);
            renderTags();
            newTagInput.value = '';
            newTagInput.focus();
        }
    });

    newTagInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTagBtn.click();
        }
    });

    // Handle form submission
    taskForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const user = auth.currentUser;
        if (!user) return;

        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const priority = document.getElementById('taskPriority').value;
        const status = document.getElementById('taskStatus').value;
        const dueDate = document.getElementById('dueDate').value;
        const assignTo = document.getElementById('assignTo').value;

        // Validation
        if (!title) {
            showMessage('Please enter a task title', 'error');
            return;
        }

        // Prepare task data
        const taskData = {
            title: title,
            description: description,
            priority: priority,
            status: status,
            tags: taskTags,
            userId: user.uid,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        // Add due date if provided
        if (dueDate) {
            taskData.dueDate = new Date(dueDate);
        }

        // Add assignee if provided
        if (assignTo) {
            taskData.assignTo = assignTo;
        }

        try {
            if (isEditMode) {
                // Update existing task
                await db.collection('tasks').doc(editTaskId).update(taskData);
                showMessage('Task updated successfully!', 'success');
                
                // Redirect after success
                setTimeout(() => {
                    window.location.href = '../dashboard/dashboard.html';
                }, 1500);
            } else {
                // Add createdAt for new tasks
                taskData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
                
                // Create new task
                await db.collection('tasks').add(taskData);
                showMessage('Task created successfully!', 'success');
                
                // Reset form
                taskForm.reset();
                taskTags = [];
                renderTags();
                
                // Clear form and focus on title
                document.getElementById('taskTitle').value = '';
                document.getElementById('taskDescription').value = '';
                document.getElementById('taskTitle').focus();
            }

        } catch (error) {
            console.error('Error saving task:', error);
            showMessage('Failed to save task. Please try again.', 'error');
        }
    });

    function renderTags() {
        tagsContainer.innerHTML = '';
        taskTags.forEach(tag => {
            const tagElement = document.createElement('div');
            tagElement.className = 'inline-flex items-center bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm';
            tagElement.innerHTML = `
                ${tag}
                <button type="button" onclick="removeTag('${tag}')" class="ml-2 text-blue-600 hover:text-blue-800">
                    <i class="fas fa-times"></i>
                </button>
            `;
            tagsContainer.appendChild(tagElement);
        });
    }

    window.removeTag = function(tag) {
        taskTags = taskTags.filter(t => t !== tag);
        renderTags();
    };

    async function loadUserData(user) {
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            if (userDoc.exists) {
                const userData = userDoc.data();
                document.getElementById('userName').textContent = userData.name || user.email;
            }
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    async function loadTaskForEditing(taskId, userId) {
        try {
            const taskDoc = await db.collection('tasks').doc(taskId).get();
            
            if (!taskDoc.exists) {
                showMessage('Task not found', 'error');
                setTimeout(() => {
                    window.location.href = '../dashboard/dashboard.html';
                }, 2000);
                return;
            }

            const task = taskDoc.data();
            
            // Verify ownership
            if (task.userId !== userId) {
                showMessage('You do not have permission to edit this task', 'error');
                setTimeout(() => {
                    window.location.href = '../dashboard/dashboard.html';
                }, 2000);
                return;
            }

            // Populate form fields
            document.getElementById('taskTitle').value = task.title || '';
            document.getElementById('taskDescription').value = task.description || '';
            document.getElementById('taskPriority').value = task.priority || 'medium';
            document.getElementById('taskStatus').value = task.status || 'pending';
            
            if (task.dueDate) {
                const dueDate = new Date(task.dueDate.seconds * 1000);
                document.getElementById('dueDate').value = dueDate.toISOString().split('T')[0];
            }
            
            if (task.assignTo) {
                document.getElementById('assignTo').value = task.assignTo;
            }
            
            if (task.tags && Array.isArray(task.tags)) {
                taskTags = task.tags;
                renderTags();
            }

        } catch (error) {
            console.error('Error loading task for editing:', error);
            showMessage('Failed to load task', 'error');
        }
    }

    async function loadTeamMembers(userId) {
        try {
            // In a real app, you would load team members from the teams collection
            // For now, we'll load all users (except the current user)
            const usersSnapshot = await db.collection('users').get();
            const assignToSelect = document.getElementById('assignTo');
            
            usersSnapshot.forEach(doc => {
                if (doc.id !== userId) { // Don't show current user
                    const member = doc.data();
                    const option = document.createElement('option');
                    option.value = doc.id;
                    option.textContent = member.name || member.email || 'Unknown User';
                    assignToSelect.appendChild(option);
                }
            });

        } catch (error) {
            console.error('Error loading team members:', error);
        }
    }

    function showMessage(message, type) {
        const container = document.getElementById('messageContainer');
        const icon = document.getElementById('messageIcon');
        const text = document.getElementById('messageText');
        
        container.className = `mt-4 p-4 rounded-lg flex items-center ${
            type === 'success' ? 'bg-green-50 border border-green-200' : 
            type === 'error' ? 'bg-red-50 border border-red-200' :
            'bg-blue-50 border border-blue-200'
        }`;
        
        icon.className = `fas ${
            type === 'success' ? 'fa-check-circle text-green-500' : 
            type === 'error' ? 'fa-exclamation-circle text-red-500' :
            'fa-info-circle text-blue-500'
        }`;
        
        text.className = type === 'success' ? 'text-green-600' : 
                        type === 'error' ? 'text-red-600' : 'text-blue-600';
        text.textContent = message;
        
        container.classList.remove('hidden');
        
        setTimeout(() => {
            container.classList.add('hidden');
        }, 5000);
    }
}