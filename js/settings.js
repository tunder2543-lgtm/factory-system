// ========================================
// Settings Page Functions
// ========================================

let currentUser = null;

// Toggle password visibility
function togglePasswordVisibility(inputId) {
    const input = document.getElementById(inputId);
    const button = input.nextElementSibling;

    if (input.type === 'password') {
        input.type = 'text';
        button.textContent = '🙈'; // Hide icon
    } else {
        input.type = 'password';
        button.textContent = '👁️'; // Show icon
    }
}

// Inject styles for access denied popup (only once)
function ensureAccessDeniedStyles() {
    if (document.getElementById('accessDeniedStyles')) return;

    const style = document.createElement('style');
    style.id = 'accessDeniedStyles';
    style.textContent = `
        body.no-scroll { overflow: hidden; }
        .access-denied-overlay {
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.8);
            backdrop-filter: blur(8px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            padding: 20px;
            animation: fadeIn 0.3s ease-out;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        @keyframes slideUp {
            from { 
                opacity: 0;
                transform: translateY(20px) scale(0.95);
            }
            to { 
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }
        
        .access-denied-modal {
            background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
            border-radius: 20px;
            padding: 40px;
            max-width: 460px;
            width: 100%;
            box-shadow: 
                0 25px 50px -12px rgba(0, 0, 0, 0.25),
                0 0 0 1px rgba(255, 255, 255, 0.1);
            text-align: center;
            font-family: 'Sarabun', 'Inter', system-ui, sans-serif;
            color: #0f172a;
            position: relative;
            animation: slideUp 0.4s ease-out;
        }
        
        .access-denied-icon {
            width: 80px;
            height: 80px;
            background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
            font-size: 2.5rem;
            box-shadow: 0 10px 25px -5px rgba(251, 191, 36, 0.3);
        }
        
        .access-denied-title {
            font-size: 1.5rem;
            font-weight: 700;
            margin-bottom: 12px;
            background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }
        
        .access-denied-message {
            font-size: 1.05rem;
            color: #64748b;
            margin-bottom: 28px;
            line-height: 1.6;
        }
        
        .access-denied-btn {
            background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
            color: #fff;
            border: none;
            border-radius: 12px;
            padding: 14px 32px;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            width: 100%;
            transition: all 0.3s ease;
            box-shadow: 0 10px 25px -8px rgba(37, 99, 235, 0.4);
            position: relative;
            overflow: hidden;
        }
        
        .access-denied-btn::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
            transition: left 0.5s;
        }
        
        .access-denied-btn:hover { 
            transform: translateY(-2px);
            box-shadow: 0 15px 35px -8px rgba(37, 99, 235, 0.5);
        }
        
        .access-denied-btn:hover::before {
            left: 100%;
        }
        
        .access-denied-btn:active { 
            transform: translateY(0);
            box-shadow: 0 8px 20px -8px rgba(37, 99, 235, 0.6);
        }
    `;

    document.head.appendChild(style);
}

// Show centered popup for access denied and halt page usage
function showAccessDeniedOverlay(message) {
    ensureAccessDeniedStyles();

    const overlay = document.createElement('div');
    overlay.className = 'access-denied-overlay';
    overlay.innerHTML = `
        <div class="access-denied-modal">
            <div class="access-denied-icon">🔒</div>
            <div class="access-denied-title">สิทธิ์การเข้าถึงไม่เพียงพอ</div>
            <div class="access-denied-message">${message || 'คุณไม่มีสิทธิ์เข้าถึงหน้านี้'}</div>
            <button class="access-denied-btn" id="accessDeniedCloseBtn">
                <span>ย้อนกลับ</span>
            </button>
        </div>
    `;

    document.body.appendChild(overlay);
    document.body.classList.add('no-scroll');

    const closeBtn = document.getElementById('accessDeniedCloseBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            overlay.style.animation = 'fadeIn 0.3s ease-out reverse';
            setTimeout(() => {
                document.body.removeChild(overlay);
                document.body.classList.remove('no-scroll');
                window.history.back();
            }, 300);
        });
    }
    
    // Also close on ESC key
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            document.removeEventListener('keydown', handleEsc);
            overlay.style.animation = 'fadeIn 0.3s ease-out reverse';
            setTimeout(() => {
                document.body.removeChild(overlay);
                document.body.classList.remove('no-scroll');
                window.history.back();
            }, 300);
        }
    };
    document.addEventListener('keydown', handleEsc);
}

// Load user info from session and database
async function loadUserInfo() {
    const session = getSession();
    if (!session || !session.user) {
        window.location.href = 'login.html';
        return;
    }
    
    // Block Factory01 user completely with centered popup
    if (session.user.Em_username === 'Factory01') {
        showAccessDeniedOverlay('ผู้ใช้งาน Factory01 ไม่สามารถเข้าถึงเมนูตั้งค่านี้ได้');
        return;
    }

    const userId = session.user.id;

    if (!supabaseClient) {
        console.warn('Supabase not initialized');
        return;
    }

    try {
        // Fetch full user details from login_users (using Em_pass instead of Em_hashpass)
        const { data: user, error } = await supabaseClient
            .from('login_users')
            .select('id, "Em_name", "Em_username", "Em_mail", "Em_img", "Em_pass"')
            .eq('id', userId)
            .single();

        if (error) throw error;
        currentUser = user;

        // Populate form
        document.getElementById('emName').value = user.Em_name || '';
        document.getElementById('emEmail').value = user.Em_mail || '';
        document.getElementById('emUsername').textContent = user.Em_username || '-';

        // Update large avatar
        updateAvatarDisplay(user);

    } catch (error) {
        console.error('Error loading user info:', error);
        // ไม่แสดง alert เพื่อป้องกันปัญหาตอน refresh เร็วๆ
    }
}

// Update avatar display (letter or image)
function updateAvatarDisplay(user) {
    const avatarContainer = document.getElementById('profileLargeAvatar');
    if (!avatarContainer) return;

    if (user.Em_img) {
        // Construct public URL for image from bucket 'img_EM'
        const avatarUrl = user.Em_img.startsWith('http')
            ? user.Em_img
            : `${SUPABASE_CONFIG.url}/storage/v1/object/public/img_EM/${user.Em_img}`;

        avatarContainer.innerHTML = `<img src="${avatarUrl}" alt="Profile Picture" onerror="this.style.display='none'; this.parentElement.textContent='${user.Em_name ? user.Em_name.charAt(0).toUpperCase() : 'U'}">`;
    } else if (user.Em_name) {
        avatarContainer.textContent = user.Em_name.charAt(0).toUpperCase();
        avatarContainer.innerHTML = user.Em_name.charAt(0).toUpperCase(); // Just in case
    } else {
        avatarContainer.textContent = 'U';
    }
}

// Handle Profile Picture Upload
async function handleAvatarUpload(event) {
    console.log('Avatar upload triggered');
    const file = event.target.files[0];
    if (!file) {
        console.warn('No file selected');
        return;
    }

    if (!currentUser || !currentUser.id) {
        console.error('Current user not loaded');
        alert('ข้อมูลผู้ใช้งานยังไม่พร้อม กรุณารอสักครู่แล้วลองใหม่');
        return;
    }
    console.log('Uploading file for user:', currentUser.id);

    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${currentUser.id}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `${fileName}`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabaseClient
            .storage
            .from('img_EM')
            .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Update user record in database
        const { error: updateError } = await supabaseClient
            .from('login_users')
            .update({ Em_img: fileName })
            .eq('id', currentUser.id);

        if (updateError) throw updateError;

        // Update local state and UI
        currentUser.Em_img = fileName;
        updateAvatarDisplay(currentUser);

        // Update local session
        const session = getSession();
        if (session && session.user) {
            session.user.Em_img = fileName;
            saveSession(session);
        }

        alert('อัปโหลดรูปภาพสำเร็จ');

    } catch (error) {
        console.error('Error uploading avatar:', error);
        alert('ไม่สามารถอัปโหลดรูปภาพได้: ' + (error.message || 'Unknown error'));
    }
}

// Handle Form Submission
async function handleSettingsSubmit(event) {
    event.preventDefault();

    const newName = document.getElementById('emName').value.trim();
    const newEmail = document.getElementById('emEmail').value.trim();
    const oldPassword = document.getElementById('oldPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Validate basic info
    if (!newName) {
        alert('กรุณากรอกชื่อผู้ใช้งาน');
        return;
    }

    if (!newEmail) {
        alert('กรุณากรอกอีเมล');
        return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
        alert('รูปแบบอีเมลไม่ถูกต้อง');
        return;
    }

    if (!currentUser || !currentUser.id) return;

    try {
        // Prepare update object
        const updateData = {
            Em_name: newName,
            Em_mail: newEmail
        };

        // Handle password change if provided
        if (oldPassword || newPassword || confirmPassword) {
            // Validate all password fields are filled
            if (!oldPassword || !newPassword || !confirmPassword) {
                alert('กรุณากรอกข้อมูลรหัสผ่านให้ครบถ้วน');
                return;
            }

            // Validate new password length
            if (newPassword.length < 6) {
                alert('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
                return;
            }

            // Validate password confirmation
            if (newPassword !== confirmPassword) {
                alert('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
                return;
            }

            // Verify old password (plain text comparison with Em_pass)
            if (oldPassword !== currentUser.Em_pass) {
                alert('รหัสผ่านเดิมไม่ถูกต้อง');
                return;
            }

            // Store new password as plain text
            updateData.Em_pass = newPassword;
        }

        // Update in database using Em_username as reference
        const { error } = await supabaseClient
            .from('login_users')
            .update(updateData)
            .eq('Em_username', currentUser.Em_username);

        if (error) throw error;

        // Update local session
        const session = getSession();
        if (session && session.user) {
            session.user.Em_name = newName;
            session.user.Em_mail = newEmail;
            saveSession(session);
        }

        // Update currentUser
        currentUser.Em_name = newName;
        currentUser.Em_mail = newEmail;
        if (updateData.Em_pass) {
            currentUser.Em_pass = updateData.Em_pass;
        }

        // Refresh UI
        updateUserDisplay();

        // Update large avatar on page
        if (!currentUser.Em_img) {
            document.getElementById('profileLargeAvatar').textContent = newName.charAt(0).toUpperCase();
        }

        // Clear password fields
        document.getElementById('oldPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';

        alert('บันทึกข้อมูลสำเร็จ' + (updateData.Em_pass ? ' (รวมถึงรหัสผ่านใหม่)' : ''));

    } catch (error) {
        console.error('Error updating profile:', error);
        alert('ไม่สามารถบันทึกข้อมูลได้: ' + (error.message || 'Unknown error'));
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', function () {
    // Only proceed if not handled by auth.js already
    setTimeout(() => {
        loadUserInfo();

        const form = document.getElementById('personalInfoForm');
        if (form) {
            form.addEventListener('submit', handleSettingsSubmit);
        }

        const avatarInput = document.getElementById('avatarInput');
        if (avatarInput) {
            avatarInput.addEventListener('change', handleAvatarUpload);
        }
    }, 500);
});
