# ระบบจัดการสิทธิ์ใหม่ (New Permission System)

## 📋 ภาพรวม

ระบบจัดการสิทธิ์แบบ RBAC (Role-Based Access Control) ที่ออกแบบให้มีความยืดหยุ่น ปลอดภัย และใช้งานง่าย

---

## 🚀 การติดตั้ง (Installation)

### ขั้นตอนที่ 1: สร้าง Database Schema

รัน SQL scripts ตามลำดับ:

```bash
# 1. สร้างระบบสิทธิ์ใหม่
รัน: create_new_permission_system.sql

# 2. สร้าง Super Admin account
รัน: create_super_admin.sql

# 3. ปิดระบบเก่า (รันหลังจากระบบใหม่ทำงานได้แล้ว)
รัน: disable_old_permission_system.sql
```

### ขั้นตอนที่ 2: เพิ่ม JavaScript Files

เพิ่ม `permissions.js` ในทุกหน้าที่ต้องการตรวจสอบสิทธิ์:

```html
<script src="js/config.js"></script>
<script src="js/permissions.js"></script>
<script src="js/auth.js"></script>
```

---

## 🔐 Super Admin Account

**Username:** `admin`  
**Password:** `12676`  
**สิทธิ์:** เต็มทุกอย่าง (Full Access)

> ⚠️ **สำคัญ:** เปลี่ยนรหัสผ่านหลังจาก login ครั้งแรก!

---

## 👥 Roles (บทบาท)

| Role | ชื่อแสดง | คำอธิบาย |
|------|---------|----------|
| `admin` | ผู้ดูแลระบบ | สิทธิ์เต็มในการจัดการระบบทั้งหมด |
| `manager` | ผู้จัดการ/หัวหน้า | จัดการทุกอย่างยกเว้นการตั้งค่าระบบ |
| `supervisor` | หัวหน้างาน | ตรวจสอบและอนุมัติเอกสาร |
| `employee` | พนักงาน | สร้างและดูเอกสารของตัวเอง |
| `viewer` | ผู้ดูข้อมูล | ดูข้อมูลอย่างเดียว ไม่สามารถแก้ไข |

---

## 🔑 Permissions (สิทธิ์การใช้งาน)

### Dashboard
- `dashboard.view` - ดูหน้าแรก

### Delivery (ส่งมอบสินค้า)
- `delivery.create` - สร้างเอกสารส่งมอบ
- `delivery.view_own` - ดูเอกสารของตัวเอง
- `delivery.view_all` - ดูเอกสารทั้งหมด
- `delivery.edit` - แก้ไขเอกสาร
- `delivery.delete` - ลบเอกสาร
- `delivery.approve` - อนุมัติเอกสาร

### Inspection (ตรวจสอบ)
- `inspection.dl_check` - ตรวจสอบ DL
- `inspection.re_check` - ตรวจสอบ RE
- `inspection.void` - ยกเลิก/ตีเสีย

### Products (สินค้า)
- `products.view` - ดูรายการสินค้า
- `products.create` - เพิ่มสินค้า
- `products.edit` - แก้ไขสินค้า
- `products.delete` - ลบสินค้า

### Employees (พนักงาน)
- `employees.view` - ดูรายชื่อพนักงาน
- `employees.create` - เพิ่มพนักงาน
- `employees.edit` - แก้ไขพนักงาน
- `employees.delete` - ลบพนักงาน

### Reports (รายงาน)
- `reports.view` - ดูรายงาน
- `reports.export` - ส่งออกรายงาน

### Settings (ตั้งค่า)
- `settings.company` - ตั้งค่าบริษัท
- `settings.users` - จัดการผู้ใช้งาน
- `settings.roles` - จัดการสิทธิ์
- `settings.system` - ตั้งค่าระบบ

---

## 💻 การใช้งาน (Usage)

### 1. ตรวจสอบสิทธิ์

```javascript
// ตรวจสอบสิทธิ์เดียว
if (hasPermission('delivery.create')) {
    // ทำงาน
}

// ตรวจสอบหลายสิทธิ์ (ต้องมีทุกสิทธิ์)
if (hasAllPermissions(['delivery.edit', 'delivery.delete'])) {
    // ทำงาน
}

// ตรวจสอบหลายสิทธิ์ (มีสิทธิ์ใดสิทธิ์หนึ่ง)
if (hasAnyPermission(['delivery.view_own', 'delivery.view_all'])) {
    // ทำงาน
}

// ตรวจสอบว่าเป็น Admin
if (isAdmin()) {
    // ทำงาน
}

// ตรวจสอบ Role
if (hasRole('manager')) {
    // ทำงาน
}
```

### 2. ซ่อน/แสดง Element ตามสิทธิ์

```javascript
// ซ่อนปุ่มถ้าไม่มีสิทธิ์
toggleElementByPermission('createBtn', 'delivery.create');

// ปิดการใช้งานปุ่มถ้าไม่มีสิทธิ์
disableElementByPermission('editBtn', 'delivery.edit');
```

### 3. ป้องกันการเข้าถึงหน้า

```javascript
// ในหน้าที่ต้องการสิทธิ์
document.addEventListener('DOMContentLoaded', function() {
    // ต้องมีสิทธิ์ delivery.create
    requirePermission('delivery.create');
    
    // หรือต้องมีหลายสิทธิ์
    requireAllPermissions(['delivery.edit', 'delivery.delete']);
});
```

### 4. ดึงข้อมูล User

```javascript
// ดึงข้อมูล User ปัจจุบัน
const user = getCurrentUser();
console.log(user.Em_name);

// ดึง Permissions
const permissions = getCurrentUserPermissions();
console.log(permissions);

// ดึง Role
const role = getCurrentUserRole(); // 'admin', 'manager', etc.
const roleDisplay = getCurrentUserRoleDisplay(); // 'ผู้ดูแลระบบ', 'ผู้จัดการ', etc.
```

### 5. Debug

```javascript
// แสดงข้อมูลสิทธิ์ใน Console
debugPermissions();
```

---

## 🎯 ตัวอย่างการใช้งาน

### ตัวอย่างที่ 1: ซ่อนปุ่มตามสิทธิ์

```javascript
document.addEventListener('DOMContentLoaded', function() {
    // ซ่อนปุ่มสร้างเอกสารถ้าไม่มีสิทธิ์
    toggleElementByPermission('createDeliveryBtn', 'delivery.create');
    
    // ซ่อนปุ่มลบถ้าไม่มีสิทธิ์
    toggleElementByPermission('deleteBtn', 'delivery.delete');
    
    // ซ่อนเมนูตั้งค่าถ้าไม่มีสิทธิ์
    toggleElementByPermission('settingsMenu', 'settings.system');
});
```

### ตัวอย่างที่ 2: ตรวจสอบก่อนทำงาน

```javascript
async function deleteDelivery(id) {
    // ตรวจสอบสิทธิ์ก่อน
    if (!hasPermission('delivery.delete')) {
        alert('คุณไม่มีสิทธิ์ลบเอกสาร');
        return;
    }
    
    // ทำงานต่อ
    const confirmed = confirm('ต้องการลบเอกสารนี้?');
    if (confirmed) {
        // ลบเอกสาร
    }
}
```

### ตัวอย่างที่ 3: แสดงข้อมูลตาม Role

```javascript
document.addEventListener('DOMContentLoaded', function() {
    const user = getCurrentUser();
    
    if (isAdmin()) {
        // แสดงเมนูพิเศษสำหรับ Admin
        showAdminMenu();
    } else if (hasRole('manager')) {
        // แสดงเมนูสำหรับ Manager
        showManagerMenu();
    } else {
        // แสดงเมนูปกติ
        showNormalMenu();
    }
});
```

---

## 🔒 ความปลอดภัย (Security)

### 1. Password Hashing
> ⚠️ **สำคัญ:** ปัจจุบันรหัสผ่านเก็บเป็น plain text  
> ควร implement password hashing (bcrypt/argon2) ก่อนใช้งานจริง

### 2. Row Level Security (RLS)
- ตาราง `roles`, `permissions`, `role_permissions` มี RLS enabled
- ควรปรับ policies ให้เหมาะสมกับความต้องการ

### 3. Permission Checking
- ตรวจสอบสิทธิ์ทั้ง Frontend และ Backend
- Frontend: ซ่อน/แสดง UI
- Backend: ตรวจสอบก่อนทำงาน (ใน Database Functions/Triggers)

---

## 📊 Database Schema

```
roles
├── id (SERIAL PRIMARY KEY)
├── role_name (VARCHAR UNIQUE)
├── role_display_name (VARCHAR)
├── description (TEXT)
├── is_system_role (BOOLEAN)
├── created_at (TIMESTAMP)
└── updated_at (TIMESTAMP)

permissions
├── id (SERIAL PRIMARY KEY)
├── permission_key (VARCHAR UNIQUE)
├── permission_name (VARCHAR)
├── category (VARCHAR)
├── description (TEXT)
└── created_at (TIMESTAMP)

role_permissions
├── id (SERIAL PRIMARY KEY)
├── role_id (INTEGER FK → roles.id)
├── permission_id (INTEGER FK → permissions.id)
├── granted (BOOLEAN)
└── created_at (TIMESTAMP)

employee (login_users)
├── ... (existing columns)
└── (NO changes to this table)

user_role_mappings (NEW)
├── id (PK)
├── user_id (FK → login_users.id)
├── role_id (FK → roles.id)
└── created_at (TIMESTAMP)
```

---

## 🛠️ การจัดการ Roles และ Permissions

### เพิ่ม Role ใหม่

```sql
INSERT INTO roles (role_name, role_display_name, description)
VALUES ('accountant', 'เจ้าหน้าที่บัญชี', 'จัดการด้านบัญชีและการเงิน');
```

### เพิ่ม Permission ใหม่

```sql
INSERT INTO permissions (permission_key, permission_name, category, description)
VALUES ('finance.view', 'ดูข้อมูลการเงิน', 'finance', 'เข้าถึงข้อมูลการเงิน');
```

### กำหนดสิทธิ์ให้ Role

```sql
-- ดึง role_id และ permission_id
SELECT assign_permission_to_role('accountant', 'finance.view');
```

### กำหนด Role ให้ User (ผ่าน Mapping)

```sql
-- 1. ลบ Role เดิม (ถ้ามี)
DELETE FROM user_role_mappings WHERE user_id = (SELECT id FROM login_users WHERE Em_username = 'john');

-- 2. ใส่ Role ใหม่
INSERT INTO user_role_mappings (user_id, role_id)
VALUES (
    (SELECT id FROM login_users WHERE Em_username = 'john'), 
    (SELECT id FROM roles WHERE role_name = 'manager')
);
```

---

## 📝 TODO / Future Improvements

- [ ] Implement Password Hashing (bcrypt/argon2)
- [ ] สร้างหน้าจัดการ Roles (UI)
- [ ] สร้างหน้ากำหนดสิทธิ์ให้ User (UI)
- [ ] เพิ่ม Permission Inheritance (Role Hierarchy)
- [ ] เพิ่ม Audit Log สำหรับการเปลี่ยนแปลงสิทธิ์
- [ ] เพิ่ม API สำหรับจัดการ Roles/Permissions
- [ ] สร้าง Unit Tests

---

## 📞 Support

หากมีปัญหาหรือข้อสงสัย กรุณาติดต่อผู้ดูแลระบบ

---

**Version:** 1.0.0  
**Last Updated:** 2026-01-29
