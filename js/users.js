// ========================================
// Users Management - New Permission System
// ========================================
// Connected to: login_users, roles, user_role_mappings tables

let allUsers = [];
let allRolesDropdown = [];
let editingUserId = null;

// ========================================
// Load Functions
// ========================================

// Load Users from Database (with Role Info)
async function loadUsers() {
    if (!supabaseClient) {
        console.warn('Supabase not initialized');
        return;
    }

    try {
        // First, get all users
        const { data: users, error: usersError } = await supabaseClient
            .from('login_users')
            .select('*')
            .order('id', { ascending: true });

        if (usersError) throw usersError;

        // Then, get all user_role_mappings with role info
        const { data: mappings, error: mappingsError } = await supabaseClient
            .from('user_role_mappings')
            .select(`
                user_id,
                role:roles (
                    id,
                    role_name,
                    role_display_name
                )
            `);

        if (mappingsError) throw mappingsError;

        // Create a map of user_id -> role info
        const roleMap = {};
        mappings.forEach(m => {
            if (m.role) {
                roleMap[m.user_id] = m.role;
            }
        });

        // Merge role info into users
        allUsers = users.map(user => ({
            ...user,
            role_info: roleMap[user.id] || null
        }));

        renderUsersTable();
    } catch (error) {
        console.error('Error loading users:', error);
        showToast('ไม่สามารถโหลดข้อมูลผู้ใช้งานได้', 'error');
    }
}

// Load Roles for Dropdown
async function loadRolesForDropdown() {
    if (!supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from('roles')
            .select('id, role_name, role_display_name')
            .order('role_name');

        if (error) throw error;

        allRolesDropdown = data || [];
        updateRoleDropdown();
    } catch (error) {
        console.error('Error loading roles dropdown:', error);
    }
}

// Update Role Dropdown in Modal
function updateRoleDropdown() {
    const select = document.getElementById('userRoleSelect');
    if (!select) return;

    select.innerHTML = '<option value="">-- เลือกสิทธิ์ --</option>';

    allRolesDropdown.forEach(role => {
        select.innerHTML += `<option value="${role.id}">${escapeHtml(role.role_display_name || role.role_name)}</option>`;
    });
}

// ========================================
// Render Functions
// ========================================

// Render Users Table
function renderUsersTable() {
    const tbody = document.getElementById('usersTableBody');
    const countEl = document.getElementById('usersCount');
    const totalEl = document.getElementById('usersTotal');

    if (!tbody) return;

    if (allUsers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">
                    ไม่มีข้อมูลผู้ใช้งาน
                </td>
            </tr>
        `;
        if (countEl) countEl.textContent = 'จำนวน 0 รายการ';
        if (totalEl) totalEl.textContent = '0';
        return;
    }

    tbody.innerHTML = allUsers.map(user => {
        const roleName = user.role_info
            ? (user.role_info.role_display_name || user.role_info.role_name)
            : '-';

        const roleClass = user.role_info?.role_name === 'admin' ? 'role-admin' : '';

        return `
            <tr>
                <td>
                    <a href="#" class="user-link" onclick="editUser(${user.id}); return false;">
                        ${escapeHtml(user.Em_username || '-')}
                    </a>
                    ${user.Em_name ? `<div class="user-fullname">${escapeHtml(user.Em_name)}</div>` : ''}
                </td>
                <td>${formatDate(user.created_at)}</td>
                <td>${formatDate(user.last_login)}</td>
                <td><span class="role-badge ${roleClass}">${escapeHtml(roleName)}</span></td>
                <td>
                    <span class="status-badge ${user.Em_status !== false ? 'status-active' : 'status-inactive'}">
                        ${user.Em_status !== false ? 'ใช้งานได้' : 'ระงับการใช้งาน'}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-edit-user" onclick="editUser(${user.id})">แก้ไข</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    if (countEl) countEl.textContent = `จำนวน ${allUsers.length} รายการ`;
    if (totalEl) totalEl.textContent = allUsers.length;
}

// ========================================
// Modal Functions
// ========================================

// Open Add User Modal
function openAddUserModal() {
    editingUserId = null;
    document.getElementById('modalTitle').textContent = 'เพิ่มผู้ใช้งาน';
    document.getElementById('addUserForm').reset();

    // Show password fields for new user
    document.getElementById('passwordGroup').style.display = 'block';
    document.getElementById('confirmPasswordGroup').style.display = 'block';
    document.getElementById('passwordInput').required = true;
    document.getElementById('confirmPasswordInput').required = true;

    loadRolesForDropdown();
    openUserModal();
}

// Edit User
async function editUser(userId) {
    const user = allUsers.find(u => u.id === userId);
    if (!user) {
        showToast('ไม่พบข้อมูลผู้ใช้', 'error');
        return;
    }

    editingUserId = userId;
    document.getElementById('modalTitle').textContent = 'แก้ไขผู้ใช้งาน';

    // Fill form
    document.getElementById('usernameInput').value = user.Em_username || '';
    document.getElementById('fullNameInput').value = user.Em_name || '';

    // Hide password fields for edit (optional change)
    document.getElementById('passwordGroup').style.display = 'block';
    document.getElementById('confirmPasswordGroup').style.display = 'block';
    document.getElementById('passwordInput').value = '';
    document.getElementById('confirmPasswordInput').value = '';
    document.getElementById('passwordInput').required = false;
    document.getElementById('confirmPasswordInput').required = false;
    document.getElementById('passwordHint').textContent = 'เว้นว่างถ้าไม่ต้องการเปลี่ยน';

    // Load roles and set current role
    await loadRolesForDropdown();

    if (user.role_info) {
        document.getElementById('userRoleSelect').value = user.role_info.id;
    }

    openUserModal();
}

// Open/Close Modal Helpers
function openUserModal() {
    document.getElementById('addUserModal').classList.add('active');
}

function closeUserModal() {
    document.getElementById('addUserModal').classList.remove('active');
    editingUserId = null;
    document.getElementById('passwordHint').textContent = '';
}

// Alias for old function name
function closeAddUserModal() {
    closeUserModal();
}

// ========================================
// Save Functions
// ========================================

// Submit Add/Edit User
async function submitUser() {
    const username = document.getElementById('usernameInput').value.trim();
    const password = document.getElementById('passwordInput').value;
    const confirmPassword = document.getElementById('confirmPasswordInput').value;
    const fullName = document.getElementById('fullNameInput').value.trim();
    const roleId = document.getElementById('userRoleSelect').value;

    // Validation
    if (!username) {
        showToast('กรุณาระบุ Username', 'warning');
        return;
    }

    if (!fullName) {
        showToast('กรุณาระบุชื่อ', 'warning');
        return;
    }

    // Password validation (required for new user)
    if (!editingUserId && !password) {
        showToast('กรุณาระบุรหัสผ่าน', 'warning');
        return;
    }

    if (password && password !== confirmPassword) {
        showToast('รหัสผ่านไม่ตรงกัน', 'warning');
        return;
    }

    try {
        let userId = editingUserId;

        if (editingUserId) {
            // Update existing user
            const updateData = {
                "Em_username": username,
                "Em_name": fullName
            };

            // Only update password if provided
            if (password) {
                updateData["Em_pass"] = password;
            }

            const { error } = await supabaseClient
                .from('login_users')
                .update(updateData)
                .eq('id', editingUserId);

            if (error) throw error;

        } else {
            // Check duplicate username
            const { data: existing, error: checkError } = await supabaseClient
                .from('login_users')
                .select('id')
                .eq('Em_username', username)
                .maybeSingle();

            if (checkError) throw checkError;

            if (existing) {
                showToast('Username นี้มีอยู่ในระบบแล้ว', 'error');
                return;
            }

            // Insert new user
            const { data, error } = await supabaseClient
                .from('login_users')
                .insert([{
                    "Em_username": username,
                    "Em_name": fullName,
                    "Em_pass": password,
                    "Em_hashpass": password // Required: NOT NULL constraint
                }])
                .select()
                .single();

            if (error) throw error;
            userId = data.id;
        }

        // Update role mapping
        if (roleId) {
            await updateUserRoleMapping(userId, parseInt(roleId));
        } else {
            // Remove role mapping if no role selected
            await removeUserRoleMapping(userId);
        }

        showToast(editingUserId ? 'อัพเดทผู้ใช้งานสำเร็จ' : 'เพิ่มผู้ใช้งานสำเร็จ', 'success');
        closeUserModal();
        loadUsers();

    } catch (error) {
        console.error('Error saving user:', error);
        showToast('บันทึกข้อมูลไม่สำเร็จ: ' + error.message, 'error');
    }
}

// Update User Role Mapping
async function updateUserRoleMapping(userId, roleId) {
    // Delete existing mapping
    await supabaseClient
        .from('user_role_mappings')
        .delete()
        .eq('user_id', userId);

    // Insert new mapping
    const { error } = await supabaseClient
        .from('user_role_mappings')
        .insert([{
            user_id: userId,
            role_id: roleId
        }]);

    if (error) throw error;
}

// Remove User Role Mapping
async function removeUserRoleMapping(userId) {
    const { error } = await supabaseClient
        .from('user_role_mappings')
        .delete()
        .eq('user_id', userId);

    if (error) throw error;
}

// ========================================
// Search Function
// ========================================

function searchUsers(query) {
    query = query.toLowerCase().trim();

    if (!query) {
        renderUsersTableWithData(allUsers);
        return;
    }

    const filtered = allUsers.filter(user =>
        (user.Em_username && user.Em_username.toLowerCase().includes(query)) ||
        (user.Em_name && user.Em_name.toLowerCase().includes(query)) ||
        (user.role_info?.role_display_name && user.role_info.role_display_name.toLowerCase().includes(query)) ||
        (user.role_info?.role_name && user.role_info.role_name.toLowerCase().includes(query))
    );

    renderUsersTableWithData(filtered);
}

// Render with filtered data
function renderUsersTableWithData(users) {
    const tbody = document.getElementById('usersTableBody');
    const countEl = document.getElementById('usersCount');

    if (!tbody) return;

    if (users.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">ไม่พบข้อมูล</td></tr>`;
        if (countEl) countEl.textContent = 'จำนวน 0 รายการ';
        return;
    }

    tbody.innerHTML = users.map(user => {
        const roleName = user.role_info
            ? (user.role_info.role_display_name || user.role_info.role_name)
            : '-';

        const roleClass = user.role_info?.role_name === 'admin' ? 'role-admin' : '';

        return `
            <tr>
                <td>
                    <a href="#" class="user-link" onclick="editUser(${user.id}); return false;">
                        ${escapeHtml(user.Em_username || '-')}
                    </a>
                    ${user.Em_name ? `<div class="user-fullname">${escapeHtml(user.Em_name)}</div>` : ''}
                </td>
                <td>${formatDate(user.created_at)}</td>
                <td>${formatDate(user.last_login)}</td>
                <td><span class="role-badge ${roleClass}">${escapeHtml(roleName)}</span></td>
                <td>
                    <span class="status-badge ${user.Em_status !== false ? 'status-active' : 'status-inactive'}">
                        ${user.Em_status !== false ? 'ใช้งานได้' : 'ระงับการใช้งาน'}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-edit-user" onclick="editUser(${user.id})">แก้ไข</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    if (countEl) countEl.textContent = `จำนวน ${users.length} รายการ`;
}

// ========================================
// Helper Functions
// ========================================

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showToast(message, type = 'info') {
    // 1. Create or get toast container
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    // 2. Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    // Icon based on type
    const icons = {
        'success': '✅',
        'error': '❌',
        'warning': '⚠️',
        'info': 'ℹ️'
    };
    const icon = icons[type] || icons['info'];

    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-message">${message}</div>
    `;

    // 3. Add to container
    container.appendChild(toast);

    // 4. Auto remove after 5 seconds
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => {
            if (toast.parentElement) {
                container.removeChild(toast);
            }
        }, 300); // Wait for fade-out animation
    }, 5000);
}

// ========================================
// Initialize
// ========================================

document.addEventListener('DOMContentLoaded', function () {
    // Bind search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchUsers(e.target.value);
        });
    }

    // Bind submit button
    const submitBtn = document.getElementById('submitUserBtn');
    if (submitBtn) {
        submitBtn.onclick = submitUser;
    }

    // Load data after Supabase initializes
    setTimeout(() => {
        loadUsers();
        loadRolesForDropdown();
    }, 500);
});

// Alias for old function
function submitAddUser() {
    submitUser();
}
