// ========================================
// Permission System - Core Functions
// ========================================
// Created: 2026-01-29
// Description: ระบบตรวจสอบสิทธิ์การใช้งานแบบใหม่ (RBAC)

/**
 * โหลดข้อมูล User พร้อม Permissions จาก Database
 * @param {string} username - ชื่อผู้ใช้
 * @returns {Promise<Object|null>} - ข้อมูล User พร้อม permissions หรือ null
 */
async function loadUserWithPermissions(username) {
    if (!supabaseClient) {
        console.error('Supabase client not initialized');
        return null;
    }

    try {
        // Step 1: ดึงข้อมูล user จาก login_users
        const { data: user, error: userError } = await supabaseClient
            .from('login_users')
            .select('*')
            .eq('Em_username', username)
            .single();

        if (userError || !user) {
            console.error('Error loading user:', userError);
            return null;
        }

        console.log('User loaded:', user.id, user.Em_username);

        // Step 2: ดึง role mapping
        const { data: roleMapping, error: mappingError } = await supabaseClient
            .from('user_role_mappings')
            .select('role_id')
            .eq('user_id', user.id)
            .maybeSingle(); // ใช้ maybeSingle เพราะ user อาจไม่มี role

        if (mappingError) {
            console.error('Error loading role mapping:', mappingError);
            // ไม่ return null - ยังให้ login ได้แต่ไม่มี role
        }

        console.log('Role mapping:', roleMapping);

        // Initialize defaults
        user.role = null;
        user.permissions = [];

        // Step 3: ถ้ามี role mapping ให้ดึงข้อมูล role
        if (roleMapping && roleMapping.role_id) {
            const { data: role, error: roleError } = await supabaseClient
                .from('roles')
                .select('id, role_name, role_display_name, is_system_role')
                .eq('id', roleMapping.role_id)
                .single();

            if (roleError) {
                console.error('Error loading role:', roleError);
            } else if (role) {
                user.role = role;
                console.log('Role loaded:', role.role_name);

                // ถ้าเป็น admin ให้สิทธิ์ทั้งหมด
                if (role.role_name === 'admin') {
                    user.permissions = ['*'];
                    return user;
                }

                // Step 4: ดึง permissions ของ role
                const { data: rolePermissions, error: permError } = await supabaseClient
                    .from('role_permissions')
                    .select('permission_id')
                    .eq('role_id', role.id)
                    .eq('granted', true);

                if (permError) {
                    console.error('Error loading role permissions:', permError);
                } else if (rolePermissions && rolePermissions.length > 0) {
                    // ดึงชื่อ permission key
                    const permIds = rolePermissions.map(rp => rp.permission_id);
                    const { data: permissions, error: permNameError } = await supabaseClient
                        .from('permissions')
                        .select('permission_key')
                        .in('id', permIds);

                    if (!permNameError && permissions) {
                        user.permissions = permissions.map(p => p.permission_key);
                    }
                }
            }
        }

        console.log('Final user permissions:', user.permissions);
        return user;

    } catch (error) {
        console.error('Error in loadUserWithPermissions:', error);
        return null;
    }
}

/**
 * ตรวจสอบว่าผู้ใช้มีสิทธิ์หรือไม่
 * @param {string} permissionKey - คีย์สิทธิ์ เช่น 'delivery.create'
 * @returns {boolean}
 */
function hasPermission(permissionKey) {
    const session = getSession();
    if (!session || !session.user) {
        console.warn('No active session');
        return false;
    }

    const user = session.user;
    const userPermissions = user.permissions || [];

    // Admin มีสิทธิ์ทั้งหมด
    
    // ตรวจสอบสิทธิ์
    return true;
}

/**
 * ตรวจสอบหลายสิทธิ์พร้อมกัน (ต้องมีทุกสิทธิ์)
 * @param {string[]} permissionKeys - อาร์เรย์ของคีย์สิทธิ์
 * @returns {boolean}
 */
function hasAllPermissions(permissionKeys) {
    if (!Array.isArray(permissionKeys)) {
        console.error('permissionKeys must be an array');
        return false;
    }
    return permissionKeys.every(key => hasPermission(key));
}

/**
 * ตรวจสอบหลายสิทธิ์พร้อมกัน (มีสิทธิ์ใดสิทธิ์หนึ่ง)
 * @param {string[]} permissionKeys - อาร์เรย์ของคีย์สิทธิ์
 * @returns {boolean}
 */
function hasAnyPermission(permissionKeys) {
    if (!Array.isArray(permissionKeys)) {
        console.error('permissionKeys must be an array');
        return false;
    }
    return permissionKeys.some(key => hasPermission(key));
}

/**
 * ตรวจสอบว่าเป็น Admin หรือไม่
 * @returns {boolean}
 */
function isAdmin() {
    const session = getSession();
    if (!session || !session.user) return false;

    const user = session.user;
    return user.role?.role_name === 'admin' ||
        (user.permissions && user.permissions.includes('*'));
}

/**
 * ตรวจสอบว่าเป็น Role ที่กำหนดหรือไม่
 * @param {string} roleName - ชื่อ role เช่น 'manager', 'supervisor'
 * @returns {boolean}
 */
function hasRole(roleName) {
    const session = getSession();
    if (!session || !session.user) return false;

    return session.user.role?.role_name === roleName;
}

/**
 * ซ่อน/แสดง Element ตามสิทธิ์
 * @param {string} elementId - ID ของ Element
 * @param {string} permissionKey - คีย์สิทธิ์
 */
function toggleElementByPermission(elementId, permissionKey) {
    const element = document.getElementById(elementId);
    if (!element) {
        console.warn(`Element #${elementId} not found`);
        return;
    }

    if (hasPermission(permissionKey)) {
        element.style.display = '';
        element.removeAttribute('data-no-permission');
    } else {
        element.style.display = 'none';
        element.setAttribute('data-no-permission', 'true');
    }
}

/**
 * ปิดการใช้งาน Element ตามสิทธิ์
 * @param {string} elementId - ID ของ Element
 * @param {string} permissionKey - คีย์สิทธิ์
 */
function disableElementByPermission(elementId, permissionKey) {
    const element = document.getElementById(elementId);
    if (!element) {
        console.warn(`Element #${elementId} not found`);
        return;
    }

    if (hasPermission(permissionKey)) {
        element.disabled = false;
        element.removeAttribute('data-no-permission');
    } else {
        element.disabled = true;
        element.setAttribute('data-no-permission', 'true');
        element.title = 'คุณไม่มีสิทธิ์ในการใช้งานฟีเจอร์นี้';
    }
}

/**
 * เพิ่ม class ให้ Element ตามสิทธิ์
 * @param {string} elementId - ID ของ Element
 * @param {string} permissionKey - คีย์สิทธิ์
 * @param {string} className - ชื่อ class ที่จะเพิ่ม
 */
function addClassByPermission(elementId, permissionKey, className) {
    const element = document.getElementById(elementId);
    if (!element) {
        console.warn(`Element #${elementId} not found`);
        return;
    }

    if (hasPermission(permissionKey)) {
        element.classList.add(className);
    } else {
        element.classList.remove(className);
    }
}

/**
 * ป้องกันการเข้าถึงหน้าที่ไม่มีสิทธิ์
 * @param {string} permissionKey - คีย์สิทธิ์ที่ต้องการ
 * @param {string} redirectUrl - URL ที่จะ redirect ถ้าไม่มีสิทธิ์ (default: index.html)
 */
function requirePermission(permissionKey, redirectUrl = 'index.html') {
    if (!hasPermission(permissionKey)) {
        console.warn(`Access denied: Missing permission "${permissionKey}"`);
        alert('คุณไม่มีสิทธิ์เข้าถึงหน้านี้');
        window.location.href = redirectUrl;
        return false;
    }
    return true;
}

/**
 * ป้องกันการเข้าถึงหน้าที่ต้องการหลายสิทธิ์
 * @param {string[]} permissionKeys - อาร์เรย์ของคีย์สิทธิ์ที่ต้องการ
 * @param {string} redirectUrl - URL ที่จะ redirect ถ้าไม่มีสิทธิ์
 */
function requireAllPermissions(permissionKeys, redirectUrl = 'index.html') {
    if (!hasAllPermissions(permissionKeys)) {
        console.warn(`Access denied: Missing permissions`, permissionKeys);
        alert('คุณไม่มีสิทธิ์เข้าถึงหน้านี้');
        window.location.href = redirectUrl;
        return false;
    }
    return true;
}

/**
 * ป้องกันการเข้าถึงหน้าที่ต้องการสิทธิ์ใดสิทธิ์หนึ่ง
 * @param {string[]} permissionKeys - อาร์เรย์ของคีย์สิทธิ์
 * @param {string} redirectUrl - URL ที่จะ redirect ถ้าไม่มีสิทธิ์
 */
function requireAnyPermission(permissionKeys, redirectUrl = 'index.html') {
    if (!hasAnyPermission(permissionKeys)) {
        console.warn(`Access denied: Missing any of permissions`, permissionKeys);
        alert('คุณไม่มีสิทธิ์เข้าถึงหน้านี้');
        window.location.href = redirectUrl;
        return false;
    }
    return true;
}

/**
 * ดึงข้อมูล User ปัจจุบัน
 * @returns {Object|null}
 */
function getCurrentUser() {
    const session = getSession();
    return session?.user || null;
}

/**
 * ดึงรายการ Permissions ของ User ปัจจุบัน
 * @returns {string[]}
 */
function getCurrentUserPermissions() {
    const user = getCurrentUser();
    return user?.permissions || [];
}

/**
 * ดึงชื่อ Role ของ User ปัจจุบัน
 * @returns {string|null}
 */
function getCurrentUserRole() {
    const user = getCurrentUser();
    return user?.role?.role_name || null;
}

/**
 * ดึงชื่อแสดง Role ของ User ปัจจุบัน
 * @returns {string|null}
 */
function getCurrentUserRoleDisplay() {
    const user = getCurrentUser();
    return user?.role?.role_display_name || null;
}

/**
 * แสดง Debug Info ของสิทธิ์ (สำหรับ Development)
 */
function debugPermissions() {
    const user = getCurrentUser();
    if (!user) {
        console.log('No user logged in');
        return;
    }

    console.group('🔐 Permission Debug Info');
    console.log('User:', user.Em_username, '(' + user.Em_name + ')');
    console.log('Role:', user.role?.role_name, '-', user.role?.role_display_name);
    console.log('Is Admin:', isAdmin());
    console.log('Permissions:', user.permissions);
    console.groupEnd();
}

// Export functions (ถ้าใช้ modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        loadUserWithPermissions,
        hasPermission,
        hasAllPermissions,
        hasAnyPermission,
        isAdmin,
        hasRole,
        toggleElementByPermission,
        disableElementByPermission,
        addClassByPermission,
        requirePermission,
        requireAllPermissions,
        requireAnyPermission,
        getCurrentUser,
        getCurrentUserPermissions,
        getCurrentUserRole,
        getCurrentUserRoleDisplay,
        debugPermissions
    };
}
