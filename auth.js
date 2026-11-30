// =====================================
// VOLROT LOGIN & SIGNUP SYSTEM
// DEMO VERSION - LOCAL STORAGE
// =====================================

const USERS_KEY = "volrotUsers";
const CURRENT_USER_KEY = "volrotCurrentUser";

// Get registered users
function getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}

// Save users
function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Show message
function showMessage(id, message, color) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = message;
        element.style.color = color;
        element.style.marginTop = "15px";
        element.style.textAlign = "center";
    }
}


// =====================================
// SIGNUP SYSTEM
// =====================================

const signupForm = document.getElementById("signupForm");

if (signupForm) {

    signupForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const name = document.getElementById("signupName").value.trim();
        const email = document.getElementById("signupEmail").value.trim().toLowerCase();
        const phone = document.getElementById("signupPhone").value.trim();
        const password = document.getElementById("signupPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        // Validate mobile number
        if (!/^[0-9]{10}$/.test(phone)) {
            showMessage("signupMessage", "Enter a valid 10-digit mobile number.", "#ff6464");
            return;
        }

        // Check password
        if (password.length < 6) {
            showMessage("signupMessage", "Password must be at least 6 characters.", "#ff6464");
            return;
        }

        // Confirm password
        if (password !== confirmPassword) {
            showMessage("signupMessage", "Passwords do not match!", "#ff6464");
            return;
        }

        const users = getUsers();

        // Check existing email
        const existingUser = users.find(user => user.email === email);

        if (existingUser) {
            showMessage("signupMessage", "This email is already registered. Please login.", "#ff6464");
            return;
        }

        // Create new account
        const newUser = {
            id: Date.now(),
            name: name,
            email: email,
            phone: phone,
            password: password,
            createdAt: new Date().toLocaleString()
        };

        users.push(newUser);

        saveUsers(users);

        showMessage("signupMessage", "Account created successfully! Redirecting to login...", "#b6ff3b");

        signupForm.reset();

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1500);

    });

}


// =====================================
// LOGIN SYSTEM
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const password = document.getElementById("loginPassword").value;

        const users = getUsers();

        // Find user
        const user = users.find(
            item => item.email === email && item.password === password
        );

        if (!user) {
            showMessage("loginMessage", "Incorrect email or password!", "#ff6464");
            return;
        }

        // Save current login
        const currentUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone
        };

        localStorage.setItem(
            CURRENT_USER_KEY,
            JSON.stringify(currentUser)
        );

        showMessage("loginMessage", "Login successful! Welcome to VOLROT.", "#b6ff3b");

        setTimeout(() => {
            window.location.href = "user-dashboard.html";
        }, 1000);

    });

}
