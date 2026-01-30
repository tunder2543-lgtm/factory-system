// ========================================
// Supabase Configuration Template
// ========================================
// คำแนะนำ: 
// 1. Copy ไฟล์นี้ไปแทนที่ js/config.js
// 2. แทนที่ค่า YOUR-PROJECT-ID และ YOUR-ANON-KEY
// 3. บันทึกไฟล์
// ========================================

const SUPABASE_CONFIG = {
    // 🔧 แทนที่ URL นี้ด้วย Project URL จาก Supabase
    // หาได้ที่: Settings → API → Project URL
    // ตัวอย่าง: 'https://abcdefghijk.supabase.co'
    url: 'https://YOUR-PROJECT-ID.supabase.co',

    // 🔑 แทนที่ Key นี้ด้วย anon public key จาก Supabase
    // หาได้ที่: Settings → API → Project API keys → anon public
    // ตัวอย่าง: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    anonKey: 'YOUR-ANON-PUBLIC-KEY-HERE',

    // ⚠️ อย่าใช้ service_role key ที่นี่! (ใช้เฉพาะ Backend)
};

// ========================================
// Supabase Client Initialization
// ========================================

let supabaseClient = null;

// Initialize Supabase
function initializeSupabase() {
    if (typeof supabase !== 'undefined') {
        supabaseClient = supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
        console.log('✅ Supabase initialized successfully');
        console.log('📍 Project URL:', SUPABASE_CONFIG.url);
        return true;
    } else {
        console.error('❌ Supabase library not loaded');
        console.error('💡 Make sure you have included Supabase CDN in your HTML:');
        console.error('   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>');
        return false;
    }
}

// Initialize on load
initializeSupabase();

// ========================================
// Utility Functions
// ========================================

// Get current session from Supabase Auth
function getSession() {
    if (!supabaseClient) {
        console.error('Supabase client not initialized');
        return null;
    }

    // Try to get session from localStorage (Supabase stores it automatically)
    const sessionData = localStorage.getItem('sb-' + SUPABASE_CONFIG.url.split('//')[1].split('.')[0] + '-auth-token');

    if (sessionData) {
        try {
            const parsed = JSON.parse(sessionData);
            return parsed;
        } catch (e) {
            console.error('Error parsing session:', e);
            return null;
        }
    }

    return null;
}

// Save session (handled automatically by Supabase)
function saveSession(userData) {
    console.log('Session saved automatically by Supabase');
}

// Clear session
async function clearSession() {
    if (supabaseClient) {
        const { error } = await supabaseClient.auth.signOut();
        if (error) {
            console.error('Error signing out:', error);
        } else {
            console.log('✅ Session cleared');
        }
    }
    localStorage.clear();
}

// Navigate helper
function navigateTo(url) {
    window.location.href = url;
}

// Check if user is authenticated
async function isAuthenticated() {
    if (!supabaseClient) return false;

    const { data: { session } } = await supabaseClient.auth.getSession();
    return session !== null;
}

// Get current user
async function getCurrentUser() {
    if (!supabaseClient) return null;

    const { data: { user } } = await supabaseClient.auth.getUser();
    return user;
}

// ========================================
// Export for use in other files
// ========================================

console.log('📦 Config.js loaded');
console.log('🔗 Supabase URL:', SUPABASE_CONFIG.url);
console.log('🔑 Anon Key:', SUPABASE_CONFIG.anonKey.substring(0, 20) + '...');
