// ========================================
// Authentication Functions
// ========================================

// Check if user is logged in
function checkAuth() {
    const session = getSession();
    if (!session || !session.user) {
        // Redirect to login page if not logged in
        if (!window.location.pathname.includes('login.html')) {
            window.location.href = 'login.html';
        }
        return false;
    }
    // Set global user object for other scripts (sidebar, permissions)
    window.currentUser = session.user;
    return true;
}

// Logout function
function logout() {
    if (confirm('ต้องการออกจากระบบหรือไม่?')) {
        clearSession();
        window.location.href = 'login.html';
    }
}

// Update user display
function updateUserDisplay() {
    const session = getSession();
    if (session && session.user) {
        const userNameEl = document.getElementById('userName');
        const userAvatarEl = document.getElementById('userAvatar');
        const userRoleEl = document.getElementById('userRole');

        if (userNameEl) {
            userNameEl.textContent = session.user.Em_name || 'ผู้ใช้งาน';
        }

        if (userAvatarEl) {
            const name = session.user.Em_name || 'U';
            userAvatarEl.textContent = name.charAt(0).toUpperCase();
        }

        // Update role display (ใช้ระบบใหม่)
        if (userRoleEl && session.user.role) {
            userRoleEl.textContent = session.user.role.role_display_name || session.user.role.role_name || 'พนักงาน';
        }
    }
}

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', function () {
    // Skip auth check on login page
    if (!window.location.pathname.includes('login.html')) {
        if (checkAuth()) {
            updateUserDisplay();
        }
    }
});
