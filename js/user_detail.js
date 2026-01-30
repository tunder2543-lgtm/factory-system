// ========================================
// User Detail Logic
// ========================================

let currentUserId = null;
let currentUserData = null;
let allRoles = [];

document.addEventListener('DOMContentLoaded', async function () {
    // 1. Get User ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentUserId = urlParams.get('id');

    if (!currentUserId) {
        alert('ไม่พบรหัสผู้ใช้งาน');
        window.location.href = 'users.html';
        return;
    }

    // 2. Load Roles (for dropdown)
    await loadRoles();

    // 3. Load User Data
    await loadUserData();
});

// Load Roles
async function loadRoles() {
    if (!supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from('user_roles')
            .select('*')
            .order('role_name');

        if (error) throw error;

        allRoles = data || [];
        const select = document.getElementById('roleSelect');

        allRoles.forEach(role => {
            select.innerHTML += `<option value="${role.role_name}">${role.role_name}</option>`;
        });

        // Add event listener to update preview
        select.addEventListener('change', updatePermissionPreview);

    } catch (error) {
        console.error('Error loading roles:', error);
    }
}

// Load User Data
async function loadUserData() {
    if (!supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from('login_users')
            .select('*')
            .eq('id', currentUserId)
            .single();

        if (error) throw error;

        if (!data) {
            alert('ไม่พบข้อมูลผู้ใช้งานนี้');
            window.location.href = 'users.html';
            return;
        }

        currentUserData = data;
        renderUserData();

    } catch (error) {
        console.error('Error loading user:', error);
        alert('เกิดข้อผิดพลาดในการโหลดข้อมูล');
    }
}

// Render Data to UI
function renderUserData() {
    document.getElementById('dispUsername').textContent = currentUserData.Em_username || '-';
    // document.getElementById('dispEmail').textContent = currentUserData.Em_mail || '-'; // Assuming no email column yet, or add later
    document.getElementById('dispFullname').textContent = currentUserData.Em_name || '-';

    // Set Role
    document.getElementById('roleSelect').value = currentUserData.role || '';

    updateStatusUI(currentUserData.Em_status);
    updatePermissionPreview();
}

// Update Status UI (Active/Inactive)
function updateStatusUI(isActive) {
    const badge = document.getElementById('statusBadge');
    const btn = document.getElementById('toggleStatusBtn');

    if (isActive) {
        badge.className = 'status-active-lg';
        badge.textContent = 'ใช้งานได้';

        btn.className = 'btn-danger-solid';
        btn.textContent = 'ระงับการใช้งาน';
    } else {
        badge.className = 'status-inactive-lg';
        badge.textContent = 'ถูกระงับการใช้งาน';

        btn.className = 'btn-danger-outline'; // Or success style? Usually "Activate"
        btn.textContent = 'เปิดใช้งาน';
        btn.style.borderColor = '#16a34a';
        btn.style.color = '#16a34a';
        btn.style.background = 'white';

        // Quick override for activate style
        btn.onmouseover = function () { this.style.background = '#f0fdf4'; }
        btn.onmouseout = function () { this.style.background = 'white'; }
    }
}

// Toggle Status
async function toggleUserStatus() {
    if (!currentUserData) return;

    const newStatus = !currentUserData.Em_status;
    const confirmMsg = newStatus ? 'ต้องการเปิดใช้งานผู้ใช้นี้ใช่หรือไม่?' : 'ต้องการระงับการใช้งานผู้ใช้นี้ใช่หรือไม่?';

    if (!confirm(confirmMsg)) return;

    try {
        const { error } = await supabaseClient
            .from('login_users')
            .update({ Em_status: newStatus })
            .eq('id', currentUserId);

        if (error) throw error;

        currentUserData.Em_status = newStatus;
        updateStatusUI(newStatus);

    } catch (error) {
        console.error('Error updating status:', error);
        alert('เกิดข้อผิดพลาด: ' + error.message);
    }
}

// Save Changes (Role only mainly)
async function saveUserChanges() {
    const newRole = document.getElementById('roleSelect').value;

    try {
        const { error } = await supabaseClient
            .from('login_users')
            .update({ role: newRole })
            .eq('id', currentUserId);

        if (error) throw error;

        alert('บันทึกข้อมูลเรียบร้อยแล้ว');

    } catch (error) {
        console.error('Error saving:', error);
        alert('บันทึกข้อมูลไม่สำเร็จ: ' + error.message);
    }
}

// Update Permission Preview based on selected Role
function updatePermissionPreview() {
    const selectedRoleName = document.getElementById('roleSelect').value;
    const roleConfig = allRoles.find(r => r.role_name === selectedRoleName);
    const container = document.getElementById('permissionPreview');

    container.innerHTML = ''; // Clear

    if (!roleConfig || !roleConfig.permissions) {
        container.innerHTML = '<div class="preview-item"><div>-</div><div>ยังไม่ได้กำหนดสิทธิ์</div></div>';
        return;
    }

    const p = roleConfig.permissions;
    const mapping = [
        { key: 'dashboard', label: 'หน้าแรก' },
        { key: 'delivery_create', label: 'สร้างเอกสารส่งมอบ' },
        { key: 'delivery_view', label: 'ดูเอกสารส่งมอบ' },
        { key: 'dl_check', label: 'ตรวจสอบ DL' },
        { key: 're_check', label: 'ตรวจสอบ RE' },
        { key: 'void_bill', label: 'บิลยกเลิก/ตีเสีย' },
        { key: 'reports', label: 'รายงาน' },
        { key: 'products', label: 'สินค้า' },
        { key: 'employees', label: 'พนักงาน' },
        { key: 'settings_personal', label: 'ตั้งค่า: ข้อมูลส่วนตัว' },
        { key: 'settings_company', label: 'ตั้งค่า: บริษัท' },
        { key: 'settings_users', label: 'ตั้งค่า: ผู้ใช้งาน' },
        { key: 'settings_roles', label: 'ตั้งค่า: สิทธิ์การใช้งาน' },
        { key: 'settings_notif', label: 'ตั้งค่า: การแจ้งเตือน' },
        { key: 'settings_connect', label: 'ตั้งค่า: เชื่อมต่อบริการอื่น' }
    ];

    mapping.forEach(item => {
        const val = p[item.key] || 'none';
        let valText = '';

        if (val === 'all') valText = '<span style="color:#16a34a">ทั้งหมด/จัดการได้</span>';
        else if (val === 'view') valText = '<span style="color:#ca8a04">ดูข้อมูลเท่านั้น</span>';
        else if (val === 'partial') valText = '<span style="color:#ca8a04">บางส่วน</span>';
        else valText = '<span style="color:#9ca3af">ไม่มี</span>';

        container.innerHTML += `
            <div class="preview-item">
                <div>${item.label}</div>
                <div>${valText}</div>
            </div>
        `;
    });
}
