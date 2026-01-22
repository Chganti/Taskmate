// Team Management JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    auth.onAuthStateChanged(async (user) => {
        if (!user) {
            window.location.href = '../auth/login.html';
            return;
        }

        // Load user data
        await loadUserData(user);
        
        // Load team data
        await loadTeamData(user.uid);
        
        // Load team members
        await loadTeamMembers(user.uid);
        
        // Load team tasks
        await loadTeamTasks(user.uid);
    });
});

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

async function loadTeamData(userId) {
    try {
        // For now, we'll simulate team data
        // In a real app, you would load teams from Firestore
        updateTeamStats(5, 12, 3);
        
        // Load pending invitations
        await loadPendingInvitations(userId);
        
    } catch (error) {
        console.error('Error loading team data:', error);
    }
}

function updateTeamStats(membersCount, activeTasksCount, completedTodayCount) {
    document.getElementById('teamMembersCount').textContent = membersCount;
    document.getElementById('activeTasksCount').textContent = activeTasksCount;
    document.getElementById('completedTodayCount').textContent = completedTodayCount;
}

async function loadTeamMembers(userId) {
    try {
        // Load all users (for demo purposes)
        const usersSnapshot = await db.collection('users').limit(10).get();
        const teamMembersList = document.getElementById('teamMembersList');
        
        if (usersSnapshot.empty) {
            showEmptyTeamMembers();
            return;
        }
        
        teamMembersList.innerHTML = '';
        
        usersSnapshot.forEach(doc => {
            const member = doc.data();
            const memberId = doc.id;
            
            // Don't show current user in the team list
            if (memberId === userId) return;
            
            const memberElement = createTeamMemberElement(member, memberId);
            teamMembersList.appendChild(memberElement);
        });
        
    } catch (error) {
        console.error('Error loading team members:', error);
        showEmptyTeamMembers();
    }
}

function createTeamMemberElement(member, memberId) {
    const memberElement = document.createElement('div');
    memberElement.className = 'team-member-card';
    
    // Create avatar
    let avatarHTML = '';
    if (member.photoURL) {
        avatarHTML = `
            <div class="team-member-avatar">
                <img src="${member.photoURL}" alt="${member.name}">
            </div>
        `;
    } else {
        const initials = utils.getInitials(member.name || member.email);
        const color = utils.stringToColor(member.name || member.email);
        avatarHTML = `
            <div class="team-member-avatar initials" style="background-color: ${color}">
                ${initials}
            </div>
        `;
    }
    
    // Determine role (for demo purposes)
    const roles = ['member', 'admin', 'manager'];
    const role = roles[Math.floor(Math.random() * roles.length)];
    const roleClass = `role-${role}`;
    
    memberElement.innerHTML = `
        ${avatarHTML}
        <div class="team-member-info">
            <div class="team-member-name">${member.name || 'Unknown User'}</div>
            <div class="team-member-email">${member.email || 'No email'}</div>
            <span class="team-member-role ${roleClass}">${role.charAt(0).toUpperCase() + role.slice(1)}</span>
        </div>
        <div class="team-member-actions">
            <button class="team-member-action-btn" title="Message" onclick="messageTeamMember('${memberId}')">
                <i class="fas fa-envelope"></i>
            </button>
            <button class="team-member-action-btn" title="Remove" onclick="removeTeamMember('${memberId}')">
                <i class="fas fa-user-minus"></i>
            </button>
        </div>
    `;
    
    return memberElement;
}

function showEmptyTeamMembers() {
    const teamMembersList = document.getElementById('teamMembersList');
    teamMembersList.innerHTML = `
        <div class="text-center py-8 text-gray-500">
            <i class="fas fa-users text-3xl mb-2"></i>
            <p>No team members yet. Invite someone to get started!</p>
        </div>
    `;
}

async function loadPendingInvitations(userId) {
    try {
        // For demo purposes, we'll simulate pending invitations
        const invitations = [
            { email: 'john.doe@example.com', status: 'pending', sentAt: new Date() },
            { email: 'jane.smith@example.com', status: 'accepted', sentAt: new Date() }
        ];
        
        const invitationsContainer = document.getElementById('pendingInvitations');
        
        if (invitations.length === 0) {
            invitationsContainer.innerHTML = '<p class="text-gray-500 text-center py-4">No pending invitations</p>';
            return;
        }
        
        invitationsContainer.innerHTML = invitations.map(invite => `
            <div class="invitation-item">
                <div class="invitation-header">
                    <div class="invitation-email">${invite.email}</div>
                    <div class="invitation-status">${invite.status}</div>
                </div>
                <p class="text-sm text-gray-600">Sent ${utils.formatDate(invite.sentAt, 'relative')}</p>
                ${invite.status === 'pending' ? `
                    <div class="invitation-actions">
                        <button class="btn btn-sm btn-secondary" onclick="cancelInvitation('${invite.email}')">
                            Cancel
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="resendInvitation('${invite.email}')">
                            Resend
                        </button>
                    </div>
                ` : ''}
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading invitations:', error);
    }
}

async function loadTeamTasks(userId) {
    try {
        // Load tasks assigned to team members
        const tasksSnapshot = await db.collection('tasks')
            .where('userId', '==', userId)
            .where('assignTo', '!=', null)
            .limit(5)
            .get();
        
        const teamTasksContainer = document.getElementById('teamTasks');
        
        if (tasksSnapshot.empty) {
            showEmptyTeamTasks();
            return;
        }
        
        teamTasksContainer.innerHTML = '';
        
        for (const doc of tasksSnapshot.docs) {
            const task = doc.data();
            const taskId = doc.id;
            
            // Get assignee info
            let assigneeInfo = null;
            if (task.assignTo) {
                const assigneeDoc = await db.collection('users').doc(task.assignTo).get();
                if (assigneeDoc.exists) {
                    assigneeInfo = assigneeDoc.data();
                }
            }
            
            const taskElement = createTeamTaskElement(task, taskId, assigneeInfo);
            teamTasksContainer.appendChild(taskElement);
        }
        
    } catch (error) {
        console.error('Error loading team tasks:', error);
        showEmptyTeamTasks();
    }
}

function createTeamTaskElement(task, taskId, assigneeInfo) {
    const taskElement = document.createElement('div');
    taskElement.className = 'team-task-item';
    
    // Priority indicator
    const priorityColor = {
        'high': '#ef4444',
        'medium': '#f59e0b',
        'low': '#10b981'
    }[task.priority] || '#9ca3af';
    
    // Assignee avatar
    let assigneeAvatar = '';
    if (assigneeInfo) {
        if (assigneeInfo.photoURL) {
            assigneeAvatar = `
                <div class="assignee-avatar">
                    <img src="${assigneeInfo.photoURL}" alt="${assigneeInfo.name}">
                </div>
            `;
        } else {
            const initials = utils.getInitials(assigneeInfo.name || assigneeInfo.email);
            const color = utils.stringToColor(assigneeInfo.name || assigneeInfo.email);
            assigneeAvatar = `
                <div class="assignee-avatar initials" style="background-color: ${color}">
                    ${initials}
                </div>
            `;
        }
    }
    
    taskElement.innerHTML = `
        <div style="width: 4px; height: 40px; background-color: ${priorityColor}; border-radius: 2px;"></div>
        <div class="team-task-info">
            <div class="team-task-title">${task.title || 'Untitled Task'}</div>
            <div class="team-task-meta">
                <div class="team-task-assignee">
                    ${assigneeAvatar}
                    <span>${assigneeInfo ? assigneeInfo.name || assigneeInfo.email : 'Unassigned'}</span>
                </div>
                <div class="team-task-status">
                    <span class="status-badge ${utils.getStatusClass(task.status)}">
                        ${utils.getStatusLabel(task.status)}
                    </span>
                </div>
            </div>
        </div>
        <button class="btn btn-sm btn-outline" onclick="viewTask('${taskId}')">
            View
        </button>
    `;
    
    return taskElement;
}

function showEmptyTeamTasks() {
    const teamTasksContainer = document.getElementById('teamTasks');
    teamTasksContainer.innerHTML = `
        <div class="text-center py-8 text-gray-500">
            <i class="fas fa-tasks text-3xl mb-2"></i>
            <p>No team tasks yet. Assign tasks to team members to see them here.</p>
        </div>
    `;
}

// Modal Functions
function showInviteModal() {
    document.getElementById('inviteModal').classList.remove('hidden');
}

function hideInviteModal() {
    document.getElementById('inviteModal').classList.add('hidden');
}

async function sendInvitation() {
    const email = document.getElementById('inviteEmail').value.trim();
    const role = document.getElementById('inviteRole').value;
    const message = document.getElementById('inviteMessage').value.trim();
    
    if (!email) {
        showMessage('Please enter an email address', 'error');
        return;
    }
    
    if (!utils.isValidEmail(email)) {
        showMessage('Please enter a valid email address', 'error');
        return;
    }
    
    try {
        // For demo purposes, we'll simulate sending an invitation
        showMessage(`Invitation sent to ${email}`, 'success');
        hideInviteModal();
        
        // Reset form
        document.getElementById('inviteForm').reset();
        
        // Refresh invitations list
        const user = auth.currentUser;
        if (user) {
            await loadPendingInvitations(user.uid);
        }
        
    } catch (error) {
        console.error('Error sending invitation:', error);
        showMessage('Failed to send invitation', 'error');
    }
}

// Team Actions
function showCreateTeamModal() {
    // For now, show a simple prompt
    const teamName = prompt('Enter team name:');
    if (teamName) {
        showMessage(`Team "${teamName}" created successfully`, 'success');
    }
}

function messageTeamMember(memberId) {
    showMessage('This feature is coming soon!', 'info');
}

async function removeTeamMember(memberId) {
    const confirmed = await utils.confirmDialog(
        'Are you sure you want to remove this team member?',
        'Remove Team Member'
    );
    
    if (confirmed) {
        try {
            // In a real app, you would remove the member from the team
            showMessage('Team member removed successfully', 'success');
            
            // Refresh team members list
            const user = auth.currentUser;
            if (user) {
                await loadTeamMembers(user.uid);
            }
            
        } catch (error) {
            console.error('Error removing team member:', error);
            showMessage('Failed to remove team member', 'error');
        }
    }
}

function cancelInvitation(email) {
    showMessage(`Invitation to ${email} cancelled`, 'info');
}

function resendInvitation(email) {
    showMessage(`Invitation resent to ${email}`, 'success');
}

function viewTask(taskId) {
    window.location.href = `../tasks/task-details.html?id=${taskId}`;
}

function exportTeamData() {
    showMessage('Export feature is coming soon!', 'info');
}

function manageTeamRoles() {
    showMessage('Role management is coming soon!', 'info');
}

function teamSettings() {
    showMessage('Team settings are coming soon!', 'info');
}

function showMessage(message, type) {
    // Create a temporary notification
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 ${
        type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' :
        type === 'error' ? 'bg-red-100 text-red-800 border border-red-200' :
        'bg-blue-100 text-blue-800 border border-blue-200'
    }`;
    notification.innerHTML = `
        <div class="flex items-center">
            <i class="fas ${
                type === 'success' ? 'fa-check-circle' :
                type === 'error' ? 'fa-exclamation-circle' :
                'fa-info-circle'
            } mr-2"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}