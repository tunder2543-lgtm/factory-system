// ========================================
// Roles Management - New Permission System
// ========================================
// Connected to: roles, permissions, role_permissions tables

let allRoles = [];
let allPermissions = [];
let permissionsByCategory = {};
let editingRoleId = null;

// ========================================
// Load Functions
// ========================================

// Load Roles from Database
async function loadRoles() {
    if (!supabaseClient) {
        console.warn('Supabase not initialized');
        return;
    }

    try {
        const { data, error } = await supabaseClient
            .from('roles')
            .select('*')
            .order('id', { ascending: true });

        if (error) throw error;

        allRoles = data || [];
        renderRolesList();
    } catch (error) {
        console.error('Error loading roles:', error);
        showToast('ไม่สามารถโหลดข้อมูลสิทธิ์การใช้งานได้', 'error');
    }
}

// Load All Permissions from Database
async function loadPermissions() {
    if (!supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from('permissions')
            .select('*')
            .order('category', { ascending: true });

        if (error) throw error;

        allPermissions = data || [];

        // Group by category
        permissionsByCategory = {};
        allPermissions.forEach(perm => {
            if (!permissionsByCategory[perm.category]) {
                permissionsByCategory[perm.category] = [];
            }
            permissionsByCategory[perm.category].push(perm);
        });

        renderPermissionsForm();
    } catch (error) {
        console.error('Error loading permissions:', error);
    }
}

// Load Role's Permissions
async function loadRolePermissions(roleId) {
    if (!supabaseClient) return [];

    try {
        const { data, error } = await supabaseClient
            .from('role_permissions')
            .select('permission_id')
            .eq('role_id', roleId)
            .eq('granted', true);

        if (error) throw error;

        return data.map(rp => rp.permission_id);
    } catch (error) {
        console.error('Error loading role permissions:', error);
        return [];
    }
}

// ========================================
// Render Functions
// ========================================

// Render Roles List
function renderRolesList() {
    const container = document.getElementById('rolesListContainer');
    const countEl = document.getElementById('rolesCount');
    const totalEl = document.getElementById('rolesTotal');

    if (!container) return;

    if (allRoles.length === 0) {
        container.innerHTML = `
            <div style="padding: 40px; text-align: center; color: var(--text-muted);">
                ไม่มีข้อมูลสิทธิ์การใช้งาน
            </div>
        `;
        if (countEl) countEl.textContent = 'จำนวน 0 รายการ';
        if (totalEl) totalEl.textContent = '0';
        return;
    }

    container.innerHTML = allRoles.map(role => `
        <div class="role-item">
            <div class="role-info">
                <div class="role-name">${escapeHtml(role.role_display_name || role.role_name)}</div>
                ${role.description ? `<div class="role-desc">${escapeHtml(role.description)}</div>` : ''}
                ${role.is_system_role ? '<span class="system-badge">ระบบ</span>' : ''}
            </div>
            <div class="role-actions">
                <button class="edit-role-btn" onclick="editRole(${role.id})">แก้ไข</button>
                ${!role.is_system_role ? `<button class="delete-role-btn" onclick="confirmDeleteRole(${role.id}, '${escapeHtml(role.role_name)}')">ลบ</button>` : ''}
            </div>
        </div>
    `).join('');

    if (countEl) countEl.textContent = `จำนวน ${allRoles.length} รายการ`;
    if (totalEl) totalEl.textContent = allRoles.length;
}

// Render Permissions Form in Modal
function renderPermissionsForm() {
    const container = document.getElementById('permissionsContainer');
    if (!container) return;

    if (Object.keys(permissionsByCategory).length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted);">ไม่พบข้อมูลสิทธิ์</p>';
        return;
    }

    // Category display names (Thai)
    const categoryNames = {
        'dashboard': 'หน้าแรก',
        'delivery': 'เอกสารส่งมอบสินค้า',
        'inspection': 'ตรวจสอบเอกสาร',
        'products': 'สินค้า',
        'employees': 'พนักงาน',
        'reports': 'รายงาน',
        'settings': 'ตั้งค่า'
    };

    let html = '';

    Object.keys(permissionsByCategory).forEach(category => {
        const permissions = permissionsByCategory[category];
        const categoryLabel = categoryNames[category] || category;

        html += `
            <div class="permission-category">
                <div class="category-header">
                    <span class="category-icon">${getCategoryIcon(category)}</span>
                    <span class="category-name">${escapeHtml(categoryLabel)}</span>
                </div>
                <div class="category-permissions">
        `;

        permissions.forEach(perm => {
            html += `
                <div class="permission-checkbox-item">
                    <label class="checkbox-label">
                        <input type="checkbox" 
                               name="perm_${perm.id}" 
                               value="${perm.id}" 
                               data-permission-key="${perm.permission_key}"
                               id="perm_${perm.id}">
                        <span class="checkbox-text">${escapeHtml(perm.permission_name)}</span>
                    </label>
                    ${perm.description ? `<span class="permission-hint">${escapeHtml(perm.description)}</span>` : ''}
                </div>
            `;
        });

        html += '</div></div>';
    });

    container.innerHTML = html;
}

// Get Category Icon
function getCategoryIcon(category) {
    const icons = {
        'dashboard': '🏠',
        'delivery': '📦',
        'inspection': '✅',
        'products': '🛒',
        'employees': '👥',
        'reports': '📊',
        'settings': '⚙️'
    };
    return icons[category] || '📋';
}

// ========================================
// Modal Functions
// ========================================

// Open Add Role Modal
function openAddRoleModal() {
    editingRoleId = null;
    document.getElementById('modalTitle').textContent = 'เพิ่มสิทธิ์การใช้งานใหม่';
    document.getElementById('addRoleForm').reset();

    // Uncheck all permissions
    document.querySelectorAll('#permissionsContainer input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });

    openRoleModal();
}

// Edit Role
async function editRole(roleId) {
    const role = allRoles.find(r => r.id === roleId);
    if (!role) {
        showToast('ไม่พบข้อมูลสิทธิ์', 'error');
        return;
    }

    editingRoleId = roleId;
    document.getElementById('modalTitle').textContent = 'แก้ไขสิทธิ์การใช้งาน';
    document.getElementById('roleNameInput').value = role.role_display_name || role.role_name;
    document.getElementById('roleKeyInput').value = role.role_name;

    if (document.getElementById('roleDescInput')) {
        document.getElementById('roleDescInput').value = role.description || '';
    }

    // Uncheck all first
    document.querySelectorAll('#permissionsContainer input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });

    // Load and check existing permissions
    const grantedPermissionIds = await loadRolePermissions(roleId);
    grantedPermissionIds.forEach(permId => {
        const checkbox = document.getElementById(`perm_${permId}`);
        if (checkbox) checkbox.checked = true;
    });

    openRoleModal();
}

// Open/Close Modal Helpers
function openRoleModal() {
    document.getElementById('addRoleModal').classList.add('active');
}

function closeRoleModal() {
    document.getElementById('addRoleModal').classList.remove('active');
    editingRoleId = null;
}

// ========================================
// Save Functions
// ========================================

// Save Role
async function saveRole() {
    const roleNameInput = document.getElementById('roleNameInput');
    const roleKeyInput = document.getElementById('roleKeyInput');
    const roleDescInput = document.getElementById('roleDescInput');

    const displayName = roleNameInput?.value.trim();
    const roleKey = roleKeyInput?.value.trim().toLowerCase().replace(/\s+/g, '_');
    const description = roleDescInput?.value.trim() || '';

    if (!displayName) {
        showToast('กรุณาระบุชื่อสิทธิ์', 'warning');
        return;
    }

    if (!roleKey) {
        showToast('กรุณาระบุ Role Key', 'warning');
        return;
    }

    // Collect checked permissions
    const checkedPermissions = [];
    document.querySelectorAll('#permissionsContainer input[type="checkbox"]:checked').forEach(cb => {
        checkedPermissions.push(parseInt(cb.value));
    });

    try {
        let roleId = editingRoleId;

        if (editingRoleId) {
            // Update existing role
            const { error } = await supabaseClient
                .from('roles')
                .update({
                    role_name: roleKey,
                    role_display_name: displayName,
                    description: description,
                    updated_at: new Date().toISOString()
                })
                .eq('id', editingRoleId);

            if (error) throw error;
        } else {
            // Insert new role
            const { data, error } = await supabaseClient
                .from('roles')
                .insert([{
                    role_name: roleKey,
                    role_display_name: displayName,
                    description: description,
                    is_system_role: false
                }])
                .select()
                .single();

            if (error) throw error;
            roleId = data.id;
        }

        // Update role_permissions
        await updateRolePermissions(roleId, checkedPermissions);

        showToast('บันทึกข้อมูลเรียบร้อยแล้ว', 'success');
        closeRoleModal();
        loadRoles();

    } catch (error) {
        console.error('Error saving role:', error);
        showToast('บันทึกข้อมูลไม่สำเร็จ: ' + error.message, 'error');
    }
}

// Update Role Permissions
async function updateRolePermissions(roleId, permissionIds) {
    // Delete all existing permissions for this role
    const { error: deleteError } = await supabaseClient
        .from('role_permissions')
        .delete()
        .eq('role_id', roleId);

    if (deleteError) throw deleteError;

    // Insert new permissions
    if (permissionIds.length > 0) {
        const insertData = permissionIds.map(permId => ({
            role_id: roleId,
            permission_id: permId,
            granted: true
        }));

        const { error: insertError } = await supabaseClient
            .from('role_permissions')
            .insert(insertData);

        if (insertError) throw insertError;
    }
}

// ========================================
// Delete Functions
// ========================================

function confirmDeleteRole(roleId, roleName) {
    if (confirm(`คุณต้องการลบสิทธิ์ "${roleName}" ใช่หรือไม่?\n\nคำเตือน: การลบสิทธิ์จะส่งผลต่อผู้ใช้ที่มีสิทธิ์นี้`)) {
        deleteRole(roleId);
    }
}

async function deleteRole(roleId) {
    try {
        // Check if any users have this role
        const { data: mappings, error: checkError } = await supabaseClient
            .from('user_role_mappings')
            .select('id')
            .eq('role_id', roleId);

        if (checkError) throw checkError;

        if (mappings && mappings.length > 0) {
            showToast(`ไม่สามารถลบได้ มีผู้ใช้ ${mappings.length} คนใช้สิทธิ์นี้อยู่`, 'error');
            return;
        }

        // Delete role (cascade will delete role_permissions)
        const { error } = await supabaseClient
            .from('roles')
            .delete()
            .eq('id', roleId);

        if (error) throw error;

        showToast('ลบสิทธิ์เรียบร้อยแล้ว', 'success');
        loadRoles();

    } catch (error) {
        console.error('Error deleting role:', error);
        showToast('ลบข้อมูลไม่สำเร็จ: ' + error.message, 'error');
    }
}

// ========================================
// Helper Functions
// ========================================

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showToast(message, type = 'info') {
    // Simple toast - can be enhanced later
    if (type === 'error') {
        alert('❌ ' + message);
    } else if (type === 'success') {
        alert('✅ ' + message);
    } else if (type === 'warning') {
        alert('⚠️ ' + message);
    } else {
        alert('ℹ️ ' + message);
    }
}

// ========================================
// Select All / Deselect All
// ========================================

function selectAllPermissions() {
    document.querySelectorAll('#permissionsContainer input[type="checkbox"]').forEach(cb => {
        cb.checked = true;
    });
}

function deselectAllPermissions() {
    document.querySelectorAll('#permissionsContainer input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });
}

// ========================================
// Initialize
// ========================================

document.addEventListener('DOMContentLoaded', function () {
    // Bind Add Button
    const addBtn = document.querySelector('.add-role-btn');
    if (addBtn) {
        addBtn.onclick = openAddRoleModal;
    }

    // Bind Save Button
    const saveBtn = document.getElementById('saveRoleBtn');
    if (saveBtn) {
        saveBtn.onclick = saveRole;
    }

    // Load data after Supabase initializes
    setTimeout(() => {
        loadPermissions();
        loadRoles();
    }, 500);
});
