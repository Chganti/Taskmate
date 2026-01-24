// Authentication JavaScript for login and signup pages

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is already logged in
    auth.onAuthStateChanged((user) => {
        if (user) {
            // If user is already logged in, redirect to dashboard
            window.location.href = '../dashboard/dashboard.html';
        }
    });

    // Initialize login page if exists
    if (document.getElementById('loginForm')) {
        initializeLoginPage();
    }

    // Initialize signup page if exists
    if (document.getElementById('signupForm')) {
        initializeSignupPage();
    }
});

function initializeLoginPage() {
    const loginForm = document.getElementById('loginForm');
    const googleSignIn = document.getElementById('googleSignIn');
    const loginBtn = document.getElementById('loginBtn');
    const loginText = document.getElementById('loginText');
    const loginSpinner = document.getElementById('loginSpinner');

    // Handle form login
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        // Validate inputs
        if (!email || !password) {
            showError('Please fill in all fields');
            return;
        }
        
        // Show loading state
        loginBtn.disabled = true;
        loginText.textContent = 'Signing in...';
        loginSpinner.classList.remove('hidden');
        
        try {
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            console.log('User logged in:', userCredential.user);
            
            // Show success message
            showSuccess('Login successful! Redirecting...');
            
            // Redirect to dashboard after 1 second
            setTimeout(() => {
                window.location.href = '../dashboard/dashboard.html';
            }, 1000);
            
        } catch (error) {
            console.error('Login error:', error);
            
            // Reset loading state
            loginBtn.disabled = false;
            loginText.textContent = 'Sign in';
            loginSpinner.classList.add('hidden');
            
            // Show appropriate error message
            let errorMessage = 'Login failed. Please try again.';
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'No account found with this email.';
                    break;
                case 'auth/wrong-password':
                    errorMessage = 'Incorrect password. Please try again.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                case 'auth/user-disabled':
                    errorMessage = 'This account has been disabled.';
                    break;
                case 'auth/too-many-requests':
                    errorMessage = 'Too many login attempts. Please try again later.';
                    break;
            }
            showError(errorMessage);
        }
    });

    // Handle Google Sign In
    googleSignIn.addEventListener('click', async function() {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            const result = await auth.signInWithPopup(provider);
            
            // Check if user exists in Firestore
            const userDoc = await db.collection('users').doc(result.user.uid).get();
            
            if (!userDoc.exists) {
                // Create user profile
                await db.collection('users').doc(result.user.uid).set({
                    email: result.user.email,
                    name: result.user.displayName,
                    photoURL: result.user.photoURL,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
            
            // Show success message
            showSuccess('Login successful! Redirecting...');
            
            // Redirect to dashboard after 1 second
            setTimeout(() => {
                window.location.href = '../dashboard/dashboard.html';
            }, 1000);
            
        } catch (error) {
            console.error('Google sign-in error:', error);
            showError('Google sign-in failed. Please try again.');
        }
    });
}

function initializeSignupPage() {
    const signupForm = document.getElementById('signupForm');
    const googleSignUp = document.getElementById('googleSignUp');
    const signupBtn = document.getElementById('signupBtn');
    const signupText = document.getElementById('signupText');
    const signupSpinner = document.getElementById('signupSpinner');

    // Handle form signup
    signupForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const terms = document.getElementById('terms').checked;
        
        // Validation
        if (!name || !email || !password || !confirmPassword) {
            showError('Please fill in all fields');
            return;
        }
        
        if (!terms) {
            showError('Please accept the terms and conditions');
            return;
        }
        
        if (password !== confirmPassword) {
            showError("Passwords don't match");
            return;
        }
        
        if (password.length < 8) {
            showError("Password must be at least 8 characters long");
            return;
        }
        
        // Show loading state
        signupBtn.disabled = true;
        signupText.textContent = 'Creating account...';
        signupSpinner.classList.remove('hidden');
        
        try {
            // Create user in Firebase Auth
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Update user profile with name
            await user.updateProfile({
                displayName: name
            });
            
            // Create user profile in Firestore
            await db.collection('users').doc(user.uid).set({
                name: name,
                email: email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            // Send email verification
            await user.sendEmailVerification({
                url: window.location.origin + '/dashboard/dashboard.html'
            });
            
            // Show success message
            showSuccess('Account created successfully! Please check your email for verification.');
            
            // Reset form
            signupForm.reset();
            
            // Reset loading state
            signupBtn.disabled = false;
            signupText.textContent = 'Create Account';
            signupSpinner.classList.add('hidden');
            
            // Redirect to dashboard after 3 seconds
            setTimeout(() => {
                window.location.href = '../dashboard/dashboard.html';
            }, 3000);
            
        } catch (error) {
            console.error('Signup error:', error);
            
            // Reset loading state
            signupBtn.disabled = false;
            signupText.textContent = 'Create Account';
            signupSpinner.classList.add('hidden');
            
            // Show appropriate error message
            let errorMessage = 'Signup failed. Please try again.';
            switch (error.code) {
                case 'auth/email-already-in-use':
                    errorMessage = 'Email already in use. Please use a different email.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                case 'auth/weak-password':
                    errorMessage = 'Password is too weak. Please use a stronger password.';
                    break;
                case 'auth/operation-not-allowed':
                    errorMessage = 'Email/password accounts are not enabled.';
                    break;
            }
            showError(errorMessage);
        }
    });

    // Handle Google Sign Up
    googleSignUp.addEventListener('click', async function() {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            const result = await auth.signInWithPopup(provider);
            
            // Create user profile in Firestore if it doesn't exist
            const userDoc = await db.collection('users').doc(result.user.uid).get();
            
            if (!userDoc.exists) {
                await db.collection('users').doc(result.user.uid).set({
                    email: result.user.email,
                    name: result.user.displayName,
                    photoURL: result.user.photoURL,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
            
            // Show success message
            showSuccess('Account created successfully! Redirecting...');
            
            // Redirect to dashboard after 1 second
            setTimeout(() => {
                window.location.href = '../dashboard/dashboard.html';
            }, 1000);
            
        } catch (error) {
            console.error('Google sign-up error:', error);
            showError('Google sign-up failed. Please try again.');
        }
    });
}

// Utility functions for showing messages
function showError(message) {
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    
    if (errorMessage && errorText) {
        errorText.textContent = message;
        errorMessage.classList.remove('hidden');
        
        setTimeout(() => {
            errorMessage.classList.add('hidden');
        }, 5000);
    } else {
        alert(message);
    }
}

function showSuccess(message) {
    const successMessage = document.getElementById('successMessage');
    const successText = document.getElementById('successText');
    
    if (successMessage && successText) {
        successText.textContent = message;
        successMessage.classList.remove('hidden');
        
        setTimeout(() => {
            successMessage.classList.add('hidden');
        }, 5000);
    } else {
        alert(message);
    }
}

function showForgotPassword() {
    const email = prompt('Please enter your email address to reset your password:');
    if (email) {
        auth.sendPasswordResetEmail(email)
            .then(() => {
                alert('Password reset email sent! Please check your inbox.');
            })
            .catch((error) => {
                console.error('Password reset error:', error);
                alert('Failed to send reset email. Please try again.');
            });
    }
}