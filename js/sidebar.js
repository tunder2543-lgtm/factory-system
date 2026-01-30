// Sidebar Data Structure
const sidebarMenu = [
    {
        title: 'หน้าแรก', // Overview/Dashboard
        icon: '📊',
        href: 'index.html', // Direct link, no submenu
        id: 'home',
        permission: 'dashboard' // New permission key
    },
    {
        title: 'Dashboard',
        icon: '📈',
        href: 'dashboard.html',
        id: 'dashboard',
        permission: 'dashboard'
    },
    {
        title: 'เซ็นเอกสารออนไลน์',
        icon: '✍️',
        id: 'online-sig',
        permission: 'online_sig', // New permission
        submenu: [
            { title: 'เอกสารผู้จัดทำ', href: 'Creator Dashboard.html', permission: 'sig_creator' },
            { title: 'เอกสารผู้ยืนยัน', href: 'javascript:void(0)', permission: 'sig_approver' }
        ]
    },
    {
        title: 'เอกสารทั้งหมด',
        icon: '📋',
        id: 'docs',
        submenu: [
            { title: 'สร้างเอกสารส่งมอบสินค้า', href: 'create-document.html', permission: 'delivery_create' },
            { title: 'ดูเอกสารส่งมอบสินค้า', href: 'delivery.html', permission: 'delivery_view' },
            { title: 'ตรวจสอบ DL', href: 'delivery.html?type=DL', permission: 'dl_check' },
            { title: 'ตรวจสอบ RE', href: 'delivery.html?type=RE', permission: 're_check' },
            { title: 'บิลยกเลิก/ตีเสีย', href: 'delivery.html?type=TE', permission: 'void_bill' }
        ]
    },
    {
        title: 'รายงาน',
        icon: '📄',
        id: 'reports',
        permission: 'reports',
        submenu: [
            // Dashboard moved to top level
            { title: 'สินค้า', href: '#' }
        ]
    },
    {
        title: 'พนักงาน',
        icon: '👥',
        id: 'employees',
        permission: 'employees',
        submenu: [
            { title: 'สร้างรายชื่อพนักงาน', href: 'create-employee.html', permission: 'employees_create' },
            { title: 'ดูรายชื่อพนักงาน', href: 'employees.html' }
        ]
    },
    {
        title: 'สินค้า',
        icon: '📦',
        id: 'products',
        permission: 'products',
        submenu: [
            { title: 'สร้างสินค้า', href: '#' },
            { title: 'ดูสินค้าทั้งหมด', href: 'products.html' }
        ]
    },
    {
        title: 'ตั้งค่า',
        icon: '⚙️',
        id: 'settings',
        // Settings has its own detailed permissions, we can check generally or leave open
        // But the robust way is to check sidebar logic below
        submenu: [
            { title: 'ข้อมูลส่วนตัว', href: 'settings.html', permission: 'settings_personal' },
            { title: 'บริษัท', href: 'company.html', permission: 'settings_company' },
            { title: 'ผู้ใช้งาน', href: 'users.html', permission: 'settings_users' },
            { title: 'สิทธิ์การใช้งาน', href: 'roles.html', permission: 'settings_roles' },
            { title: 'การแจ้งเตือน', href: '#', permission: 'settings_notif' },
            { title: 'เชื่อมต่อบริการอื่น', href: '#', permission: 'settings_connect' }
        ]
    }
];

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
                window.location.href = 'index.html';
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
                window.location.href = 'index.html';
            }, 300);
        }
    };
    document.addEventListener('keydown', handleEsc);
}

// Check if user is Factory01 and show access denied for settings pages only
function checkFactory01Access(href) {
    const session = getSession();
    if (session && session.user && session.user.Em_username === 'Factory01') {
        // Only block settings-related pages
        if (href && (href.includes('settings.html') || href.includes('company.html') || href.includes('users.html') || href.includes('roles.html'))) {
            showAccessDeniedOverlay('ผู้ใช้งาน Factory01 ไม่สามารถเข้าถึงเมนูตั้งค่านี้ได้');
            return false;
        }
    }
    return true;
}

// Helper to determine active state
function isActive(href) {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    return currentPath === href || (href !== '#' && currentPath.includes(href));
}

// Check Permission Helper
function hasPermission(user, permKey) {
    // SYSTEM OVERRIDE: Disable all permission checks as per user request
    return true;
}

// Render Sidebar
function renderSidebar() {
    console.log('Rendering Sidebar...');
    const container = document.getElementById('sidebar-container');
    if (!container) {
        console.error('Sidebar container not found');
        return;
    }

    let user = window.currentUser; // Get verified user

    // Fallback: If auth.js hasn't set currentUser yet
    if (!user && typeof getSession === 'function') {
        const session = getSession();
        if (session && session.user) {
            user = session.user;
            window.currentUser = user; // Sync global
        }
    }

    let html = `
        <aside class="sidebar">
            <div class="sidebar-header">
                <div class="sidebar-logo">🏭</div>
                <div class="sidebar-brand">โรงงาน</div>
            </div>
            <nav class="sidebar-nav">
    `;

    sidebarMenu.forEach(item => {
        // Check main menu permission
        if (!hasPermission(user, item.permission)) return;

        // Case 1: Item with Submenu
        if (item.submenu) {
            // Filter submenu items
            const visibleSubmenu = item.submenu.filter(sub => hasPermission(user, sub.permission));

            // If no visible children, hide parent
            if (visibleSubmenu.length === 0) return;

            // Check if any child is active to expand parent
            const isParentActive = visibleSubmenu.some(sub => isActive(sub.href));
            const expandedClass = isParentActive ? 'expanded' : '';
            const activeClass = isParentActive ? 'active' : '';

            html += `
                <div class="nav-group ${expandedClass}">
                    <div class="nav-item has-submenu ${activeClass}" onclick="toggleSubmenu(this)">
                        <span class="nav-icon">${item.icon}</span>
                        <span class="nav-text">${item.title}</span>
                        <span class="submenu-arrow">▼</span>
                    </div>
                    <div class="submenu">
            `;

            visibleSubmenu.forEach(sub => {
                const isSubActive = isActive(sub.href);
                const activeSubClass = isSubActive ? 'active' : '';

                // Only check settings pages for Factory01
                if (sub.href && sub.href.includes('settings')) {
                    html += `
                        <a href="${sub.href}" class="submenu-item ${activeSubClass}" onclick="return checkFactory01Access('${sub.href}')">
                            ${sub.title}
                        </a>
                    `;
                } else {
                    // *** NEW LOGIC: Hide 'เอกสารผู้ยืนยัน' for Factory01 ***
                    if (user && user.Em_username === 'Factory01' && sub.title === 'เอกสารผู้ยืนยัน') {
                        return; // Skip rendering this item
                    }

                    html += `
                        <a href="${sub.href}" class="submenu-item ${activeSubClass}">
                            ${sub.title}
                        </a>
                    `;
                }
            });

            html += `
                    </div>
                </div>
            `;
        }
        // Case 2: Direct Link (No Submenu)
        else {
            const isItemActive = isActive(item.href);
            const activeClass = isItemActive ? 'active' : '';

            html += `
                <a href="${item.href || '#'}" class="nav-item ${activeClass}">
                    <span class="nav-icon">${item.icon}</span>
                    <span class="nav-text">${item.title}</span>
                </a>
            `;
        }
    });

    html += `
            </nav>
        </aside>
    `;

    container.innerHTML = html;
}

// Toggle Submenu Function
function toggleSubmenu(element) {
    const parent = element.parentElement;
    parent.classList.toggle('expanded');

    // Rotate arrow
    // const arrow = element.querySelector('.submenu-arrow');
    // arrow.style.transform = parent.classList.contains('expanded') ? 'rotate(180deg)' : 'rotate(0deg)';
}

// Initialize
document.addEventListener('DOMContentLoaded', renderSidebar);
