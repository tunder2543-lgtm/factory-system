// ========================================
// Supabase Configuration
// ========================================
const SUPABASE_CONFIG = {
    url: 'https://ouogatowlspiundqvwhb.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91b2dhdG93bHNwaXVuZHF2d2hiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkzOTg1MTgsImV4cCI6MjA4NDk3NDUxOH0.cAVuL-xsBoeHo2eOk003-ZbAoN_Pd68YlElvJnECSEw',
    tableName: 'login_users'
};

// Supabase client initialization
let supabaseClient = null;

// Initialize Supabase
function initializeSupabase() {
    if (typeof supabase !== 'undefined') {
        supabaseClient = supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
        console.log('✅ Supabase initialized successfully');
        return true;
    } else {
        console.warn('⚠️ Supabase library not loaded');
        return false;
    }
}

// Initialize on load
initializeSupabase();

// ========================================
// Utility Functions
// ========================================

// Password hashing
async function hashPassword(password) {
    try {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    } catch (error) {
        console.error('Error hashing password:', error);
        return null;
    }
}

// Get current session
function getSession() {
    const sessionData = localStorage.getItem('userSession');
    if (sessionData) {
        try {
            return JSON.parse(sessionData);
        } catch (e) {
            console.error('Error parsing session:', e);
            return null;
        }
    }
    return null;
}

// Save session
function saveSession(userData) {
    localStorage.setItem('userSession', JSON.stringify(userData));
}

// Clear session
function clearSession() {
    localStorage.removeItem('userSession');
}

// Navigate helper
function navigateTo(url) {
    window.location.href = url;
}
