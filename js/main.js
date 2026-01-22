// Main Application JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Initialize application
    initApp();
});

function initApp() {
    // Initialize tooltips
    initTooltips();
    
    // Initialize modals
    initModals();
    
    // Initialize notifications
    initNotifications();
    
    // Initialize theme
    initTheme();
    
    // Initialize form validations
    initFormValidations();
}

function initTooltips() {
    // Initialize Bootstrap tooltips if available
    if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
    
    // Custom tooltip implementation
    document.querySelectorAll('[data-tooltip]').forEach(element => {
        element.addEventListener('mouseenter', function(e) {
            const tooltipText = this.getAttribute('data-tooltip');
            if (tooltipText) {
                showCustomTooltip(e, tooltipText);
            }
        });
        
        element.addEventListener('mouseleave', function() {
            hideCustomTooltip();
        });
    });
}

function showCustomTooltip(event, text) {
    // Remove existing tooltip
    hideCustomTooltip();
    
    // Create tooltip element
    const tooltip = document.createElement('div');
    tooltip.className = 'custom-tooltip';
    tooltip.textContent = text;
    
    // Position tooltip
    tooltip.style.position = 'fixed';
    tooltip.style.left = (event.clientX + 10) + 'px';
    tooltip.style.top = (event.clientY + 10) + 'px';
    tooltip.style.zIndex = '9999';
    
    // Add styles
    tooltip.style.backgroundColor = '#333';
    tooltip.style.color = '#fff';
    tooltip.style.padding = '5px 10px';
    tooltip.style.borderRadius = '4px';
    tooltip.style.fontSize = '12px';
    tooltip.style.maxWidth = '200px';
    tooltip.style.wordWrap = 'break-word';
    
    document.body.appendChild(tooltip);
}

function hideCustomTooltip() {
    const tooltips = document.querySelectorAll('.custom-tooltip');
    tooltips.forEach(tooltip => tooltip.remove());
}

function initModals() {
    // Handle modal triggers
    document.addEventListener('click', function(e) {
        if (e.target.matches('[data-modal-target]')) {
            const modalId = e.target.getAttribute('data-modal-target');
            const modal = document.getElementById(modalId);
            if (modal) {
                showModal(modal);
            }
        }
        
        if (e.target.matches('.modal-close') || e.target.matches('.modal-overlay')) {
            hideModal(e.target.closest('.modal-overlay'));
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const modals = document.querySelectorAll('.modal-overlay.show');
            modals.forEach(modal => hideModal(modal));
        }
    });
}

function showModal(modalElement) {
    modalElement.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function hideModal(modalElement) {
    if (modalElement) {
        modalElement.classList.remove('show');
        document.body.style.overflow = '';
    }
}

function initNotifications() {
    // Check for new notifications if user is logged in
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // Listen for real-time updates on user's tasks
            db.collection('tasks')
                .where('userId', '==', user.uid)
                .where('status', '==', 'pending')
                .where('dueDate', '<=', new Date(Date.now() + 24 * 60 * 60 * 1000)) // Due in next 24 hours
                .onSnapshot((snapshot) => {
                    const changes = snapshot.docChanges();
                    changes.forEach(change => {
                        if (change.type === 'added') {
                            const task = change.doc.data();
                            showNotification('Task Deadline Approaching', `${task.title} is due soon!`);
                        }
                    });
                });
            
            // Listen for task assignments
            db.collection('tasks')
                .where('assignTo', '==', user.uid)
                .onSnapshot((snapshot) => {
                    const changes = snapshot.docChanges();
                    changes.forEach(change => {
                        if (change.type === 'added') {
                            const task = change.doc.data();
                            showNotification('New Task Assigned', `You've been assigned: ${task.title}`);
                        }
                    });
                });
        }
    });
}

function showNotification(title, message, type = 'info', duration = 5000) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    // Set icon based on type
    let icon = 'info-circle';
    switch (type) {
        case 'success':
            icon = 'check-circle';
            break;
        case 'warning':
            icon = 'exclamation-triangle';
            break;
        case 'error':
            icon = 'exclamation-circle';
            break;
    }
    
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${icon} notification-icon"></i>
            <div class="notification-text">
                <div class="notification-title">${title}</div>
                <div class="notification-message">${message}</div>
            </div>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        padding: 16px;
        min-width: 300px;
        max-width: 400px;
        z-index: 9999;
        animation: slideInRight 0.3s ease-out;
    `;
    
    // Add type-specific styles
    const borderColors = {
        info: '#3b82f6',
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444'
    };
    
    notification.style.borderLeft = `4px solid ${borderColors[type]}`;
    
    // Add content styles
    const content = notification.querySelector('.notification-content');
    content.style.display = 'flex';
    content.style.alignItems = 'flex-start';
    content.style.gap = '12px';
    
    // Add icon styles
    const iconEl = notification.querySelector('.notification-icon');
    iconEl.style.color = borderColors[type];
    iconEl.style.fontSize = '20px';
    iconEl.style.marginTop = '2px';
    
    // Add text styles
    const textEl = notification.querySelector('.notification-text');
    textEl.style.flex = '1';
    
    const titleEl = notification.querySelector('.notification-title');
    titleEl.style.fontWeight = '600';
    titleEl.style.marginBottom = '4px';
    titleEl.style.color = '#1f2937';
    
    const messageEl = notification.querySelector('.notification-message');
    messageEl.style.fontSize = '14px';
    messageEl.style.color = '#6b7280';
    
    // Add close button styles
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.style.background = 'none';
    closeBtn.style.border = 'none';
    closeBtn.style.color = '#9ca3af';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.padding = '4px';
    closeBtn.style.borderRadius = '4px';
    closeBtn.style.marginLeft = '4px';
    
    closeBtn.addEventListener('click', () => {
        notification.remove();
    });
    
    closeBtn.addEventListener('mouseenter', () => {
        closeBtn.style.background = '#f3f4f6';
    });
    
    closeBtn.addEventListener('mouseleave', () => {
        closeBtn.style.background = 'none';
    });
    
    // Add to document
    document.body.appendChild(notification);
    
    // Auto remove after duration
    if (duration > 0) {
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease-out';
                setTimeout(() => notification.remove(), 300);
            }
        }, duration);
    }
    
    // Add animation keyframes
    if (!document.querySelector('#notification-animations')) {
        const style = document.createElement('style');
        style.id = 'notification-animations';
        style.textContent = `
            @keyframes slideInRight {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            
            @keyframes slideOutRight {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

function initTheme() {
    // Check for saved theme or prefer color scheme
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.documentElement.classList.add('dark');
    }
    
    // Theme toggle functionality
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
}

function toggleTheme() {
    const html = document.documentElement;
    const isDark = html.classList.contains('dark');
    
    if (isDark) {
        html.classList.remove('dark');
        localStorage.setItem('theme', 'light');
    } else {
        html.classList.add('dark');
        localStorage.setItem('theme', 'dark');
    }
}

function initFormValidations() {
    // Add real-time validation to forms
    document.querySelectorAll('form[needs-validation]').forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!this.checkValidity()) {
                e.preventDefault();
                e.stopPropagation();
            }
            
            this.classList.add('was-validated');
        });
        
        // Real-time validation
        form.querySelectorAll('input, select, textarea').forEach(input => {
            input.addEventListener('input', function() {
                validateField(this);
            });
            
            input.addEventListener('blur', function() {
                validateField(this);
            });
        });
    });
}

function validateField(field) {
    const isValid = field.checkValidity();
    const errorElement = field.nextElementSibling;
    
    if (errorElement && errorElement.classList.contains('invalid-feedback')) {
        if (!isValid) {
            field.classList.add('is-invalid');
            field.classList.remove('is-valid');
            errorElement.style.display = 'block';
            errorElement.textContent = field.validationMessage || 'Invalid input';
        } else {
            field.classList.remove('is-invalid');
            field.classList.add('is-valid');
            errorElement.style.display = 'none';
        }
    }
}

// Utility function to format dates
window.formatDate = function(date, format = 'short') {
    if (!date) return '';
    
    const d = date.toDate ? date.toDate() : new Date(date);
    
    switch (format) {
        case 'short':
            return d.toLocaleDateString();
        case 'long':
            return d.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        case 'time':
            return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        case 'relative':
            const now = new Date();
            const diff = now - d;
            const minutes = Math.floor(diff / 60000);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);
            
            if (minutes < 1) return 'Just now';
            if (minutes < 60) return `${minutes}m ago`;
            if (hours < 24) return `${hours}h ago`;
            if (days < 7) return `${days}d ago`;
            return d.toLocaleDateString();
        default:
            return d.toLocaleDateString();
    }
};

// Utility function to debounce
window.debounce = function(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Export showNotification for global use
window.showNotification = showNotification;