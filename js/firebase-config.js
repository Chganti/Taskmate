// Firebase Configuration and Initialization

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCtPSi0yNN4bkZ8A_yfjgIfoSCdvWSyJUE",
  authDomain: "task-mate-dada6.firebaseapp.com",
  projectId: "task-mate-dada6",
  storageBucket: "task-mate-dada6.firebasestorage.app",
  messagingSenderId: "920031950158",
  appId: "1:920031950158:web:c7df6ff1d5ea21c5fc9a1f"
};

// Check if Firebase is already initialized
let app;
let auth;
let db;

try {
    // Initialize Firebase only once
    if (!firebase.apps.length) {
        app = firebase.initializeApp(firebaseConfig);
        console.log("Firebase initialized successfully");
    } else {
        app = firebase.app(); // Use existing app
        console.log("Using existing Firebase app");
    }
    
    // Initialize services
    auth = firebase.auth();
    db = firebase.firestore();
    
    // Configure Firestore settings with merge: true to avoid override warnings
    if (db) {
        db.settings({
            merge: true, // This prevents the override warning
            cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED
        });
        
        // Enable offline persistence
        db.enablePersistence()
            .then(() => {
                console.log("Firestore offline persistence enabled");
            })
            .catch((err) => {
                if (err.code === 'failed-precondition') {
                    console.warn("Multiple tabs open, persistence can only be enabled in one tab at a time.");
                } else if (err.code === 'unimplemented') {
                    console.warn("The current browser doesn't support persistence.");
                }
            });
    }
    
    console.log("Firebase services initialized successfully");
    
} catch (error) {
    console.error("Error initializing Firebase:", error);
}

// Export for use in other files
window.auth = auth;
window.db = db;
window.firebase = firebase;

// Helper function to get current user
window.getCurrentUser = function() {
    return new Promise((resolve, reject) => {
        if (!auth) {
            reject(new Error('Firebase Auth not initialized'));
            return;
        }
        
        const unsubscribe = auth.onAuthStateChanged(user => {
            unsubscribe();
            resolve(user);
        }, reject);
    });
};

// Helper function to check authentication
window.checkAuth = function() {
    return new Promise((resolve, reject) => {
        if (!auth) {
            reject(new Error('Firebase Auth not initialized'));
            return;
        }
        
        const unsubscribe = auth.onAuthStateChanged(user => {
            unsubscribe();
            if (user) {
                resolve(user);
            } else {
                reject(new Error('User not authenticated'));
            }
        }, reject);
    });
};

// Initialize auth state listener
if (auth) {
    auth.onAuthStateChanged((user) => {
        if (user) {
            console.log('User is signed in:', user.email);
            
            // Update user status in Firestore if db is available
            if (db) {
                try {
                    const userRef = db.collection('users').doc(user.uid);
                    
                    // Check if user document exists
                    userRef.get().then(doc => {
                        if (doc.exists) {
                            // Update existing user
                            userRef.update({
                                lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                                isOnline: true,
                                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                            }).catch(error => {
                                console.log("Note: Could not update user status:", error.message);
                            });
                        } else {
                            // Create new user document
                            userRef.set({
                                email: user.email,
                                name: user.displayName || user.email,
                                photoURL: user.photoURL || null,
                                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                                lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                                isOnline: true,
                                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                            }).catch(error => {
                                console.log("Note: Could not create user document:", error.message);
                            });
                        }
                    }).catch(error => {
                        console.log("Note: Could not access user document:", error.message);
                    });
                } catch (error) {
                    console.log("Note: Error in auth state listener:", error.message);
                }
            }
        } else {
            console.log('User is signed out');
        }
    });
}

// Handle user going offline
if (window.addEventListener) {
    window.addEventListener('beforeunload', () => {
        const user = auth ? auth.currentUser : null;
        if (user && db) {
            try {
                db.collection('users').doc(user.uid).update({
                    isOnline: false,
                    lastSeen: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(error => {
                    // Silently fail - user might be offline
                    console.log("Note: Could not update offline status:", error.message);
                });
            } catch (error) {
                console.log("Note: Error updating offline status:", error.message);
            }
        }
    });
}

// Add error handler for Firebase initialization
window.addEventListener('error', function(event) {
    if (event.message.includes('firebase') || event.message.includes('Firebase')) {
        console.error('Firebase error:', event.error);
    }
});

// Function to test Firebase connection
window.testFirebaseConnection = async function() {
    try {
        if (!auth || !db) {
            return { success: false, message: 'Firebase not initialized' };
        }
        
        // Test auth
        const user = auth.currentUser;
        
        // Test Firestore by making a simple read
        const testDoc = await db.collection('test').doc('connection').get();
        
        return { 
            success: true, 
            message: 'Firebase connected successfully',
            user: user ? user.email : 'No user logged in',
            firestore: testDoc.exists ? 'Connected' : 'No test document'
        };
    } catch (error) {
        return { 
            success: false, 
            message: 'Firebase connection failed',
            error: error.message 
        };
    }
};

// Initialize with error handling
window.initializeFirebase = function() {
    try {
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }
        
        // Re-initialize services if needed
        if (!auth) auth = firebase.auth();
        if (!db) db = firebase.firestore();
        
        window.auth = auth;
        window.db = db;
        
        return { success: true, message: 'Firebase initialized' };
    } catch (error) {
        return { success: false, message: error.message };
    }
};

// Call initialization on load
document.addEventListener('DOMContentLoaded', function() {
    if (typeof firebase !== 'undefined' && firebase.initializeApp) {
        const result = window.initializeFirebase();
        if (!result.success) {
            console.error('Firebase initialization failed:', result.message);
        }
    }
});