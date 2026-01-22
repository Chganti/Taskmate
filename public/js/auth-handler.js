// Authentication Handler - Common authentication functions

// Check authentication state on page load
document.addEventListener('DOMContentLoaded', function() {
    // This function is called on every page that includes this script
    initializeAuth();
});

function initializeAuth() {
    // Listen for auth state changes
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // User is signed in
            await updateUserProfile(user);
            updateUIForLoggedInUser(user);
        } else {
            // User is signed out
            updateUIForLoggedOutUser();
        }
    });
}

async function updateUserProfile(user) {
    try {
        // Get user data from Firestore
        const userDoc = await db.collection('users').doc(user.uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            
            // Store user data in localStorage for quick access
            localStorage.setItem('userData', JSON.stringify({
                uid: user.uid,
                name: userData.name || user.displayName || user.email,
                email: user.email,
                photoURL: userData.photoURL || user.photoURL
            }));
            
            // Update online status
            await db.collection('users').doc(user.uid).update({
                lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                isOnline: true
            });
        } else {
            // Create user document if it doesn't exist
            await db.collection('users').doc(user.uid).set({
                email: user.email,
                name: user.displayName || user.email,
                photoURL: user.photoURL || null,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                isOnline: true
            });
            
            localStorage.setItem('userData', JSON.stringify({
                uid: user.uid,
                name: user.displayName || user.email,
                email: user.email,
                photoURL: user.photoURL
            }));
        }
    } catch (error) {
        console.error('Error updating user profile:', error);
    }
}

function updateUIForLoggedInUser(user) {
    // Update user info in the UI
    const userNameElements = document.querySelectorAll('.user-name, #userName');
    const userEmailElements = document.querySelectorAll('.user-email, #userEmail');
    const userAvatarElements = document.querySelectorAll('.user-avatar, #userAvatar');
    
    // Get user data from localStorage or use Firebase data
    const userData = JSON.parse(localStorage.getItem('userData')) || {
        name: user.displayName || user.email,
        email: user.email,
        photoURL: user.photoURL
    };
    
    // Update name elements
    userNameElements.forEach(element => {
        if (element) {
            element.textContent = userData.name;
            element.title = userData.email;
        }
    });
    
    // Update email elements
    userEmailElements.forEach(element => {
        if (element) {
            element.textContent = userData.email;
        }
    });
    
    // Update avatar elements
    userAvatarElements.forEach(element => {
        if (element) {
            if (userData.photoURL) {
                element.src = userData.photoURL;
                element.alt = userData.name;
            } else {
                // Use initials if no photo
                const initials = userData.name.split(' ').map(n => n[0]).join('').toUpperCase();
                element.textContent = initials;
                element.classList.add('avatar-initials');
            }
        }
    });
}

function updateUIForLoggedOutUser() {
    // Clear user data from localStorage
    localStorage.removeItem('userData');
    
    // If we're on a protected page, redirect to login
    const protectedPages = ['dashboard', 'tasks', 'team'];
    const currentPath = window.location.pathname;
    
    if (protectedPages.some(page => currentPath.includes(page))) {
        window.location.href = '../auth/login.html';
    }
}

// Logout function
window.logout = async function() {
    try {
        const user = auth.currentUser;
        if (user) {
            // Update offline status
            await db.collection('users').doc(user.uid).update({
                isOnline: false,
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            });
        }
        
        // Sign out from Firebase
        await auth.signOut();
        
        // Clear localStorage
        localStorage.clear();
        
        // Redirect to login page
        window.location.href = '../auth/login.html';
        
    } catch (error) {
        console.error('Logout error:', error);
        alert('Logout failed. Please try again.');
    }
};

// Check if user is authenticated (for protected pages)
window.requireAuth = function() {
    return new Promise((resolve, reject) => {
        auth.onAuthStateChanged(user => {
            if (user) {
                resolve(user);
            } else {
                // Redirect to login if not authenticated
                window.location.href = '../auth/login.html';
                reject(new Error('Authentication required'));
            }
        });
    });
};

// Get current user data
window.getCurrentUserData = function() {
    const userData = localStorage.getItem('userData');
    return userData ? JSON.parse(userData) : null;
};

// Update user profile
window.updateUserProfile = async function(updates) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('No user logged in');
        
        // Update in Firebase Auth if needed
        if (updates.displayName || updates.photoURL) {
            await user.updateProfile(updates);
        }
        
        // Update in Firestore
        await db.collection('users').doc(user.uid).update({
            ...updates,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Update localStorage
        const currentData = JSON.parse(localStorage.getItem('userData')) || {};
        localStorage.setItem('userData', JSON.stringify({
            ...currentData,
            ...updates
        }));
        
        // Update UI
        updateUIForLoggedInUser(user);
        
        return true;
    } catch (error) {
        console.error('Error updating user profile:', error);
        throw error;
    }
};